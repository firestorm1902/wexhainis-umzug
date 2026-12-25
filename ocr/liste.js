/* Teilnehmerliste aus einem Screenshot lesen: window.wexListe(file, onProgress) → { rows: [{ last, first, k: 'bus' | 'self' | '' }], seats }
   k: grüne Zeile = Bus, graue Zeile = Auto. Ist im Bild nichts grün, entscheidet das Symbol vor dem Namen (Bus so hoch wie breit, Auto flacher); ohne Symbol bleibt k leer. seats = Zahl aus „31 von 57 Sitzplätzen belegt“. */
/* Ist „Nachname, Vorname“ wirklich ein Name? Fließtext mit Komma („Treffpunkte sowie Auf-, Abbau- und …“) aussortieren:
   jedes Wort groß geschrieben (außer von, van, de …), kein Bindestrich am Rand, kein typisches Wort aus dem Text rund um die Liste */
window.wexListeIsName = (last, first) => {
  const PART = /^(von|vom|van|vander|de|der|den|dem|di|da|del|della|dos|du|la|le|el|al|bin|ibn|ben|zu|zum|zur|ten|ter|und)$/, NO = /^(treffpunkte?|abfahrt|ankunft|r(ü|u)ckfahrt|umz(u|ü)ge?|umzugs\p{L}*|aufbau|abbau|aufstellung|uhrzeit|uhr|informationen|infos?|hinweise?|achtung|mitglieder|teilnehmer|angemeldete?|anmeldung(en)?|bus|busse|sitzpl\p{L}*|weitere|folgen|sowie|oder)$/iu;
  const ok = (s, max) => { const w = s.split(' '); return w.length <= max && w.some(x => /^\p{Lu}/u.test(x)) && /^\p{Lu}/u.test(w[w.length - 1]) && w.every(x => (/^\p{Lu}/u.test(x) || (PART.test(x) && x !== 'und')) && !/^-|-$/.test(x) && !NO.test(x)); };
  return ok(last, 4) && ok(first, 4);
};
(function () {
  const BASE = new URL('.', document.currentScript.src).href;
  const js = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Texterkennung nicht geladen')); document.head.append(s); });
  async function pic(file) {
    const url = URL.createObjectURL(file);
    try { const im = new Image(); im.src = url; await im.decode(); return im; } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
  }
  const NAME = /^([\p{L}][\p{L}'’.-]*(?: [\p{L}'’.-]+){0,3}), ?([\p{Lu}][\p{L}'’.-]*(?: [\p{L}'’.-]+){0,3})$/u;
  window.wexListe = async (file, on) => {
    const say = p => { try { on && on(p); } catch (e) {} };
    const im = await pic(file), z = Math.max(1, Math.min(2, 1700 / im.naturalWidth)), W = Math.round(im.naturalWidth * z), H = Math.round(im.naturalHeight * z);
    // sehr lange Bilder in Streifen (Grenze der Zeichenfläche auf dem iPhone rund 16 Mio. Bildpunkte); Überlappung, doppelte Zeilen fallen später weg
    const MAX = Math.floor(9e6 / W), step = Math.max(400, MAX - 160), parts = []; for (let y = 0; y < H; y += step) { parts.push([y, Math.min(MAX, H - y)]); if (y + MAX >= H) break; }
    if (!window.Tesseract) await js(BASE + 'tesseract.min.js');
    let n = 0; const wk = await Tesseract.createWorker('deu', 1, { workerPath: BASE + 'worker.min.js', corePath: BASE.replace(/\/$/, ''), langPath: BASE.replace(/\/$/, ''), workerBlobURL: false, logger: m => { if (m.status === 'recognizing text') say((n + m.progress) / parts.length); } });
    const L = []; let seats = 0;
    try {
      await wk.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '0' });
      for (const [y0, h] of parts) {
        const cv = document.createElement('canvas'); cv.width = W; cv.height = h; const x = cv.getContext('2d', { willReadFrequently: true });
        x.drawImage(im, 0, y0 / z, im.naturalWidth, h / z, 0, 0, W, h);
        const src = x.getImageData(0, 0, W, h), d = src.data, g = new Uint8ClampedArray(d.length); let sum = 0;
        for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2];
        const dark = sum / (d.length / 4 * 3) < 110;   // dunkle Ansicht: umkehren
        for (let i = 0; i < d.length; i += 4) { const v = dark ? 255 - Math.max(d[i], d[i + 1], d[i + 2]) : Math.min(d[i], d[i + 1], d[i + 2]); g[i] = g[i + 1] = g[i + 2] = v; g[i + 3] = 255; }
        x.putImageData(new ImageData(g, W, h), 0, 0);
        const r = await wk.recognize(cv, {}, { text: true, blocks: true }); n++;
        const lines = [].concat(...(r.data.blocks || []).map(b => [].concat(...b.paragraphs.map(p => p.lines))));
        // Farbe einer Zeile: Mittel der farbigen bzw. dunklen Bildpunkte im Text
        const col = (bx) => { let c = [0, 0, 0], m = 0; for (let yy = Math.max(0, bx.y0); yy < Math.min(h, bx.y1); yy += 2) for (let xx = Math.max(0, bx.x0); xx < Math.min(W, bx.x1); xx += 2) { const i = (yy * W + xx) * 4; if (g[i] < 170) { c[0] += d[i]; c[1] += d[i + 1]; c[2] += d[i + 2]; m++; } } return m ? c.map(v => v / m) : null; };
        // Symbol links vom Namen: Verhältnis Höhe zu Breite (0 = keins). hh = übliche Höhe eines Namens
        const icon = (x1, yc, hh) => {
          const X0 = Math.max(0, Math.round(x1 - 2.4 * hh)), X1 = Math.round(x1 - .15 * hh), Y0 = Math.max(0, Math.round(yc - .75 * hh)), Y1 = Math.min(h, Math.round(yc + .75 * hh)), ink = (a, b) => g[(b * W + a) * 4] < 170;
          let e = -1, s = -1, gap = 0;   // von rechts nach links: erste zusammenhängende Spalten mit Farbe
          for (let a = X1; a >= X0; a--) { let on = false; for (let b = Y0; b < Y1 && !on; b++) on = ink(a, b); if (on) { if (e < 0) e = a; s = a; gap = 0; } else if (e >= 0 && ++gap > hh * .12) { if (e - s > hh * .5) break; e = -1; gap = 0; } }
          if (e < 0 || e - s < hh * .5) return 0;
          let t = -1, u = -1; for (let b = Y0; b < Y1; b++) for (let a = s; a <= e; a++) if (ink(a, b)) { if (t < 0) t = b; u = b; break; }
          const q = (u - t + 1) / (e - s + 1); return q > .5 && q < 1.5 ? q : 0;
        };
        lines.forEach(l => {
          const w = l.words.filter(q => q.text.trim()), t = w.map(q => q.text).join(' '), s = t.match(/(\d+)\s+von\s+(\d+)\s+Sitz/i); if (s) seats = +s[1];
          const c = w.findIndex(q => /,$/.test(q.text) || /\p{L},\p{L}/u.test(q.text)); if (c >= 0) L.push({ w, c, col, icon, y: y0 + l.bbox.y0 });
        });
        cv.width = cv.height = 0;
      }
    } finally { wk.terminate(); }
    // Die Namen stehen linksbündig: Symbole links davon (Bus, Auto) weglassen. Spalte = häufigster Anfang des Worts mit dem Komma
    const xs = L.map(l => l.w[l.c].bbox.x0).sort((a, b) => a - b); let col0 = 0, best = 0; xs.forEach(v => { const m = xs.filter(q => Math.abs(q - v) < W * .012).length; if (m > best) { best = m; col0 = v; } });
    const hs = L.map(l => l.w[l.c].bbox.y1 - l.w[l.c].bbox.y0).sort((a, b) => a - b), hh = hs[hs.length >> 1] || 0;
    const rows = [], skip = [], seen = new Set();
    L.forEach(l => {
      const w = l.w.filter(q => q.bbox.x0 > col0 - W * .015 || q.bbox.x1 > col0 + hh); if (!w.length) return;
      const raw = w.map(q => q.text).join(' ');
      const m = w.map(q => q.text).join(' ').replace(/,(?=\S)/, ', ').replace(/[^\p{L}\s,.'’-]/gu, '').replace(/\s+/g, ' ').trim().match(NAME); if (!m || !window.wexListeIsName(m[1], m[2])) { if (raw.length <= 80) skip.push(raw); return; }
      const key = (m[1] + ',' + m[2]).toLowerCase(); if (seen.has(key)) return; seen.add(key);
      const c = l.col({ x0: Math.max(w[0].bbox.x0, col0), x1: w[w.length - 1].bbox.x1, y0: w[0].bbox.y0, y1: w[0].bbox.y1 });
      rows.push({ last: m[1], first: m[2], g: !!c && c[1] > c[0] + 25 && c[1] > c[2] + 25, q: l.icon(col0, (w[0].bbox.y0 + w[0].bbox.y1) / 2, hh) });
    });
    const green = rows.filter(r => r.g).length, kind = r => r.g ? 'bus' : green ? 'self' : !r.q ? '' : r.q > .87 ? 'bus' : 'self';
    return { rows: rows.map(r => ({ last: r.last, first: r.first, k: kind(r) })), skip, seats };
  };
})();
/* Text einer Liste lesen und Namen den Mitgliedern zuordnen (ohne Netz, ohne DOM)
   wexListeText(text) → [{ last, first, k: '' }]
   wexListeMatch(rows, { uid: Name }) → je Zeile { sure: uid } oder { cand: [uid …] } (leer = kein Konto gefunden) */
(function () {
  const tok = s => String(s || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, ' ').trim().split(' ').filter(Boolean);
  window.wexListeKey = s => tok(s).join(' ');
  window.wexListeText = t => {
    const clean = String(t || '').split(/\r?\n|;/).map(l => l.replace(/^[^\p{L}]+/u, '').replace(/\s+/g, ' ').trim()).filter(l => l && l.length <= 60 && !/\d/.test(l));
    const skip = []; let R = clean.map(l => l.match(/^([\p{L}][\p{L}\p{M}'’. -]*), ?([\p{L}][\p{L}\p{M}'’. -]*)$/u)).filter(Boolean).map(m => ({ last: m[1].trim(), first: m[2].trim(), k: '' })).filter(r => window.wexListeIsName(r.last, r.first) || !skip.push(r.last + ', ' + r.first));
    if (!R.length) R = clean.filter(l => /^\p{Lu}[\p{L}\p{M}'’.-]+( [\p{L}\p{M}'’.-]+){1,3}$/u.test(l) && !/\b(Mitglieder|Teilnehmer|Anmeldungen|Informationen|Umzug|Uhr|Sitzpl)/i.test(l)).map(l => { const p = l.split(' '); let last = p.pop(); while (p.length > 1 && /^\p{Ll}/u.test(p[p.length - 1])) last = p.pop() + ' ' + last; return { last, first: p.join(' '), k: '' }; }).filter(r => window.wexListeIsName(r.last, r.first));
    const seen = new Set(); R = R.filter(r => { const k = tok(r.last + ' ' + r.first).join(' '); if (seen.has(k)) return false; seen.add(k); return true; }); R.skip = skip; return R;
  };
  function lev(a, b) { if (Math.abs(a.length - b.length) > 2) return 9; let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; }
  const near = (a, b) => a === b || (Math.min(a.length, b.length) >= 4 && lev(a, b) <= (Math.min(a.length, b.length) >= 8 ? 2 : 1));
  window.wexListeMatch = (rows, names) => {
    const U = Object.keys(names).map(uid => ({ uid, t: tok(names[uid]) }));
    const out = rows.map(r => {
      const L = tok(r.last), V = tok(r.first), A = [], B = [];
      U.forEach(({ uid, t }) => {
        const rest = t.filter(x => !L.includes(x)), all = L.every(x => t.includes(x));
        if (all && rest.length && (V.every(x => rest.includes(x)) || (rest.every(x => V.includes(x)) && rest.includes(V[0])))) { A.push(uid); return; }
        const lastish = all || L.some(x => x.length > 2 && t.some(y => near(x, y))) || t.slice(1).some(y => y.length === 1 && L.some(x => x[0] === y)), firsts = t.filter(y => !L.some(x => near(x, y)) || V.includes(y));
        const firstish = V.some(x => firsts.some(y => near(x, y) || (Math.min(x.length, y.length) >= 3 && (x.startsWith(y) || y.startsWith(x)))));
        if ((lastish && firstish) || (t.length === 1 && t[0] === V[0])) B.push(uid);
      });
      return A.length === 1 ? { sure: A[0] } : { cand: A.length ? A : B };
    });
    // zwei Zeilen auf dasselbe Konto: beide prüfen lassen
    const n = {}; out.forEach(o => { if (o.sure) n[o.sure] = (n[o.sure] || 0) + 1; });
    return out.map(o => o.sure && n[o.sure] > 1 ? { cand: [o.sure] } : o);
  };
})();
