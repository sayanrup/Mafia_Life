/* ============================================================
   SECOND CHANCE - beginnings: traits, your parents, difficulty,
   the first-life guide and small sounds

   person.traits = [ids]     two from birth, one earned at 13, 25 and 45
   s.level = 'gentle' | 'normal' | 'hard'
   Traits work through a yearly nudge (year), a bonus on checks
   (statCheck reads traitCheck) and a few direct questions (hasTrait).
   ============================================================ */

const TRAITS = {
  // from birth
  quick: { label: 'Quick', icon: '⚡', desc: 'Learns faster.', born: true, year: { smarts: 1 } }, charming: { label: 'Charming', icon: '😏', desc: 'People lean in when you talk.', born: true, check: { looks: 9 } }, tough: { label: 'Tough', icon: '🪨', desc: 'Falls down, gets up.', born: true, check: { fitness: 8 }, year: { health: 1 } },
  lucky: { label: 'Lucky', icon: '🍀', desc: 'Things land the right way up.', born: true, any: 4 }, dreamy: { label: 'Dreamy', icon: '☁️', desc: 'Elsewhere, and it is lovely there.', born: true, year: { creative: 1 }, check: { smarts: -3 } }, shy: { label: 'Shy', icon: '🐚', desc: 'Better on paper.', born: true, check: { looks: -7, creative: 6 } },
  restless: { label: 'Restless', icon: '🌪️', desc: 'Cannot sit. Does not want to.', born: true, year: { stress: -2, fitness: 1 } }, gentle: { label: 'Gentle', icon: '🕊️', desc: 'Spiders are carried outside.', born: true, year: { karma: 1 }, check: { crime: -8 } }, sly: { label: 'Sly', icon: '🦊', desc: 'Was never in the room.', born: true, year: { crime: 1 }, check: { crime: 8 } }, stubborn: { label: 'Stubborn', icon: '🐐', desc: 'No.', born: true, check: { karma: -4, fitness: 5, smarts: 3 } },
  // earned, by how you have lived
  scholar: { label: 'Bookish', icon: '📚', desc: 'Has read the last page first, and then all the others.', need: s => s.person.stats.smarts >= 68, year: { smarts: 1 }, check: { smarts: 6 } }, athlete: { label: 'Strong', icon: '💪', desc: 'Opens everybody\'s jars.', need: s => s.person.stats.fitness >= 65, year: { fitness: 1 }, check: { fitness: 7 } },
  maker: { label: 'Always making something', icon: '🧵', desc: 'There is glue on the table. There is always glue on the table.', need: s => s.person.stats.creative >= 65, year: { creative: 1, happiness: 1 } }, beloved: { label: 'Much loved', icon: '🫂', desc: 'There is always somebody at the door.', need: s => s.people.filter(n => n.alive && n.closeness >= 72).length >= 3, year: { happiness: 2 } },
  kind: { label: 'Kind', icon: '🌻', desc: 'Remembers your mother\'s name.', need: s => s.person.stats.karma >= 72, year: { karma: 1, stress: -1 } }, streetwise: { label: 'Streetwise', icon: '🌃', desc: 'Knows which door.', need: s => s.person.stats.crime >= 38, check: { crime: 9 } }, survivor: { label: 'Survivor', icon: '🩹', desc: 'It has been worse than this.', need: s => s.person.prisonYears > 0 || s.person.flags.bankrupt || s.person.stats.health < 45, year: { stress: -3, health: 1 } },
  frugal: { label: 'Careful with money', icon: '🪙', desc: 'Folds wrapping paper.', need: s => s.person.money + (s.person.bank ? s.person.bank.savings : 0) > 20000 && s.person.debt < 1000, cheap: 0.9 }, worrier: { label: 'Worrier', icon: '🌧️', desc: 'Has checked the oven. Is checking it now.', need: s => s.person.stats.stress >= 60, year: { stress: 2, health: 1 } }, loner: { label: 'Happy alone', icon: '🏔️', desc: 'One cup, one chair, one window.', need: s => s.people.filter(n => n.alive && n.closeness >= 50).length <= 2, year: { stress: -2, creative: 1 } },
  steady: { label: 'Steady', icon: '🪵', desc: 'You could set a clock by them. People do.', need: () => true, year: { stress: -1 }, any: 1 }
};
const TRAIT_AGES = [13, 25, 45];
function hasTrait(s, id) { return !!s && !!s.person.traits && s.person.traits.includes(id); }
// Bonus on a check of one stat. statCheck() only sees a number, so callers that pass a raw stat get it here.
function traitBonus(stat) {
  if (typeof G === 'undefined' || !G || !G.person || !G.person.traits) return 0;
  return G.person.traits.reduce((t, id) => { const x = TRAITS[id]; return t + (x ? (x.any || 0) + (x.check && x.check[stat] ? x.check[stat] : 0) : 0); }, 0) + LEVELS[levelOf(G)].check;
}

/* ---------------- Difficulty ---------------- */

const LEVELS = { gentle: { label: 'Gentle', icon: '🌱', desc: 'Costs less, forgives more.', cost: 0.82, check: 6, hurt: 0.6 }, normal: { label: 'Normal', icon: '🌳', desc: 'As it is.', cost: 1, check: 0, hurt: 1 }, hard: { label: 'Hard', icon: '🌵', desc: 'Dearer, colder, less patient.', cost: 1.14, check: -5, hurt: 1.35 } };
function levelOf(s) { return LEVELS[s.level] ? s.level : 'normal'; }
function levelCost(s) { return LEVELS[levelOf(s)].cost * worldCost(s) * (hasTrait(s, 'frugal') ? TRAITS.frugal.cheap : 1); }

/* ---------------- Being born ---------------- */

const CARE_WORDS = [[80, 'devoted'], [62, 'loving'], [45, 'doing their best'], [28, 'busy'], [0, 'far away, in the same house']];
const careWord = v => CARE_WORDS.find(x => v >= x[0])[1];
const ODD_DETAILS = ['There was a power cut, and you were born by the light of a refrigerator.', 'The midwife was called Hope. She was in a terrible mood.', 'You were nineteen days late. You have always taken your time.', 'It was the hottest night anybody could remember. Somebody had bought a fan. It did not work.', 'You were born in a taxi. The driver has a photograph of you above his meter.', 'Your grandmother looked at you for a long time, and said, "Oh, it is you."', 'You did not cry. You looked round, like somebody who has come to buy the place.', 'A band was playing outside. It was not for you. You were told that it was for you.', 'You had a full head of hair, and the expression of a retired judge.', 'It snowed. It never snows there.', 'Your father fainted. They had to put him in the next bed.', 'You held on to somebody\'s finger, and would not let go, and it was the cleaner\'s.', 'There were two moons that night, your aunt says. Your aunt says a great many things.', 'You were weighed on the kitchen scales, and came to two bags of flour and an egg.'];
function parentCare(s) { const l = parents(s); return l.length ? Math.round(l.reduce((t, n) => t + (n.care === undefined ? 55 : n.care), 0) / l.length) : 40; }

registerSystem({
  id: 'traits', order: 4,
  init(s) {
    const p = s.person;
    s.level = s.level || 'normal';
    const born = Object.keys(TRAITS).filter(k => TRAITS[k].born);
    p.traits = [];
    while (p.traits.length < 2) { const k = pick(born); if (!p.traits.includes(k)) p.traits.push(k); }
    for (const n of parents(s)) n.care = clamp(rand(25, 95) + (p.background === 'poor' ? -6 : 0), 5, 100);
    if (p.age === 0) { const l = parents(s); log(s, `${l.length === 2 ? `${l[0].first} and ${l[1].first} are` : `${l.length ? l[0].first : 'Somebody'} is`} ${careWord(parentCare(s))}. ${pick(ODD_DETAILS)}`, 'family'); }
  },
  migrate(s) { const p = s.person; s.level = s.level || 'normal'; if (!p.traits) { p.traits = ['steady']; for (const n of parents(s)) n.care = n.care === undefined ? 55 : n.care; } p.traits = p.traits.filter(k => TRAITS[k]); },
  heir(oldS, ns) {
    ns.level = levelOf(oldS);
    const born = Object.keys(TRAITS).filter(k => TRAITS[k].born);
    const mine = (oldS.person.traits || []).filter(k => TRAITS[k].born);
    const t = [];
    // Half the time, one of yours comes back.
    if (mine.length && chance(0.5)) t.push(pick(mine));
    while (t.length < 2) { const k = pick(born); if (!t.includes(k)) t.push(k); }
    ns.person.traits = t;
    for (const a of TRAIT_AGES) if (ns.person.age >= a) earnTrait(ns, true);
    if (mine.length && t.some(k => mine.includes(k))) log(ns, `You have ${oldS.person.first}'s way of being ${TRAITS[t.find(k => mine.includes(k))].label.toLowerCase()}. Everybody says so.`, 'family');
  },
  year(s) {
    const p = s.person;
    for (const id of p.traits) if (TRAITS[id].year && !p.prison) for (const [k, v] of Object.entries(TRAITS[id].year)) if (chance(0.5)) adjust(s, { [k]: v });
    // Parents shape a childhood quietly.
    if (p.age < 18) { const c = parentCare(s); if (c >= 65) adjust(s, { happiness: 1, stress: -1 }); else if (c < 32) adjust(s, { happiness: -2, stress: 2 }); if (c >= 60 && p.education.enrolled && chance(0.5)) p.education.grades = clamp(p.education.grades + 1, 0, 100); }
    if (TRAIT_AGES.includes(p.age)) earnTrait(s);
  }
});
function earnTrait(s, quiet) {
  const p = s.person;
  const fit = Object.keys(TRAITS).filter(k => !TRAITS[k].born && !p.traits.includes(k) && k !== 'steady' && TRAITS[k].need(s));
  const id = fit.length ? pick(fit) : p.traits.includes('steady') ? null : 'steady';
  if (!id) return;
  p.traits.push(id);
  if (!quiet) log(s, `People have started to say it about you: ${TRAITS[id].label.toLowerCase()}. ${TRAITS[id].desc}`, 'milestone');
}
registerPopup('traits', s => ({ title: 'What you are like', icon: '🪞', text: 'Two you were born with. The others you earned, at 13, 25 and 45, by how you lived.', html: s.person.traits.map(id => { const t = TRAITS[id]; const fx = [...Object.entries(t.year || {}).map(([k, v]) => `${k === 'crime' ? 'Street Smarts' : cap(k)} ${v > 0 ? '+' : ''}${v} some years`), ...Object.entries(t.check || {}).map(([k, v]) => `${v > 0 ? 'better' : 'worse'} at ${{ looks: 'charming people', fitness: 'physical things', smarts: 'puzzles', creative: 'making things', crime: 'getting away with it', karma: 'being good' }[k]}`), ...(t.any ? ['a little luck with everything'] : []), ...(t.cheap ? ['lives on a tenth less'] : [])]; return `<div class="mile got"><div class="person-top"><span class="item-title">${px(t.icon)} ${t.label}</span><b>${t.born ? 'Born' : 'Earned'}</b></div><div class="small muted">${t.desc}${fx.length ? ` ${cap(fx.join(', '))}.` : ''}</div></div>`; }).join('') + kvRow('Difficulty', LEVELS[levelOf(s)].label) }));

/* ---------------- The first-life guide ----------------
   Five hints, each once, at the moment it helps. Kept outside the save. */

const GUIDE = [
  ['age', s => s.person.age === 0, 'The round button in the middle is a year. Press it, and see who you become.'], ['life', s => s.person.age === 5, 'You are old enough to choose things now. Each of the four says how much is left this year.'], ['people', s => s.person.age === 9, 'Tap somebody under People. They remember more than you think.'],
  ['work', s => s.person.age === 16, 'Jobs, hustles and companies live under Work. You can start before you are ready. Everybody does.'], ['pin', s => s.person.age === 20, 'There is much more in the menu, top right. How to play is there too, and every ? explains the screen it is on.']
];
function guideHint(s) { if (SETTINGS.guide === 'off' || s.generation > 1) return null; const done = SETTINGS.hints || []; const g = GUIDE.find(x => !done.includes(x[0]) && x[1](s)); return g ? { id: g[0], text: g[2] } : null; }
function uiHint(id) { uiSetting('hints', (SETTINGS.hints || []).concat(id)); }
function uiGuideOff() { uiSetting('guide', 'off'); }
function renderGuide() { const g = POPUP || G.pendingEvent ? null : guideHint(G); return g ? `<div class="guide" role="note"><span>${px('💡')} ${g.text}</span><div><button class="mini" onclick="uiHint('${g.id}')">Got it</button><button class="link-btn" onclick="uiGuideOff()">No more hints</button></div></div>` : ''; }

/* ---------------- Small sounds, off until asked for ---------------- */

let AUDIO = null;
const TUNES = { age: [[392, 0], [523, 0.09]], good: [[523, 0], [659, 0.08], [784, 0.16]], bad: [[294, 0], [233, 0.12]], tap: [[440, 0]], big: [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.32]], end: [[392, 0], [330, 0.3], [262, 0.65]] };
function sound(name) {
  if (SETTINGS.sound !== 'on' || !TUNES[name]) return;
  try {
    AUDIO = AUDIO || new (window.AudioContext || window.webkitAudioContext)();
    const t0 = AUDIO.currentTime + 0.01;
    for (const [f, at] of TUNES[name]) { const o = AUDIO.createOscillator(); const g = AUDIO.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(name === 'tap' ? 0.03 : 0.07, t0 + at + 0.015); g.gain.exponentialRampToValueAtTime(0.0005, t0 + at + 0.28); o.connect(g).connect(AUDIO.destination); o.start(t0 + at); o.stop(t0 + at + 0.3); }
  } catch (e) { /* no sound on this device */ }
}
