/* ============================================================
   SECOND CHANCE - legacy: will, legacy score, life goals,
   legacy actions and the "This year" panel.

   - The will, tax and heirs are in dynasty.js; milestones in milestones.js.
   - Legacy Score is counted at death and added to the dynasty total.
   - Life goal: chosen at 16. Reaching it gives +100 legacy and a big
     happiness boost. An unfinished goal passes to your heir.
   - Legacy actions (60+): memoir, mentoring, family history, charity.
   - "This year" panel: what you could still do before aging up.
   State: p.will = { heirId }, p.goal = { id, done }, p.legacyBonus,
          p.prisonYears, s.legacyTotal
   ============================================================ */

const LIFE_GOALS = [
  { id: 'rich', label: 'Get rich', desc: 'Reach a net worth of $1,000,000.', check: s => netWorth(s) >= 1000000 },
  { id: 'family', label: 'Raise a big family', desc: 'Have 3 children.', check: s => s.people.filter(n => n.role === 'child').length >= 3 },
  { id: 'scholar', label: 'Be a scholar', desc: 'Earn a college degree and reach 80 Smarts.', check: s => s.person.education.level === 'college' && s.person.stats.smarts >= 80 },
  { id: 'boss', label: 'Reach the top', desc: 'Reach the highest level of any career.', check: s => { const j = s.person.job; return !!j && j.level >= CAREERS_BY_ID[j.careerId].ladder.length - 1; } },
  { id: 'beloved', label: 'Be loved', desc: 'Reach 85 Karma with 4 people close to you (80+).', check: s => s.person.stats.karma >= 85 && s.people.filter(n => n.alive && n.closeness >= 80).length >= 4 },
  { id: 'homeowner', label: 'Property owner', desc: 'Own 2 homes at once.', check: s => (s.person.homes || []).length >= 2 },
  { id: 'founder', label: 'Build something', desc: 'Grow a business to level 5.', check: s => (s.person.biz || []).some(b => b.level >= 5) },
  { id: 'hit', label: 'Make a hit', desc: 'Have a hit in any hustle.', check: s => s.person.hustles.list.some(h => h.works.some(w => w.result === 'hit' || w.result === 'smash')) },
  { id: 'office', label: 'Hold office', desc: 'Win an election.', check: s => s.person.hustles.list.some(h => h.office >= 0) },
  { id: 'kingpin', label: 'Run the city', desc: 'Take over every district in your criminal career.', check: s => !!s.person.crime.victoryLogged }
];
const LIFE_GOALS_BY_ID = Object.fromEntries(LIFE_GOALS.map(g => [g.id, g]));

/* ---------------- Legacy score ---------------- */

function legacyBreakdown(s) {
  const p = s.person;
  const rows = [];
  const add = (label, pts) => { if (pts) rows.push([label, Math.round(pts)]); };
  add('College degree', p.education.level === 'college' ? 60 : 0);
  add('Married', s.people.some(n => n.role === 'spouse') ? 40 : 0);
  add('Owned a home', (p.homes || []).length ? 30 : 0);
  add('Homes you built (1 for 5, up to 100)', Math.min(100, Math.round((p.estate ? p.estate.built : []).concat(p.oldBuilt || []).reduce((t, b) => t + b.homes, 0) / 5)));
  add('Property (50 each, up to 6)', Math.min(6, (p.homes || []).length) * 50);
  add('Postgraduate degree', (p.education.postgrad || []).length ? 40 : 0);
  add('Top of a career', p.topJob ? 80 : 0);
  add('Businesses (level x 15)', Math.min(200, (p.biz || []).reduce((t, b) => t + b.level * 15, 0)));
  add('Companies controlled', Math.min(200, controlled(s).length * 40));
  add('Hits (15) and sensations (60)', Math.min(300, p.hustles.list.reduce((t, h) => t + h.works.reduce((u, w) => u + (w.result === 'smash' ? 60 : w.result === 'hit' ? 15 : 0), 0) + Math.max(0, h.office + 1) * 30, 0)));
  add('Children (30 each)', s.people.filter(n => n.role === 'child').length * 30);
  add('Clean record', p.crime.record === 0 ? 50 : 0);
  add('Years lived', Math.min(p.age, 80));
  add('Net worth', clamp(netWorth(s) / 5000, 0, 400));
  add('Karma', Math.max(0, p.stats.karma - 50) * 2);
  if (p.hobbies) add('Hobbies mastered (level 5+)', Object.values(p.hobbies.levels).filter(l => l >= 5).length * 20);
  add('Life goal reached', p.goal && p.goal.done ? 100 : 0);
  add('Legacy actions', p.legacyBonus || 0);
  add('Milestones', milestonePoints(s));
  if (s.house) add('Standing of your House', Math.max(s.house.standing, s.house.feared) / 3);
  const w = willOf(s);
  if (w.charity) add('Left to charity', Math.min(150, Math.round(Math.max(0, netWorth(s)) * w.charity / 4000)));
  if (p.law) {
    const pen = { 1: 8, 2: 20, 3: 35 };
    add('Crimes on record', -p.law.offenses.reduce((t, o) => t + (pen[o.tier] || 8), 0));
  }
  add('Years in prison', -(p.prisonYears || 0) * 15);
  return rows;
}

function legacyScore(s) {
  return legacyBreakdown(s).reduce((t, r) => t + r[1], 0);
}

/* ---------------- Will and goals ---------------- */

function setWill(s, heirId) {
  const p = s.person;
  const child = s.people.find(n => n.id === heirId && n.alive && n.role === 'child');
  if (!child) return { ok: false, text: 'Choose one of your living children.' };
  saveWill(s, { mode: 'most', heirId });
  const text = `You updated your will. ${child.first} is your primary heir.`;
  log(s, text, 'family');
  return { ok: true, text };
}

function pickGoal(s, id) {
  const g = LIFE_GOALS_BY_ID[id];
  if (!g) return 'You decided to figure out your goals later.';
  s.person.goal = { id, done: false };
  return `Your life goal: ${g.label.toLowerCase()}. ${g.desc}`;
}

/* ---------------- Legacy actions (60+) ---------------- */

defineActionGroup('Legacy', { order: 85, cap: 1, desc: 'Leave something behind.' });

const LEGACY_ACTIVITIES = [
  { id: 'memoir', group: 'Legacy', label: 'Write your memoir', desc: 'Creative and legacy.', minAge: 60,
    run: s => { s.person.legacyBonus = (s.person.legacyBonus || 0) + 25; adjust(s, { creative: 3, happiness: 3 }); return 'You wrote your life story. Your grandchildren will read it someday.'; } },
  { id: 'mentor', group: 'Legacy', label: 'Mentor someone young', desc: 'Karma and legacy.', minAge: 60,
    run: s => { s.person.legacyBonus = (s.person.legacyBonus || 0) + 15; adjust(s, { karma: 5, happiness: 3 }); return 'You mentored a young person through a hard year.'; } },
  { id: 'family_history', group: 'Legacy', label: 'Record family history', desc: 'Legacy for the next generation.', minAge: 60,
    run: s => { s.person.legacyBonus = (s.person.legacyBonus || 0) + 10; s.people.filter(n => n.alive && n.role === 'child').forEach(n => adjustCloseness(n, 4)); return 'You put together the family tree and its stories.'; } },
  { id: 'charity', group: 'Legacy', label: 'Large charitable donation', desc: 'Give away 10% of your cash.', minAge: 60, cond: s => s.person.money >= 1000,
    run: s => { const amt = Math.round(s.person.money * 0.1); s.person.money -= amt; s.person.legacyBonus = (s.person.legacyBonus || 0) + Math.min(100, Math.round(amt / 2000) + 10); adjust(s, { karma: 10, happiness: 5 }); return `You donated ${fmtMoney(amt)} to charity.`; } }
];
for (const a of LEGACY_ACTIVITIES) ACTIVITIES.push(a);

/* ---------------- Events ---------------- */

const LEGACY_EVENTS = [
  {
    id: 'pick_goal', milestone: true,
    title: 'What do you want from life?',
    text: 'You are 16, and people keep asking what you want to do with your life. What is your big dream?',
    choices: LIFE_GOALS.map(g => ({ label: `${g.label}: ${g.desc}`, effect: s => pickGoal(s, g.id) }))
      .concat([{ label: 'Decide later', effect: s => pickGoal(s, null) }])
  }
];
for (const ev of LEGACY_EVENTS) {
  EVENTS.push(ev);
  EVENTS_BY_ID[ev.id] = ev;
}

/* ---------------- Yearly upkeep and heirs ---------------- */

registerSystem({
  id: 'legacy',
  order: 90,
  init(s) {
    s.legacyTotal = 0;
    s.person.will = null;
    s.person.goal = null;
    s.person.legacyBonus = 0;
    s.person.prisonYears = 0;
  },
  migrate(s) {
    if (s.legacyTotal === undefined) s.legacyTotal = 0;
    const p = s.person;
    if (p.will === undefined) p.will = null;
    if (p.goal === undefined) p.goal = null;
    if (p.legacyBonus === undefined) p.legacyBonus = 0;
    if (p.prisonYears === undefined) p.prisonYears = 0;
  },
  year(s) {
    const p = s.person;
    if (p.prison) p.prisonYears = (p.prisonYears || 0) + 1;
    if (p.age === 16 && !p.goal && !s.eventQueue.includes('pick_goal')) s.eventQueue.push('pick_goal');
    if (p.goal && !p.goal.done) {
      const g = LIFE_GOALS_BY_ID[p.goal.id];
      if (g && g.check(s)) {
        p.goal.done = true;
        adjust(s, { happiness: 20 });
        log(s, `You achieved your life goal: ${g.label.toLowerCase()}!`, 'milestone');
      }
    }
  },
  heir(oldS, ns) {
    const op = oldS.person;
    const score = legacyScore(oldS);
    const last = oldS.lineage[oldS.lineage.length - 1];
    if (last) last.legacy = score;
    ns.legacyTotal = (oldS.legacyTotal || 0) + score;
    ns.person.will = null;
    ns.person.legacyBonus = 0;
    ns.person.prisonYears = 0;
    // An unfinished dream passes down.
    ns.person.goal = op.goal && !op.goal.done ? { id: op.goal.id, done: false } : null;
    if (ns.person.goal) log(ns, `You carry on ${op.first}'s unfinished dream: ${LIFE_GOALS_BY_ID[ns.person.goal.id].label.toLowerCase()}.`, 'milestone');
  }
});

/* ---------------- UI pieces (called from ui.js) ---------------- */

// Life tab: what you could still do this year.
function renderThisYear() {
  const p = G.person;
  if (!p.alive || p.age < 5) return '';
  const tips = [];
  const s2 = p.age >= 18 ? G.house : null;
  const groups = {};
  for (const a of availableActivities(G)) groups[a.group] = true;
  const open = Object.keys(groups).filter(g => groupCap(g) > 0 && !groupFull(G, g));
  if (open.length) tips.push(`Still open: ${open.slice(0, 4).join(', ')}${open.length > 4 ? '...' : ''}`);
  if (p.age >= 18 && !p.job && !isPro(G) && !isRoyal(G) && !p.retired && !p.prison && !p.education.enrolled) tips.push('You have no job. Look under Work.');
  if (p.age >= 18 && p.books && p.books.accountant === 'none' && !usedThisYear(G, 'tax_file') && !p.prison && taxPaid(G) > 2000) tips.push('Your tax return is not done (Law).');
  for (const b of p.biz || []) if (b.ask && !runsItself(b)) tips.push(`${esc(b.name)} needs a decision (Work, Business).`);
  if (p.debt > 20000) tips.push(`Your debt is ${fmtMoney(p.debt)}. Paying it down saves interest.`);
  const lover = partnerOf(G);
  if (lover && lover.closeness < 40) tips.push(`Things with ${esc(lover.first)} are rocky. Try a date or a talk.`);
  if (p.law && p.law.heat > 60) tips.push('Your heat is high. Lie low before the police come for you.');
  if (p.hobbies && p.age >= 8 && p.hobbies.active.length < hobbySlots(G) && !p.prison) tips.push('You have room for a hobby (Home, Hobbies).');
  if (p.medical && p.medical.conditions.some(c => c.known && !c.treated)) tips.push('You have an untreated health condition (Home, Lifestyle).');
  if (p.goal && !p.goal.done) tips.push(`Life goal: ${LIFE_GOALS_BY_ID[p.goal.id].desc}`);
  if (p.age >= 13 && p.education.enrolled === 'high' && p.education.grades < 45) tips.push('Your grades are low. School has ways to fix that.');
  if (p.job && !p.job.partTime && p.job.progress >= 70) tips.push('You could ask for a promotion.');
  if (p.job && p.job.burnout > 65) tips.push('Work is burning you out. Take it easy for a year.');
  if (p.job && typeof specOf === 'function' && specOf(p.job) && !p.job.partTime && specMovesLeft(G) === SPEC_MOVES) tips.push('You have three moves to make in your career.');
  for (const h of p.hustles.list) if (!h.paused && h.work && h.work.progress >= 100) tips.push(`"${esc(h.work.name)}" is ready. Polish it, or let it go.`);
  for (const b of p.biz) if (b.cash < bizCosts(b) * 0.05) tips.push(`The till at ${esc(b.name)} is nearly empty.`);
  if (s2 && s2.boards.some(b => !usedThisYear(G, 'house_vote_' + b.id))) tips.push('A board is waiting for your vote (Giving, under Fortune).');
  if (s2 && !s2.feud && houseTier(G) >= 1 && SEASON.every(e => !usedThisYear(G, 'house_season_' + e[0]))) tips.push('The season has started without you (The House).');
  for (const h of p.homes) if (h.applicants && h.applicants.length && !h.tenant) tips.push(`Three people want to rent your ${h.name.toLowerCase()}. Choose one.`);
  if (p.estate) { if (p.estate.debt > 0) tips.push(`${esc(p.estate.name)} is ${fmtMoney(p.estate.debt)} behind on its bills.`); for (const d of p.estate.devs) if (!d.frozen && ((d.step === 'permission' && !d.mix) || d.step === 'money' || (d.step === 'build' && !d.builder) || (d.step === 'sell' && !d.plan))) tips.push(`${esc(d.name)} is waiting for you to decide something (Building, under Money).`); }
  for (const h of p.homes) if (h.cond < 40 && h.kind !== 'land') tips.push(`Your ${h.name.toLowerCase()} is falling apart.`);
  for (const c of controlled(G)) if (c.question !== null && c.question !== undefined) tips.push(`The board of ${esc(c.name)} is waiting for you.`);
  if (p.age >= 60 && !p.will && inheritorsOf(G).length > 1) tips.push('You have no will yet (Law, Will and trust).');
  if (p.age >= 50 && !p.trust && netWorth(G) > 2500000 && p.money > 400000) tips.push('A family trust would save your heirs a lot of tax (Legacy).');
  if (!tips.length) return '';
  return `<div class="card this-year"><h2>This year</h2>${tips.slice(0, 7).map(t => `<div class="tip">${t}</div>`).join('')}</div>`;
}

// More tab: goal, will, dynasty.
function renderLegacyCard() {
  const p = G.person;
  const g = p.goal ? LIFE_GOALS_BY_ID[p.goal.id] : null;
  const goalHtml = g
    ? `<div class="kv"><span class="muted">Life goal</span><span>${g.label}${p.goal.done ? ' (done)' : ''}</span></div><div class="muted small">${g.desc}</div>`
    : p.age >= 16
      ? `<div class="muted small">No life goal yet.</div><div class="chip-row">${LIFE_GOALS.map(x => `<button class="chip" onclick="uiPickGoal('${x.id}')">${x.label}</button>`).join('')}</div>`
      : '<div class="muted small">You choose a life goal at 16.</div>';
  return `
    <div class="card">
      <h2>Legacy</h2>
      <div class="kv"><span class="muted">Legacy score so far</span><span>${legacyScore(G)}</span></div>
      <div class="kv"><span class="muted">Dynasty total</span><span>${G.legacyTotal || 0}</span></div>
      ${goalHtml}
    </div>
    ${p.age >= 18 ? `<div class="card"><h2>What you leave</h2><div class="opts">${optionButton({ label: 'Your will', icon: '📜', desc: inheritorsOf(G).length ? `${inheritorsOf(G).length} ${inheritorsOf(G).length > 1 ? 'people' : 'person'} in line.` : 'Nobody in line yet.', act: 'popup_open', args: ['will'] })}${optionButton({ label: 'Family trust', icon: '🏛️', desc: p.trust ? `${fmtMoney(p.trust.money)} inside.` : 'Free of inheritance tax.', act: 'popup_open', args: ['trust'] })}</div>${p.trustFund ? kvRow('Waiting for you', `${fmtMoney(p.trustFund.money)}. ${TRUST_RULES[p.trustFund.rule]}`) : ''}</div>` : ''}
    ${renderMilestones()}
    ${renderTimeline()}
  `;
}

// Death screen: how this life scored.
function renderLegacySummary() {
  const rows = legacyBreakdown(G).map(([k, v]) => `<div class="kv"><span class="muted">${k}</span><span class="${v < 0 ? 'debt' : ''}">${v > 0 ? '+' : ''}${v}</span></div>`).join('');
  return `<div class="card"><h2>Legacy score: ${legacyScore(G)}</h2>${rows}
    <div class="muted small">Dynasty total after this life: ${(G.legacyTotal || 0) + legacyScore(G)}</div></div>`;
}
