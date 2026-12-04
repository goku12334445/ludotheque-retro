package fr.ludotheque.retro;

import android.content.res.AssetFileDescriptor;
import android.content.res.AssetManager;
import android.text.Html;

import java.io.BufferedInputStream;
import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URL;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Enumeration;
import java.util.LinkedHashMap;
import java.util.Iterator;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.json.JSONArray;
import org.json.JSONObject;

public class AssetServer {
    private static final long SHARE_TTL = 60L * 60L * 1000L;
    private static final int PORT = 45678;
    private static final int SHARE_MAX = 120 * 1024 * 1024;

    private final AssetManager assets;
    private final String root;
    private final ExecutorService pool = Executors.newCachedThreadPool(r -> {
        Thread t = new Thread(r, "ludotheque-assets");
        t.setDaemon(true);
        return t;
    });
    private ServerSocket socket;
    private volatile boolean running;
    private volatile byte[] shareData;
    private volatile String shareToken;
    private volatile long shareTime;

    public AssetServer(AssetManager assets, String root) {
        this.assets = assets;
        this.root = root;
    }

    public void start() throws IOException {
        socket = new ServerSocket();
        socket.setReuseAddress(true);
        socket.bind(new InetSocketAddress(InetAddress.getByName("0.0.0.0"), PORT), 50);
        running = true;
        pool.execute(this::loop);
    }

    public int getPort() {
        return socket.getLocalPort();
    }

    public void stop() {
        running = false;
        try {
            if (socket != null) socket.close();
        } catch (IOException ignored) {
        }
        pool.shutdownNow();
    }

    private void loop() {
        while (running) {
            try {
                Socket client = socket.accept();
                pool.execute(() -> handle(client));
            } catch (IOException e) {
                if (running) continue;
            }
        }
    }

    private void handle(Socket client) {
        try {
            client.setSoTimeout(30000);
            InputStream in = new BufferedInputStream(client.getInputStream());
            String request = readLine(in);
            if (request == null || request.isEmpty()) return;
            String[] parts = request.split(" ");
            if (parts.length < 2) return;
            String method = parts[0];
            String rawPath = parts[1];
            Map<String, String> headers = new LinkedHashMap<>();
            String line;
            while ((line = readLine(in)) != null && !line.isEmpty()) {
                int i = line.indexOf(':');
                if (i > 0) headers.put(line.substring(0, i).trim().toLowerCase(Locale.ROOT), line.substring(i + 1).trim());
            }

            String query = "";
            int q = rawPath.indexOf('?');
            if (q >= 0) {
                query = rawPath.substring(q + 1);
                rawPath = rawPath.substring(0, q);
            }
            String path = decode(rawPath);
            if (path == null || path.contains("..") || path.indexOf('\0') >= 0) {
                sendText(client, 404, "Introuvable");
                return;
            }
            path = path.replace('\\', '/');
            if (!path.startsWith("/")) path = "/" + path;
            boolean local = client.getInetAddress().isLoopbackAddress();

            if (path.equals("/api/share")) {
                if (!local) {
                    sendText(client, 403, "Interdit");
                    return;
                }
                if (method.equals("GET") || method.equals("HEAD")) {
                    sendBytes(client, 200, "application/json; charset=utf-8", "{\"ok\":true}".getBytes(StandardCharsets.UTF_8), true, method.equals("HEAD"));
                    return;
                }
                if (!method.equals("POST")) {
                    sendText(client, 405, "Méthode non autorisée");
                    return;
                }
                int len;
                try {
                    len = Integer.parseInt(headers.getOrDefault("content-length", "0").trim());
                } catch (NumberFormatException e) {
                    len = 0;
                }
                if (len <= 0 || len > SHARE_MAX) {
                    sendText(client, 413, "Partage trop volumineux");
                    return;
                }
                byte[] body = readFully(in, len);
                String text = new String(body, StandardCharsets.UTF_8).trim();
                if (!text.startsWith("{") || !text.contains("\"jeux\"")) {
                    sendText(client, 400, "Données invalides");
                    return;
                }
                String ip = lanIp();
                if (ip == null) {
                    shareData = null;
                    shareToken = null;
                    sendText(client, 503, "Aucun réseau local. Connecte l'appareil au Wi-Fi.");
                    return;
                }
                shareData = body;
                shareToken = randomHex();
                shareTime = System.currentTimeMillis();
                String url = "http://" + ip + ":" + getPort() + "/api/export?t=" + shareToken;
                String json = "{\"ok\":true,\"url\":\"" + url + "\"}";
                sendBytes(client, 200, "application/json; charset=utf-8", json.getBytes(StandardCharsets.UTF_8), true, false);
                return;
            }

            if (path.equals("/api/export")) {
                if (method.equals("OPTIONS")) {
                    String head = "HTTP/1.1 204 No Content\r\nAccess-Control-Allow-Origin: *\r\nAccess-Control-Allow-Methods: GET, HEAD, OPTIONS\r\nAccess-Control-Allow-Headers: *\r\nAccess-Control-Allow-Private-Network: true\r\nAccess-Control-Max-Age: 600\r\nConnection: close\r\n\r\n";
                    client.getOutputStream().write(head.getBytes(StandardCharsets.UTF_8));
                    return;
                }
                if (!method.equals("GET") && !method.equals("HEAD")) {
                    sendText(client, 405, "Méthode non autorisée");
                    return;
                }
                byte[] data = shareData;
                String expected = shareToken;
                long at = shareTime;
                String token = param(query, "t");
                if (data == null || expected == null || token == null || !expected.equals(token) || System.currentTimeMillis() - at > SHARE_TTL) {
                    sendText(client, 403, "Lien invalide ou expiré. Réaffiche le QR sur l'autre appareil.");
                    return;
                }
                sendBytes(client, 200, "application/json; charset=utf-8", data, true, method.equals("HEAD"));
                return;
            }

            if (path.equals("/api/lookup")) {
                if (!method.equals("GET")) {
                    sendText(client, 405, "Methode non autorisee");
                    return;
                }
                try {
                    String json = lookupOnline(param(query, "code"), param(query, "q"), param(query, "key"));
                    sendBytes(client, 200, "application/json; charset=utf-8", json.getBytes(StandardCharsets.UTF_8), true, false);
                } catch (Exception e) {
                    String msg = e.getMessage() == null || e.getMessage().isEmpty() ? "Recherche impossible" : e.getMessage();
                    String json = new JSONObject().put("error", msg).toString();
                    sendBytes(client, 404, "application/json; charset=utf-8", json.getBytes(StandardCharsets.UTF_8), true, false);
                }
                return;
            }

            if (!local) {
                sendText(client, 403, "Interdit");
                return;
            }
            if (!method.equals("GET") && !method.equals("HEAD")) {
                sendText(client, 405, "Méthode non autorisée");
                return;
            }
            if (path.equals("/")) path = "/index.html";

            String asset = root + path;
            if (path.startsWith("/consoleimg/")) {
                asset = consoleImage(path.substring("/consoleimg/".length()));
            }
            if (asset == null || !exists(asset)) {
                sendText(client, 404, "Introuvable");
                return;
            }
            long length = length(asset);
            String range = headers.get("range");
            long start = 0, end = length - 1;
            boolean partial = false;
            if (range != null && range.startsWith("bytes=")) {
                String[] r = range.substring(6).split("-", -1);
                try {
                    if (r[0].isEmpty()) {
                        long suffix = Long.parseLong(r[1]);
                        start = Math.max(0, length - suffix);
                    } else {
                        start = Long.parseLong(r[0]);
                        if (!r[1].isEmpty()) end = Math.min(length - 1, Long.parseLong(r[1]));
                    }
                    if (start <= end && start < length) partial = true;
                    else {
                        client.getOutputStream().write(("HTTP/1.1 416 Range Not Satisfiable\r\nContent-Range: bytes */" + length + "\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.UTF_8));
                        return;
                    }
                } catch (NumberFormatException ignored) {
                    start = 0;
                    end = length - 1;
                    partial = false;
                }
            }
            long count = end - start + 1;
            OutputStream out = client.getOutputStream();
            StringBuilder head = new StringBuilder();
            head.append(partial ? "HTTP/1.1 206 Partial Content\r\n" : "HTTP/1.1 200 OK\r\n");
            head.append("Content-Type: ").append(mime(asset)).append("\r\n");
            head.append("Content-Length: ").append(count).append("\r\n");
            head.append("Accept-Ranges: bytes\r\n");
            head.append("Cache-Control: max-age=3600\r\n");
            head.append("Access-Control-Allow-Origin: *\r\n");
            head.append("Connection: close\r\n");
            if (partial) head.append("Content-Range: bytes ").append(start).append('-').append(end).append('/').append(length).append("\r\n");
            head.append("\r\n");
            out.write(head.toString().getBytes(StandardCharsets.UTF_8));
            if (!method.equals("HEAD") && count > 0) {
                try (InputStream file = assets.open(asset)) {
                    skipFully(file, start);
                    copy(file, out, count);
                }
            }
            out.flush();
        } catch (Exception ignored) {
        } finally {
            try {
                client.close();
            } catch (IOException ignored) {
            }
        }
    }

    private static final String[] CONSOLE_NAMES = {
        "PlayStation 5", "PlayStation 4", "PlayStation 3", "PlayStation 2", "PlayStation",
        "Nintendo Switch 2", "Nintendo Switch", "Nintendo 3DS", "Nintendo DS", "Nintendo 64",
        "Super Nintendo", "Game Boy Advance", "Game Boy Color", "Game Boy", "GameCube", "NES",
        "Mega Drive", "Master System", "Game Gear", "Dreamcast", "Saturn", "Sega CD",
        "Xbox Series", "Xbox One", "Xbox 360", "Xbox", "Atari 2600", "Neo Geo", "PC Engine",
        "PSP", "PS Vita"
    };
    private static final String[][] CONSOLE_ALIASES = {
        {"ps5", "PlayStation 5"}, {"ps4", "PlayStation 4"}, {"ps3", "PlayStation 3"},
        {"ps2", "PlayStation 2"}, {"ps1", "PlayStation"}, {"psp", "PSP"}, {"vita", "PS Vita"},
        {"switch", "Nintendo Switch"}, {"gba", "Game Boy Advance"}, {"snes", "Super Nintendo"},
        {"n64", "Nintendo 64"}, {"genesis", "Mega Drive"}, {"gamecube", "GameCube"},
        {"xbox series", "Xbox Series"}, {"xbox one", "Xbox One"}
    };

    private static String lookupOnline(String rawCode, String rawTitle, String rawKey) throws Exception {
        String code = rawCode == null ? "" : rawCode.replaceAll("\\D", "");
        String title = rawTitle == null ? "" : rawTitle.trim();
        String key = rawKey == null ? "" : rawKey.trim();
        if (code.length() > 14) code = code.substring(0, 14);
        if (code.isEmpty() && title.isEmpty()) throw new Exception("Donne un code-barres ou un titre");
        if (!code.isEmpty() && code.length() < 8) throw new Exception("Code-barres invalide");
        JSONObject game = new JSONObject();
        JSONArray sources = new JSONArray();
        Exception upcError = null;
        if (!code.isEmpty()) {
            try {
                JSONObject upc = upcLookup(code);
                if (upc != null) {
                    game = upc;
                    sources.put("UPCitemdb");
                }
            } catch (Exception exc) {
                upcError = exc;
            }
        }
        String search = !title.isEmpty() ? title : game.optString("titre", "");
        if (game.optString("titre", "").trim().isEmpty() && !title.isEmpty()) {
            try {
                JSONObject wiki = wikiLookup(title);
                if (wiki != null) {
                    mergeMissing(game, wiki);
                    sources.put("Wikip\u00e9dia");
                }
            } catch (Exception ignored) {
            }
            search = !title.isEmpty() ? title : game.optString("titre", "");
        }
        if (!game.optString("titre", "").trim().isEmpty() && game.optString("description", "").trim().isEmpty()) {
            try {
                String clean = game.optString("titre", "")
                        .replaceFirst("(?i)\\s+-\\s+(PlayStation|Xbox|Nintendo).*$", "").trim();
                JSONObject wiki = wikiLookup(clean.isEmpty() ? game.optString("titre", "") : clean);
                if (wiki != null && !wiki.optString("description", "").trim().isEmpty()) {
                    game.put("description", wiki.optString("description", "").trim());
                    sources.put("Wikip\u00e9dia");
                }
            } catch (Exception ignored) {
            }
        }
        if (!search.isEmpty() && !key.isEmpty()) {
            try {
                JSONObject rawg = rawgLookup(search, key, game.optString("plateforme", ""));
                if (rawg != null) {
                    mergeMissing(game, rawg);
                    sources.put("RAWG");
                }
            } catch (Exception ignored) {
            }
        }
        if (game.optString("titre", "").trim().isEmpty()) {
            if (upcError != null) {
                String message = upcError.getMessage() == null ? "" : upcError.getMessage();
                if (message.contains("(429)")) {
                    throw new Exception("UPCitemdb est saturé (limite atteinte). Réessaie dans une minute ou cherche par titre.");
                }
                throw new Exception("UPCitemdb ne répond pas. Vérifie Internet ou cherche par titre.");
            }
            throw new Exception("Aucun jeu trouvé pour ce code. Vérifie le code-barres ou cherche par titre.");
        }
        if (game.optString("console", "").isEmpty()) {
            game.put("console", guessConsole(game.optString("titre", ""), game.optString("plateforme", ""), game.optString("marque", "")));
        }
        JSONObject out = new JSONObject();
        out.put("ok", true);
        out.put("code", code);
        out.put("sources", sources);
        out.put("game", game);
        return out.toString();
    }

    private static void mergeMissing(JSONObject target, JSONObject source) {
        Iterator<String> keys = source.keys();
        while (keys.hasNext()) {
            String k = keys.next();
            if (k.equals("note")) {
                double targetNote = target.optDouble("note", 0);
                double sourceNote = source.optDouble("note", 0);
                if (sourceNote > 0 && targetNote <= 0) {
                    try { target.put(k, sourceNote); } catch (Exception ignored) { }
                }
                continue;
            }
            String v = source.optString(k, "");
            if (!v.isEmpty() && target.optString(k, "").isEmpty()) {
                try {
                    target.put(k, source.get(k));
                } catch (Exception ignored) {
                }
            }
        }
    }

    private static JSONObject upcLookup(String code) throws Exception {
        Exception apiError = null;
        try {
            String url = "https://api.upcitemdb.com/prod/trial/lookup?upc=" + URLEncoder.encode(code, "UTF-8");
            JSONObject data = getJson(url);
            JSONArray items = data.optJSONArray("items");
            if (items != null && items.length() > 0) {
                JSONObject item = items.optJSONObject(0);
                if (item != null) {
                    String title = item.optString("title", "").trim();
                    String description = item.optString("description", "").trim();
                    String brand = item.optString("brand", "").trim();
                    String platform = item.optString("model", "").trim();
                    String image = "";
                    JSONArray images = item.optJSONArray("images");
                    if (images != null && images.length() > 0) image = images.optString(0, "");
                    if (!title.isEmpty()) {
                        JSONObject g = new JSONObject();
                        g.put("titre", title);
                        g.put("description", description);
                        g.put("marque", brand);
                        g.put("image", image);
                        g.put("plateforme", platform);
                        g.put("note", 0);
                        g.put("console", guessConsole(title, description, platform, brand));
                        return g;
                    }
                }
            }
        } catch (Exception exc) {
            apiError = exc;
        }
        JSONObject fallback = upcHtmlLookup(code);
        if (fallback != null) return fallback;
        if (apiError != null) {
            String message = apiError.getMessage() == null ? "" : apiError.getMessage();
            if (!message.contains("(400)") && !message.contains("(404)")) throw apiError;
        }
        return null;
    }

    private static String cleanHtml(String value) {
        if (value == null) return "";
        String text = Html.fromHtml(value, Html.FROM_HTML_MODE_LEGACY).toString();
        return text.replaceAll("\\s+", " ").trim();
    }

    private static JSONObject upcHtmlLookup(String code) {
        try {
            String text = getText("https://www.upcitemdb.com/upc/" + URLEncoder.encode(code, "UTF-8"));
            Matcher titleMatch = Pattern.compile("<title>(.*?)</title>", Pattern.CASE_INSENSITIVE | Pattern.DOTALL).matcher(text);
            if (!titleMatch.find()) return null;
            String title = cleanHtml(titleMatch.group(1))
                    .replaceFirst("(?i)^UPC\\s+\\d+\\s*-\\s*", "")
                    .replaceFirst("(?i)\\s*\\|\\s*upcitemdb\\.com\\s*$", "")
                    .trim();
            if (title.isEmpty() || title.toLowerCase(Locale.ROOT).contains("upcitemdb")) return null;
            String brand = "";
            Matcher brandMatch = Pattern.compile("<td>\\s*Brand:\\s*</td>\\s*<td>(.*?)</td>",
                    Pattern.CASE_INSENSITIVE | Pattern.DOTALL).matcher(text);
            if (brandMatch.find()) brand = cleanHtml(brandMatch.group(1));
            JSONObject g = new JSONObject();
            g.put("titre", title);
            g.put("description", "");
            g.put("marque", brand);
            g.put("image", "");
            g.put("plateforme", "");
            g.put("note", 0);
            g.put("console", guessConsole(title, brand));
            return g;
        } catch (Exception ignored) {
            return null;
        }
    }

    private static JSONObject wikiLookup(String title) throws Exception {
        String query = "action=query&format=json&generator=search&gsrsearch=" + URLEncoder.encode(title, "UTF-8")
                + "&gsrlimit=1&prop=extracts&exintro=1&explaintext=1&exsentences=3&redirects=1";
        JSONObject data = getJson("https://fr.wikipedia.org/w/api.php?" + query);
        JSONObject q = data.optJSONObject("query");
        JSONObject pages = q == null ? null : q.optJSONObject("pages");
        if (pages == null) return null;
        Iterator<String> keys = pages.keys();
        while (keys.hasNext()) {
            JSONObject page = pages.optJSONObject(keys.next());
            String extract = page == null ? "" : page.optString("extract", "").trim();
            if (!extract.isEmpty()) {
                JSONObject g = new JSONObject();
                g.put("titre", page.optString("title", title));
                g.put("description", extract);
                return g;
            }
        }
        return null;
    }

    private static JSONObject rawgLookup(String title, String key, String platform) throws Exception {
        String q = URLEncoder.encode(title, "UTF-8");
        String url = "https://api.rawg.io/api/games?key=" + URLEncoder.encode(key, "UTF-8") + "&search=" + q + "&page_size=1";
        JSONObject data = getJson(url);
        JSONArray results = data.optJSONArray("results");
        if (results == null || results.length() == 0) return null;
        JSONObject item = results.optJSONObject(0);
        if (item == null) return null;
        String name = item.optString("name", "").trim();
        if (name.isEmpty()) return null;
        double rating = item.optDouble("rating", 0);
        StringBuilder plats = new StringBuilder();
        JSONArray platforms = item.optJSONArray("platforms");
        if (platforms != null) {
            for (int i = 0; i < platforms.length() && i < 3; i++) {
                JSONObject p = platforms.optJSONObject(i);
                JSONObject pl = p == null ? null : p.optJSONObject("platform");
                String pn = pl == null ? "" : pl.optString("name", "");
                if (!pn.isEmpty()) {
                    if (plats.length() > 0) plats.append(" . ");
                    plats.append(pn);
                }
            }
        }
        JSONObject g = new JSONObject();
        g.put("titre", name);
        g.put("description", "");
        g.put("marque", "");
        g.put("image", item.optString("background_image", ""));
        g.put("plateforme", plats.toString());
        g.put("note", rating > 0 ? Math.round(rating * 10.0) / 10.0 : 0);
        g.put("console", guessConsole(plats.toString(), platform, name));
        int id = item.optInt("id", 0);
        if (id > 0) {
            try {
                String detailUrl = "https://api.rawg.io/api/games/" + id + "?key=" + URLEncoder.encode(key, "UTF-8");
                JSONObject detail = getJson(detailUrl);
                String desc = detail.optString("description_raw", "").trim();
                if (!desc.isEmpty()) g.put("description", desc.length() > 1200 ? desc.substring(0, 1200) : desc);
            } catch (Exception ignored) {
            }
        }
        return g;
    }

    private static String getText(String url) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(8000);
        c.setReadTimeout(8000);
        c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 10) LudothequeRetro/1.2");
        c.setRequestProperty("Accept", "text/html");
        try {
            int status = c.getResponseCode();
            InputStream in = status >= 400 ? c.getErrorStream() : c.getInputStream();
            if (in == null) throw new IOException("Reponse vide (" + status + ")");
            StringBuilder sb = new StringBuilder();
            try (BufferedReader r = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
                char[] buf = new char[4096];
                int n;
                while ((n = r.read(buf)) > 0) sb.append(buf, 0, n);
            }
            if (status >= 400) throw new IOException("Page indisponible (" + status + ")");
            return sb.toString();
        } finally {
            c.disconnect();
        }
    }

    private static JSONObject getJson(String url) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(8000);
        c.setReadTimeout(8000);
        c.setRequestProperty("User-Agent", "LudothequeRetro/1.2");
        c.setRequestProperty("Accept", "application/json");
        try {
            int status = c.getResponseCode();
            InputStream in = status >= 400 ? c.getErrorStream() : c.getInputStream();
            if (in == null) throw new IOException("Reponse vide (" + status + ")");
            String text;
            try (BufferedReader r = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
                StringBuilder sb = new StringBuilder();
                char[] buf = new char[4096];
                int n;
                while ((n = r.read(buf)) > 0) sb.append(buf, 0, n);
                text = sb.toString();
            }
            if (status >= 400) throw new IOException("Service en ligne indisponible (" + status + ")");
            return new JSONObject(text);
        } finally {
            c.disconnect();
        }
    }

    private static String guessConsole(String... texts) {
        StringBuilder sb = new StringBuilder();
        for (String t : texts) if (t != null) sb.append(' ').append(t.toLowerCase(Locale.ROOT));
        String blob = sb.toString();
        String best = "";
        for (String name : CONSOLE_NAMES) {
            if (blob.contains(name.toLowerCase(Locale.ROOT)) && name.length() > best.length()) best = name;
        }
        if (!best.isEmpty()) return best;
        for (String[] pair : CONSOLE_ALIASES) {
            if (blob.contains(pair[0])) return pair[1];
        }
        return "";
    }

    private String lanIp() {
        String fallback = null;
        try {
            Enumeration<NetworkInterface> ifs = NetworkInterface.getNetworkInterfaces();
            while (ifs != null && ifs.hasMoreElements()) {
                NetworkInterface ni = ifs.nextElement();
                if (ni == null || !ni.isUp() || ni.isLoopback()) continue;
                String name = ni.getName() == null ? "" : ni.getName().toLowerCase(Locale.ROOT);
                Enumeration<InetAddress> addrs = ni.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    InetAddress a = addrs.nextElement();
                    if (!(a instanceof Inet4Address) || a.isLoopbackAddress() || a.isLinkLocalAddress()) continue;
                    if (!a.isSiteLocalAddress()) continue;
                    String ip = a.getHostAddress();
                    if (name.startsWith("wlan") || name.startsWith("ap") || name.startsWith("eth")) return ip;
                    if (fallback == null) fallback = ip;
                }
            }
        } catch (Exception ignored) {
        }
        return fallback;
    }

    private static String randomHex() {
        byte[] bytes = new byte[16];
        new SecureRandom().nextBytes(bytes);
        StringBuilder sb = new StringBuilder(32);
        for (byte b : bytes) sb.append(String.format(Locale.ROOT, "%02x", b));
        return sb.toString();
    }

    private static String param(String query, String key) {
        if (query == null || query.isEmpty()) return null;
        for (String pair : query.split("&")) {
            int i = pair.indexOf('=');
            String k = i >= 0 ? pair.substring(0, i) : pair;
            if (k.equals(key)) return i >= 0 ? decode(pair.substring(i + 1)) : "";
        }
        return null;
    }

    private String consoleImage(String raw) {
        String name = decode(raw);
        if (name == null) return null;
        String safe = name.replaceAll("[\\\\/:*?\"<>|]", "-").trim();
        while (safe.endsWith(".") || safe.endsWith(" ")) safe = safe.substring(0, safe.length() - 1);
        if (safe.isEmpty()) safe = "Autre";
        for (String ext : new String[]{".webp", ".png", ".jpg", ".jpeg"}) {
            String candidate = root + "/data/consoles-img/" + safe + ext;
            if (exists(candidate)) return candidate;
        }
        return null;
    }

    private boolean exists(String asset) {
        try (InputStream s = assets.open(asset)) {
            return true;
        } catch (IOException e) {
            return false;
        }
    }

    private long length(String asset) {
        try (AssetFileDescriptor fd = assets.openFd(asset)) {
            return fd.getLength();
        } catch (IOException e) {
            try (InputStream s = assets.open(asset); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                byte[] buf = new byte[8192];
                int n;
                while ((n = s.read(buf)) > 0) out.write(buf, 0, n);
                return out.size();
            } catch (IOException e2) {
                return 0;
            }
        }
    }

    private String mime(String asset) {
        String a = asset.toLowerCase(Locale.ROOT);
        if (a.endsWith(".html")) return "text/html; charset=utf-8";
        if (a.endsWith(".css")) return "text/css; charset=utf-8";
        if (a.endsWith(".js")) return "application/javascript; charset=utf-8";
        if (a.endsWith(".json")) return "application/json; charset=utf-8";
        if (a.endsWith(".webmanifest")) return "application/manifest+json; charset=utf-8";
        if (a.endsWith(".svg")) return "image/svg+xml";
        if (a.endsWith(".png")) return "image/png";
        if (a.endsWith(".jpg") || a.endsWith(".jpeg")) return "image/jpeg";
        if (a.endsWith(".webp")) return "image/webp";
        if (a.endsWith(".woff2")) return "font/woff2";
        if (a.endsWith(".webm")) return "video/webm";
        if (a.endsWith(".mp3")) return "audio/mpeg";
        if (a.endsWith(".ogg")) return "audio/ogg";
        if (a.endsWith(".txt")) return "text/plain; charset=utf-8";
        return "application/octet-stream";
    }

    private static String decode(String raw) {
        try {
            return URLDecoder.decode(raw.replace("+", "%2B"), "UTF-8");
        } catch (Exception e) {
            return null;
        }
    }

    private static String readLine(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        int c;
        while ((c = in.read()) >= 0) {
            if (c == '\n') break;
            if (c != '\r') out.write(c);
            if (out.size() > 8192) return null;
        }
        if (c < 0 && out.size() == 0) return null;
        return out.toString("UTF-8");
    }

    private static byte[] readFully(InputStream in, int len) throws IOException {
        byte[] data = new byte[len];
        int off = 0;
        while (off < len) {
            int n = in.read(data, off, len - off);
            if (n < 0) break;
            off += n;
        }
        return off == len ? data : Arrays.copyOf(data, off);
    }

    private static void skipFully(InputStream in, long n) throws IOException {
        while (n > 0) {
            long skipped = in.skip(n);
            if (skipped <= 0) {
                if (in.read() < 0) return;
                skipped = 1;
            }
            n -= skipped;
        }
    }

    private static void copy(InputStream in, OutputStream out, long limit) throws IOException {
        byte[] buf = new byte[16384];
        long left = limit;
        while (left > 0) {
            int n = in.read(buf, 0, (int) Math.min(buf.length, left));
            if (n < 0) break;
            out.write(buf, 0, n);
            left -= n;
        }
    }

    private static void sendBytes(Socket client, int status, String type, byte[] body, boolean cors, boolean head) {
        try {
            String reason = status == 200 ? "OK" : status == 403 ? "Forbidden" : status == 503 ? "Service Unavailable" : "OK";
            StringBuilder h = new StringBuilder();
            h.append("HTTP/1.1 ").append(status).append(' ').append(reason).append("\r\n");
            h.append("Content-Type: ").append(type).append("\r\n");
            h.append("Content-Length: ").append(body.length).append("\r\n");
            h.append("Cache-Control: no-store\r\n");
            if (cors) {
                h.append("Access-Control-Allow-Origin: *\r\n");
                h.append("Access-Control-Allow-Private-Network: true\r\n");
            }
            h.append("Connection: close\r\n\r\n");
            OutputStream out = client.getOutputStream();
            out.write(h.toString().getBytes(StandardCharsets.UTF_8));
            if (!head && body.length > 0) out.write(body);
            out.flush();
        } catch (IOException ignored) {
        }
    }

    private static void sendText(Socket client, int status, String text) {
        try {
            byte[] body = text.getBytes(StandardCharsets.UTF_8);
            String head = "HTTP/1.1 " + status + " Error\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Length: " + body.length + "\r\nCache-Control: no-store\r\nAccess-Control-Allow-Origin: *\r\nConnection: close\r\n\r\n";
            OutputStream out = client.getOutputStream();
            out.write(head.getBytes(StandardCharsets.UTF_8));
            out.write(body);
            out.flush();
        } catch (IOException ignored) {
        }
    }
}
