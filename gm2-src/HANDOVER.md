# Grid Master 2 – Übergabe

Stand: 13.12.2026. Momentaufnahme; Details stehen in den verlinkten Dokumenten. Pfade relativ zu `hochspannung/gm2-src/`, wenn nicht anders angegeben.

## Aktive Version
- **Spiel:** `game15.html` (lädt `bauhaus/r15/*`). iPad, Querformat, PWA, ohne Ton. 19 Karten.
- **Build:** `1797169792a` (`version15.js`), Commit `40fd25c`. Live und lokal gleich.
- **Live:** https://pups-flatus-png.github.io/hochspannung/gm2-src/game15.html
- **Branches:** gearbeitet wird auf `gm2-bauhaus`; veröffentlicht wird derselbe Stand auf `gm2-bauhaus` und `main`.
- `bauhaus15.html` ist die Vorschauseite derselben Runde. Ältere Runden (`bauhaus/r2`–`r14`) sind Archiv; einzelne ältere CSS-/JS-Dateien lädt r15 weiter.

## Maßgebliche Dokumente
| Thema | Datei |
|---|---|
| Designphilosophie, Rangfolge, Skill-Zuordnung | `../../CLAUDE.md` |
| Ziele, Spielumfang, Prüfregeln | `../../grid-master-2-masterprompt.md` |
| Alle Designentscheidungen (zuletzt DEC-114) | `design-system/DECISION_LOG.md` |
| Referenzen, Prinzipien, Muster | `design-system/REFERENCE_INDEX.md` und Nachbardateien |
| Änderungsverlauf für den Nutzer | `prototypes/studio/index.html` (`const LOG`) |
| Bauhaus-Neustart, frühe Runden | `BAUHAUS-BRIEF.md` |
| Founders Era (Kontext für externe Designer) | `founders-era/FOUNDERS_ERA_CONTEXT.md` |

## Wichtige Dateien (`bauhaus/r15/`, sonst angegeben)
- `screen.js` Phasenbildschirme · `game.js` Ablauf, Speichern, Laden · `start.js` Setup · `home.js` Hauptmenü
- `board15.js`, `gl15.js` 3D-Brett und Renderer · `moments.js` Plakate, Finale
- `ai15.js` Gegner · `promo15.js` Promokarten · `scen18.js` Szenarien · `stats13.js` Statistik
- `maps.js`, `mapdata.js` Karten · `i18n.js` Deutsch · `tokens.js` Farben
- `r16.css`, `res19.css` jüngste Stile · `engine/engine.js`, `engine/maprules.js` Regeln
- `sw15.js` Offline-Speicher: neue Spieldateien dort in `FILES` eintragen und in `game15.html` einbinden

## Letzte Entscheidungen
Kurzform; es gilt der Wortlaut im Decision Log.
- **DEC-110–114 (13.12.), iPad-Rückmeldung:** nur das Plakat bewegt sich beim Phasenwechsel; nichts doppelt oder abgeschnitten; eine Geldtafel in der Strom-Phase; Überlappungen aus den iPad-Fotos behoben.
- **DEC-100–109, Rohstoffphase:** Preisleitern, −/+ je Kraftwerk, Beleg, schmales Spielerpult, Tischdrehung 600 ms in beide Richtungen. Korea behält zwei Märkte nebeneinander.
- **DEC-091–099:** Promokarten einzeln wählbar, sichtbarer Kraftwerksstapel, gleich breite Spielerleiste, helles Brett gegen dunkles Meer.
- **DEC-059–090, Fragebogen Runde 18:** Hot-Seat, Szenarien, Tagesaufgabe, Schnellstart, geführte erste Partie, Rückgängig, stärkere Gegner, Sprache umschaltbar (Englisch zuerst), kühleres Papier.

## Bestätigt, nicht ohne Auftrag ändern
- Kein Ton. Keine Farbenblind-Option (DEC-089).
- Spielstile der Gegner bleiben verborgen und werden erst nach dem Spiel gezeigt (DEC-080).
- Founders Era ruht; gearbeitet wird an Classic (DEC-078).
- Promokarten sind standardmäßig aus (DEC-074).
- Das frühere dunkle Gold-/Orbitron-Design gilt nicht mehr (DEC-003).

## Offen
**Zuerst prüfen oder beheben**
1. Test auf dem echten iPad: Abstürze, flüssige Bauphase, neue Rohstoffphase, Dämmerung (DEC-063), Uranverkauf in Australien (DEC-075).
2. Indien: das 3D-Brett konnte zu Beginn der Rohstoffphase ausfallen. `40fd25c` senkt den Grafikspeicher und lässt ohne Kartenbild weiterspielen; für Indien nicht nachgeprüft.
3. Hot-Seat: Stillstand in der Rohstoffphase nach der Übergabe, bisher nur über den Testsprung `jump()` gesehen. Behebung nicht bestätigt.

**Gewünscht, noch nicht gebaut**
4. Kürzere Ladezeit bis zum ersten Zug (Runde 19, Frage 1; das Menü reagiert seit `40fd25c` früher).
5. Startmenü mit weniger, größeren, bildhafteren Knöpfen (Runde 19, Frage 2; Entwurf nötig, noch kein DEC).
6. Feinschliff: gelbes Leuchten, Kamera bei Rivalenbauten, Rundenplakat (DEC-065, DEC-068).
7. Zerlegte Stadt in der Spielanleitung (DEC-031); „Was wäre wenn“-Geste später (DEC-086).
8. Automatische Tests für die Oberfläche von r15; `tests/` deckt ältere Stände ab.

**Wartet auf den Nutzer**
9. Fragebogen Runde 19: 3 von 62 Fragen beantwortet (https://claude.ai/artifact/5eXkHM3hX6qAUM6agHwjz3).
10. Eröffnung wählen (DEC-037), Lichtkreis um bezahlbare Städte (DEC-039), Bewegungsrichtung (DEC-028, DEC-029).
11. Hochformat-Layout noch gewünscht (DEC-006)? Für wen zählt die Statistik im Hot-Seat?

## Arbeiten und Veröffentlichen
1. Vorschau: Server `gm2-placement`, Port 8795. Studio: http://localhost:8795/prototypes/studio/index.html
2. Vor Tests Service Worker abmelden und Caches leeren, sonst läuft der alte Stand.
3. Testsprung: `game15.html?auto=classic&seed=4242&map=de`, dann `jump(s => s.fsm === 'PHASE_4_BUILD_CITIES')` in der Konsole.
4. Regeltests: `node --test engine/engine.test.mjs engine/maps.test.mjs` (54, alle grün am 13.12.). Gegner messen: `engine/aibench.mjs`.
5. Bei Spieländerungen `GM2_BUILD` und `GM2_NOTE` in `version15.js` setzen, DEC-Zeile und Studio-Eintrag ergänzen, lokal committen.
6. Pushen nur auf „Publish“ des Nutzers, aus `hochspannung/`: `git push origin HEAD:gm2-bauhaus HEAD:main`.
7. Nie committen: `studio/refs/`, `design-system/references/_private/`, fremde Aufnahmen. Mehrere Sitzungen teilen den Ordner: nur eigene Dateien committen.

## Altbestand
- Erstes Grid Master 2 (dunkles Design, iPhone): Quelle `gridmaster2.html`, Build `build.py` nach `../gm2/`, Artifact https://claude.ai/artifact/BCSKBvfMdX6vLbpEGTw77k. Dessen Ablauf steht in der Git-Historie dieser Datei (`19ad64e`).
- Original Grid Master: `../src/hochspannung.html`. Spielstände sind getrennt: Schlüssel von Grid Master 2 beginnen mit `gm2-`.
