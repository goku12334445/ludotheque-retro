package fr.ludotheque.retro;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;
import android.view.Gravity;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

import androidx.core.content.FileProvider;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.DigestInputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Arrays;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

final class AppUpdater {
    private static final String TAG = "LudoUpdater";
    private static final String RELEASE_API =
            "https://api.github.com/repos/goku12334445/ludotheque-retro/releases/latest";
    private static final String APK_NAME = "LudothequeRetro-debug.apk";
    private static final String APK_MIME = "application/vnd.android.package-archive";
    private static final int INSTALL_PERMISSION_REQUEST = 43;
    private static final long CHECK_INTERVAL_MS = 60L * 60 * 1000;
    private static final long MAX_APK_BYTES = 150L * 1024 * 1024;
    private static final int MAX_RESPONSE_BYTES = 1024 * 1024;

    private final Activity activity;
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private volatile HttpURLConnection activeConnection;
    private volatile boolean closed;
    private volatile boolean cancelDownload;
    private long lastCheckAt;
    private boolean checkRunning;
    private AlertDialog downloadDialog;
    private ProgressBar downloadProgress;
    private TextView downloadStatus;
    private File pendingInstall;
    private boolean waitingForInstallPermission;

    AppUpdater(Activity activity) {
        this.activity = activity;
    }

    void checkIfNeeded() {
        synchronized (this) {
            if (closed || checkRunning || System.currentTimeMillis() - lastCheckAt < CHECK_INTERVAL_MS) return;
            checkRunning = true;
            lastCheckAt = System.currentTimeMillis();
        }
        executor.execute(() -> {
            try {
                UpdateInfo update = findUpdate();
                if (update != null && !closed) activity.runOnUiThread(() -> showUpdate(update));
            } catch (IOException | JSONException | PackageManager.NameNotFoundException | SecurityException e) {
                Log.w(TAG, "Update check failed", e);
            } finally {
                synchronized (this) {
                    checkRunning = false;
                }
            }
        });
    }

    void onResume() {
        if (!waitingForInstallPermission) return;
        waitingForInstallPermission = false;
        File apk = pendingInstall;
        pendingInstall = null;
        if (apk == null || closed) return;
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || activity.getPackageManager().canRequestPackageInstalls()) {
            launchInstaller(apk);
        } else {
            showInstallPermissionRequired(apk);
        }
    }

    void close() {
        closed = true;
        cancelDownload = true;
        HttpURLConnection connection = activeConnection;
        if (connection != null) connection.disconnect();
        executor.shutdownNow();
        if (downloadDialog != null && downloadDialog.isShowing()) downloadDialog.dismiss();
    }

    private UpdateInfo findUpdate() throws IOException, JSONException, PackageManager.NameNotFoundException {
        PackageInfo installed = activity.getPackageManager().getPackageInfo(activity.getPackageName(), 0);
        HttpURLConnection connection = openConnection(new URL(RELEASE_API));
        try {
            connection.setRequestProperty("Accept", "application/vnd.github+json");
            connection.setRequestProperty("X-GitHub-Api-Version", "2022-11-28");
            int status = connection.getResponseCode();
            if (status != HttpURLConnection.HTTP_OK) throw new IOException("GitHub update check returned " + status);
            JSONObject release = new JSONObject(readUtf8(connection.getInputStream(), MAX_RESPONSE_BYTES));
            if (release.optBoolean("draft") || release.optBoolean("prerelease")) return null;

            String tag = release.optString("tag_name", "").trim();
            String currentVersion = installed.versionName == null ? "" : installed.versionName;
            if (compareVersions(tag, currentVersion) <= 0) return null;

            JSONArray assets = release.optJSONArray("assets");
            if (assets == null) throw new IOException("Update release has no assets");
            for (int i = 0; i < assets.length(); i++) {
                JSONObject asset = assets.optJSONObject(i);
                if (asset == null || !APK_NAME.equals(asset.optString("name"))) continue;
                String downloadUrl = asset.optString("browser_download_url", "");
                URL parsedUrl = new URL(downloadUrl);
                if (!"https".equals(parsedUrl.getProtocol())
                        || !"github.com".equalsIgnoreCase(parsedUrl.getHost())
                        || !parsedUrl.getPath().startsWith("/goku12334445/ludotheque-retro/releases/download/")) {
                    throw new IOException("Update APK URL is not trusted");
                }
                String digest = asset.optString("digest", "");
                if (!digest.isEmpty() && !digest.matches("sha256:[a-fA-F0-9]{64}")) {
                    throw new IOException("Update APK digest is invalid");
                }
                String notes = release.optString("body", "").trim();
                if (notes.length() > 700) notes = notes.substring(0, 700).trim() + "…";
                return new UpdateInfo(tag, release.optString("name", "").trim(), notes, downloadUrl,
                        digest.isEmpty() ? "" : digest.substring("sha256:".length()),
                        asset.optLong("size", 0));
            }
            throw new IOException("Update release APK was not found");
        } finally {
            connection.disconnect();
        }
    }

    private void showUpdate(UpdateInfo update) {
        if (closed || activity.isFinishing() || activity.isDestroyed()) return;
        String title = update.name.isEmpty() ? "Mise à jour disponible" : update.name;
        String message = "La version " + update.version + " est disponible.";
        if (!update.notes.isEmpty()) message += "\n\n" + update.notes;
        message += "\n\nAndroid te demandera de confirmer l’installation.";
        new AlertDialog.Builder(activity)
                .setTitle(title)
                .setMessage(message)
                .setPositiveButton("Télécharger et installer", (dialog, which) -> download(update))
                .setNegativeButton("Plus tard", null)
                .show();
    }

    private void download(UpdateInfo update) {
        if (closed) return;
        cancelDownload = false;
        LinearLayout content = new LinearLayout(activity);
        content.setOrientation(LinearLayout.VERTICAL);
        int padding = dp(24);
        content.setPadding(padding, dp(8), padding, 0);
        downloadStatus = new TextView(activity);
        downloadStatus.setText("Connexion à GitHub…");
        downloadStatus.setGravity(Gravity.START);
        content.addView(downloadStatus, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        downloadProgress = new ProgressBar(activity, null, android.R.attr.progressBarStyleHorizontal);
        LinearLayout.LayoutParams progressParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        progressParams.topMargin = dp(12);
        content.addView(downloadProgress, progressParams);
        downloadDialog = new AlertDialog.Builder(activity)
                .setTitle("Téléchargement de la mise à jour")
                .setView(content)
                .setNegativeButton("Annuler", (dialog, which) -> cancelDownload())
                .create();
        downloadDialog.setCanceledOnTouchOutside(false);
        downloadDialog.show();
        executor.execute(() -> downloadApk(update));
    }

    private void downloadApk(UpdateInfo update) {
        File directory = new File(activity.getCacheDir(), "updates");
        File partial = new File(directory, APK_NAME + ".part");
        File apk = new File(directory, APK_NAME);
        HttpURLConnection connection = null;
        try {
            if (!directory.isDirectory() && !directory.mkdirs()) throw new IOException("Could not create update directory");
            URL url = new URL(update.downloadUrl);
            connection = openConnection(url);
            activeConnection = connection;
            int status = connection.getResponseCode();
            if (status != HttpURLConnection.HTTP_OK) throw new IOException("APK download returned " + status);
            long responseSize = connection.getContentLengthLong();
            if (responseSize > MAX_APK_BYTES || update.size > MAX_APK_BYTES) throw new IOException("Update APK is too large");
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            long total = 0;
            long lastProgressAt = 0;
            try (InputStream input = new DigestInputStream(connection.getInputStream(), digest);
                 FileOutputStream output = new FileOutputStream(partial)) {
                byte[] buffer = new byte[32 * 1024];
                int count;
                while ((count = input.read(buffer)) != -1) {
                    if (cancelDownload || Thread.currentThread().isInterrupted()) throw new IOException("Download cancelled");
                    total += count;
                    if (total > MAX_APK_BYTES) throw new IOException("Update APK is too large");
                    output.write(buffer, 0, count);
                    long now = System.currentTimeMillis();
                    if (now - lastProgressAt >= 200) {
                        lastProgressAt = now;
                        postProgress(total, responseSize);
                    }
                }
            }
            if (total == 0 || (responseSize > 0 && total != responseSize)
                    || (update.size > 0 && total != update.size)) {
                throw new IOException("Downloaded APK size does not match release metadata");
            }
            String actualDigest = toHex(digest.digest());
            if (!update.sha256.isEmpty() && !update.sha256.equalsIgnoreCase(actualDigest)) {
                throw new IOException("Downloaded APK checksum does not match release metadata");
            }
            verifyApk(partial);
            if (apk.exists() && !apk.delete()) throw new IOException("Could not replace cached APK");
            if (!partial.renameTo(apk)) throw new IOException("Could not save downloaded APK");
            activity.runOnUiThread(() -> {
                dismissDownloadDialog();
                if (!closed && !activity.isFinishing()) launchInstaller(apk);
            });
        } catch (IOException | NoSuchAlgorithmException e) {
            partial.delete();
            if (!cancelDownload && !closed) {
                Log.w(TAG, "Update download failed", e);
                activity.runOnUiThread(() -> {
                    dismissDownloadDialog();
                    if (closed || activity.isFinishing()) return;
                    new AlertDialog.Builder(activity)
                            .setTitle("Téléchargement impossible")
                            .setMessage("Vérifie la connexion Internet puis réessaie.")
                            .setPositiveButton("Réessayer", (dialog, which) -> download(update))
                            .setNegativeButton("Fermer", null)
                            .show();
                });
            }
        } finally {
            if (connection != null) connection.disconnect();
            activeConnection = null;
        }
    }

    private void verifyApk(File apk) throws IOException {
        PackageManager manager = activity.getPackageManager();
        int flags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
        PackageInfo candidate = manager.getPackageArchiveInfo(apk.getAbsolutePath(), flags);
        PackageInfo installed;
        try {
            installed = manager.getPackageInfo(activity.getPackageName(), flags);
        } catch (PackageManager.NameNotFoundException e) {
            throw new IOException("Installed application package was not found", e);
        }
        if (candidate == null || !activity.getPackageName().equals(candidate.packageName)) {
            throw new IOException("Downloaded file is not this application");
        }
        long candidateVersion = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                ? candidate.getLongVersionCode() : candidate.versionCode;
        long installedVersion = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                ? installed.getLongVersionCode() : installed.versionCode;
        if (candidateVersion <= installedVersion) throw new IOException("Downloaded APK is not a newer version");
        if (!sameSigners(signatures(candidate), signatures(installed))) {
            throw new IOException("Downloaded APK is not signed by the installed app publisher");
        }
    }

    private static Signature[] signatures(PackageInfo info) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && info.signingInfo != null) {
            return info.signingInfo.getApkContentsSigners();
        }
        return info.signatures;
    }

    private static boolean sameSigners(Signature[] first, Signature[] second) {
        if (first == null || second == null || first.length == 0 || first.length != second.length) return false;
        String[] a = new String[first.length];
        String[] b = new String[second.length];
        for (int i = 0; i < first.length; i++) {
            a[i] = first[i].toCharsString();
            b[i] = second[i].toCharsString();
        }
        Arrays.sort(a);
        Arrays.sort(b);
        return Arrays.equals(a, b);
    }

    private void launchInstaller(File apk) {
        if (closed || !apk.isFile()) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && !activity.getPackageManager().canRequestPackageInstalls()) {
            pendingInstall = apk;
            waitingForInstallPermission = true;
            try {
                Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + activity.getPackageName()));
                activity.startActivityForResult(settings, INSTALL_PERMISSION_REQUEST);
            } catch (ActivityNotFoundException e) {
                waitingForInstallPermission = false;
                pendingInstall = null;
                showInstallError("Ouvre les réglages Android et autorise l’installation d’applications pour Ludothèque rétro.");
            }
            return;
        }
        installApk(apk);
    }

    private void installApk(File apk) {
        try {
            Uri uri = FileProvider.getUriForFile(activity, activity.getPackageName() + ".fileprovider", apk);
            Intent install = new Intent(Intent.ACTION_VIEW);
            install.setDataAndType(uri, APK_MIME);
            install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            activity.startActivity(install);
        } catch (ActivityNotFoundException | IllegalArgumentException e) {
            Log.w(TAG, "Could not open Android package installer", e);
            showInstallError("Android n’a pas pu ouvrir l’installateur. Télécharge l’APK puis réessaie.");
        } catch (SecurityException e) {
            Log.w(TAG, "Android denied opening the package installer", e);
            showInstallError("Android a bloqué l’installation. Vérifie l’autorisation d’installer des applications.");
        }
    }

    private void showInstallPermissionRequired(File apk) {
        if (closed || activity.isFinishing()) return;
        new AlertDialog.Builder(activity)
                .setTitle("Autorisation nécessaire")
                .setMessage("Autorise Ludothèque rétro à installer cette mise à jour dans les réglages Android.")
                .setPositiveButton("Ouvrir les réglages", (dialog, which) -> launchInstaller(apk))
                .setNegativeButton("Plus tard", null)
                .show();
    }

    private void showInstallError(String message) {
        if (closed || activity.isFinishing()) return;
        new AlertDialog.Builder(activity)
                .setTitle("Installation impossible")
                .setMessage(message)
                .setPositiveButton("OK", null)
                .show();
    }

    private void postProgress(long downloaded, long total) {
        activity.runOnUiThread(() -> {
            if (downloadDialog == null || !downloadDialog.isShowing() || downloadProgress == null) return;
            if (total > 0) {
                downloadProgress.setIndeterminate(false);
                downloadProgress.setProgress((int) Math.min(100, downloaded * 100 / total));
                downloadStatus.setText(formatBytes(downloaded) + " sur " + formatBytes(total));
            } else {
                downloadProgress.setIndeterminate(true);
                downloadStatus.setText(formatBytes(downloaded) + " téléchargés");
            }
        });
    }

    private void cancelDownload() {
        cancelDownload = true;
        HttpURLConnection connection = activeConnection;
        if (connection != null) connection.disconnect();
    }

    private void dismissDownloadDialog() {
        if (downloadDialog != null && downloadDialog.isShowing()) downloadDialog.dismiss();
        downloadDialog = null;
        downloadProgress = null;
        downloadStatus = null;
    }

    private HttpURLConnection openConnection(URL url) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) url.openConnection();
        connection.setConnectTimeout(10000);
        connection.setReadTimeout(20000);
        connection.setInstanceFollowRedirects(true);
        connection.setRequestProperty("User-Agent", "LudothequeRetro-Android");
        return connection;
    }

    private static String readUtf8(InputStream input, int limit) throws IOException {
        try (InputStream source = input; ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            int count;
            while ((count = source.read(buffer)) != -1) {
                if (output.size() + count > limit) throw new IOException("GitHub response is too large");
                output.write(buffer, 0, count);
            }
            return output.toString(StandardCharsets.UTF_8.name());
        }
    }

    private static int compareVersions(String first, String second) throws IOException {
        String[] a = versionParts(first);
        String[] b = versionParts(second);
        int length = Math.max(a.length, b.length);
        for (int i = 0; i < length; i++) {
            long left = i < a.length ? parseVersionPart(a[i]) : 0;
            long right = i < b.length ? parseVersionPart(b[i]) : 0;
            if (left != right) return Long.compare(left, right);
        }
        return 0;
    }

    private static String[] versionParts(String value) throws IOException {
        String normalized = value.replaceFirst("^[vV]", "").trim();
        if (normalized.isEmpty()) throw new IOException("Release version is missing");
        String[] parts = normalized.split("\\.");
        for (int i = 0; i < parts.length; i++) {
            parts[i] = parts[i].replaceFirst("[^0-9].*$", "");
            if (parts[i].isEmpty()) throw new IOException("Release version is invalid");
        }
        return parts;
    }

    private static long parseVersionPart(String value) throws IOException {
        try {
            return Long.parseLong(value);
        } catch (NumberFormatException e) {
            throw new IOException("Release version is invalid", e);
        }
    }

    private static String toHex(byte[] bytes) {
        StringBuilder out = new StringBuilder(bytes.length * 2);
        for (byte value : bytes) out.append(String.format(java.util.Locale.ROOT, "%02x", value & 0xff));
        return out.toString();
    }

    private static String formatBytes(long bytes) {
        return String.format(java.util.Locale.getDefault(), "%.1f Mo", bytes / (1024.0 * 1024.0));
    }

    private int dp(int value) {
        return Math.round(value * activity.getResources().getDisplayMetrics().density);
    }

    private static final class UpdateInfo {
        final String version;
        final String name;
        final String notes;
        final String downloadUrl;
        final String sha256;
        final long size;

        UpdateInfo(String version, String name, String notes, String downloadUrl, String sha256, long size) {
            this.version = version;
            this.name = name;
            this.notes = notes;
            this.downloadUrl = downloadUrl;
            this.sha256 = sha256;
            this.size = size;
        }
    }
}
