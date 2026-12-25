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
];

// Which log tags each filter chip shows.
const LOG_FILTERS = {
  all: { label: 'All', tags: null },
  important: { label: 'Important', tags: ['milestone', 'death', 'event', 'crime', 'love'] },
  money: { label: 'Money', tags: ['money'] },
  people: { label: 'People', tags: ['social', 'love', 'family', 'death'] },
  health: { label: 'Health', tags: ['health'] },
  work: { label: 'Work', tags: ['career', 'school'] }
};

function render() {
  const app = document.getElementById('app');
  const wasOpen = !!document.getElementById('popup-root');
  for (const id of ['modal-root', 'popup-root', 'banner-root']) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }
  applySettings();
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
}

/* ---------------- Start screen ---------------- */

function renderStart() {
  if (START_MODE === 'custom') return renderCustomLife();
  return `
    <div class="start-screen">
      <h1 class="title">${GAME_TITLE}</h1>
      <p class="tagline">One life. Every choice counts. Then your kids pick up where you left off.</p>
      <div class="start-buttons">
        ${hasSave() ? `<button class="btn-primary big" onclick="uiContinue()">Continue</button>` : ''}
        <button class="${hasSave() ? '' : 'btn-primary '}big" onclick="uiStartRandom()">Start a random life</button>
        <button class="big" onclick="uiShowCustom()">Create a custom life</button>
      </div>
    </div>
  `;
}

function renderCustomLife() {
  const opt = (v, l) => `<option value="${v}">${l}</option>`;
  return `
    <div class="start-screen">
      <h1 class="title">New Life</h1>
      <div class="card form">
        <label>First name <input id="cl-first" maxlength="20" placeholder="Random" /></label>
        <label>Last name <input id="cl-last" maxlength="20" placeholder="Random" /></label>
        <label>Gender
          <select id="cl-gender">${opt('', 'Random')}${opt('female', 'Female')}${opt('male', 'Male')}${opt('nonbinary', 'Non-binary')}</select>
        </label>
        <label>Hometown
          <select id="cl-city">${opt('', 'Random')}${CITIES.map(c => opt(c, c)).join('')}</select>
        </label>
        <label>Family
          <select id="cl-bg">${opt('', 'Random')}${Object.entries(BACKGROUNDS).map(([k, b]) => opt(k, b.label)).join('')}</select>
        </label>
        <div class="row">
          <button onclick="uiBackToMenu()">Back</button>
          <button class="btn-primary" onclick="uiStartCustom()">Be born</button>
        </div>
      </div>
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

function statTile(id) {
  const v = Math.round(G.person.stats[id]);
  const before = LAST_STATS && LAST_STATS[id] !== undefined ? v - Math.round(LAST_STATS[id]) : 0;
  const good = id === 'stress' ? before < 0 : before > 0;
  const mark = before ? `<span class="d ${good ? 'up' : 'dn'}">${before > 0 ? '+' : ''}${before}</span>` : '';
  return `<button class="stat" ${actAttr('popup_open', 'stats')}><span class="k">${STAT_META[id][0]}</span><span class="v">${v}${mark}</span>
    <span class="meter" style="display:block"><i style="width:${clamp(v, 0, 100)}%;--c:var(--s-${id})"></i></span></button>`;
}

function renderTopBar() {
  const p = G.person;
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
}

function renderTab() {
  switch (TAB) {
    case 'people': return renderPeople();
    case 'career': return renderCareer();
    case 'more': return renderEverything();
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
  return EVERYTHING_GROUPS.map(([title, ids]) => {
    const list = ids.map(id => open.find(t => t.id === id)).filter(Boolean);
    if (!list.length) return '';
    return `<p class="eyebrow" style="margin-top:14px">${title}</p><div class="tiles four">${list.map(t =>
      `<button class="tile" onclick="uiTab('${t.id}')"><span class="ic" aria-hidden="true">${TAB_ICONS[t.id] || '•'}</span>${t.label}</button>`).join('')}</div>`;
  }).join('');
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
  const home = p.age < 18 ? 'Living with family' : p.housing === 'owned' ? 'In your own home' : p.housing === 'renting' ? `Renting (${fmtMoney(RENT_PER_YEAR)}/yr)` : 'Living with parents';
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

const PEOPLE_GROUPS = [
  { label: 'Family', roles: ['mother', 'father', 'sibling'] },
  { label: 'Love', roles: ['spouse', 'partner'] },
  { label: 'Children', roles: ['child'] },
  { label: 'Friends', roles: ['friend'] },
  { label: 'Exes', roles: ['ex'] }
];

function renderPersonCard(n) {
  const bond = Math.round(n.closeness);
  return `<button class="person ${n.alive ? '' : 'deceased'}" ${n.alive ? actAttr('popup_open', 'person', n.id) : 'disabled'}>
    <span class="avatar">${renderAvatar(lookFor(n), n.age, hashId(n.id) % 6)}</span>
    <span class="person-info"><span class="item-title">${esc(n.first)} ${esc(n.last)}</span>
      <span class="muted small" style="display:block">${roleLabel(n)}, ${n.alive ? n.age : 'passed away'}${n.job ? `, ${esc(n.job)}` : ''}</span>
      ${n.alive ? `<span class="meter" style="display:block;margin-top:5px"><i style="width:${bond}%;--c:var(--${bond >= 60 ? 'good' : bond >= 30 ? 's-happiness' : 'bad'})"></i></span>` : ''}
      ${typeof personCardExtra === 'function' ? personCardExtra(n) : ''}</span></button>`;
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

/* ---------------- Career tab ---------------- */

function renderCareer() {
  const p = G.person;
  const e = p.education;
  const used = k => usedThisYear(G, 'career_' + k);
  const btn = (act, label, cls) => used(act) ? `<span class="muted small done">${label}: done</span>` : `<button class="${cls || ''}" onclick="uiCareer('${act}')">${label}</button>`;

  let eduHtml = `<div class="kv"><span class="muted">Status</span><span>${statusLines()[0][1]}</span></div>`;
  if (p.age >= 18 && !e.enrolled) {
    if (e.level === 'none') eduHtml += `<div class="row">${btn('ged', 'Take the GED ($300)')}</div>`;
    else if (e.level === 'highschool') eduHtml += `<div class="row"><button onclick="uiCareer('college')">Apply to college</button></div>`;
  }
  if (e.enrolled === 'college') eduHtml += `<div class="row">${btn('drop_out', 'Drop out')}</div>`;
  if (p.debt > 0) eduHtml += `<div class="row"><span class="muted small">Debt: ${fmtMoney(p.debt)} (5%/yr interest)</span><button onclick="uiPayDebt()">Pay off what you can</button></div>`;

  let jobHtml;
  if (p.job) {
    const job = p.job;
    jobHtml = `
      <div class="kv"><span class="muted">Title</span><span>${jobTitle(job)}</span></div>
      <div class="kv"><span class="muted">Salary</span><span>${fmtMoney(jobSalary(job))}/yr</span></div>
      <div class="kv"><span class="muted">Years</span><span>${job.years}</span></div>
      ${statBar('Performance', job.performance)}
      <div class="row wrap">
        ${btn('work_hard', 'Work harder')}
        ${btn('raise', 'Ask for a raise')}
        ${btn('quit', 'Quit')}
        ${p.age >= 60 ? btn('retire', 'Retire') : ''}
      </div>
      <div class="muted small">Strong performance for 2+ years can earn a promotion.</div>
    `;
  } else if (p.retired) {
    jobHtml = `<div>You're retired. Pension: ${fmtMoney(p.pension)}/yr.</div>`;
  } else if (p.age < 16) {
    jobHtml = '<div class="muted">You can start working at 16.</div>';
  } else {
    jobHtml = '<div class="muted">You are not working.</div>';
  }

  const board = G.jobBoard.length ? G.jobBoard.map((post, i) => {
    const c = CAREERS_BY_ID[post.careerId];
    const blocker = meetsJobRequirements(G, c);
    const applied = usedThisYear(G, 'apply_' + c.id);
    const salary = Math.round(c.salary[0] * (post.partTime ? 0.4 : 1));
    return `<div class="item">
      <div class="item-info"><div class="item-title">${post.partTime ? 'Part-time ' : ''}${c.ladder[0]}</div>
        <div class="muted small">${fmtMoney(salary)}/yr${blocker ? ` &middot; <span class="warn">${blocker}</span>` : ''}</div></div>
      ${applied ? '<span class="muted small done">Applied</span>' : `<button onclick="uiApply(${i})">Apply</button>`}
    </div>`;
  }).join('') : '<div class="muted">No openings for you right now.</div>';

  return `
    ${p.prison ? `<div class="card prison-card"><h2>Prison</h2><div>You're serving time for ${p.prison.reason}. ${p.prison.yearsLeft} year${p.prison.yearsLeft > 1 ? 's' : ''} left. Check Activities for what you can do inside.</div></div>` : ''}
    <div class="card"><h2>Education</h2>${eduHtml}${p.age >= 5 ? '<div class="row"><button onclick="uiTab(\'school\')">Open School</button></div>' : ''}</div>
    <div class="card"><h2>Job</h2>${jobHtml}</div>
    ${renderStreetsCard()}
    ${p.age >= 16 && !p.retired ? `<div class="card"><h2>Job Openings</h2><div class="muted small">New openings every year.</div>${board}</div>` : ''}
  `;
}

/* ---------------- Settings ---------------- */

function renderSettings() {
  const lineage = G.lineage.length ? G.lineage.map(l => `
    <div class="item"><div class="item-info"><div class="item-title">${esc(l.name)}</div>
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
  const heirs = heirsOf(G);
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
    ? `<h3>Continue your legacy</h3><div class="muted small">Play as one of your children. They inherit part of your estate.</div>
       <div class="choices">${heirs.map(h => `<button class="btn-primary" onclick="uiHeir('${h.id}')">Continue as ${esc(h.first)} (age ${h.age})</button>`).join('')}</div>`
    : '<div class="muted small">You had no children to carry on your legacy.</div>';

  return `
    <div class="start-screen">
      <h1 class="title">Rest in Peace</h1>
      <div class="card">
        <h2>${esc(p.first)} ${esc(p.last)}</h2>
        <p class="epitaph">${epitaph(p)}</p>
        ${rows}
      </div>
      ${typeof renderLegacySummary === 'function' ? renderLegacySummary() : ''}
      <div class="card">${heirButtons}</div>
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
