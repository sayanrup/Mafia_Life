/* ============================================================
   SECOND CHANCE - hustles: the shared engine

   person.hustles = { started: [ids], list: [{ id, name, choices: {},
     skills: {}, crowd, rep, burnout, work: { name, progress, quality },
     works: [{ name, result, age, tail }], earned, years, paused,
     office, raised, stake }] }
   Start as many as you like. Each option is once a year. What holds you back is burnout, and
   hours: over 60 a week (job, studies and hustles together) wear you out.
   ============================================================ */


function hustleOf(s, id) { return s.person.hustles.list.find(h => h.id === id); }
function weekHours(s) {
  const p = s.person;
  let t = p.education.enrolled ? 25 : 0;
  if (p.job) t += p.job.partTime ? 15 : p.job.hours === 'four' ? 32 : 40;
  for (const h of p.hustles.list) if (!h.paused) t += HUSTLES_BY_ID[h.id].hours + (h.jobs || []).length * 5;
  for (const g of p.gigs || []) t += GIGS[g.id][5];
  for (const b of p.biz || []) t += boardRuns(b) ? 1 : b.manager ? 3 : 18;
  return t;
}
// Fame across everything you do, 0-100.
function fameOf(s) {
  const crowd = s.person.hustles.list.filter(h => ['author', 'music', 'actor', 'games', 'esports', 'creator', 'comics', 'guru', 'politics'].includes(h.id)).reduce((t, h) => t + h.crowd, 0);
  const online = s.person.social ? followersOf(s) * 0.4 : 0;
  return Math.round(clamp(Math.log10(1 + (crowd + online) / 100) * 18, 0, 100));
}
function hustleBlocker(s, d) {
  const p = s.person;
  const n = d.needs;
  if (p.prison && d.id !== 'author') return 'Not from prison.';
  if (n.age && p.age < n.age) return `Needs age ${n.age}.`;
  for (const k of ['smarts', 'creative', 'looks', 'karma']) if (n[k] && p.stats[k] < n[k]) return `Needs ${cap(k)} ${n[k]}. You have ${Math.round(p.stats[k])}.`;
  if (n.field && !n.field.some(f => (p.experience[f] || 0) >= 3)) return `Needs three years of work in ${n.field.map(f => JOB_FIELDS[f].toLowerCase()).join(', ')}.`;
  if (n.land && !p.homes.some(h => h.kind === 'land' || h.name === 'Farmhouse')) return 'Needs land or a farmhouse. Look under Property.';
  if (p.money < d.cost) return `Needs ${fmtMoney(d.cost)}. You have ${fmtMoney(p.money)}.`;
  return null;
}
function hustleTier(d, h) { let t = 0; d.tiers.forEach((x, i) => { if (h.crowd >= x[0]) t = i; }); return t; }
function crowdSize(d) { return d.tiers[2] ? d.tiers[2][0] : 5000; }
function skillAvg(d, h) { return d.skills.reduce((t, k) => t + h.skills[k[0]], 0) / d.skills.length; }

/* ---------------- Starting ---------------- */

registerPopup('hustle_new', (s, id, step, picks) => {
  const d = HUSTLES_BY_ID[id];
  const block = hustleBlocker(s, d);
  if (step < d.setup.length) {
    const [key, title, opts] = d.setup[step];
    return { title: `${d.icon} ${title}`, text: step ? '' : `${d.desc} ${d.risk}`, options: opts.map(o => ({ label: o[1], desc: o[2], act: 'popup_open', args: ['hustle_new', id, step + 1, Object.assign({}, picks, { [key]: o[0] })], locked: block })), close: 'Not now' };
  }
  return { title: 'Ready?', text: `${d.name}. About ${d.hours} hours a week. ${activeHustle(s) ? `${HUSTLES_BY_ID[activeHustle(s).id].name} would go on hold: one hustle at a time.` : `Your week would be ${weekHours(s) + d.hours} of 60 hours.`}`, options: [{ label: 'Begin', fx: d.cost ? [[fmtMoney(d.cost), 'cost']] : [], act: 'hustle_start', args: [id, picks], locked: block }], close: 'Not now' };
});
function startHustle(s, id, picks) {
  const d = HUSTLES_BY_ID[id];
  const err = hustleBlocker(s, d);
  if (err || hustleOf(s, id)) return { ok: false, text: err || 'You already do this.' };
  const h = { id, name: d.name, choices: Object.assign({}, picks), skills: {}, crowd: 0, rep: 40, burnout: 0, work: null, works: [], earned: 0, years: 0, paused: false, office: -1, raised: 0, stake: 100, support: 10 };
  d.skills.forEach(k => { h.skills[k[0]] = 10; });
  for (const [key, , opts] of d.setup) { const o = opts.find(x => x[0] === h.choices[key]) || opts[0]; h.choices[key] = o[0]; for (const [k, v] of Object.entries(o[3])) h.skills[k] += v; }
  headStart(s, h);
  s.person.money -= d.cost;
  if (h.choices.money === 'angel') { s.person.money += 50000; h.stake = 88; h.raised = 50000; }
  s.person.hustles.started.push(id);
  s.person.hustles.list.push(h);
  ensureProjects(h);
  refreshOpenings(s, h);
  onlyHustle(s, id);
  log(s, `You started out as ${/^(Author|Actor)/.test(d.name) ? 'an' : 'a'} ${{ music: 'musician', games: 'game maker', restaurant: 'restaurant owner', startup: 'start-up founder', politics: 'politician', farm: 'farmer', practice: 'practice owner' }[id] || d.name.toLowerCase()}.`, 'milestone');
  return { ok: true, title: d.name, text: pick(['You told three people. Two of them asked about your real job.', 'You cleared a table and sat down at it. It has begun.', 'Nobody is watching yet. It is the best time.']) };
}
registerAct('hustle_start', (s, id, picks) => startHustle(s, id, picks));

/* ---------------- Moves ---------------- */

function applyHustleFx(s, h, d, fx, good) {
  const stats = {};
  const out = [];
  for (const [k, v] of Object.entries(fx)) {
    if (d.skills.some(x => x[0] === k)) { const g = v > 0 ? Math.max(1, Math.round(v * (2.1 - h.skills[k] / 55))) : v; h.skills[k] = clamp(h.skills[k] + g, 0, 100); out.push(`${d.skills.find(x => x[0] === k)[1]} ${g > 0 ? '+' : ''}${g}`); }
    else if (k === 'crowd') { const g = v > 0 ? Math.round((crowdSize(d) * 0.05 + h.crowd * 0.5) * v / 100 * (0.6 + h.rep / 125)) + rand(1, 8) : Math.round(h.crowd * v / 100); h.crowd = Math.max(0, h.crowd + g); out.push(`${g >= 0 ? '+' : ''}${g.toLocaleString('en-US')} ${d.crowd}`); }
    else if (k === 'rep') { h.rep = clamp(h.rep + v, 0, 100); out.push(`Reputation ${v > 0 ? '+' : ''}${v}`); }
    else if (k === 'burnout') { h.burnout = clamp(h.burnout + v, 0, 100); out.push(`Burnout ${v > 0 ? '+' : ''}${v}`); }
    else if (k === 'progress' || k === 'quality') { if (h.work) { h.work[k] = clamp(h.work[k] + v, 0, 100); out.push(`${cap(k)} +${v}`); } }
    else if (k === 'campaign') { h.support = clamp(h.support + v, 0, 100); out.push(`Support +${v}`); }
    else if (k === 'money') { s.person.money = Math.max(0, s.person.money + v); if (v > 0) h.earned += v; }
    else if (k === 'heat') addLawHeat(s, good ? v : v * 2);
    else if (k === 'raise') raiseMoney(s, h, out);
    else stats[k] = v;
  }
  adjust(s, stats);
  return out;
}
function startupValue(h) { return Math.round((h.crowd * 260 + skillAvg(HUSTLES_BY_ID.startup, h) * 4500 + h.raised * 0.8) * (0.6 + h.rep / 120)); }
function raiseMoney(s, h, out) {
  const v = Math.max(120000, startupValue(h));
  const got = Math.round(v * 0.12);
  h.stake = Math.round(h.stake * 0.88);
  h.raised += got;
  h.crowd += Math.round(got / 9000);
  s.person.money += Math.round(got * 0.12);
  h.earned += Math.round(got * 0.12);
  out.push(`Raised ${fmtMoney(got)}`, `You own ${h.stake}%`);
}
function useHustleMove(s, id, key) {
  if (key) markUsed(s, `hu_${id}_${key}`);
  return true;
}
registerAct('hustle_do', (s, id, mid) => {
  const h = hustleOf(s, id);
  const d = HUSTLES_BY_ID[id];
  const m = d.moves.find(x => x[0] === mid);
  if (!h || !m || h.paused || usedThisYear(s, `hu_${id}_${mid}`)) return null;
  if (m[4].money < 0 && s.person.money < -m[4].money) return { ok: false, text: `Needs ${fmtMoney(-m[4].money)}. You have ${fmtMoney(s.person.money)}.` };
  if (!useHustleMove(s, id, mid)) return null;
  const isSkill = d.skills.some(k => k[0] === m[3]);
  const good = !m[3] || (isSkill ? chance(clamp(0.38 + h.skills[m[3]] / 150, 0.2, 0.95)) : statCheck(s.person.stats[m[3]] + 10, 45, m[3]));
  const fx = good ? m[4] : Object.fromEntries(Object.entries(m[4]).filter(([k, v]) => k === 'burnout' || k === 'heat' || (k === 'money' && v < 0) || k === 'karma' && v < 0).concat(m[4].rep > 0 ? [['rep', -3]] : []));
  const out = applyHustleFx(s, h, d, fx, good);
  const text = good || !m[6] ? m[5] : m[6];
  log(s, text, 'career');
  return { ok: true, title: m[1], text: `${text}${out.length ? ` ${out.join('. ')}.` : ''}` };
});
registerAct('hustle_work', (s, id, what) => {
  const h = hustleOf(s, id);
  const d = HUSTLES_BY_ID[id];
  if (!h || h.paused) return null;
  const w = h.work;
  // One press a year for everything, so each has to be worth a year.
  if (what !== 'drop' && usedThisYear(s, `hu_${id}_${what}`)) return null;
  if (what === 'rest') { if (!useHustleMove(s, id, 'rest')) return null; h.burnout = clamp(h.burnout - 35, 0, 100); adjust(s, { stress: -6 }); return { ok: true, title: 'A rest', text: 'You did something with no point to it at all. Burnout -35.' }; }
  if (what === 'start') {
    if (w || !useHustleMove(s, id, 'start')) return null;
    const used = h.works.map(x => x.name);
    const free = d.work.names.filter(n => !used.includes(n));
    const name = free.length ? pick(free) : `${pick(d.work.names)}, again`;
    h.work = { name, progress: 10, quality: Math.round(skillAvg(d, h) * 0.5) };
    return { ok: true, title: name, text: `${d.work.start}: done. It has a name now, "${name}", and that makes it harder to abandon.` };
  }
  if (!w) return null;
  const tired = h.burnout > 70 ? 0.5 : 1;
  if (what === 'push') {
    if (!useHustleMove(s, id, 'push')) return null;
    const g = Math.round((24 + skillAvg(d, h) / 7 + rand(-4, 6)) * tired);
    w.progress = clamp(w.progress + g, 0, 100);
    h.burnout = clamp(h.burnout + 14, 0, 100);
    for (const k of d.skills) h.skills[k[0]] = clamp(h.skills[k[0]] + practice(h.skills[k[0]], 4), 0, 100);
    return { ok: true, title: w.name, text: `${pick(['It moved.', 'Slowly, and then all at once.', 'You looked up and it was dark.', 'Two good days, one bad one.'])} Progress +${g}.` };
  }
  if (what === 'polish') {
    if (!useHustleMove(s, id, 'polish')) return null;
    const g = Math.round((12 + skillAvg(d, h) / 9 + rand(-3, 4)) * tired * (1.2 - w.quality / 130));
    w.quality = clamp(w.quality + Math.max(1, g), 0, 100);
    h.burnout = clamp(h.burnout + 9, 0, 100);
    return { ok: true, title: w.name, text: `${pick(['It was better in the morning, which is rare.', 'You took out the clever part.', 'Something small, moved a little to the left.'])} Quality +${Math.max(1, g)}.` };
  }
  if (what === 'release') return id === 'politics' ? standForOffice(s, h, d) : releaseWork(s, h, d);
  if (what === 'drop') { h.work = null; h.rep = clamp(h.rep - 2, 0, 100); return { ok: true, title: 'Let go', text: `"${w.name}" went into a drawer. It is not lonely in there.` }; }
  return null;
});

// score 0-120 or so: how good it is, how known you are, and luck.
function releaseWork(s, h, d) {
  const w = h.work;
  if (w.progress < 100) return { ok: false, text: `It is ${Math.round(w.progress)}% finished.` };
  if (!useHustleMove(s, h.id)) return null;
  const luck = rand(1, 100) >= 97 ? 30 : rand(-16, 14);
  const score = w.quality * 0.62 + skillAvg(d, h) * 0.24 + h.rep * 0.12 + luck;
  const result = score >= 92 ? 'smash' : score >= 63 ? 'hit' : score >= 40 ? 'fine' : 'flop';
  const reach = { flop: 0.02, fine: 0.35, hit: 1.6, smash: 6 }[result];
  // The crowd multiplies, but every ten times bigger only roughly triples the money.
  const money = Math.round(d.pay * score * reach * Math.pow(1 + h.crowd / 400, 0.52) * rand(80, 125) / 100);
  // Growth is measured against the third tier, so every hustle climbs at its own size.
  const size = crowdSize(d);
  const [flat, share] = { flop: [0, -0.05], fine: [0.15, 0.12], hit: [0.5, 0.5], smash: [2.2, 2] }[result];
  const grew = Math.round((size * flat + h.crowd * share) * rand(75, 130) / 100);
  h.crowd = Math.max(0, h.crowd + grew);
  h.rep = clamp(h.rep + { flop: -7, fine: 3, hit: 9, smash: 18 }[result], 0, 100);
  s.person.money += money;
  h.earned += money;
  h.works.push({ name: w.name, result, age: s.person.age, tail: Math.round(money * d.tail) });
  if (h.works.length > 20) h.works.shift();
  h.work = null;
  adjust(s, { happiness: { flop: -7, fine: 3, hit: 9, smash: 18 }[result] });
  const text = d.results[result].replace('{n}', w.name);
  log(s, text, result === 'hit' || result === 'smash' ? 'milestone' : 'career');
  return { ok: true, title: { flop: 'A flop', fine: 'Not bad', hit: 'A hit', smash: 'A sensation' }[result], text: `${text} ${grew >= 0 ? '+' : ''}${grew.toLocaleString('en-US')} ${d.crowd}.` };
}

// Politics: support, the debate (quality) and luck against what the office asks.
function standForOffice(s, h, d) {
  const w = h.work;
  const next = d.ladder[h.office + 1];
  if (!next) return { ok: false, text: 'There is no higher office. There is only history.' };
  if (w.progress < 100) return { ok: false, text: `The campaign is ${Math.round(w.progress)}% ready.` };
  if (h.id === 'politics' && h.office >= 4 && s.person.age < 35) return { ok: false, text: 'You must be 35 to stand for president.' };
  if (!useHustleMove(s, h.id)) return null;
  const score = h.support * 0.45 + w.quality * 0.25 + skillAvg(d, h) * 0.25 + h.rep * 0.1 - s.person.crime.record * 6 + rand(-12, 12);
  h.work = null;
  if (score >= next[2]) {
    h.office++;
    h.crowd = Math.round(h.crowd * 2 + 400 * Math.pow(6, h.office));
    h.rep = clamp(h.rep + 6, 0, 100);
    h.support = clamp(h.support - 25, 5, 100);
    adjust(s, { happiness: 16, stress: 6 });
    const text = d.results[score >= next[2] + 15 ? 'smash' : 'hit'].replace('{n}', w.name);
    log(s, `${text} You are now ${next[0].toLowerCase()}.`, 'milestone');
    return { ok: true, title: next[0], text: `${text} ${fmtMoney(next[1])} a year.` };
  }
  h.support = clamp(h.support - 10, 0, 100);
  adjust(s, { happiness: -9 });
  const text = d.results[score >= next[2] - 8 ? 'fine' : 'flop'].replace('{n}', w.name);
  log(s, text, 'career');
  return { ok: true, title: 'You lost', text };
}
registerAct('hustle_exit', (s, id) => {
  const h = hustleOf(s, id);
  if (!h) return null;
  const v = Math.round(startupValue(h) * h.stake / 100 * economyFactor(s));
  const tax = Math.round(v * 0.18);
  s.person.money += v - tax;
  h.earned += v;
  s.person.hustles.list = s.person.hustles.list.filter(x => x !== h);
  adjust(s, { happiness: 14, stress: -14 });
  log(s, `You sold your start-up. Your share was ${fmtMoney(v)}.`, 'milestone');
  return { ok: true, title: 'You sold it', text: `${fmtMoney(v)} for your ${h.stake}%, less ${fmtMoney(tax)} in tax. On Monday you woke at six, out of habit, with nothing to save.` };
});
registerAct('hustle_pause', (s, id) => { const h = hustleOf(s, id); if (!h) return null; h.paused = !h.paused; if (!h.paused) onlyHustle(s, id); return { ok: true, text: h.paused ? 'You stepped back. It will be here, with its arms folded.' : 'You blew the dust off and sat back down.' }; });
registerAct('hustle_quit', (s, id) => { s.person.hustles.list = s.person.hustles.list.filter(h => h.id !== id); log(s, `You gave up on ${HUSTLES_BY_ID[id].name.toLowerCase()} for good.`, 'career'); return { ok: true, text: 'It is a relief, and then on Sunday evening it is not.' }; });
registerPopup('hustle_leave', (s, id) => {
  const h = hustleOf(s, id);
  if (!h) return null;
  const o = [{ label: h.paused ? 'Go back to it' : 'Step back for now', desc: h.paused ? '' : 'Keeps everything. Your crowd drifts.', act: 'hustle_pause', args: [id] }];
  if (id === 'startup') o.push({ label: `Sell the company for about ${fmtMoney(startupValue(h) * h.stake / 100)}`, desc: `You own ${h.stake}%.`, act: 'hustle_exit', args: [id], locked: h.crowd < 300 ? 'Needs 300 customers.' : null });
  o.push({ label: 'Give it up for good', desc: 'You keep the memories, and the debts.', act: 'hustle_quit', args: [id] });
  return { title: HUSTLES_BY_ID[id].name, options: o };
});

/* ---------------- Every year ---------------- */

const HUSTLE_EVENTS = [
  ['Someone copied you. They did it worse, and got more attention.', { crowd: -3, burnout: 5 }], ['A stranger wrote to say you got them through a bad year.', { rep: 5, burnout: -12 }], ['You were asked to speak at your old school. Nobody remembered you, and then everybody did.', { rep: 4, crowd: 3 }],
  ['Your oldest fan turned eighty and asked for a photograph.', { rep: 3, happiness: 3 }], ['An old opinion of yours was found and passed around.', { rep: -10, crowd: -5 }], ['A cousin wants a job.', { burnout: 5 }], ['You had one perfect day of work. You will spend years trying to repeat it.', { quality: 8, burnout: -5 }], ['A rival said something kind about you, in public, which was worse.', { rep: 6 }]
];
// Quick at first, slow near the top.
const practice = (have, v) => Math.max(have >= 92 ? 0 : 1, Math.round(v * (1.35 - have / 85) + Math.random() - 0.5));
function yearHustle(s, h) {
  const d = HUSTLES_BY_ID[h.id];
  h.years++;
  if (!h.paused) for (const k of d.skills) h.skills[k[0]] = clamp(h.skills[k[0]] + practice(h.skills[k[0]], 2.5), 0, 100);
  const crowdLoss = h.paused ? 0.18 : h.id === 'politics' ? 0.03 : 0.04;
  h.crowd = Math.max(0, Math.round(h.crowd * (1 - crowdLoss)));
  h.burnout = clamp(h.burnout - 12, 0, 100);
  h.rep = clamp(Math.round(h.rep + (45 - h.rep) * 0.06), 0, 100);
  let income = settleJobs(s, h);
  for (const w of h.works) { income += w.tail; w.tail = w.tail < 50 ? 0 : Math.round(w.tail * Math.min(0.75, d.tail + 0.1)); }
  if (!h.paused) {
    const t = hustleTier(d, h);
    const base = d.tiers[t][2];
    income += Math.round(base * rand(80, 120) / 100 * (['restaurant', 'startup', 'farm', 'practice'].includes(h.id) ? economyFactor(s) : 1));
    if (h.office >= 0) income += d.ladder[h.office][1];
    if (h.id === 'politics') { h.support = clamp(h.support - 4, 0, 100); if (h.office >= 0 && h.rep < 18 && chance(0.5)) { h.office = -1; log(s, 'You were voted out. You carried the box to the car yourself.', 'milestone'); adjust(s, { happiness: -14 }); } }
    if (chance(0.4)) { const e = pick(HUSTLE_EVENTS); applyHustleFx(s, h, d, e[1], true); log(s, e[0], 'career'); }
    if (h.burnout > 80) { adjust(s, { health: -3, happiness: -6 }); log(s, `You cannot look at your ${d.work.noun} without feeling ill. You need a rest.`, 'health'); }
  }
  if (h.stocked) { income += Math.round(h.stocked * economyFactor(s) * rand(75, 125) / 100); h.stocked = 0; }
  if (income > 0) { s.person.money += Math.round(income * 0.8); h.earned += income; }
  else if (income < 0) payOrOwe(s.person, -income);
  h.last = income;
  if (income) log(s, `${d.name}: ${income > 0 ? `${fmtMoney(income)} came in` : `you paid ${fmtMoney(-income)} to keep going`} this year.`, 'money');
}
function ensureHustles(s) { s.person.hustles = s.person.hustles || { started: [], list: [] }; }
registerSystem({
  id: 'hustles', order: 51, init: ensureHustles, migrate: ensureHustles, heir: (oldS, ns) => ensureHustles(ns),
  year(s) {
    const p = s.person;
    if (p.prison) p.hustles.list.forEach(h => { if (h.id !== 'author') h.paused = true; });
    for (const h of p.hustles.list.slice()) yearHustle(s, h);
    const over = weekHours(s) - 60;
    if (over > 0) { adjust(s, { stress: Math.round(over / 10 * 4), happiness: -Math.round(over / 20) }); log(s, `You are working ${weekHours(s)} hours a week. Something will have to give, and it will probably be you.`, 'health'); }
  }
});
FLOW_HOOKS.push(s => s.person.hustles.list.filter(h => h.last).map(h => [HUSTLES_BY_ID[h.id].name, Math.round(h.last > 0 ? h.last * 0.8 : h.last)]));

/* ---------------- The Hustles screen ---------------- */

let HUSTLE_OPEN = null;
function uiHustle(id) { HUSTLE_OPEN = HUSTLE_OPEN === id ? null : id; render(); }

let HUSTLE_TAB = 'projects';
function uiHustleTab(t) { HUSTLE_TAB = t; render(); }
// What others ask of you, a page of its own for some, what you do yourself, and how good you are.
function hustleTabs(h) {
  const l = [['projects', 'Projects']].concat(HUSTLE_PAGES[h.id] ? [['page', HUSTLE_PAGES[h.id][0]]] : []).concat([['own', 'Your own'], ['you', 'Your skill']]);
  if (!l.some(x => x[0] === HUSTLE_TAB)) HUSTLE_TAB = 'projects';
  return `<div class="career-tabs">${l.map(([k, n]) => `<button class="chip ${HUSTLE_TAB === k ? 'on' : ''}" onclick="uiHustleTab('${k}')">${n}</button>`).join('')}</div>`;
}
function renderHustleCard(h) {
  const d = HUSTLES_BY_ID[h.id];
  const t = hustleTier(d, h);
  const next = d.tiers[t + 1];
  const office = h.office >= 0 ? d.ladder[h.office][0] : null;
  const chosen = d.setup.map(([k, , o]) => (o.find(x => x[0] === h.choices[k]) || o[0])[1]).join(', ');
  const head = `<div class="card"><h2>${px(d.icon)} ${d.name}</h2><div class="muted">${office || d.tiers[t][1]}. ${chosen}.${h.paused ? ' On hold.' : ''}</div>
    ${kvRow(cap(d.crowd), h.crowd.toLocaleString('en-US'))}${kvRow('Earned so far', fmtMoney(h.earned))}`;
  if (HUSTLE_OPEN !== h.id && G.person.hustles.list.length > 1) return `${head}<div class="row"><button onclick="uiHustle('${h.id}')">Open</button></div></div>`;
  if (h.paused) return `${head}<div class="row wrap">${actBtn('Go back to it', 'hustle_pause', [h.id])}${actBtn('Leave', 'popup_open', ['hustle_leave', h.id])}</div></div>`;
  const none = h.burnout >= 95 ? 'You are burnt out. Rest first.' : null;
  const did = k => usedThisYear(G, `hu_${h.id}_${k}`) ? 'Done this year.' : null;
  const w = h.work;
  const goal = h.id === 'politics' ? d.ladder[h.office + 1] : null;
  const o = [];
  if (!w) o.push(optionButton({ label: d.work.start, desc: h.id === 'politics' && goal ? `Next office: ${goal[0]}.` : `Every ${d.work.noun} starts here.`, act: 'hustle_work', args: [h.id, 'start'], locked: h.id === 'politics' && !goal ? 'You have reached the top.' : did('start') || none }));
  else {
    if (w.progress < 100) o.push(optionButton({ label: d.work.push, desc: 'A year of steady progress.', act: 'hustle_work', args: [h.id, 'push'], locked: did('push') || none }));
    o.push(optionButton({ label: d.work.polish, desc: 'Quality. This is where good ones come from.', act: 'hustle_work', args: [h.id, 'polish'], locked: did('polish') || none }));
    o.push(optionButton({ label: d.work.release, desc: w.progress >= 100 ? 'It is ready. Are you?' : '', act: 'hustle_work', args: [h.id, 'release'], locked: w.progress < 100 ? `${Math.round(w.progress)}% finished.` : none }));
    o.push(optionButton({ label: 'Abandon it', desc: 'Not everything needs to be finished.', act: 'hustle_work', args: [h.id, 'drop'] }));
  }
  for (const m of d.moves) o.push(optionButton({ label: m[1], desc: m[2], act: 'hustle_do', args: [h.id, m[0]], fx: m[4].money < 0 ? [[fmtMoney(-m[4].money), 'cost']] : m[4].heat ? [['Heat', 'down']] : [], locked: usedThisYear(G, `hu_${h.id}_${m[0]}`) ? 'Done this year.' : m[4].money < 0 && G.person.money < -m[4].money ? `Needs ${fmtMoney(-m[4].money)}.` : none }));
  if (HUSTLE_GOODS[h.id]) o.unshift(optionButton({ label: `Stock up (${HUSTLE_GOODS[h.id].filter((_, i) => usedThisYear(G, `hs_${h.id}_${i}`)).length}/${HUSTLE_GOODS[h.id].length})`, icon: '📦', desc: HUSTLE_GOODS[h.id].map((_, i) => hgood(h.id, i).name).join(', ') + '.', act: 'popup_open', args: ['hustle_stock', h.id] }));
  o.push(optionButton({ label: 'Rest', desc: 'Burnout -35.', act: 'hustle_work', args: [h.id, 'rest'], locked: did('rest') || (h.burnout < 5 ? 'You are fresh.' : null) }));
  return `${head}${kvRow('Next', next ? `${next[1]} at ${next[0].toLocaleString('en-US')} ${d.crowd}` : goal ? `${goal[0]}, ${fmtMoney(goal[1])} a year` : 'Nothing above this')}
    ${h.id === 'startup' ? kvRow('Company value', `${fmtMoney(startupValue(h))}, you own ${h.stake}%`) : ''}
    ${hustleTabs(h)}${HUSTLE_TAB === 'projects' ? `${renderHired(h)}${momentButton(h) ? `<div class="opts">${momentButton(h)}</div>` : ''}` : ''}${HUSTLE_TAB === 'page' && HUSTLE_PAGES[h.id] ? HUSTLE_PAGES[h.id][1](h) : ''}${HUSTLE_TAB !== 'you' ? '' : `
    ${d.skills.map(k => statBar(k[1], h.skills[k[0]])).join('')}${statBar('Reputation', h.rep)}${h.id === 'politics' ? statBar('Support', h.support) : ''}${statBar('Burnout', h.burnout, true)}
    ${h.works.length ? `<p class="eyebrow" style="margin-top:14px">So far</p>${h.works.slice(-6).reverse().map(x => kvRow(esc(x.name), `${{ flop: 'Flop', fine: 'Fine', hit: 'Hit', smash: 'Sensation' }[x.result]}, age ${x.age}`)).join('')}` : ''}`}${HUSTLE_TAB !== 'own' ? '' : `
    ${w ? `<p class="eyebrow" style="margin-top:12px">${cap(d.work.noun)}: ${esc(w.name)}</p>${statBar('Progress', w.progress)}${statBar('Quality', w.quality)}` : ''}
    <div class="opts" style="margin-top:12px">${o.join('')}</div>`}
    <div class="row wrap">${actBtn('Leave', 'popup_open', ['hustle_leave', h.id])}</div></div>`;
}
function renderHustles() {
  const p = G.person;
  const list = p.hustles.list;
  if (list.length && !list.some(h => h.id === HUSTLE_OPEN)) HUSTLE_OPEN = list[0].id;
  const hours = weekHours(G);
  const groups = [...new Set(HUSTLES.map(h => h.group))];
  return `${list.map(renderHustleCard).join('')}
    <div class="card"><h2>${list.length ? 'Other callings' : 'Callings'}</h2><div class="muted small">Not jobs, exactly. Most pay badly for years. A few change everything. One at a time. The others wait, on hold, for as long as you like.</div>
      ${kvRow('Your week', `<span class="${hours > 60 ? 'debt' : ''}">${hours} of 60 hours</span>`)}
      ${groups.map(g => `<p class="eyebrow" style="margin-top:12px">${g}</p><div class="opts">${HUSTLES.filter(d => d.group === g && !list.some(h => h.id === d.id)).map(d => optionButton({ icon: d.icon, label: d.name, desc: d.desc, fx: [[`${d.hours} hours a week`]].concat(d.cost ? [[fmtMoney(d.cost), 'cost']] : []), act: 'popup_open', args: ['hustle_new', d.id, 0, {}], locked: hustleBlocker(G, d) })).join('')}</div>`).join('')}</div>`;
}
registerTab({ id: 'hustles', label: 'Hustles', order: 42, show: s => s.person.age >= 13, render: () => renderCareer() });
