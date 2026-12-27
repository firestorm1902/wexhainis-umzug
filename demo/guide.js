/* Übungen für WexUmzug (Technik: wexhainis-stundentracker/core/demo/). Bei Änderungen an der Oberfläche hier mitziehen. */
const iso = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const ME = 'DEMO_ME';
export function seed() {
  const ev = (title, n, o) => Object.assign({ title, date: iso(n), time: '14:00 Uhr', place: '', kind: 'Umzug', bus: true, cap: 50, dep: '11:30 Uhr ab Parkplatz · Rückfahrt 19:00 Uhr', note: '', closed: false }, o);
  const o = { users: { [ME]: { name: 'Lena Müller', email: 'du@uebung.example', umz: true, mnr: 79 } }, umzcfg: { main: { admins: [] } }, umzSeat: {}, umzBus: {}, umzSelf: {}, umzNo: {}, umzWait: {},
    umzuege: { u1: ev('Umzug Musterstadt', 5, { place: 'Musterstadt', stops: ['Parkplatz Musterweg', 'Busbahnhof'], note: 'Treffpunkt 15 Minuten vor Abfahrt.' }), u2: ev('Nachtumzug Beispieldorf', 6, { kind: 'Nachtumzug', time: '19:00 Uhr', place: 'Beispieldorf' }),
      u3: ev('Umzug Übungshausen', 12, { place: 'Übungshausen', cap: 4, closed: true }), u4: ev('Umzug Probeheim', 20, { place: 'Probeheim', closed: true }), u5: ev('Umzug Vollstadt', 25, { place: 'Vollstadt', cap: 3 }) } };
  const bus = (e, n, uid, name, offer) => { o.umzSeat[e + '_' + n] = { eid: e, n, uid, name, t: 1, offer: !!offer }; o.umzBus[e + '_' + uid] = { eid: e, uid, n }; };
  bus('u1', 1, 'u_max', 'Max Beispiel'); bus('u1', 2, 'u_tom', 'Tom Muster'); o.umzSelf.u1_u_sophie = { eid: 'u1', uid: 'u_sophie', name: 'Sophie Probe', t: 1 };
  bus('u3', 1, 'u_max', 'Max Beispiel', true); bus('u3', 2, 'u_tom', 'Tom Muster'); bus('u3', 3, 'u_karl', 'Opa Karl'); bus('u3', 4, 'u_sophie', 'Sophie Probe');
  bus('u5', 1, 'u_max', 'Max Beispiel'); bus('u5', 2, 'u_tom', 'Tom Muster'); bus('u5', 3, 'u_sophie', 'Sophie Probe'); o.umzWait.u5 = { eid: 'u5', until: Date.now() + 864e5, l: [{ uid: 'u_karl', name: 'Opa Karl', t: 1, by: 'u_karl' }], u: ['u_karl'] };
  bus('u4', 1, ME, 'Lena Müller'); bus('u4', 2, 'u_max', 'Max Beispiel');
  return o;
}
export function tracks({ get, vals, put, del, vis, first, overlay }) {
  const yes = () => overlay() ? first('#mB .btn:not(.sec)') : null;
  const stp = () => overlay() && first('.stpF') ? first('.stpF :checked') ? first('.stpF [type=submit]') : first('.stpF .stpO') : null;   // Fenster „Zustieg zum Bus“
  const nav = v => () => first('#nav [data-v=' + v + ']:not(.on)');
  const seg = () => first('.tseg [data-p="0"]:not(.on)');
  const b = (a, id) => '[data-a=' + a + '][data-id="' + id + '"]';
  const seat = e => vals('umzSeat').find(s => s.eid === e && s.uid === ME);
  return { member: { steps: [
    { t: 'Willkommen', say: 'Du bist hier als <b>Lena Müller</b> angemeldet. Alles ist nur Übung: Die Termine sind erfunden und nichts geht an den Verein.', ok: () => true },
    { t: 'Übersicht', say: 'Auf der Startseite siehst du, was in den nächsten Tagen ansteht. Tippe auf <b>30 Tage</b>, um weiter vorauszuschauen. Rechts steht das <b>Wetter</b>, sobald es eine Vorhersage gibt.', hl: ['[data-a=days][data-d="30"]', nav('home')], ok: () => vis('[data-a=days][data-d="30"].on') },
    { t: 'Mit dem Bus anmelden', say: 'Öffne den <b>Umzug Musterstadt</b>, tippe auf <b>Anmelden</b> (oder wische die Karte nach rechts) und dann auf <b>Mit dem Bus</b>. Wähle noch, wo du einsteigst. Du bekommst einen festen Platz, solange welche frei sind.', hl: [stp, b('bus', 'u1'), b('choose', 'u1'), b('openEv', 'u1'), seg, nav('list')], ok: () => !!seat('u1') },
    { t: 'Doch selber fahren', say: 'Pläne geändert? Tippe bei Musterstadt auf <b>Doch selber fahren</b> und bestätige. Dein Busplatz wird dann für andere frei.', low: 'Bestätige mit „Ja, selber fahren“.', hl: [yes, b('toSelf', 'u1'), b('openEv', 'u1'), seg, nav('list')], ok: () => !!get('umzSelf', 'u1_' + ME) },
    { t: 'Ich kann nicht', say: 'Beim <b>Nachtumzug Beispieldorf</b> hast du keine Zeit. Tippe auf <b>Ich kann nicht</b> oder wische die Karte nach links. So weiß der Verein Bescheid. Wer abgesagt hat, sehen nur die Umzug-Admins.', hl: [b('sayNo', 'u2'), b('openEv', 'u2'), seg, nav('list')], ok: () => !!get('umzNo', 'u2_' + ME) },
    { t: 'Absage zurücknehmen', say: 'Es klappt doch? Tippe auf <b>Doch anmelden</b> und wähle aus, oder tippe auf <b>Absage zurücknehmen</b>.', hl: [b('undoNo', 'u2'), b('openEv', 'u2'), seg, nav('list')], ok: () => !get('umzNo', 'u2_' + ME) },
    { t: 'Tauschbörse: Platz übernehmen', say: 'Der Bus nach Übungshausen ist voll und die Anmeldung geschlossen. Max gibt seinen Platz ab. Öffne unten <b>Tauschbörse</b>, tippe auf <b>Platz übernehmen</b> und bestätige.', low: 'Bestätige mit „Übernehmen“.', hl: [yes, '[data-a=take]', nav('swap')], ok: () => !!seat('u3') },
    { t: 'Eigenen Platz freigeben', say: 'Für <b>Probeheim</b> hast du einen Busplatz, die Anmeldung ist aber schon zu. Öffne <b>Meine</b> und gib den Platz bei Probeheim in der Tauschbörse frei. Er bleibt (mit eventuellen Kosten) bei dir, bis ihn jemand übernimmt.', hl: [b('offer', 'u4_1'), nav('mine')], ok: () => { const s = get('umzSeat', 'u4_1'); return !!s && (s.offer || s.uid !== ME); } },
    { t: 'Jemand übernimmt', say: 'Tippe hier in der Karte auf <b>Tom übernimmt</b>. Unter „Meine“ steht danach, wer deinen Platz hat. Du bist dann automatisch abgemeldet.',
      act: () => ({ label: '🚌 Tom übernimmt (Simulation)', fn: () => { put('umzSeat', 'u4_1', { uid: 'u_tom', name: 'Tom Muster', offer: false, prev: ME, prevName: 'Lena Müller', prevT: Date.now() }, true); del('umzBus', 'u4_' + ME); put('umzBus', 'u4_u_tom', { eid: 'u4', uid: 'u_tom', n: 1 }); } }), ok: () => (get('umzSeat', 'u4_1') || {}).uid !== ME },
    { t: 'Warteliste', say: 'Der Bus nach <b>Vollstadt</b> ist voll. Tippe bei Vollstadt auf <b>Anmelden</b> und dann auf <b>Auf die Warteliste</b>. Du siehst sofort, welche Nummer du hast.', hl: [b('wait', 'u5'), b('choose', 'u5'), b('openEv', 'u5'), seg, nav('list')], ok: () => ((get('umzWait', 'u5') || {}).l || []).some(x => x.uid === ME) || !!seat('u5') },
    { t: 'Nachrücken', say: 'Tippe hier in der Karte auf <b>Zwei Plätze werden frei</b>. Opa Karl und du rücken automatisch nach. In echt bekommst du dazu eine Nachricht. Das läuft bis zum Tag vor dem Umzug um 18 Uhr.',
      act: () => ({ label: '🚌 Zwei Plätze werden frei (Simulation)', fn: () => { const t = Date.now(); del('umzWait', 'u5'); [[1, 'u_karl', 'Opa Karl', 'u_max'], [2, ME, 'Lena Müller', 'u_tom']].forEach(([n, uid, name, old]) => { del('umzBus', 'u5_' + old); put('umzSeat', 'u5_' + n, { eid: 'u5', n, uid, name, t, wl: t, offer: false }); put('umzBus', 'u5_' + uid, { eid: 'u5', uid, n }); }); } }), ok: () => !!seat('u5') },
    { t: 'Kind mitnehmen', say: 'Dein Kind hat kein eigenes Konto? Trage <b>Mia</b> unter <b>Meine</b> mit <b>+ Kind ohne Konto</b> ein. Dann meldest du Mia bei Musterstadt unter <b>Familie</b> mit <b>Bus</b> und Zustieg an.', hl: [stp, () => { const i = overlay() ? first('#inF input') : null; return !i ? null : i.value.trim() ? first('#inF [type=submit]') : i; }, '[data-a=famSet][data-id="u1"][data-k=bus]', '[data-a=famAdd]', nav('mine')], ok: () => vals('umzSeat').concat(vals('umzSelf')).some(x => x.par === ME) },
    { t: 'Kalender', say: 'Unter <b>Termine</b> wechselst du oben zwischen kommenden und vergangenen Terminen und dem <b>Kalender</b>. <b>Alle auf der Karte</b> zeigt, wo es überall hingeht. Mit „In meinen Kalender“ kommt ein Termin auf dein Handy; unter „Konto“ kannst du alle Termine abonnieren.', hl: ['[data-a=lmode][data-m=cal]:not(.on)', nav('list')], ok: () => vis('.card.cal') },
    { t: 'Geschafft! 🎉', say: 'Das war alles Wichtige. Fragen und Fehler schickst du über <b>Kontakt & Feedback</b>. Tippe auf <b>Übung beenden</b>, dann bist du wieder in der echten App.', ok: () => true }
  ] } };
}
