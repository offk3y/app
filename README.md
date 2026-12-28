# OFFK3Y-Kurier – Code-Haus

Das Code-Haus liefert unter <https://offk3y.github.io/app/> nur das **Programm** des OFFK3Y-Kuriers für das iPhone – keine Daten.

**Ohne Unterschrift keine Veröffentlichung.** Neue Fassungen landen zuerst in [offk3y/app-eingang](https://github.com/offk3y/app-eingang).
`pruefen.py` lässt sie nur durch, wenn

1. `siegel.txt` die Unterschrift des Offline-Servers trägt (ECDSA P-256, der Schlüssel war nie im Internet),
2. jede Datei genau die unterschriebene SHA-256-Prüfsumme hat – auch `sw.js`, `index.html` und die Android-App,
3. keine einzige Datei dabei ist, die nicht unterschrieben ist,
4. die Fassung neuer ist als die veröffentlichte.

Sonst bleibt die bisherige Fassung stehen.

## Selbst prüfen

1. <https://offk3y.github.io/app/siegel.txt> laden. Zeile 1: `OFFK3Y-SIEGEL 2`, Zeile 2: `sig <Unterschrift>` (base64url, r||s, 64 Byte),
   danach der INHALT: `v <Fassung>` und je Datei `<sha256> <pfad>`.
2. Unterschrift prüfen (ECDSA P-256 mit SHA-256) über den Text `OKKS2|` + sha256hex(INHALT) + `|` + Fassung mit dem öffentlichen
   Siegel des Offline-Servers (roh, base64url):
   `BMNRDhpmtGuA-IdfqRfDyZlI5jg6M-IUqLnIdpYR-1vE47nr3ROSIXg8IBSTR8Jb0o677lsjIulzV-3cTZjT_vY`
3. Jede Datei laden und ihre SHA-256 mit der Liste vergleichen.

Weicht etwas ab: den Kurier nicht öffnen und dem OFFK3Y-Team Bescheid geben.
