/* ============================================================
   SECOND CHANCE - rendering
   ============================================================ */

let TAB = 'life';
let START_MODE = 'menu'; // menu | custom
let LOG_EXPANDED = false;
let ACTION_GROUP = null; // the open category on the Actions tab, or null for the tile grid
let LOG_FILTER = 'all';

const TABS = [
  { id: 'life', label: 'Life', order: 10 },
  { id: 'activities', label: 'Actions', order: 20 },
  { id: 'people', label: 'People', order: 30 },
  { id: 'career', label: 'Work', order: 40 },
  { id: 'settings', label: 'More', order: 90 }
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
  const oldModal = document.getElementById('modal-root');
  if (oldModal) oldModal.remove();

  if (!G) { app.innerHTML = renderStart(); return; }
  if (!G.person.alive) { app.innerHTML = renderDeath(); window.scrollTo(0, 0); return; }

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
  app.innerHTML = `
    <div class="sticky-header">${renderTopBar()}</div>
    <div class="content">${renderBanner()}${renderTab()}</div>
    ${renderNav()}
  `;
  window.scrollTo(0, y);
  if (G.pendingEvent) document.body.insertAdjacentHTML('beforeend', renderEventModal());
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

/* ---------------- Top bar ---------------- */

function statBar(label, value, inverse) {
  const v = Math.round(value);
  const cls = inverse ? (v >= 70 ? 'bad' : v >= 40 ? 'mid' : 'good') : (v >= 60 ? 'good' : v >= 30 ? 'mid' : 'bad');
  return `<div class="stat">
    <div class="stat-label"><span>${label}</span><span>${v}</span></div>
    <div class="bar"><div class="fill ${cls}" style="width:${clamp(v, 0, 100)}%"></div></div>
  </div>`;
}

function renderTopBar() {
  const p = G.person;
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

function crimeTabAvailable() {
  return G && G.person.alive && G.person.crime.career && !G.person.prison;
}

function navTabs() {
  const tabs = TABS.slice();
  for (const t of EXTRA_TABS) {
    if (!t.show || t.show(G)) tabs.push(t);
  }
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
}

function renderTab() {
  switch (TAB) {
    case 'activities': return renderActivities();
    case 'people': return renderPeople();
    case 'career': return renderCareer();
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

/* ---------------- Life tab ---------------- */

function statusLines() {
  const p = G.person;
  const e = p.education;
  const partner = partnerOf(G);
  let edu = EDUCATION_LABELS[e.level];
  if (e.enrolled === 'primary') edu = `Elementary school (${gradeLetter(e.grades)})`;
  if (e.enrolled === 'high') edu = `High school (${gradeLetter(e.grades)})`;
  if (e.enrolled === 'college') {
    const m = MAJORS.find(x => x.id === e.major);
    edu = `College, ${m ? m.label : ''} year ${e.collegeYears + 1} (${gradeLetter(e.grades)})`;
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
  const cap = groupCap(group);
  return cap ? `${groupUsedCount(G, group)}/${cap} this year` : 'No limit';
}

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

const PEOPLE_GROUPS = [
  { label: 'Family', roles: ['mother', 'father', 'sibling'] },
  { label: 'Love', roles: ['spouse', 'partner'] },
  { label: 'Children', roles: ['child'] },
  { label: 'Friends', roles: ['friend'] },
  { label: 'Exes', roles: ['ex'] }
];

function renderPersonCard(n) {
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
}

function renderPeople() {
  const groups = PEOPLE_GROUPS.map(g => {
    const list = G.people.filter(n => g.roles.includes(n.role)).sort((a, b) => (b.alive - a.alive));
    if (!list.length) return '';
    return `<div class="card"><h2>${g.label}</h2>${list.map(renderPersonCard).join('')}</div>`;
  }).join('');
  const tools = typeof renderPeopleTools === 'function' ? renderPeopleTools() : '';
  return tools + (groups || '<div class="card muted">Nobody in your life yet. Try making a friend in Actions.</div>');
}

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

/* ---------------- Settings tab ---------------- */

function renderSettings() {
  const lineage = G.lineage.length ? G.lineage.map(l => `
    <div class="item"><div class="item-info"><div class="item-title">${esc(l.name)}</div>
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
