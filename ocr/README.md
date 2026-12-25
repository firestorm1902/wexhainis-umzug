# Texterkennung für „Liste einlesen“

Liest Teilnehmerlisten aus Screenshots, nur auf dem Gerät (kein Dienst, keine Kosten). Geladen wird erst beim Auswählen eines Bildes.

- `liste.js`: eigener Code (Vorbereitung des Bildes, Namen je Zeile, Bus oder Auto an der Farbe).
- `tesseract.min.js`, `worker.min.js`: tesseract.js 6.0.1 (Apache-2.0); `tesseract-core-*.wasm.js`: tesseract.js-core (Apache-2.0); `deu.traineddata.gz`: Deutsch, 4.0.0_best_int (MIT-Paket @tesseract.js-data/deu).
