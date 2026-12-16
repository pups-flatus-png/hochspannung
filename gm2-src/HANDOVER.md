# Grid Master 2 – Übergabe

Stand: 15.12.2026. Momentaufnahme; Details stehen in den verlinkten Dokumenten. Pfade relativ zu `hochspannung/gm2-src/`, wenn nicht anders angegeben.

## Aktive Version
- **Spiel:** `game15.html` (lädt `bauhaus/r15/*`). iPad, Querformat, PWA, ohne Ton. 19 Karten.
- **Build:** `1797274872a` (`version15.js`). Live: ein gemeinsames Raster auf dem Rohstoffschirm (DEC-144, GM-45; die anderen Phasen erst nach dem Urteil des Nutzers). Davor: Zähler rollen, Uranpreis in Australien sichtbar, Karteneffekte bleiben stehen und stehen unter Regeln, Bargeld in der Zusatzversteigerung (DEC-142, DEC-143). Davor: Rohstoffphase bleibt auf gleicher Höhe, „Show map“ sitzt in der Phasenleiste (DEC-139, GM-33, GM-34), Rivalen-Dossier im Bauzug (DEC-138), neues Spielende (DEC-136: Warnung vor dem letzten Bau, Meldung beim Ende durch Rivalen, Scorecard, Endbild mit Netz, Höhepunkten und Plakat), in Runde 1 steht „Start auction“ direkt nach den vier Phasen (DEC-135), neue Startsequenz – ein Block entfaltet sich auf dem 3D-Brett zum Netz, Karte ohne Regionsfarben (DEC-140, GM-32, `intro15.js`; veröffentlicht 14.12., Startmenü-Tür: Karte steht frei über der Beschriftung; flaches DEC-134-Bild bei reduzierter Bewegung oder ohne WebGL), Karten in einer Welle, niedrige Masten auf kurzen Strecken, alte Siegsequenz entfernt (DEC-133), GM-14 bis GM-29, Brennstoff zwischen eigenen Kraftwerken verschieben, „Bid up to“, gewählte Stadt gelb, geteiltes Rohstoffpult (DEC-125–129), Auslosung in Runde 1 läuft mit der schwarzen Scheibe (DEC-123), Kartenwahl wieder räumlich (DEC-122), Startsequenz und Tür „New game“ immer mit Deutschland (DEC-121), Schnellstart mit zufälligem Tisch (DEC-120), DEC-117, DEC-118, Hot-Seat-Korrektur, Absturz auf Indien/Nordamerika (GM-02), Rohstoffe passen in ihre Preisfelder, Drehsperre nur auf Touch-Geräten. Auf dem echten iPad noch nicht geprüft.
- **Local, not published:** the opening ends in „The First Connection“ (DEC-141, GM-32): `intro15.js`, `board15.js` (`seat()`, `tint`), `draft15.js`. Bump `version15.js` when it ships.
- **Intro built in, uncommitted (DEC-146/147, GM-49; `bauhaus/r15/intro16/`, played by draft15.js):** recreation of REF-036 with its own ending in `prototypes/intro-replica/` (not loaded by the game). Integrate only after approval. `prototypes/_archive/motion-identity/` is superseded and archived (no code imports it, checked 15.12.).
- **Gegner (17.12.):** Hard und Expert simulieren vor dem Zug den Rest der Partie (`ai15.js` `createSearch`, im Worker `aiworker15.js`); Messwerte in `AI-BENCH.md`. Lokal und für Staging vorbereitet, Denkzeit auf dem iPad nicht geprüft.
- **Live:** https://pups-flatus-png.github.io/hochspannung/gm2-src/game15.html
- **Sprint 01 Foundation (15.12., nicht veröffentlicht, nichts committet):** Staging-Kanal `tools/stage.mjs`, erzeugte Service-Worker-Liste `sw-manifest15.js` (`sw15.js` lädt sie), Testbefehl `tools/gm-test.mjs`, Regelmatrix, Roadmap/Docs, Mission Control (BACKLOG GM-50 bis GM-62). Nur am Mac geprüft; auf dem iPad nichts. Die neue `sw15.js` ändert den Service Worker der Produktion, sobald sie veröffentlicht wird.
- **Branches:** gearbeitet wird auf `gm2-bauhaus`; veröffentlicht wird derselbe Stand auf `gm2-bauhaus` und `main`.
- `bauhaus15.html` ist die Vorschauseite derselben Runde. Ältere Runden (`bauhaus/r2`–`r14`) sind Archiv; einzelne ältere CSS-/JS-Dateien lädt r15 weiter.
- **Startsequenz (DEC-174, 16.12., lokal):** wieder das rote Quadrat (DEC-134, `draft15.js`); Faltwerk und die anderen Filme liegen ungenutzt in `intro16/`. Danach öffnet sich der Startschirm „Quadrat“ (DEC-175; Entwürfe in `prototypes/start-screens/`).

## Maßgebliche Dokumente
| Thema | Datei |
|---|---|
| Designphilosophie, Rangfolge, Skill-Zuordnung | `../../CLAUDE.md` |
| Ziele, Spielumfang, Prüfregeln | `../../grid-master-2-masterprompt.md` |
| Alle Entscheidungen (zuletzt DEC-156; DEC-149 bis 156 Produkt) | `design-system/DECISION_LOG.md` |
| Plan, Meilensteine, zwei Spuren (Engineering / Creative Lab) | `ROADMAP.md` |
| Entwurfsstatus (EXPLORATION bis LOCKED) | `design-system/LIFECYCLE.md` |
| Tests, Architektur/Staging, Veröffentlichungen, Regelmatrix | `TESTING.md`, `ARCHITECTURE.md`, `RELEASES.md`, `RULES-MATRIX.md` |
| iPad-Prüfliste (noch nichts geprüft) | `IPAD-CHECKLIST.md` |
| Mission Control (Dashboard; Daten mit `node ../tools/mission-data.mjs`) | `mission-control/index.html` |
| Referenzen, Prinzipien, Muster | `design-system/REFERENCE_INDEX.md` und Nachbardateien |
| Änderungsverlauf für den Nutzer | `prototypes/studio/index.html` (`const LOG`) |
| Bauhaus-Neustart, frühe Runden | `BAUHAUS-BRIEF.md` |
| Founders Era (Kontext für externe Designer) | `founders-era/FOUNDERS_ERA_CONTEXT.md` |

## Wichtige Dateien (`bauhaus/r15/`, sonst angegeben)
- `draft15.js` Startblatt, `intro15.js`/`intro15.html` Startfilm, `solid15.js` seine Körper
- `screen.js` Phasenbildschirme · `game.js` Ablauf, Speichern, Laden · `start.js` Setup · `home.js` Hauptmenü
- `board15.js`, `gl15.js` 3D-Brett und Renderer · `moments.js` Plakate · `ending.js`/`endkit.js` Spielende (Warnung, Meldung, Scorecard, Plakat; DEC-136)
- `ai15.js` Gegner · `promo15.js` Promokarten · `scen18.js` Szenarien · `stats13.js` Statistik
- `maps.js`, `mapdata.js` Karten · `i18n.js` Deutsch · `tokens.js` Farben
- `r16.css`, `res19.css` jüngste Stile · `engine/engine.js`, `engine/maprules.js` Regeln
- `sw15.js` Offline-Speicher; die Dateiliste `sw-manifest15.js` wird erzeugt (`node ../tools/swmanifest.mjs`, der Test prüft sie), nur noch in `game15.html` einbinden

## Letzte Entscheidungen
Kurzform; es gilt der Wortlaut im Decision Log.
- **DEC-110–114 (13.12.), iPad-Rückmeldung:** nur das Plakat bewegt sich beim Phasenwechsel; nichts doppelt oder abgeschnitten; eine Geldtafel in der Strom-Phase; Überlappungen aus den iPad-Fotos behoben.
- **DEC-100–109, Rohstoffphase:** Preisleitern, −/+ je Kraftwerk, Beleg, schmales Spielerpult, Tischdrehung 600 ms in beide Richtungen. Korea behält zwei Märkte nebeneinander.
- **DEC-091–099:** Promokarten einzeln wählbar, sichtbarer Kraftwerksstapel, gleich breite Spielerleiste, helles Brett gegen dunkles Meer.
- **DEC-059–090, Fragebogen Runde 18:** Hot-Seat, Szenarien, Tagesaufgabe, Schnellstart, geführte erste Partie, Rückgängig, stärkere Gegner, Sprache umschaltbar (Englisch zuerst), kühleres Papier.

## Bestätigt, nicht ohne Auftrag ändern
- Kein Ton. Keine Farbenblind-Option (DEC-089).
- Spielstile der Gegner bleiben verborgen und werden erst nach dem Spiel gezeigt (DEC-080).
- Founders Era: Entwurf und Prototypen laufen (DEC-153), im Spiel bleibt Classic; Einbau nach technischer Reife.
- Promokarten sind standardmäßig aus (DEC-074).
- Das frühere dunkle Gold-/Orbitron-Design gilt nicht mehr (DEC-003).

## Offen
Siehe `BACKLOG.md` im Projektstamm (`../../BACKLOG.md`).

## Arbeiten und Veröffentlichen
1. Vorschau: Server `gm2-placement`, Port 8795. Studio: http://localhost:8795/prototypes/studio/index.html
2. Vor Tests Service Worker abmelden und Caches leeren, sonst läuft der alte Stand.
3. Testsprung: `game15.html?auto=classic&seed=4242&map=de`, dann `jump(s => s.fsm === 'PHASE_4_BUILD_CITIES')` in der Konsole.
4. Tests: `node ../tools/gm-test.mjs` (Regeln, 19 Karten, Service Worker; `--ui`, `--perf`; siehe `TESTING.md`). Nur Desktop: nichts davon ist eine iPad-Prüfung. Gegner messen: `engine/aibench.mjs`.
5. Bei Spieländerungen `GM2_BUILD` und `GM2_NOTE` in `version15.js` setzen, DEC-Zeile und Studio-Eintrag ergänzen, lokal committen.
6. Erst Staging: `node ../tools/stage.mjs` baut `../.stage/` (git-ignoriert; Veröffentlichung nur über ein eigenes Staging-Repo, siehe RELEASES.md) (eigener Speicher, eigene Spielstände; `--serve` für iPad im WLAN; Befehle in `ARCHITECTURE.md`). Pushen nur auf „Publish“ des Nutzers, aus `hochspannung/`: `git push origin HEAD:gm2-bauhaus HEAD:main`.
7. Nie committen: `studio/refs/`, `design-system/references/_private/`, fremde Aufnahmen. Mehrere Sitzungen teilen den Ordner: nur eigene Dateien committen.

## Altbestand
- Erstes Grid Master 2 (dunkles Design, iPhone): Quelle `gridmaster2.html`, Build `build.py` nach `../gm2/`, Artifact https://claude.ai/artifact/BCSKBvfMdX6vLbpEGTw77k. Dessen Ablauf steht in der Git-Historie dieser Datei (`19ad64e`).
- Original Grid Master: `../src/hochspannung.html`. Spielstände sind getrennt: Schlüssel von Grid Master 2 beginnen mit `gm2-`.
