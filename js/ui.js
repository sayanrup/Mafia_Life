/* ============================================================
   SECOND CHANCE - screens
   The home column (identity, stats, story, Age Up) never goes away.
   The sheet below it (beside it on desktop) shows one screen of the
   current hub. Each hub is a button in the bottom bar.
   ============================================================ */

let TAB = 'life';
let START_MODE = 'menu'; // menu | custom
let LOG_EXPANDED = false;
let LOG_FILTER = 'all';
let LAST_STATS = null; // stats before the last Age Up, for the +/- marks

const TABS = [
  { id: 'life', label: 'Life', order: 10 },
  { id: 'legacy', label: 'Legacy', order: 12 },
  { id: 'people', label: 'People', order: 30 },
  { id: 'career', label: 'Career', order: 40 },
  { id: 'more', label: 'Everything', order: 90 },
  { id: 'settings', label: 'Settings', order: 95 }
];

// Bottom bar. `tabs` lists the screens of a hub in order. The first keys are
// always the same; the other slots are the player's own (js/shell.js).
const HUBS = [
  { id: 'life', label: 'Home', icon: '⚡', tabs: ['life', 'hobbies', 'lifestyle', 'legacy'] },
  { id: 'people', label: 'People', icon: '👪', tabs: ['people', 'love', 'tree', 'pets'] },
  { id: 'work', label: 'Work', icon: '💼', tabs: ['career', 'hustles', 'business', 'boardroom', 'corporate', 'sport', 'fame', 'school'] },
  { id: 'money', label: 'Money', icon: '💰', tabs: ['money', 'bank', 'invest', 'property', 'estate'] },
  { id: 'shop', label: 'Shop', icon: '🛒', tabs: ['mall', 'garage', 'travel'] },
  { id: 'fortune', label: 'Fortune', icon: '👑', tabs: ['crown', 'house', 'giving', 'office'] },
  { id: 'law', label: 'Law', icon: '⚖️', tabs: ['inside', 'law', 'heirs', 'streets', 'crime'] },
  { id: 'more', label: 'More', icon: '☰', tabs: ['more', 'settings'] }
];
const TAB_ICONS = { life: '⚡', hobbies: '🎨', lifestyle: '🥗', heirs: '📜', legacy: '🏆', people: '❤️', school: '🎓', career: '💼', hustles: '🚀', business: '🏢', boardroom: '🪑', corporate: '🏙️', money: '💵', bank: '🏦', invest: '📈', inside: '⛓️', streets: '🌃', crown: '🏰', sport: '🏅', fame: '🌟', travel: '✈️', love: '💘', mall: '🛒', garage: '🚗', pets: '🐾', house: '👑', giving: '🕊️', office: '🏛️', tree: '🌳', property: '🏠', estate: '🏗️', law: '⚖️', crime: '🕶️', settings: '⚙️', more: '🧰' };
const EVERYTHING_GROUPS = [
  ['Life and legacy', '#d9a93f', ['life', 'legacy', 'people', 'love', 'tree', 'pets', 'hobbies', 'lifestyle']],
  ['Work and school', '#5f93cc', ['career', 'hustles', 'business', 'boardroom', 'corporate', 'sport', 'fame', 'school']],
  ['Money and assets', '#4fa67f', ['money', 'bank', 'invest', 'property', 'estate']],
  ['Things', '#c97bb0', ['mall', 'garage', 'travel']],
  ['Fortune', '#d17c93', ['crown', 'house', 'giving', 'office']],
  ['Law and streets', '#cf6b4a', ['inside', 'streets', 'law', 'heirs', 'crime']],
  ['Game', '#9280c9', ['settings']]
];

// Which log tags each filter chip shows.
const LOG_FILTERS = {
  all: { label: 'All', icon: '', tags: null },
  important: { label: 'Important', icon: '⭐', tags: ['milestone', 'death', 'event', 'crime', 'love'] },
  money: { label: 'Money', icon: '💵', tags: ['money'] },
  people: { label: 'People', icon: '❤️', tags: ['social', 'love', 'family', 'death'] },
  health: { label: 'Health', icon: '🩺', tags: ['health'] },
  work: { label: 'Work', icon: '💼', tags: ['career', 'school', 'sport'] }
};

function render() {
  const app = document.getElementById('app');
  const wasOpen = !!document.getElementById('popup-root');
  for (const id of ['modal-root', 'popup-root', 'banner-root']) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }
  applySettings();
  document.documentElement.classList.remove('has-pin');
  if (!G) { POPUP = null; app.innerHTML = renderStart(); return; }
  if (!G.person.alive) { POPUP = null; app.innerHTML = renderDeath(); window.scrollTo(0, 0); return; }

  if (TAB === 'crime') {
    if (!crimeTabAvailable()) TAB = 'life';
    else {
      // Keep the iframe alive across re-renders; only refresh the strip.
      if (!document.getElementById('crime-frame')) app.innerHTML = renderCrimeView();
      updateCrimeBar();
      return;
    }
  }

  const y = window.scrollY;
  const oldStory = document.querySelector('.story');
  const storyY = oldStory ? oldStory.scrollTop : null;
  const oldSheet = document.querySelector('.sheet-scroll');
  const sheetY = oldSheet && oldSheet.dataset.tab === TAB ? oldSheet.scrollTop : 0;
  const body = renderTab(); // may correct TAB, so it runs before the nav
  const all = TAB === 'more';
  const size = all ? 'full everything' : SETTINGS.sheet === 'full' ? 'full' : SETTINGS.sheet === 'tall' ? 'tall' : '';
  document.documentElement.classList.toggle('has-pin', !!SETTINGS.pinStats);
  app.innerHTML = `${SETTINGS.pinStats ? renderPinnedBar() : ''}<div class="app">
    ${renderNav()}
    <main class="col-main">${renderTopBar()}${renderStory()}${renderAgeUp()}</main>
    <section class="panel sheet ${size}" aria-label="${sheetTitle()}"><div class="sheet-head"><h2>${sheetTitle()}</h2>
      <button class="mini hide" onclick="uiSheet('full')" aria-label="Full screen">${SETTINGS.sheet === 'full' ? '⤡' : '⤢'}</button>
      <button class="mini size hide" onclick="uiSheet('tall')" aria-label="Sheet size">⇕ ${SETTINGS.sheet === 'tall' ? 'Tall' : 'Normal'}</button>
      <button class="mini hide" onclick="uiBack()">‹ Back</button><button class="round" onclick="uiCloseSheet()" aria-label="Close">✕</button></div>
      ${renderSubtabs()}<div class="sheet-scroll" data-tab="${TAB}"><div class="content">${body}</div></div></section>
  </div>`;
  window.scrollTo(0, y);
  const story = document.querySelector('.story');
  if (story) story.scrollTop = storyY === null ? story.scrollHeight : storyY;
  document.querySelector('.sheet-scroll').scrollTop = sheetY;
  // Keep the open tab in sight when the row is wider than the phone.
  const row = document.querySelector('.subtabs');
  const now = row && row.querySelector('.on');
  if (now && now.offsetLeft + now.offsetWidth > row.offsetLeft + row.clientWidth) row.scrollLeft = now.offsetLeft - row.offsetLeft - 40;
  celebrateNew();
  if (G.pendingEvent) document.body.insertAdjacentHTML('beforeend', renderEventModal());
  else if (G.banner) document.body.insertAdjacentHTML('beforeend', renderBanner());
  else {
    if (G.nextPopup && !POPUP) { POPUP = G.nextPopup; G.nextPopup = null; }
    if (POPUP) document.body.insertAdjacentHTML('beforeend', renderPopup());
  }
  managePopupFocus(wasOpen);
}

/* ---------------- Settings kept outside the save ---------------- */

const SETTINGS_KEY = 'secondchance_settings';
function loadSettings() {
  try { return Object.assign({ theme: 'light', text: 'normal', sound: 'off', guide: 'on' }, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch (e) { return { theme: 'light', text: 'normal' }; }
}
let SETTINGS = loadSettings();
function applySettings() {
  const dark = SETTINGS.theme === 'dark' || (SETTINGS.theme === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.dataset.text = SETTINGS.text;
  document.documentElement.dataset.bar = SETTINGS.bar || 'two';
}
function uiSetting(key, value) {
  SETTINGS[key] = value;
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(SETTINGS)); } catch (e) { /* storage unavailable */ }
  render();
}

/* ---------------- Start screen ---------------- */

function renderStart() {
  if (START_MODE === 'custom') return renderCustomLife();
  return `
    <div class="start-screen">
      <h1 class="title">${GAME_TITLE}</h1>
      <p class="strap">A life, year by year</p>
      <p class="tagline">One life. Every choice counts.<br>Then your children pick up where you left off.</p>
      <div class="start-buttons">
        ${hasSave() ? '<button class="btn-primary" onclick="uiContinue()">Continue</button>' : ''}
        <button class="${hasSave() ? '' : 'btn-primary'}" onclick="uiShowCustom()">Create a new life</button>
        <button onclick="uiStartRandom()">Start a random life</button>
      </div>
      <p class="strap" style="margin-top:22px">Be born. Live. Leave something.</p>
    </div>
  `;
}

// What has been picked so far on the creation screen. '' means random.
let MAKE = null;
function makeDefaults() { return { level: 'normal', first: '', last: '', gender: pick(['female', 'male', 'nonbinary']), city: '', bg: '', look: randomLook() }; }
function segRow(key, n, opts, value) {
  return `<div class="segs" style="--n:${n}">${opts.map(([v, l, extra]) => `<button type="button" class="seg ${String(value) === String(v) ? 'on' : ''}" onclick="uiMake('${key}','${v}')">${extra || ''}${l}</button>`).join('')}</div>`;
}
function renderCustomLife() {
  if (!MAKE) MAKE = makeDefaults();
  const m = MAKE;
  const sw = c => `<i class="sw" style="background:${c}"></i>`;
  const opt = (v, l) => `<option value="${v}" ${m.city === v ? 'selected' : ''}>${l}</option>`;
  return `
    <div class="start-screen make">
      <section class="panel hero"><h1 class="title">${GAME_TITLE}</h1><p class="strap" style="margin-bottom:14px">Begin a new life</p><div class="avatar face-big">${renderAvatar(m.look, 25)}</div></section>
      <p class="ask">Who will you be?</p>
      <div class="card form">
        <label class="lbl" for="cl-first">First name</label><input id="cl-first" maxlength="20" placeholder="Leave empty for a surprise" value="${esc(m.first)}" oninput="MAKE.first=this.value" />
        <label class="lbl" for="cl-last">Last name</label><input id="cl-last" maxlength="20" placeholder="Leave empty for a surprise" value="${esc(m.last)}" oninput="MAKE.last=this.value" />
        <div class="row"><button type="button" style="width:100%" onclick="uiMakeName()">${px('🎲')} Random name</button></div>
        <span class="lbl">Gender</span>${segRow('gender', 3, [['male', 'Male', px('♂️')], ['female', 'Female', px('♀️')], ['nonbinary', 'Non-binary', px('⚧️')]], m.gender)}
        <span class="lbl">Skin</span>${segRow('skin', 3, SKIN_TONES.map((c, i) => [i, SKIN_NAMES[i], sw(c)]), m.look.skin)}
        <span class="lbl">Hair colour</span>${segRow('hair', 4, HAIR_COLORS.map((c, i) => [i, HAIR_NAMES[i], sw(c)]), m.look.hair)}
        <span class="lbl">Hair style</span>${segRow('style', 3, STYLE_NAMES.map((n, i) => [i, n]), m.look.style)}
        <label class="lbl" for="cl-city">Hometown</label><select id="cl-city" onchange="MAKE.city=this.value">${opt('', 'Anywhere')}${CITIES.map(c => opt(c, c)).join('')}</select>
        <span class="lbl">Family</span>${segRow('bg', 2, [['', 'Leave it to luck', px('🎲')]].concat(Object.entries(BACKGROUNDS).map(([k, b]) => [k, b.label])), m.bg)}
        <span class="lbl">Difficulty</span>${segRow('level', 3, Object.entries(LEVELS).map(([k, x]) => [k, x.label, px(x.icon)]), m.level)}<p class="small muted" style="margin:8px 0 0">${LEVELS[m.level].desc}</p>
      </div>
      <button class="big btn-primary" onclick="uiStartCustom()">Be born</button>
      <button class="link-btn" onclick="uiMakeRandom()">Randomise everything</button>
      <button class="link-btn" onclick="uiBackToMenu()">Back</button>
    </div>
  `;
}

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

const STAT_ICONS = { health: '❤️', happiness: '😊', smarts: '🧠', looks: '✨', stress: '😤', karma: '💜', creative: '🎨', fitness: '🏃', crime: '🕶️', cash: '💵', heat: '🔥' };
const STAT_SHORT = { health: 'HP', happiness: 'Joy', fitness: 'Fit' };
function shortMoney(v) {
  const a = Math.abs(v);
  const n = a >= 1e12 ? [a / 1e12, 'T'] : a >= 1e9 ? [a / 1e9, 'B'] : a >= 1e6 ? [a / 1e6, 'M'] : a >= 1e4 ? [a / 1e3, 'k'] : null;
  return n ? `${v < 0 ? '-' : ''}$${n[0] >= 100 ? Math.round(n[0]) : Math.round(n[0] * 10) / 10}${n[1]}` : fmtMoney(v);
}
function statBox(id, label, value, bar, mark) {
  return `<button class="stat" ${actAttr('popup_open', 'stats')} aria-label="${label}"><span class="k">${px(STAT_ICONS[id])}${label}</span><span class="v">${value}${mark || ''}</span>
    <span class="meter" style="display:block"><i style="width:${clamp(bar, 0, 100)}%;--c:var(--s-${id === 'heat' ? 'stress' : id === 'cash' ? 'happiness' : id})"></i></span></button>`;
}
function statTile(id) {
  const p = G.person;
  if (id === 'cash') return statBox('cash', '$', shortMoney(p.money), p.money > 0 ? Math.log10(p.money + 1) * 14 : 0);
  if (id === 'heat') return statBox('heat', 'Heat', Math.round(p.law.heat), p.law.heat);
  const v = Math.round(p.stats[id]);
  const before = LAST_STATS && LAST_STATS[id] !== undefined ? v - Math.round(LAST_STATS[id]) : 0;
  const good = id === 'stress' ? before < 0 : before > 0;
  return statBox(id, STAT_SHORT[id] || STAT_META[id][0], v, v, before ? `<span class="d ${good ? 'up' : 'dn'}">${before > 0 ? '+' : ''}${before}</span>` : '');
}
function renderPinnedBar() {
  const p = G.person;
  return `<div class="pinned-bar">${['health', 'happiness', 'smarts', 'looks', 'stress'].map(id => `<span>${px(STAT_ICONS[id])}${Math.round(p.stats[id])}</span>`).join('')}<span>${px('💵')}${shortMoney(p.money)}</span></div>`;
}

function renderTopBar() {
  const p = G.person;
  const stats = ['health', 'happiness', 'smarts', 'looks', 'cash', 'karma', 'stress', 'creative', 'fitness'];
  if (p.law && p.law.heat > 0) stats.push('heat');
  if (p.stats.crime > 0) stats.push('crime');
  const pills = [['', '📍', p.city]].concat((p.traits || []).slice(-2).map(id => ['', TRAITS[id].icon, TRAITS[id].label]));
  if (p.prison) pills.push(['bad', '⛓️', `In prison, ${p.prison.yearsLeft} year${p.prison.yearsLeft > 1 ? 's' : ''} left`]);
  if (p.debt > 0) pills.push(['bad', '💸', `Debt ${shortMoney(p.debt)}`]);
  if (p.crime.state && p.crime.state.player.cash.dirty > 0) pills.push(['warn', '🧺', `Dirty ${shortMoney(p.crime.state.player.cash.dirty)}`]);
  const ill = p.medical ? p.medical.conditions.filter(c => c.known && !c.treated).length : 0;
  if (ill) pills.push(['warn', '🩺', `${ill} health condition${ill > 1 ? 's' : ''}`]);
  const doing = p.prison ? ['⛓️', 'In prison', 'law'] : p.job ? ['💼', jobTitle(p.job), 'career'] : p.education.enrolled ? ['🎓', `In school, grade ${gradeLetter(p.education.grades)}`, 'school']
    : royalTitle(G) && p.age >= 18 && !p.job ? ['👑', royalTitle(G), 'crown'] : sportTitle(G) ? [SPORTS[p.sport.id][1], sportTitle(G), 'sport'] : p.retired ? ['🌴', 'Retired', 'career'] : p.age >= 16 ? ['🔎', 'Looking for work', 'career'] : ['🍼', p.age < 5 ? 'Growing up' : 'Being a child', 'life'];
  const size = SETTINGS.stats || 'full';
  return `<section class="panel who-panel"><div class="who"><div class="avatar">${renderAvatar(p.look, p.age)}</div>
      <div class="who-text"><h1>${esc(p.first)} ${esc(p.last)}</h1><div class="sub caps">${G.year} &middot; ${stageFor(p.age).label}${G.generation > 1 ? ` &middot; Gen ${G.generation}` : ''}</div>
      <div class="sub">${SKIN_NAMES[p.look.skin]} skin &middot; ${HAIR_NAMES[p.look.hair]} hair</div>
      <button class="who-pill" ${actAttr('goto', doing[2])}>${px(doing[0])}<span>${esc(doing[1])}</span></button></div>
      <div class="age-badge">${p.age}<small>years</small></div>
      <div class="who-tools"><button class="sq" onclick="uiTextSize(1)" aria-label="Bigger text">A+</button><button class="sq" onclick="uiTextSize(-1)" aria-label="Smaller text">A&minus;</button></div></div>
    <div class="det-row"><button class="det" ${actAttr('popup_open', 'stats')}>Details &#9662;</button>
      <button class="mini wide" onclick="uiStatSize()">⇕ ${{ full: 'Full', compact: 'Small', bars: 'Bars' }[size]}</button>
      <button class="mini ${SETTINGS.pinStats ? 'on' : ''}" onclick="uiSetting('pinStats', ${!SETTINGS.pinStats})" aria-label="Keep stats in view">${px('📌')}</button></div>
    <div class="stats ${size}">${stats.map(statTile).join('')}</div>
    <button class="pills" ${actAttr('popup_open', 'traits')} aria-label="What you are like">${pills.map(x => `<span class="pill ${x[0]}">${px(x[1])}${esc(x[2])}</span>`).join('')}</button></section>`;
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
    `<button class="chip ${LOG_FILTER === id ? 'on' : ''}" onclick="uiLogFilter('${id}')">${px(f.icon)}${f.label}</button>`).join('')}</div>
    <div class="story-wrap ${SETTINGS.story === 'tall' ? 'tall' : ''}"><section class="panel story" aria-label="Your story" tabindex="0">${renderLog()}</section>
      <button class="sq grip" onclick="uiSetting('story', '${SETTINGS.story === 'tall' ? '' : 'tall'}')" aria-label="Story size">⇕</button>
      <button class="sq auto ${AUTO ? 'on' : ''}" onclick="uiAutoplay()" aria-label="${AUTO ? 'Stop' : 'Age up on its own until something happens'}">${AUTO ? '❚❚' : '▸▸'}</button></div>`;
}

// Oldest first, newest at the bottom, like turning pages.
function renderLog() {
  const tags = (LOG_FILTERS[LOG_FILTER] || LOG_FILTERS.all).tags;
  const list = G.log.filter(e => !tags || tags.includes(e.tag));
  const shown = LOG_EXPANDED ? list : list.slice(-24);
  const bad = e => e.tag === 'death' || /\b(died|fired|arrested|sentenced|lost|stole|caught|divorce|went under|collapsed)\b/i.test(e.text);
  const more = list.length > 24 ? `<button class="link-btn" onclick="uiToggleLog()">${LOG_EXPANDED ? 'Show less' : `Show all ${list.length} entries`}</button>` : '';
  return more + (shown.map(e => `<div class="entry ${bad(e) ? 'bad' : ''} ${e.tag === 'milestone' ? 'big' : ''}"><h3>Age ${e.age}</h3><p>${px(iconFor(e.text, TAG_ICONS[e.tag]))} ${esc(e.text)}</p></div>`).join('') || '<div class="entry"><p class="muted">Nothing here yet.</p></div>');
}

function renderAgeUp() {
  return `<div class="age-row"><button class="age-up age-btn" onclick="uiAgeUp()">Age Up &rarr;</button>${renderGuide()}</div>`;
}

/* ---------------- Hubs and navigation ---------------- */

function crimeTabAvailable() {
  return G && G.person.alive && G.person.crime.career && !G.person.prison;
}

// Every screen that can be opened right now.
function navTabs() {
  const tabs = TABS.slice();
  for (const t of EXTRA_TABS) {
    if (!t.show || t.show(G)) tabs.push(t);
  }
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
  const hubs = visibleHubs();
  const keys = hubs.filter(h => h.id !== 'more').map(h => `<button class="nav-btn slot ${hub.id === h.id ? 'on active' : ''}" onclick="uiHub('${h.id}')">${px(h.icon)}<span class="nav-label">${h.label}</span></button>`);
  for (const t of pinnedTabs()) keys.push(`<button class="slot pinned ${TAB === t.id ? 'on' : ''}" data-pin="${t.id}" onclick="uiTab('${t.id}')" aria-label="${t.label}">${px(TAB_ICONS[t.id])}<span class="nav-label">${t.label}</span></button>`);
  while (keys.length < BAR_SLOTS) keys.push(`<button class="slot empty" ${actAttr('popup_open', 'pin_pick')} aria-label="Pin a screen here">+</button>`);
  const slots = keys.slice(0, BAR_SLOTS).map((k, i) => i >= 6 ? k.replace('class="', 'class="second ') : k).join('');
  return `<nav class="nav bottom-nav" aria-label="Main"><button class="fold" onclick="uiSetting('bar', '${SETTINGS.bar === 'one' ? 'two' : 'one'}')" aria-label="${SETTINGS.bar === 'one' ? 'Show' : 'Hide'} the second row">${SETTINGS.bar === 'one' ? '⌃' : '⌄'}</button>
    <div class="bar">${slots}<button class="nav-btn more ${hub.id === 'more' ? 'on active' : ''}" onclick="uiHub('more')"><span class="ham" aria-hidden="true">☰</span><span class="nav-label">More</span></button></div></nav>`;
}

function renderSubtabs() {
  if (TAB === 'more' || TAB === 'settings') return '';
  const open = navTabs();
  const list = currentHub().tabs.filter(id => id !== 'hustles').map(id => open.find(t => t.id === id) || (TAB_NEEDS[id] && { id, label: TAB_NEEDS[id][0], locked: true })).filter(Boolean).sort((a, b) => !!a.locked - !!b.locked);
  if (list.length < 2) return '';
  return `<div class="chips subtabs">${list.map(t => t.locked ? `<button class="chip shut" ${actAttr('popup_open', 'tab_locked', t.id)}>${px('🔒')}${t.label}</button>` : `<button class="chip ${TAB === t.id || (TAB === 'hustles' && t.id === 'career') ? 'on' : ''}" onclick="uiTab('${t.id}')">${px(TAB_ICONS[t.id])}${t.label}</button>`).join('')}</div>`;
}

function renderBanner() {
  return `<div class="scrim" id="banner-root"><div class="popup banner" tabindex="-1" role="dialog" aria-modal="true" aria-label="What happened">
    ${G.banner.title ? `<div class="pop-head"><h2>${px(iconFor(G.banner.title + ' ' + G.banner.text, '✨'))} ${esc(G.banner.title)}</h2></div>` : ''}<p class="result-text">${esc(G.banner.text)}</p>
    <button class="close" onclick="uiDismissBanner()">Continue &rarr;</button></div></div>`;
}

function renderTab() {
  switch (TAB) {
    case 'people': return renderPeople();
    case 'career': return renderCareer();
    case 'more': return renderEverything();
    case 'legacy': return renderLegacyTab();
    case 'settings': return renderSettings();
    case 'life': return renderLife();
    default: {
      const extra = EXTRA_TABS.find(t => t.id === TAB && (!t.show || t.show(G)));
      if (extra) return extra.render();
      TAB = 'life';
      return renderLife();
    }
  }
}

function renderEverything() {
  const open = navTabs();
  const pins = SETTINGS.pins || [];
  return `<p class="small muted" style="margin:0 4px 20px">Hold a tile for a second to pin it to your bar. Hold it again to take it off.${pins.length ? ` <button class="mini" onclick="uiSetting('pins', [])">↺ Reset bar</button>` : ''}</p>` + EVERYTHING_GROUPS.map(([title, color, ids]) => {
    const list = ids.map(id => open.find(t => t.id === id) || (TAB_NEEDS[id] && { id, label: TAB_NEEDS[id][0], locked: true })).filter(Boolean);
    return `<p class="eyebrow"><i class="dot" style="background:${color}"></i>${title}</p><div class="tiles four">${list.map(t => t.locked ? `<button class="tile shut" ${actAttr('popup_open', 'tab_locked', t.id)} aria-label="${t.label}, locked">${px(TAB_ICONS[t.id] || '🔸', 'lg')}${t.label}<small>${px('🔒')}</small></button>` :
      `<button class="tile" data-pin="${t.id}" onclick="uiTab('${t.id}')">${px(TAB_ICONS[t.id] || '🔸', 'lg')}${t.label}${pins.includes(t.id) ? '<small>●</small>' : ''}</button>`).join('')}</div>`;
  }).join('');
}

function renderLegacyTab() {
  const line = G.lineage.length ? G.lineage.map(l => `
    <div class="item"><div class="item-info"><div class="item-title">${esc(l.name)}</div>
    <div class="muted small">${l.born}&ndash;${l.died}, died at ${l.age} (${l.cause}). ${l.job}. Net worth ${fmtMoney(l.netWorth)}</div></div></div>`).join('') : '<div class="muted">You are the first of your line.</div>';
  return `${renderLegacyCard()}<div class="card"><h2>Family line</h2>${line}</div>`;
}

/* ---------------- Life screen ---------------- */

function statusLines() {
  const p = G.person;
  const e = p.education;
  const partner = partnerOf(G);
  let edu = EDUCATION_LABELS[e.level];
  if (e.enrolled === 'primary') edu = `Elementary school (${gradeLetter(e.grades)})`;
  if (e.enrolled === 'high') edu = `High school (${gradeLetter(e.grades)})`;
  if (e.enrolled === 'college') {
    const m = MAJORS.find(x => x.id === e.major);
    edu = `${e.program ? POSTGRAD_BY_ID[e.program].label : `College, ${m ? m.label : ''}`}, year ${e.collegeYears + 1} (${gradeLetter(e.grades)})`;
  } else if (e.level === 'college' && e.major) {
    const m = MAJORS.find(x => x.id === e.major);
    edu = `Degree in ${m ? m.label : 'General Studies'}`;
  }
  const work = p.job ? `${jobTitle(p.job)} (${fmtMoney(jobSalary(p.job))}/yr)` : p.retired ? `Retired (pension ${fmtMoney(p.pension)}/yr)` : p.age >= 16 ? 'Unemployed' : 'Too young to work';
  const home = p.age < 18 ? 'Living with family' : p.housing === 'owned' ? 'In your own home' : p.housing === 'renting' ? `Renting (${fmtMoney(rentCost(G))}/yr)` : 'Living with parents';
  const love = partner ? `${roleLabel(partner)}: ${esc(partner.first)}` : 'Single';
  const lines = [['Education', edu], ['Work', work], ['Home', p.prison ? 'Prison cell' : home], ['Love', love]];
  if (p.crime.career && p.crime.state) lines.push(['Crime', `${p.crime.state.player.rank} &middot; ${p.crime.monthsLeft}/${MONTHS_PER_YEAR} months left`]);
  if (p.crime.record > 0) lines.push(['Record', `${p.crime.record} offense${p.crime.record > 1 ? 's' : ''}`]);
  if (p.flags.iqKnown) lines.push(['IQ', `${p.iq} (${learningLabel(p.iq)}; above ${smartsComfort(p.iq)} Smarts fades slowly)`]);
  for (const fn of STATUS_LINES) {
    const line = fn(G);
    if (line) lines.push(line);
  }
  return lines;
}

function groupLimitLabel(group) {
  const cap = groupCap(group);
  return cap ? `${groupUsedCount(G, group)}/${cap} this year` : 'No limit';
}

const GROUP_ICONS = { Baby: '🍼', Study: '📚', Exercise: '💪', 'Mind & Wellbeing': '🧘', Socialise: '🧑‍🤝‍🧑', 'Self-Care': '🩺', Chores: '🧹', Leisure: '🌆', Volunteer: '🤝', Mischief: '😈', Crime: '🕶️', Life: '🧭', Legacy: '🏆', 'Prison Life': '⛓️' };

// Tiles other files add to the Life screen: { icon, label, sub(s), show(s), act, args }
const LIFE_TILES = [];

function renderLife() {
  const groups = {};
  for (const a of availableActivities(G)) (groups[a.group] = groups[a.group] || []).push(a);
  const names = Object.keys(groups).sort((a, b) => groupOrder(a) - groupOrder(b));
  const tile = (icon, label, sub, act, args) => `<button class="tile" ${actAttr(act, ...args)}>${px(icon, 'lg')}${label}${sub ? `<small>${sub}</small>` : ''}</button>`;
  const tiles = names.map(g => {
    const cap = groupCap(g);
    const left = cap - groupUsedCount(G, g);
    return tile(GROUP_ICONS[g] || '•', g, cap ? (left > 0 ? `${left}/${cap}` : 'Done') : '', 'popup_open', ['group', g]);
  }).concat(LIFE_TILES.filter(t => !t.show || t.show(G)).map(t => tile(t.icon, t.label, t.sub ? t.sub(G) : '', t.act, t.args || [])))
    .concat(tile('💾', 'Save / Load', '', 'popup_open', ['saves']), G.person.age >= 5 ? tile('📖', 'Journal', '', 'popup_open', ['journal']) : '');
  return `<div class="tiles">${tiles.join('')}</div><div style="height:12px"></div>${typeof renderThisYear === 'function' ? renderThisYear() : ''}`;
}

registerPopup('group', (s, group) => {
  const list = availableActivities(s).filter(a => a.group === group);
  if (!list.length) return null;
  const cap = groupCap(group);
  const left = cap - groupUsedCount(s, group);
  const info = ACTION_GROUPS[group] || {};
  return {
    title: group, icon: GROUP_ICONS[group],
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

const PEOPLE_GROUPS = [
  { label: 'Family', roles: ['mother', 'father', 'sibling'] },
  { label: 'Love', roles: ['spouse', 'partner'] },
  { label: 'Children', roles: ['child'] },
  { label: 'Grandchildren', roles: ['grandchild'] },
  { label: 'Friends', roles: ['friend'] },
  { label: 'Nieces and nephews', roles: ['nibling'] },
  { label: 'Exes', roles: ['ex'] }
];

function renderPersonCard(n) {
  const bond = Math.round(n.closeness);
  const color = `var(--${bond >= 60 ? 'good' : bond >= 30 ? 'warn' : 'bad'})`;
  return `<button class="person ${n.alive ? '' : 'deceased'}" ${n.alive ? actAttr('popup_open', 'person', n.id) : 'disabled'}>
    <span class="avatar">${renderAvatar(lookFor(n), n.age, hashId(n.id) % 6)}</span>
    <span class="person-info"><span class="person-top"><span><span class="item-title">${esc(n.first)} ${esc(n.last)}</span>
      <span class="muted small" style="display:block">${roleLabel(n)} &middot; ${n.alive ? n.age : 'passed away'}${n.job ? ` &middot; ${esc(n.job)}` : ''}</span></span>
      ${n.alive ? `<span class="bond" style="--c:${color}">Bond<b>${bond}%</b></span>` : ''}</span>
      ${n.alive ? `<span class="meter" style="display:block;margin-top:7px"><i style="width:${bond}%;--c:${bond >= 60 ? 'var(--s-health)' : color}"></i></span>` : ''}
      ${typeof personCardExtra === 'function' ? personCardExtra(n) : ''}${n.alive ? '<span class="small muted" style="display:block;margin-top:6px">Tap to open &rarr;</span>' : ''}</span></button>`;
}

function renderPeople() {
  const groups = PEOPLE_GROUPS.map(g => {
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
    title: `<span class="avatar">${renderAvatar(lookFor(n), n.age, hashId(n.id) % 6)}</span>${esc(fullName(n))}`, icon: '',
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

/* ---------------- Settings ---------------- */

function renderSettings() {
  const pickRow = (key, opts) => `<div class="chip-row">${opts.map(([v, l]) => `<button class="chip ${SETTINGS[key] === v ? 'chip-on' : ''}" onclick="uiSetting('${key}','${v}')">${l}</button>`).join('')}</div>`;
  return `
    <div class="card"><h2>Look</h2>${pickRow('theme', [['light', 'Light'], ['dark', 'Dark'], ['auto', 'Match device']])}
      <h2 style="margin-top:14px">Text size</h2>${pickRow('text', [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large']])}
      <h2 style="margin-top:14px">Sound</h2>${pickRow('sound', [['off', 'Off'], ['on', 'On']])}
      <h2 style="margin-top:14px">Hints in a first life</h2>${pickRow('guide', [['on', 'On'], ['off', 'Off']])}</div>
    <div class="card"><h2>Game</h2><div class="muted small">Your life saves automatically after every action.</div>
      <div class="row wrap"><button onclick="uiMainMenu()">Main menu</button><button class="danger" onclick="uiNewLife()">Start a new life</button></div></div>`;
}

/* ---------------- Event popup ---------------- */

function renderEventModal() {
  const ev = G.pendingEvent;
  return `<div class="scrim modal-overlay" id="modal-root"><div class="popup modal" tabindex="-1" role="dialog" aria-modal="true" aria-label="${esc(ev.title)}">
    <div class="pop-head"><h2>${px(iconFor(ev.title + ' ' + ev.text, '✨'))} ${esc(ev.title)}</h2><p>${esc(ev.text)}</p></div>
    <div class="opts choices">${ev.choices.map(c => `<button class="opt" onclick="uiChoose(${c.idx})"><b>${px(iconFor(c.label))} ${esc(c.label)}</b></button>`).join('')}</div>
  </div></div>`;
}

/* ---------------- Death screen ---------------- */

function epitaph(p) {
  const k = p.stats.karma;
  if (k >= 75) return 'Remembered as one of the kindest people anyone knew.';
  if (k <= 25) return 'Not everyone was sad to see them go.';
  if (p.stats.happiness >= 70) return 'Lived a happy, full life.';
  if (p.stats.happiness <= 30) return 'Never quite found peace.';
  return 'Lived a life with ups and downs, like everyone.';
}

function renderDeath() {
  const p = G.person;
  const heirs = heirCandidates(G);
  const kids = G.people.filter(n => n.role === 'child');
  const rows = [
    ['Born', `${p.birthYear} in ${esc(p.city)}`],
    ['Died', `${G.year}, age ${p.age}`],
    ['Cause', p.cause],
    ['Education', EDUCATION_LABELS[p.education.level]],
    ['Last job', p.job ? jobTitle(p.job) : p.retired ? 'Retired' : 'None'],
    ['Net worth', fmtMoney(netWorth(G))],
    ['Children', kids.length]
  ].map(([k, v]) => `<div class="kv"><span class="muted">${k}</span><span>${v}</span></div>`).join('');

  const heirButtons = heirs.length
    ? `<h3>Continue your legacy</h3><div class="muted small">Play on as somebody in the family. Closer relatives inherit more.</div>
       <div class="opts choices" style="margin-top:10px">${heirs.map((h, i) => { const x = inheritance(G, h); return `${i === 5 ? `<details><summary>${heirs.length - 5} more in the family</summary>` : ''}<button class="person" onclick="uiHeir('${h.id}')"><span class="avatar">${renderAvatar(lookFor(h), h.age, hashId(h.id) % 6)}</span><span class="person-info"><span class="item-title">Continue as ${esc(h.first)} (age ${h.age})</span><span class="muted small" style="display:block">${roleLabel(h)}. Inherits about ${shortMoney(x.value - x.tax)}${x.tax ? ` after ${shortMoney(x.tax)} of tax` : ''}.</span></span></button>${i > 4 && i === heirs.length - 1 ? '</details>' : ''}`; }).join('')}</div>`
    : '<div class="muted small">There is nobody left to carry on the name.</div>';

  return `
    <div class="start-screen">
      <div class="avatar face-big">${renderAvatar(p.look, p.age)}</div><h1 class="title">Rest in peace</h1>
      <div class="card">
        <h2>${esc(p.first)} ${esc(p.last)}</h2>
        <p class="epitaph">${epitaph(p)}</p>
        ${rows}
      </div>
      <div class="card">${heirButtons}</div>
      ${renderFuneral()}${renderTimeline()}
      ${typeof renderLegacySummary === 'function' ? renderLegacySummary() : ''}
      <div class="card">
        <div class="row wrap"><button onclick="uiNewLife(true)">Start a new life</button><button onclick="uiToggleLog()">${LOG_EXPANDED ? 'Hide' : 'Read'} your story</button></div>
      </div>
      ${LOG_EXPANDED ? `<div class="card">${renderLog()}</div>` : ''}
    </div>
  `;
}

/* ---------------- Crime ---------------- */

function renderStreetsCard() {
  const p = G.person;
  const c = p.crime;
  if (p.age < 13) return '';
  let body;
  if (c.career && c.state) {
    const cp = c.state.player;
    body = `
      <div class="kv"><span class="muted">Rank</span><span>${cp.rank}</span></div>
      <div class="kv"><span class="muted">Dirty cash</span><span>${fmtMoney(cp.cash.dirty)}</span></div>
      <div class="kv"><span class="muted">Crew</span><span>${cp.crew.size}</span></div>
      <div class="kv"><span class="muted">Heat (police / feds / gangs)</span><span>${cp.heat.pd} / ${cp.heat.feds} / ${cp.heat.gangs}</span></div>
      <div class="kv"><span class="muted">Months left this year</span><span>${c.monthsLeft}/${MONTHS_PER_YEAR}</span></div>
      <div class="row wrap">
        ${p.prison ? '<span class="muted small">Your operation waits for you on the outside.</span>' : `<button class="btn-primary" onclick="uiTab('crime')">Open your operation</button>`}
        <button onclick="uiGoStraight()">Go straight</button>
      </div>`;
  } else if (c.career) {
    body = `<div class="row"><button class="btn-primary" onclick="uiTab('crime')">Make your first moves</button></div>`;
  } else {
    const blocker = canEnterCrime(G);
    const verb = c.inherit ? `Take over ${esc(c.inherit.from)}'s operation` : c.state ? 'Get back into the life' : 'Get into the life';
    body = `
      <div class="muted small">A criminal career unlocks the streets: crimes, crews, drug operations, rival gangs and the police. Each year gives you 12 months to make moves. Street Smarts from mischief gives you a head start.</div>
      <div class="kv"><span class="muted">Street Smarts</span><span>${Math.round(p.stats.crime)}</span></div>
      <div class="row">${blocker ? `<span class="muted small">${blocker}</span>` : `<button onclick="uiEnterCrime()">${verb}</button>`}</div>`;
  }
  return `<div class="card streets-card"><h2>The Streets</h2>${body}</div>`;
}

function renderCrimeView() {
  return `
    <div class="crime-view">
      <div class="crime-bar">
        <button onclick="uiTab('life')">&larr; Life</button>
        <div id="crime-bar-info" class="small"></div>
      </div>
      <iframe id="crime-frame" src="legacy/index.html?embed=1" title="Your criminal operation"></iframe>
    </div>
  `;
}

function updateCrimeBar() {
  const el = document.getElementById('crime-bar-info');
  if (!el || !G) return;
  const p = G.person;
  const left = p.crime.monthsLeft;
  el.innerHTML = `${esc(p.first)}, age ${p.age} &middot; <span class="${left ? '' : 'warn'}">${left}/${MONTHS_PER_YEAR} months left</span>`;
}
