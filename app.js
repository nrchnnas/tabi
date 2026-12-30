// Tabi: family trip companion. All trip content arrives encrypted and is unlocked by the key in the link.
const $ = (s, r = document) => r.querySelector(s);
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
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
  road: '<path d="M8 3L5 21M16 3l3 18M12 4v3M12 11v3M12 18v3"/>',
  warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',
  file: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/>',
  phone: '<path d="M6 3h4l1.5 5-2.5 1.5a12 12 0 005.5 5.5L16 12.5l5 1.5v4a2 2 0 01-2 2A16 16 0 014 5a2 2 0 012-2z"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h9"/>',
  dl: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  bed: '<path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 00-3-3h-7v5"/><circle cx="7" cy="11" r="1.6"/>',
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
S.done ??= {}; S.todo ??= {}; S.idea ??= {}; S.my ??= { book: [], buy: [], do: [] }; S.myDone ??= {}; S.wishes ??= [];
const save = () => store.set('tabi:state', S);

let D; // trip data
let view = store.get('tabi:view', 'today');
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
  sheetRoot.append(el); layers.push(el); history.pushState({ layer: layers.length }, '');
  document.body.style.overflow = 'hidden';
  el.querySelector('button, a')?.focus({ preventScroll: true });
}
function closeLayer(fromPop) {
  const el = layers.pop(); if (!el) return;
  el.remove(); el.dispatchEvent(new Event('closed'));
  if (!layers.length) document.body.style.overflow = '';
  if (!fromPop) history.back();
}
addEventListener('popstate', () => { if (layers.length) closeLayer(true); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && layers.length) closeLayer(); });
const closeBtn = () => h('button', { class: 'close', 'aria-label': 'Close', onclick: () => closeLayer() }, svg('x'));

function showDriver(name) {
  const p = place(name);
  openLayer(h('div', { class: 'driver', role: 'dialog', 'aria-label': 'Name to show the driver' },
    closeBtn(),
    h('div', { class: 'big', lang: 'ja' }, p?.jp || name),
    h('div', { class: 'en' }, name)));
}

function placeSheet(name, stop) {
  const p = place(name) || {};
  const info = D.placeinfo?.[name];
  const related = D.ideas.filter(i => p.area && (i.area === p.area || i.subArea === p.area || (i.area || '').includes(p.area))).slice(0, 6);
  const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': name },
    h('div', { class: 'grab' }),
    h('div', { class: 'top' },
      h('div', {}, h('h2', {}, name), p.jp && p.jp !== name ? h('div', { class: 'jp', lang: 'ja' }, p.jp) : null,
        h('div', { class: 'small muted' }, [p.type, p.area].filter(Boolean).join(' · '))),
      closeBtn()),
    /^https:\/\//.test(info?.photo || '') ? h('figure', { style: 'margin:0' },
      h('img', { class: 'photo', src: info.photo, alt: info.photoAlt || name, loading: 'lazy', referrerpolicy: 'no-referrer',
        onerror: (e) => e.currentTarget.parentNode.remove() }),
      info.photoCredit ? h('figcaption', { class: 'small muted', style: 'margin-top:4px;font-size:13px' }, info.photoCredit) : null) : null,
    info?.about ? h('div', { class: 'blk' }, h('p', {}, info.about)) : null,
    stop ? h('div', { class: 'blk' }, h('h3', {}, stop.time ? `${stop.time} · the plan` : 'The plan'), h('p', {}, stop.plan),
      stop.getting ? h('p', { class: 'muted small', style: 'margin-top:4px' }, 'Getting there: ' + stop.getting) : null) : null,
    (stop?.note || p.note) ? h('div', { class: 'blk' }, h('h3', {}, 'Know before you go'), h('p', {}, stop?.note || p.note),
    ) : null,
    h('div', { class: 'acts' },
      ext(mapUrl(name), 'btn pri', svg('pin'), 'Map'),
      ext(dirUrl(name), 'btn', svg('dir'), 'Directions'),
      h('button', { class: 'btn', onclick: () => showDriver(name) }, svg('van'), 'Show driver')),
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
function timeline(day, np) {
  return h('ol', { class: 'line' }, day.stops.map((s, i) => {
    const st = stopState(day, i, np);
    return h('li', { class: [st, s.optional ? 'opt' : ''].join(' ').trim() },
      h('span', { class: 't num' }, s.time || ''), h('span', { class: 'dot' }),
      h('button', { class: 'stop', onclick: () => placeSheet(s.place, s) },
        s.optional ? h('span', { class: 'tag' }, 'Optional') : null,
        s.plan.replace(/^Optional:\s*/, ''),
        h('span', { class: 'p' }, s.place + (s.getting ? ' · ' + s.getting : ''))));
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
  return h('section', { class: full ? 'card' : 'hotel' },
    h('b', { style: full ? 'font:700 21px/1.25 var(--display);display:block' : null }, ht.name),
    h('dl', { class: 'kv' },
      h('dt', {}, 'Dates'), h('dd', {}, `${fmtDate(ht.checkIn)} to ${fmtDate(ht.checkOut)} · ${ht.nights} night${ht.nights > 1 ? 's' : ''}`),
      h('dt', {}, 'Check-in'), h('dd', {}, ht.checkInWindow || ''),
      h('dt', {}, 'Booking'), h('dd', {}, copyBtn(ht.booking)),
      full ? [h('dt', {}, 'Rooms'), h('dd', {}, ht.rooms), h('dt', {}, 'Address'), h('dd', {}, ht.address)] : null,
      h('dt', {}, 'Parking'), h('dd', {}, ht.parking),
      full && ht.phone ? [h('dt', {}, 'Phone'), h('dd', {}, h('a', { href: 'tel:' + ht.phone.replace(/[^+\d]/g, '') }, ht.phone))] : null),
    full && ht.notes ? h('p', { class: 'small muted', style: 'margin-top:8px' }, ht.notes) : null,
    h('div', { class: 'acts' },
      ext(mapUrl(ht.place || ht.name), 'btn sm', svg('pin'), 'Map'),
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
      h('h1', {}, day.title),
      wx ? h('div', { class: 'sub' }, svg('sun'), `${wx.place} ${wx.high} / ${wx.low} · ${wx.summary.toLowerCase()}`) : null),
    h('div', { class: 'wrap' },
      hero ? h('section', { class: 'next' },
        h('div', { class: 'lab' }, next ? 'Up next' : 'Now'),
        h('div', { class: 'time num' }, hero.time),
        h('h2', {}, hero.plan.replace(/^Optional:\s*/, '')),
        h('div', { class: 'where' }, hero.place + (hero.getting ? ' · ' + hero.getting : '')),
        hero.note ? h('p', { class: 'note' }, hero.note) : null,
        h('div', { class: 'acts' },
          ext(mapUrl(hero.place), 'btn pri', svg('pin'), 'Map'),
          ext(dirUrl(hero.place), 'btn', svg('dir'), 'Directions'),
          h('button', { class: 'btn', onclick: () => showDriver(hero.place) }, svg('van'), 'Show driver'))) : null,
      h('div', { class: 'sec' }, "Today's plan", h('small', {}, 'Tap a stop for details')),
      timeline(day, np),
      dayFacts(day).flat().length ? [h('div', { class: 'sec' }, 'Good to know'), h('div', { class: 'facts' }, dayFacts(day))] : null,
      ht ? [h('div', { class: 'sec' }, 'Tonight'), hotelCard(ht, false)] : null,
      tomorrow ? [h('div', { class: 'sec' }, 'Tomorrow'),
        h('button', { class: 'card', style: 'display:block;width:100%;text-align:left', onclick: () => { dayId = tomorrow.id; go('days'); } },
          h('div', { class: 'small muted' }, `${fmtDate(tomorrow.date)} · ${tomorrow.label}`),
          h('b', { style: 'font:700 19px/1.3 var(--display)' }, tomorrow.title),
          h('div', { class: 'small muted', style: 'margin-top:2px' }, `First: ${tomorrow.stops[0].time} ${tomorrow.stops[0].plan}`))] : null),
  ];
}

// ---------- Days ----------
function renderDays() {
  const np = nowParts(); const tday = todayDay();
  dayId ??= (tday || D.days[1] || D.days[0]).id;
  const day = D.days.find(d => d.id === dayId) || D.days[0];
  const strip = h('div', { class: 'days', role: 'tablist', 'aria-label': 'Days' }, D.days.map(d => {
    const dt = new Date(d.date + 'T00:00:00Z');
    return h('button', { role: 'tab', 'aria-current': d.id === day.id ? 'true' : null, class: tday?.id === d.id ? 'today' : null,
      onclick: () => { dayId = d.id; render(); scrollTo(0, 0); } },
      h('span', {}, dt.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' })),
      h('b', { class: 'num' }, dt.getUTCDate()),
      h('span', {}, d.label.replace('Night before', 'Eve').replace('Day ', 'D')));
  }));
  queueMicrotask(() => strip.querySelector('[aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' }));
  const ht = hotelFor(day.date);
  const backs = D.backups.filter(b => b.stops.some(s => s.date === day.date));
  return [strip, h('div', { class: 'wrap' },
    h('div', { class: 'dayhead' }, h('div', { class: 'date' }, `${fmtDate(day.date)} · ${day.label}`), h('h1', {}, day.title),
      h('div', { class: 'facts' }, dayFacts(day))),
    h('div', { class: 'sec' }, 'The plan', h('small', {}, 'Tap a stop for details')),
    timeline(day, np),
    ht ? [h('div', { class: 'sec' }, 'Where you sleep'), hotelCard(ht, false)] : null,
    backs.length ? [h('div', { class: 'sec' }, 'If plans change'), backs.map(b => h('details', { class: 'fold' },
      h('summary', {}, b.title), h('div', { class: 'in' }, timeline({ date: '', stops: b.stops }, null))))] : null)];
}

// ---------- Ideas ----------
let iq = '', iarea = 'All', itype = 'All';
function renderIdeas() {
  const areas = ['All', ...new Set(D.ideas.map(i => i.area).filter(Boolean))];
  const list = h('div', {});
  const draw = () => {
    const q = iq.trim().toLowerCase();
    const hits = D.ideas.filter(i => (iarea === 'All' || i.area === iarea) && (itype === 'All' || (S.idea[i.name] || '') === itype) &&
      (!q || [i.name, i.type, i.subArea, i.goodFor, i.note, i.day, i.area].join(' ').toLowerCase().includes(q)));
    list.replaceChildren(...(hits.length ? hits.map(ideaCard) : [h('p', { class: 'empty' }, 'Nothing matches. Try a different word or area.')]));
    count.textContent = `${hits.length} of ${D.ideas.length}`;
  };
  const count = h('small', {});
  const chipRow = (vals, get, set) => h('div', { class: 'chips' }, vals.map(([v, label]) => h('button', { class: 'chip', 'aria-pressed': String(get() === v),
    onclick: (e) => { set(v); e.currentTarget.parentNode.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', String(c === e.currentTarget))); draw(); } }, label)));
  const wishIn = h('input', { placeholder: 'Something you want to do', 'aria-label': 'Add a wish', enterkeyhint: 'done' });
  const wishList = h('div', {});
  const drawWishes = () => wishList.replaceChildren(...S.wishes.map((w, n) => h('div', { class: 'check' },
    h('span', { class: 'box' }), h('div', { class: 'txt' }, h('span', {}, w)),
    h('button', { class: 'x', 'aria-label': 'Remove ' + w, onclick: () => { S.wishes.splice(n, 1); save(); drawWishes(); } }, svg('x')))));
  const addWish = () => { const v = wishIn.value.trim(); if (!v) return; S.wishes.push(v); save(); wishIn.value = ''; drawWishes(); };
  wishIn.addEventListener('keydown', e => { if (e.key === 'Enter') addWish(); });
  drawWishes();
  const out = [h('div', { class: 'ptitle' }, h('h1', {}, 'Ideas'), h('p', {}, 'Everything we have talked about, to pick from.')),
    h('div', { class: 'wrap' },
      h('div', { class: 'filters' },
        h('input', { class: 'search', type: 'search', placeholder: 'Search: jazz, thrift, cafe…', 'aria-label': 'Search ideas', value: iq, oninput: (e) => { iq = e.target.value; draw(); } }),
        chipRow(areas.map(a => [a, a]), () => iarea, v => iarea = v),
        chipRow([['All', 'Everything'], ['want', 'Want'], ['maybe', 'Maybe'], ['skip', 'Skip']], () => itype, v => itype = v)),
      h('div', { class: 'sec' }, 'Places and activities', count), list,
      h('div', { class: 'sec' }, 'Your own wishes'),
      h('div', { class: 'card' }, wishList, h('div', { class: 'addrow' }, wishIn, h('button', { class: 'btn ind sm', onclick: addWish }, svg('plus'), 'Add')),
        h('p', { class: 'note-local' }, 'Saved on this phone for now. Tell NC so it reaches the shared plan.')))];
  draw();
  return out;
}
function ideaCard(i) {
  const cur = S.idea[i.name] || '';
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Your pick' }, [['want', 'Want'], ['maybe', 'Maybe'], ['skip', 'Skip']].map(([v, l]) =>
    h('button', { 'data-v': v, 'aria-pressed': String(cur === v), onclick: (e) => {
      S.idea[i.name] = S.idea[i.name] === v ? '' : v; save();
      seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(S.idea[i.name] === b.dataset.v)));
    } }, l)));
  return h('article', { class: 'card idea' },
    h('h3', {}, i.name),
    h('div', { class: 'meta' }, [i.type, i.subArea || i.area, i.day].filter(Boolean).join(' · ')),
    i.goodFor ? h('p', {}, i.goodFor) : null,
    i.note ? h('p', {}, i.note) : null,
    h('div', { class: 'row' }, ext(mapUrl(i.place || i.name), 'btn sm', svg('pin'), 'Map'), seg));
}

// ---------- Bookings ----------
function renderBookings() {
  const fl = D.flights;
  const flightFiles = D.files.filter(f => f.kind === 'flight'), vanFiles = D.files.filter(f => f.kind === 'van');
  return [h('div', { class: 'ptitle' }, h('h1', {}, 'Bookings'), h('p', {}, 'Flights, the van, hotels and every confirmation.')),
    h('div', { class: 'wrap' },
      h('div', { class: 'sec' }, 'Flights'),
      h('section', { class: 'card' },
        h('dl', { class: 'kv', style: 'margin-top:0' }, h('dt', {}, 'Booking ref'), h('dd', {}, copyBtn(fl.ref))),
        fl.legs.map(l => h('div', { style: 'margin-top:14px' },
          h('b', { style: 'font:700 20px/1.25 var(--display)' }, `${l.flight} · ${l.dateLabel || fmtDate(l.date)}`),
          h('div', { class: 'muted small' }, `${l.from} ${l.departs} to ${l.to} ${l.arrives}`),
          h('div', { class: 'muted small' }, `Terminal ${l.terminal} · Seats ${l.seats}`))),
        h('div', { style: 'margin-top:12px' }, flightFiles.map(fileBtn))),
      fl.returnNight?.length ? h('details', { class: 'fold' }, h('summary', {}, 'Flight home: the evening of Sat 9 Jan'),
        h('div', { class: 'in' }, h('ol', { class: 'steps' }, fl.returnNight.map(s => h('li', {}, h('span', { class: 't num' }, s.time), h('span', {}, s.step)))),
          fl.note ? h('p', { class: 'small muted', style: 'margin-top:8px' }, fl.note) : null)) : null,
      h('div', { class: 'sec' }, 'Van'),
      h('section', { class: 'card' }, h('dl', { class: 'kv', style: 'margin-top:0' }, D.van.items.map(it => [h('dt', {}, it.k), h('dd', {}, it.v)])),
        h('div', { style: 'margin-top:12px' }, vanFiles.map(fileBtn))),
      h('div', { class: 'sec' }, 'Hotels'),
      D.hotels.map(x => hotelCard(x, true)),
      h('div', { class: 'sec' }, 'All files'),
      h('section', { class: 'card' }, D.files.length ? D.files.map(fileBtn) : h('p', { class: 'muted' }, 'No files yet.')))];
}

// ---------- More ----------
function checkRow({ text, note, tel, done, onToggle, onRemove }) {
  const row = h('div', { class: 'check' + (done ? ' done' : '') });
  const box = h('button', { class: 'box', role: 'checkbox', 'aria-checked': String(!!done), 'aria-label': text,
    onclick: () => { const v = onToggle(); row.classList.toggle('done', v); box.setAttribute('aria-checked', String(v)); } }, h('i', {}));
  row.append(box, h('div', { class: 'txt' }, h('span', {}, text), note ? h('small', {}, note) : null,
    tel ? h('small', {}, h('a', { href: 'tel:' + tel.replace(/[^+\d]/g, '') }, 'Call ' + tel)) : null),
    onRemove ? h('button', { class: 'x', 'aria-label': 'Remove ' + text, onclick: onRemove }, svg('x')) : h('span', {}));
  return row;
}
function myList(key, title, placeholder) {
  const box = h('div', {});
  const draw = () => {
    const seeds = (D.mylist?.[key] || []).filter(s => !S.myDone['hide:' + s.id]);
    box.replaceChildren(
      ...seeds.map(s => checkRow({ ...s, done: S.myDone[s.id], onToggle: () => { S.myDone[s.id] = !S.myDone[s.id]; save(); return S.myDone[s.id]; },
        onRemove: () => { S.myDone['hide:' + s.id] = true; save(); draw(); } })),
      ...S.my[key].map((it, n) => checkRow({ text: it.text, done: it.done, onToggle: () => { it.done = !it.done; save(); return it.done; },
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
  const todoRow = (t) => checkRow({ text: t.task, note: `${t.dueLabel || ''}${t.why ? ' · ' + t.why : ''}`,
    done: S.todo[t.task] ?? /done/i.test(t.status), onToggle: () => { S.todo[t.task] = !(S.todo[t.task] ?? /done/i.test(t.status)); save(); return S.todo[t.task]; } });
  return [h('div', { class: 'ptitle' }, h('h1', {}, 'More'), h('p', {}, 'Lists, documents and things to know.')),
    h('div', { class: 'wrap' },
      isMe() ? [h('div', { class: 'sec' }, 'My list', h('small', {}, 'Only on your phone')),
        myList('book', 'Bookings to make', 'A booking to make'), myList('do', 'Want to do', 'Something to do'), myList('buy', 'Want to buy', 'Something to buy')] : null,
      h('div', { class: 'sec' }, 'Family to-do', h('small', {}, `${open.length} open`)),
      h('section', { class: 'card', style: 'padding:6px 10px' }, open.map(todoRow)),
      h('details', { class: 'fold' }, h('summary', {}, 'Finished tasks'), h('div', { class: 'in' }, D.todos.filter(t => !open.includes(t)).map(todoRow))),
      h('div', { class: 'sec' }, 'Documents'),
      D.documents.travellers.map(tr => h('details', { class: 'fold' }, h('summary', {}, tr.name),
        h('div', { class: 'in' }, h('dl', { class: 'kv' }, tr.items.map(it => [h('dt', {}, it.k), h('dd', {}, it.v)]))))),
      h('div', { class: 'sec' }, 'Know before you go'),
      h('details', { class: 'fold' }, h('summary', {}, 'Tax refund, step by step'), h('div', { class: 'in' },
        D.taxRefund.map(s => h('div', { style: 'padding:8px 0' }, h('div', { class: 'small muted' }, s.when || ''), h('b', {}, s.what || ''), h('p', { class: 'small muted' }, s.details || ''))))),
      h('details', { class: 'fold' }, h('summary', {}, 'Drives'), h('div', { class: 'in' },
        D.drives.map(d => h('div', { style: 'padding:8px 0' }, h('div', { class: 'small muted' }, `${d.dateLabel || fmtDate(d.date)} · about ${Math.floor(d.minutes / 60)} h ${d.minutes % 60} min`), h('b', {}, d.drive), h('p', { class: 'small muted' }, d.watch || ''))),
        D.drivesNote ? h('p', { class: 'small muted' }, D.drivesNote) : null)),
      h('details', { class: 'fold' }, h('summary', {}, 'Weather forecast'), h('div', { class: 'in' },
        D.weatherNote ? h('p', { class: 'small muted' }, D.weatherNote) : null,
        D.weather.map(w => h('div', { style: 'padding:8px 0' }, h('div', { class: 'small muted' }, w.dateLabel || fmtDate(w.date)), h('b', {}, `${w.place}: ${w.summary}, ${w.high} / ${w.low}`), w.watch ? h('p', { class: 'small muted' }, w.watch) : null)))),
      h('div', { class: 'sec' }, 'Emergency numbers in Japan'),
      h('section', { class: 'card' }, D.emergency.map(e => h('a', { class: 'filebtn', href: 'tel:' + e.v.replace(/[^#+\d]/g, ''), style: 'text-decoration:none' }, svg('phone'), h('span', {}, e.k, h('small', { class: 'num' }, e.v))))),
      h('p', { class: 'note-local' }, `Trip details last refreshed ${new Date(D.built).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}. Ticks and picks are saved on this phone.`))];
}

// ---------- shell ----------
const TABS = [['today', 'Today', 'today'], ['days', 'Days', 'days'], ['ideas', 'Ideas', 'ideas'], ['bookings', 'Bookings', 'book'], ['more', 'More', 'more']];
const VIEWS = { today: renderToday, days: renderDays, ideas: renderIdeas, bookings: renderBookings, more: renderMore };
function go(v) { view = v; store.set('tabi:view', v); render(); scrollTo(0, 0); }
function render() {
  app.className = '';
  app.replaceChildren(...[VIEWS[view] ? VIEWS[view]() : renderToday()].flat(9).filter(Boolean));
  tabsEl.hidden = false;
  tabsEl.replaceChildren(...TABS.map(([id, label, ic]) => h('button', { 'aria-current': view === id ? 'page' : null, onclick: () => go(id) }, svg(ic), label)));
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
    D = JSON.parse(new TextDecoder().decode(buf));
    D.files ??= []; D.ideas ??= []; D.backups ??= [];
    render();
    setInterval(() => { if (view === 'today' && !layers.length && !document.hidden) render(); }, 5 * 60e3);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && view === 'today' && !layers.length) render(); });
  } catch (e) {
    lockScreen('Could not load the trip. Check your connection and open the link again.');
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();
