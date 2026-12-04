package fr.ludotheque.retro;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.AtomicFile;
import android.view.KeyEvent;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

public class MainActivity extends Activity {
    private static final int PICK_FILE = 41;
    private static final int ASK_CAMERA = 42;
    private WebView web;
    private AssetServer server;
    private AppUpdater updater;
    private ValueCallback<Uri[]> pendingFiles;
    private Uri cameraUri;
    private File cameraFile;
    private AtomicFile localFile;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        try {
            server = new AssetServer(getAssets(), "www");
            server.start();
        } catch (Exception e) {
            Toast.makeText(this, "Impossible de démarrer l’application.", Toast.LENGTH_LONG).show();
            finish();
            return;
        }

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                if (updater == null) updater = new AppUpdater(MainActivity.this);
                updater.checkIfNeeded();
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> {
                    for (String r : request.getResources()) {
                        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)) {
                            request.grant(new String[]{r});
                            return;
                        }
                    }
                    request.deny();
                });
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (pendingFiles != null) pendingFiles.onReceiveValue(null);
                pendingFiles = callback;
                cameraUri = null;
                cameraFile = null;

                String[] accept = params.getAcceptTypes();
                boolean image = false;
                if (accept != null) {
                    for (String a : accept) {
                        if (a != null && a.trim().toLowerCase(Locale.ROOT).startsWith("image/")) {
                            image = true;
                            break;
                        }
                    }
                }

                if (image && params.isCaptureEnabled()) {
                    Intent cam = cameraIntent();
                    if (cam != null) {
                        try {
                            startActivityForResult(cam, PICK_FILE);
                            return true;
                        } catch (Exception ignored) {
                        }
                    }
                }

                Intent pick = new Intent(Intent.ACTION_GET_CONTENT);
                pick.addCategory(Intent.CATEGORY_OPENABLE);
                pick.setType(image ? "image/*" : "*/*");
                Intent chooser;
                if (image) {
                    chooser = Intent.createChooser(pick, "Prendre ou choisir une photo");
                    Intent cam = cameraIntent();
                    if (cam != null) chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{cam});
                } else {
                    chooser = Intent.createChooser(pick, "Choisir un fichier");
                }
                try {
                    startActivityForResult(chooser, PICK_FILE);
                } catch (Exception e) {
                    pendingFiles = null;
                    return false;
                }
                return true;
            }
        });

        setContentView(web);
        if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.CAMERA}, ASK_CAMERA);
        }
        localFile = new AtomicFile(new File(getFilesDir(), "ludo-local.json"));
        web.addJavascriptInterface(new Bridge(), "LudoNative");
        web.loadUrl("http://127.0.0.1:" + server.getPort() + "/index.html?offline=1");
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (updater != null) {
            updater.onResume();
            updater.checkIfNeeded();
        }
    }

    public class Bridge {
        @JavascriptInterface
        public synchronized String loadLocal() {
            try {
                FileInputStream in = localFile.openRead();
                try {
                    java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
                    byte[] buf = new byte[8192];
                    int n;
                    while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                    return out.toString(StandardCharsets.UTF_8.name());
                } finally {
                    in.close();
                }
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public synchronized void saveLocal(String json) {
            FileOutputStream out = null;
            try {
                out = localFile.startWrite();
                out.write(json.getBytes(StandardCharsets.UTF_8));
                localFile.finishWrite(out);
            } catch (Exception e) {
                if (out != null) localFile.failWrite(out);
            }
        }

        @JavascriptInterface
        public void shareJson(String json, String name) {
            new Thread(() -> {
                try {
                    File dir = new File(getCacheDir(), "share");
                    if (!dir.exists() && !dir.mkdirs()) throw new Exception("dossier");
                    String safe = name == null ? "ludotheque.json" : name.replaceAll("[^A-Za-z0-9._-]", "_");
                    File file = new File(dir, safe);
                    try (OutputStreamWriter out = new OutputStreamWriter(new FileOutputStream(file), StandardCharsets.UTF_8)) {
                        out.write(json);
                    }
                    Uri uri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".fileprovider", file);
                    Intent send = new Intent(Intent.ACTION_SEND);
                    send.setType("application/json");
                    send.putExtra(Intent.EXTRA_STREAM, uri);
                    send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    runOnUiThread(() -> {
                        try {
                            startActivity(Intent.createChooser(send, "Partager la sauvegarde"));
                        } catch (Exception e) {
                            Toast.makeText(MainActivity.this, "Aucune application de partage.", Toast.LENGTH_LONG).show();
                        }
                    });
                } catch (Exception e) {
                    runOnUiThread(() -> Toast.makeText(MainActivity.this, "Partage impossible.", Toast.LENGTH_LONG).show());
                }
            }).start();
        }
    }

    private Intent cameraIntent() {
        cameraUri = null;
        cameraFile = null;
        try {
            File dir = new File(getCacheDir(), "camera");
            if (!dir.exists() && !dir.mkdirs()) return null;
            File file = File.createTempFile("photo-", ".jpg", dir);
            Uri uri = FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", file);
            Intent intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            intent.putExtra(MediaStore.EXTRA_OUTPUT, uri);
            intent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            cameraFile = file;
            cameraUri = uri;
            return intent;
        } catch (Exception e) {
            cameraUri = null;
            cameraFile = null;
            return null;
        }
    }

    private Uri saveThumbnail(Bitmap bitmap) {
        try {
            File dir = new File(getCacheDir(), "camera");
            if (!dir.exists() && !dir.mkdirs()) return null;
            File file = File.createTempFile("shot-", ".jpg", dir);
            try (FileOutputStream out = new FileOutputStream(file)) {
                bitmap.compress(Bitmap.CompressFormat.JPEG, 92, out);
            }
            return FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", file);
        } catch (Exception e) {
            return null;
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        if (request != PICK_FILE) {
            super.onActivityResult(request, result, data);
            return;
        }
        Uri[] files = null;
        if (result == RESULT_OK) {
            if (data != null && data.getClipData() != null) {
                int n = data.getClipData().getItemCount();
                files = new Uri[n];
                for (int i = 0; i < n; i++) files[i] = data.getClipData().getItemAt(i).getUri();
            } else if (data != null && data.getData() != null) {
                files = new Uri[]{data.getData()};
            } else if (cameraUri != null && cameraFile != null && cameraFile.length() > 0) {
                files = new Uri[]{cameraUri};
            } else if (data != null && data.getExtras() != null && data.getExtras().get("data") instanceof Bitmap) {
                Uri saved = saveThumbnail((Bitmap) data.getExtras().get("data"));
                if (saved != null) files = new Uri[]{saved};
            }
        }
        if (pendingFiles != null) pendingFiles.onReceiveValue(files);
        pendingFiles = null;
        cameraUri = null;
        cameraFile = null;
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK && web != null && web.canGoBack()) {
            web.goBack();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    protected void onDestroy() {
        if (updater != null) updater.close();
        if (server != null) server.stop();
        if (web != null) web.destroy();
        super.onDestroy();
    }
}
