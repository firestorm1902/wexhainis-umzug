# Hinweise für Claude

- Einzeldatei-App (`index.html` + `sw.js`). Bei jeder Änderung `APP_VERSION` in `index.html` und `VERSION` in `sw.js` hochzählen.
- Firestore-Regeln liegen NICHT hier: maßgeblich ist `firestore.rules` im Repo `firestorm1902/wexhainis-stundentracker` (Abschnitt „WexUmzug“: `umzcfg`, `umzuege`, `umzSeat`, `umzBus`, `umzSelf`). Nach Änderungen identisch in alle drei App-Repos committen; veröffentlicht wird automatisch.
- Datenmodell: Busplatz = Dokument `umzSeat/{eid}_{n}` (n ≤ cap). Merker `umzBus/{eid}_{uid}` verhindert zwei Plätze pro Person und wird im selben Schreibvorgang angelegt/gelöscht. `umzSelf/{eid}_{uid}` = fährt selber. Tauschbörse: `offer: true` am Platz; Übernahme schreibt `prev`/`prevName`.
