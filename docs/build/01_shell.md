# Build phase 1: new home screen, hubs and popups

Everything the player sees changes. No game rules change. This is the biggest single jump toward how Verdant feels: the story and Age Up never leave the screen, and every tap opens a small scene.

**Model:** Haiku, low effort. **Steps:** 31. **Files changed:** `css/theme.css`, `index.html`, `js/avatar.js`, `js/legacy.js`, `js/lifestyle.js`, `js/love.js`, `js/main.js`, `js/money.js`, `js/popups.js`, `js/ui.js`.

Read `docs/build/00_START_HERE.md` sections 2 and 3 first. Do the steps in order. Copy every block exactly, without the `~~~~` lines around it.

## What the player gets

- A home screen that stays: portrait, stats with coloured bars, story, a big Age Up button
- A sheet below it (beside it on a computer) with the current screen
- A bottom bar with icons that grows with age, and an Everything menu
- One popup for every choice, with costs, effects and the reason something is locked
- Portraits that age, light and dark themes, larger text

## How it is put together

- `js/popups.js` is the engine. `registerPopup` describes a popup, `registerAct` handles a press, `runAct` is the only way a new button changes the game. It takes a snapshot before and shows what changed after.
- `js/ui.js` is replaced. `HUBS` maps the bottom bar to screens. A screen is still added with `registerTab`.
- `css/theme.css` replaces `css/style.css`. All colours are variables at the top.
- Older screens keep working inside the new sheet.

## Step 1.1: Create `js/avatar.js` (56 lines)

Create the file with the Write tool. Use exactly this content.

~~~~js
/* ============================================================
   SECOND CHANCE - portraits drawn as SVG
   look = { skin: 0-5, hair: 0-7, style: 0-5 }. The player's look is
   saved. Family share the player's skin tone; everyone else gets a
   steady look from their id, so nothing extra is saved.
   ============================================================ */

const SKIN_TONES = ['#f6d7bd', '#eec09a', '#dba274', '#c98d64', '#9c6644', '#6f4630'];
const HAIR_COLORS = ['#201815', '#3a2519', '#6b4427', '#a8703a', '#d8b16a', '#a8432a', '#8a8a92', '#4a5fa8'];
const SHIRTS = ['#4a3f8f', '#2f7d5b', '#a34b1f', '#3e7cb1', '#c65b9b', '#8a5a10'];

function randomLook() {
  return { skin: rand(0, 5), hair: rand(0, 5), style: rand(0, 5) };
}
function hashId(id) {
  let h = 7;
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}
function lookFor(n) {
  const h = hashId(n.id + n.first);
  const family = ['mother', 'father', 'sibling', 'child'].includes(n.role);
  const mine = G && G.person.look;
  return { skin: family && mine ? mine.skin : h % 6, hair: (h >> 3) % 6, style: (h >> 6) % 6 };
}

function renderAvatar(look, age, seed) {
  const skin = SKIN_TONES[look.skin] || SKIN_TONES[2];
  const hair = age >= 65 ? '#d9d6d2' : age >= 52 ? '#9b948f' : HAIR_COLORS[look.hair] || HAIR_COLORS[1];
  const shirt = SHIRTS[(seed || look.style) % SHIRTS.length];
  const baby = age <= 2;
  const face = baby ? 'cx="29" cy="30" rx="14" ry="13"' : age < 13 ? 'cx="29" cy="29" rx="13" ry="13"' : 'cx="29" cy="28" rx="12" ry="14"';
  const styles = [
    `<path d="M16 26c0-10 5-16 13-16s13 6 13 16c-3-5-6-8-13-8s-10 3-13 8z" fill="${hair}"/>`,
    `<path d="M16 25c4-1 9-4 11-9 3 5 9 8 15 9-1-9-6-14-13-14s-12 5-13 14z" fill="${hair}"/>`,
    `<path d="M15 24c1-10 7-15 15-14 7 1 12 5 12 13-6 0-15-1-19-6-1 4-4 6-8 7z" fill="${hair}"/>`,
    `<circle cx="20" cy="16" r="7" fill="${hair}"/><circle cx="29" cy="12" r="8" fill="${hair}"/><circle cx="38" cy="16" r="7" fill="${hair}"/>`,
    `<path d="M17 23c1-8 5-11 12-11s11 3 12 11c-5-3-19-3-24 0z" fill="${hair}"/>`,
    `<path d="M15 26c0-11 6-16 14-16s14 5 14 16l-3-4c-7 1-15 0-20-5z" fill="${hair}"/>`
  ];
  const long = !baby && (look.style === 1 || look.style === 5);
  const back = long ? `<path d="M12 27c0-13 7-19 17-19s17 6 17 19v14H12z" fill="${hair}"/>` : '';
  const top = baby ? `<path d="M26 17c1-3 5-4 7-2-2 0-3 1-3 3z" fill="${hair}"/>` : styles[look.style] || styles[0];
  const lines = age >= 60 ? '<path d="M19 33q2 1 3 3M39 33q-2 1-3 3M23 21h12" stroke="rgba(0,0,0,.25)" fill="none"/>' : '';
  return `<svg viewBox="0 0 58 58" width="100%" height="100%" aria-hidden="true"><rect width="58" height="58" fill="#dfe7ee"/>${back}
    <path d="M8 58c2-13 11-17 21-17s19 4 21 17z" fill="${shirt}"/><rect x="24" y="35" width="10" height="10" rx="4" fill="${skin}"/>
    <ellipse ${face} fill="${skin}"/>${top}<circle cx="24.5" cy="29" r="1.5" fill="#221c1a"/><circle cx="33.5" cy="29" r="1.5" fill="#221c1a"/>
    <path d="M25 35c2 2 6 2 8 0" stroke="#7a3f2c" stroke-width="1.5" fill="none" stroke-linecap="round"/>${lines}</svg>`;
}

registerSystem({
  id: 'look', order: 1,
  init(s) { if (!s.person.look) s.person.look = randomLook(); },
  migrate(s) { if (!s.person.look) s.person.look = randomLook(); },
  heir(oldS, ns) { ns.person.look = Object.assign(randomLook(), { skin: oldS.person.look ? oldS.person.look.skin : 2 }); }
});
~~~~

## Step 1.2: Edit `js/legacy.js`, line 177

FIND (starts at line 177):

~~~~js
  if (open.length) tips.push(`Actions left: ${open.slice(0, 4).join(', ')}${open.length > 4 ? '...' : ''}`);
  if (p.age >= 18 && !p.job && !p.retired && !p.prison && !p.education.enrolled) tips.push('You have no job. Check the Work tab.');
~~~~

REPLACE WITH:

~~~~js
  if (open.length) tips.push(`Still open: ${open.slice(0, 4).join(', ')}${open.length > 4 ? '...' : ''}`);
  if (p.age >= 18 && !p.job && !p.retired && !p.prison && !p.education.enrolled) tips.push('You have no job. Look under Work.');
~~~~

## Step 1.3: Edit `js/legacy.js`, line 183

FIND (starts at line 183):

~~~~js
  if (p.hobbies && p.age >= 8 && p.hobbies.active.length < hobbySlots(G) && !p.prison) tips.push('You have a free hobby slot (Lifestyle tab).');
  if (p.medical && p.medical.conditions.some(c => c.known && !c.treated)) tips.push('You have an untreated health condition (Lifestyle tab).');
  if (p.goal && !p.goal.done) tips.push(`Life goal: ${LIFE_GOALS_BY_ID[p.goal.id].desc}`);
  if (p.age >= 60 && !p.will && heirsOf(G).length > 1) tips.push('You have no will yet (More tab).');
~~~~

REPLACE WITH:

~~~~js
  if (p.hobbies && p.age >= 8 && p.hobbies.active.length < hobbySlots(G) && !p.prison) tips.push('You have a free hobby slot (Hobbies and health).');
  if (p.medical && p.medical.conditions.some(c => c.known && !c.treated)) tips.push('You have an untreated health condition (Hobbies and health).');
  if (p.goal && !p.goal.done) tips.push(`Life goal: ${LIFE_GOALS_BY_ID[p.goal.id].desc}`);
  if (p.age >= 60 && !p.will && heirsOf(G).length > 1) tips.push('You have no will yet (Settings).');
~~~~

## Step 1.4: Edit `js/lifestyle.js`, line 309

FIND (starts at line 309):

~~~~js
registerTab({ id: 'lifestyle', label: 'Lifestyle', order: 55, show: s => s.person.age >= 8, render: () => renderLifestyleTab() });
~~~~

REPLACE WITH:

~~~~js
registerTab({ id: 'lifestyle', label: 'Hobbies and health', order: 55, show: s => s.person.age >= 8, render: () => renderLifestyleTab() });
~~~~

## Step 1.5: Edit `js/love.js`, line 167

FIND (starts at line 167):

~~~~js
    html += statBar('Trust', n.trust) + statBar('Passion', n.passion);
~~~~

REPLACE WITH:

~~~~js
    html += `<div class="muted small">Trust ${Math.round(n.trust)} &middot; Passion ${Math.round(n.passion)}</div>`;
~~~~

## Step 1.6: Edit `js/main.js`, line 13

FIND (starts at line 13):

~~~~js
  TAB = 'life';
  LOG_EXPANDED = false;
~~~~

REPLACE WITH:

~~~~js
  TAB = 'life';
  POPUP = null;
  LAST_STATS = null;
  LOG_EXPANDED = false;
~~~~

## Step 1.7: Edit `js/main.js`, line 44

FIND (starts at line 44):

~~~~js
function uiTab(id) { TAB = id; ACTION_GROUP = null; render(); window.scrollTo(0, 0); }
function uiActionGroup(name) { ACTION_GROUP = name; render(); window.scrollTo(0, 0); }
~~~~

REPLACE WITH:

~~~~js
// Bring the sheet into view on a phone, where it sits below Age Up.
function showSheet() {
  const sheet = document.querySelector('.sheet');
  if (sheet && window.innerWidth < 1000) sheet.scrollIntoView({ block: 'start' });
}
function uiTab(id) { TAB = id; POPUP = null; render(); showSheet(); }
function uiHub(id) {
  const hub = HUBS.find(h => h.id === id);
  const open = navTabs().map(t => t.id);
  const first = hub.tabs.find(t => open.includes(t));
  if (id === 'work' && G.person.age >= 18 && open.includes('career')) uiTab('career');
  else uiTab(hub.tabs.includes(TAB) && TAB !== 'crime' ? TAB : first);
}
~~~~

## Step 1.8: Edit `js/main.js`, line 63

FIND (starts at line 63):

~~~~js
  ageUp(G);
  LOG_EXPANDED = false;
  ACTION_GROUP = null;
  saveGame();
  if (TAB !== 'life') TAB = 'life';
  render();
~~~~

REPLACE WITH:

~~~~js
  LAST_STATS = Object.assign({}, G.person.stats);
  POPUP = null;
  ageUp(G);
  LOG_EXPANDED = false;
  saveGame();
  render();
  const story = document.querySelector('.story');
  if (story) story.scrollTop = 0;
~~~~

## Step 1.9: Edit `js/main.js`, line 159

FIND (starts at line 159):

~~~~js
  if (!G || !G.person.alive || G.pendingEvent || TAB === 'crime') return;
~~~~

REPLACE WITH:

~~~~js
  if (!G || !G.person.alive || G.pendingEvent || POPUP || G.banner || TAB === 'crime') return;
~~~~

## Step 1.10: Edit `js/money.js`, line 322

FIND (starts at line 322):

~~~~js
registerTab({ id: 'money', label: 'Money', order: 50, show: s => s.person.age >= 16, render: () => renderMoneyTab() });
~~~~

REPLACE WITH:

~~~~js
registerTab({ id: 'money', label: 'Bank', order: 50, show: s => s.person.age >= 16, render: () => renderMoneyTab() });
~~~~

## Step 1.11: Create `js/popups.js` (154 lines)

Create the file with the Write tool. Use exactly this content.

~~~~js
/* ============================================================
   SECOND CHANCE - popups and acts
   Every choice in the game opens one popup component.

   registerPopup(id, (s, args) => ({ title, text, meter, html,
     options: [{ label, desc, fx, locked, act, args }], close }))
     fx      : [['Smarts +3'], ['Stress +3', 'down'], ['$300', 'cost']]
     locked  : null, or the reason shown instead of desc
     close   : label of the way out (default "Close"), null = must choose
   registerAct(id, (s, ...args) => result)
     result  : { ok, text, title } shows a result card with what changed
               { popup: id, args }  moves on to another popup
               { tab: id }          closes and opens a screen
               null                 closes the popup
   Buttons use actBtn() / data-act, never inline code.
   ============================================================ */

const POPUPS = {};
const ACTS = {};
let POPUP = null; // { id, args } or { result: {...} }
let POPUP_FROM = null; // selector of the button that opened it

function registerPopup(id, fn) { POPUPS[id] = fn; }
function registerAct(id, fn) { ACTS[id] = fn; }

// Data attributes for any clickable element.
function actAttr(act, ...args) {
  return `data-act="${act}" data-args="${esc(JSON.stringify(args))}"`;
}
function actBtn(label, act, args, cls, disabled) {
  return `<button class="${cls || ''}" ${disabled ? 'disabled' : ''} ${actAttr(act, ...(args || []))}>${label}</button>`;
}

function openPopup(id, ...args) {
  POPUP = { id, args };
  render();
}
function closePopup() {
  POPUP = null;
  render();
}

// Snapshot of everything a result card reports on.
function fullSnapshot(s) {
  const snap = effectSnapshot(s);
  snap.money = s.person.money;
  snap.debt = s.person.debt;
  snap.heat = s.person.law ? s.person.law.heat : 0;
  return snap;
}
function snapshotFx(s, before) {
  const now = fullSnapshot(s);
  const names = { grades: 'Grades', money: 'Cash', debt: 'Debt', heat: 'Heat' };
  for (const d of STAT_DEFS) names[d.id] = d.label;
  const badUp = ['stress', 'debt', 'heat'];
  const fx = [];
  for (const k of Object.keys(names)) {
    const v = Math.round(now[k]) - Math.round(before[k]);
    if (!v || !isFinite(v)) continue;
    const cash = k === 'money' || k === 'debt';
    const amount = cash ? `${v > 0 ? '+' : '-'}${fmtMoney(Math.abs(v))}` : `${v > 0 ? '+' : ''}${v}`;
    fx.push([`${names[k]} ${amount}`, (v > 0) === badUp.includes(k) ? 'down' : '']);
  }
  return fx;
}

// The single way a button changes the game.
function runAct(id, args) {
  const fn = ACTS[id];
  if (!fn || !G) return null;
  const before = fullSnapshot(G);
  const res = fn(G, ...(args || []));
  if (!res) POPUP = null;
  else if (res.popup) POPUP = { id: res.popup, args: res.args || [] };
  else if (res.tab) { POPUP = null; TAB = res.tab; }
  else if (res.text) {
    const back = POPUP && POPUP.id && res.stay ? POPUP : null;
    POPUP = { result: { title: res.title || null, text: res.text, fx: snapshotFx(G, before), ok: res.ok !== false }, back };
  } else POPUP = null;
  saveGame();
  render();
  return res;
}

function fxTags(fx) {
  if (!fx || !fx.length) return '';
  return `<span class="fx">${fx.map(f => `<span class="${f[1] || ''}">${f[0]}</span>`).join('')}</span>`;
}

function optionButton(o) {
  const locked = !!o.locked;
  return `<button class="opt" ${locked ? 'disabled' : ''} ${actAttr(o.act, ...(o.args || []))}>
    <b>${o.icon ? `<span aria-hidden="true">${o.icon}</span> ` : ''}${o.label}</b>
    ${locked ? `<small class="lock">${o.locked}</small>` : o.desc ? `<small>${o.desc}</small>` : ''}${fxTags(o.fx)}</button>`;
}

function popupShell(title, inner, close, rootId) {
  return `<div class="scrim" id="${rootId}"><div class="popup" tabindex="-1" role="dialog" aria-modal="true" aria-label="${esc(title || 'Popup')}">
    ${title ? `<h2>${title}</h2>` : ''}${inner}${close ? `<button class="close" data-act="popup_close" data-args="[]">${close}</button>` : ''}</div></div>`;
}

function renderPopup() {
  if (!POPUP) return '';
  if (POPUP.result) {
    const r = POPUP.result;
    return popupShell(r.title ? esc(r.title) : '', `<p class="result-text">${esc(r.text)}</p>${fxTags(r.fx)}`, 'Continue', 'popup-root');
  }
  const def = POPUPS[POPUP.id];
  if (!def) { POPUP = null; return ''; }
  const v = def(G, ...(POPUP.args || []));
  if (!v) { POPUP = null; return ''; }
  const meter = v.meter ? `<div class="meter"><i style="width:${clamp(v.meter, 0, 100)}%"></i></div>` : '';
  const options = v.options && v.options.length ? `<div class="opts">${v.options.map(optionButton).join('')}</div>` : '';
  return popupShell(v.title, `${v.text ? `<p>${v.text}</p>` : ''}${meter}${v.html || ''}${options}`, v.close === null ? '' : v.close || 'Close', 'popup-root');
}

registerAct('popup_close', () => {
  const back = POPUP && POPUP.back;
  return back ? { popup: back.id, args: back.args } : null;
});
registerAct('popup_open', (s, id, ...args) => ({ popup: id, args }));
registerAct('goto', (s, tab) => ({ tab }));

document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  if (!POPUP) POPUP_FROM = el.getAttribute('data-act') + '|' + el.getAttribute('data-args');
  runAct(el.getAttribute('data-act'), JSON.parse(el.getAttribute('data-args') || '[]'));
});

// Focus goes into a popup when it opens and back to its button when it closes.
function managePopupFocus(wasOpen) {
  const box = document.querySelector('.scrim .popup');
  if (box) {
    box.focus({ preventScroll: true });
  } else if (wasOpen && POPUP_FROM) {
    const [act, args] = POPUP_FROM.split('|');
    const el = [...document.querySelectorAll(`[data-act="${act}"]`)].find(x => x.getAttribute('data-args') === args);
    if (el) el.focus({ preventScroll: true });
    POPUP_FROM = null;
  }
}

document.addEventListener('keydown', e => {
  if (!POPUP) return;
  if (e.key === 'Escape' && document.querySelector('#popup-root .close')) { runAct('popup_close', []); return; }
  if (e.key !== 'Tab') return;
  const items = [...document.querySelectorAll('#popup-root button:not([disabled])')];
  if (!items.length) return;
  const i = items.indexOf(document.activeElement);
  if (i < 0) { e.preventDefault(); items[e.shiftKey ? items.length - 1 : 0].focus(); }
  else if (e.shiftKey && i === 0) { e.preventDefault(); items[items.length - 1].focus(); }
  else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0].focus(); }
});
~~~~

## Step 1.12: Edit `js/ui.js`, line 2

FIND (starts at line 2):

~~~~js
   SECOND CHANCE - rendering
~~~~

REPLACE WITH:

~~~~js
   SECOND CHANCE - screens
   The home column (identity, stats, story, Age Up) never goes away.
   The sheet below it (beside it on desktop) shows one screen of the
   current hub. Each hub is a button in the bottom bar.
~~~~

## Step 1.13: Edit `js/ui.js`, line 11

FIND (starts at line 11):

~~~~js
let ACTION_GROUP = null; // the open category on the Actions tab, or null for the tile grid
let LOG_FILTER = 'all';

const TABS = [
  { id: 'life', label: 'Life', order: 10 },
  { id: 'activities', label: 'Actions', order: 20 },
  { id: 'people', label: 'People', order: 30 },
  { id: 'career', label: 'Work', order: 40 },
  { id: 'settings', label: 'More', order: 90 }
~~~~

REPLACE WITH:

~~~~js
let LOG_FILTER = 'all';
let LAST_STATS = null; // stats before the last Age Up, for the +/- marks

const TABS = [
  { id: 'life', label: 'Life', order: 10 },
  { id: 'people', label: 'People', order: 30 },
  { id: 'career', label: 'Career', order: 40 },
  { id: 'more', label: 'Everything', order: 90 },
  { id: 'settings', label: 'Settings', order: 95 }
];

// Bottom bar. `tabs` lists the screens of a hub in order; a hub shows
// while at least one of its screens does.
const HUBS = [
  { id: 'life', label: 'Life', icon: '⚡', tabs: ['life', 'lifestyle'] },
  { id: 'people', label: 'People', icon: '👪', tabs: ['people'] },
  { id: 'school', label: 'School', icon: '🎓', tabs: ['school'], show: s => s.person.age < 16 },
  { id: 'work', label: 'Work', icon: '💼', tabs: ['school', 'career', 'hustles', 'business', 'corporate'], show: s => s.person.age >= 16 },
  { id: 'money', label: 'Money', icon: '💰', tabs: ['money', 'property'] },
  { id: 'law', label: 'Law', icon: '⚖️', tabs: ['law', 'crime'] },
  { id: 'more', label: 'More', icon: '☰', tabs: ['more', 'settings'] }
];
const TAB_ICONS = { life: '⚡', lifestyle: '🎨', people: '👪', school: '🎓', career: '💼', hustles: '🚀', business: '🏢', corporate: '🏙️', money: '🏦', property: '🏠', law: '⚖️', crime: '🕶️', settings: '⚙️' };
const EVERYTHING_GROUPS = [
  ['Life and people', ['life', 'lifestyle', 'people']],
  ['Work and school', ['school', 'career', 'hustles', 'business', 'corporate']],
  ['Money', ['money', 'property']],
  ['Law and streets', ['law', 'crime']],
  ['Game', ['settings']]
~~~~

## Step 1.14: Edit `js/ui.js`, line 54

FIND (starts at line 54):

~~~~js
  const oldModal = document.getElementById('modal-root');
  if (oldModal) oldModal.remove();

  if (!G) { app.innerHTML = renderStart(); return; }
  if (!G.person.alive) { app.innerHTML = renderDeath(); window.scrollTo(0, 0); return; }
~~~~

REPLACE WITH:

~~~~js
  const wasOpen = !!document.getElementById('popup-root');
  for (const id of ['modal-root', 'popup-root', 'banner-root']) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }
  applySettings();
  if (!G) { POPUP = null; app.innerHTML = renderStart(); return; }
  if (!G.person.alive) { POPUP = null; app.innerHTML = renderDeath(); window.scrollTo(0, 0); return; }
~~~~

## Step 1.15: Edit `js/ui.js`, line 74

FIND (starts at line 74):

~~~~js
  app.innerHTML = `
    <div class="sticky-header">${renderTopBar()}</div>
    <div class="content">${renderBanner()}${renderTab()}</div>
    ${renderNav()}
  `;
  window.scrollTo(0, y);
  if (G.pendingEvent) document.body.insertAdjacentHTML('beforeend', renderEventModal());
~~~~

REPLACE WITH:

~~~~js
  const oldStory = document.querySelector('.story');
  const storyY = oldStory ? oldStory.scrollTop : 0;
  const body = renderTab(); // may correct TAB, so it runs before the nav
  app.innerHTML = `<div class="app">
    ${renderNav()}
    <main class="col-main">${renderTopBar()}${renderStory()}${renderAgeUp()}</main>
    <section class="panel sheet" aria-label="${sheetTitle()}"><div class="sheet-head"><h2>${sheetTitle()}</h2></div>${renderSubtabs()}<div class="content">${body}</div></section>
  </div>`;
  window.scrollTo(0, y);
  const story = document.querySelector('.story');
  if (story) story.scrollTop = storyY;
  if (G.pendingEvent) document.body.insertAdjacentHTML('beforeend', renderEventModal());
  else if (G.banner) document.body.insertAdjacentHTML('beforeend', renderBanner());
  else {
    if (G.nextPopup) { POPUP = G.nextPopup; G.nextPopup = null; }
    if (POPUP) document.body.insertAdjacentHTML('beforeend', renderPopup());
  }
  managePopupFocus(wasOpen);
}

/* ---------------- Settings kept outside the save ---------------- */

const SETTINGS_KEY = 'secondchance_settings';
function loadSettings() {
  try { return Object.assign({ theme: 'auto', text: 'normal' }, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch (e) { return { theme: 'auto', text: 'normal' }; }
}
let SETTINGS = loadSettings();
function applySettings() {
  const dark = SETTINGS.theme === 'dark' || (SETTINGS.theme === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.dataset.text = SETTINGS.text;
}
function uiSetting(key, value) {
  SETTINGS[key] = value;
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(SETTINGS)); } catch (e) { /* storage unavailable */ }
  render();
~~~~

## Step 1.16: Edit `js/ui.js`, line 155

FIND (starts at line 155):

~~~~js
/* ---------------- Top bar ---------------- */

function statBar(label, value, inverse) {
  const v = Math.round(value);
  const cls = inverse ? (v >= 70 ? 'bad' : v >= 40 ? 'mid' : 'good') : (v >= 60 ? 'good' : v >= 30 ? 'mid' : 'bad');
  return `<div class="stat">
    <div class="stat-label"><span>${label}</span><span>${v}</span></div>
    <div class="bar"><div class="fill ${cls}" style="width:${clamp(v, 0, 100)}%"></div></div>
  </div>`;
~~~~

REPLACE WITH:

~~~~js
/* ---------------- Home column ---------------- */

const STAT_META = {
  health: ['Health', 'At zero you die.', 'Doctor visits, fitness, sleep', 'Age, stress, smoking, untreated conditions'],
  happiness: ['Happy', 'Your mood. It drifts back toward how good your life is.', 'People, fun, a job, a home', 'Debt, stress, being alone or out of work'],
  smarts: ['Smarts', 'Opens schools, careers and better odds.', 'Study, school, reading', 'Fades slowly once it is above your comfort level'],
  looks: ['Looks', 'First impressions: dates, interviews, stage work.', 'Self-care, exercise', 'Age'],
  fitness: ['Fitness', 'Physical jobs, sport and fights.', 'Exercise, sports clubs', 'Age, and doing nothing'],
  creative: ['Creative', 'Art, music, writing and design.', 'Workshops, hobbies, clubs', 'Nothing. It only waits'],
  stress: ['Stress', 'High stress wrecks health, work and grades.', 'Hard jobs, overwork, debt, crime', 'Rest, holidays, therapy (these lower it)'],
  karma: ['Karma', 'What you have put into the world.', 'Kindness, volunteering', 'Crime, cruelty'],
  crime: ['Street', 'Street Smarts: how you handle yourself in trouble.', 'Mischief, crime', 'Nothing. You do not forget']
};

// A labelled meter used inside screens.
function statBar(label, value, inverse) {
  const v = Math.round(value);
  const cls = inverse ? (v >= 70 ? 'bad' : v >= 40 ? 'mid' : 'good') : (v >= 60 ? 'good' : v >= 30 ? 'mid' : 'bad');
  return `<div class="statline"><div class="statline-label"><span>${label}</span><span>${v}</span></div>
    <span class="meter fill-${cls}" style="display:block"><i style="width:${clamp(v, 0, 100)}%"></i></span></div>`;
}

function statTile(id) {
  const v = Math.round(G.person.stats[id]);
  const before = LAST_STATS && LAST_STATS[id] !== undefined ? v - Math.round(LAST_STATS[id]) : 0;
  const good = id === 'stress' ? before < 0 : before > 0;
  const mark = before ? `<span class="d ${good ? 'up' : 'dn'}">${before > 0 ? '+' : ''}${before}</span>` : '';
  return `<button class="stat" ${actAttr('popup_open', 'stats')}><span class="k">${STAT_META[id][0]}</span><span class="v">${v}${mark}</span>
    <span class="meter" style="display:block"><i style="width:${clamp(v, 0, 100)}%;--c:var(--s-${id})"></i></span></button>`;
~~~~

## Step 1.17: Edit `js/ui.js`, line 188

FIND (starts at line 188):

~~~~js
  const stage = stageFor(p.age);
  return `
    <div class="topbar">
      <div class="topbar-row">
        <div>
          <div class="name">${esc(p.first)} ${esc(p.last)}</div>
          <div class="muted small">Age ${p.age} &middot; ${stage.label} &middot; ${G.year}${G.generation > 1 ? ` &middot; Gen ${G.generation}` : ''}</div>
          ${p.prison ? `<div class="prison-tag small">In prison &middot; ${p.prison.yearsLeft} yr${p.prison.yearsLeft > 1 ? 's' : ''} left</div>` : ''}
        </div>
        <div class="money">
          <div>${fmtMoney(p.money)}</div>
          ${p.debt > 0 ? `<div class="debt small">Debt ${fmtMoney(p.debt)}</div>` : ''}
          ${p.crime.state && p.crime.state.player.cash.dirty > 0 ? `<div class="dirty small">Dirty ${fmtMoney(p.crime.state.player.cash.dirty)}</div>` : ''}
        </div>
      </div>
      <div class="stats">${STAT_DEFS.map(d => statBar(d.label, p.stats[d.id], d.inverse)).join('')}</div>
    </div>
  `;
}
~~~~

REPLACE WITH:

~~~~js
  const stats = ['health', 'happiness', 'smarts', 'looks', 'fitness', 'creative', 'stress', 'karma'];
  if (p.stats.crime > 0) stats.push('crime');
  const pills = [];
  if (p.prison) pills.push(['bad', `In prison, ${p.prison.yearsLeft} year${p.prison.yearsLeft > 1 ? 's' : ''} left`]);
  if (p.education.enrolled) pills.push(['', `Grade ${gradeLetter(p.education.grades)}`]);
  if (p.job) pills.push(['', jobTitle(p.job)]);
  if (p.debt > 0) pills.push(['bad', `Debt ${fmtMoney(p.debt)}`]);
  if (p.crime.state && p.crime.state.player.cash.dirty > 0) pills.push(['warn', `Dirty ${fmtMoney(p.crime.state.player.cash.dirty)}`]);
  const ill = p.medical ? p.medical.conditions.filter(c => c.known && !c.treated).length : 0;
  if (ill) pills.push(['warn', `${ill} health condition${ill > 1 ? 's' : ''}`]);
  return `<section class="panel"><div class="who"><div class="avatar">${renderAvatar(p.look, p.age)}</div>
      <div><h1>${esc(p.first)} ${esc(p.last)}</h1><div class="sub">${stageFor(p.age).label}, ${G.year}${G.generation > 1 ? `, generation ${G.generation}` : ''}</div>
      <div class="sub money">${fmtMoney(p.money)} in cash</div></div>
      <div class="age-badge">${p.age}<small>years old</small></div></div>
    <div class="stats ${stats.length > 8 ? 'nine' : ''}">${stats.map(statTile).join('')}</div>
    <div class="pillrow"><div class="pills">${pills.map(x => `<span class="pill ${x[0]}">${esc(x[1])}</span>`).join('')}</div>
      <button class="stats-btn" ${actAttr('popup_open', 'stats')}>Details</button></div></section>`;
}

registerPopup('stats', s => {
  const p = s.person;
  const lines = statusLines().map(([k, v]) => `<div class="kv"><span class="muted">${k}</span><span>${v}</span></div>`).join('');
  const rows = STAT_IDS.map(id => {
    const [name, what, up, down] = STAT_META[id];
    return `<div class="statline">${statBar(name === 'Happy' ? 'Happiness' : name === 'Street' ? 'Street Smarts' : name, p.stats[id], id === 'stress')}
      <div class="small muted">${what} <b>Up:</b> ${up}. <b>Down:</b> ${down}.</div></div>`;
  }).join('');
  return { title: 'About you', html: `${lines}<h3 style="margin-top:14px">Stats</h3>${rows}` };
});

function renderStory() {
  return `<div class="chips log-filters">${Object.entries(LOG_FILTERS).map(([id, f]) =>
    `<button class="chip ${LOG_FILTER === id ? 'on' : ''}" onclick="uiLogFilter('${id}')">${f.label}</button>`).join('')}</div>
    <section class="panel story" aria-label="Your story" tabindex="0">${renderLog()}</section>`;
}

function renderLog() {
  const byAge = new Map();
  const tags = (LOG_FILTERS[LOG_FILTER] || LOG_FILTERS.all).tags;
  for (const entry of G.log) {
    if (tags && !tags.includes(entry.tag)) continue;
    if (!byAge.has(entry.age)) byAge.set(entry.age, []);
    byAge.get(entry.age).push(entry);
  }
  const ages = [...byAge.keys()].sort((a, b) => b - a);
  const shown = LOG_EXPANDED ? ages : ages.slice(0, 8);
  const cls = e => e.tag === 'death' ? 'bad' : e.tag === 'milestone' ? 'big' : '';
  const html = shown.map(age => `<h3>Age ${age}</h3>${byAge.get(age).map(e => `<p class="${cls(e)}">${esc(e.text)}</p>`).join('')}`).join('');
  const more = ages.length > 8 ? `<button class="link-btn" onclick="uiToggleLog()">${LOG_EXPANDED ? 'Show less' : `Show all ${ages.length} years`}</button>` : '';
  return (html || '<p class="muted">Nothing here yet.</p>') + more;
}

function renderAgeUp() {
  const p = G.person;
  const open = p.age >= 5 ? Object.keys(ACTION_GROUPS).filter(g => groupCap(g) && availableActivities(G).some(a => a.group === g)) : [];
  const unused = open.filter(g => !groupUsedCount(G, g)).length;
  const hint = open.length && unused > open.length / 2 ? '<p class="small muted age-hint">You still have things to do this year.</p>' : '';
  return `<div><button class="age-up age-btn" onclick="uiAgeUp()">Age Up to ${p.age + 1}</button>${hint}</div>`;
}

/* ---------------- Hubs and navigation ---------------- */
~~~~

## Step 1.18: Edit `js/ui.js`, line 252

FIND (starts at line 252):

~~~~js
}

function navTabs() {
~~~~

REPLACE WITH:

~~~~js
}

// Every screen that can be opened right now.
function navTabs() {
~~~~

## Step 1.19: Edit `js/ui.js`, line 260

FIND (starts at line 260):

~~~~js
  if (crimeTabAvailable()) tabs.push({ id: 'crime', label: 'Crime', order: 70 });
  return tabs.sort((a, b) => a.order - b.order);
}

function renderNav() {
  return `<nav class="bottom-nav">${navTabs().map(t => `<button class="nav-btn ${TAB === t.id ? 'active' : ''}" onclick="uiTab('${t.id}')">${t.label}</button>`).join('')}</nav>`;
}

function renderBanner() {
  if (!G.banner) return '';
  return `<div class="card banner">
    <button class="close-x" onclick="uiDismissBanner()" aria-label="Close">&times;</button>
    ${G.banner.title ? `<h3>${esc(G.banner.title)}</h3>` : ''}
    <div>${esc(G.banner.text)}</div>
  </div>`;
~~~~

REPLACE WITH:

~~~~js
  if (crimeTabAvailable()) tabs.push({ id: 'crime', label: 'Empire', order: 70 });
  return tabs.sort((a, b) => a.order - b.order);
}
function visibleHubs() {
  const open = navTabs().map(t => t.id);
  return HUBS.filter(h => (!h.show || h.show(G)) && h.tabs.some(t => open.includes(t)));
}
function currentHub() {
  const hubs = visibleHubs();
  return hubs.find(h => h.tabs.includes(TAB)) || hubs[0];
}
function sheetTitle() {
  const t = navTabs().find(x => x.id === TAB);
  return t ? t.label : 'Life';
}

function renderNav() {
  const hub = currentHub();
  return `<nav class="nav bottom-nav" aria-label="Main">${visibleHubs().map(h =>
    `<button class="nav-btn ${hub.id === h.id ? 'on active' : ''}" onclick="uiHub('${h.id}')"><span class="ic" aria-hidden="true">${h.icon}</span><span class="nav-label">${h.label}</span></button>`).join('')}</nav>`;
}

function renderSubtabs() {
  const open = navTabs();
  const list = currentHub().tabs.map(id => open.find(t => t.id === id)).filter(Boolean);
  if (list.length < 2) return '';
  return `<div class="chips subtabs">${list.map(t => `<button class="chip ${TAB === t.id ? 'on' : ''}" onclick="uiTab('${t.id}')">${t.label}</button>`).join('')}</div>`;
}

function renderBanner() {
  return `<div class="scrim" id="banner-root"><div class="popup banner" tabindex="-1" role="dialog" aria-modal="true" aria-label="What happened">
    ${G.banner.title ? `<h2>${esc(G.banner.title)}</h2>` : ''}<p class="result-text">${esc(G.banner.text)}</p>
    <button class="close" onclick="uiDismissBanner()">Continue</button></div></div>`;
~~~~

## Step 1.20: Edit `js/ui.js`, line 297

FIND (starts at line 297):

~~~~js
    case 'activities': return renderActivities();
    case 'people': return renderPeople();
    case 'career': return renderCareer();
~~~~

REPLACE WITH:

~~~~js
    case 'people': return renderPeople();
    case 'career': return renderCareer();
    case 'more': return renderEverything();
~~~~

## Step 1.21: Edit `js/ui.js`, line 311

FIND (starts at line 311):

~~~~js
/* ---------------- Life tab ---------------- */
~~~~

REPLACE WITH:

~~~~js
function renderEverything() {
  const open = navTabs();
  return EVERYTHING_GROUPS.map(([title, ids]) => {
    const list = ids.map(id => open.find(t => t.id === id)).filter(Boolean);
    if (!list.length) return '';
    return `<p class="eyebrow" style="margin-top:14px">${title}</p><div class="tiles four">${list.map(t =>
      `<button class="tile" onclick="uiTab('${t.id}')"><span class="ic" aria-hidden="true">${TAB_ICONS[t.id] || '•'}</span>${t.label}</button>`).join('')}</div>`;
  }).join('');
}

/* ---------------- Life screen ---------------- */
~~~~

## Step 1.22: Edit `js/ui.js`, line 349

FIND (starts at line 349):

~~~~js
}

function renderLife() {
  const p = G.person;
  const lines = statusLines().map(([k, v]) => `<div class="kv"><span class="muted">${k}</span><span>${v}</span></div>`).join('');
  return `
    <div class="card age-card">
      <button class="btn-primary age-btn" onclick="uiAgeUp()">Age Up <span class="small">(${p.age} &rarr; ${p.age + 1})</span></button>
      <div class="muted small center">Do your activities first, then age up to see what the next year brings.</div>
    </div>
    ${typeof renderThisYear === 'function' ? renderThisYear() : ''}
    <div class="card">${lines}</div>
    <div class="card">
      <h2>Your Story</h2>
      <div class="chip-row log-filters">${Object.entries(LOG_FILTERS).map(([id, f]) =>
        `<button class="chip ${LOG_FILTER === id ? 'chip-on' : ''}" onclick="uiLogFilter('${id}')">${f.label}</button>`).join('')}</div>
      ${renderLog()}
    </div>
  `;
}

function renderLog() {
  const byAge = new Map();
  const tags = (LOG_FILTERS[LOG_FILTER] || LOG_FILTERS.all).tags;
  for (const entry of G.log) {
    if (tags && !tags.includes(entry.tag)) continue;
    if (!byAge.has(entry.age)) byAge.set(entry.age, []);
    byAge.get(entry.age).push(entry);
  }
  const ages = [...byAge.keys()].sort((a, b) => b - a);
  const shown = LOG_EXPANDED ? ages : ages.slice(0, 8);
  const html = shown.map(age => `
    <div class="log-year">
      <div class="log-age">Age ${age} <span class="muted small">&middot; ${byAge.get(age)[0].year}</span></div>
      ${byAge.get(age).map(e => `<div class="log-line tag-${e.tag}">${esc(e.text)}</div>`).join('')}
    </div>
  `).join('');
  const more = ages.length > 8 ? `<button class="link-btn" onclick="uiToggleLog()">${LOG_EXPANDED ? 'Show less' : `Show all ${ages.length} years`}</button>` : '';
  return (html || '<div class="muted small">Nothing here yet.</div>') + more;
}

/* ---------------- Activities tab ---------------- */

function groupLimitLabel(group) {
~~~~

REPLACE WITH:

~~~~js
}

function groupLimitLabel(group) {
~~~~

## Step 1.23: Edit `js/ui.js`, line 356

FIND (starts at line 356):

~~~~js
function renderActivities() {
  const acts = availableActivities(G);
  const groups = {};
  for (const a of acts) (groups[a.group] = groups[a.group] || []).push(a);
  if (ACTION_GROUP && !groups[ACTION_GROUP]) ACTION_GROUP = null;

  if (!ACTION_GROUP) {
    const names = Object.keys(groups).sort((a, b) => groupOrder(a) - groupOrder(b));
    const tiles = names.map(g => {
      const full = groupFull(G, g);
      const info = ACTION_GROUPS[g] || {};
      return `<button class="tile ${full ? 'tile-full' : ''}" onclick="uiActionGroup('${g}')">
        <span class="tile-title">${g}</span>
        <span class="tile-desc muted small">${info.desc || ''}</span>
        <span class="tile-count small ${full ? 'warn' : ''}">${groupLimitLabel(g)} &middot; ${groups[g].length} option${groups[g].length > 1 ? 's' : ''}</span>
      </button>`;
    }).join('');
    return `<p class="muted small pad">Pick a category. Each option can be done once per year, and most categories have a yearly limit.</p>
      <div class="tile-grid">${tiles}</div>`;
  }

  const list = groups[ACTION_GROUP];
  const full = groupFull(G, ACTION_GROUP);
  const rows = list.map(a => {
    const used = usedThisYear(G, 'act_' + a.id);
    const cost = a.cost ? a.cost(G) : 0;
    let action;
    if (used) action = '<span class="muted small done">Done this year</span>';
    else if (full) action = '<span class="muted small done">Limit reached</span>';
    else action = `<button onclick="uiActivity('${a.id}')">${cost ? fmtMoney(cost) : 'Do it'}</button>`;
    return `<div class="item">
      <div class="item-info"><div class="item-title">${a.label}</div><div class="muted small">${a.desc}</div></div>
      ${action}
    </div>`;
  }).join('');
  return `
    <div class="card">
      <div class="row group-head">
        <button onclick="uiActionGroup(null)">&larr; All</button>
        <span class="small ${full ? 'warn' : 'muted'}">${groupLimitLabel(ACTION_GROUP)}</span>
      </div>
      <h2>${ACTION_GROUP}</h2>
      ${rows}
    </div>`;
}

/* ---------------- People tab ---------------- */
~~~~

REPLACE WITH:

~~~~js
const GROUP_ICONS = { Baby: '🍼', Study: '📚', Exercise: '💪', 'Mind & Wellbeing': '🧘', Socialise: '🧑‍🤝‍🧑', 'Self-Care': '🩺', Chores: '🧹', Leisure: '🌆', Volunteer: '🤝', Mischief: '😈', Crime: '🕶️', Life: '🧭', Legacy: '🏆', 'Prison Life': '⛓️' };

// Tiles other files add to the Life screen: { icon, label, sub(s), show(s), act, args }
const LIFE_TILES = [];

function renderLife() {
  const groups = {};
  for (const a of availableActivities(G)) (groups[a.group] = groups[a.group] || []).push(a);
  const names = Object.keys(groups).sort((a, b) => groupOrder(a) - groupOrder(b));
  const tile = (icon, label, sub, act, args) => `<button class="tile" ${actAttr(act, ...args)}><span class="ic" aria-hidden="true">${icon}</span>${label}<small>${sub}</small></button>`;
  const tiles = names.map(g => {
    const cap = groupCap(g);
    const left = cap - groupUsedCount(G, g);
    return tile(GROUP_ICONS[g] || '•', g, cap ? (left > 0 ? `${left} of ${cap} left` : 'Done this year') : `${groups[g].length} option${groups[g].length > 1 ? 's' : ''}`, 'popup_open', ['group', g]);
  }).concat(LIFE_TILES.filter(t => !t.show || t.show(G)).map(t => tile(t.icon, t.label, t.sub ? t.sub(G) : '', t.act, t.args || [])));
  return `<div class="tiles">${tiles.join('')}</div><div style="height:12px"></div>${typeof renderThisYear === 'function' ? renderThisYear() : ''}`;
}

registerPopup('group', (s, group) => {
  const list = availableActivities(s).filter(a => a.group === group);
  if (!list.length) return null;
  const cap = groupCap(group);
  const left = cap - groupUsedCount(s, group);
  const info = ACTION_GROUPS[group] || {};
  return {
    title: group,
    text: `${info.desc || ''} ${cap ? (left > 0 ? `${left} of ${cap} left this year.` : 'Nothing left this year. Age up to do more.') : ''}`,
    options: list.map(a => {
      const cost = a.cost ? a.cost(s) : 0;
      const locked = usedThisYear(s, 'act_' + a.id) ? 'Done this year.' : groupFull(s, group) ? 'No actions left this year.'
        : cost > s.person.money ? `Needs ${fmtMoney(cost)}. You have ${fmtMoney(s.person.money)}.` : null;
      return { label: a.label, desc: a.desc, fx: cost ? [[fmtMoney(cost), 'cost']] : [], locked, act: 'activity', args: [a.id] };
    })
  };
});
registerAct('activity', (s, id) => {
  const a = ACTIVITIES.find(x => x.id === id);
  const res = doActivity(s, id);
  if (s.pendingEvent) return null; // a caught crime opens a court case
  return { ok: res.ok, title: a ? a.label : null, text: res.text, stay: true };
});

/* ---------------- People ---------------- */
~~~~

## Step 1.24: Edit `js/ui.js`, line 409

FIND (starts at line 409):

~~~~js
  const acts = personActions(G, n);
  return `
    <div class="person ${n.alive ? '' : 'deceased'}">
      <div class="person-head">
        <div><div class="item-title">${esc(n.first)} ${esc(n.last)}</div>
          <div class="muted small">${roleLabel(n)} &middot; ${n.alive ? `Age ${n.age}` : 'Deceased'}${n.job ? ` &middot; ${n.job}` : ''}</div></div>
      </div>
      ${n.alive ? statBar('Relationship', n.closeness) : ''}
      ${typeof personCardExtra === 'function' ? personCardExtra(n) : ''}
      ${acts.length ? `<div class="chip-row">${acts.map(a => {
        const used = usedThisYear(G, `p_${n.id}_${a.id}`);
        return `<button class="chip" ${used ? 'disabled' : ''} onclick="uiPerson('${n.id}','${a.id}')">${a.label}</button>`;
      }).join('')}</div>` : ''}
    </div>
  `;
~~~~

REPLACE WITH:

~~~~js
  const bond = Math.round(n.closeness);
  return `<button class="person ${n.alive ? '' : 'deceased'}" ${n.alive ? actAttr('popup_open', 'person', n.id) : 'disabled'}>
    <span class="avatar">${renderAvatar(lookFor(n), n.age, hashId(n.id) % 6)}</span>
    <span class="person-info"><span class="item-title">${esc(n.first)} ${esc(n.last)}</span>
      <span class="muted small" style="display:block">${roleLabel(n)}, ${n.alive ? n.age : 'passed away'}${n.job ? `, ${esc(n.job)}` : ''}</span>
      ${n.alive ? `<span class="meter" style="display:block;margin-top:5px"><i style="width:${bond}%;--c:var(--${bond >= 60 ? 'good' : bond >= 30 ? 's-happiness' : 'bad'})"></i></span>` : ''}
      ${typeof personCardExtra === 'function' ? personCardExtra(n) : ''}</span></button>`;
~~~~

## Step 1.25: Edit `js/ui.js`, line 420

FIND (starts at line 420):

~~~~js
    const list = G.people.filter(n => g.roles.includes(n.role)).sort((a, b) => (b.alive - a.alive));
    if (!list.length) return '';
    return `<div class="card"><h2>${g.label}</h2>${list.map(renderPersonCard).join('')}</div>`;
  }).join('');
  const tools = typeof renderPeopleTools === 'function' ? renderPeopleTools() : '';
  return tools + (groups || '<div class="card muted">Nobody in your life yet. Try making a friend in Actions.</div>');
}
~~~~

REPLACE WITH:

~~~~js
    const list = G.people.filter(n => g.roles.includes(n.role)).sort((a, b) => (b.alive - a.alive) || b.closeness - a.closeness);
    if (!list.length) return '';
    return `<p class="eyebrow" style="margin-top:14px">${g.label}</p>${list.map(renderPersonCard).join('')}`;
  }).join('');
  const tools = typeof renderPeopleTools === 'function' ? renderPeopleTools() : '';
  return tools + (groups || '<p class="muted">Nobody in your life yet. Try making a friend.</p>');
}

const PERSON_ACT_DESC = { chat: 'A few words.', time: 'Do something together.', gift: 'Something small and thoughtful.', ask_money: 'They can always say no.', argue: 'Say what you really think.', propose: 'Ask them to marry you.', break_up: 'End it.', baby: 'Start or grow a family.', divorce: 'End the marriage. You lose half your cash.', reconcile: 'Give it another try.' };
registerPopup('person', (s, id) => {
  const n = s.people.find(x => x.id === id);
  if (!n || !n.alive) return null;
  return {
    title: esc(fullName(n)),
    text: `${roleLabel(n)}, ${n.age}${n.job ? `, ${esc(n.job)}` : ''}. Bond ${Math.round(n.closeness)}.`,
    meter: Math.max(1, n.closeness),
    html: typeof personPopupExtra === 'function' ? personPopupExtra(s, n) : '',
    options: personActions(s, n).map(a => ({
      label: a.label, desc: a.desc || PERSON_ACT_DESC[a.id] || '', act: a.act || 'person', args: a.act ? [n.id] : [n.id, a.id],
      locked: usedThisYear(s, `p_${n.id}_${a.id}`) ? 'Done this year.' : null
    }))
  };
});
registerAct('person', (s, id, act) => {
  const res = doPersonAction(s, id, act);
  return res && res.text ? { ok: res.ok, text: res.text, stay: true } : null;
});
~~~~

## Step 1.26: Edit `js/ui.js`, line 509

FIND (starts at line 509):

~~~~js
/* ---------------- Settings tab ---------------- */
~~~~

REPLACE WITH:

~~~~js
/* ---------------- Settings ---------------- */
~~~~

## Step 1.27: Edit `js/ui.js`, line 514

FIND (starts at line 514):

~~~~js
    <div class="muted small">${l.born}&ndash;${l.died} &middot; died at ${l.age} (${l.cause}) &middot; ${l.job} &middot; net worth ${fmtMoney(l.netWorth)}</div></div></div>
  `).join('') : '<div class="muted">You are the first of your line.</div>';
  return `
    ${typeof renderLegacyCard === 'function' ? renderLegacyCard() : ''}
    <div class="card"><h2>Family Line</h2>${lineage}</div>
    <div class="card">
      <h2>Game</h2>
      <div class="muted small">Your life saves automatically after every action.</div>
      <div class="row wrap">
        <button onclick="uiMainMenu()">Main menu</button>
        <button class="danger" onclick="uiNewLife()">Start a new life</button>
      </div>
    </div>
  `;
}

/* ---------------- Event modal ---------------- */

function renderEventModal() {
  const ev = G.pendingEvent;
  return `<div class="modal-overlay" id="modal-root"><div class="modal">
    <div class="muted small">Age ${G.person.age}</div>
    <h2>${esc(ev.title)}</h2>
    <p>${esc(ev.text)}</p>
    <div class="choices">${ev.choices.map(c => `<button onclick="uiChoose(${c.idx})">${esc(c.label)}</button>`).join('')}</div>
~~~~

REPLACE WITH:

~~~~js
    <div class="muted small">${l.born}&ndash;${l.died}, died at ${l.age} (${l.cause}). ${l.job}. Net worth ${fmtMoney(l.netWorth)}</div></div></div>
  `).join('') : '<div class="muted">You are the first of your line.</div>';
  const pickRow = (key, opts) => `<div class="chip-row">${opts.map(([v, l]) => `<button class="chip ${SETTINGS[key] === v ? 'chip-on' : ''}" onclick="uiSetting('${key}','${v}')">${l}</button>`).join('')}</div>`;
  return `
    ${typeof renderLegacyCard === 'function' ? renderLegacyCard() : ''}
    <div class="card"><h2>Family line</h2>${lineage}</div>
    <div class="card"><h2>Look</h2>${pickRow('theme', [['auto', 'Match device'], ['light', 'Light'], ['dark', 'Dark']])}
      <h2 style="margin-top:14px">Text size</h2>${pickRow('text', [['normal', 'Normal'], ['large', 'Large']])}</div>
    <div class="card"><h2>Game</h2><div class="muted small">Your life saves automatically after every action.</div>
      <div class="row wrap"><button onclick="uiMainMenu()">Main menu</button><button class="danger" onclick="uiNewLife()">Start a new life</button></div></div>`;
}

/* ---------------- Event popup ---------------- */

function renderEventModal() {
  const ev = G.pendingEvent;
  return `<div class="scrim modal-overlay" id="modal-root"><div class="popup modal" tabindex="-1" role="dialog" aria-modal="true" aria-label="${esc(ev.title)}">
    <h2>${esc(ev.title)}</h2><p>${esc(ev.text)}</p>
    <div class="opts choices">${ev.choices.map(c => `<button class="opt" onclick="uiChoose(${c.idx})"><b>${esc(c.label)}</b></button>`).join('')}</div>
~~~~

## Step 1.28: Create `css/theme.css` (169 lines)

Create the file with the Write tool. Use exactly this content.

~~~~css
/* ============================================================
   SECOND CHANCE v2 theme: "scrapbook" (light, warm, tactile)
   Every colour, radius and shadow in the game comes from here.
   ============================================================ */
:root {
  --bg: #efe9df; --paper: #fffdf8; --paper-2: #f7f2e8; --line: #ddd3c2;
  --ink: #2d2a32; --ink-2: #6b6472; --ink-3: #8b8391;
  --brand: #4a3f8f; --brand-soft: #e4dff6; --brand-ink: #342b70;
  --good: #2f7d5b; --good-soft: #dcefe4; --warn: #8a5a10; --warn-soft: #fbeccb;
  --bad: #ad3b46; --bad-soft: #f8dfe0; --crime: #a34b1f; --crime-soft: #f8e2d5;
  --s-health: #d1495b; --s-happiness: #e0a021; --s-smarts: #3e7cb1; --s-looks: #c65b9b;
  --s-fitness: #2f8f83; --s-stress: #b5532d; --s-karma: #7a5cc0; --s-creative: #d9772b; --s-crime: #6b4a35;
  --r-s: 10px; --r-m: 14px; --r-l: 20px;
  --lift: 0 1px 0 #fff inset, 0 2px 0 rgba(60,45,30,.10), 0 4px 12px rgba(60,45,30,.07);
  --press: 0 1px 0 rgba(60,45,30,.10);
  --serif: Georgia, 'Iowan Old Style', 'Palatino Linotype', serif;
  --sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  --nav-h: 68px;
}
[data-theme="dark"] {
  --bg: #17151d; --paper: #221f2b; --paper-2: #2a2635; --line: #3b3649;
  --ink: #f0ecf5; --ink-2: #b6aec4; --ink-3: #958da4;
  --brand: #a99bf0; --brand-soft: #37305c; --brand-ink: #d9d2ff;
  --good: #7fd0a8; --good-soft: #20392e; --warn: #f0c36a; --warn-soft: #40341b;
  --bad: #f0939b; --bad-soft: #45252a; --crime: #f0a273; --crime-soft: #432a1d;
  --lift: 0 1px 0 rgba(255,255,255,.05) inset, 0 3px 10px rgba(0,0,0,.35);
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--ink); font: 15px/1.5 var(--sans); }
button { font: inherit; color: inherit; cursor: pointer; }
button:focus-visible { outline: 3px solid var(--brand); outline-offset: 2px; }

/* ---------- App frame: phone = one column, desktop = three ---------- */
.app { max-width: 560px; margin: 0 auto; padding: 10px 10px calc(var(--nav-h) + 24px); display: grid; gap: 12px; }
.col-main { display: grid; gap: 12px; min-width: 0; align-content: start; }
/* ---------- Surfaces ---------- */
.panel { background: var(--paper); border: 1px solid var(--line); border-radius: var(--r-l); box-shadow: var(--lift); padding: 14px; }
.eyebrow { font-size: 12px; font-weight: 650; color: var(--ink-2); margin: 0 0 8px; }

/* ---------- Identity card ---------- */
.who { display: flex; align-items: center; gap: 12px; }
.avatar { width: 58px; height: 58px; border-radius: 50%; border: 3px solid var(--brand-soft); background: var(--paper-2); overflow: hidden; flex: none; }
.who h1 { font: 700 21px/1.2 var(--serif); margin: 0; }
.who .sub { color: var(--ink-2); font-size: 13px; }
.age-badge { margin-left: auto; text-align: center; font: 700 28px/1 var(--serif); color: var(--brand); }
.age-badge small { display: block; font: 12px var(--sans); color: var(--ink-2); margin-top: 3px; }

/* ---------- Stat tiles ---------- */
.stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; margin-top: 12px; }
.stat { background: var(--paper-2); border: 1px solid var(--line); border-radius: var(--r-s); padding: 7px 8px 8px; text-align: left; min-width: 0; }
.stat .k { font-size: 12px; color: var(--ink-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; }
.stat .v { font-size: 17px; font-weight: 700; font-variant-numeric: tabular-nums; display: block; line-height: 1.3; }
.meter { height: 5px; background: var(--line); border-radius: 9px; overflow: hidden; }
.meter i { display: block; height: 100%; border-radius: 9px; background: var(--c, var(--brand)); transition: width .4s; }
.pills { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.pill { font-size: 12.5px; padding: 4px 10px; border-radius: 99px; background: var(--paper-2); border: 1px solid var(--line); }
.pill.good { background: var(--good-soft); color: var(--good); border-color: transparent; }
.pill.warn { background: var(--warn-soft); color: var(--warn); border-color: transparent; }
.pill.bad { background: var(--bad-soft); color: var(--bad); border-color: transparent; }

/* ---------- Chips and sub-tabs (scroll sideways) ---------- */
.chips { display: flex; gap: 7px; overflow-x: auto; scrollbar-width: none; padding: 2px; }
.chips::-webkit-scrollbar { display: none; }
.chip { flex: none; min-height: 40px; padding: 0 14px; border-radius: 99px; border: 1px solid var(--line); background: var(--paper); box-shadow: var(--lift); font-size: 14px; }
.chip.on { background: var(--brand-soft); border-color: var(--brand); color: var(--brand-ink); font-weight: 650; }

/* ---------- Story ---------- */
.story { max-height: 250px; overflow-y: auto; padding: 4px 16px; }
.story h3 { font: 650 12px var(--sans); color: var(--brand); margin: 12px 0 2px; }
.story p { font: 16px/1.5 var(--serif); margin: 0; padding: 0 0 10px; border-bottom: 1px solid var(--line); }
.story p.bad { color: var(--bad); } .story p.big { font-weight: 700; }

/* ---------- Age Up ---------- */
.age-up { width: 100%; min-height: 66px; border: 1px solid var(--brand-ink); border-radius: var(--r-l); background: var(--brand); color: #fff; font: 700 21px var(--serif); box-shadow: 0 4px 0 var(--brand-ink), 0 8px 18px rgba(60,45,30,.18); }
.age-up:active { transform: translateY(3px); box-shadow: 0 1px 0 var(--brand-ink); }
[data-theme="dark"] .age-up { color: #1b1730; border-color: #cfc6ff; box-shadow: 0 4px 0 #6d60ad; }

/* ---------- Sheet: the area under Age Up ---------- */
.sheet-head { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
.sheet-head h2 { font: 700 18px var(--serif); margin: 0; flex: 1; }
.tiles { display: grid; grid-template-columns: repeat(2, 1fr); gap: 9px; }
.tiles.four { grid-template-columns: repeat(4, 1fr); }
.tile { min-height: 84px; background: var(--paper); border: 1px solid var(--line); border-radius: var(--r-m); box-shadow: var(--lift); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; font-size: 14px; font-weight: 600; padding: 8px 4px; text-align: center; }
.tile:active, .opt:active, .chip:active { transform: translateY(1px); box-shadow: var(--press); }
.tile .ic { font-size: 26px; line-height: 1.1; } .tile small { font-weight: 400; color: var(--ink-2); font-size: 12px; }

/* ---------- Rows: key/value and list cards ---------- */
.kv { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 11px 0; border-bottom: 1px solid var(--line); }
.kv:last-child { border-bottom: 0; } .kv b { font-weight: 650; text-align: right; }
.grade { font: 700 26px/1 var(--serif); width: 50px; height: 50px; display: grid; place-items: center; background: var(--paper-2); border: 1px solid var(--line); border-radius: var(--r-s); }

/* ---------- Popup: one component for every choice in the game ---------- */
.scrim { position: fixed; inset: 0; background: rgba(35,28,40,.55); display: grid; place-items: center; padding: 16px; z-index: 50; }
.popup { width: 100%; max-width: 440px; max-height: 86vh; overflow-y: auto; background: var(--paper); border-radius: var(--r-l); padding: 18px; box-shadow: 0 20px 60px rgba(20,14,30,.4); }
.popup h2 { font: 700 20px/1.3 var(--serif); margin: 0 0 6px; } .popup > p { margin: 0 0 12px; color: var(--ink-2); }
.opts { display: grid; gap: 8px; }
.opt { width: 100%; text-align: left; background: var(--paper-2); border: 1px solid var(--line); border-radius: var(--r-m); box-shadow: var(--lift); padding: 11px 13px; min-height: 52px; }
.opt b { display: block; font: 650 16px/1.35 var(--serif); } .opt small { color: var(--ink-2); font-size: 13px; }
.opt:disabled { opacity: .6; cursor: not-allowed; box-shadow: none; }
.fx { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; }
.fx span { font-size: 12px; padding: 2px 8px; border-radius: 99px; background: var(--good-soft); color: var(--good); }
.fx span.cost { background: var(--warn-soft); color: var(--warn); } .fx span.down { background: var(--bad-soft); color: var(--bad); }
.close { background: none; border: 0; min-height: 44px; color: var(--brand); font-weight: 600; margin-top: 6px; padding: 0 6px; }

/* ---------- Navigation ---------- */
.nav { position: fixed; left: 0; right: 0; bottom: 0; z-index: 20; display: flex; gap: 4px; background: var(--paper); border-top: 1px solid var(--line); padding: 6px 8px calc(6px + env(safe-area-inset-bottom)); box-shadow: 0 -4px 14px rgba(60,45,30,.08); }
.nav button { flex: 1; min-width: 0; min-height: 54px; border: 1px solid transparent; border-radius: var(--r-s); background: none; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 12px; gap: 1px; color: var(--ink-2); }
.nav .ic { font-size: 21px; line-height: 1.2; }
.nav button.on { background: var(--brand-soft); color: var(--brand-ink); font-weight: 650; }
/* ---------- Building blocks used by the older screens ---------- */
h1, h2, h3 { margin: 0 0 8px; }
.card { background: var(--paper); border: 1px solid var(--line); border-radius: var(--r-m); box-shadow: var(--lift); padding: 14px; margin-bottom: 10px; }
.card h2 { font: 700 17px/1.3 var(--serif); }
.muted { color: var(--ink-2); } .small { font-size: 13px; } .center { text-align: center; } .pad { padding: 0 4px; }
.warn { color: var(--warn); } .debt { color: var(--bad); } .dirty { color: var(--crime); } .gain { color: var(--good); }
.kv > .muted { flex: none; } .kv > span:last-child { text-align: right; }
.row { display: flex; gap: 8px; align-items: center; justify-content: space-between; margin-top: 10px; }
.row.wrap { flex-wrap: wrap; justify-content: flex-start; }
.card button, .content > button, .start-screen button, .btn { background: var(--paper-2); border: 1px solid var(--line); border-radius: var(--r-s); padding: 9px 14px; min-height: 44px; font-size: 14px; font-weight: 600; box-shadow: var(--lift); }
.btn-primary, .card .btn-primary, .start-screen .btn-primary { background: var(--brand); border-color: var(--brand-ink); color: #fff; }
[data-theme="dark"] .btn-primary { color: #1b1730; }
.start-screen button.big { width: 100%; padding: 14px; font-size: 17px; }
.card button.danger { color: var(--bad); border-color: var(--bad); }
.card .link-btn, .link-btn { background: none; border: 0; box-shadow: none; color: var(--brand); min-height: 44px; padding: 6px 0; }
button:disabled { opacity: .6; cursor: not-allowed; }
.item { display: flex; align-items: center; gap: 10px; padding: 11px 0; border-bottom: 1px solid var(--line); }
.item:last-child { border-bottom: 0; } .item-info { flex: 1; min-width: 0; } .item-title { font: 650 16px/1.35 var(--serif); }
.done { font-style: italic; white-space: nowrap; }
.chip-row { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 8px; }
.card .chip { background: var(--paper); border-radius: 99px; font-weight: 400; }
.card .chip-on, .chip-on { background: var(--brand-soft); border-color: var(--brand); color: var(--brand-ink); font-weight: 650; }
.statline { padding: 5px 0; } .statline-label { display: flex; justify-content: space-between; font-size: 13px; color: var(--ink-2); margin-bottom: 3px; }
.fill-good { --c: var(--good); } .fill-mid { --c: var(--s-happiness); } .fill-bad { --c: var(--bad); }
input, select { width: 100%; background: var(--paper); color: var(--ink); border: 1px solid var(--line); border-radius: var(--r-s); padding: 11px; font-size: 16px; margin-top: 4px; }
.form label { display: block; margin-bottom: 12px; color: var(--ink-2); font-size: 14px; }
.start-screen { max-width: 520px; margin: 0 auto; padding: 34px 16px; display: grid; gap: 12px; }
.title { font: 700 40px/1.1 var(--serif); text-align: center; color: var(--brand); }
.tagline { text-align: center; color: var(--ink-2); font: 17px/1.5 var(--serif); margin: 0 0 14px; }
.start-buttons { display: grid; gap: 10px; } .epitaph { font: italic 17px/1.5 var(--serif); color: var(--brand); }
.person { display: flex; gap: 12px; align-items: center; width: 100%; text-align: left; padding: 10px; margin-top: 8px; background: var(--paper-2); border: 1px solid var(--line); border-radius: var(--r-m); min-height: 64px; }
.person .avatar { width: 46px; height: 46px; } .person-info { flex: 1; min-width: 0; } .person.deceased { opacity: .55; }
.this-year .tip { padding: 5px 0 5px 10px; border-left: 3px solid var(--brand); margin: 5px 0; font-size: 14px; }
.school-grade { display: flex; align-items: center; gap: 14px; padding: 10px 0; } .school-grade > div { flex: 1; }
.grade-letter { width: 60px; height: 60px; flex: none; display: grid; place-items: center; font: 700 30px var(--serif); background: var(--paper-2); border: 1px solid var(--line); border-radius: var(--r-s); }
.grade-A, .grade-B { color: var(--good); } .grade-C { color: var(--warn); } .grade-D, .grade-F { color: var(--bad); }
.result-text { font: 17px/1.5 var(--serif); color: var(--ink) !important; }
.lock { color: var(--bad) !important; } .popup .fx { margin: 6px 0; }
.age-hint { text-align: center; margin: 12px 0 0; }
.stats.nine { grid-template-columns: repeat(5, 1fr); } .stats.nine .stat { padding: 6px; }
.popup:focus { outline: none; }
.stat .d { font-size: 12px; font-weight: 700; margin-left: 4px; } .d.up { color: var(--good); } .d.dn { color: var(--bad); }
.stats-btn { background: none; border: 0; color: var(--brand); font-weight: 600; min-height: 44px; padding: 0 4px; }
.pillrow { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.subtabs { margin-bottom: 12px; }
.prison-tag { color: var(--bad); font-weight: 650; }
.crime-view { position: fixed; inset: 0; z-index: 30; display: flex; flex-direction: column; background: var(--bg); }
.crime-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 6px 10px; background: var(--crime-soft); border-bottom: 1px solid var(--crime); }
.crime-bar button { min-height: 44px; border-radius: var(--r-s); border: 1px solid var(--crime); background: var(--paper); padding: 6px 12px; }
#crime-frame { flex: 1; width: 100%; border: 0; }
[data-text="large"] { font-size: 17px; } [data-text="large"] .story p { font-size: 18px; } [data-text="large"] .opt small, [data-text="large"] .small { font-size: 15px; }

/* ---------- Desktop: keep this block after every base rule ---------- */
@media (min-width: 1000px) {
  .app { max-width: 1320px; grid-template-columns: 190px minmax(0, 1.25fr) minmax(0, 1fr); padding: 14px; align-items: start; }
  .nav { position: sticky; top: 14px; bottom: auto; flex-direction: column; border: 0; background: none; padding: 0; box-shadow: none; }
  .nav button { flex: none; flex-direction: row; justify-content: flex-start; gap: 12px; min-height: 48px; padding: 0 14px; font-size: 14px; }
  .sheet { position: sticky; top: 14px; max-height: calc(100vh - 28px); overflow-y: auto; }
}
@media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
~~~~

## Step 1.29: Edit `index.html`, line 7

FIND (starts at line 7):

~~~~html
  <link rel="stylesheet" href="css/style.css" />
~~~~

REPLACE WITH:

~~~~html
  <link rel="stylesheet" href="css/theme.css" />
~~~~

## Step 1.30: Edit `index.html`, line 14

FIND (starts at line 14):

~~~~html
  <script src="js/data.js"></script>
~~~~

REPLACE WITH:

~~~~html
  <script src="js/data.js"></script>
  <script src="js/popups.js"></script>
  <script src="js/avatar.js"></script>
~~~~

## Step 1.31: Delete `css/style.css`

```bash
git rm -q css/style.css
```

## Verify

Run from the repository root. Every line must say `OK`, and there must be no `FAIL`.

```bash
python3 docs/build/tools/verify.py 1
```

If a file is reported as different, go back to the step that wrote it and compare. Do not "fix" the code in another way.

## Look at it

- Start a life at phone width. Age Up is visible without scrolling.
- Tap Study, pick an option, read the result card, press Continue. You are back in Study with one less left.
- Widen the window past 1000 pixels: three columns.

## Commit

```bash
git add -A && git commit -m "Build phase 1: new home screen, hubs and popups"
```
