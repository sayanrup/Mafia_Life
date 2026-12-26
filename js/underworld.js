/* ============================================================
   SECOND CHANCE - the streets: rungs, contacts, a crew, jobs, prison

   person.under = { crew: [{ id, person: personId | null, first, last,
     skill, nerve, loyal }], contacts: { role: { first, last, trust } },
     jobs, take, told }
   person.inside = null | { respect, mate: { first, last, nature },
     gang, plan: 0-3, told }     (only while in prison)
   No job here describes how anything is really done.
   ============================================================ */

const RUNGS = [[0, 5, 'Trouble', 'Pranks, sweets, and a very innocent face.'], [15, 11, 'Bad company', 'People know your name. Not teachers. People.'], [28, 14, 'Light fingers', 'It is easy, and that is what is wrong with it.'], [42, 16, 'Working', 'There are jobs, if you know who to ask.'], [55, 18, 'A crew', 'Three people who would open a door for you.'], [68, 18, 'The life', 'Somebody in an expensive coat knows your name.']];
function rungOf(s) { const p = s.person; let r = 0; RUNGS.forEach((x, i) => { if (p.stats.crime >= x[0] && p.age >= x[1]) r = i; }); return r; }
const MAX_CREW = 4;
const CONTACTS = { fence: ['A fence', '🏚️', 'Buys anything, asks nothing. You get more for what you bring.'], driver: ['A driver', '🚐', 'Has never been late, or seen.'], forger: ['A forger', '🖋️', 'You are whoever you need to be. Less heat.'], officer: ['An officer', '👮', 'Has a boat to pay for. Files get lost.'] };

// [id, name, icon, street smarts needed, low, high, difficulty, people needed, court tier, line]
const TARGETS = [
  ['shed', 'The bicycle shed', '🚲', 25, 80, 400, 24, 0, 1, 'Nineteen bicycles and one lock.'], ['kiosk', 'The kiosk by the station', '📰', 28, 200, 900, 30, 0, 1, 'He counts it twice, at ten, with his back to the door.'], ['lorry', 'A lorry full of trainers', '👟', 35, 1500, 6000, 40, 1, 2, 'Left feet in one lorry, right feet in another. Find out which.'],
  ['arcade', 'The arcade', '🕹️', 38, 2000, 7000, 42, 1, 2, 'It is all in coins. Think about your back.'], ['villa', 'The house on the hill', '🏡', 44, 6000, 26000, 50, 1, 2, 'They are skiing. They have told everybody that they are skiing.'], ['garage', 'Four fast cars', '🏎️', 48, 14000, 52000, 54, 2, 2, 'A man abroad has a list. He is very particular about the colour.'],
  ['pawn', 'The pawnbroker\'s safe', '🔐', 52, 18000, 64000, 57, 2, 2, 'Half of it was stolen already. That is not a defence.'], ['races', 'The takings at the races', '🐎', 58, 45000, 130000, 62, 3, 3, 'Thirty thousand people, all looking at the horses.'], ['gallery', 'One small painting', '🖼️', 62, 90000, 260000, 66, 2, 3, 'It is of a door. Somebody wants it very much.'],
  ['bank', 'A branch of Pell Bank', '🏦', 66, 120000, 420000, 70, 3, 3, 'Marble outside, carpet inside. You know the rest.'], ['train', 'The night mail', '🚂', 72, 260000, 800000, 76, 4, 3, 'It has not stopped at Fenny Halt since 1963.'], ['jewels', 'The Vaudrey exhibition', '💎', 78, 500000, 1600000, 82, 4, 3, 'One night, one egg, and nine guards who have been told about you.']
];
const APPROACH = { quiet: ['Quietly', '🤫', 'Nobody was ever there.', 0, 0.6, 1], fast: ['Fast', '💨', 'In and out before anybody has stood up.', -3, 1.5, 1.05], inside: ['Somebody inside', '🔑', 'It costs a fifth, and a favour.', 9, 0.8, 0.8] };
// Two of these happen on every job: [text, [reply, stat or 'crew', good, bad] x3]
const JOB_SCENES = [
  ['There is a light on. There was not going to be a light on.', ['Wait', 'smarts', 'It was a fish tank. You waited nine minutes for a fish.', 'You waited. So did whoever was in there.'], ['Send {c} to look', 'crew', '{c} came back, and nodded once.', '{c} came back with a biscuit, and an old lady.'], ['Go now', 'fitness', 'You were in and past it before you had finished being afraid.', 'You were in. So was he.']],
  ['A dog. A large one. It has not barked yet. It is thinking about it.', ['Sit down, and let it come', 'karma', 'Her name is Princess. She came with you as far as the wall.', 'It came. It had thought about it.'], ['Give it your sandwich', 'smarts', 'It was a very good sandwich.', 'It ate the sandwich, and then the sleeve.'], ['Let {c} talk to it', 'crew', '{c} grew up with dogs. You had not known that.', '{c} is afraid of dogs. You had not known that.']],
  ['A police car has stopped, across the road. They are eating chips.', ['Walk past, and say good evening', 'looks', '"Evening," they said. One of them held the door.', '"Hold on," said one of them, with his mouth full.'], ['Stand completely still', 'crime', 'Eleven minutes. Your leg has never been the same.', 'You stood completely still, in the light of the only lamp.'], ['{c} makes a noise, further off', 'crew', 'A dustbin lid, two streets away. The chips went out of the window.', 'It was meant to be further off.']],
  ['It is not here. The thing you came for is not here. Something else is here.', ['Take the something else', 'crime', 'It was worth more. You have never told anybody that you did not know.', 'It was a very heavy lamp.'], ['Look again', 'smarts', 'Behind the clock. It is always behind the clock.', 'You looked for a long time. That was the trouble.'], ['Leave', null, 'You came home with nothing, and slept like a child.', '']],
  ['{c} has stopped on the stairs. {c} is shaking. "I cannot," says {c}.', ['Take their hand', 'karma', '{c} looked at the hand. Then {c} went first.', 'You both stood there, holding hands, on the stairs, for too long.'], ['"Then wait here"', 'smarts', 'It was better with somebody on the stairs, it turned out.', '{c} did not wait there.'], ['"Now," you say, very quietly', 'crime', '{c} went. Neither of you has mentioned it.', '{c} said, quite loudly, "No".']],
  ['The way out is not the way out any more. There is a van in front of it.', ['Over the roof', 'fitness', 'For a moment you were above everything, running. You will remember that part.', 'It was a glass roof.'], ['Through the front, like customers', 'looks', 'You held the door for a lady with a pram.', 'You held the door for a sergeant.'], ['{c} moves the van', 'crew', '{c} did it in eleven seconds. {c} has never owned a car.', '{c} moved the van. Into the wall.']]
];

function ensureUnder(s) { const p = s.person; p.under = Object.assign({ crew: [], contacts: {}, jobs: 0, take: 0, told: false }, p.under || {}); if (p.prison && !p.inside) p.inside = freshInside(); if (!p.prison) p.inside = null; }
const crewOf = s => s.person.under.crew;
const mate = s => crewOf(s).length ? pick(crewOf(s)).first : null;
function crewSkill(s) { const c = crewOf(s); return c.length ? c.reduce((t, x) => t + x.skill * 0.6 + x.nerve * 0.4, 0) / c.length : 0; }
function targetOdds(s, t, how) {
  const p = s.person;
  const c = crewOf(s);
  return clamp(50 + (p.stats.crime - t[6]) * 0.9 + (c.length ? (crewSkill(s) - 50) * 0.22 : 0) + Math.max(0, c.length - t[7]) * 3 + APPROACH[how][3] + (p.under.contacts.driver ? 5 : 0) - (p.law.heat > 50 ? 8 : 0), 6, 93);
}
const jobWord = v => v >= 75 ? 'Good' : v >= 58 ? 'Fair' : v >= 40 ? 'Risky' : 'A long shot';

registerPopup('targets', s => {
  const p = s.person;
  return { title: 'Plan a robbery', icon: '🗺️', text: `${Math.max(0, 2 - (s.used.jobs || 0))} of 2 left this year. Everything you take, somebody loses.`, options: TARGETS.filter(t => t[3] <= p.stats.crime + 14).map(t => ({ label: t[1], icon: t[2], desc: t[9], fx: [[`${shortMoney(t[4])} to ${shortMoney(t[5])}`], [jobWord(targetOdds(s, t, 'quiet')), targetOdds(s, t, 'quiet') < 45 ? 'down' : ''], ...(t[7] ? [[`Needs ${t[7]} with you`]] : [])], act: 'popup_open', args: ['job_how', t[0]], locked: jobBlock(s, t) })) };
});
function jobBlock(s, t) {
  const p = s.person;
  return p.age < 14 ? 'You have homework.' : p.prison ? 'You are inside.' : p.law.case ? 'You have a court date. Do not be stupid.' : (s.used.jobs || 0) >= 2 ? 'Two a year. The careful ones do none.' : usedThisYear(s, 'job_' + t[0]) ? 'They have changed the locks.' : p.stats.crime < t[3] ? `Needs Street Smarts of ${t[3]}. Yours is ${Math.round(p.stats.crime)}.` : crewOf(s).length < t[7] ? `Needs ${t[7]} people you trust. You have ${crewOf(s).length}.` : null;
}
registerPopup('job_how', (s, id) => { const t = TARGETS.find(x => x[0] === id); return t && { title: t[1], icon: t[2], text: 'How?', options: Object.entries(APPROACH).map(([k, a]) => ({ label: a[0], icon: a[1], desc: a[2], fx: [[jobWord(targetOdds(s, t, k)), targetOdds(s, t, k) < 45 ? 'down' : ''], [k === 'fast' ? 'Loud' : k === 'quiet' ? 'Little heat' : 'Some heat', k === 'fast' ? 'down' : '']], act: 'job_go', args: [id, k], locked: jobBlock(s, t) })), close: 'Go home' }; });
registerAct('job_go', (s, id, how) => {
  const t = TARGETS.find(x => x[0] === id);
  if (!t || !APPROACH[how] || jobBlock(s, t)) return null;
  markUsed(s, 'job_' + id);
  s.used.jobs = (s.used.jobs || 0) + 1;
  const order = JOB_SCENES.map((_, i) => i).filter(i => crewOf(s).length || i !== 4).sort(() => Math.random() - 0.5).slice(0, 2);
  return { popup: 'job_scene', args: [id, how, order, 0, 0, mate(s)] };
});
registerPopup('job_scene', (s, id, how, order, step, edge, c) => {
  const t = TARGETS.find(x => x[0] === id);
  const q = JOB_SCENES[order[step]];
  if (!t || !q) return null;
  const f = x => x.replace(/\{c\}/g, esc(c || 'somebody'));
  return { title: t[1], icon: t[2], text: f(q[0]), options: q.slice(1).filter(r => r[1] !== 'crew' || c).map(r => ({ label: f(r[0]), icon: '', act: 'job_reply', args: [id, how, order, step, edge, c, q.indexOf(r)] })), close: null };
});
registerAct('job_reply', (s, id, how, order, step, edge, c, i) => {
  const t = TARGETS.find(x => x[0] === id);
  const q = JOB_SCENES[order[step]];
  const r = q && q[i];
  if (!t || !r || !APPROACH[how]) return null;
  const f = x => x.replace(/\{c\}/g, c || 'somebody');
  if (r[1] === null) { adjust(s, { stress: -3 }); return { ok: true, title: 'Home', text: f(r[2]) }; }
  const v = r[1] === 'crew' ? crewSkill(s) + 6 : s.person.stats[r[1]] + (r[1] === 'crime' ? 0 : 4);
  const good = statCheck(v, 48);
  const next = edge + (good ? 13 : -15);
  if (step + 1 < order.length) return { popup: 'job_next', args: [id, how, order, step + 1, next, mate(s), f(good ? r[2] : r[3]), good] };
  return finishJob(s, t, how, next, f(good ? r[2] : r[3]));
});
registerPopup('job_next', (s, id, how, order, step, edge, c, line, good) => ({ title: good ? 'So far, so good' : 'That was not the plan', icon: good ? '🌙' : '😬', text: '', html: `<p class="result-text">${esc(line)}</p>`, options: [{ label: 'Go on', icon: '➡️', act: 'popup_open', args: ['job_scene', id, how, order, step, edge, c] }, { label: 'Leave it, all of it, now', icon: '🏃', desc: 'You can still walk away.', act: 'job_leave', args: [good] }], close: null }));
POPUP_LEAVE.job_scene = s => ACTS.job_leave(s, true);
POPUP_LEAVE.job_next = (s, id, how, order, step, edge, c, line, good) => ACTS.job_leave(s, good);
registerAct('job_leave', (s, good) => { addLawHeat(s, good ? 1 : 5); adjust(s, { stress: -2 }); for (const c of crewOf(s)) c.loyal = clamp(c.loyal - 5, 0, 100); return { ok: true, title: 'You walked away', text: 'Nobody spoke on the way home. It is not the worst sort of silence.' }; });
function finishJob(s, t, how, edge, line) {
  const p = s.person;
  const u = p.under;
  const c = crewOf(s);
  const win = chance(clamp(targetOdds(s, t, how) + edge, 4, 96) / 100);
  const a = APPROACH[how];
  addLawHeat(s, Math.round((4 + t[8] * 4) * a[4] * (u.contacts.forger ? 0.75 : 1) * (win ? 1 : 1.6)));
  if (win) {
    const all = Math.round(rand(t[4], t[5]) * a[5] * (u.contacts.fence ? 1.2 : 1));
    const mine = Math.round(all / (1 + c.length * 0.55));
    p.money += mine;
    u.jobs++; u.take += mine;
    adjust(s, { crime: 3 + t[8], karma: -3 - t[8] * 2, happiness: 7, stress: 5 });
    for (const x of c) { x.loyal = clamp(x.loyal + 6, 0, 100); x.skill = clamp(x.skill + rand(1, 4), 0, 100); const n = s.people.find(q => q.id === x.person && q.alive); if (n) adjustCloseness(n, 4); }
    if (t[8] === 3) log(s, `Somebody robbed ${t[1].replace(/^(The|A|One) /, q => q.toLowerCase())}. It was in all the papers. You read it twice.`, 'milestone');
    else log(s, `You did a job: ${t[1].toLowerCase()}.`, 'crime');
    const missing = Object.keys(CONTACTS).filter(k => !u.contacts[k]);
    if (missing.length && chance(0.32)) { const k = pick(missing); u.contacts[k] = { first: firstNameFor(pick(['male', 'female'])), last: pick(LAST_NAMES), trust: 50 }; return { ok: true, title: `${fmtMoney(mine)}, your share`, text: `${line} Afterwards somebody bought you a drink. ${u.contacts[k].first} is ${CONTACTS[k][0].replace(/^A/, 'a')}, and thinks that you could be useful to each other.` }; }
    return { ok: true, title: `${fmtMoney(mine)}, your share`, text: `${line} ${pick(['You counted it on the bed, with the curtains shut. Then you sat there.', 'On the way home you gave some of it to a man in a doorway. You do not know why.', 'Nobody saw. You keep telling yourself that, in a pleased voice.'])}` };
  }
  adjust(s, { stress: 12, karma: -2, crime: 1 });
  const got = c.length && chance(0.45) ? pick(c) : null;
  if (got) {
    // One of yours is taken. What they say depends on what they think of you.
    u.crew = c.filter(x => x !== got);
    const n = s.people.find(q => q.id === got.person && q.alive);
    if (n) adjustCloseness(n, -18);
    if (chance(clamp((62 - got.loyal) / 100, 0.05, 0.6))) { addLawHeat(s, 12); openCase(s, `robbery (${t[1].toLowerCase()})`, t[8]); log(s, `They caught ${got.first}. ${got.first} told them your name.`, 'crime'); return null; }
    log(s, `They caught ${got.first}. ${got.first} said nothing at all.`, 'crime');
    return { ok: false, title: `They have ${got.first}`, text: `${line} You ran. ${got.first} did not run fast enough. They were asked for your name for nine hours, and gave them a recipe for soup.` };
  }
  if (chance(0.62)) { openCase(s, `robbery (${t[1].toLowerCase()})`, t[8]); return null; }
  return { ok: false, title: 'Nothing', text: `${line} You got away with your life, and somebody else's hat.` };
}

/* ---------------- Crew and contacts ---------------- */

function crewCandidates(s) { return s.people.filter(n => n.alive && n.age >= 16 && n.age <= 70 && ['friend', 'sibling', 'child', 'nibling'].includes(n.role) && (n.role !== 'child' || n.age >= 18) && !crewOf(s).some(c => c.person === n.id)); }
registerPopup('crew_add', s => ({ title: 'Ask somebody', icon: '🤜', text: 'People you know. If it goes wrong, it goes wrong for them as well.', options: crewCandidates(s).sort((a, b) => b.closeness - a.closeness).slice(0, 7).map(n => ({ label: esc(fullName(n)), icon: '🧑', desc: `Your ${roleLabel(n).toLowerCase()}, ${n.age}. Bond ${Math.round(n.closeness)}.`, act: 'crew_ask', args: [n.id], locked: crewBlock(s) || (usedThisYear(s, 'crew_' + n.id) ? 'You asked this year.' : null) })).concat([{ label: 'Somebody who knows somebody', icon: '🕴️', desc: 'Good hands. You will not know anything else about them.', fx: [['$2,000', 'cost']], act: 'crew_ask', args: [null], locked: crewBlock(s) || (usedThisYear(s, 'crew_x') ? 'Once a year.' : s.person.money < 2000 ? 'Needs $2,000.' : null) }]) }));
function crewBlock(s) { return rungOf(s) < 4 ? 'Nobody would follow you yet. Street Smarts of 55, and 18 years.' : s.person.prison ? 'You are inside.' : crewOf(s).length >= MAX_CREW ? 'Four is a crew. Five is a crowd.' : null; }
registerAct('crew_ask', (s, id) => {
  if (crewBlock(s) || usedThisYear(s, 'crew_' + (id || 'x'))) return null;
  const p = s.person;
  if (!id) { if (p.money < 2000) return null; markUsed(s, 'crew_x'); p.money -= 2000; const g = pick(['male', 'female']); const c = { id: uid('w'), person: null, first: firstNameFor(g), last: pick(LAST_NAMES), skill: rand(48, 78), nerve: rand(45, 80), loyal: rand(20, 45) }; crewOf(s).push(c); return { ok: true, title: c.first, text: `${c.first} shook your hand, looked at your shoes, and said, "When?"`, stay: true }; }
  const n = s.people.find(x => x.id === id && x.alive);
  if (!n || !crewCandidates(s).includes(n)) return null;
  markUsed(s, 'crew_' + id);
  const street = n.kid ? n.kid.st.street : 0;
  if (chance(clamp(0.12 + n.closeness / 190 + street / 200 + (n.job && !n.adopted ? -0.05 : 0.1), 0.05, 0.85))) { crewOf(s).push({ id: uid('w'), person: n.id, first: n.first, last: n.last, skill: clamp(rand(25, 60) + Math.round(street / 4), 10, 95), nerve: rand(25, 75), loyal: clamp(Math.round(n.closeness), 30, 95) }); return { ok: true, title: n.first, text: `${n.first} was quiet for a long time, and then said, "All right. But I hold the torch."`, stay: true }; }
  adjustCloseness(n, -9);
  return { ok: false, title: n.first, text: pick([`${n.first} laughed, and then saw your face, and stopped.`, `"I am going to forget that you asked me that," said ${n.first}, and has not.`]), stay: true };
});
registerPopup('crew', (s, id) => {
  const c = crewOf(s).find(x => x.id === id);
  if (!c) return null;
  const used = usedThisYear(s, 'cw_' + id) ? 'Once a year.' : null;
  return { title: `${esc(c.first)} ${esc(c.last)}`, icon: '🧑', text: c.person ? 'Somebody you knew before all this.' : 'You do not know where they live. They have mentioned that.', html: statBar('Skill', c.skill) + statBar('Nerve', c.nerve) + statBar('Loyalty', c.loyal) + '<div style="height:8px"></div>', options: [
    { label: 'Pay them properly', icon: '💵', fx: [['$3,000', 'cost'], ['Loyalty +15']], act: 'crew_do', args: [id, 'pay'], locked: used || (s.person.money < 3000 ? 'Needs $3,000.' : null) }, { label: 'Practise', icon: '🎯', desc: 'In a field, with a stopwatch.', act: 'crew_do', args: [id, 'train'], locked: used }, { label: 'Have dinner, and talk about something else', icon: '🍲', act: 'crew_do', args: [id, 'talk'], locked: used }, { label: 'Let them go', icon: '🚪', desc: 'They know a great deal about you.', act: 'crew_do', args: [id, 'drop'] }] };
});
registerAct('crew_do', (s, id, w) => {
  const c = crewOf(s).find(x => x.id === id);
  if (!c || (w !== 'drop' && usedThisYear(s, 'cw_' + id)) || (w === 'pay' && s.person.money < 3000)) return null;
  if (w === 'drop') { s.person.under.crew = crewOf(s).filter(x => x !== c); if (c.loyal < 30 && chance(0.4)) { addLawHeat(s, 18); return { ok: false, title: c.first, text: `${c.first} took it well. Two weeks later there was a car outside your house, with two men in it, not eating chips.` }; } return { ok: true, title: c.first, text: `"Good," said ${c.first}. "I have been wanting to be a gardener."` }; }
  markUsed(s, 'cw_' + id);
  if (w === 'pay') { s.person.money -= 3000; c.loyal = clamp(c.loyal + 15, 0, 100); return { ok: true, title: c.first, text: `${c.first} counted it, and gave you back a twenty. "You are bad at this part," said ${c.first}, kindly.`, stay: true }; }
  if (w === 'train') { c.skill = clamp(c.skill + rand(5, 10), 0, 100); c.nerve = clamp(c.nerve + rand(2, 7), 0, 100); return { ok: true, title: c.first, text: 'Forty-one seconds. Then thirty-six. Then a cow.', stay: true }; }
  c.loyal = clamp(c.loyal + 9, 0, 100); const n = s.people.find(x => x.id === c.person && x.alive); if (n) adjustCloseness(n, 6); adjust(s, { happiness: 3, stress: -2 });
  return { ok: true, title: c.first, text: `${c.first} has a daughter who plays the tuba. You talked about the tuba until eleven.`, stay: true };
});
registerPopup('contact', (s, k) => {
  const c = s.person.under.contacts[k];
  if (!c) return null;
  return { title: `${esc(c.first)} ${esc(c.last)}`, icon: CONTACTS[k][1], text: `${CONTACTS[k][0]}. ${CONTACTS[k][2]}`, options: k === 'officer' ? [{ label: 'Help with the boat', icon: '⛵', desc: 'A file goes missing.', fx: [['$8,000', 'cost'], ['Heat -25']], act: 'contact_do', args: [k], locked: usedThisYear(s, 'ct_' + k) ? 'Once a year.' : s.person.money < 8000 ? 'Needs $8,000.' : s.person.law.heat < 10 ? 'Nobody is looking for you.' : null }] : [{ label: 'Send a card at Christmas', icon: '🎄', act: 'contact_do', args: [k], locked: usedThisYear(s, 'ct_' + k) ? 'Sent.' : null }] };
});
registerAct('contact_do', (s, k) => {
  const c = s.person.under.contacts[k];
  if (!c || usedThisYear(s, 'ct_' + k) || (k === 'officer' && s.person.money < 8000)) return null;
  markUsed(s, 'ct_' + k);
  if (k !== 'officer') { c.trust = clamp(c.trust + 10, 0, 100); return { ok: true, text: 'You did not sign it. They would have been offended if you had.' }; }
  s.person.money -= 8000;
  if (chance(0.08)) { delete s.person.under.contacts.officer; addLawHeat(s, 25); return { ok: false, title: 'The boat', text: 'The boat has been taken, as evidence. So has he.' }; }
  addLawHeat(s, -25); adjust(s, { karma: -2 });
  return { ok: true, title: 'Lost', text: 'There was a small fire, in one drawer.' };
});

/* ---------------- Inside ---------------- */

function freshInside() { const g = pick(['male', 'female']); return { respect: 15, mate: { first: firstNameFor(g), last: pick(LAST_NAMES), nature: pick(['quiet', 'old', 'loud', 'clever']) }, gang: false, plan: 0, told: false }; }
const MATE_LINES = { quiet: ['Has said nine words. They were all good ones.', 'plays chess against the wall, and loses'], old: ['Has been here since before you were born.', 'knows which guard has a sick wife, and asks after her'], loud: ['Sings. All of it. Both parts.', 'taught you a song about a sergeant'], clever: ['Did something with numbers.', 'explained the whole of money to you, on the back of a letter'] };
const INSIDE_ACTS = {
  mate: ['Talk to your cellmate', '🛏️', s => MATE_LINES[s.person.inside.mate.nature][0], null], library: ['The library', '📚', () => 'Four hundred books, and the last page is missing from most.', null], letter: ['Write home', '✉️', () => 'They read it first. You write for both of them.', s => s.people.some(n => n.alive) ? null : 'There is nobody to write to.'],
  stand: ['Stand up to somebody', '👊', () => 'It has to be done once. It is better in the first year.', null], gang: ['Sit at their table', '🃏', () => 'Nobody will touch you. You will owe them.', s => s.person.inside.gang ? 'You sit there now.' : null], parole: ['Ask for parole', '🪑', () => 'Three people, one table, one glass of water.', s => (s.person.prison.total - s.person.prison.yearsLeft) * 2 >= s.person.prison.total - 1 ? null : 'After about half of your time.'],
  plan: ['Look at the fence', '🌒', s => ['You notice that the laundry goes out on Thursdays.', 'You know who drives it.', 'You have a coat.', 'It is Thursday.'][s.person.inside.plan], null], tell: ['Tell them everything', '🐀', () => 'Names. They would take years off. So would the others.', s => s.person.inside.told ? 'You have told them.' : crewOf(s).length || s.person.mob.out || s.person.mob.rackets.length || s.person.under.jobs ? null : 'You have nothing that they want.']
};
registerAct('inside', (s, k) => {
  const p = s.person;
  const x = INSIDE_ACTS[k];
  if (!p.prison || !p.inside || !x || usedThisYear(s, 'in_' + k) || (x[3] && x[3](s))) return null;
  const i = p.inside;
  if (k === 'letter') return { popup: 'letter' };
  if (k === 'parole') return { popup: 'parole' };
  markUsed(s, 'in_' + k);
  if (k === 'mate') { i.respect = clamp(i.respect + 4, 0, 100); adjust(s, { stress: -7, happiness: 3, smarts: i.mate.nature === 'clever' ? 2 : 0, crime: i.mate.nature === 'old' ? 2 : 0 }); return { ok: true, title: i.mate.first, text: `${i.mate.first} ${MATE_LINES[i.mate.nature][1]}.` }; }
  if (k === 'library') { adjust(s, { smarts: 4, stress: -4 }); if (p.education.level === 'none' || p.education.level === 'primary' || !['highschool', 'college'].includes(p.education.level)) { if (chance(0.55)) { p.education.level = 'highschool'; log(s, 'You finished school, in prison. They let you wear the hat.', 'school'); return { ok: true, title: 'The hat', text: 'You finished school. Eleven men and a guard clapped. The guard started it.' }; } } return { ok: true, title: 'The library', text: 'You have decided how all of them end.' }; }
  if (k === 'stand') { if (statCheck(p.stats.fitness * 0.6 + p.stats.crime * 0.4, 50, 'fitness')) { i.respect = clamp(i.respect + 24, 0, 100); adjust(s, { crime: 3, karma: -1 }); return { ok: true, title: 'The yard', text: 'It was over quickly. It was quiet at lunch. Somebody moved his tray, to make room.' }; } i.respect = clamp(i.respect + 7, 0, 100); adjust(s, { health: -13 }); return { ok: false, title: 'The yard', text: 'You lost, badly, and got up, and that was the part that people talked about.' }; }
  if (k === 'gang') { i.gang = true; i.respect = clamp(i.respect + 20, 0, 100); adjust(s, { crime: 4, karma: -5, stress: -5 }); return { ok: true, title: 'Their table', text: 'Somebody pushed the salt to you. That was all. That was the whole of it.' }; }
  if (k === 'plan') {
    if (i.plan < 3) { if (chance(0.78)) { i.plan++; return { ok: true, title: 'Thursday', text: ['The laundry goes at ten past nine. There are eleven bags. Nobody counts them.', `He is called Dennis. He has a bad back, and ${chance(0.5) ? 'a son in here' : 'debts'}.`, 'It came in a cake. It was not in the cake. It was the cake that was a distraction.'][i.plan - 1] }; } i.plan = 0; p.prison.yearsLeft += 1; p.prison.total += 1; return { ok: false, title: 'They found it', text: 'It was under the loose tile. Everybody\'s is under the loose tile. One more year.' }; }
    if (chance(clamp(0.38 + (p.stats.crime + p.stats.smarts - 100) / 220 + (i.gang ? 0.1 : 0), 0.1, 0.8))) { p.prison = null; p.inside = null; recordOffense(s, 'escaping from prison', 2); addLawHeat(s, 55); adjust(s, { happiness: 18, crime: 8 }); log(s, 'You went out with the sheets. By noon you were in a wheat field, laughing.', 'milestone'); return { ok: true, title: 'Bag eleven', text: 'Nobody counted. You lay very still, and it smelled of soap, and then somebody opened the doors, and it was the sky.' }; }
    i.plan = 0; p.prison.yearsLeft += 3; p.prison.total += 3; adjust(s, { health: -8, happiness: -12 }); return { ok: false, title: 'Bag eleven', text: 'There was a new man on the gate. The new man counts. Three more years.' };
  }
  // Telling: years off, and everybody knows.
  i.told = true; p.under.told = true; i.respect = 0; p.prison.yearsLeft = Math.max(1, Math.round(p.prison.yearsLeft * 0.45)); adjust(s, { karma: -4, stress: 14 });
  for (const c of crewOf(s)) { const n = s.people.find(q => q.id === c.person && q.alive); if (n) { adjustCloseness(n, -60); n.grudge = 3; } }
  p.under.crew = []; if (s.house) dread(s, -120);
  return { ok: true, title: 'A small room', text: 'You talked for two days. A woman typed it. When you came back to the wing, nobody was looking at you. Nobody at all.' };
});
registerPopup('letter', s => ({ title: 'Write to whom?', icon: '✉️', options: s.people.filter(n => n.alive && n.age >= 5).sort((a, b) => b.closeness - a.closeness).slice(0, 7).map(n => ({ label: esc(n.first), icon: '✉️', desc: `${roleLabel(n)}. Bond ${Math.round(n.closeness)}.`, act: 'letter_do', args: [n.id], locked: usedThisYear(s, 'in_letter') ? 'One stamp a year. It is a very bad prison.' : null })) }));
registerAct('letter_do', (s, id) => { const n = s.people.find(x => x.id === id && x.alive); if (!n || !s.person.prison || usedThisYear(s, 'in_letter')) return null; markUsed(s, 'in_letter'); adjustCloseness(n, 14); adjust(s, { happiness: 6, stress: -4 }); return { ok: true, title: n.first, text: pick([`${n.first} wrote back. There was a pressed leaf in it. The guard had put it back in, carefully.`, `${n.first} came, in the wrong shoes, on two buses. You talked about the buses.`]) }; });
const PAROLE_ANSWERS = [['"I did it. I think about them."', 14], ['"I have changed."', 2], ['"I should not be here."', -14], ['"I would like to see my garden."', 6]];
registerPopup('parole', () => ({ title: 'Three people', icon: '🪑', text: 'The one in the middle takes off her glasses. "Why should we?"', options: PAROLE_ANSWERS.map((a, i) => ({ label: a[0], act: 'parole_do', args: [i] })), close: null }));
registerAct('parole_do', (s, i) => {
  const p = s.person;
  if (!p.prison || !PAROLE_ANSWERS[i] || usedThisYear(s, 'in_parole') || INSIDE_ACTS.parole[3](s)) return null;
  markUsed(s, 'in_parole');
  if (chance(clamp(0.34 + (p.stats.karma - 45) / 130 + PAROLE_ANSWERS[i][1] / 100 + (p.inside.told ? 0.2 : 0) - (p.inside.gang ? 0.15 : 0), 0.05, 0.85))) { p.prison.yearsLeft = 1; p.law.probation = Math.max(p.law.probation, 2); adjust(s, { happiness: 14, stress: -10 }); return { ok: true, title: 'Yes', text: 'She put her glasses back on. "Do not make me sorry," she said. You go home when the year turns, with two years of probation.' }; }
  adjust(s, { happiness: -9 });
  return { ok: false, title: 'No', text: '"Next year," said the one on the left, who had not looked up.' };
});

const UE = (id, title, text, choices) => ({ id: 'u_' + id, milestone: true, minAge: 10, maxAge: 120, title, text, choices: choices.map(([label, fx, line, more]) => ({ label, effect: s => { adjust(s, fx); return (more && more(s)) || (typeof line === 'function' ? line(s) : line); } })) });
const inRespect = (s, v) => { if (s.person.inside) s.person.inside.respect = clamp(s.person.inside.respect + v, 0, 100); };
const UNDER_EVENTS = [
  UE('soap', 'Something is missing', 'Somebody has taken your photograph. The one with the corner folded. You know who.', [['Ask for it back, at his table', { stress: 4 }, 'He looked at it, and at you. "Is that your mum?" he said. He gave it back. He showed you his.', s => { inRespect(s, 12); }], ['Take something of his', { crime: 2, karma: -2 }, 'It has been going on for months now. You have eleven of his spoons.', s => { inRespect(s, 7); }], ['Let it go', { happiness: -7 }, 'You try to remember the corner.', s => { inRespect(s, -8); }]]),
  UE('riot', 'A noise, and then a bigger noise', 'Somebody has set fire to a mattress. Everybody is out of their cells. There is a guard on the floor, a young one.', [['Stand over him, until it stops', { karma: 12, health: -5 }, 'It took two hours. He came to find you, afterwards, on his day off, and could not think what to say.', s => { if (s.person.prison) s.person.prison.yearsLeft = Math.max(1, s.person.prison.yearsLeft - 1); }], ['Go back, and shut your own door', { stress: 3 }, 'You sat on the bed, and hummed.'], ['Join in', { crime: 5, happiness: 4, karma: -6 }, 'For one night it was yours. Then it was morning.', s => { inRespect(s, 18); if (s.person.prison && chance(0.4)) { s.person.prison.yearsLeft++; s.person.prison.total++; return 'For one night it was yours. In the morning it was another year.'; } }]]),
  UE('visit', 'A visitor', s => { const n = s.people.filter(x => x.alive).sort((a, b) => b.closeness - a.closeness)[0]; return n ? `${n.first} is on the other side of the glass, and has not picked up the telephone yet.` : 'A priest you have never met is on the other side of the glass, eating a mint.'; }, [['Say that you are fine', { stress: 4 }, 'They nodded. You both looked at the clock with great interest.'], ['Say that you are not', { happiness: 8, stress: -9 }, 'They put a hand on the glass. You had thought that people only did that in films.', s => { const n = s.people.filter(x => x.alive).sort((a, b) => b.closeness - a.closeness)[0]; if (n) adjustCloseness(n, 12); }]]),
  UE('gate', 'The gate', s => { const n = s.people.filter(x => x.alive && x.closeness >= 45).sort((a, b) => b.closeness - a.closeness)[0]; return n ? `They gave you a bag, with the clothes you came in with. They do not fit. ${n.first} is by the car, pretending to read.` : 'They gave you a bag, with the clothes you came in with. They do not fit. There is nobody at the gate. There is a bus stop.'; }, [['Go home, and sleep for a week', { stress: -15, happiness: 8 }, 'It was so quiet that you had to put the radio on.'], ['Go and find the others', { crime: 3, happiness: 4 }, s => crewOf(s).length ? 'They had kept your chair. Nobody sat in it, they said. Somebody had sat in it.' : 'The place is a sandwich shop now. You had a sandwich.'], ['Ring somebody you hurt', { karma: 9, stress: 5 }, 'They let you finish. They did not say that it was all right. They said, "Thank you for ringing."']]),
  UE('oldmate', 'Somebody you shared a wall with', 'There is a knock. You know the knock. You heard it through a wall for two years.', [['Let them in', { happiness: 6 }, 'They stayed for soup, and then for a month. There is a job, if you want it. There is also soup.', s => { if (rungOf(s) >= 4 && crewOf(s).length < MAX_CREW) crewOf(s).push({ id: uid('w'), person: null, first: firstNameFor(pick(['male', 'female'])), last: pick(LAST_NAMES), skill: rand(55, 80), nerve: rand(55, 85), loyal: rand(60, 85) }); }], ['Do not move until they have gone', { stress: 5, karma: -2 }, 'They knocked again. Then something came through the letter box. It was a pressed leaf.']]),
  UE('partner_knows', 'A cupboard', s => { const n = partnerOf(s); return `${n ? n.first : 'Somebody at home'} has opened the cupboard that you said was stuck. It was not stuck.`; }, [['Tell the truth', { stress: 6, karma: 4 }, 'It took a long time. At the end there was a very small nod, and one condition.', s => { const n = partnerOf(s); if (n) { n.trust = clamp((n.trust || 50) - 10, 0, 100); adjustCloseness(n, n.trait === 'loyal' ? 6 : -10); } }], ['"It is for a friend"', { crime: 1 }, '"Which friend?" There is no friend.', s => { const n = partnerOf(s); if (n) { n.trust = clamp((n.trust || 50) - 30, 0, 100); adjustCloseness(n, -12); } }], ['Give it all back', { karma: 14, happiness: -4, stress: -12 }, 'You went round at night, putting things through doors.', s => { const p = s.person; p.money = Math.round(p.money * 0.6); addLawHeat(s, -20); const n = partnerOf(s); if (n) adjustCloseness(n, 14); }]])
];
for (const e of UNDER_EVENTS) { EVENTS.push(e); EVENTS_BY_ID[e.id] = e; }

registerSystem({
  id: 'under', order: 21,
  init: ensureUnder, migrate: ensureUnder,
  heir(oldS, ns) { ns.person.under = null; ns.person.inside = null; ensureUnder(ns); const o = oldS.person.under; if (o && ns.person.age >= 18) { ns.person.under.contacts = o.contacts || {}; } },
  year(s) {
    const p = s.person;
    const was = p.inside;
    ensureUnder(s);
    const u = p.under;
    // Dead people are not in the crew.
    u.crew = u.crew.filter(c => !c.person || s.people.some(n => n.id === c.person && n.alive));
    for (const c of u.crew.slice()) { c.loyal = clamp(c.loyal - (p.prison ? 7 : 3), 0, 100); if (c.loyal < 8) { u.crew = u.crew.filter(x => x !== c); log(s, `${c.first} has stopped answering the door.`, 'crime'); } }
    if (p.prison) {
      const i = p.inside;
      i.respect = clamp(i.respect - 4 + (i.gang ? 6 : 0), 0, 100);
      if (i.respect < 20 || i.told) { if (chance(i.told ? 0.5 : 0.25)) { adjust(s, { health: -rand(5, 13), stress: 6 }); log(s, i.told ? 'They found you in the showers. Nobody saw anything.' : 'Somebody took your shoes, and then made sure that you remembered it.', 'crime'); } }
      if (chance(0.45)) s.eventQueue.push(pick(['u_soap', 'u_riot', 'u_visit']));
    } else if (was) { s.eventQueue.unshift('u_gate'); u.freed = p.age; }
    else if (u.freed && p.age - u.freed === 2 && chance(0.7)) s.eventQueue.push('u_oldmate');
    else if (u.jobs >= 2 && partnerOf(s) && !p.flags.cupboard && chance(0.2)) { p.flags.cupboard = true; s.eventQueue.push('u_partner_knows'); }
  }
});

/* ---------------- Screens ---------------- */

function renderStreets() {
  const p = G.person;
  ensureUnder(G);
  const u = p.under;
  const r = rungOf(G);
  const next = RUNGS[r + 1];
  const people = Object.entries(u.contacts).map(([k, c]) => optionButton({ label: `${esc(c.first)}, ${CONTACTS[k][0].replace(/^A/, 'a')}`, icon: CONTACTS[k][1], desc: CONTACTS[k][2], act: 'popup_open', args: ['contact', k] })).join('');
  return `<div class="card"><h2>Your level in crime</h2><div class="dev-name">${RUNGS[r][2]}</div><p class="small muted" style="margin:4px 0 8px">${RUNGS[r][3]}</p>${statBar('Street Smarts', p.stats.crime)}${next ? `<div class="small muted">Next: ${next[2].toLowerCase()}, at ${next[0]}${p.age < next[1] ? ` and ${next[1]} years old` : ''}. It comes with Street Smarts, from crime and mischief.</div>` : ''}${u.jobs ? kvRow('Robberies done', u.jobs) + kvRow('Your share, in all', fmtMoney(u.take)) : ''}</div>
    ${r >= 2 ? `<div class="card"><h2>Robberies</h2><div class="opts">${optionButton({ label: 'Plan a robbery', icon: '🗺️', desc: 'Twelve places, from a bicycle shed to a jewel show. Two a year.', act: 'popup_open', args: ['targets'], locked: p.age < 14 ? 'From age 14.' : p.prison ? 'You are inside.' : null })}</div></div>` : ''}
    ${r >= 3 ? `<div class="card"><h2>Your crew: ${u.crew.length} of ${MAX_CREW}</h2>${u.crew.map(c => `<button class="asset" ${actAttr('popup_open', 'crew', c.id)}>${px('🧑', 'lg')}<span class="asset-name"><b>${esc(c.first)} ${esc(c.last)}</b><small>Skill ${Math.round(c.skill)}. Nerve ${Math.round(c.nerve)}.</small></span><span class="asset-price"><b>${Math.round(c.loyal)}%</b><small>Loyalty</small></span></button>`).join('')}<div class="opts" style="margin-top:10px">${optionButton({ label: 'Ask somebody', icon: '🤜', desc: 'Friends, family, or a stranger with good hands.', act: 'popup_open', args: ['crew_add'], locked: crewBlock(G) })}</div></div>` : ''}
    ${people ? `<div class="card"><h2>Contacts</h2><div class="opts">${people}</div></div>` : ''}`;
}
function renderInside() {
  const p = G.person;
  ensureUnder(G);
  const i = p.inside;
  if (!i) return '<div class="card">You are free.</div>';
  return `<div class="card"><h2>Inside</h2><div class="dev-name">${p.prison.yearsLeft} year${p.prison.yearsLeft > 1 ? 's' : ''} to go</div><p class="small muted" style="margin:4px 0 8px">For ${esc(p.prison.reason)}. ${p.prison.total} in all.</p>${statBar('Respect', i.respect)}${kvRow('Cellmate', `${esc(i.mate.first)} ${esc(i.mate.last)}`)}<p class="small muted" style="margin:6px 0 0">${MATE_LINES[i.mate.nature][0]}</p></div>
    <div class="card"><h2>This year</h2><div class="opts">${Object.entries(INSIDE_ACTS).map(([k, x]) => optionButton({ label: x[0], icon: x[1], desc: x[2](G), act: 'inside', args: [k], locked: usedThisYear(G, 'in_' + k) ? 'Done this year.' : x[3] ? x[3](G) : null })).join('')}</div></div>`;
}
registerTab({ id: 'streets', label: 'Robberies and crew', order: 59.5, show: s => !s.person.prison && s.person.age >= 11 && (s.person.stats.crime >= 12 || s.person.crime.career), render: () => renderStreets() });
registerTab({ id: 'inside', label: 'Prison', order: 59.4, show: s => !!s.person.prison, render: () => renderInside() });
