/* ============================================================
   SECOND CHANCE - screens
   Home (who you are, how you are, what you can do, your story) is one
   screen without scrolling. The dock under it has four places and the year.
   Every other screen is a page over Home, found in the dock or the Menu.
   On a desktop the page sits beside Home.
   ============================================================ */

let TAB = 'life';
let START_MODE = 'menu'; // menu | custom
let LOG_EXPANDED = false;
let LOG_FILTER = 'all';
let LAST_STATS = null; // stats before the last Age Up, for the +/- marks

const TABS = [
  { id: 'life', label: 'Today', order: 10 },
  { id: 'legacy', label: 'Legacy', order: 12 },
  { id: 'people', label: 'Everyone', order: 30 },
  { id: 'career', label: 'Job', order: 40 },
  { id: 'more', label: 'Menu', order: 90 },
  { id: 'settings', label: 'Settings', order: 95 }
];

// Umbrellas. Each opens a short list of what is under it, in small groups; a
// group opens a screen, and a screen's sections fold. Crime and Royal join the
// bar when they are part of your life. Tapping Life goes home.
const HUBS = [
  { id: 'life', label: 'Life', icon: 'house', groups: [['', ['life', 'hobbies', 'lifestyle', 'travel']]] },
  { id: 'people', label: 'People', icon: 'users-round', groups: [['Who you have', ['people', 'love', 'pets']], ['Where you come from', ['tree']]] },
  { id: 'study', label: 'Education', icon: 'graduation-cap', groups: [['', ['school']]] },
  { id: 'work', label: 'Work', icon: 'briefcase', groups: [['Earn', ['career', 'hustles']], ['Own', ['business', 'boardroom', 'corporate']], ['Be known', ['sport', 'fame']]] },
  { id: 'money', label: 'Money', icon: 'wallet', groups: [['Cash', ['money', 'bank']], ['Investments', ['invest', 'property', 'estate']], ['Things', ['garage', 'mall']]] },
  { id: 'legacy', label: 'Legacy', icon: 'landmark', groups: [['Law', ['heirs', 'law']], ['Fortune', ['house', 'giving', 'office']], ['Remembered', ['legacy']]] },
  { id: 'crime', label: 'Crime', icon: 'venetian-mask', extra: true, groups: [['', ['inside', 'streets', 'crime']]] },
  { id: 'royal', label: 'Royal', icon: 'crown', extra: true, groups: [['', ['crown']]] },
  { id: 'more', label: 'Menu', icon: 'menu', groups: [['', ['more', 'settings']]] }
];
for (const h of HUBS) h.tabs = h.groups.flatMap(g => g[1]);
// What the player reads. The ids in the code keep their old names.
const TAB_NAMES = { life: 'Life', people: 'Family and friends', career: 'Jobs and hustles', hobbies: 'Pastimes', lifestyle: 'Habits', love: 'Romance', tree: 'Family tree', pets: 'Animals', hustles: 'Side projects', business: 'Businesses', corporate: 'Takeovers', fame: 'Fame', school: 'Education', money: 'Overview', invest: 'Markets', property: 'Property', estate: 'Development', garage: 'Vehicles', travel: 'Journeys', giving: 'Good works', office: 'Family office', law: 'Tax and record', legacy: 'Milestones' };
const nameTab = t => (TAB_NAMES[t.id] ? Object.assign({}, t, { label: TAB_NAMES[t.id] }) : t);
const TAB_ICONS = { life: '⚡', hobbies: '🎨', lifestyle: '🥗', heirs: '📜', legacy: '🏆', people: '❤️', school: '🎓', career: '💼', hustles: '🚀', business: '🏢', boardroom: '🪑', corporate: '🏙️', money: '💵', bank: '🏦', invest: '📈', inside: '⛓️', streets: '🌃', crown: '🏰', sport: '🏅', fame: '🌟', travel: '✈️', love: '💘', mall: '🛒', garage: '🚗', pets: '🐾', house: '👑', giving: '🕊️', office: '🏛️', tree: '🌳', property: '🏠', estate: '🏗️', law: '⚖️', crime: '🕶️', settings: '⚙️', more: '🧰' };
// One line under a name in an umbrella's list: how it stands today.
const SUMMARY = {
  people: s => `${s.people.filter(n => n.alive).length} people`, love: s => { const n = partnerOf(s); return n ? `${n.first}, ${Math.round(n.closeness)}% close` : 'Nobody at the moment'; }, pets: s => (s.person.pets.length ? s.person.pets.map(x => x.name).join(', ') : 'None yet'), tree: s => `Generation ${s.generation || 1}`,
  career: s => { const p = s.person; const h = (p.hustles.list || []).filter(x => !x.paused).map(x => HUSTLES_BY_ID[x.id].name); return [p.job ? jobTitle(p.job) : p.retired ? 'Retired' : p.age < 15 ? 'Not yet' : 'No job'].concat(h).join(', '); }, business: s => (s.person.biz.length ? `${s.person.biz.length} running` : 'None yet'), boardroom: s => { const l = listedOf(s); return l.length ? `${l.length} public compan${l.length > 1 ? 'ies' : 'y'}` : 'Opens when you go public'; }, corporate: s => (holdings(s).length ? `${holdings(s).length} held, ${shortMoney(corpWorth(s))}` : 'Buy other companies'),
  sport: s => sportTitle(s) || 'Six sports', fame: s => { const n = followersOf(s); return n ? `${count(n)} followers` : 'No accounts yet'; }, money: s => `Net worth ${shortMoney(netWorth(s))}`, bank: s => `${shortMoney(bankHeld(s.person.bank))} saved, credit ${Math.round(s.person.bank.credit)}`, invest: s => (portWorth(s) ? shortMoney(portWorth(s)) : 'Shares, funds, metals, coins'), property: s => (s.person.homes.length ? `${s.person.homes.length} owned` : 'None owned'), estate: s => (s.person.estate ? s.person.estate.name : 'Buy land, and build'),
  garage: s => (s.person.garage.length ? s.person.garage.map(g => CARS[g.id].name).join(', ') : 'Cars, boats, planes'), mall: s => `${s.person.bag.length} thing${s.person.bag.length === 1 ? '' : 's'} owned`, heirs: s => { const h = heirOf(s); return h ? `${h.first} comes next` : 'No heir chosen'; }, law: s => (s.person.law.case ? 'A case is open' : s.person.law.offenses.length ? `${s.person.law.offenses.length} on your record` : 'Clean record'), house: s => (s.house ? s.house.name : 'Found your House'), giving: s => (s.house && s.house.boards.length ? `${s.house.boards.length} board${s.house.boards.length > 1 ? 's' : ''}` : 'Hospitals, schools, art'), office: s => (s.house && s.house.office ? shortMoney(s.house.office.money) : 'Not open yet'), legacy: s => `Score ${legacyScore(s)}`,
  streets: s => `Street Smarts ${Math.round(s.person.stats.crime)}`, crime: () => 'Your operation', inside: s => `${s.person.prison ? s.person.prison.yearsLeft : 0} years left`
};
// A dot beside a name: something there is waiting for you.
const WAITING = { business: s => s.person.biz.some(b => (b.ask && !runsItself(b)) || b.cash < 0), boardroom: s => listedOf(s).some(b => b.board && b.board.ask && mySeats(b)), corporate: s => controlled(s).some(c => c.question !== null && c.question !== undefined), property: s => s.person.homes.some(h => h.applicants && h.applicants.length && !h.tenant), law: s => !!s.person.law.case || (s.person.age >= 18 && s.person.books && s.person.books.accountant === 'none' && !usedThisYear(s, 'tax_file') && !s.person.prison && taxPaid(s) > 2000), heirs: s => s.person.age >= 60 && !s.person.will && inheritorsOf(s).length > 1 };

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

  const oldStory = document.querySelector('.story');
  const storyY = oldStory ? oldStory.scrollTop : null;
  const oldPage = document.querySelector('.sheet-scroll');
  const pageY = oldPage && oldPage.dataset.tab === TAB ? oldPage.scrollTop : 0;
  const home = TAB === 'life';
  const body = home ? '' : renderTab(); // may correct TAB
  iconSheet();
  app.innerHTML = `<div class="app ${TAB === 'life' ? 'at-home' : 'at-page'}">
    ${renderNav()}
    <main class="col-main">${renderTopBar()}<div class="${TAB === 'life' ? 'content ' : ''}doing">${renderLife()}</div>${renderStory()}${renderGuide()}</main>
    ${TAB === 'life' ? `<section class="sheet beside" aria-label="Menu">${window.innerWidth >= 1000 ? `<div class="sheet-scroll">${renderEverything()}</div>` : ''}</section>` : `<section class="sheet" aria-label="${sheetTitle()}"><div class="sheet-head"><button class="round" onclick="uiUp()" aria-label="Back">${glyph('arrow-left')}</button><h2>${sheetTitle()}</h2>${TAB === 'more' ? '' : menuButton()}</div>
      <div class="sheet-scroll" data-tab="${TAB}"><div class="content">${body}</div></div></section>`}
  </div>`;
  const story = document.querySelector('.story');
  if (story) story.scrollTop = storyY === null ? story.scrollHeight : storyY;
  foldCards();
  const page = document.querySelector('.sheet-scroll[data-tab]');
  if (page) page.scrollTop = pageY;
  const now = visibleHubs().length > 7 && document.querySelector('.strip .on'); // the open umbrella, in sight
  if (now) now.parentElement.scrollLeft = STRIP_X = Math.max(0, Math.min(now.offsetLeft - 8, Math.max(STRIP_X, now.offsetLeft + now.offsetWidth + 8 - now.parentElement.clientWidth)));
  celebrateNew();
  if (G.pendingEvent) document.body.insertAdjacentHTML('beforeend', renderEventModal());
  else if (G.banner) document.body.insertAdjacentHTML('beforeend', renderBanner());
  else {
    if (G.nextPopup && !POPUP) { POPUP = G.nextPopup; G.nextPopup = null; }
    if (POPUP) document.body.insertAdjacentHTML('beforeend', renderPopup());
  }
  managePopupFocus(wasOpen);
}

const menuButton = () => `<button class="round menu-btn" onclick="uiHub('more')" aria-label="Menu">${glyph('menu')}</button>`;

/* ---------------- Folding ----------------
   A long page shows its first section; the others are one line each, until
   they are tapped. What you opened stays open while the game runs. */

let STRIP_X = 0;
const FOLDS = {};
function foldCards() {
  if (window.UNFOLD) return; // the play tests press what is inside
  const page = document.querySelector('.sheet-scroll[data-tab]');
  if (!page || TAB === 'more' || page.scrollHeight < page.clientHeight * 1.12) return;
  const cards = [...page.querySelectorAll('.content > .card')].filter(c => c.firstElementChild && c.firstElementChild.tagName === 'H2');
  if (cards.length < 2) return;
  const first = Math.max(0, cards.findIndex(c => c.querySelector('.opt:not(:disabled), .asset, .person'))); // the first with something to do
  cards.forEach((card, i) => {
    const h = card.firstElementChild;
    const key = `${TAB}|${h.textContent.replace(/[\d,.$%]+/g, '').trim()}`;
    const open = FOLDS[key] === undefined ? i === first : FOLDS[key];
    const inside = card.querySelectorAll('.opt:not(:disabled), .asset, .person').length;
    card.classList.add('folds');
    card.classList.toggle('shut', !open);
    h.setAttribute('role', 'button'); h.tabIndex = 0; h.setAttribute('aria-expanded', open);
    h.insertAdjacentHTML('beforeend', `<span class="fold-end">${inside ? `<em>${inside}</em>` : ''}${glyph('chevron-down')}</span>`);
    const flip = () => { const now = card.classList.toggle('shut'); FOLDS[key] = !now; h.setAttribute('aria-expanded', !now); };
    h.addEventListener('click', flip);
    h.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); flip(); } });
  });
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
// Things that will not wait, before anything else.
function alerts() {
  const p = G.person;
  const l = [];
  if (p.prison) l.push(`You are in prison, with ${p.prison.yearsLeft} year${p.prison.yearsLeft > 1 ? 's' : ''} left.`);
  if (p.crime.state && p.crime.state.player.cash.dirty > 0) l.push(`You hold ${shortMoney(p.crime.state.player.cash.dirty)} of dirty cash.`);
  return l;
}
function doingNow() {
  const p = G.person;
  return p.prison ? 'In prison' : p.job ? jobTitle(p.job) : p.education.enrolled ? `In school, grade ${gradeLetter(p.education.grades)}` : royalTitle(G) && p.age >= 18 ? royalTitle(G) : sportTitle(G) ? sportTitle(G) : p.retired ? 'Retired' : p.age >= 16 ? 'Looking for work' : p.age < 5 ? 'Growing up' : 'Being a child';
}
function renderTopBar() {
  const p = G.person;
  const stats = ['health', 'happiness', 'smarts', 'looks', 'karma', 'stress', 'creative', 'fitness'];
  if (p.law && p.law.heat > 0) stats.push('heat');
  if (p.stats.crime > 0) stats.push('crime');
  const need = alerts().concat(yearTips());
  return `<header class="me"><button class="who" ${actAttr('popup_open', 'stats')} aria-label="About ${esc(p.first)}"><span class="avatar">${renderAvatar(p.look, p.age)}</span>
      <span class="who-text"><h1>${esc(p.first)} ${esc(p.last)}</h1><span class="sub"><b>${p.age}</b> &middot; ${esc(doingNow())}</span></span></button>
      <button class="purse ${p.debt > p.money ? 'debt' : ''}" onclick="uiTab('money')" aria-label="Money"><small>${p.debt > 0 ? `owes ${shortMoney(p.debt)}` : 'cash'}</small><b>${shortMoney(p.money)}</b></button>${menuButton()}</header>
    <div class="stats ${stats.length > 8 ? 'ten' : ''}">${stats.map(statTile).join('')}</div>
    ${need.length ? `<button class="needs" ${actAttr('popup_open', 'needs')}>${glyph('circle-alert')}<span>${need[0]}</span>${need.length > 1 ? `<em>${need.length}</em>` : ''}</button>` : ''}`;
}
registerPopup('needs', () => ({ title: 'This year', icon: '📋', text: 'What is waiting for you.', html: `<div class="this-year">${alerts().concat(yearTips()).map(t => `<div class="tip">${t}</div>`).join('')}</div>` }));

registerPopup('stats', s => {
  const p = s.person;
  const lines = statusLines().map(([k, v]) => `<div class="kv"><span class="muted">${k}</span><span>${v}</span></div>`).join('');
  const rows = STAT_IDS.map(id => {
    const [name, what, up, down] = STAT_META[id];
    return `<div class="statline">${statBar(name === 'Happy' ? 'Happiness' : name === 'Street' ? 'Street Smarts' : name, p.stats[id], id === 'stress')}
      <div class="small muted">${what} <b>Up:</b> ${up}. <b>Down:</b> ${down}.</div></div>`;
  }).join('');
  const more = [['Born', `${p.birthYear}, ${esc(p.city)}`], ['Looks', `${SKIN_NAMES[p.look.skin]} skin, ${HAIR_NAMES[p.look.hair].toLowerCase()} hair`]].concat(s.generation > 1 ? [['Generation', s.generation]] : []);
  return { title: 'About you', icon: '👤', options: [{ label: 'What you are like', icon: '🪞', desc: (p.traits || []).map(id => TRAITS[id].label).join(', ') || 'Nobody knows yet.', act: 'popup_open', args: ['traits'] }], html: `${lines}${more.map(([k, v]) => `<div class="kv"><span class="muted">${k}</span><span>${v}</span></div>`).join('')}<h3 style="margin-top:14px">Stats</h3>${rows}<div style="height:10px"></div>` };
});

function renderStory() {
  return `<section class="tale" aria-label="Your story"><div class="tale-head"><h2>Your story</h2>
      <button class="round" ${actAttr('popup_open', 'story')} aria-label="Read all of it">${glyph('maximize-2')}</button>
      <button class="round auto ${AUTO ? 'on' : ''}" onclick="uiAutoplay()" aria-label="${AUTO ? 'Stop' : 'Age up on its own until something happens'}">${glyph(AUTO ? 'pause' : 'play')}</button></div>
    <div class="story" tabindex="0">${renderLog()}</div></section>`;
}
registerPopup('story', () => ({ title: 'Your story', icon: '📖', html: `<div class="chips log-filters">${Object.entries(LOG_FILTERS).map(([id, f]) => `<button class="chip ${LOG_FILTER === id ? 'on' : ''}" onclick="uiLogFilter('${id}')">${f.label}</button>`).join('')}</div><div class="all-story">${renderLog(true)}</div>` }));

// Oldest first, newest at the bottom, like turning pages.
function renderLog(all) {
  const tags = all ? (LOG_FILTERS[LOG_FILTER] || LOG_FILTERS.all).tags : null;
  const list = G.log.filter(e => !tags || tags.includes(e.tag));
  const shown = LOG_EXPANDED || all === undefined && !G.person.alive ? list : list.slice(all ? -80 : -24);
  const bad = e => e.tag === 'death' || /\b(died|fired|arrested|sentenced|lost|stole|caught|divorce|went under|collapsed)\b/i.test(e.text);
  const more = list.length > shown.length || LOG_EXPANDED ? `<button class="link-btn" onclick="uiToggleLog()">${LOG_EXPANDED ? 'Show less' : `Show all ${list.length} entries`}</button>` : '';
  let age = null;
  return (all || !G.person.alive ? more : '') + (shown.map(e => { const head = e.age !== age; age = e.age; return `<div class="entry ${head ? 'new-age' : ''} ${bad(e) ? 'bad' : ''} ${e.tag === 'milestone' ? 'big' : ''}"><h3>${head ? `<span class="sr">Age </span>${e.age}` : ''}</h3><p>${esc(e.text)}</p></div>`; }).join('') || '<div class="entry"><h3></h3><p class="muted">Nothing here yet.</p></div>');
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
  return tabs.sort((a, b) => a.order - b.order).map(nameTab);
}
const hubOf = id => HUBS.find(h => h.tabs.includes(id) || `hub_${h.id}` === id);
// What is under an umbrella: what is open now, and what is still locked.
function under(hub) {
  const open = navTabs();
  return hub.groups.map(([title, ids]) => [title, ids.filter(id => id !== 'hustles' && id !== 'life').map(id => open.find(t => t.id === id) || (!hub.extra && TAB_NEEDS[id] ? { id, label: TAB_NAMES[id] || TAB_NEEDS[id][0], locked: true } : null)).filter(Boolean)]).filter(g => g[1].length);
}
function visibleHubs() {
  const open = navTabs().map(t => t.id);
  return HUBS.filter(h => !h.extra || h.tabs.some(t => open.includes(t)));
}
function currentHub() { return hubOf(TAB) || HUBS[0]; }
function sheetTitle() {
  if (TAB.startsWith('hub_')) return currentHub().label;
  const t = navTabs().find(x => x.id === TAB);
  return t ? t.label : 'Life';
}
function renderHub(hub) {
  const row = t => t.locked ? `<button class="opt" ${actAttr('popup_open', 'tab_locked', t.id)}><span class="oi">${px(TAB_ICONS[t.id])}</span><span class="ob dim"><b>${t.label}</b><small>${TAB_NEEDS[t.id][1]}</small></span>${glyph('lock', 'end')}</button>`
    : `<button class="opt" onclick="uiTab('${t.id}')"><span class="oi">${px(TAB_ICONS[t.id])}</span><span class="ob"><b>${t.label}${WAITING[t.id] && WAITING[t.id](G) ? '<i class="wait" aria-label="waiting for you"></i>' : ''}</b>${SUMMARY[t.id] ? `<small>${esc(SUMMARY[t.id](G))}</small>` : ''}</span></button>`;
  return under(hub).map(([title, list]) => `${title ? `<p class="eyebrow">${title}</p>` : ''}<div class="opts hub">${list.map(row).join('')}</div>`).join('');
}

// The umbrellas slide sideways; the year stays put.
function renderNav() {
  const hub = currentHub();
  const waits = h => h.id !== 'life' && under(h).some(g => g[1].some(t => !t.locked && WAITING[t.id] && WAITING[t.id](G)));
  const keys = visibleHubs().filter(h => h.id !== 'more').map(h => `<button class="nav-btn ${hub.id === h.id ? 'on active' : ''}" onclick="uiHub('${h.id}')"><span class="nav-ic">${glyph(h.icon)}${waits(h) ? '<i class="wait"></i>' : ''}</span><span class="nav-label">${h.label}</span></button>`);
  return `<nav class="nav bottom-nav" aria-label="Main"><div class="dock"><div class="strip ${keys.length > 6 ? 'more-right' : 'six'}" onscroll="STRIP_X = this.scrollLeft">${keys.join('')}</div><button class="age-btn" onclick="uiAgeUp()" aria-label="Age up, to ${G.person.age + 1}"><b>${G.person.age + 1}</b><small>Next year</small></button></div></nav>`;
}

function renderBanner() {
  return `<div class="scrim" id="banner-root"><div class="popup banner" tabindex="-1" role="dialog" aria-modal="true" aria-label="What happened">
    ${G.banner.title ? `<div class="pop-head"><h2>${esc(G.banner.title)}</h2></div>` : ''}<p class="result-text">${esc(G.banner.text)}</p>
    <button class="close" onclick="uiDismissBanner()">Continue &rarr;</button></div></div>`;
}

function renderTab() {
  if (TAB.startsWith('hub_')) return renderHub(currentHub());
  switch (TAB) {
    case 'people': return renderPeople();
    case 'career': return renderCareer();
    case 'more': return renderEverything();
    case 'legacy': return renderLegacyTab();
    case 'settings': return renderSettings();
    case 'life': return '';
    default: {
      const extra = EXTRA_TABS.find(t => t.id === TAB && (!t.show || t.show(G)));
      if (extra) return extra.render();
      TAB = 'life';
      return '';
    }
  }
}

// The menu: find any screen by name, and the things around the game.
function renderEverything() {
  const all = HUBS.filter(h => h.id !== 'more').flatMap(h => under(h).flatMap(([title, list]) => list.map(t => [h, title, t])));
  return `<label class="find">${glyph('search')}<input id="menu-find" type="search" placeholder="Find a screen" autocomplete="off" oninput="uiFind(this.value)" aria-label="Find a screen"></label>
    <div class="opts hub found" hidden>${all.map(([h, title, t]) => `<button class="opt" data-find="${`${t.label} ${h.label} ${title}`.toLowerCase()}" ${t.locked ? actAttr('popup_open', 'tab_locked', t.id) : `onclick="uiTab('${t.id}')"`}><span class="oi">${px(TAB_ICONS[t.id])}</span><span class="ob ${t.locked ? 'dim' : ''}"><b>${t.label}</b><small>${h.label}${title ? `, ${title.toLowerCase()}` : ''}</small></span></button>`).join('')}</div>
    <div class="opts hub always">${optionButton({ label: 'Save and load', icon: '💾', desc: 'Three slots.', act: 'popup_open', args: ['saves'] })}${G.person.age >= 5 ? optionButton({ label: 'Journal', icon: '📖', desc: 'Write anything.', act: 'popup_open', args: ['journal'] }) : ''}${optionButton({ label: 'Settings', icon: '⚙️', desc: 'Look, text size, sound, a new life.', act: 'goto', args: ['settings'] })}</div>`;
}
function uiFind(v) {
  const q = v.trim().toLowerCase();
  const box = document.querySelector('.found');
  box.querySelectorAll('.opt').forEach(b => { b.hidden = !b.dataset.find.includes(q); });
  box.hidden = !q || ![...box.children].some(b => !b.hidden);
  document.querySelector('.always').hidden = !!q;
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

// Shown under the picture. The ids are what the code and old saves use.
const GROUP_NAMES = { Study: 'Learn', Exercise: 'Move', 'Mind & Wellbeing': 'Unwind', Socialise: 'See people', 'Self-Care': 'Self-care', Leisure: 'Go out', Volunteer: 'Give back', Mischief: 'Trouble', Life: 'Big steps' };
const groupName = g => GROUP_NAMES[g] || g;
// Four groups of things to do. Each opens with its kinds as tabs.
const ACT_SETS = [
  { id: 'grow', label: 'Grow', icon: '🌱', groups: ['Study', 'Exercise'], go: ['hobbies'] },
  { id: 'rest', label: 'Recharge', icon: '🌙', groups: ['Baby', 'Mind & Wellbeing', 'Self-Care', 'Chores'], go: ['lifestyle'] },
  { id: 'out', label: 'Go out', icon: '🧑‍🤝‍🧑', groups: ['Socialise', 'Leisure', 'Volunteer'], go: ['travel'] },
  { id: 'bold', label: 'Risk it', icon: '🎲', groups: ['Prison Life', 'Life', 'Mischief', 'Crime', 'Legacy'], go: [] }
];
const openGroups = () => [...new Set(availableActivities(G).map(a => a.group))];
const inSet = x => { const open = openGroups(); const known = ACT_SETS.flatMap(q => q.groups); return x.groups.filter(g => open.includes(g)).concat(x.id === 'bold' ? open.filter(g => !known.includes(g)) : []); };
const leftIn = g => (groupCap(g) ? Math.max(0, groupCap(g) - groupUsedCount(G, g)) : null);
function renderLife() {
  return `<div class="tiles">${ACT_SETS.map(x => {
    const l = inSet(x);
    if (!l.length) return '';
    const caps = l.filter(g => groupCap(g));
    const left = caps.reduce((t, g) => t + leftIn(g), 0);
    return `<button class="tile ${caps.length === l.length && !left ? 'spent' : ''}" ${actAttr('popup_open', 'acts', x.id)}>${px(x.icon, 'lg')}<span>${x.label}</span><em>${caps.length ? (left ? `${left} left` : 'Done') : 'Any time'}</em></button>`;
  }).join('')}${LIFE_TILES.filter(t => !t.show || t.show(G)).map(t => `<button class="tile" ${actAttr(t.act, ...(t.args || []))}>${px(t.icon, 'lg')}<span>${t.label}</span></button>`).join('')}</div>`;
}
registerPopup('acts', (s, id, group) => {
  const x = ACT_SETS.find(q => q.id === id);
  const l = x ? inSet(x) : [];
  if (!l.length) return null;
  const g = l.includes(group) ? group : l[0];
  const v = POPUPS.group(s, g);
  const left = leftIn(g);
  const links = x.go.filter(t => EXTRA_TABS.some(q => q.id === t && q.show(s))).map(t => ({ label: TAB_NAMES[t], icon: TAB_ICONS[t], desc: { hobbies: 'Two that work by themselves, every year.', lifestyle: 'What you eat, how you move, how you sleep.', travel: 'Trips, languages, living abroad.' }[t], act: 'goto', args: [t] }));
  return { title: x.label, icon: x.icon, text: `${(ACTION_GROUPS[g] || {}).desc || ''} ${left === null ? '' : left ? `${left} of ${groupCap(g)} left this year.` : 'Nothing left this year.'}`.trim(),
    html: l.length > 1 ? `<div class="career-tabs in-pop">${l.map(q => `<button class="chip ${q === g ? 'on' : ''}" ${actAttr('popup_open', 'acts', id, q)}>${groupName(q)}</button>`).join('')}</div>` : '', options: v.options.concat(links) };
});

registerPopup('group', (s, group) => {
  const list = availableActivities(s).filter(a => a.group === group);
  if (!list.length) return null;
  const cap = groupCap(group);
  const left = cap - groupUsedCount(s, group);
  const info = ACTION_GROUPS[group] || {};
  return {
    title: groupName(group), icon: GROUP_ICONS[group],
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
    <span class="person-info"><span class="item-title">${esc(n.first)} ${esc(n.last)}</span>
      <span class="muted small one">${roleLabel(n)} &middot; ${n.alive ? n.age : 'passed away'}${n.job ? ` &middot; ${esc(n.job)}` : ''}</span>${typeof personCardExtra === 'function' ? personCardExtra(n) : ''}</span>
      ${n.alive ? `<span class="bond" style="--c:${color};--v:${bond}" aria-label="Bond ${bond}"><b>${bond}</b></span>` : ''}</button>`;
}

function renderPeople() {
  const groups = PEOPLE_GROUPS.map(g => {
    const list = G.people.filter(n => g.roles.includes(n.role)).sort((a, b) => (b.alive - a.alive) || b.closeness - a.closeness);
    if (!list.length) return '';
    return `<div class="card people"><h2>${g.label}</h2>${list.map(renderPersonCard).join('')}</div>`;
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
    <div class="opts choices">${ev.choices.map(c => `<button class="opt plain" onclick="uiChoose(${c.idx})"><span class="ob"><b>${esc(c.label)}</b></span></button>`).join('')}</div>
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
        <button onclick="uiTab('life')">&larr; Today</button>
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
