#!/usr/bin/env python3
"""Ludothèque rétro : petit serveur local, aucune dépendance (Python 3.8+).

Tout est enregistré sur ton disque, à côté de ce fichier :
  data/catalogue.json     -> les fiches (titre, console, note, état, notice, description)
  images/<Console>/...    -> les photos, rangées par console
  data/corbeille/         -> photos supprimées ou remplacées (tu peux les récupérer)
"""
import hmac, html, json, os, re, secrets, shutil, socket, subprocess, sys, threading, time, unicodedata, urllib.parse, urllib.request, uuid, webbrowser
from base64 import b64encode
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

ROOT = Path(__file__).resolve().parent
DATA, IMAGES = ROOT / "data", ROOT / "images"
MUSIC = ROOT / "music"
FONTS = ROOT / "fonts"
TRASH, DB, BACKUP = DATA / "corbeille", DATA / "catalogue.json", DATA / "catalogue.backup.json"
CONSOLES = ROOT / "consoles.json"
CIMG = DATA / "consoles-img"          # photos des consoles (cache Wikipédia ou tes propres fichiers)
CIMG_SEM = threading.Semaphore(4)     # 4 téléchargements en parallèle au maximum
CIMG_LOCKS, CIMG_FAIL = {}, {}        # verrou par console ; échecs réseau récents (en mémoire)
WIKI_API = "https://en.wikipedia.org/w/api.php"
UA = "LudothequeRetro/1.0 (usage personnel, Python urllib)"
HOST, FIRST_PORT = "127.0.0.1", 8765
LOCK = threading.Lock()
REV = [0]  # compteur de modifications : les écrans se rafraîchissent quand il change
MAX_BODY = 20 * 1024 * 1024
ETATS = {"neuf", "tresbon", "bon", "correct", "abime"}
ID_RE = re.compile(r"[\w-]{1,64}")
STATIC = {"/": "index.html", "/index.html": "index.html", "/style.css": "style.css", "/app.js": "app.js",
          "/qrcode.js": "qrcode.js", "/jsQR.js": "jsQR.js", "/detour.js": "detour.js",
          "/consoles.json": "consoles.json", "/data/catalogue.json": "data/catalogue.json",
          "/manifest.webmanifest": "manifest.webmanifest", "/sw.js": "sw.js", "/icon.svg": "icon.svg",
          "/icon-192.png": "icon-192.png", "/icon-512.png": "icon-512.png", "/fonts.css": "fonts.css"}
MIME = {".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
        ".js": "application/javascript; charset=utf-8", ".json": "application/json; charset=utf-8",
        ".webmanifest": "application/manifest+json; charset=utf-8", ".svg": "image/svg+xml",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp",
        ".woff2": "font/woff2",
        ".webm": "video/webm", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".txt": "text/plain; charset=utf-8"}


class ApiError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


# ---------- Outils ----------
def safe_dir(name):
    return re.sub(r'[\\/:*?"<>|]', "-", str(name)).strip(" .") or "Autre"


def slug(text):
    t = unicodedata.normalize("NFKD", str(text)).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")[:40] or "jeu"


def image_ext(data):
    if data[:3] == b"\xff\xd8\xff":
        return ".jpg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return ".png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ".webp"
    return None


def read_catalogue():
    try:
        return json.loads(CONSOLES.read_text(encoding="utf-8"))
    except Exception:
        return []


def ensure_dirs(names):
    for d in (DATA, TRASH, IMAGES, CIMG, MUSIC):
        d.mkdir(exist_ok=True)
    for n in names:
        (IMAGES / safe_dir(n)).mkdir(exist_ok=True)


# ---------- Photos des consoles ----------
def cimg_find(name):
    base = safe_dir(name)
    for ext in (".webp", ".png", ".jpg", ".jpeg"):
        f = CIMG / (base + ext)
        if f.is_file():
            return f
    return None


def http_get(url, limit=6 * 1024 * 1024):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=8) as r:
        data = r.read(limit + 1)
    if len(data) > limit:
        raise ValueError("image trop grosse")
    return data


LOOKUP_CACHE = {}
LOOKUP_ALIASES = {
    "ps5": "PlayStation 5", "playstation 5": "PlayStation 5", "ps4": "PlayStation 4",
    "playstation 4": "PlayStation 4", "ps3": "PlayStation 3", "playstation 3": "PlayStation 3",
    "ps2": "PlayStation 2", "playstation 2": "PlayStation 2", "ps1": "PlayStation",
    "playstation": "PlayStation", "psp": "PSP", "ps vita": "PS Vita", "vita": "PS Vita",
    "switch": "Nintendo Switch", "nintendo switch": "Nintendo Switch",
    "switch 2": "Nintendo Switch 2", "xbox series": "Xbox Series", "xbox one": "Xbox One",
    "xbox 360": "Xbox 360", "xbox": "Xbox", "game boy advance": "Game Boy Advance",
    "game boy color": "Game Boy Color", "game boy": "Game Boy", "gba": "Game Boy Advance",
    "gba sp": "Game Boy Advance", "nintendo ds": "Nintendo DS", "3ds": "Nintendo 3DS",
    "nintendo 3ds": "Nintendo 3DS", "gamecube": "GameCube", "nintendo 64": "Nintendo 64",
    "n64": "Nintendo 64", "super nintendo": "Super Nintendo", "snes": "Super Nintendo",
    "nes": "NES", "famicom": "NES", "mega drive": "Mega Drive", "genesis": "Mega Drive",
    "master system": "Master System", "game gear": "Game Gear", "dreamcast": "Dreamcast",
    "saturn": "Saturn", "sega cd": "Sega CD", "atari 2600": "Atari 2600",
    "neo geo": "Neo Geo", "pc engine": "PC Engine", "turbografx": "PC Engine",
}


def _lookup_console(*texts):
    blob = " ".join(str(t or "") for t in texts).lower()
    try:
        with LOCK:
            db = load_db()
        names = [str(c.get("name", "")) for c in read_catalogue()] + [str(c) for c in db.get("consoles", [])]
    except Exception:
        names = []
    best = ""
    for name in names:
        if name and name.lower() in blob and len(name) > len(best):
            best = name
    if best:
        return best
    for alias, name in sorted(LOOKUP_ALIASES.items(), key=lambda x: -len(x[0])):
        if alias in blob:
            return name
    return ""


def _clean_html(value):
    text = re.sub(r"<[^>]+>", " ", value or "")
    return re.sub(r"\s+", " ", html.unescape(text)).strip()


def _upc_html_lookup(code):
    """Secours quand l'API UPCitemdb est limitée : la fiche publique contient le titre."""
    try:
        page = http_get("https://www.upcitemdb.com/upc/" + urllib.parse.quote(code), 512 * 1024)
        text = page.decode("utf-8", "replace")
    except Exception:
        return None
    match = re.search(r"<title>(.*?)</title>", text, re.S | re.I)
    if not match:
        return None
    title = _clean_html(match.group(1))
    title = re.sub(r"^UPC\s+\d+\s*-\s*", "", title, flags=re.I)
    title = re.sub(r"\s*\|\s*upcitemdb\.com\s*$", "", title, flags=re.I).strip()
    if not title or "upcitemdb" in title.lower():
        return None
    brand = ""
    brand_match = re.search(r"<td>\s*Brand:\s*</td>\s*<td>(.*?)</td>", text, re.S | re.I)
    if brand_match:
        brand = _clean_html(brand_match.group(1))
    return {"titre": title, "description": "", "marque": brand, "image": "",
            "plateforme": "", "note": 0, "console": _lookup_console(title, brand)}


def _upc_lookup(code):
    error = None
    try:
        url = "https://api.upcitemdb.com/prod/trial/lookup?upc=" + urllib.parse.quote(code)
        data = json.loads(http_get(url, 1024 * 1024))
        items = data.get("items") or []
        if items:
            item = items[0] or {}
            title = str(item.get("title") or "").strip()
            description = str(item.get("description") or item.get("offers", [{}])[0].get("description") or "").strip()
            brand = str(item.get("brand") or "").strip()
            images = item.get("images") or []
            image = str(images[0]).strip() if images else ""
            platform = str(item.get("model") or "").strip()
            return {"titre": title, "description": description, "marque": brand, "image": image,
                    "plateforme": platform, "console": _lookup_console(title, description, platform, brand)}
    except Exception as exc:
        error = exc
    fallback = _upc_html_lookup(code)
    if fallback:
        return fallback
    if error is not None:
        if getattr(error, "code", 0) in (400, 404):
            return None
        raise error
    return None


def _rawg_lookup(title, key, platform=""):
    if not key or not title:
        return None
    q = urllib.parse.urlencode({"key": key, "search": title, "page_size": 1})
    data = json.loads(http_get("https://api.rawg.io/api/games?" + q, 1024 * 1024))
    results = data.get("results") or []
    if not results:
        return None
    game = results[0] or {}
    note = game.get("rating")
    out = {
        "titre": str(game.get("name") or "").strip(),
        "image": str(game.get("background_image") or "").strip(),
        "note": round(float(note), 1) if isinstance(note, (int, float)) and note > 0 else 0,
        "plateforme": " · ".join(str(p.get("platform", {}).get("name") or "") for p in (game.get("platforms") or [])[:3]).strip(" ·"),
    }
    out["console"] = _lookup_console(out["plateforme"], platform, out["titre"])
    if not out["titre"]:
        return None
    try:
        detail_url = "https://api.rawg.io/api/games/" + str(game.get("id")) + "?" + urllib.parse.urlencode({"key": key})
        detail = json.loads(http_get(detail_url, 2 * 1024 * 1024))
        desc = str(detail.get("description_raw") or "").strip()
        if desc:
            out["description"] = desc[:1200]
    except Exception:
        pass
    return out


def _wiki_lookup(title):
    p = {"action": "query", "format": "json", "generator": "search", "gsrsearch": title, "gsrlimit": "1",
         "prop": "extracts", "exintro": "1", "explaintext": "1", "exsentences": "3", "redirects": "1"}
    data = json.loads(http_get(WIKI_API + "?" + urllib.parse.urlencode(p), 1024 * 1024))
    for page in (data.get("query", {}).get("pages") or {}).values():
        extract = str(page.get("extract") or "").strip()
        if extract:
            return {"titre": str(page.get("title") or title), "description": extract}
    return None


def lookup_online(code="", title="", key=""):
    code = re.sub(r"\D", "", str(code or ""))[:14]
    title = str(title or "").strip()[:120]
    if not code and not title:
        raise ApiError("Donne un code-barres ou un titre")
    cache_key = (code or title.lower(), bool(key))
    hit = LOOKUP_CACHE.get(cache_key)
    if hit and time.time() - hit[0] < 3600:
        return hit[1]
    sources, game = [], {}
    upc_error = None
    if code:
        if len(code) < 8:
            raise ApiError("Code-barres invalide")
        try:
            game = _upc_lookup(code) or {}
            if game:
                sources.append("UPCitemdb")
        except Exception as exc:
            upc_error = exc
            game = {}
    if not game.get("titre") and title:
        try:
            wiki = _wiki_lookup(title)
            if wiki:
                game.update(wiki)
                sources.append("Wikipédia")
        except Exception:
            pass
    if game.get("titre") and not game.get("description"):
        try:
            wiki = _wiki_lookup(re.sub(r"\s+[-–]\s+(PlayStation|Xbox|Nintendo).*$", "", game["titre"], flags=re.I))
            if wiki and wiki.get("description"):
                game["description"] = wiki["description"]
                if "Wikipédia" not in sources:
                    sources.append("Wikipédia")
        except Exception:
            pass
    search_title = title or game.get("titre", "")
    if search_title:
        try:
            rawg = _rawg_lookup(search_title, key, game.get("plateforme", ""))
            if rawg:
                for k, v in rawg.items():
                    if v and not game.get(k):
                        game[k] = v
                sources.append("RAWG")
        except Exception:
            pass
    if not game.get("titre"):
        if getattr(upc_error, "code", 0) == 429:
            raise ApiError("UPCitemdb est saturé (limite atteinte). Réessaie dans une minute ou cherche par titre.", 503)
        if upc_error is not None:
            raise ApiError("UPCitemdb ne répond pas. Vérifie Internet ou cherche par titre.", 503)
        raise ApiError("Aucun jeu trouvé pour ce code. Vérifie le code-barres ou cherche par titre.", 404)
    game.setdefault("console", _lookup_console(game.get("titre"), game.get("plateforme"), game.get("marque")))
    game.setdefault("note", 0)
    result = {"ok": True, "code": code, "sources": sources, "game": game}
    LOOKUP_CACHE[cache_key] = (time.time(), result)
    return result


def wiki_thumb(query, search):
    """URL d'une vignette de l'image principale d'un article Wikipédia (par titre, ou en cherchant)."""
    p = {"action": "query", "format": "json", "prop": "pageimages", "piprop": "thumbnail", "pithumbsize": "700"}
    if search:
        p.update({"generator": "search", "gsrsearch": query + " console", "gsrlimit": "1"})
    else:
        p.update({"titles": query, "redirects": "1"})
    data = json.loads(http_get(WIKI_API + "?" + urllib.parse.urlencode(p), 1024 * 1024))
    for page in (data.get("query", {}).get("pages") or {}).values():
        src = (page.get("thumbnail") or {}).get("source")
        if src:
            return src
    return None


def cimg_fetch(name):
    """Télécharge la photo d'une console une seule fois, puis la garde dans data/consoles-img/."""
    base = safe_dir(name)
    none = CIMG / (base + ".none")
    try:  # « pas d'image trouvée » mémorisé 14 jours
        if none.is_file() and time.time() - none.stat().st_mtime < 14 * 86400:
            return None
    except OSError:
        pass
    if time.time() - CIMG_FAIL.get(base, 0) < 300:  # hors-ligne : on réessaie dans 5 min
        return None
    lock = CIMG_LOCKS.setdefault(base, threading.Lock())
    with lock:
        f = cimg_find(name)
        if f:
            return f
        meta = next((c for c in read_catalogue() if str(c.get("name", "")).lower() == name.lower()), None)
        titles = [str((meta or {}).get("wiki") or name)]
        try:
            with CIMG_SEM:
                for query, search in ((titles[0], False), (name, True)):
                    url = wiki_thumb(query, search)
                    if not url:
                        continue
                    data = http_get(url)
                    ext = image_ext(data)
                    if ext:
                        CIMG.mkdir(exist_ok=True)
                        f = CIMG / (base + ext)
                        f.write_bytes(data)
                        return f
            CIMG.mkdir(exist_ok=True)
            none.write_text("pas d'image trouvée", encoding="utf-8")
        except Exception as e:  # noqa : réseau coupé, Wikipédia lent…
            print("Photo console indisponible :", name, repr(e), file=sys.stderr)
            CIMG_FAIL[base] = time.time()
        return None


# ---------- Base de données (un fichier JSON lisible) ----------
def load_db():
    for f in (DB, BACKUP):
        if f.exists():
            try:
                db = json.loads(f.read_text(encoding="utf-8"))
                db.setdefault("jeux", [])
                db.setdefault("consoles", [])
                return db
            except Exception:
                continue
    return {"jeux": [], "consoles": []}


def save_db(db):
    DATA.mkdir(exist_ok=True)
    if DB.exists():
        try:
            json.loads(DB.read_text(encoding="utf-8"))
            shutil.copy2(DB, BACKUP)  # sauvegarde automatique avant chaque écriture
        except Exception:
            DB.replace(DATA / f"catalogue.corrompu-{int(time.time())}.json")
    tmp = DB.with_suffix(".tmp")
    tmp.write_text(json.dumps(db, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, DB)
    REV[0] += 1


# ---------- Photos ----------
def photo_file(rel):
    if not rel:
        return None
    p = (IMAGES / rel).resolve()
    try:
        p.relative_to(IMAGES.resolve())
    except ValueError:
        raise ApiError("Chemin de photo invalide")
    return p if p.is_file() else None


def to_trash(path):
    if path and path.exists():
        TRASH.mkdir(parents=True, exist_ok=True)
        shutil.move(str(path), str(TRASH / f"{int(time.time())}-{path.name}"))


def clean_game(raw):
    if not isinstance(raw, dict):
        raise ApiError("Données invalides")
    gid = str(raw.get("id", ""))
    if not ID_RE.fullmatch(gid):
        raise ApiError("Identifiant invalide")
    titre = str(raw.get("titre", "")).strip()[:120]
    cons = str(raw.get("console", "")).strip()[:60]
    if not titre or not cons:
        raise ApiError("Le titre et la console sont obligatoires")
    try:
        note = max(0, min(5, int(raw.get("note", 0))))
    except (TypeError, ValueError):
        note = 0
    try:
        created = int(raw.get("created") or time.time() * 1000)
    except (TypeError, ValueError):
        created = int(time.time() * 1000)
    return {
        "id": gid, "titre": titre, "console": cons,
        "etat": raw.get("etat") if raw.get("etat") in ETATS else "bon",
        "note": note, "notice": bool(raw.get("notice")),
        "description": str(raw.get("description", "")).strip()[:2000],
        "photo": str(raw.get("photo", "")).replace("\\", "/").strip("/")[:200],
        "created": created,
    }


def upsert_game(raw):
    g = clean_game(raw)
    with LOCK:
        db = load_db()
        old = next((x for x in db["jeux"] if x["id"] == g["id"]), None)
        f = photo_file(g["photo"]) if g["photo"] else None
        if f:
            target = IMAGES / safe_dir(g["console"])
            if f.parent.resolve() != target.resolve():  # la console a changé : on range la photo
                target.mkdir(exist_ok=True)
                dest, n = target / f.name, 1
                while dest.exists():
                    dest = target / f"{f.stem}-{n}{f.suffix}"
                    n += 1
                shutil.move(str(f), str(dest))
                f = dest
            g["photo"] = f.resolve().relative_to(IMAGES.resolve()).as_posix()
        else:
            g["photo"] = ""
        if old and old.get("photo") and old["photo"] != g["photo"]:
            try:
                to_trash(photo_file(old["photo"]))
            except ApiError:
                pass
        g["updated"] = int(time.time() * 1000)
        if old:
            db["jeux"][db["jeux"].index(old)] = g
        else:
            db["jeux"].append(g)
        save_db(db)
    return g


def delete_game(gid):
    with LOCK:
        db = load_db()
        old = next((x for x in db["jeux"] if x["id"] == gid), None)
        if not old:
            raise ApiError("Jeu introuvable", 404)
        try:
            to_trash(photo_file(old.get("photo")))
        except ApiError:
            pass
        db["jeux"].remove(old)
        save_db(db)


def export_backup():
    """Tout le catalogue + les photos en base64, pour un transfert vers un autre appareil."""
    with LOCK:
        db = load_db()
    photos = {}
    for g in db["jeux"]:
        rel = str(g.get("photo") or "")
        if not rel or rel in photos:
            continue
        try:
            f = photo_file(rel)
        except ApiError:
            continue
        if not f:
            continue
        ctype = {".png": "image/png", ".webp": "image/webp"}.get(f.suffix.lower(), "image/jpeg")
        photos[rel] = f"data:{ctype};base64,{b64encode(f.read_bytes()).decode('ascii')}"
    return {"app": "ludotheque", "version": 1, "exportedAt": int(time.time() * 1000),
            "jeux": db["jeux"], "consoles": db["consoles"], "photos": photos}


# ---------- Serveur ----------
class Base(BaseHTTPRequestHandler):
    server_version = "Ludotheque/1.0"

    def log_message(self, *args):
        pass

    def _send(self, status, body, ctype, cache="no-cache", extra=None):
        self.send_response(status)
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", cache)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.end_headers()
        self.wfile.write(body)

    def _json(self, obj, status=200, extra=None):
        self._send(status, json.dumps(obj, ensure_ascii=False).encode("utf-8"), "application/json; charset=utf-8", extra=extra)

    def _body(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n > MAX_BODY:
            raise ApiError("Fichier trop gros (20 Mo max)", 413)
        return self.rfile.read(n)


class Handler(Base):
    local_only = True  # False pour la version téléphone

    def _guard(self):
        host = (self.headers.get("Host") or "").split(":")[0]
        origin = self.headers.get("Origin")
        return host in ("127.0.0.1", "localhost") and (
            not origin or urlparse(origin).hostname in ("127.0.0.1", "localhost"))

    def _dispatch(self, method):
        try:
            if not self._guard():
                raise ApiError("Accès refusé", 403)
            url = urlparse(self.path)
            path, q = unquote(url.path), parse_qs(url.query)
            if path.startswith("/api/"):
                self._api(method, path, q)
            elif method == "GET":
                self._static(path)
            else:
                raise ApiError("Méthode non autorisée", 405)
        except ApiError as e:
            self._json({"error": str(e)}, e.status)
        except Exception as e:  # noqa
            print("Erreur :", repr(e), file=sys.stderr)
            self._json({"error": "Erreur interne du serveur"}, 500)

    def do_GET(self): self._dispatch("GET")
    def do_POST(self): self._dispatch("POST")
    def do_DELETE(self): self._dispatch("DELETE")

    def _static(self, path):
        if path in STATIC:
            f = ROOT / STATIC[path]
        elif path.startswith("/consoleimg/"):
            return self._console_image(path[len("/consoleimg/"):])
        elif path.startswith("/images/"):
            f = (IMAGES / path[len("/images/"):]).resolve()
            try:
                f.relative_to(IMAGES.resolve())
            except ValueError:
                raise ApiError("Introuvable", 404)
        elif path.startswith("/music/"):
            f = (MUSIC / path[len("/music/"):]).resolve()
            try:
                f.relative_to(MUSIC.resolve())
            except ValueError:
                raise ApiError("Introuvable", 404)
        elif path.startswith("/fonts/"):
            f = (FONTS / path[len("/fonts/"):]).resolve()
            try:
                f.relative_to(FONTS.resolve())
            except ValueError:
                raise ApiError("Introuvable", 404)
        else:
            raise ApiError("Introuvable", 404)
        if not f.is_file() or f.suffix.lower() not in MIME:
            raise ApiError("Introuvable", 404)
        self._send(200, f.read_bytes(), MIME[f.suffix.lower()])

    def _console_image(self, name):
        name = name.strip()[:60]
        with LOCK:
            db = load_db()
        known = {str(c.get("name", "")).lower() for c in read_catalogue()} | {c.lower() for c in db["consoles"]} \
            | {g["console"].lower() for g in db["jeux"]}
        if not name or name.lower() not in known:
            raise ApiError("Introuvable", 404)
        f = cimg_find(name) or cimg_fetch(name)
        if not f:
            raise ApiError("Introuvable", 404)
        self._send(200, f.read_bytes(), MIME[f.suffix.lower()], cache="private, max-age=600")

    def _api(self, method, path, q):
        if not self.local_only and (path.startswith("/api/phone/") or path == "/api/open-folder"):
            raise ApiError("Introuvable", 404)
        if method == "GET" and path == "/api/rev":
            return self._json({"rev": REV[0]})

        if method == "GET" and path == "/api/data":
            with LOCK:
                db = load_db()
            return self._json({"jeux": db["jeux"], "consoles": db["consoles"], "catalogue": read_catalogue(),
                               "rev": REV[0], "local": self.local_only})

        if method == "GET" and path == "/api/export":
            return self._json(export_backup(), extra={"Access-Control-Allow-Origin": "*"})

        if method == "GET" and path == "/api/lookup":
            return self._json(lookup_online(q.get("code", [""])[0], q.get("q", [""])[0], q.get("key", [""])[0]))

        if method == "POST" and path == "/api/jeu":
            try:
                raw = json.loads(self._body() or b"{}")
            except ValueError:
                raise ApiError("JSON invalide")
            return self._json(upsert_game(raw))

        if method == "DELETE" and path.startswith("/api/jeu/"):
            delete_game(path.rsplit("/", 1)[1])
            return self._json({"ok": True})

        if method == "POST" and path == "/api/photo":
            data = self._body()
            ext = image_ext(data)
            if not ext:
                raise ApiError("Format d’image non reconnu (JPEG, PNG ou WebP)")
            gid = q.get("id", [""])[0]
            cons = q.get("console", [""])[0].strip()[:60]
            if not ID_RE.fullmatch(gid) or not cons:
                raise ApiError("Paramètres invalides")
            folder = IMAGES / safe_dir(cons)
            folder.mkdir(parents=True, exist_ok=True)
            name = f"{slug(q.get('titre', ['jeu'])[0])}-{gid[:8]}{ext}"
            (folder / name).write_bytes(data)
            return self._json({"photo": f"{safe_dir(cons)}/{name}"})

        if method == "POST" and path == "/api/console":
            try:
                name = str(json.loads(self._body() or b"{}").get("name", "")).strip()[:60]
            except ValueError:
                raise ApiError("JSON invalide")
            if not name:
                raise ApiError("Donne un nom à la console")
            with LOCK:
                db = load_db()
                known = {c.get("name", "").lower() for c in read_catalogue()} | {c.lower() for c in db["consoles"]}
                if name.lower() not in known:
                    db["consoles"].append(name)
                    save_db(db)
            ensure_dirs([name])
            return self._json({"consoles": db["consoles"], "name": name})

        if method == "DELETE" and path == "/api/console":
            name = q.get("name", [""])[0].strip()
            with LOCK:
                db = load_db()
                if any(g["console"].lower() == name.lower() for g in db["jeux"]):
                    raise ApiError("Ce dossier contient encore des jeux")
                db["consoles"] = [c for c in db["consoles"] if c.lower() != name.lower()]
                save_db(db)
            return self._json({"consoles": db["consoles"]})

        if method == "GET" and path == "/api/phone/status":
            return self._json(phone_info())

        if method == "POST" and path == "/api/phone/start":
            return self._json(phone_start())

        if method == "POST" and path == "/api/phone/stop":
            phone_stop()
            return self._json(phone_info())

        if method == "POST" and path == "/api/open-folder":
            try:
                if sys.platform.startswith("win"):
                    os.startfile(ROOT)  # type: ignore[attr-defined]
                elif sys.platform == "darwin":
                    subprocess.Popen(["open", str(ROOT)])
                else:
                    subprocess.Popen(["xdg-open", str(ROOT)])
            except Exception:
                raise ApiError("Impossible d’ouvrir le dossier")
            return self._json({"ok": True})

        raise ApiError("Introuvable", 404)


# ---------- Mode téléphone (réseau local, activé à la demande) ----------
PHONE_PORT = 8790
PHONE_HOURS = 8
PHONE_LOCK = threading.Lock()
PHONE = {"server": None, "token": "", "port": 0, "last": 0.0, "timer": None}
COOKIE = "ludo_t"


def lan_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))  # rien n'est envoyé : sert juste à trouver la bonne carte réseau
        return s.getsockname()[0]
    except OSError:
        try:
            return socket.gethostbyname(socket.gethostname())
        except OSError:
            return "127.0.0.1"
    finally:
        s.close()


def phone_info():
    on = PHONE["server"] is not None
    ip = lan_ip()
    return {"on": on, "connected": on and time.time() - PHONE["last"] < 10,
            "network": not ip.startswith("127."),
            "url": f"http://{ip}:{PHONE['port']}/?t={PHONE['token']}" if on else ""}


def phone_start():
    with PHONE_LOCK:
        if PHONE["server"] is None:
            srv = None
            for port in range(PHONE_PORT, PHONE_PORT + 20):
                try:
                    srv = ThreadingHTTPServer(("0.0.0.0", port), PhoneHandler)
                    break
                except OSError:
                    continue
            if srv is None:
                raise ApiError("Aucun port libre pour le mode téléphone")
            threading.Thread(target=srv.serve_forever, kwargs={"poll_interval": 0.3}, daemon=True).start()
            timer = threading.Timer(PHONE_HOURS * 3600, phone_stop)  # coupure automatique
            timer.daemon = True
            timer.start()
            PHONE.update(server=srv, token=secrets.token_urlsafe(9), port=port, last=0.0, timer=timer)
    return phone_info()


def phone_stop():
    with PHONE_LOCK:
        srv, timer = PHONE["server"], PHONE["timer"]
        PHONE.update(server=None, token="", timer=None)
    if timer:
        timer.cancel()
    if srv:
        srv.shutdown()
        srv.server_close()


class PhoneHandler(Handler):
    """La même appli que sur le PC, mais joignable depuis le Wi-Fi avec un lien secret (jeton).
    Le jeton est posé dans un cookie au premier passage (QR code), puis tout marche normalement."""
    local_only = False

    @staticmethod
    def _same(a, b):
        return bool(a) and bool(b) and hmac.compare_digest(a.encode(), b.encode())

    def _cookie_token(self):
        c = SimpleCookie()
        try:
            c.load(self.headers.get("Cookie", ""))
        except Exception:
            return ""
        return c[COOKIE].value if COOKIE in c else ""

    def _guard(self):
        real = PHONE["token"]
        q = parse_qs(urlparse(self.path).query)
        if not (self._same(self._cookie_token(), real) or self._same(q.get("t", [""])[0], real)):
            return False
        if urlparse(self.path).path != "/api/export":
            origin = self.headers.get("Origin")
            if origin and urlparse(origin).netloc != self.headers.get("Host"):
                return False
        PHONE["last"] = time.time()
        return True

    def _dispatch(self, method):
        url = urlparse(self.path)
        path, q = unquote(url.path), parse_qs(url.query)
        if method == "GET" and path in ("/", "/index.html"):
            real = PHONE["token"]
            if self._same(q.get("t", [""])[0], real):
                # Arrivée par le QR code : on sert la page tout de suite ET on pose le cookie (SameSite=Lax :
                # avec « Strict », le navigateur ne le renvoie pas quand on vient d'un scan ou d'un lien externe).
                cookie = f"{COOKIE}={real}; Path=/; HttpOnly; SameSite=Lax; Max-Age={PHONE_HOURS * 3600}"
                self._send(200, (ROOT / "index.html").read_bytes(), MIME[".html"], extra={"Set-Cookie": cookie})
                PHONE["last"] = time.time()
                return
            if not self._same(self._cookie_token(), real):
                msg = ("<meta name=viewport content='width=device-width,initial-scale=1'>"
                       "<body style='font:18px system-ui;padding:24px'>Lien invalide ou expiré.<br><br>"
                       "Rescanne le QR code affiché sur le PC (un nouveau code est créé à chaque fois "
                       "que tu désactives puis réactives le mode téléphone, ou que tu relances le programme).</body>")
                self._send(403, msg.encode("utf-8"), MIME[".html"])
                return
        super()._dispatch(method)


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    ensure_dirs([c["name"] for c in read_catalogue()] + load_db()["consoles"])
    server = None
    for port in range(FIRST_PORT, FIRST_PORT + 20):
        try:
            server = ThreadingHTTPServer((HOST, port), Handler)
            break
        except OSError:
            continue
    if server is None:
        print("Impossible de démarrer : aucun port libre.")
        sys.exit(1)
    url = f"http://{HOST}:{server.server_address[1]}/"
    print("\n  Ludothèque rétro lancée :", url)
    print("  Tes données sont dans :", ROOT)
    print("  Ferme cette fenêtre (ou Ctrl+C) pour arrêter.\n")
    if "--no-browser" not in sys.argv:
        threading.Timer(0.6, webbrowser.open, [url]).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
