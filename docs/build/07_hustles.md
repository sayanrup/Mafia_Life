# Build phase 7: 13 hustles

Callings beside or instead of a job. Four in a lifetime, as in Verdant.

**Model:** Haiku, low effort. **Steps:** 5. **Files changed:** `css/theme.css`, `index.html`, `js/hustles.js`, `js/hustles_data.js`, `js/ui.js`.

Read `docs/build/00_START_HERE.md` sections 2 and 3 first. Do the steps in order. Copy every block exactly, without the `~~~~` lines around it.

## What the player gets

- Author, musician, actor, game maker, video creator, comic artist, restaurant, start-up, politics, gem dealer, farm, your own practice, guru
- A project to start, work on, polish and release, and a result with a story
- Six moves a year, skills, a crowd, reputation, burnout, royalties
- Elections from town councillor to president. Start-ups that raise money and sell

## How it is put together

- `js/hustles_data.js` holds the 13. `js/hustles.js` is one engine.
- Growth is measured against the third tier (`crowdSize`), so every hustle climbs at its own size.
- `weekHours` adds job, studies, hustles and businesses. Over 60 costs stress.

## Step 7.1: Create `js/hustles.js` (330 lines)

Create the file with the Write tool. Use exactly this content.

~~~~js
/* ============================================================
   SECOND CHANCE - hustles: the shared engine

   person.hustles = { started: [ids], list: [{ id, name, choices: {},
     skills: {}, crowd, rep, burnout, work: { name, progress, quality },
     works: [{ name, result, age, tail }], earned, years, paused,
     office, raised, stake }] }
   At most four in a lifetime. Six moves a year each. Hours a week over
   60 (job, studies and hustles together) wear you out.
   ============================================================ */

const HUSTLE_LIMIT = 4;
const HUSTLE_MOVES = 6;

function hustleOf(s, id) { return s.person.hustles.list.find(h => h.id === id); }
function weekHours(s) {
  const p = s.person;
  let t = p.education.enrolled ? 25 : 0;
  if (p.job) t += p.job.partTime ? 15 : p.job.hours === 'four' ? 32 : 40;
  for (const h of p.hustles.list) if (!h.paused) t += HUSTLES_BY_ID[h.id].hours;
  for (const b of p.biz || []) t += b.manager ? 3 : 18;
  return t;
}
// Fame across everything you do, 0-100.
function fameOf(s) {
  const crowd = s.person.hustles.list.filter(h => ['author', 'music', 'actor', 'games', 'creator', 'comics', 'guru', 'politics'].includes(h.id)).reduce((t, h) => t + h.crowd, 0);
  return Math.round(clamp(Math.log10(1 + crowd / 100) * 18, 0, 100));
}
function hustleBlocker(s, d) {
  const p = s.person;
  const n = d.needs;
  if (p.prison && d.id !== 'author') return 'Not from prison.';
  if (p.hustles.started.length >= HUSTLE_LIMIT && !p.hustles.started.includes(d.id)) return 'You have started four. That is a lifetime\'s worth.';
  if (n.age && p.age < n.age) return `Needs age ${n.age}.`;
  for (const k of ['smarts', 'creative', 'looks', 'karma']) if (n[k] && p.stats[k] < n[k]) return `Needs ${cap(k)} ${n[k]}. You have ${Math.round(p.stats[k])}.`;
  if (n.field && !n.field.some(f => (p.experience[f] || 0) >= 3)) return `Needs three years of work in ${n.field.map(f => JOB_FIELDS[f].toLowerCase()).join(', ')}.`;
  if (n.land && !p.homes.some(h => h.kind === 'land' || h.name === 'Farmhouse')) return 'Needs land or a farmhouse. Look under Property.';
  if (p.money < d.cost) return `Needs ${fmtMoney(d.cost)}. You have ${fmtMoney(p.money)}.`;
  return null;
}
function hustleTier(d, h) { let t = 0; d.tiers.forEach((x, i) => { if (h.crowd >= x[0]) t = i; }); return t; }
function hustleMoves(s, id) { return HUSTLE_MOVES - ((s.groupUsed && s.groupUsed['hustle_' + id]) || 0); }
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
  return { title: 'Ready?', text: `${d.name}. About ${d.hours} hours a week. You can start ${HUSTLE_LIMIT - s.person.hustles.started.length} more in this life, counting this one.`, options: [{ label: 'Begin', fx: d.cost ? [[fmtMoney(d.cost), 'cost']] : [], act: 'hustle_start', args: [id, picks], locked: block }], close: 'Not now' };
});
function startHustle(s, id, picks) {
  const d = HUSTLES_BY_ID[id];
  const err = hustleBlocker(s, d);
  if (err || hustleOf(s, id)) return { ok: false, text: err || 'You already do this.' };
  const h = { id, name: d.name, choices: Object.assign({}, picks), skills: {}, crowd: 0, rep: 40, burnout: 0, work: null, works: [], earned: 0, years: 0, paused: false, office: -1, raised: 0, stake: 100, support: 10 };
  d.skills.forEach(k => { h.skills[k[0]] = 10; });
  for (const [key, , opts] of d.setup) { const o = opts.find(x => x[0] === h.choices[key]) || opts[0]; h.choices[key] = o[0]; for (const [k, v] of Object.entries(o[3])) h.skills[k] += v; }
  s.person.money -= d.cost;
  if (h.choices.money === 'angel') { s.person.money += 50000; h.stake = 88; h.raised = 50000; }
  s.person.hustles.started.push(id);
  s.person.hustles.list.push(h);
  log(s, `You started out as ${/^(Author|Actor)/.test(d.name) ? 'an' : 'a'} ${{ music: 'musician', games: 'game maker', restaurant: 'restaurant owner', startup: 'start-up founder', politics: 'politician', farm: 'farmer', practice: 'practice owner' }[id] || d.name.toLowerCase()}.`, 'milestone');
  return { ok: true, title: d.name, text: pick(['You told three people. Two of them asked about your real job.', 'You cleared a table and sat down at it. It has begun.', 'Nobody is watching yet. It is the best time.']) };
}
registerAct('hustle_start', (s, id, picks) => startHustle(s, id, picks));

/* ---------------- Moves ---------------- */

function applyHustleFx(s, h, d, fx, good) {
  const stats = {};
  const out = [];
  for (const [k, v] of Object.entries(fx)) {
    if (d.skills.some(x => x[0] === k)) { const g = v > 0 ? Math.max(1, Math.round(v * (1.15 - h.skills[k] / 110))) : v; h.skills[k] = clamp(h.skills[k] + g, 0, 100); out.push(`${d.skills.find(x => x[0] === k)[1]} ${g > 0 ? '+' : ''}${g}`); }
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
function startupValue(h) { return Math.round((h.crowd * 260 + skillAvg(HUSTLES_BY_ID.startup, h) * 9000 + h.raised * 0.8) * (0.6 + h.rep / 120)); }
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
  if (hustleMoves(s, id) <= 0) return false;
  s.groupUsed = s.groupUsed || {};
  s.groupUsed['hustle_' + id] = (s.groupUsed['hustle_' + id] || 0) + 1;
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
  const good = !m[3] || (isSkill ? chance(clamp(0.38 + h.skills[m[3]] / 150, 0.2, 0.95)) : statCheck(s.person.stats[m[3]] + 10, 45));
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
  if (what === 'rest') { if (!useHustleMove(s, id)) return null; h.burnout = clamp(h.burnout - 25, 0, 100); adjust(s, { stress: -6 }); return { ok: true, title: 'A rest', text: 'You did something with no point to it at all. Burnout -25.' }; }
  if (what === 'start') {
    if (w || !useHustleMove(s, id)) return null;
    const used = h.works.map(x => x.name);
    const free = d.work.names.filter(n => !used.includes(n));
    const name = free.length ? pick(free) : `${pick(d.work.names)}, again`;
    h.work = { name, progress: 10, quality: Math.round(skillAvg(d, h) * 0.5) };
    return { ok: true, title: name, text: `${d.work.start}: done. It has a name now, "${name}", and that makes it harder to abandon.` };
  }
  if (!w) return null;
  const tired = h.burnout > 70 ? 0.5 : 1;
  if (what === 'push') {
    if (!useHustleMove(s, id)) return null;
    const g = Math.round((18 + skillAvg(d, h) / 6 + rand(-4, 6)) * tired);
    w.progress = clamp(w.progress + g, 0, 100);
    h.burnout = clamp(h.burnout + 7, 0, 100);
    const k = pick(d.skills)[0];
    h.skills[k] = clamp(h.skills[k] + rand(1, 2), 0, 100);
    return { ok: true, title: w.name, text: `${pick(['It moved.', 'Slowly, and then all at once.', 'You looked up and it was dark.', 'Two good days, one bad one.'])} Progress +${g}.` };
  }
  if (what === 'polish') {
    if (!useHustleMove(s, id)) return null;
    const g = Math.round((8 + skillAvg(d, h) / 7 + rand(-2, 4)) * tired * (1.2 - w.quality / 130));
    w.quality = clamp(w.quality + Math.max(1, g), 0, 100);
    h.burnout = clamp(h.burnout + 5, 0, 100);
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
registerAct('hustle_pause', (s, id) => { const h = hustleOf(s, id); if (!h) return null; h.paused = !h.paused; return { ok: true, text: h.paused ? 'You stepped back. It will be here, with its arms folded.' : 'You blew the dust off and sat back down.' }; });
registerAct('hustle_quit', (s, id) => { s.person.hustles.list = s.person.hustles.list.filter(h => h.id !== id); log(s, `You gave up on ${HUSTLES_BY_ID[id].name.toLowerCase()} for good.`, 'career'); return { ok: true, text: 'It is a relief, and then on Sunday evening it is not.' }; });
registerPopup('hustle_leave', (s, id) => {
  const h = hustleOf(s, id);
  if (!h) return null;
  const o = [{ label: h.paused ? 'Go back to it' : 'Step back for now', desc: h.paused ? '' : 'Keeps everything. Your crowd drifts.', act: 'hustle_pause', args: [id] }];
  if (id === 'startup') o.push({ label: `Sell the company for about ${fmtMoney(startupValue(h) * h.stake / 100)}`, desc: `You own ${h.stake}%.`, act: 'hustle_exit', args: [id], locked: h.crowd < 300 ? 'Needs 300 customers.' : null });
  o.push({ label: 'Give it up for good', desc: 'It still counts as one of your four.', act: 'hustle_quit', args: [id] });
  return { title: HUSTLES_BY_ID[id].name, options: o };
});

/* ---------------- Every year ---------------- */

const HUSTLE_EVENTS = [
  ['Someone copied you. They did it worse, and got more attention.', { crowd: -3, burnout: 5 }], ['A stranger wrote to say you got them through a bad year.', { rep: 5, burnout: -12 }], ['You were asked to speak at your old school. Nobody remembered you, and then everybody did.', { rep: 4, crowd: 3 }],
  ['Your oldest fan turned eighty and asked for a photograph.', { rep: 3, happiness: 3 }], ['An old opinion of yours was found and passed around.', { rep: -10, crowd: -5 }], ['A cousin wants a job.', { burnout: 5 }], ['You had one perfect day of work. You will spend years trying to repeat it.', { quality: 8, burnout: -5 }], ['A rival said something kind about you, in public, which was worse.', { rep: 6 }]
];
function yearHustle(s, h) {
  const d = HUSTLES_BY_ID[h.id];
  h.years++;
  const crowdLoss = h.paused ? 0.18 : h.id === 'politics' ? 0.03 : 0.04;
  h.crowd = Math.max(0, Math.round(h.crowd * (1 - crowdLoss)));
  h.burnout = clamp(h.burnout - 12, 0, 100);
  h.rep = clamp(Math.round(h.rep + (45 - h.rep) * 0.06), 0, 100);
  let income = 0;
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

function renderHustleCard(h) {
  const d = HUSTLES_BY_ID[h.id];
  const t = hustleTier(d, h);
  const next = d.tiers[t + 1];
  const office = h.office >= 0 ? d.ladder[h.office][0] : null;
  const chosen = d.setup.map(([k, , o]) => (o.find(x => x[0] === h.choices[k]) || o[0])[1]).join(', ');
  const head = `<div class="card"><h2>${d.icon} ${d.name}</h2><div class="muted">${office || d.tiers[t][1]}. ${chosen}.${h.paused ? ' On hold.' : ''}</div>
    ${kvRow(cap(d.crowd), h.crowd.toLocaleString('en-US'))}${kvRow('Earned so far', fmtMoney(h.earned))}`;
  if (HUSTLE_OPEN !== h.id && G.person.hustles.list.length > 1) return `${head}<div class="row"><button onclick="uiHustle('${h.id}')">Open</button></div></div>`;
  if (h.paused) return `${head}<div class="row wrap">${actBtn('Go back to it', 'hustle_pause', [h.id])}${actBtn('Leave', 'popup_open', ['hustle_leave', h.id])}</div></div>`;
  const left = hustleMoves(G, h.id);
  const none = left <= 0 ? 'No moves left this year.' : null;
  const w = h.work;
  const goal = h.id === 'politics' ? d.ladder[h.office + 1] : null;
  const o = [];
  if (!w) o.push(optionButton({ label: d.work.start, desc: h.id === 'politics' && goal ? `Next office: ${goal[0]}.` : `Every ${d.work.noun} starts here.`, act: 'hustle_work', args: [h.id, 'start'], locked: h.id === 'politics' && !goal ? 'You have reached the top.' : none }));
  else {
    if (w.progress < 100) o.push(optionButton({ label: d.work.push, desc: 'Progress. You can do this more than once.', act: 'hustle_work', args: [h.id, 'push'], locked: none }));
    o.push(optionButton({ label: d.work.polish, desc: 'Quality. This is where good ones come from.', act: 'hustle_work', args: [h.id, 'polish'], locked: none }));
    o.push(optionButton({ label: d.work.release, desc: w.progress >= 100 ? 'It is ready. Are you?' : '', act: 'hustle_work', args: [h.id, 'release'], locked: w.progress < 100 ? `${Math.round(w.progress)}% finished.` : none }));
    o.push(optionButton({ label: 'Abandon it', desc: 'Not everything needs to be finished.', act: 'hustle_work', args: [h.id, 'drop'] }));
  }
  for (const m of d.moves) o.push(optionButton({ label: m[1], desc: m[2], act: 'hustle_do', args: [h.id, m[0]], fx: m[4].money < 0 ? [[fmtMoney(-m[4].money), 'cost']] : m[4].heat ? [['Heat', 'down']] : [], locked: usedThisYear(G, `hu_${h.id}_${m[0]}`) ? 'Done this year.' : m[4].money < 0 && G.person.money < -m[4].money ? `Needs ${fmtMoney(-m[4].money)}.` : none }));
  o.push(optionButton({ label: 'Rest', desc: 'Burnout -25.', act: 'hustle_work', args: [h.id, 'rest'], locked: h.burnout < 5 ? 'You are fresh.' : none }));
  return `${head}${kvRow('Next', next ? `${next[1]} at ${next[0].toLocaleString('en-US')} ${d.crowd}` : goal ? `${goal[0]}, ${fmtMoney(goal[1])} a year` : 'Nothing above this')}
    ${h.id === 'startup' ? kvRow('Company value', `${fmtMoney(startupValue(h))}, you own ${h.stake}%`) : ''}
    ${d.skills.map(k => statBar(k[1], h.skills[k[0]])).join('')}${statBar('Reputation', h.rep)}${h.id === 'politics' ? statBar('Support', h.support) : ''}${statBar('Burnout', h.burnout, true)}
    ${w ? `<p class="eyebrow" style="margin-top:12px">${cap(d.work.noun)}: ${esc(w.name)}</p>${statBar('Progress', w.progress)}${statBar('Quality', w.quality)}` : ''}
    <p class="eyebrow" style="margin-top:12px">${left > 0 ? `${left} of ${HUSTLE_MOVES} moves left this year` : 'No moves left this year'}</p><div class="opts">${o.join('')}</div>
    ${h.works.length ? `<p class="eyebrow" style="margin-top:14px">So far</p>${h.works.slice(-6).reverse().map(x => kvRow(esc(x.name), `${{ flop: 'Flop', fine: 'Fine', hit: 'Hit', smash: 'Sensation' }[x.result]}, age ${x.age}`)).join('')}` : ''}
    <div class="row wrap">${actBtn('Leave', 'popup_open', ['hustle_leave', h.id])}</div></div>`;
}
function renderHustles() {
  const p = G.person;
  const list = p.hustles.list;
  if (list.length && !list.some(h => h.id === HUSTLE_OPEN)) HUSTLE_OPEN = list[0].id;
  const hours = weekHours(G);
  const groups = [...new Set(HUSTLES.map(h => h.group))];
  return `${list.map(renderHustleCard).join('')}
    <div class="card"><h2>${list.length ? 'Other callings' : 'Callings'}</h2><div class="muted small">Not jobs, exactly. Most pay badly for years. A few change everything. You can start ${HUSTLE_LIMIT} in a lifetime, and you have started ${p.hustles.started.length}.</div>
      ${kvRow('Your week', `<span class="${hours > 60 ? 'debt' : ''}">${hours} of 60 hours</span>`)}
      ${groups.map(g => `<p class="eyebrow" style="margin-top:12px">${g}</p><div class="opts">${HUSTLES.filter(d => d.group === g && !list.some(h => h.id === d.id)).map(d => optionButton({ icon: d.icon, label: d.name, desc: d.desc, fx: [[`${d.hours} hours a week`]].concat(d.cost ? [[fmtMoney(d.cost), 'cost']] : []), act: 'popup_open', args: ['hustle_new', d.id, 0, {}], locked: hustleBlocker(G, d) })).join('')}</div>`).join('')}</div>`;
}
registerTab({ id: 'hustles', label: 'Hustles', order: 42, show: s => s.person.age >= 13, render: () => renderHustles() });
~~~~

## Step 7.2: Create `js/hustles_data.js` (129 lines)

Create the file with the Write tool. Use exactly this content.

~~~~js
/* ============================================================
   SECOND CHANCE - the 13 hustles
   hustle(id, {
     icon, name, group, desc, risk, hours, cost,
     needs   : { age, smarts, creative, looks, karma, hobby, field (3 years), fame }
     setup   : [[key, title, [[id, label, desc, { skillId: +n }]]]]
     skills  : [[id, label]]
     crowd   : what your followers are called
     work    : { noun, names: [], start, push, polish, release, verb }
     moves   : [[id, label, desc, skill or stat, effects, good, bad]]
     results : { flop, fine, hit, smash } lines ({n} is the name)
     pay     : money for one point of success, before the crowd counts
     tail    : share of it that comes again next year
     tiers   : [[crowd needed, title, steady yearly income]]
     ladder  : politics only, [title, salary, support needed]
   })
   effects: skill ids, plus crowd (%), rep, burnout, money, progress,
            quality and any stat
   ============================================================ */

const HUSTLES = [];
function hustle(id, def) { HUSTLES.push(Object.assign({ id, needs: {}, setup: [], hours: 20, cost: 0, tail: 0.5 }, def)); }

hustle('author', { icon: '✍️', name: 'Author', group: 'Creative', desc: 'You, a chair, and three hundred pages that do not exist yet.', risk: 'Most books are read by nine people.', needs: { age: 16, smarts: 35 }, hours: 15,
  setup: [['genre', 'What do you write?', [['crime', 'Crime', 'Someone is dead by page four.', { plot: 8 }], ['romance', 'Romance', 'They hate each other. For now.', { voice: 8 }], ['fantasy', 'Fantasy', 'There is a map at the front.', { plot: 5, voice: 3 }], ['literary', 'Literary', 'Nothing happens, beautifully.', { voice: 10 }], ['memoir', 'Memoir', 'Your family will ring.', { research: 8 }]]]],
  skills: [['voice', 'Voice'], ['plot', 'Plot'], ['research', 'Research']], crowd: 'readers',
  work: { noun: 'book', names: ['The Salt Year', 'A Door in the Orchard', 'Nobody\'s Lighthouse', 'What the River Kept', 'The Second Wife\'s Garden', 'Ninety Winters', 'The Quiet Engine', 'Small Hours', 'The Map of My Mother', 'Left Luggage'], start: 'Start a new book', push: 'Write', polish: 'Rewrite', release: 'Send it out', verb: 'published' },
  moves: [['workshop', 'Join a workshop', 'Eight writers and one box of tissues.', 'creative', { voice: 6, plot: 4 }, 'They cut your first page. They were right.', 'A man told you it needed a dragon.'], ['archive', 'Spend a month in the archive', 'Dust, gloves, one astonishing letter.', null, { research: 9, quality: 5 }, 'You found the letter.', ''], ['tour', 'Read in bookshops', 'Folding chairs.', 'looks', { crowd: 12, rep: 4, burnout: 6 }, 'Someone had driven for three hours.', 'It was you and the bookseller. You had a lovely time.'], ['ghost', 'Ghostwrite for somebody famous', 'He has not read it either.', null, { money: 14000, voice: 2, burnout: 8 }, 'It was number one for a month. You bought it, for the shelf.', '']],
  results: { flop: '{n} sold forty copies. Your aunt bought six.', fine: '{n} did quietly well. A stranger wrote to you about chapter nine.', hit: 'You saw someone reading {n} on a train, and missed your stop.', smash: '{n} is everywhere. They are making the film. You do not recognise the dog.' }, pay: 260, tail: 0.62,
  tiers: [[0, 'Unpublished', 0], [2000, 'Published author', 2000], [40000, 'Name on the spine', 14000], [400000, 'Bestseller', 90000], [4000000, 'Household name', 600000]] });

hustle('music', { icon: '🎸', name: 'Musician', group: 'Creative', desc: 'Three chords, a van and a drummer who is always late.', risk: 'You will play to a dog. It will leave.', needs: { age: 14, creative: 35 }, hours: 20,
  setup: [['genre', 'What do you play?', [['pop', 'Pop', 'It will be in their heads for years.', { stage: 6 }], ['rock', 'Rock', 'Loud, sincere, sweaty.', { stage: 8 }], ['rap', 'Hip-hop', 'Every word, on time.', { writing: 9 }], ['electronic', 'Electronic', 'You press play. It is harder than it looks.', { studio: 10 }], ['folk', 'Folk', 'Somebody drowns in verse three.', { writing: 8 }], ['country', 'Country', 'The truck, the dog, the rain.', { writing: 5, stage: 4 }]]], ['act', 'On your own?', [['solo', 'Solo', 'All the glory, all the lifting.', { stage: 3 }], ['band', 'In a band', 'Four people, one opinion each.', { studio: 3, writing: 2 }]]]],
  skills: [['writing', 'Songwriting'], ['stage', 'Stage'], ['studio', 'Studio']], crowd: 'fans',
  work: { noun: 'album', names: ['Paper Planes at Midnight', 'Bad Weather', 'Songs for the Night Bus', 'Honey and Rust', 'The Neighbours Complained', 'Eleven Rooms', 'Slow Fire', 'Lost Property', 'Good Morning, Trouble', 'Tin Hearts'], start: 'Start an album', push: 'Write and record', polish: 'Mix it again', release: 'Release it', verb: 'released' },
  moves: [['gig', 'Play every night for a month', 'Pubs, weddings, one prison.', 'stage', { stage: 7, crowd: 11, money: 1800, burnout: 10 }, 'By the last night they knew the words.', 'The prison was the best crowd.'], ['single', 'Put out one song', 'Just to see.', 'writing', { crowd: 16, rep: 3 }, 'A stranger danced to it in a kitchen, and filmed it.', 'It has been played four times. Three were you.'], ['teach', 'Give lessons', 'Tuesdays, small hands.', null, { money: 3500, karma: 3, studio: 2 }, 'She is better than you already. She is nine.', ''], ['feud', 'Pick a fight with a rival', 'It is good for both of you.', 'happiness', { crowd: 18, rep: -8, karma: -3 }, 'You both sold out. You had dinner about it.', 'He was very ill, as it turned out.']],
  results: { flop: '{n} came out on a Tuesday. It is still Tuesday.', fine: '{n} found its people. There are not many, but they are loud.', hit: 'They played {n} in a supermarket, and you stood among the soup and cried.', smash: '{n} was the summer. Nobody alive can think of that year without it.' }, pay: 230, tail: 0.5,
  tiers: [[0, 'Busker', 0], [3000, 'Local act', 3000], [50000, 'Touring act', 26000], [600000, 'Headliner', 190000], [6000000, 'Stadium act', 1600000]] });

hustle('actor', { icon: '🎭', name: 'Actor', group: 'Creative', desc: 'You will be told no by people eating salad.', risk: 'You may be Third Policeman for ever.', needs: { age: 14, creative: 30 }, hours: 20,
  setup: [['path', 'Where do you want to be?', [['stage', 'The stage', 'No second take.', { craft: 9 }], ['screen', 'Film and television', 'Hurry up, and wait.', { camera: 9 }], ['voice', 'Voice work', 'You are the badger.', { voice: 10 }]]]],
  skills: [['craft', 'Craft'], ['camera', 'Presence'], ['voice', 'Voice']], crowd: 'followers',
  work: { noun: 'role', names: ['The Second Son', 'Captain Marrow', 'The Widow\'s Lawyer', 'Room 9', 'Winter in Tallow', 'The Last Ferry', 'Mister Finch', 'Cold Harbour', 'Dearest Enemy', 'The Understudy'], start: 'Audition for a part', push: 'Rehearse', polish: 'Find the character', release: 'Opening night', verb: 'played' },
  moves: [['class', 'Take a class', 'You will be asked to be a tree.', null, { craft: 6, camera: 3 }, 'You were, everyone agreed, a tree.', ''], ['advert', 'Do an advert', 'For cat food.', 'looks', { money: 9000, crowd: 6, rep: -3 }, 'Strangers now meow at you.', 'The cat got the part.'], ['agent', 'Find a better agent', 'She answers on the first ring.', 'craft', { rep: 12, crowd: 5 }, '"Darling," she said, "who did this to you?"', 'He has eighty clients and one good chair.'], ['redcarpet', 'Go to everything', 'Shoes that hurt.', 'looks', { crowd: 14, burnout: 7 }, 'You were photographed laughing at nothing.', 'You were photographed eating.']],
  results: { flop: '{n} closed after a week. The set is in somebody\'s garden.', fine: '"Solid," said a newspaper about {n}. You had it on your fridge.', hit: 'For {n}, they stood up. You forgot to bow.', smash: '{n} won you a small gold man. You keep him in the bathroom, like everybody does.' }, pay: 340, tail: 0.25,
  tiers: [[0, 'Unknown', 0], [2500, 'Working actor', 4000], [50000, 'Familiar face', 34000], [700000, 'Star', 320000], [7000000, 'Legend', 2400000]] });

hustle('games', { icon: '🎮', name: 'Game maker', group: 'Creative', desc: 'One bedroom, one dream, four thousand bugs.', risk: 'One in forty makes real money.', needs: { age: 14, smarts: 40 }, hours: 25,
  setup: [['kind', 'What do you make?', [['cozy', 'Cosy ones', 'You water things.', { design: 7 }], ['puzzle', 'Puzzles', 'They will shout, then feel clever.', { design: 9 }], ['horror', 'Frightening ones', 'It is behind you. It is always behind you.', { art: 7 }], ['roguelike', 'Ones you lose', 'Again. Again. Again.', { code: 8 }], ['story', 'Stories', 'You will cry about a lamp.', { art: 5, design: 4 }], ['tycoon', 'Running things', 'A spreadsheet with a hat.', { code: 5, design: 4 }]]]],
  skills: [['code', 'Code'], ['design', 'Design'], ['art', 'Art']], crowd: 'players',
  work: { noun: 'game', names: ['Moss Harbour', 'The Last Lamplighter', 'Teacup Dungeon', 'Do Not Feed the Moon', 'Signal Hill', 'Rust & Radishes', 'Small Gods Club', 'Night Ferry', 'Badger Post', 'One More Stair'], start: 'Start a new game', push: 'Build', polish: 'Fix and polish', release: 'Launch', verb: 'launched' },
  moves: [['jam', 'Enter a game jam', 'Forty-eight hours, one shower.', 'code', { code: 6, design: 6, burnout: 8 }, 'You made something silly and perfect.', 'It crashes. It crashes beautifully.'], ['devlog', 'Show your work', 'A video about grass.', 'happiness', { crowd: 14 }, 'Nine thousand people care about your grass.', 'One comment: "why grass".'], ['crunch', 'Crunch', 'Sleep is for launch day.', null, { progress: 22, burnout: 24, health: -4 }, 'You saw the sun, once, through the blind.', ''], ['contract', 'Take contract work', 'Buttons for a bank.', null, { money: 16000, code: 3 }, 'They wanted the button bigger.', '']],
  results: { flop: '{n} sold thirty-one copies. One review: "it is a game".', fine: '{n} paid the rent for a while, and somebody drew the badger.', hit: 'A streamer played {n} for nine hours, and by morning you had a problem with tax.', smash: 'Grandmothers play {n}. There is a tattoo. There are several tattoos.' }, pay: 420, tail: 0.55,
  tiers: [[0, 'Bedroom developer', 0], [3000, 'Small studio', 2000], [60000, 'Known studio', 40000], [900000, 'Beloved studio', 380000], [9000000, 'Industry legend', 3200000]] });

hustle('creator', { icon: '📹', name: 'Video creator', group: 'Creative', desc: 'Hello everybody, and welcome back.', risk: 'The algorithm giveth.', needs: { age: 13 }, hours: 18,
  setup: [['style', 'What are your videos?', [['comedy', 'Comedy', 'You fall over well.', { charm: 8 }], ['teach', 'How things work', 'Twelve minutes on bridges.', { edit: 5, ideas: 4 }], ['games', 'Playing games', 'Screaming, professionally.', { charm: 5, edit: 4 }], ['food', 'Cooking', 'Butter. More butter.', { ideas: 7 }], ['beauty', 'Beauty', 'You are glowing, apparently.', { edit: 8 }], ['crime', 'True crime', 'In a soothing voice.', { ideas: 8 }]]]],
  skills: [['ideas', 'Ideas'], ['charm', 'Charm'], ['edit', 'Editing']], crowd: 'subscribers',
  work: { noun: 'series', names: ['One Hundred Days of Soup', 'I Asked a Stranger', 'The Smallest House', 'Every Bridge in the City', 'Learning to Fall', 'What Is That Noise', 'My Neighbour\'s Garden', 'Twelve Bad Ideas', 'Night Shift', 'The Long Walk'], start: 'Plan a series', push: 'Film', polish: 'Edit', release: 'Upload', verb: 'uploaded' },
  moves: [['trend', 'Do the dance', 'You know the one.', 'looks', { charm: 5, crowd: 18, rep: -3 }, 'Eleven million people watched you miss a chair.', 'You did last month\'s dance.'], ['sponsor', 'Take a sponsor', 'This video is brought to you by mattresses.', null, { money: 6000, rep: -4 }, 'You have six mattresses now.', ''], ['collab', 'Work with someone bigger', 'Stand slightly behind them.', 'charm', { crowd: 20, edit: 5, ideas: 4 }, 'Half of theirs are now half yours.', 'They cut you out. You can see your elbow.'], ['break', 'Log off for a month', 'They will wait. Probably.', null, { burnout: -35, crowd: -6, happiness: 6, ideas: 5 }, 'You noticed there is a tree outside your window.', '']],
  results: { flop: '{n} was recommended to nobody, at three in the morning.', fine: '{n} did what they usually do. The comments were kind.', hit: 'A man in a shop said your own catchphrase to you, from {n}.', smash: '{n} was on the news. The newsreader did the voice.' }, pay: 150, tail: 0.4,
  tiers: [[0, 'Nobody yet', 0], [1000, 'Small channel', 600], [50000, 'Full-time creator', 30000], [1000000, 'Famous online', 310000], [10000000, 'Famous everywhere', 2600000]] });

hustle('comics', { icon: '🖋️', name: 'Comic artist', group: 'Creative', desc: 'Nineteen pages a week. Your wrist has a name for you.', risk: 'Deadlines eat people.', needs: { age: 14, creative: 45 }, hours: 28,
  setup: [['kind', 'What do you draw?', [['heroes', 'Heroes', 'Capes are hard.', { line: 7 }], ['school', 'School life', 'It is always nearly summer.', { story: 7 }], ['monsters', 'Monsters', 'They are lonely, mostly.', { line: 5, story: 4 }], ['sport', 'Sport', 'One shot, eleven pages.', { pace: 9 }]]]],
  skills: [['line', 'Line'], ['story', 'Story'], ['pace', 'Pace']], crowd: 'readers',
  work: { noun: 'volume', names: ['Iron Petal', 'The Boy Who Swallowed Winter', 'Goalkeeper', 'Kitchen Witch', 'Twelve O\'Clock Monsters', 'Paper Samurai', 'My Enemy Is a Cat', 'Under the Tram', 'The Ninth Bell', 'Hello, Giant'], start: 'Start a volume', push: 'Draw', polish: 'Redraw', release: 'Hand it in', verb: 'printed' },
  moves: [['assistant', 'Hire an assistant', 'They do the windows.', null, { money: -9000, progress: 20, burnout: -8 }, 'He draws rain better than you. You have not told him.', ''], ['con', 'Take a table at a convention', 'Someone will be dressed as your villain.', 'happiness', { crowd: 13, money: 2500 }, 'Someone was dressed as your villain. She was four.', 'You were next to the toilets.'], ['study', 'Fill a sketchbook', 'Hands. Only hands.', null, { line: 8 }, 'Hands are still impossible.', ''], ['editor', 'Argue with your editor', 'She says the cat has to go.', 'smarts', { story: 7, rep: 5 }, 'The cat stayed. The cat is now the main character.', 'The cat went. There were letters about the cat.']],
  results: { flop: '{n} was cancelled in the middle of a punch.', fine: '{n} came ninth in the readers\' poll. Ninth!', hit: 'Children draw {n} on their pencil cases.', smash: '{n} is a cartoon, a lunchbox and a small theme park.' }, pay: 270, tail: 0.6,
  tiers: [[0, 'Hopeful', 0], [2500, 'Serialised', 9000], [50000, 'Popular', 42000], [700000, 'Star artist', 280000], [7000000, 'Worldwide', 2100000]] });

hustle('restaurant', { icon: '🍽️', name: 'Restaurant', group: 'Business', desc: 'Your name on the door and burns on your arms.', risk: 'Half close in three years.', needs: { age: 18 }, hours: 35, cost: 60000,
  setup: [['food', 'What do you cook?', [['french', 'French', 'Butter, silence.', { cooking: 8 }], ['italian', 'Italian', 'Somebody\'s grandmother is watching.', { cooking: 5, service: 4 }], ['japanese', 'Japanese', 'Ten years on the rice.', { cooking: 10 }], ['indian', 'Indian', 'Forty jars.', { cooking: 6, taste: 4 }], ['fire', 'Over fire', 'Everything tastes of the end of summer.', { taste: 7 }], ['street', 'Street food', 'Eat it standing up.', { service: 5, taste: 4 }]]]],
  skills: [['cooking', 'Cooking'], ['taste', 'Taste'], ['service', 'Service']], crowd: 'regulars',
  work: { noun: 'menu', names: ['The Smoke Menu', 'Seven Small Plates', 'The Winter Table', 'From the Garden', 'The Sea, Mostly', 'Grandmother\'s Sunday', 'The Blue Hour', 'Salt and Honey', 'The Long Lunch', 'Ash and Butter'], start: 'Dream up a menu', push: 'Test dishes', polish: 'Taste, adjust, taste', release: 'Open the book', verb: 'served' },
  moves: [['critic', 'Invite a critic', 'She sits alone and writes under the table.', 'cooking', { rep: 14, crowd: 14 }, '"I licked the spoon," she wrote. "I am not sorry."', 'She found a hair. It was hers, but still.'], ['staff', 'Look after your kitchen', 'Family meal at four.', null, { service: 7, burnout: -6, karma: 2 }, 'They sang while they cleaned.', ''], ['market', 'Go to the market at dawn', 'The good fish goes first.', null, { taste: 7, quality: 6 }, 'The fish man saved you the good one.', ''], ['cater', 'Cater a rich wedding', 'Three hundred identical quails.', 'service', { money: 16000, burnout: 10 }, 'The bride came into the kitchen in her dress to eat bread.', 'You were a quail short.']],
  results: { flop: '{n} came back to the kitchen, plate after plate.', fine: 'People liked {n}. They said so with their mouths full.', hit: 'There is a three-month wait for {n}, and a man who comes every Tuesday.', smash: 'For {n} they gave you a star. You stood in the walk-in fridge until you could speak.' }, pay: 300, tail: 0.3,
  tiers: [[0, 'New place', -14000], [600, 'Neighbourhood favourite', 26000], [5000, 'Destination', 95000], [40000, 'One of the best', 340000], [300000, 'An institution', 1300000]] });

hustle('startup', { icon: '🚀', name: 'Start-up', group: 'Business', desc: 'You have a slide that says "the problem".', risk: 'Nine in ten fail. Everyone thinks they are the tenth.', needs: { age: 18, smarts: 50 }, hours: 40, cost: 5000,
  setup: [['field', 'What are you building?', [['software', 'Office software', 'Nobody dreams of it. Everybody pays for it.', { product: 7 }], ['shop', 'An online shop', 'Boxes. So many boxes.', { sales: 8 }], ['health', 'Health', 'It counts something about you.', { product: 5, team: 4 }], ['money', 'Money', 'A bank, but orange.', { sales: 5, product: 4 }], ['ai', 'Thinking machines', 'It wrote its own slide.', { product: 10 }], ['green', 'Clean energy', 'The slow, right thing.', { team: 7 }]]], ['money', 'Who pays?', [['self', 'You do', 'All of it is yours, including the fear.', { sales: 3 }], ['angel', 'A rich stranger', 'Fifty thousand, and a phone call every Sunday.', { team: 3 }]]]],
  skills: [['product', 'Product'], ['sales', 'Selling'], ['team', 'Leading']], crowd: 'customers',
  work: { noun: 'version', names: ['Version One', 'The Big Rewrite', 'Project Heron', 'The Simple One', 'Project Marmalade', 'The One Customers Asked For', 'Project Lighthouse', 'Version Two, Really', 'The Quiet Launch', 'Project Otter'], start: 'Plan a version', push: 'Build', polish: 'Listen to customers', release: 'Launch it', verb: 'launched' },
  moves: [['raise', 'Raise money', 'You sell a tenth of tomorrow.', 'sales', { raise: 1, rep: 8, burnout: 8 }, 'They wired it during lunch. You looked at the number for a while.', 'Forty meetings. Forty very good coffees.'], ['hire', 'Hire well', 'Better than you, if you can stand it.', 'team', { team: 6, product: 6, money: -6000 }, 'She rewrote everything in a week, and was nice about it.', 'He left on a skateboard.'], ['cold', 'Ring two hundred strangers', 'It is only a phone.', 'happiness', { sales: 7, crowd: 15, burnout: 6 }, 'The one hundred and eighty-first said yes.', 'You know every hold tune in the country.'], ['pivot', 'Change everything', 'It was never really about dogs.', 'smarts', { product: 9, crowd: -8, quality: 10 }, 'The new idea had been in the old one all along.', 'It was really about dogs.']],
  results: { flop: '{n} went live. So did a wasp in the office. The wasp got more attention.', fine: 'People are using {n}. You keep refreshing the number.', hit: '{n} took off in a week. You bought everyone chairs.', smash: '{n} changed how a whole country does one small thing. Nobody remembers how it was before.' }, pay: 520, tail: 0.6,
  tiers: [[0, 'An idea', -4000], [300, 'First customers', 12000], [5000, 'It works', 90000], [80000, 'Scaling', 480000], [1000000, 'The big one', 3800000]] });

hustle('politics', { icon: '🏛️', name: 'Politics', group: 'Power', desc: 'You want to help. You also want to win. Watch the second one.', risk: 'They will find the photograph.', needs: { age: 21 }, hours: 30, cost: 1200,
  setup: [['party', 'Where do you stand?', [['civic', 'The Civic League', 'Schools, buses, patience.', { policy: 6 }], ['hearth', 'Hearth and Home', 'What worked before.', { people: 6 }], ['green', 'The Orchard Party', 'Trees first.', { policy: 4, people: 3 }], ['free', 'The Open Door', 'Let people get on with it.', { speech: 6 }], ['none', 'Nobody\'s candidate', 'No party, no help, no orders.', { speech: 4, people: 5 }]]]],
  skills: [['speech', 'Speaking'], ['policy', 'Policy'], ['people', 'People']], crowd: 'supporters',
  work: { noun: 'campaign', names: ['A Fair Deal for Everyone', 'Fix the Bridge', 'Listening', 'Lights On', 'Your Street First', 'Enough', 'The Long Table', 'Plain Speaking', 'Room for All', 'Good Morning, Neighbours'], start: 'Start a campaign', push: 'Knock on doors', polish: 'Prepare for the debate', release: 'Stand for election', verb: 'fought' },
  moves: [['speech', 'Make a speech in the rain', 'It looks better in the rain.', 'speech', { crowd: 15, speech: 4 }, 'A woman folded her umbrella to clap.', 'The microphone said more than you did.'], ['surgery', 'Hold open hours', 'Damp, dogs, one real tragedy.', null, { people: 7, karma: 6, crowd: 5 }, 'You got her the ramp. It took nine months and one ramp.', ''], ['donor', 'Dinner with a donor', 'He only wants you to listen.', 'crime', { money: 0, campaign: 18, heat: 5, karma: -5 }, 'He wanted you to listen about a road.', 'There was a photographer in the plant.'], ['bill', 'Fight for one law', 'Ninety pages about water.', 'policy', { policy: 7, rep: 10, karma: 5 }, 'It passed at two in the morning, to an empty room. The water is clean.', 'It died in a committee with biscuits.']],
  results: { flop: 'You lost, badly. "{n}" is still on the back of a bus.', fine: 'You lost by a hair. They asked for a second count, and then a third.', hit: 'You won. "{n}" was on every lamp post, and now it is on you.', smash: 'You won everywhere, even in the street where they throw things.' }, pay: 0, tail: 0,
  tiers: [[0, 'Candidate', 0]],
  ladder: [['Town councillor', 14000, 25], ['Mayor', 74000, 40], ['State senator', 96000, 52], ['Governor', 150000, 64], ['National senator', 185000, 74], ['President', 420000, 88]] });

hustle('gems', { icon: '💎', name: 'Gem dealer', group: 'Business', desc: 'A loupe, a lamp and a very good poker face.', risk: 'Glass is pretty too.', needs: { age: 16 }, hours: 14, cost: 600,
  setup: [['start', 'How did you begin?', [['uncle', 'An uncle\'s loupe', 'He never said where he got it.', { eye: 9 }], ['market', 'The flea market', 'You learned by being robbed.', { haggle: 9 }], ['bench', 'A jeweller\'s bench', 'You swept it for a year first.', { cut: 9 }]]]],
  skills: [['eye', 'Eye'], ['haggle', 'Haggling'], ['cut', 'Cutting']], crowd: 'buyers',
  work: { noun: 'piece', names: ['The Magpie Ring', 'A Collar of Small Suns', 'The Drowned Emerald', 'Winter Brooch', 'The Widow\'s Garnets', 'Tiger in Amber', 'The Blue Hour', 'A Crown for Nobody', 'The Honest Opal', 'Moth and Moonstone'], start: 'Buy a rough stone', push: 'Cut', polish: 'Set it', release: 'Sell it', verb: 'sold' },
  moves: [['tray', 'Go through the dealer\'s tray', 'One of these is not like the others.', 'eye', { money: 4000, eye: 5 }, 'He had priced it as quartz. You talked about football.', 'You bought quartz.'], ['trip', 'Go to the mines', 'Nine hours in a truck.', 'fitness', { eye: 6, quality: 14, money: -2500 }, 'A boy sold you a pebble. It was not a pebble.', 'It was a pebble.'], ['fake', 'Sell a very good copy', 'She will never know.', 'crime', { money: 15000, rep: -10, karma: -7, heat: 9 }, 'She never knew. You think of it at night.', 'She had it valued.'], ['teach', 'Give a talk at the museum', 'Mostly to schoolchildren.', null, { rep: 9, crowd: 8, karma: 3 }, 'One girl asked better questions than the curator.', '']],
  results: { flop: '{n} cracked on the last turn of the wheel. You heard it before you saw it.', fine: '{n} went to a dentist, for his wife. He seemed nervous.', hit: 'Two people wanted {n} very badly, and only one of them was polite.', smash: '{n} is in a glass case with your name under it, and a man who guards it.' }, pay: 210, tail: 0,
  tiers: [[0, 'A shoebox', 0], [200, 'A stall', 4000], [2500, 'A shop', 38000], [25000, 'A house of jewels', 220000], [200000, 'By appointment only', 1200000]] });

hustle('farm', { icon: '🌾', name: 'Farm', group: 'Business', desc: 'Up at five. The weather does not care who you are.', risk: 'Rain. Or no rain.', needs: { age: 18, land: true }, hours: 32, cost: 8000,
  setup: [['kind', 'What will you grow?', [['veg', 'Vegetables', 'Honest, muddy, cheap.', { soil: 8 }], ['orchard', 'Fruit', 'Five years for the first apple.', { patience: 8 }], ['sheep', 'Sheep', 'They are looking for new ways to die.', { animals: 9 }], ['dairy', 'Dairy', 'Twice a day. Every day. Forever.', { animals: 7, soil: 2 }], ['vines', 'Vines', 'You will become insufferable.', { patience: 5, soil: 5 }]]]],
  skills: [['soil', 'Soil'], ['animals', 'Stock'], ['patience', 'Patience']], crowd: 'customers',
  work: { noun: 'season', names: ['The Dry Year', 'The Good Barley', 'The Year of the Fox', 'First Lambs', 'The Late Frost', 'The Year of Wasps', 'Golden August', 'The Flood Field', 'The Big Harvest', 'The Quiet Spring'], start: 'Plan the season', push: 'Work the land', polish: 'Tend it', release: 'Bring in the harvest', verb: 'brought in' },
  moves: [['neighbor', 'Help the next farm', 'You will need him one day.', null, { karma: 5, animals: 5, crowd: 4 }, 'In the flood, he came with three tractors and no questions.', ''], ['shop', 'Open a farm shop', 'City people, clean boots.', 'happiness', { crowd: 16, money: 5000 }, 'A man paid nine dollars for an egg.', 'They let the goats out.'], ['machine', 'Mend the tractor yourself', 'It is older than you.', 'smarts', { patience: 6, money: 3000 }, 'It started. You did not tell it you were surprised.', 'There are parts left over.'], ['subsidy', 'Claim for a field you do not have', 'It is on the form.', 'crime', { money: 12000, heat: 8, karma: -4 }, 'The field gets a cheque every spring.', 'They came to see the field.']],
  results: { flop: '{n}. Nobody on the road talks about it.', fine: '{n} was all right. In farming that is a love song.', hit: '{n} filled the barn, the shed and the front room.', smash: '{n} is a story now. They tell it in the pub to anyone who has a drink.' }, pay: 250, tail: 0,
  tiers: [[0, 'A few acres', -5000], [150, 'A going concern', 14000], [1500, 'A good farm', 52000], [15000, 'A big farm', 170000], [100000, 'An estate', 620000]] });

hustle('practice', { icon: '🗄️', name: 'Your own practice', group: 'Business', desc: 'Your name on the glass. Somebody spelled it right.', risk: 'You are now also the person who buys the paper.', needs: { age: 25, field: ['law', 'health', 'finance', 'engineering', 'office'] }, hours: 35, cost: 15000,
  setup: [['kind', 'What kind of practice?', [['people', 'For ordinary people', 'They pay in instalments and pies.', { trust: 9 }], ['firms', 'For companies', 'They pay in ninety days.', { expert: 7 }], ['rich', 'For the very rich', 'They do not ask what it costs. They ask who else you have.', { manage: 7 }]]]],
  skills: [['expert', 'Expertise'], ['trust', 'Trust'], ['manage', 'Running it']], crowd: 'clients',
  work: { noun: 'case', names: ['The Harbor Wall', 'The Brothers\' Quarrel', 'The Missing Signature', 'The Bakery Matter', 'The Old Bridge', 'The Widow and the Bank', 'Forty Families', 'The Glass Roof', 'The Second Will', 'The Quiet Merger'], start: 'Take on something big', push: 'Work on it', polish: 'Check everything twice', release: 'Finish it', verb: 'finished' },
  moves: [['partner', 'Bring in a partner', 'Two names on the glass.', 'trust', { manage: 8, crowd: 14, burnout: -8 }, 'She does the talking. You do the thinking. It is perfect.', 'He wants the bigger office.'], ['free', 'Free advice on Thursdays', 'The queue goes down the stairs.', null, { trust: 9, karma: 6, crowd: 7 }, 'She came back ten years later as a client, in a very good coat.', ''], ['expert', 'Speak as the expert', 'Under oath, or under lights.', 'expert', { rep: 12, expert: 4 }, 'You were calm. The other expert sweated through his tie.', 'You said "um" eleven times. They counted.'], ['overbill', 'Round the hours up', 'Who counts?', 'crime', { money: 18000, karma: -6, heat: 5 }, 'Nobody counted.', 'She counted. She had a little book.']],
  results: { flop: '{n} went wrong. You refunded them, and it still hurt.', fine: '{n} ended properly. They shook your hand twice.', hit: '{n} made your name. The phone had to be answered by someone else.', smash: '{n} is taught to students now. They get your middle name wrong.' }, pay: 380, tail: 0.1,
  tiers: [[0, 'One room', 8000], [120, 'A small practice', 58000], [1200, 'A known practice', 190000], [10000, 'A big practice', 620000], [80000, 'An institution', 2100000]] });

hustle('guru', { icon: '🕯️', name: 'Guru', group: 'Power', desc: 'You said something true once, and people wrote it down.', risk: 'You may start to believe it.', needs: { age: 21, smarts: 40, creative: 45 }, hours: 24, cost: 2000,
  setup: [['path', 'What do you teach?', [['calm', 'Calm', 'Breathe. That will be forty dollars.', { aura: 7 }], ['wealth', 'Getting rich', 'You got rich by teaching it.', { pitch: 9 }], ['stars', 'The stars', 'They have noticed you, specially.', { aura: 5, pitch: 4 }], ['discipline', 'Discipline', 'Cold water, four in the morning, shouting.', { control: 8 }]]]],
  skills: [['aura', 'Aura'], ['pitch', 'Pitch'], ['control', 'Control']], crowd: 'followers',
  work: { noun: 'teaching', names: ['The Nine Doors', 'Becoming Water', 'Wake, Then Rise', 'The Honest Hour', 'You Are the Mountain', 'The Golden Habit', 'Less', 'The Inner Accountant', 'Seven Silences', 'The Open Palm'], start: 'Receive a teaching', push: 'Write it down', polish: 'Simplify it', release: 'Reveal it', verb: 'revealed' },
  moves: [['retreat', 'Hold a retreat', 'No phones, no sugar, no refunds.', 'aura', { money: 14000, crowd: 10, burnout: 6 }, 'Forty people cried in a yurt. It was, in its way, real.', 'The yurt fell down during the silence.'], ['help', 'Actually help somebody', 'With no camera there.', null, { karma: 9, rep: 8 }, 'He still writes. He never paid you, and never mentions it.', ''], ['devotion', 'Ask them for everything', 'Their savings, their weekends, their names.', 'control', { money: 45000, control: 8, karma: -14, heat: 8 }, 'They gave it gladly. That was the frightening part.', 'One of them had a sister, and the sister had a newspaper.'], ['doubt', 'Admit you are not sure', 'On stage.', 'happiness', { rep: 12, crowd: -5, karma: 6 }, 'There was a long silence, and then somebody clapped.', 'Half of them left. They wanted the mountain.']],
  results: { flop: '{n} came to you in the bath. It should have stayed there.', fine: '{n} is on a few fridges.', hit: '{n} is quoted by a man on television with no neck.', smash: '{n} is printed on cushions, in eleven languages, and once on a coffin.' }, pay: 240, tail: 0.45,
  tiers: [[0, 'Talking to yourself', 0], [500, 'A circle', 5000], [15000, 'A movement', 70000], [300000, 'A phenomenon', 460000], [3000000, 'A faith, nearly', 2600000]] });

const HUSTLES_BY_ID = Object.fromEntries(HUSTLES.map(h => [h.id, h]));
~~~~

## Step 7.3: Edit `js/ui.js`, line 27

FIND (starts at line 27):

~~~~js
  { id: 'school', label: 'School', icon: '🎓', tabs: ['school'], show: s => s.person.age < 16 },
~~~~

REPLACE WITH:

~~~~js
  { id: 'school', label: 'School', icon: '🎓', tabs: ['school', 'hustles'], show: s => s.person.age < 16 },
~~~~

## Step 7.4: Edit `css/theme.css`, line 83

FIND (starts at line 83):

~~~~css
.tiles.four { grid-template-columns: repeat(4, 1fr); }
~~~~

REPLACE WITH:

~~~~css
.tiles.four { grid-template-columns: repeat(4, minmax(0, 1fr)); } .tiles.four .tile { font-size: 13px; }
~~~~

## Step 7.5: Edit `index.html`, line 35

FIND (starts at line 35):

~~~~html
  <script src="js/money.js"></script>
~~~~

REPLACE WITH:

~~~~html
  <script src="js/money.js"></script>
  <script src="js/hustles_data.js"></script>
  <script src="js/hustles.js"></script>
~~~~

## Verify

Run from the repository root. Every line must say `OK`, and there must be no `FAIL`.

```bash
python3 docs/build/tools/verify.py 7
```

If a file is reported as different, go back to the step that wrote it and compare. Do not "fix" the code in another way.

## Look at it

- At 16, start as an author. Write, rewrite, send it out.

## Commit

```bash
git add -A && git commit -m "Build phase 7: 13 hustles"
```
