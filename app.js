// Tabi: family trip companion. All trip content arrives encrypted and is unlocked by the key in the link.
const $ = (s, r = document) => r.querySelector(s);
const VERSION = 24;
const app = $('#app'), tabsEl = $('#tabs'), sheetRoot = $('#sheet-root');

// ---------- tiny DOM helper ----------
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v; // only used with built-in icon markup
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(9)) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : String(kid));
  return el;
}
const ICONS = {
  today: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  days: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  ideas: '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.6-7 10-7 10z"/>',
  book: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>',
  more: '<path d="M5 7h14M5 12h14M5 17h14"/>',
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  dir: '<path d="M12 3l9 9-9 9-9-9z"/><path d="M9 14v-3h5M12 9l2 2-2 2"/>',
  van: '<path d="M3 16V7h10l4 4h3a1 1 0 011 1v4h-2M3 16h2M9 16h6"/><circle cx="7" cy="16.5" r="2"/><circle cx="17" cy="16.5" r="2"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
  swap: '<path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
  road: '<path d="M8 3L5 21M16 3l3 18M12 4v3M12 11v3M12 18v3"/>',
  warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',
  file: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/>',
  phone: '<path d="M6 3h4l1.5 5-2.5 1.5a12 12 0 005.5 5.5L16 12.5l5 1.5v4a2 2 0 01-2 2A16 16 0 014 5a2 2 0 012-2z"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h9"/>',
  dl: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  bed: '<path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 00-3-3h-7v5"/><circle cx="7" cy="11" r="1.6"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M12 6l-2-2M12 6l2-2M12 18l-2 2M12 18l2 2"/>',
  cloud: '<path d="M7 18a4 4 0 01-.6-7.96A5.5 5.5 0 0117 9.5a4.25 4.25 0 01.5 8.5z"/>',
  rain: '<path d="M7 15a4 4 0 01-.6-7.96A5.5 5.5 0 0117 6.5a4.25 4.25 0 01.5 8.5z"/><path d="M8.5 18l-1 3M12.5 18l-1 3M16.5 18l-1 3"/>',
  walk: '<circle cx="13" cy="4.5" r="1.8"/><path d="M9 21l2.5-6-2.5-3 1.5-4.5 3 .5 2 3 3 1M11 15l3 2 1 4M10.5 7.5L7 9.5v3"/>',
  car: '<path d="M4 16v-3l2-5h12l2 5v3M4 16h16M4 16v2M20 16v2M6.5 13h11"/><circle cx="7.5" cy="16" r="0.6"/><circle cx="16.5" cy="16" r="0.6"/>',
  train: '<rect x="6" y="3" width="12" height="14" rx="3"/><path d="M6 11h12M9 21l1.5-4M15 21l-1.5-4M9.5 14h.01M14.5 14h.01"/>',
  plane: '<path d="M21 12l-7-1.5L10 3H8l2 7.5-5 .5-1.5-2H2l1 3-1 3h1.5L5 13l5 .5L8 21h2l4-7.5 7-1.5z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  key: '<circle cx="8" cy="14" r="4"/><path d="M11 11l9-9M16 6l3 3"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
};
const icon = (n) => h('svg', { class: 'i', viewBox: '0 0 24 24', 'aria-hidden': 'true', html: ICONS[n] || '' });
// innerHTML on an SVG created with createElement would be HTML-namespaced, so build it properly:
function svg(n) {
  const t = document.createElement('template');
  t.innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  return t.content.firstChild;
}
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200);
}

// ---------- key and decryption ----------
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const params = new URLSearchParams(location.hash.slice(1));
let keyStr = params.get('k') || store.get('tabi:k', '');
if (params.get('k')) store.set('tabi:k', params.get('k'));
if (params.get('me')) store.set('tabi:me', params.get('me') === '1');
const isMe = () => store.get('tabi:me', false);
let cryptoKey;
function b64u(s) {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')); const a = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a;
}
async function decrypt(buf) {
  const a = new Uint8Array(buf);
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: a.slice(0, 12) }, cryptoKey, a.slice(12));
}
async function fetchPlain(path) {
  const r = await fetch(path, { cache: 'no-cache' });
  if (!r.ok) throw new Error('fetch ' + r.status);
  return decrypt(await r.arrayBuffer());
}

// ---------- state kept on this phone ----------
const S = store.get('tabi:state', {});
S.my ??= { book: [], buy: [], do: [] }; S.myDone ??= {};
const save = () => store.set('tabi:state', S);

let D; // trip data, with everyone's changes applied
let BASE = ''; // the trip as last built from the sheet
let SH = { idea: {}, todo: {}, wishes: [], tasks: [], bookings: [] }; // shared picks, ticks, wishes and personal lists
const outbox = store.get('tabi:outbox', []); // changes not yet sent
let remote = store.get('tabi:remote', []); // changes everyone has made
const OLD_NAMES = { Niracha: 'Nana' };
const who = () => { const w = store.get('tabi:who', ''); return OLD_NAMES[w] || w; };
const people = () => D.meta.names || D.meta.travellers;
const AREAS = ['Kanazawa', 'Hakuba', 'Matsumoto', 'Lake Yamanaka and Fuji', 'Hakone', 'Tokyo'];
function dayAreas(day) {
  const out = new Set(); const t = day.title + ' ' + (hotelFor(day.date)?.stop || '');
  for (const a of AREAS) if (t.includes(a.split(' and ')[0]) || (a.startsWith('Lake') && /Yamanaka|Oshino|Fuji|Gotemba/.test(t))) out.add(a);
  return [...out];
}
const whereLabel = (t) => t.day ? (() => { const d = D.days.find(x => x.id === t.day); return d ? fmtDate(d.date) : ''; })() : (t.area || 'General');
const bridge = () => (D?.config?.bridge?.url ? D.config.bridge : null);
const hm = (t) => /^\d\d:\d\d$/.test(t || '') ? t : '';
function placeStop(day, stop) {
  const i = day.stops.indexOf(stop); if (i >= 0) day.stops.splice(i, 1);
  let at = day.stops.findIndex(x => x.nextDay || (stop.t && x.t && x.t > stop.t));
  if (at < 0) at = day.stops.length;
  day.stops.splice(at, 0, stop);
}
function findStop(key) { for (const d of D.days) { const st = d.stops.find(x => x.key === key); if (st) return [d, st]; } return []; }
function applyChange(c) {
  const x = c.data || {};
  if (c.kind === 'idea') (SH.idea[c.item] ??= {})[c.who] = x.status || '';
  else if (c.kind === 'todo') SH.todo[c.item] = !!x.done;
  else if (c.kind === 'wish') SH.wishes.push({ id: c.id, text: c.item, who: c.who });
  else if (c.kind === 'wishDel') SH.wishes = SH.wishes.filter(w => w.id !== c.item);
  else if (c.kind === 'task') SH.tasks.push({ id: c.id, text: c.item, who: c.who, day: x.day || '', area: x.area || '', done: false });
  else if (c.kind === 'taskDone') { const t = SH.tasks.find(t => t.id === c.item); if (t) t.done = !!x.done; }
  else if (c.kind === 'taskDel') SH.tasks = SH.tasks.filter(t => t.id !== c.item);
  else if (c.kind === 'taskEdit') { const t = SH.tasks.find(t => t.id === c.item); if (t) { if (x.text) t.text = x.text; t.day = x.day || ''; t.area = x.area || ''; } }
  else if (c.kind === 'wishEdit') { const w = SH.wishes.find(w => w.id === c.item); if (w && x.text) w.text = x.text; }
  else if (c.kind === 'booking') SH.bookings.push({ id: c.id, who: c.who, title: c.item, ...x });
  else if (c.kind === 'bookingEdit') { const b = SH.bookings.find(b => b.id === c.item); if (b) Object.assign(b, x, { who: c.who }); }
  else if (c.kind === 'bookingDel') SH.bookings = SH.bookings.filter(b => b.id !== c.item);
  else if (c.kind === 'stopMove') {
    const [d, st] = findStop(c.item); const to = D.days.find(q => q.id === x.day) || d; if (!st) return;
    d.stops.splice(d.stops.indexOf(st), 1); st.by = c.who;
    if (x.before === '@time') return placeStop(to, st);
    let at = x.before ? to.stops.findIndex(q => q.key === x.before) : -1;
    if (at < 0) { at = to.stops.findIndex(q => q.nextDay); if (at < 0) at = to.stops.length; }
    to.stops.splice(at, 0, st);
    // a time that no longer fits between its neighbours is dropped, not shown wrong
    const prev = to.stops.slice(0, at).reverse().find(q => q.t), next = to.stops.slice(at + 1).find(q => q.t && !q.nextDay);
    if (st.t && ((prev && prev.t > st.t) || (next && next.t < st.t))) { st.t = ''; st.time = ''; }
  }
  else if (c.kind === 'stopAdd') {
    const d = D.days.find(d => d.id === x.day);
    if (d) placeStop(d, { key: c.id, time: x.time || '', t: hm(x.time), plan: c.item, place: x.place || c.item, getting: '', note: x.note || '', optional: false, by: c.who });
  } else if (c.kind === 'stopEdit') {
    const [d, st] = findStop(c.item); if (!st) return;
    for (const k of ['time', 'plan', 'place', 'note']) if (typeof x[k] === 'string') st[k] = x[k];
    if (typeof x.time === 'string' && hm(x.time) !== st.t) { st.t = hm(x.time); st.time = hm(x.time) || x.time; placeStop(d, st); }
    st.by = c.who;
  } else if (c.kind === 'stopDel') { const [d, st] = findStop(c.item); if (st) d.stops.splice(d.stops.indexOf(st), 1); }
}
function rebuild() {
  D = JSON.parse(BASE);
  D.files ??= []; D.ideas ??= []; D.backups ??= []; D.config ??= {};
  const all = [...remote, ...outbox.filter(o => !new Set(remote.map(r => r.id)).has(o.id))];
  // A day can hold more than one version of its plan. The last pick anyone made wins, for the whole family.
  for (const d of D.days) {
    if (!d.versions?.length) continue;
    const pick = all.filter(c => c.kind === 'dayPlan' && c.item === d.id).pop();
    const v = d.versions.find(q => q.id === pick?.data?.v) || d.versions[0];
    d.version = v.id; d.versionBy = pick && v.id === pick.data.v ? pick.who : '';
    d.title = v.title || d.title; d.stops = v.stops;
    d.stops.forEach((st) => { st.ver = v === d.versions[0] ? '' : v.id; });
    if (v.drives) { const at = D.drives.findIndex(w => w.date === d.date); D.drives = D.drives.filter(w => w.date !== d.date); D.drives.splice(at < 0 ? D.drives.length : at, 0, ...v.drives); }
  }
  D.days.forEach(d => d.stops.forEach((st, i) => { st.key = st.ver ? `${d.id}~${st.ver}:${i}` : `${d.id}:${i}`; }));
  SH = { idea: {}, todo: {}, wishes: [], tasks: [], bookings: [] };
  SH.bookings = (D.bookings || []).map(b => ({ ...b, fixed: true }));
  const seen = new Set(remote.map(r => r.id));
  for (const c of [...remote, ...outbox.filter(o => !seen.has(o.id))]) { try { applyChange(c); } catch { /* skip a bad row */ } }
}
async function flush() {
  const b = bridge(); if (!b || !outbox.length) return;
  try {
    const r = await fetch(b.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ t: b.t, changes: outbox }) });
    const j = await r.json(); if (!j.ok) return;
    remote.push(...outbox.filter(o => !remote.some(r => r.id === o.id))); outbox.length = 0;
    store.set('tabi:outbox', outbox); store.set('tabi:remote', remote);
  } catch { /* stays in the outbox and goes next time */ }
}
async function pull() {
  const b = bridge(); if (!b) return;
  try {
    const j = await (await fetch(`${b.url}?t=${encodeURIComponent(b.t)}&_=${Date.now()}`)).json();
    if (!j.ok) return;
    remote = j.changes; store.set('tabi:remote', remote);
    const before = JSON.stringify([D.days, SH]); rebuild();
    if (JSON.stringify([D.days, SH]) !== before && !layers.length && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) render();
  } catch { /* offline: keep what we have */ }
}
function emit(kind, item, data) {
  outbox.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), who: who() || 'Someone', kind, item, data: data || {} });
  store.set('tabi:outbox', outbox); rebuild(); flush();
}
function askWho(then) {
  if (who()) return then();
  const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Who is this?' },
    h('div', { class: 'grab' }), h('div', { class: 'top' }, h('h2', {}, 'Who is this?'), closeBtn()),
    h('p', { class: 'muted', style: 'margin-top:6px' }, 'So the family can see who added or picked what. Asked once.'),
    h('div', { class: 'acts', style: 'flex-direction:column' }, people().map(n => h('button', { class: 'btn', style: 'flex:none', onclick: () => {
      store.set('tabi:who', n); closeLayer(); setTimeout(then, 60); } }, n))));
  const scrim = h('div', { class: 'scrim', onclick: (e) => { if (e.target === scrim) closeLayer(); } }, sheet); openLayer(scrim);
}
function stopForm(day, stop, preset) {
  const f = { time: stop?.t || preset?.time || '', plan: stop?.plan || preset?.plan || '', place: stop?.place || preset?.place || '', note: stop?.note || '' };
  let dsel = day.id;
  const inp = (label, key, attrs) => h('label', { class: 'field' }, h('span', {}, label),
    h(attrs?.rows ? 'textarea' : 'input', { ...attrs, value: f[key], oninput: (e) => { f[key] = e.target.value; } }, attrs?.rows ? f[key] : null));
  const save = () => {
    if (!f.plan.trim()) return toast('Say what the stop is first');
    if (stop) { emit('stopEdit', stop.key, { time: f.time, plan: f.plan.trim(), place: f.place.trim() || stop.place, note: f.note.trim() });
      if (dsel !== day.id) { emit('stopMove', stop.key, { day: dsel, before: '@time' }); dayId = dsel; } }
    else emit('stopAdd', f.plan.trim(), { day: dsel, time: f.time, place: f.place.trim(), note: f.note.trim() });
    closeLayer(); if (!stop) dayId = dsel; setTimeout(() => { render(); toast(stop ? 'Saved' : 'Added to the plan'); }, 80);
  };
  const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': stop ? 'Change this stop' : 'Add a stop' },
    h('div', { class: 'grab' }), h('div', { class: 'top' }, h('h2', {}, stop ? 'Change this stop' : 'Add a stop'), closeBtn()),
    h('label', { class: 'field' }, h('span', {}, stop ? 'Day (pick another to move it)' : 'Day'), h('select', { onchange: (e) => { dsel = e.target.value; } },
      D.days.map(d => h('option', { value: d.id, selected: d.id === day.id }, `${fmtDate(d.date)} · ${d.title}`)))),
    inp('Around what time (optional)', 'time', { type: 'time' }),
    inp('What', 'plan', { type: 'text', placeholder: 'Coffee at a kissaten', enterkeyhint: 'next' }),
    inp('Where (name of the place)', 'place', { type: 'text', placeholder: 'Used for the Map button' }),
    inp('Note (optional)', 'note', { rows: 2 }),
    h('div', { class: 'acts' }, h('button', { class: 'btn pri', onclick: save }, stop ? 'Save' : 'Add to the plan')));
  const scrim = h('div', { class: 'scrim', onclick: (e) => { if (e.target === scrim) closeLayer(); } }, sheet); openLayer(scrim);
}
// A fresh open starts on Today; a return to the app or a self-update reload keeps the page.
let view = 'today';
try { if (sessionStorage.getItem('tabi:open')) view = store.get('tabi:view', 'today'); else { sessionStorage.setItem('tabi:open', '1'); store.set('tabi:view', 'today'); } } catch (e) {}
let dayId = null;

// ---------- time ----------
function nowParts() {
  const o = new URLSearchParams(location.search).get('at'); // test hook: ?at=2026-12-31T14:30 (Japan time)
  if (o) return { date: o.slice(0, 10), hm: o.slice(11, 16) };
  const ms = Date.now();
  // Until the outbound flight leaves, the family is on Bangkok time (UTC+7); after that, Japan time (UTC+9).
  const off = ms < Date.UTC(2026, 11, 30, 17, 5) ? 7 : 9;
  const d = new Date(ms + off * 3600e3).toISOString();
  return { date: d.slice(0, 10), hm: d.slice(11, 16) };
}
const fmtDate = (iso) => {
  const d = new Date(iso + 'T00:00:00Z');
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
};
function todayDay() {
  const { date } = nowParts();
  return D.days.find(d => d.date === date) || null;
}

// ---------- places ----------
const place = (name) => D.places[name] || null;
const mapUrl = (name) => place(name)?.map || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}`;
function dirUrl(name) {
  const m = mapUrl(name); const q = new URL(m).searchParams.get('query') || name;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`;
}
const ext = (href, cls, ...kids) => h('a', { class: cls, href, target: '_blank', rel: 'noopener' }, kids);

// ---------- sheets and overlays (Android back closes them) ----------
const layers = [];
function openLayer(el) {
  el._from = document.activeElement;
  sheetRoot.append(el); layers.push(el); history.pushState({ layer: layers.length }, '');
  document.body.style.overflow = 'hidden';
  el.querySelector('button, a')?.focus({ preventScroll: true });
}
function closeLayer(fromPop) {
  const el = layers.pop(); if (!el) return;
  el.remove(); el.dispatchEvent(new Event('closed'));
  if (!layers.length) document.body.style.overflow = '';
  if (!fromPop) history.back();
  if (el._from?.isConnected) el._from.focus({ preventScroll: true });
}
// A delete takes two taps, and the first one times out, so a stray tap removes nothing.
function armed(btn, label, fn) {
  let on = false, t;
  const rest = btn.cloneNode(true).childNodes;
  btn.addEventListener('click', () => {
    if (on) { clearTimeout(t); return fn(); }
    on = true; btn.classList.add('armed'); btn.replaceChildren(label);
    t = setTimeout(() => { on = false; btn.classList.remove('armed'); btn.replaceChildren(...[...rest].map(n => n.cloneNode(true))); }, 4000);
  });
  return btn;
}
addEventListener('popstate', () => { if (layers.length) closeLayer(true); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && layers.length) closeLayer(); });
const closeBtn = () => h('button', { class: 'close', 'aria-label': 'Close', onclick: () => closeLayer() }, svg('x'));

function showDriver(name) {
  const p = place(name);
  openLayer(h('div', { class: 'driver', role: 'dialog', 'aria-label': 'Name to show the driver' },
    closeBtn(),
    h('div', {}, h('div', { class: 'big', lang: p?.jp ? 'ja' : 'en' }, p?.jp || name),
      p?.jp ? h('div', { class: 'ask', lang: 'ja' }, 'ここまでお願いします') : null),
    h('div', { class: 'en' }, name, p?.jp ? h('small', {}, 'The line under the name says "Please take us here"') : h('small', {}, 'No Japanese name on file, so show the map instead'))));
}

function placeSheet(name, stop) {
  const p = place(name) || {};
  const info = D.placeinfo?.[name];
  const related = D.ideas.filter(i => p.area && (i.area === p.area || i.subArea === p.area || (i.area || '').includes(p.area))).slice(0, 6);
  const sheet = h('div', { class: 'sheet drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': name },
    h('div', { class: 'grab' }),
    h('div', { class: 'top' },
      h('div', {}, h('h2', {}, name), p.jp && p.jp !== name ? h('div', { class: 'jp', lang: 'ja' }, p.jp) : null,
        h('div', { class: 'small muted' }, [p.type, p.area].filter(Boolean).join(' · '))),
      closeBtn()),
    h('div', { class: 'acts go' },
      ext(dirUrl(name), 'btn pri', svg('dir'), 'Directions'),
      ext(mapUrl(name), 'btn', svg('pin'), 'Map'),
      h('button', { class: 'btn', onclick: () => showDriver(name) }, svg('van'), 'Show driver')),
    /^https:\/\//.test(info?.photo || '') ? h('figure', { style: 'margin:0' },
      h('img', { class: 'photo', src: info.photo, alt: info.photoAlt || name, loading: 'lazy', referrerpolicy: 'no-referrer',
        onerror: (e) => e.currentTarget.parentNode.remove() }),
      info.photoCredit ? h('figcaption', { class: 'small muted', style: 'margin-top:4px;font-size:13px' }, info.photoCredit) : null) : null,
    info?.about ? h('div', { class: 'blk' }, h('p', {}, info.about)) : null,
    stop ? h('div', { class: 'blk' }, h('h3', {}, stop.time ? `${stop.time} · the plan` : 'The plan'), h('p', {}, stop.plan),
      stop.getting ? h('p', { class: 'muted small', style: 'margin-top:4px' }, 'Getting there: ' + stop.getting) : null) : null,
    (() => { const date = stop?.date || D.days.find(d => d.stops.includes(stop))?.date || Object.keys(D.hours?.[name] || {})[0];
      const l = date && hoursLine(name, date, nowParts()); if (!l) return null;
      return h('div', { class: 'blk' }, h('h3', {}, `Opening hours, ${fmtDate(date)}`),
        h('p', {}, l.warn ? h('b', { class: l.cls }, l.warn + '. ') : null, l.text),
        l.confirmed ? null : h('p', { class: 'small muted', style: 'margin-top:4px' }, 'These are the usual hours and may differ over New Year. ', ext(mapUrl(name), '', 'Check live hours on Google Maps'), '.')); })(),
    (stop?.note || p.note) ? h('div', { class: 'blk' }, h('h3', {}, 'Know before you go'), h('p', {}, stop?.note || p.note),
    ) : null,
    stop?.key ? h('div', { class: 'acts' },
      h('button', { class: 'btn ghost sm', onclick: () => askWho(() => { const [d] = findStop(stop.key); closeLayer(); setTimeout(() => stopForm(d, stop), 80); }) }, 'Change time or details'),
      armed(h('button', { class: 'btn ghost sm' }, 'Remove from plan'), 'Tap again to remove',
        () => askWho(() => { emit('stopDel', stop.key); closeLayer(); setTimeout(() => { render(); toast('Removed from the plan'); }, 80); }))) : null,
    stop?.by ? h('p', { class: 'note-local' }, `Last changed by ${stop.by}.`) : null,
    info?.nearby?.length ? h('div', { class: 'blk' }, h('h3', {}, 'Nearby'),
      h('ul', { class: 'near' }, info.nearby.map(n => h('li', {},
        ext(n.map || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(n.q || n.name)}`, '', n.name),
        n.kind ? h('span', { class: 'muted small' }, ' · ' + n.kind) : null,
        h('div', { class: 'small muted' }, n.why || ''))))) : null,
    related.length ? h('div', { class: 'blk' }, h('h3', {}, 'Ideas around here'),
      h('ul', { class: 'near' }, related.map(i => h('li', {},
        ext(mapUrl(i.place || i.name), '', i.name), h('span', { class: 'muted small' }, i.type ? ' · ' + i.type : ''),
        i.goodFor ? h('div', { class: 'small muted' }, i.goodFor) : null)))) : null,
  );
  const scrim = h('div', { class: 'scrim', onclick: (e) => { if (e.target === scrim) closeLayer(); } }, sheet);
  openLayer(scrim);
}

async function openFile(f) {
  const pages = h('div', { class: 'pages' }, h('div', { class: 'wait' }, 'Opening…'));
  const urls = [];
  const dl = h('button', { class: 'btn sm', onclick: async () => {
    try {
      const buf = await fetchPlain(`f/${f.id}.bin`);
      const u = URL.createObjectURL(new Blob([buf], { type: 'application/pdf' })); urls.push(u);
      h('a', { href: u, download: f.name }).click();
    } catch { toast('Could not get the PDF. Check your connection.'); }
  } }, svg('dl'), 'PDF');
  const v = h('div', { class: 'viewer', role: 'dialog', 'aria-label': f.title },
    h('div', { class: 'bar' }, h('button', { class: 'btn sm', 'aria-label': 'Close', onclick: () => closeLayer() }, svg('x')), h('b', {}, f.title), dl), pages);
  v.addEventListener('closed', () => urls.forEach(URL.revokeObjectURL));
  openLayer(v);
  try {
    for (let n = 1; n <= f.pages; n++) {
      const buf = await fetchPlain(`f/${f.id}-${n}.bin`);
      const u = URL.createObjectURL(new Blob([buf], { type: 'image/jpeg' })); urls.push(u);
      if (n === 1) pages.textContent = '';
      pages.append(h('img', { src: u, alt: `${f.title}, page ${n}` }));
    }
  } catch { pages.replaceChildren(h('div', { class: 'wait' }, 'This file could not be opened. Check your connection and try again.')); }
}
const fileBtn = (f) => h('button', { class: 'filebtn', onclick: () => openFile(f) }, svg('file'),
  h('span', {}, f.title, h('small', {}, `${f.pages} page${f.pages > 1 ? 's' : ''}`)));

// ---------- opening hours ----------
const hoursFor = (name, date) => D.hours?.[name]?.[date] || null;
const mins = (t) => +t.slice(0, 2) * 60 + +t.slice(3, 5);
// Returns {text, warn, cls} for a place on a date; warn only when that date is today.
function hoursLine(name, date, np) {
  const hr = hoursFor(name, date); if (!hr) return null;
  let warn = '', cls = '';
  if (np && np.date === date) {
    const now = mins(np.hm);
    const end = hr.lastEntry || hr.close;
    if (hr.open && now < mins(hr.open)) warn = `Opens at ${hr.open}`;
    else if (end && /^\d\d:\d\d$/.test(end)) {
      const left = mins(end) - now;
      if (left <= 0) { warn = hr.lastEntry && hr.close && now < mins(hr.close) ? 'Last entry has passed' : 'Closed now'; cls = 'late'; }
      else if (left <= 90) { warn = `${hr.lastEntry ? 'Last entry' : 'Closes'} in ${left >= 60 ? '1 h ' + (left - 60) : left} min`; cls = 'late'; }
    }
  }
  return { text: hr.text + (hr.confirmed || /not confirmed/i.test(hr.text) ? '' : ' (not confirmed)'), warn, cls, confirmed: hr.confirmed };
}
function hoursEl(name, date, np) {
  const l = hoursLine(name, date, np); if (!l) return null;
  return h('span', { class: 'hrs' }, l.warn ? h('b', { class: l.cls }, l.warn + '. ') : null, l.text);
}

// ---------- shared pieces ----------
function stopState(day, i, np) {
  if (!np || day.date !== np.date) return day.date < (np?.date || '') ? 'past' : '';
  const stops = day.stops; const t = stops[i].t;
  if (stops[i].nextDay) return '';
  let cur = -1;
  stops.forEach((s, j) => { if (s.t && !s.nextDay && s.t <= np.hm) cur = j; });
  if (i < cur) return 'past'; if (i === cur) return 'now';
  return t ? '' : '';
}
let arrange = false;
function timeline(day, np, canArrange) {
  if (canArrange && arrange) {
    const mv = day.stops.filter(s => s.key && !s.nextDay);
    const go = (s, dir) => { const i = mv.indexOf(s), j = i + dir; if (j < 0 || j >= mv.length) return;
      const before = dir < 0 ? mv[j].key : (mv[j + 1]?.key || '');
      askWho(() => { emit('stopMove', s.key, { day: day.id, before }); render(); }); };
    return h('ol', { class: 'line arr' }, day.stops.map((s) => { const i = mv.indexOf(s);
      return h('li', {}, h('span', { class: 't num' }, s.time || ''), h('span', { class: 'dot' }),
        h('div', { class: 'stop mv' }, h('span', { class: 'ttl' }, s.plan.replace(/^Optional:\s*/, '')),
          i < 0 ? null : h('span', { class: 'mvb' },
            h('button', { 'aria-label': 'Move up: ' + s.plan, disabled: i === 0 ? '' : null, onclick: () => go(s, -1) }, svg('up')),
            h('button', { 'aria-label': 'Move down: ' + s.plan, disabled: i === mv.length - 1 ? '' : null, onclick: () => go(s, 1) }, svg('down')),
            h('button', { class: 'day', onclick: () => askWho(() => stopForm(day, s)) }, 'Other day')))); }));
  }
  return h('ol', { class: 'line' }, day.stops.map((s, i) => {
    const st = stopState(day, i, np);
    return h('li', { class: [st, s.optional ? 'opt' : ''].join(' ').trim() },
      h('span', { class: 't num' }, (() => { const m = /^(\D+?)\s*(\d{1,2}:\d\d)$/.exec(s.time || ''); return m ? [h('small', {}, m[1]), m[2]] : (s.time || ''); })()), h('span', { class: 'dot' }),
      h('button', { class: 'stop', onclick: () => placeSheet(s.place, s) },
        s.optional ? h('span', { class: 'tag' }, 'Optional') : null,
        s.getting ? h('span', { class: 'leg' }, svg(legIcon(s.getting)), s.getting) : null,
        h('span', { class: 'ttl' }, s.plan.replace(/^Optional:\s*/, '')),
        h('span', { class: 'p' }, s.place),
        hoursEl(s.place, s.date || day.date, np),
        s.by ? h('span', { class: 'by' }, 'Changed by ' + s.by) : null));
  }));
}
function hotelFor(date) { return D.hotels.find(x => x.checkIn <= date && date < x.checkOut); }
function copyBtn(text) {
  return h('button', { class: 'copy num', onclick: async () => {
    try { await navigator.clipboard.writeText(text); toast('Copied'); } catch { toast(text); }
  } }, text, svg('copy'));
}
function hotelCard(ht, full) {
  const files = D.files.filter(f => f.ref === ht.name);
  const jp = place(ht.place || ht.name)?.jp;
  return h('section', { class: 'stay' + (full ? ' full' : '') },
    h('div', { class: 'st-lab' }, svg('bed'), `${ht.stop} · ${ht.nights} night${ht.nights > 1 ? 's' : ''}`),
    h('b', { class: 'st-name' }, ht.name),
    jp && jp !== ht.name ? h('div', { class: 'jp', lang: 'ja' }, jp) : null,
    h('div', { class: 'st-row' },
      h('div', {}, h('small', {}, 'Check in'), h('b', {}, fmtDate(ht.checkIn)), h('span', {}, ht.checkInWindow || '')),
      h('div', {}, h('small', {}, 'Check out'), h('b', {}, fmtDate(ht.checkOut))),
      h('div', {}, h('small', {}, 'Booking'), copyBtn(ht.booking))),
    h('dl', { class: 'kv' },
      full ? [h('dt', {}, 'Rooms'), h('dd', {}, ht.rooms), h('dt', {}, 'Address'), h('dd', {}, ht.address)] : null,
      h('dt', {}, 'Parking'), h('dd', {}, ht.parking),
      full && ht.phone ? [h('dt', {}, 'Phone'), h('dd', {}, h('a', { href: 'tel:' + ht.phone.replace(/[^+\d]/g, '') }, ht.phone))] : null),
    full && ht.notes ? h('p', { class: 'small st-note' }, ht.notes) : null,
    h('div', { class: 'acts' },
      ext(dirUrl(ht.place || ht.name), 'btn sm', svg('dir'), 'Directions'),
      h('button', { class: 'btn sm', onclick: () => showDriver(ht.place || ht.name) }, svg('van'), 'Show driver'),
      files.map(f => h('button', { class: 'btn sm', onclick: () => openFile(f) }, svg('file'), 'Confirmation'))));
}
const fact = (ic, ...kids) => h('div', { class: 'fact' }, svg(ic), h('span', {}, kids));
function dayFacts(day) {
  const wx = D.weather.filter(w => w.date === day.date);
  const dr = D.drives.filter(w => w.date === day.date);
  return [
    wx.map(w => fact('sun', `${w.place}: ${w.summary.toLowerCase()}, ${w.high} / ${w.low}.`, w.watch ? ' ' + w.watch + '.' : '')),
    dr.map(w => fact('road', `${w.drive}, about ${Math.floor(w.minutes / 60)} h ${w.minutes % 60 ? (w.minutes % 60) + ' min' : ''}. `, w.watch ? w.watch + '.' : '')),
  ];
}

const wxIcon = (t) => /snow/i.test(t) ? 'snow' : /rain|shower/i.test(t) ? 'rain' : /cloud/i.test(t) ? 'cloud' : 'sun';
const legIcon = (t) => /flight/i.test(t) ? 'plane' : /train|subway|stop from/i.test(t) ? 'train' : /drive|express|parking|taxi/i.test(t) && !/^walk/i.test(t) ? 'car' : 'walk';
const hmDur = (min) => min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ' ' + String(min % 60).padStart(2, '0') : ''}`;
function wxTile(w) {
  return h('div', { class: 'tile wx' },
    h('div', { class: 'tl' }, svg(wxIcon(w.summary)), w.place),
    h('div', { class: 'big num' }, w.high.replace('C', ''), h('small', {}, ' / ' + w.low.replace('C', ''))),
    h('div', { class: 'tx' }, w.summary),
    w.watch ? h('div', { class: 'tw' }, w.watch) : null);
}
function driveTile(d) {
  return h('div', { class: 'tile dr' },
    h('div', { class: 'tl' }, svg('car'), 'Drive'),
    h("div", { class: "big num" }, hmDur(d.minutes)),
    h('div', { class: 'tx' }, d.drive),
    d.watch ? h('div', { class: 'tw' }, d.watch) : null);
}
// Two versions of one day: a switch that changes the plan for everyone.
function planSwitch(day) {
  if (!day.versions?.length) return null;
  return h('div', { class: 'pswitch' },
    h('div', { class: 'pl' }, 'Plan for this day', day.versionBy ? h('span', {}, ` · picked by ${day.versionBy}`) : null),
    h('div', { class: 'seg', role: 'group', 'aria-label': 'Plan for this day' }, day.versions.map(v => h('button', { 'aria-pressed': String(v.id === day.version),
      onclick: () => { if (v.id === day.version) return; askWho(() => { emit('dayPlan', day.id, { v: v.id }); arrange = false; render(); toast(`Plan changed to "${v.label}" for everyone`); }); } }, v.label))));
}
function dayTiles(day) {
  const wx = D.weather.filter(w => w.date === day.date), dr = D.drives.filter(w => w.date === day.date);
  if (!wx.length && !dr.length) return null;
  // one weather card and one driving card on every day, whatever the number of places or legs
  const weather = wx.length ? h('div', { class: 'tile wx wide' }, wx.map(w => h('div', { class: 'wxrow' },
    h('div', { class: 'big num' }, w.high.replace('C', ''), h('small', {}, ' / ' + w.low.replace('C', ''))),
    h('div', {}, h('div', { class: 'tl' }, svg(wxIcon(w.summary)), w.place), h('div', { class: 'tx' }, w.summary),
      w.watch ? h('div', { class: 'tip' }, w.watch) : null)))) : null;
  const drives = dr.length ? h('div', { class: 'tile dr wide' },
    h('div', { class: 'tl' }, svg('car'), dr.length > 1 ? `Driving today, ${dr.length} legs` : 'Driving today'),
    h('div', { class: 'big num' }, hmDur(dr.reduce((a, d) => a + d.minutes, 0)), dr.length > 1 ? h('small', {}, ' in total') : null),
    h('ul', { class: 'legs' }, dr.map(d => h('li', {}, h('b', { class: 'num' }, hmDur(d.minutes)), h('span', {}, d.drive, d.watch ? h('small', {}, d.watch) : null))))) : null;
  return h('div', { class: 'tiles' }, weather, drives);
}
// The whole route as a line of stations, with where you are tonight marked.
function routeStrip(day) {
  const cur = D.hotels.indexOf(hotelFor(day.date));
  const before = day.date < D.hotels[0].checkIn;
  return h('ol', { class: 'route', 'aria-label': 'The route' }, D.hotels.map((x, i) => {
    const st = before ? '' : i < cur || (cur < 0 && day.date >= x.checkOut) ? 'past' : i === cur ? 'here' : '';
    const d = D.days.find(d => d.date === x.checkIn);
    return h('li', { class: st }, h('button', { 'aria-current': st === 'here' ? 'step' : null, onclick: () => { if (d) { dayId = d.id; go('days'); } } },
      h('i', {}), h('span', {}, x.stop.replace('Lake ', ''))));
  }));
}
function untilText(np, t) {
  if (!t || !/^\d\d:\d\d$/.test(t)) return '';
  const m = (+t.slice(0, 2)) * 60 + (+t.slice(3)) - ((+np.hm.slice(0, 2)) * 60 + (+np.hm.slice(3)));
  if (m <= 0 || m > 12 * 60) return '';
  return m < 60 ? `in ${m} min` : `in ${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}`;
}
// The day's place on the route, like the name board on a station platform.
function stationSign(day) {
  const i = D.days.indexOf(day); const short = (d) => d ? d.title.split(/ to |,| and /).pop().trim() : '';
  const prev = D.days[i - 1], next = D.days[i + 1];
  if (!prev && !next) return null;
  const to = (d) => () => { dayId = d.id; go('days'); };
  return h('div', { class: 'sign', 'aria-label': 'Before and after this day' },
    prev ? h('button', { onclick: to(prev) }, h('small', {}, 'Before'), short(prev)) : h('span', {}),
    h('i', {}),
    next ? h('button', { onclick: to(next) }, h('small', {}, 'Next'), short(next)) : h('span', {}));
}

// ---------- Today ----------
function renderToday() {
  const np = nowParts(); const day = todayDay();
  if (!day) {
    const before = np.date < D.days[0].date;
    return [h('header', { class: 'head' }, h('div', { class: 'date' }, D.meta.range), h('h1', {}, D.meta.title),
      h('div', { class: 'sub' }, before ? 'The trip has not started yet.' : 'Welcome home. The whole trip is under Days.')),
    h('div', { class: 'wrap' }, h('div', { class: 'acts' }, h('button', { class: 'btn ind', onclick: () => go('days') }, 'See all days')))];
  }
  const idx = D.days.indexOf(day);
  let next = day.stops.find(s => s.t && (s.nextDay || s.t > np.hm));
  const cur = [...day.stops].reverse().find(s => s.t && !s.nextDay && s.t <= np.hm);
  const tomorrow = D.days[idx + 1];
  const wx = D.weather.find(w => w.date === day.date);
  const ht = hotelFor(day.date);
  const hero = next || cur;
  return [
    h('header', { class: 'head' },
      h('div', { class: 'date' }, `${fmtDate(day.date)} · ${day.label}`),
      day.date.endsWith('-01-01') ? h('div', { class: 'greet' }, h('span', { lang: 'ja' }, '明けましておめでとう'), 'Happy New Year') : null,
      h('h1', {}, day.title),
      planSwitch(day),
      routeStrip(day)),
    h('div', { class: 'wrap cols' }, h('div', { class: 'main' },
      cur && next ? h('button', { class: 'nowbar', onclick: () => placeSheet(cur.place, cur) },
        h('span', { class: 'lab' }, 'Now'), h('span', { class: 'what' }, cur.plan.replace(/^Optional:\s*/, ''), (() => { const l = hoursLine(cur.place, day.date, np); return l?.warn ? h('span', { class: 'hrs' }, h('b', { class: l.cls }, l.warn)) : null; })())) : null,
      hero ? h('section', { class: 'ticket' },
        h('div', { class: 'tk-top' },
          h('div', { class: 'tk-lab' }, h('span', {}, next ? 'Up next' : 'Now'), next && !hero.nextDay && untilText(np, hero.t) ? h('b', {}, untilText(np, hero.t)) : null),
          (() => { const m = /^(\D+?)\s*(\d{1,2}:\d\d)$/.exec(hero.time || ''); return h('div', { class: 'time num' + (!m && /[a-z]{3}/i.test(hero.time || '') ? ' words' : '') }, m ? [h('small', {}, m[1]), m[2]] : hero.time); })(),
          h('h2', {}, hero.plan.replace(/^Optional:\s*/, '')),
          h('div', { class: 'where' }, svg('pin'), h('span', {}, hero.place, place(hero.place)?.jp && place(hero.place).jp !== hero.place ? h('span', { class: 'jp', lang: 'ja' }, place(hero.place).jp) : null)),
          hero.getting ? h('div', { class: 'where' }, svg(legIcon(hero.getting)), h('span', {}, hero.getting)) : null,
          hoursEl(hero.place, day.date, np) ? h('div', { class: 'where' }, svg('clock'), hoursEl(hero.place, day.date, np)) : null,
          hero.note ? h('p', { class: 'note' }, hero.note) : null),
        h('div', { class: 'tk-cut', 'aria-hidden': 'true' }),
        h('div', { class: 'acts' },
          ext(dirUrl(hero.place), 'btn pri', svg('dir'), 'Directions'),
          ext(mapUrl(hero.place), 'btn', svg('pin'), 'Map'),
          h('button', { class: 'btn', onclick: () => showDriver(hero.place) }, svg('van'), 'Show driver'))) : null,
      dayTiles(day),
      h('div', { class: 'sec' }, "Today's plan", h('small', {}, 'Times are a guide')),
      timeline(day, np)),
     h('aside', { class: 'side' },
      hasTasks(day) ? dayTasks(day) : null,
      ht ? [h('div', { class: 'sec' }, 'Tonight'), hotelCard(ht, false)] : null,
      hasTasks(day) ? null : dayTasks(day),
      tomorrow ? [h('div', { class: 'sec' }, 'Tomorrow'),
        h('button', { class: 'card', style: 'display:block;width:100%;text-align:left', onclick: () => { dayId = tomorrow.id; go('days'); } },
          h('div', { class: 'small muted' }, `${fmtDate(tomorrow.date)} · ${tomorrow.label}`),
          h('b', { style: 'font:700 19px/1.3 var(--display)' }, tomorrow.title),
          h('div', { class: 'small muted', style: 'margin-top:2px' }, `First: ${tomorrow.stops[0].time} ${tomorrow.stops[0].plan}`))] : null)),
  ];
}

// ---------- Days ----------
function renderDays() {
  const np = nowParts(); const tday = todayDay();
  dayId ??= (tday || D.days[1] || D.days[0]).id;
  const day = D.days.find(d => d.id === dayId) || D.days[0];
  const strip = h('div', { class: 'days', role: 'tablist', 'aria-label': 'Days' }, D.days.map(d => {
    const dt = new Date(d.date + 'T00:00:00Z');
    return h('button', { role: 'tab', 'aria-current': d.id === day.id ? 'true' : null, class: tday?.id === d.id ? 'today' : (d.date < np.date ? 'done' : null),
      onclick: () => { dayId = d.id; render(); scrollTo(0, 0); } },
      h('span', {}, dt.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' })),
      h('b', { class: 'num' }, dt.getUTCDate()),
      h('span', {}, d.label.replace('Night before', 'Eve').replace('Day ', 'D')),
      h('em', {}, d.title));
  }));
  queueMicrotask(() => strip.querySelector('[aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' }));
  const ht = hotelFor(day.date);
  const backs = D.backups.filter(b => b.stops.some(s => s.date === day.date));
  return [strip, h('div', { class: 'wrap' },
    h('div', { class: 'dayhead' }, h('div', { class: 'date' }, `${fmtDate(day.date)} · ${day.label}`), h('h1', {}, day.title), planSwitch(day),
      routeStrip(day), dayTiles(day)),
   h('div', { class: 'cols' }, h('div', { class: 'main' },
    h('div', { class: 'sec' }, 'The plan', h('button', { class: 'btn sm ' + (arrange ? 'ind' : 'ghost'), 'aria-pressed': String(arrange), onclick: () => { arrange = !arrange; render(); } }, svg(arrange ? 'x' : 'swap'), arrange ? 'Done' : 'Rearrange')),
    arrange ? h('p', { class: 'note-local', style: 'margin:0 0 10px' }, 'Use the arrows to change the order. A time that no longer fits is cleared, so set it again if you need it.') : null,
    timeline(day, np, true),
    h('div', { class: 'acts' }, h('button', { class: 'btn ghost', onclick: () => askWho(() => stopForm(day)) }, svg('plus'), 'Add a stop to this day'))),
    h('aside', { class: 'side' },
    dayBookings(day).length ? [h('div', { class: 'sec' }, 'Booked for this day'), dayBookings(day).map(b => bookingCard(b, true))] : null,
    hasTasks(day) ? dayTasks(day) : null,
    ht ? [h('div', { class: 'sec' }, 'Where you sleep'), hotelCard(ht, false)] : null,
    hasTasks(day) ? null : dayTasks(day),
    backs.length ? [h('div', { class: 'sec' }, 'If plans change'), backs.map(b => h('details', { class: 'fold' },
      h('summary', {}, b.title), h('div', { class: 'in' }, timeline({ date: '', stops: b.stops }, null))))] : null)))];
}

// ---------- Ideas ----------
let iq = '', iarea = 'All', itype = 'All';
let igroup = 'area';
function renderIdeas() {
  const ORDER = ['Kanazawa', 'Nagano and Togakushi', 'Hakuba', 'Matsumoto', 'Lake Yamanaka and Fuji', 'Hakone', 'Tokyo'];
  const areas = ['All', ...[...new Set(D.ideas.map(i => i.area).filter(Boolean))].sort((x, y) => (ORDER.indexOf(x) + 99) % 99 - (ORDER.indexOf(y) + 99) % 99)];
  const list = h('div', { class: 'groups' });
  const typeOf = (i) => { const t = (i.type || '') + ' ' + (i.type ? '' : i.name);
    return /cafe|coffee|restaurant|baker|tea|sushi|food|ramen|soba|izakaya|pizza|sweets|dessert|bar\b/i.test(t) && !/jazz/i.test(t) ? 'Food and drink'
      : /jazz|music|live/i.test(t) ? 'Jazz and music'
      : /ski|snow|gear|lift|sled/i.test(t) ? 'Snow'
      : /onsen|bath/i.test(t) ? 'Onsen'
      : /shop|thrift|store|market|mall|outlet/i.test(t) ? 'Shopping'
      : /view|landmark|district|neighbourhood|museum|shrine|temple|castle|garden|park|street|sight|walk/i.test(t) ? 'Sights and walks' : 'Other'; };
  let openArea = (todayDay() && areas.find(a => dayAreas(todayDay()).some(x => x === a || a.includes(x.split(' ')[0])))) || areas[1];
  const draw = () => {
    const q = iq.trim().toLowerCase();
    const hits = D.ideas.filter(i => (itype === 'All' || (SH.idea[i.name]?.[who()] || '') === itype) && (iarea === 'All' || i.area === iarea) &&
      (!q || [i.name, i.type, i.subArea, i.goodFor, i.note, i.day, i.area].join(' ').toLowerCase().includes(q)));
    const keys = igroup === 'type' ? [...new Set(hits.map(typeOf))].sort((x, y) => hits.filter(i => typeOf(i) === y).length - hits.filter(i => typeOf(i) === x).length) : areas.slice(1);
    const groups = keys.map(a => [a, hits.filter(i => (igroup === 'type' ? typeOf(i) : i.area) === a)]).filter(([, l]) => l.length);
    secLabel.textContent = igroup === 'type' ? 'By type' : 'By area';
    list.replaceChildren(...(groups.length ? groups.map(([a, l]) => {
      const body = h('div', { class: 'grid' }); let built = false;
      const fill = () => { if (!built) { built = true; body.append(...l.map(ideaCard)); } };
      const wants = l.filter(i => Object.values(SH.idea[i.name] || {}).includes('want')).length;
      const det = h('details', { class: 'group', open: !!q || itype !== 'All' || groups.length === 1 || (igroup === 'area' && a === openArea), ontoggle: () => { if (det.open) { fill(); if (igroup === 'area') openArea = a; } } },
        h('summary', {}, h('b', {}, a), h('span', {}, `${l.length} idea${l.length > 1 ? 's' : ''}${wants ? ` · ${wants} wanted` : ''}`), svg('chev')), body);
      if (det.open) fill();
      return det;
    }) : [h('p', { class: 'empty' }, itype !== 'All' && !q ? (who() ? 'Nothing picked here yet. Tap Want, Maybe or Skip on any idea.' : 'Tap Want, Maybe or Skip on an idea first, and say who you are.') : 'Nothing matches. Try a different word.')]));
    count.textContent = `${hits.length} of ${D.ideas.length}`;
  };
  const count = h('small', {}), secLabel = h('span', {}, 'By area');
  const chipRow = (vals, get, set) => h('div', { class: 'chips' }, vals.map(([v, label]) => h('button', { class: 'chip', 'aria-pressed': String(get() === v),
    onclick: (e) => { set(v); e.currentTarget.parentNode.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', String(c === e.currentTarget))); draw(); } }, label)));
  const wishIn = h('input', { placeholder: 'Add a wish', 'aria-label': 'Add a wish', enterkeyhint: 'done' });
  const wishList = h('div', {});
  const drawWishes = () => wishList.replaceChildren(...SH.wishes.map((w) => h('div', { class: 'check' },
    h('span', { class: 'box' }), h('div', { class: 'txt' }, h('span', {}, w.text), h('small', {}, 'From ' + w.who)),
    h('span', { class: 'rowacts' }, h('button', { class: 'x', 'aria-label': 'Change ' + w.text, onclick: () => textSheet('Change this wish', w.text, (v) => { emit('wishEdit', w.id, { text: v }); drawWishes(); }) }, svg('edit')),
      armed(h('button', { class: 'x', 'aria-label': 'Remove ' + w.text }, svg('x')), 'Sure?', () => { emit('wishDel', w.id); drawWishes(); })))));
  const addWish = () => { const v = wishIn.value.trim(); if (!v) return; askWho(() => { emit('wish', v); wishIn.value = ''; drawWishes(); }); };
  wishIn.addEventListener('keydown', e => { if (e.key === 'Enter') addWish(); });
  drawWishes();
  const out = [h('div', { class: 'ptitle' }, h('h1', {}, 'Ideas'), h('p', {}, 'Everything we have talked about, to pick from.')),
    h('div', { class: 'wrap cols' }, h('div', { class: 'main' },
      h('div', { class: 'filters' },
        h('input', { class: 'search', type: 'search', placeholder: 'Search: jazz, thrift, cafe…', 'aria-label': 'Search ideas', value: iq, oninput: (e) => { iq = e.target.value; draw(); } }),
        h('div', { class: 'frow' }, h('span', {}, 'Area'), chipRow(areas.map(a => [a, a === 'All' ? 'All areas' : a.replace(' and Togakushi', '').replace('Lake Yamanaka and Fuji', 'Fuji')]), () => iarea, v => iarea = v)),
        h('div', { class: 'frow' }, h('span', {}, 'Picks'), chipRow([['All', 'Everything'], ['want', 'Want'], ['maybe', 'Maybe'], ['skip', 'Skip']], () => itype, v => itype = v)),
        h('div', { class: 'frow' }, h('span', {}, 'Group'), chipRow([['area', 'By area'], ['type', 'By type']], () => igroup, v => igroup = v))),
      h('div', { class: 'sec' }, secLabel, count), list),
     h('aside', { class: 'side' },
      h('div', { class: 'sec' }, 'Your own wishes'),
      h('div', { class: 'card' }, wishList, h('div', { class: 'addrow' }, wishIn, h('button', { class: 'btn ind sm', onclick: addWish }, svg('plus'), 'Add')),
        h('p', { class: 'note-local' }, syncNote()))))];
  draw();
  return out;
}
// The day an idea belongs to: the one it names, else the first day in its area, else today.
function ideaDay(i) {
  return D.days.find(d => i.day && fmtDate(d.date) === i.day) || D.days.find(d => i.area && dayAreas(d).some(a => a === i.area || i.area.includes(a.split(' ')[0])))
    || D.days.find(d => i.area && d.title.includes(i.area.split(' ')[0])) || todayDay() || D.days[1];
}
function ideaCard(i) {
  const mine = () => SH.idea[i.name]?.[who()] || '';
  const others = h('div', { class: 'meta' });
  const drawOthers = () => { others.textContent = Object.entries(SH.idea[i.name] || {}).filter(([, v]) => v).map(([n, v]) => `${n}: ${v}`).join(' · '); };
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Your pick' }, [['want', 'Want'], ['maybe', 'Maybe'], ['skip', 'Skip']].map(([v, l]) =>
    h('button', { 'data-v': v, 'aria-pressed': String(mine() === v), onclick: () => askWho(() => {
      emit('idea', i.name, { status: mine() === v ? '' : v });
      seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(mine() === b.dataset.v))); drawOthers();
    }) }, l)));
  drawOthers();
  return h('article', { class: 'card idea' },
    h('h3', {}, i.name),
    h('div', { class: 'meta' }, [i.type, i.subArea || i.area, i.day].filter(Boolean).join(' · ')),
    i.goodFor ? h('p', {}, i.goodFor) : null,
    i.note ? h('p', {}, i.note) : null,
    h('div', { class: 'row' }, seg, ext(mapUrl(i.place || i.name), 'btn sm', svg('pin'), 'Map'), h('button', { class: 'btn ghost sm', onclick: () => askWho(() => stopForm(ideaDay(i), null, { plan: i.name, place: i.place || i.name })) }, svg('plus'), 'Add to a day')), others);
}

// ---------- Bookings ----------
const BTYPES = ['Restaurant', 'Activity', 'Tickets', 'Transport', 'Stay', 'Other'];
function bookingForm(b) {
  const f = { type: b?.type || 'Restaurant', title: b?.title || '', date: b?.date || '', time: b?.time || '', place: b?.place || '', ref: b?.ref || '', link: b?.link || '', note: b?.note || '' };
  const inp = (label, key, attrs) => h('label', { class: 'field' }, h('span', {}, label), h('input', { type: 'text', ...attrs, value: f[key], oninput: (e) => { f[key] = e.target.value; } }));
  const save = () => {
    if (!f.title.trim()) return toast('Give the booking a name first');
    if (f.link.trim() && !/^https:\/\//i.test(f.link.trim())) return toast('The link should start with https://');
    const data = { type: f.type, date: f.date, time: f.time, place: f.place.trim(), ref: f.ref.trim(), link: f.link.trim(), note: f.note.trim() };
    if (b) emit('bookingEdit', b.id, { title: f.title.trim(), ...data }); else emit('booking', f.title.trim(), data);
    closeLayer(); setTimeout(() => { render(); toast(b ? 'Saved' : 'Booking added'); }, 80);
  };
  const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': b ? 'Change this booking' : 'Add a booking' },
    h('div', { class: 'grab' }), h('div', { class: 'top' }, h('h2', {}, b ? 'Change this booking' : 'Add a booking'), closeBtn()),
    h('label', { class: 'field' }, h('span', {}, 'Kind'), h('select', { onchange: (e) => { f.type = e.target.value; } }, BTYPES.map(t => h('option', { value: t, selected: t === f.type }, t)))),
    inp('Name', 'title', { placeholder: 'Dinner at Marumo' }),
    h('label', { class: 'field' }, h('span', {}, 'Day'), h('select', { onchange: (e) => { f.date = e.target.value; } },
      [h('option', { value: '', selected: !f.date }, 'No day yet'), ...D.days.map(d => h('option', { value: d.date, selected: d.date === f.date }, `${fmtDate(d.date)} · ${d.title}`))])),
    inp('Time (optional)', 'time', { type: 'time' }),
    inp('Place (used for the Map button)', 'place', {}),
    inp('Booking number or name it is under', 'ref', {}),
    inp('Link to the confirmation (optional)', 'link', { type: 'url', placeholder: 'https://', inputmode: 'url' }),
    inp('Note (optional)', 'note', {}),
    h('div', { class: 'acts' }, h('button', { class: 'btn pri', onclick: save }, b ? 'Save' : 'Add booking')));
  const scrim = h('div', { class: 'scrim', onclick: (e) => { if (e.target === scrim) closeLayer(); } }, sheet); openLayer(scrim);
}
function bookingCard(b, compact) {
  return h('section', { class: 'bk' + (compact ? ' compact' : '') },
    h('div', { class: 'bk-top' }, h('span', { class: 'bk-tags' }, h('span', { class: 'bk-type' }, b.type || 'Other'), b.status ? h('span', { class: 'bk-status' }, b.status) : null), h('span', { class: 'num' }, [b.date ? fmtDate(b.date) : 'No day yet', b.time].filter(Boolean).join(' · '))),
    h('h3', {}, b.title), b.place ? h('p', { class: 'bk-p' }, b.place) : null, b.note ? (compact ? h('details', { class: 'bk-more' }, h('summary', {}, 'Details'), h('p', { class: 'bk-n' }, b.note)) : h('p', { class: 'bk-n' }, b.note)) : null,
    b.ref ? h('div', { class: 'st-row' }, h('small', {}, 'Booking'), copyBtn(b.ref)) : null,
    h('div', { class: 'acts' },
      b.place ? ext(mapUrl(b.place), 'btn sm', svg('pin'), 'Map') : null,
      b.link && /^https:\/\//i.test(b.link) ? ext(b.link, 'btn sm', svg('link'), 'Confirmation') : null,
      b.fixed ? null : h('button', { class: 'btn ghost sm', onclick: () => askWho(() => bookingForm(b)) }, svg('edit'), 'Change'),
      b.fixed ? null : armed(h('button', { class: 'btn ghost sm' }, 'Remove'), 'Tap again', () => askWho(() => { emit('bookingDel', b.id); render(); toast('Booking removed'); }))),
    D.files.filter(f => f.ref === b.title).map(fileBtn),
    b.fixed ? null : h('p', { class: 'note-local' }, 'Added by ' + b.who));
}
const dayBookings = (day) => SH.bookings.filter(b => b.date === day.date).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
function renderBookings() {
  const extra = [...SH.bookings].sort((a, b) => ((a.date || '9') + (a.time || '')).localeCompare((b.date || '9') + (b.time || '')));
  const jump = (id) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  const nav = h('nav', { class: 'jump', 'aria-label': 'Sections' }, [['bk-flights', 'plane', 'Flights'], ['bk-van', 'van', 'Van'], ['bk-hotels', 'bed', 'Hotels'], ['bk-more', 'book', extra.length ? `More (${extra.length})` : 'More'], ['bk-files', 'file', 'Files']]
    .map(([id, ic, label]) => h('button', { class: 'chip', onclick: () => jump(id) }, svg(ic), label)));
  const fl = D.flights;
  const flightFiles = D.files.filter(f => f.kind === 'flight'), vanFiles = D.files.filter(f => f.kind === 'van');
  return [h('div', { class: 'ptitle' }, h('h1', {}, 'Bookings'), h('p', {}, 'Flights, the van, hotels and every confirmation.')), nav,
    h('div', { class: 'wrap cols' }, h('div', { class: 'main' },
      h('div', { class: 'sec', id: 'bk-flights' }, 'Flights'),
      fl.legs.map(l => { const code = (t) => (t.match(/\(([A-Z]{3})\)/) || [])[1] || t.slice(0, 3).toUpperCase(), city = (t) => t.replace(/\s*\([A-Z]{3}\)/, '');
        return h('section', { class: 'pass' },
          h('div', { class: 'ps-top' }, h('span', {}, svg('plane'), `${fl.airline} ${l.flight}`), h('b', {}, l.dateLabel || fmtDate(l.date))),
          h('div', { class: 'ps-main' },
            h('div', {}, h('b', {}, code(l.from)), h('span', { class: 'num' }, l.departs), h('small', {}, city(l.from))),
            h('i', {}, svg('plane')),
            h('div', {}, h('b', {}, code(l.to)), h('span', { class: 'num' }, l.arrives), h('small', {}, city(l.to)))),
          h('div', { class: 'tk-cut', 'aria-hidden': 'true' }),
          h('div', { class: 'ps-bot' },
            h('div', {}, h('small', {}, 'Terminal'), h('b', {}, l.terminal)),
            h('div', {}, h('small', {}, 'Seats'), h('b', {}, l.seats)),
            h('div', {}, h('small', {}, 'Booking ref'), copyBtn(fl.ref)))); }),
      h('section', { class: 'card', style: 'padding:6px 14px' }, flightFiles.map(fileBtn)),
      fl.returnNight?.length ? h('details', { class: 'fold' }, h('summary', {}, 'Flight home: the evening of Sat 9 Jan'),
        h('div', { class: 'in' }, h('ol', { class: 'steps' }, fl.returnNight.map(s => h('li', {}, h('span', { class: 't num' }, s.time), h('span', {}, s.step)))),
          fl.note ? h('p', { class: 'small muted', style: 'margin-top:8px' }, fl.note) : null)) : null,
      h('div', { class: 'sec', id: 'bk-van' }, 'Van'),
      (() => { const get = (k) => D.van.items.find(i => i.k === k)?.v || ''; const lead = ['Pick up', 'Pick-up place', 'Return', 'Return place'];
        const tile = (lab, when, where) => { const [d, t] = when.split(/,\s*/); return h('div', { class: 'tile' }, h('div', { class: 'tl' }, svg('key'), lab), h('div', { class: 'big num' }, t || d), h('div', { class: 'tx' }, t ? d : ''), h('div', { class: 'tw plain' }, where)); };
        return [h('div', { class: 'tiles' }, tile('Pick up', get('Pick up'), get('Pick-up place')), tile('Return', get('Return'), get('Return place'))),
          h('details', { class: 'fold' }, h('summary', {}, 'Van details and rules'), h('div', { class: 'in' },
            h('dl', { class: 'kv', style: 'margin-top:0' }, D.van.items.filter(i => !lead.includes(i.k)).map(it => [h('dt', {}, it.k), h('dd', {}, it.v)])))),
          h('section', { class: 'card', style: 'padding:6px 14px' }, vanFiles.map(fileBtn))]; })(),
      h('div', { class: 'sec', id: 'bk-hotels' }, 'Hotels'),
      h('div', { class: 'grid' }, D.hotels.map(x => hotelCard(x, true))),
      h('div', { class: 'sec', id: 'bk-more' }, 'More bookings', h('small', {}, 'Restaurants, lessons, tickets')),
      extra.length ? h('div', { class: 'grid' }, extra.map(bookingCard)) : h('p', { class: 'muted', style: 'margin:0 2px 10px' }, 'Nothing here yet. Add a restaurant, a lesson or tickets once they are booked.'),
      h('div', { class: 'acts' }, h('button', { class: 'btn ghost', onclick: () => askWho(() => bookingForm()) }, svg('plus'), 'Add a booking'))),
     h('aside', { class: 'side' },
      h('div', { class: 'sec', id: 'bk-files' }, 'All files'),
      h('section', { class: 'card' }, D.files.length ? D.files.map(fileBtn) : h('p', { class: 'muted' }, 'No files yet.'))))];
}

// ---------- More ----------
function checkRow({ text, note, tel, lines, links, tels, done, onToggle, onRemove, onEdit }) {
  const row = h('div', { class: 'check' + (done ? ' done' : '') });
  const box = h('button', { class: 'box', role: 'checkbox', 'aria-checked': String(!!done), 'aria-label': text,
    onclick: () => { const v = onToggle(); row.classList.toggle('done', v); box.setAttribute('aria-checked', String(v)); } }, h('i', {}));
  row.append(box, h('div', { class: 'txt' }, h('span', {}, text), note ? h('small', {}, note) : null,
    tel ? h('small', {}, h('a', { href: 'tel:' + tel.replace(/[^+\d]/g, '') }, 'Call ' + tel)) : null),
    h('span', { class: 'rowacts' }, onEdit ? h('button', { class: 'x', 'aria-label': 'Change ' + text, onclick: onEdit }, svg('edit')) : null,
      onRemove ? armed(h('button', { class: 'x', 'aria-label': 'Remove ' + text }, svg('x')), 'Sure?', onRemove) : null));
  row.append(...[
    lines?.length ? h('details', { class: 'more-info' }, h('summary', {}, 'Branches and how to book'), h('ul', {}, lines.map(l => h('li', {}, l)))) : null,
    (links?.length || tels?.length) ? h('div', { class: 'row-links' },
      (links || []).filter(l => /^https:\/\//.test(l.url)).map(l => ext(l.url, 'btn sm', svg('link'), l.label)),
      (tels || []).map(t => h('a', { class: 'btn ghost sm', href: 'tel:' + t.tel.replace(/[^+\d]/g, '') }, svg('phone'), t.label))) : null].flat().filter(Boolean));
  return row;
}
function textSheet(title, value, onSave) {
  let v = value;
  const save = () => { if (!v.trim()) return toast('It cannot be empty'); closeLayer(); setTimeout(() => onSave(v.trim()), 80); };
  const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('div', { class: 'grab' }), h('div', { class: 'top' }, h('h2', {}, title), closeBtn()),
    h('label', { class: 'field' }, h('span', {}, 'Text'), h('input', { type: 'text', value, enterkeyhint: 'done', oninput: (e) => { v = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter') save(); } })),
    h('div', { class: 'acts' }, h('button', { class: 'btn pri', onclick: save }, 'Save')));
  const scrim = h('div', { class: 'scrim', onclick: (e) => { if (e.target === scrim) closeLayer(); } }, sheet); openLayer(scrim);
}
function myList(key, title, placeholder) {
  const box = h('div', {});
  const draw = () => {
    const seeds = (D.mylist?.[key] || []).filter(s => !S.myDone['hide:' + s.id]);
    box.replaceChildren(
      ...seeds.map(s => checkRow({ ...s, text: S.myDone['text:' + s.id] || s.text, done: S.myDone[s.id],
        onEdit: () => textSheet('Change this item', S.myDone['text:' + s.id] || s.text, (v) => { S.myDone['text:' + s.id] = v; save(); draw(); }), onToggle: () => { S.myDone[s.id] = !S.myDone[s.id]; save(); return S.myDone[s.id]; },
        onRemove: () => { S.myDone['hide:' + s.id] = true; save(); draw(); } })),
      ...S.my[key].map((it, n) => checkRow({ text: it.text, done: it.done, onToggle: () => { it.done = !it.done; save(); return it.done; },
        onEdit: () => textSheet('Change this item', it.text, (v) => { it.text = v; save(); draw(); }),
        onRemove: () => { S.my[key].splice(n, 1); save(); draw(); } })));
  };
  const input = h('input', { placeholder, 'aria-label': 'Add to ' + title, enterkeyhint: 'done' });
  const add = () => { const v = input.value.trim(); if (!v) return; S.my[key].push({ text: v, done: false }); save(); input.value = ''; draw(); };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
  draw();
  return h('details', { class: 'fold', open: key === 'book' }, h('summary', {}, title),
    h('div', { class: 'in' }, box, h('div', { class: 'addrow' }, input, h('button', { class: 'btn ind sm', onclick: add }, svg('plus'), 'Add'))));
}
function renderMore() {
  const open = D.todos.filter(t => !/done|not needed/i.test(t.status));
  const whoRow = h('div', { class: 'chips', style: 'margin:0;padding:0;flex-wrap:wrap' }, people().map(n => h('button', { class: 'chip', 'aria-pressed': String(who() === n),
    onclick: (e) => { store.set('tabi:who', n); e.currentTarget.parentNode.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', String(c === e.currentTarget))); } }, n)));
  const todoRow = (t) => checkRow({ text: t.task, note: `${t.dueLabel || ''}${t.why ? ' · ' + t.why : ''}`,
    done: SH.todo[t.task] ?? /done/i.test(t.status), onToggle: () => { const v = !(SH.todo[t.task] ?? /done/i.test(t.status)); emit('todo', t.task, { done: v }); return v; } });
  return [h('div', { class: 'ptitle' }, h('h1', {}, 'More'), h('p', {}, 'Lists, documents and things to know.')),
    h('div', { class: 'wrap masonry' },
      h('section', { class: 'grp' },
      h('div', { class: 'sec' }, 'Emergency numbers in Japan'),
      h('div', { class: 'tiles sos' }, D.emergency.map(e => h('a', { class: 'tile', href: 'tel:' + e.v.replace(/[^#+\d]/g, '') }, h('div', { class: 'tl' }, svg('phone'), 'Tap to call'), h('div', { class: 'big num' }, e.v), h('div', { class: 'tx' }, e.k))))),
      installCard() ? h('section', { class: 'grp' }, h('div', { class: 'sec' }, 'App'), installCard()) : null,
      isMe() ? h('section', { class: 'grp' }, [h('div', { class: 'sec' }, 'My list', h('small', {}, 'Only on this device')),
        myList('book', 'Bookings to make', 'A booking to make'), myList('do', 'Want to do', 'Something to do'), myList('buy', 'Want to buy', 'Something to buy')]) : null,
      h('section', { class: 'grp' },
      h('div', { class: 'sec' }, "Everyone's lists", h('small', {}, 'Things to do, see, eat or buy')),
      people().map(n => { const mine = SH.tasks.filter(t => t.who === n); const left = mine.filter(t => !t.done).length;
        return h('details', { class: 'fold', open: n === who() }, h('summary', {}, h('span', {}, n, h('span', { class: 'muted', style: 'font-weight:400' }, mine.length ? `  ${left} to go` : '  nothing yet'))),
          h('div', { class: 'in' }, mine.map(t => taskRow(t, false)),
            n === who() ? h('div', { class: 'acts' }, h('button', { class: 'btn ind', onclick: () => taskForm('') }, svg('plus'), 'Add to my list')) : null)); }),
      who() ? null : h('div', { class: 'acts' }, h('button', { class: 'btn ind', onclick: () => askWho(() => { render(); taskForm(''); }) }, svg('plus'), 'Add to my list'))),
      h('section', { class: 'grp' },
      h('div', { class: 'sec' }, 'Trip prep', h('small', {}, `${open.length} open`)),
      h('section', { class: 'card', style: 'padding:6px 10px' }, open.map(todoRow)),
      h('details', { class: 'fold' }, h('summary', {}, 'Finished tasks'), h('div', { class: 'in' }, D.todos.filter(t => !open.includes(t)).map(todoRow)))),
      h('section', { class: 'grp' },
      h('div', { class: 'sec' }, 'Documents'),
      D.documents.travellers.map(tr => h('details', { class: 'fold' }, h('summary', {}, tr.name),
        h('div', { class: 'in' }, h('dl', { class: 'kv' }, tr.items.map(it => [h('dt', {}, it.k), h('dd', {}, it.v)])))))),
      h('section', { class: 'grp' },
      h('div', { class: 'sec' }, 'Know before you go'),
      h('details', { class: 'fold' }, h('summary', {}, 'Tax refund, step by step'), h('div', { class: 'in' },
        D.taxRefund.map(s => h('div', { style: 'padding:8px 0' }, h('div', { class: 'small muted' }, s.when || ''), h('b', {}, s.what || ''), h('p', { class: 'small muted' }, s.details || ''))))),
      h('details', { class: 'fold' }, h('summary', {}, 'Drives'), h('div', { class: 'in' },
        D.drives.map(d => h('div', { style: 'padding:8px 0' }, h('div', { class: 'small muted' }, `${d.dateLabel || fmtDate(d.date)} · about ${Math.floor(d.minutes / 60)} h ${d.minutes % 60} min`), h('b', {}, d.drive), h('p', { class: 'small muted' }, d.watch || ''))),
        D.drivesNote ? h('p', { class: 'small muted' }, D.drivesNote) : null)),
      h('details', { class: 'fold' }, h('summary', {}, 'Weather forecast'), h('div', { class: 'in' },
        D.weatherNote ? h('p', { class: 'small muted' }, D.weatherNote) : null,
        D.weather.map(w => h('div', { style: 'padding:8px 0' }, h('div', { class: 'small muted' }, w.dateLabel || fmtDate(w.date)), h('b', {}, `${w.place}: ${w.summary}, ${w.high} / ${w.low}`), w.watch ? h('p', { class: 'small muted' }, w.watch) : null))))),
      h('section', { class: 'grp' },
      h('div', { class: 'sec' }, 'This device belongs to'), whoRow,
      h('p', { class: 'note-local' }, syncNote()),
      h('p', { class: 'note-local' }, `Trip details last refreshed ${new Date(D.built).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}. App version ${VERSION}${store.get('tabi:ver', null)?.t ? ', published ' + new Date(store.get('tabi:ver', null).t).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : ''}. `)))];
}

function taskForm(preset, task) {
  let text = task?.text || '', where = task ? (task.day ? 'd:' + task.day : task.area ? 'a:' + task.area : '') : (preset || '');
  const opts = [['', 'General, no place or day'], ...AREAS.map(a => ['a:' + a, 'Area: ' + a]), ...D.days.map(d => ['d:' + d.id, `${fmtDate(d.date)} · ${d.title}`])];
  const save = () => {
    if (!text.trim()) return toast('Type what it is first');
    const w = where.startsWith('d:') ? { day: where.slice(2) } : where.startsWith('a:') ? { area: where.slice(2) } : {};
    if (task) emit('taskEdit', task.id, { text: text.trim(), ...w }); else emit('task', text.trim(), w);
    closeLayer(); setTimeout(() => { render(); toast(task ? 'Saved' : 'Added to your list'); }, 80);
  };
  const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Add to my list' },
    h('div', { class: 'grab' }), h('div', { class: 'top' }, h('h2', {}, task ? `Change ${task.who}'s item` : `Add to ${who()}'s list`), closeBtn()),
    h('label', { class: 'field' }, h('span', {}, 'What do you want to do, see, eat or buy?'), h('input', { type: 'text', value: text, placeholder: 'Try the gold leaf ice cream', enterkeyhint: 'done',
      oninput: (e) => { text = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter') save(); } })),
    h('label', { class: 'field' }, h('span', {}, 'Where or when'), h('select', { onchange: (e) => { where = e.target.value; } }, opts.map(([v, l]) => h('option', { value: v, selected: v === where }, l)))),
    h('div', { class: 'acts' }, h('button', { class: 'btn pri', onclick: save }, task ? 'Save' : 'Add')));
  const scrim = h('div', { class: 'scrim', onclick: (e) => { if (e.target === scrim) closeLayer(); } }, sheet); openLayer(scrim);
}
function taskRow(t, showWho) {
  return checkRow({ text: t.text, note: [showWho ? t.who : '', whereLabel(t)].filter(Boolean).join(' · '), done: t.done,
    onToggle: () => { const v = !t.done; emit('taskDone', t.id, { done: v }); t.done = v; return v; },
    onEdit: () => taskForm('', t),
    onRemove: () => { emit('taskDel', t.id); render(); } });
}
// Shown inside a day: everyone's items for that day or its area.
const hasTasks = (day) => { const a = dayAreas(day); return SH.tasks.some(t => t.day === day.id || (t.area && a.includes(t.area))); };
function dayTasks(day) {
  const areas = dayAreas(day);
  const list = SH.tasks.filter(t => t.day === day.id || (t.area && areas.includes(t.area)));
  return [h('div', { class: 'sec' }, 'To do here', h('small', {}, areas.join(', '))),
    list.length ? h('section', { class: 'card', style: 'padding:6px 10px' }, list.map(t => taskRow(t, true))) : null,
    h('div', { class: 'acts' }, h('button', { class: 'btn ghost', onclick: () => askWho(() => taskForm('d:' + day.id)) }, svg('plus'), 'Add something for this day'))];
}
function syncNote() {
  if (!bridge()) return outbox.length ? `Your ${outbox.length} change${outbox.length > 1 ? 's are' : ' is'} saved on this phone. They reach the family and the sheet once sharing is switched on.` : 'Changes are saved on this phone until sharing is switched on.';
  return outbox.length ? `${outbox.length} change${outbox.length > 1 ? 's' : ''} waiting for a connection.` : 'Changes are shared with the family and saved to the trip sheet.';
}

// ---------- install ----------
let installEvt = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; if (view === 'more' || view === 'today') render(); });
addEventListener('appinstalled', () => { installEvt = null; toast('Tabi is on your home screen'); render(); });
const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function installCard() {
  if (isInstalled()) return null;
  const android = /Android/i.test(navigator.userAgent), ios = /iPhone|iPad/i.test(navigator.userAgent);
  if (!installEvt && !android && !ios) return null;
  return h('section', { class: 'card install' },
    h('b', {}, 'Put Tabi on your home screen'),
    h('p', { class: 'small muted' }, installEvt ? 'It opens like an app, full screen, and keeps working without signal.'
      : ios ? 'In Safari, tap the Share button, then "Add to Home Screen".'
      : 'Open this page in Chrome, tap the three dots at the top right, then "Add to Home screen" and "Install".'),
    installEvt ? h('div', { class: 'acts' }, h('button', { class: 'btn ind', onclick: async () => { const e = installEvt; installEvt = null; e.prompt(); await e.userChoice; render(); } }, svg('plus'), 'Install app')) : null);
}

// ---------- shell ----------
const TABS = [['today', 'Today', 'today'], ['days', 'Days', 'days'], ['ideas', 'Ideas', 'ideas'], ['bookings', 'Bookings', 'book'], ['more', 'More', 'more']];
const VIEWS = { today: renderToday, days: renderDays, ideas: renderIdeas, bookings: renderBookings, more: renderMore };
function go(v) { view = v; store.set('tabi:view', v); render(); scrollTo(0, 0); }
// Days page: swipe sideways to change the day, like flicking through photos.
{
  let sx = 0, sy = 0, st = 0, ok = false;
  app.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    ok = (view === 'days' || view === 'today') && e.touches.length === 1 && !sheetRoot.children.length && !arrange &&
      t.clientX > 28 && t.clientX < innerWidth - 28 && // leave the screen edges to the phone's own back gesture
      !e.target.closest('.days, .chips, .jump, input, textarea, select');
    sx = t.clientX; sy = t.clientY; st = Date.now();
  }, { passive: true });
  app.addEventListener('touchend', (e) => {
    if (!ok) return; ok = false;
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) < 64 || Math.abs(dx) < 2.2 * Math.abs(dy) || Date.now() - st > 700) return;
    // From Today the swipe counts from the day Today shows and opens that neighbour in Days.
    const td = view === 'today' ? todayDay() : null;
    if (view === 'today' && !td && dx > 0) return;
    const i = view === 'today' ? (td ? D.days.indexOf(td) : -1) : D.days.findIndex(d => d.id === dayId), j = i + (dx < 0 ? 1 : -1);
    if ((view === 'days' && i < 0) || j < 0 || j >= D.days.length) { toast(dx < 0 ? 'This is the last day' : 'This is the first day'); return; }
    dayId = D.days[j].id; if (view === 'today') { view = 'days'; store.set('tabi:view', 'days'); }
    render(); scrollTo(0, 0);
    const w = app.querySelector('.wrap'); if (w) { w.classList.add(dx < 0 ? 'in-right' : 'in-left'); }
  }, { passive: true });
  app.addEventListener('touchcancel', () => { ok = false; }, { passive: true });
}
function render() {
  app.className = 'v-' + (VIEWS[view] ? view : 'today');
  app.replaceChildren(...[VIEWS[view] ? VIEWS[view]() : renderToday()].flat(9).filter(Boolean));
  tabsEl.hidden = false;
  tabsEl.replaceChildren(h('div', { class: 'brand' }, h('b', {}, 'Tabi'), h('span', {}, D.meta.title), h('span', {}, D.meta.range)), ...TABS.map(([id, label, ic]) => h('button', { 'aria-current': view === id ? 'page' : null, onclick: () => go(id) }, svg(ic), label)),
    h('div', { class: 'foot' }, who() ? 'Signed in as ' + who() : '', h('span', {}, syncNote())));
}
function lockScreen(msg) {
  app.className = 'boot';
  app.replaceChildren(h('div', { class: 'lock' }, h('h1', {}, 'Tabi'), h('p', {}, msg)));
}
async function boot() {
  if (!keyStr) return lockScreen('This page opens from the family link. Ask for the link and tap it once on this phone.');
  try {
    cryptoKey = await crypto.subtle.importKey('raw', b64u(keyStr), 'AES-GCM', false, ['decrypt']);
    let buf;
    try { buf = await fetchPlain('d/data.bin'); }
    catch (e) { if (String(e).includes('fetch')) throw e; return lockScreen('This link is not the right one. Ask for the family link again.'); }
    BASE = new TextDecoder().decode(buf);
    rebuild();
    render();
    flush().then(pull);
    // Quietly keep every booking page on this device, so they open with no signal.
    setTimeout(async () => {
      if (!navigator.serviceWorker?.controller || store.get('tabi:saved', '') === D.built) return;
      try { for (const f of D.files) for (let n = 1; n <= (f.pages || 0); n++) await fetch(`f/${f.id}-${n}.bin`); store.set('tabi:saved', D.built); } catch { /* next time */ }
    }, 6000);
    // Pick up a newer version by itself: checked on opening, on coming back to the app, and every few minutes.
    let seen = null;
    const checkVersion = async () => {
      try {
        const r = await fetch('version.json?' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
        const txt = (await r.text()).trim(), j = JSON.parse(txt);
        store.set('tabi:ver', j);
        const stale = j.v !== VERSION || (seen !== null && txt !== seen);
        seen ??= txt;
        if (!stale) return;
        if (sessionStorage.getItem('tabi:reloaded') === txt) return; // tried already, do not loop
        if (layers.length || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return; // not while typing
        sessionStorage.setItem('tabi:reloaded', txt);
        try { const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update(); } catch { /* fine */ }
        location.reload();
      } catch { /* offline */ }
    };
    checkVersion();
    setInterval(() => { if (!document.hidden) checkVersion(); }, 5 * 60e3);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkVersion(); });
    window.addEventListener('pageshow', (e) => { if (e.persisted) checkVersion(); });
    setInterval(() => { if (!document.hidden) pull(); }, 2 * 60e3);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { flush(); pull(); } });
    setInterval(() => { if (view === 'today' && !layers.length && !document.hidden) render(); }, 5 * 60e3);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && view === 'today' && !layers.length) render(); });
  } catch (e) {
    lockScreen('Could not load the trip. Check your connection and open the link again.');
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();
