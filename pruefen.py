"""Prüfsperre des Code-Hauses: Veröffentlicht wird nur, was der Offline-Server unterschrieben hat.

python3 pruefen.py <eingang> <ausgabe> <live-siegel.txt>
Ende 0 = neue, gültig unterschriebene Fassung liegt in <ausgabe> · 10 = nichts Neues · 1 = abgelehnt
"""
import base64, hashlib, json, os, re, subprocess, sys, tempfile

WS_FEST = "BMNRDhpmtGuA-IdfqRfDyZlI5jg6M-IUqLnIdpYR-1vE47nr3ROSIXg8IBSTR8Jb0o677lsjIulzV-3cTZjT_vY"
KOPF = b"OFFK3Y-SIEGEL 2"
OHNE = ("homepage/", "_server/")
STAND = "homepage/app/stand.json"
NEBENBEI = {"siegel.txt", ".nojekyll", "README.md", "download/stand.json"}
GROSS_DATEI, GROSS_ALLES = 60_000_000, 200_000_000


class Abgelehnt(Exception):
    pass


def b64u(text):
    if not re.fullmatch(r"[A-Za-z0-9_-]+", text):
        raise Abgelehnt("Zeichen in Unterschrift oder Schlüssel")
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def zahl_der(b):
    b = b.lstrip(b"\0") or b"\0"
    if b[0] & 0x80:
        b = b"\0" + b
    return b"\x02" + bytes([len(b)]) + b


def unterschrift_ok(schluessel, text, sig):
    if len(schluessel) != 65 or schluessel[0] != 4 or len(sig) != 64:
        return False
    der = bytes.fromhex("3059301306072a8648ce3d020106082a8648ce3d030107034200") + schluessel
    koerper = zahl_der(sig[:32]) + zahl_der(sig[32:])
    with tempfile.TemporaryDirectory() as t:
        p, s, m = (os.path.join(t, n) for n in ("p.pem", "s.der", "m.txt"))
        with open(p, "w") as f:
            f.write("-----BEGIN PUBLIC KEY-----\n" + base64.encodebytes(der).decode() + "-----END PUBLIC KEY-----\n")
        with open(s, "wb") as f:
            f.write(b"\x30" + bytes([len(koerper)]) + koerper)
        with open(m, "wb") as f:
            f.write(text)
        r = subprocess.run(["openssl", "dgst", "-sha256", "-verify", p, "-signature", s, m], capture_output=True, text=True)
        return r.returncode == 0 and r.stdout.strip() == "Verified OK"


def siegel_lesen(roh, schluessel):
    teile = roh.split(b"\n", 2)
    if len(teile) != 3 or teile[0] != KOPF or not teile[1].startswith(b"sig "):
        raise Abgelehnt("siegel.txt: Kopf falsch")
    inhalt = teile[2]
    zeilen = inhalt.decode("utf-8").split("\n")
    m = re.fullmatch(r"v (v([0-9]{6,18}))", zeilen[0])
    if not m:
        raise Abgelehnt("siegel.txt: Fassung fehlt")
    text = ("OKKS2|" + hashlib.sha256(inhalt).hexdigest() + "|" + m[1]).encode()
    if not unterschrift_ok(b64u(schluessel), text, b64u(teile[1][4:].decode("ascii"))):
        raise Abgelehnt("siegel.txt: Unterschrift des Offline-Servers fehlt oder ist falsch")
    liste = {}
    for z in zeilen[1:]:
        if not z:
            continue
        t = re.fullmatch(r"([0-9a-f]{64}) ([A-Za-z0-9._/-]+)", z)
        if not t or t[2] in liste or any(x in ("", ".", "..", ".git", ".github") for x in t[2].split("/")):
            raise Abgelehnt("siegel.txt: ungültige Zeile")
        liste[t[2]] = t[1]
    return int(m[2]), liste


def alle_dateien(ordner):
    namen, summe = set(), 0
    for p, dd, ff in os.walk(ordner):
        if p == ordner and ".git" in dd:
            dd.remove(".git")
        for n in dd + ff:
            voll = os.path.join(p, n)
            if os.path.islink(voll):
                raise Abgelehnt("Verknüpfung statt Datei")
        for n in ff:
            voll = os.path.join(p, n)
            g = os.path.getsize(voll)
            summe += g
            if not os.path.isfile(voll) or g > GROSS_DATEI or summe > GROSS_ALLES:
                raise Abgelehnt("Datei zu groß oder ungewöhnlich")
            namen.add(os.path.relpath(voll, ordner).replace(os.sep, "/"))
    return namen


def pruefen(eingang, ausgabe, live, schluessel=WS_FEST):
    def lesen(name):
        with open(os.path.join(eingang, *name.split("/")), "rb") as f:
            return f.read()

    da = alle_dateien(eingang)
    if "siegel.txt" not in da:
        raise Abgelehnt("siegel.txt fehlt")
    siegel = lesen("siegel.txt")
    fassung, liste = siegel_lesen(siegel, schluessel)
    with open(live, "rb") as f:
        live_fassung, _ = siegel_lesen(f.read(), schluessel)
    if fassung == live_fassung:
        return fassung, False
    if fassung < live_fassung:
        raise Abgelehnt("ältere Fassung als die veröffentlichte")
    soll = {p: s for p, s in liste.items() if not p.startswith(OHNE)}
    if not {"sw.js", "index.html"} <= set(soll) or STAND not in liste:
        raise Abgelehnt("sw.js, index.html oder stand.json steht nicht in der Liste")
    fertig = {"siegel.txt": siegel, ".nojekyll": b""}
    for name, summe in soll.items():
        if name not in da:
            raise Abgelehnt("fehlt: " + name)
        fertig[name] = lesen(name)
        if hashlib.sha256(fertig[name]).hexdigest() != summe:
            raise Abgelehnt("nicht unterschrieben: " + name)
    if "download/stand.json" not in da:
        raise Abgelehnt("download/stand.json fehlt")
    stand = lesen("download/stand.json")
    if hashlib.sha256(stand).hexdigest() != liste[STAND]:
        raise Abgelehnt("nicht unterschrieben: download/stand.json")
    st = json.loads(stand)
    m = re.fullmatch(r"/homepage/app/([A-Za-z0-9_-][A-Za-z0-9._-]*\.apk)", str(st.get("datei", "")))
    if not m:
        raise Abgelehnt("stand.json: Name der App")
    apk = "download/" + m[1]
    if apk not in da:
        raise Abgelehnt("fehlt: " + apk)
    fertig[apk] = lesen(apk)
    if hashlib.sha256(fertig[apk]).hexdigest() != st.get("sha256"):
        raise Abgelehnt("nicht unterschrieben: " + apk)
    fremd = sorted(da - set(fertig) - NEBENBEI)
    if fremd:
        raise Abgelehnt("fremde Datei: " + ascii(fremd[0]))
    if os.path.exists(ausgabe) and os.listdir(ausgabe):
        raise Abgelehnt("Ausgabe ist nicht leer")
    for name, daten in fertig.items():
        ziel = os.path.join(ausgabe, *name.split("/"))
        os.makedirs(os.path.dirname(ziel), exist_ok=True)
        with open(ziel, "wb") as f:
            f.write(daten)
    return fassung, True


if __name__ == "__main__":
    try:
        nr, neu = pruefen(*sys.argv[1:4])
    except Exception as x:
        print("ABGELEHNT - es wird nichts veröffentlicht:", x)
        sys.exit(1)
    print(("Unterschrift gültig, neue Fassung v%d" if neu else "Nichts Neues, veröffentlicht ist v%d") % nr)
    sys.exit(0 if neu else 10)
