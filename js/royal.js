/* ============================================================
   SECOND CHANCE - the crown: an invented royal house

   s.crown = { name, monarch: { first, gender, age, parent: personId | null },
     mood: 0-100, republic: false | year }        it belongs to the country
   person.royal = null | { how: 'born' | 'wed', ahead: people before you,
     approval, reign: null | { from, crowned }, out: null | 'left' | 'fell',
     wed: personId | null }
   ahead 1 means that you are next. Only people born to it can reign.
   ============================================================ */

const ROYAL_NAMES = ['Averne', 'Lyssmark', 'Orlaine', 'Thessaly-Voss'];
const DUTY_CAP = 3;
// [name, icon, line, stat tried, approval if good, if bad, other effects, good, bad, only on the throne]
const DUTIES = {
  open: ['Open something', '✂️', 'A bridge, a school, a very large tap.', 'looks', 5, -2, { stress: 2 }, 'You cut the ribbon. A child was sick, a little, on the carpet. You held its hand.', 'The scissors did not work. You used your teeth. There is a photograph.'],
  walk: ['Walk among people', '👋', 'Nine hundred hands. All of them warm.', 'karma', 7, -3, { stress: 3, happiness: 2 }, 'An old man told you a joke that you cannot repeat. You have repeated it.', 'You said, "And what do you do?" to a statue.'],
  sick: ['Sit with the sick', '🛏️', 'No cameras. Somebody always hears about it.', 'karma', 6, 1, { karma: 4, stress: 3 }, 'She thought that you were her niece. You were her niece until six o\'clock.', 'You did not know what to say, and said so. It was all right.'],
  abroad: ['Go abroad, and be nice', '✈️', 'Seven countries. Eleven dances.', 'smarts', 6, -5, { stress: 4, smarts: 1 }, 'You learned one sentence in each language. They were the right sentences.', 'It was the right sentence, in the wrong country.'],
  sport: ['Give out the cup', '🏆', 'You have to look as if you had been watching.', 'fitness', 4, -1, { happiness: 3 }, 'You had been watching. You had views about the left back.', 'You gave it to the ones who lost. They kept it.'],
  hat: ['Wear an enormous hat', '👒', 'It is a duty. It is written down.', 'creative', 4, -2, { happiness: 2 }, 'It has its own page in the newspaper. There was a bird in it. A real one.', 'Nobody behind you saw the horses.'],
  speech: ['The speech at midwinter', '🎄', 'Everybody in the country, at three o\'clock, with a paper hat on.', 'looks', 10, -7, { stress: 5 }, 'You put the paper down, and said what you meant. In the kitchens it went quiet.', 'You read page two twice. It was better the second time.', true],
  sign: ['Refuse to sign it', '🖋️', 'It is a bad law. They are all standing there, with the pen.', 'smarts', 12, -14, { stress: 9, karma: 5 }, 'It was very quiet. Then the old clerk, at the back, began to clap.', 'They explained to you, slowly, what the pen is for.', true],
  honour: ['Give somebody a medal', '🎖️', 'For once, to somebody who has earned it.', 'karma', 6, 1, { happiness: 5, karma: 2 }, 'She has swept the same street for forty years. You pinned it on. She straightened your collar.', 'You pinned it to him. Actually to him.', true]
};
const SECRETS = { hide: ['Go out in a false beard', '🥸', 'For one evening, nobody.', { happiness: 12, stress: -12 }, 'You had chips, on a wall. A girl said that you looked like somebody. "Everybody says that," you said.', 'It fell into the soup. It is on every front page. The beard is.'], paper: ['Talk to a newspaper', '🗞️', 'All of it. In a chair, with a lamp.', { stress: -8, happiness: 3 }, 'You told them what it is like. Letters came, in sacks. "Us too," they said.', 'You told them about the ponies. All that anybody remembers is the ponies.'] };

const royalOf = s => s.person.royal;
const isRoyal = s => !!royalOf(s) && !royalOf(s).out && !s.crown.republic;
const reigning = s => isRoyal(s) && !!royalOf(s).reign;
const crownWord = g => (g === 'female' ? 'Queen' : g === 'male' ? 'King' : 'Monarch');
const princeWord = g => (g === 'female' ? 'Princess' : g === 'male' ? 'Prince' : 'Royal Highness');
function royalTitle(s) { return !isRoyal(s) ? null : reigning(s) ? `${crownWord(s.person.gender)} ${s.person.first}` : `${princeWord(s.person.gender)}${royalOf(s).how === 'wed' ? ', by marriage' : ''}`; }
// What the country gives you to live on, before you spend it on hats.
function royalPay(s) { return !isRoyal(s) || s.person.age < 18 || s.person.prison ? 0 : reigning(s) ? 240000 : royalOf(s).how === 'wed' ? 45000 : royalOf(s).ahead <= 3 ? 70000 : 32000; }
FLOW_HOOKS.push(s => (royalPay(s) ? [['The crown', royalPay(s)]] : []));
function freshCrown() { const g = pick(['male', 'female']); return { name: pick(ROYAL_NAMES), monarch: { first: firstNameFor(g), gender: g, age: rand(48, 74), parent: null }, mood: rand(50, 70), republic: false }; }
function moodWord(v) { return v >= 75 ? 'Flags in the windows' : v >= 55 ? 'Fond of you all, mostly' : v >= 35 ? 'Not sure what you are for' : v >= 18 ? 'Tired of paying for the hats' : 'There is a crowd at the gate'; }

function setBornRoyal(s, ahead) {
  const p = s.person;
  const c = s.crown;
  p.royal = { how: 'born', ahead, approval: 50, reign: null, out: null, wed: null };
  // The house takes the family's own name, whatever the player typed.
  c.name = p.last;
  const l = parents(s);
  for (const n of l) n.job = 'Royal';
  if (ahead === 1 && l.length) { const n = pick(l); c.monarch = { first: n.first, gender: n.gender, age: n.age, parent: n.id }; }
}
function crownMe(s) {
  const p = s.person;
  const r = royalOf(s);
  r.ahead = 0;
  r.reign = { from: s.year, crowned: false };
  s.crown.monarch = { first: p.first, gender: p.gender, age: p.age, parent: null, you: true };
  log(s, `${p.age < 18 ? 'You are too young, and it is yours. A very kind duke will do the reading until you are eighteen.' : `They came to find you, in the middle of an ordinary day, and knelt. You are ${crownWord(p.gender)}.`}`, 'milestone');
  if (p.age >= 18) s.eventQueue.unshift('r_crown');
}
function leaveCrown(s, why) {
  const r = royalOf(s);
  const c = s.crown;
  if (r.reign) { const g = pick(['male', 'female']); c.monarch = { first: firstNameFor(g), gender: g, age: rand(24, 50), parent: null }; }
  r.out = why; r.reign = null;
}

/* ---------------- Duties ---------------- */

function dutyBlock(s, k) { const d = DUTIES[k]; return !isRoyal(s) ? 'You are not one of them now.' : s.person.prison ? 'You are inside.' : s.person.age < 8 ? 'From age 8.' : d[9] && (!reigning(s) || s.person.age < 18) ? 'Only on the throne.' : usedThisYear(s, 'duty_' + k) ? 'Done this year.' : (s.used.duty || 0) >= DUTY_CAP ? 'Three a year. Your hand hurts.' : null; }
registerAct('duty', (s, k) => {
  const d = DUTIES[k];
  if (!d || dutyBlock(s, k)) return null;
  markUsed(s, 'duty_' + k);
  s.used.duty = (s.used.duty || 0) + 1;
  const r = royalOf(s);
  const good = statCheck(s.person.stats[d[3]] + 8, 46, d[3]);
  r.approval = clamp(r.approval + (good ? d[4] : d[5]), 0, 100);
  adjust(s, d[6]);
  return { ok: good, title: d[0], text: `${good ? d[7] : d[8]} (Approval ${(good ? d[4] : d[5]) > 0 ? '+' : ''}${good ? d[4] : d[5]})`, stay: true };
});
registerAct('royal_secret', (s, k) => {
  const x = SECRETS[k];
  if (!x || !isRoyal(s) || s.person.age < 16 || s.person.prison || usedThisYear(s, 'rs_' + k)) return null;
  markUsed(s, 'rs_' + k);
  const good = chance(k === 'hide' ? 0.75 : 0.5);
  adjust(s, x[3]);
  royalOf(s).approval = clamp(royalOf(s).approval + (good ? (k === 'paper' ? 8 : 0) : -9), 0, 100);
  return { ok: good, title: x[0], text: good ? x[4] : x[5], stay: true };
});
registerPopup('royal_leave', s => (isRoyal(s) ? { title: reigning(s) ? 'Give it back' : 'Leave', icon: '🚪', text: reigning(s) ? 'You would sign one sheet of paper. It cannot be unsigned. Nobody will know what to call you.' : 'No more hats. No more money, either. They will be sad, in a very organised way.', options: [{ label: reigning(s) ? 'Sign it' : 'Go', icon: '🖋️', act: 'royal_go' }], close: 'Not today' } : null));
registerAct('royal_go', s => {
  if (!isRoyal(s) || s.person.age < 18) return null;
  const was = reigning(s);
  leaveCrown(s, 'left');
  s.crown.mood = clamp(s.crown.mood - (was ? 16 : 4), 0, 100);
  adjust(s, { stress: -30, happiness: 8 });
  for (const n of parents(s)) adjustCloseness(n, -14);
  log(s, was ? 'You gave back the crown. You walked out through the front, carrying your own suitcase.' : 'You stopped being royal. It took one letter, and nine meetings.', 'milestone');
  return { ok: true, title: 'Outside', text: 'You bought a loaf of bread. You had never bought one. You did not know that they are warm.' };
});

/* ---------------- Events ---------------- */

const RE = (id, lo, title, text, choices) => ({ id: 'r_' + id, milestone: true, minAge: lo, maxAge: 120, title, text, choices: choices.map(([label, fx, ap, line, more]) => ({ label, effect: s => { adjust(s, fx); const r = royalOf(s); if (r) r.approval = clamp(r.approval + ap, 0, 100); return (more && more(s)) || line; } })) });
const ROYAL_EVENTS = [
  RE('crown', 18, 'The abbey', 'It weighs five pounds. It was made for somebody with a much bigger head. The old man holding it is shaking. "Ready?" he says, without moving his lips.', [['Hold still', { stress: 6, happiness: 8 }, 12, 'It came down. For a moment there was no sound in the whole country.', s => { if (royalOf(s).reign) royalOf(s).reign.crowned = true; }], ['Take it, and put it on yourself', { crime: 2, happiness: 10 }, -4, 'There was a gasp. Then somebody cheered, in the cheap seats.', s => { if (royalOf(s).reign) royalOf(s).reign.crowned = true; }], ['Wink at him', { happiness: 9 }, 8, 'He stopped shaking. He told that story for the rest of his life.', s => { if (royalOf(s).reign) royalOf(s).reign.crowned = true; }]]),
  RE('nanny', 5, 'You have been bitten by a pony', 'Eleven people have come running. One of them has a silver tray. You would like your mother. She is in another country, opening a dam.', [['Cry', { happiness: 3, stress: -4 }, 0, 'The cook picked you up. She smelled of onions. It is the thing that you remember best, from all of it.'], ['Bow to the pony', { looks: 1, karma: 2 }, 3, 'The pony bowed. Somebody had taught it. It has not bitten anybody since.']]),
  RE('school', 11, 'An ordinary school', 'You are the only one with a policeman. He is called Colin. He is sitting at the back, on a very small chair.', [['Share your lunch', { karma: 3, happiness: 5 }, 4, 'Nobody had ever seen a quail\'s egg. Nobody has asked to see another one.'], ['Escape from Colin', { fitness: 2, crime: 2, happiness: 7 }, -2, 'You were free for forty minutes. Colin has asked you, very quietly, not to tell anybody.']]),
  RE('photo', 16, 'A photograph', 'It is of you. You did not know that anybody was there. You are laughing, with your mouth full, and somebody else\'s hat on.', [['Buy it, before anybody sees', { money: -4000, stress: 4 }, 0, 'There was another photograph. There is always another photograph.'], ['Put it on the Christmas card', { happiness: 8 }, 11, 'It is the only one that people have ever kept.'], ['Shout at a photographer', { stress: 5, happiness: -3 }, -9, 'He photographed it.']]),
  RE('cousin', 20, 'Your cousin has written a book', 'It is called "Behind the Curtain". You are chapters four, nine and eleven.', [['Say nothing', { stress: 6 }, 3, 'It is what you do. By March it was being sold with a free pen.'], ['Read out chapter nine, on the radio', { creative: 2, happiness: 7 }, 9, 'You did the voices. Your cousin has asked for the voices to stop.'], ['Take away the cottage', { karma: -5, stress: 2 }, -6, 'There is going to be a second book.']]),
  RE('bill', 18, 'What it costs', 'It is on the front page. It is the number, in large type. Next to it there is a picture of a leaking school.', [['Give a third of it back', { karma: 8, happiness: 3 }, 14, 'You closed two of the houses. You had only ever been in one of them.', s => { payOrOwe(s.person, 15000); }], ['Explain about the tourists', { smarts: 1, stress: 4 }, -5, 'You are right, about the tourists. It did not help.'], ['Mend the school', { karma: 6, money: -20000 }, 9, 'You held the ladder. There is a brick with your name on it, low down, where the small ones can see it.']]),
  RE('balcony', 18, 'The balcony', 'They are all down there, right back to the river. You can hear them breathing. You are supposed to wave.', [['Wave', { happiness: 5 }, 4, 'From the elbow, not the wrist. You were taught by a woman of ninety, with a ruler.'], ['Go down', { happiness: 12, stress: 5, karma: 3 }, 12, 'Colin has not forgiven you. You were lifted right over the gate. Somebody gave you a baby, and somebody else a sandwich.']]),
  RE('crowd', 18, 'At the gate', 'There are a great many of them, and they are not waving. Somebody has thrown an egg. It has hit the horse.', [['Go out, and listen', { stress: 10, karma: 5 }, 15, 'You stood there for three hours. At the end, a woman gave you her coat. It had begun to rain.'], ['Close the shutters', { stress: 6 }, -8, 'You played cards. You could hear it, all evening, like the sea.'], ['Send out soup', { karma: 3 }, 4, 'They ate the soup. They stayed where they were. They said that it was good soup.']])
];
const ROYAL_MEET = { id: 'r_meet', minAge: 20, maxAge: 48, weight: 7, cooldown: 9, cond: s => !!s.crown && !s.crown.republic && !s.person.royal && !partnerOf(s) && !s.person.prison && (fameNow(s) >= 35 || houseTier(s) >= 2 || s.person.stats.looks >= 82 || s.person.stats.karma >= 88), title: 'Somebody by the coats', text: 'You came out for some air. Somebody else has, as well. They are sitting under the coats, with their shoes off, eating a whole cheese. You have seen that face. It is on the money.', choices: [
  { label: 'Sit down. Ask for some cheese.', effect: s => {
    if (!statCheck((s.person.stats.looks + s.person.stats.karma) / 2, 50, 'looks')) { adjust(s, { happiness: 4 }); return 'You talked until somebody came to look for them. They took the cheese.'; }
    const g = dateGender(s);
    const n = addPerson(s, 'partner', { gender: g, first: firstNameFor(g), last: s.crown.name, age: dateAge(s, 6), closeness: 64, job: 'Royal' });
    ensureLove(n); n.royal = true;
    adjust(s, { happiness: 12 });
    log(s, `You have been seen with ${n.first}. Of the ${s.crown.name} ${n.first}s.`, 'love');
    return `"${n.first}," said ${n.first}, holding out a hand with cheese on it. There was a car outside your house in the morning. It was not the police.`;
  } },
  { label: 'Bow, and hit your head on the coat rail', effect: s => { adjust(s, { happiness: 3, health: -1 }); return 'They laughed so much that they had to be fetched. A small box came, a week later. It was a plaster.'; } }] };
for (const e of ROYAL_EVENTS.concat(ROYAL_MEET)) { EVENTS.push(e); EVENTS_BY_ID[e.id] = e; }

/* ---------------- Every year ---------------- */

BACKGROUNDS.royal = { label: 'Royal family', weight: 1, familyWealth: 2500000, happiness: 0, parentJobs: ['Royal'] };
registerSystem({
  id: 'royal', order: 5,
  init(s) { s.crown = freshCrown(); s.person.royal = null; if (s.person.background === 'royal') { setBornRoyal(s, pick([1, 1, 2, 3, 4, 6])); log(s, `You are ${['next', 'second', 'third', 'fourth', 'fifth', 'sixth'][royalOf(s).ahead - 1]} in line. There were cannons. You slept through them.`, 'milestone'); } },
  migrate(s) { if (!s.crown) s.crown = freshCrown(); if (s.person.royal === undefined) s.person.royal = null; },
  heir(oldS, ns) {
    ns.crown = JSON.parse(JSON.stringify(oldS.crown || freshCrown()));
    ns.person.royal = null;
    const r = oldS.person.royal;
    const p = ns.person;
    const kin = oldS.people.find(n => n.alive && n.first === p.first && n.last === p.last && ['child', 'grandchild'].includes(n.role));
    if (!r || r.out || ns.crown.republic || !kin) { if (ns.crown.monarch.you) { const g = pick(['male', 'female']); ns.crown.monarch = { first: firstNameFor(g), gender: g, age: rand(24, 50), parent: null }; } return; }
    p.royal = { how: 'born', ahead: r.reign ? 0 : r.how === 'born' ? r.ahead : rand(2, 5), approval: clamp(Math.round(r.approval * 0.5 + 25), 0, 100), reign: null, out: null, wed: null };
    if (r.reign) crownMe(ns);
    else if (ns.crown.monarch.parent) ns.crown.monarch.parent = null;
  },
  year(s) {
    const p = s.person;
    const c = s.crown;
    const r = p.royal;
    if (c.republic) return;
    c.monarch.age++;
    c.mood = clamp(c.mood + (c.mood < 55 ? 1 : c.mood > 65 ? -1 : 0) + rand(-2, 2), 0, 100);
    // Marrying in, and out again.
    const w = partnerOf(s);
    if (!r && w && w.royal && w.role === 'spouse') { p.royal = { how: 'wed', ahead: 99, approval: 58, reign: null, out: null, wed: w.id }; c.mood = clamp(c.mood + 8, 0, 100); log(s, 'You waved, from a carriage. There is a tea towel with your face on it. It is not a good likeness.', 'milestone'); return; }
    if (r && !r.out && r.how === 'wed' && !s.people.some(n => n.id === r.wed && n.role === 'spouse')) { r.out = 'left'; log(s, 'You are not royal any more. They let you keep the tea towel.', 'love'); return; }
    if (!r || r.out) { if (!c.monarch.you && c.monarch.age > 70 && chance((c.monarch.age - 68) / 45)) newMonarch(s); return; }
    if (p.prison) { if (r.reign || r.ahead < 99) { c.mood = clamp(c.mood - 20, 0, 100); } leaveCrown(s, 'fell'); log(s, 'There is no longer a chair for you, at the palace. There is a small gap, where the chair was.', 'milestone'); return; }
    // A child on the throne grows up.
    if (r.reign) {
      c.monarch.age = p.age;
      if (p.age === 18 && !r.reign.crowned) s.eventQueue.unshift('r_crown');
    } else if (r.how === 'born') {
      const par = c.monarch.parent;
      const gone = par ? !s.people.some(n => n.id === par && n.alive) : c.monarch.age > 66 && chance((c.monarch.age - 64) / 40);
      if (gone) { if (r.ahead <= 1) { crownMe(s); return; } r.ahead--; newMonarch(s); if (r.ahead === 1) log(s, 'You are next, now. People have started to stand up when you come in.', 'event'); } else if (r.ahead > 1 && r.ahead < 99 && chance(0.02)) { r.ahead++; log(s, 'A baby has been born, at the palace. You are one place further back. You sent a rabbit.', 'family'); } else if (r.ahead > 1 && chance(0.03)) { r.ahead--; log(s, 'Your cousin has given it all up, for a baker. You are one place nearer.', 'event'); }
    }
    r.approval = clamp(r.approval + (r.approval > 50 ? -2 : 1) - (p.law && p.law.heat > 45 ? 6 : 0), 0, 100);
    const weight = r.reign ? 0.28 : r.how === 'wed' || r.ahead <= 2 ? 0.1 : 0.04;
    c.mood = clamp(Math.round(c.mood + (r.approval - c.mood) * weight), 0, 100);
    if (r.reign && p.age >= 18) adjust(s, { stress: 4 });
    if (c.mood < 14 && chance(0.4)) {
      c.republic = s.year;
      const was = !!r.reign;
      leaveCrown(s, 'fell');
      adjust(s, { happiness: -20, stress: was ? 15 : 5 });
      log(s, 'They voted. It is a republic. There was no shouting. A man came, with a list, and counted the spoons.', 'milestone');
      return;
    }
    if (c.mood < 28 && p.age >= 18 && chance(0.6)) s.eventQueue.push('r_crowd');
    else if (chance(0.3)) { const fit = ROYAL_EVENTS.filter(e => !['r_crown', 'r_crowd'].includes(e.id) && p.age >= e.minAge && !(p.flags.royalSeen || []).includes(e.id) && (r.how === 'born' || p.age >= 18) && !(['r_nanny', 'r_school'].includes(e.id) && p.age > (e.id === 'r_nanny' ? 9 : 16))); if (fit.length) { const e = pick(fit); p.flags.royalSeen = (p.flags.royalSeen || []).concat(e.id); s.eventQueue.push(e.id); } else p.flags.royalSeen = []; }
  }
});
function newMonarch(s) {
  const old = s.crown.monarch;
  const g = pick(['male', 'female']);
  s.crown.monarch = { first: firstNameFor(g), gender: g, age: rand(34, 58), parent: null };
  if (s.person.age >= 5) log(s, `${crownWord(old.gender)} ${old.first} has died. The shops shut. ${crownWord(g)} ${s.crown.monarch.first} is on the money now.`, 'event');
}

/* ---------------- Screen ---------------- */

function renderCrown() {
  const p = G.person;
  const r = p.royal;
  const c = G.crown;
  if (c.republic || r.out) return `<div class="card"><h2>The House of ${c.name}</h2><p>${c.republic ? `There has been no crown since ${c.republic}. The palace is a museum. You may go in for half price.` : r.out === 'left' ? 'You left. You are on one or two old plates.' : 'You are not spoken of, at dinner.'}</p></div>`;
  return `<div class="card"><h2>The House of ${c.name}</h2><div class="dev-name">${esc(royalTitle(G))}</div><p class="small muted" style="margin:4px 0 8px">${r.reign ? `On the throne since ${r.reign.from}.` : `${crownWord(c.monarch.gender)} ${esc(c.monarch.first)} is ${c.monarch.age}. ${r.how === 'wed' ? 'You walk two steps behind, and slightly to the left.' : r.ahead === 1 ? 'You are next.' : `There are ${r.ahead - 1} between you and the chair.`}`}</p>${statBar('They like you', r.approval)}${statBar('They like all of you', c.mood)}<div class="small muted">${moodWord(c.mood)}.</div>${royalPay(G) ? kvRow('From the crown', `${fmtMoney(royalPay(G))} a year`) : ''}</div>
    <div class="card"><h2>Duties: ${DUTY_CAP - (G.used.duty || 0)} left</h2><div class="opts">${Object.entries(DUTIES).filter(([, d]) => !d[9] || r.reign).map(([k, d]) => optionButton({ label: d[0], icon: d[1], desc: d[2], fx: [[cap(d[3])]], act: 'duty', args: [k], locked: dutyBlock(G, k) })).join('')}</div></div>
    ${p.age >= 16 ? `<div class="card"><h2>When nobody is looking</h2><div class="opts">${Object.entries(SECRETS).map(([k, x]) => optionButton({ label: x[0], icon: x[1], desc: x[2], act: 'royal_secret', args: [k], locked: usedThisYear(G, 'rs_' + k) ? 'Done this year.' : null })).join('')}${p.age >= 18 ? optionButton({ label: r.reign ? 'Give it back' : 'Leave', icon: '🚪', desc: 'For good.', act: 'popup_open', args: ['royal_leave'] }) : ''}</div></div>` : ''}`;
}
registerTab({ id: 'crown', label: 'The Crown', order: 60.5, show: s => !!s.person.royal && !s.person.prison, render: () => renderCrown() });
