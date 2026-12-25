/* ============================================================
   SECOND CHANCE - game state: new life, people, save/load
   ============================================================ */

const SAVE_KEY = 'secondchance_save_v1';
const OLD_SAVE_KEYS = ['lifelines_save_v1']; // from before the rename to Second Chance

// Move a save written under an older game name over to the current key.
function adoptOldSave() {
  try {
    if (localStorage.getItem(SAVE_KEY)) return;
    for (const key of OLD_SAVE_KEYS) {
      const raw = localStorage.getItem(key);
      if (raw) {
        localStorage.setItem(SAVE_KEY, raw);
        localStorage.removeItem(key);
        return;
      }
    }
  } catch (e) { /* storage unavailable */ }
}
adoptOldSave();
const SAVE_VERSION = 1;

let G = null; // the live game state

function firstNameFor(gender) {
  if (gender === 'male') return pick(FIRST_NAMES.male);
  if (gender === 'female') return pick(FIRST_NAMES.female);
  return pick(FIRST_NAMES.neutral);
}

function makePerson(role, opts) {
  opts = opts || {};
  const gender = opts.gender || pick(['male', 'female']);
  return {
    id: uid('p'),
    first: opts.first || firstNameFor(gender),
    last: opts.last || pick(LAST_NAMES),
    gender,
    role, // mother | father | sibling | friend | partner | spouse | child | ex
    age: opts.age || 0,
    closeness: opts.closeness !== undefined ? opts.closeness : rand(55, 85),
    alive: true,
    job: opts.job || null,
    together: 0 // years as partner/spouse
  };
}

function addPerson(s, role, opts) {
  const npc = makePerson(role, opts);
  s.people.push(npc);
  return npc;
}

// Criminal career. `state` is the embedded Underworld game state once the
// career starts; `inherit` carries a parent's operation to an heir.
function freshCrime() {
  return { career: false, originId: null, state: null, monthsLeft: MONTHS_PER_YEAR, record: 0, inherit: null, victoryLogged: false };
}

function freshPlayer(opts) {
  const gender = opts.gender || pick(['male', 'female', 'nonbinary']);
  const bg = BACKGROUNDS[opts.background];
  const iq = rollIQ();
  return {
    first: opts.first || firstNameFor(gender),
    last: opts.last,
    gender,
    age: opts.age || 0,
    birthYear: opts.birthYear,
    city: opts.city || pick(CITIES),
    background: opts.background,
    alive: true,
    stats: {
      health: rand(80, 100),
      happiness: clamp(rand(60, 85) + bg.happiness, 0, 100),
      smarts: Math.min(rand(20, 70), smartsComfort(iq) - 10),
      looks: rand(20, 85),
      fitness: rand(40, 70),
      stress: rand(5, 20),
      karma: 50,
      crime: 0,
      creative: rand(15, 60)
    },
    iq,
    money: 0,
    debt: 0,
    education: { level: 'none', enrolled: null, grades: 0, major: null, collegeYears: 0 },
    job: null,
    retired: false,
    pension: 0,
    housing: 'parents', // parents | renting
    crime: freshCrime(),
    prison: null, // { yearsLeft, total, reason } while serving time
    flags: {},
    cause: null
  };
}

function newLife(opts) {
  opts = opts || {};
  const background = opts.background || weightedPick(Object.keys(BACKGROUNDS), k => BACKGROUNDS[k].weight);
  const bg = BACKGROUNDS[background];
  const last = (opts.last && opts.last.trim()) || pick(LAST_NAMES);
  const birthYear = new Date().getFullYear();

  const s = {
    version: SAVE_VERSION,
    generation: 1,
    year: birthYear,
    person: freshPlayer({
      first: opts.first && opts.first.trim(),
      last,
      gender: opts.gender,
      city: opts.city,
      background,
      birthYear
    }),
    people: [],
    log: [],
    used: {},            // actionKey -> true, reset every year
    groupUsed: {},       // action group -> actions used this year
    pendingEvent: null,
    eventQueue: [],
    eventHistory: {},    // eventId -> age last seen
    jobBoard: [],
    lineage: [],
    familyWealth: bg.familyWealth,
    banner: null
  };

  // Parents (sometimes raised by one parent)
  const single = chance(0.15);
  const motherAge = rand(20, 40);
  if (!single || chance(0.7)) {
    addPerson(s, 'mother', { gender: 'female', last, age: motherAge, job: pick(bg.parentJobs), closeness: rand(65, 95) });
  }
  if (!single || !s.people.length) {
    addPerson(s, 'father', { gender: 'male', last, age: motherAge + rand(-3, 6), job: pick(bg.parentJobs), closeness: rand(60, 92) });
  }
  // Older siblings
  const siblings = weightedPick([0, 1, 2], n => [45, 38, 17][n]);
  for (let i = 0; i < siblings; i++) {
    addPerson(s, 'sibling', { last, age: rand(1, 9), closeness: rand(45, 85) });
  }

  const p = s.person;
  log(s, `You were born in ${p.city} to a ${bg.label.toLowerCase()}. Your name is ${p.first} ${p.last}.`, 'milestone');
  refreshJobBoard(s);
  runHook('init', s);
  return s;
}

/* ---------------- Log ---------------- */

function log(s, text, tag) {
  s.log.push({ age: s.person.age, year: s.year, text, tag: tag || 'info' });
  // Forget small things first: the big moments make the timeline.
  while (s.log.length > 600) { const i = s.log.findIndex(e => e.tag !== 'milestone'); s.log.splice(i < 0 ? 0 : i, 1); }
}

/* ---------------- Helpers on state ---------------- */

function livingPeople(s, role) {
  return s.people.filter(n => n.alive && (!role || n.role === role));
}
function parents(s) {
  return s.people.filter(n => n.alive && (n.role === 'mother' || n.role === 'father'));
}
function partnerOf(s) {
  return s.people.find(n => n.alive && (n.role === 'partner' || n.role === 'spouse')) || null;
}
function adjust(s, changes) {
  const p = s.person;
  for (const [k, v] of Object.entries(changes)) {
    if (k === 'money') p.money += v;
    else if (k === 'debt') p.debt = Math.max(0, p.debt + v);
    else if (k === 'smarts' && v > 0) {
      // IQ scales the gain, but learning always moves you forward.
      const gain = p.stats.smarts >= smartsComfort(p.iq) ? 1 : Math.max(1, Math.round(v * learningSpeed(p.iq)));
      p.stats.smarts = clamp(p.stats.smarts + gain, 0, 100);
    }
    else if (STAT_IDS.includes(k)) p.stats[k] = clamp(p.stats[k] + (k === 'health' && v < 0 ? Math.round(v * LEVELS[levelOf(s)].hurt) : v), 0, 100);
  }
}
// Take a snapshot before an action, then describe what changed after it.
function effectSnapshot(s) {
  return Object.assign({ grades: s.person.education.grades }, s.person.stats);
}
function effectSummary(s, before) {
  const now = effectSnapshot(s);
  const labels = { grades: 'Grades' };
  for (const d of STAT_DEFS) labels[d.id] = d.label;
  const parts = Object.keys(labels)
    .filter(k => Math.round(now[k]) !== Math.round(before[k]))
    .map(k => { const v = Math.round(now[k]) - Math.round(before[k]); return `${labels[k]} ${v > 0 ? '+' : ''}${v}`; });
  return parts.length ? ` (${parts.join(', ')})` : '';
}
function adjustCloseness(npc, amount) {
  if (npc) npc.closeness = clamp(npc.closeness + amount, 0, 100);
}
// Other files add what you own: NET_WORTH_HOOKS.push(s => amount)
const NET_WORTH_HOOKS = [];
function netWorth(s) {
  const p = s.person;
  const savings = p.bank ? p.bank.savings : 0;
  const homes = (p.homes || []).reduce((t, h) => t + h.value - h.mortgage, 0);
  const other = NET_WORTH_HOOKS.reduce((t, fn) => t + fn(s), 0);
  return p.money + savings + homes + other - p.debt;
}
function fullName(n) {
  return `${n.first} ${n.last}`;
}

/* ---------------- Save / Load ---------------- */

function saveGame() {
  if (!G) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch (e) { console.error('Save failed', e); }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return migrate(JSON.parse(raw));
  } catch (e) {
    console.error('Load failed', e);
    return null;
  }
}

function hasSave() {
  try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
}

function deleteSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
}

// Fill in fields added after a save was written.
function migrate(s) {
  if (!s || !s.person) return null;
  s.used = s.used || {};
  s.groupUsed = s.groupUsed || {};
  s.eventQueue = s.eventQueue || [];
  s.eventHistory = s.eventHistory || {};
  s.jobBoard = s.jobBoard || [];
  s.lineage = s.lineage || [];
  const p = s.person;
  if (p.stats.crime === undefined) p.stats.crime = 0;
  if (p.stats.karma === undefined) p.stats.karma = 50;
  p.crime = Object.assign(freshCrime(), p.crime || {});
  if (p.prison === undefined) p.prison = null;
  if (p.stats.creative === undefined) p.stats.creative = rand(15, 60);
  if (!p.iq) p.iq = rollIQ();
  runHook('migrate', s);
  s.version = SAVE_VERSION;
  return s;
}
