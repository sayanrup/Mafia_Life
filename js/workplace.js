/* ============================================================
   SECOND CHANCE - workplace: bosses, first weeks, situations,
   leave, service pensions, life after retiring, old colleagues

   job gains chief: { first, last, nature, years }, style (first week),
     leave: null | kind, stories: [index of recent situations]
   person gains servicePension (paid for life after some jobs),
     lastPay, contacts: [{ first, last, field, bond }]
   Situations are in workplace_data.js.
   ============================================================ */

// boss: yearly drift of your standing, prog: yearly promotion progress
const CHIEFS = {
  fair: { label: 'Fair', desc: 'Says what is wrong, and then what is right.', boss: 1, prog: 3, stress: 0 },
  sharp: { label: 'Sharp', desc: 'Has read it. All of it. Before you.', boss: -2, prog: 6, stress: 3 },
  lazy: { label: 'Never there', desc: 'There is a jacket on the chair. It has been there since May.', boss: 0, prog: -2, stress: -2 },
  vain: { label: 'Vain', desc: 'It was their idea. It is always their idea.', boss: 0, prog: -4, stress: 2 },
  scared: { label: 'Frightened', desc: 'Has asked for that in writing, and then for the writing in writing.', boss: 1, prog: -3, stress: 1 },
  warm: { label: 'Kind', desc: 'Knows the names of your people, and asks.', boss: 3, prog: 2, stress: -3 },
  wild: { label: 'Brilliant, and impossible', desc: 'Rings at midnight with an idea. It is a good idea.', boss: -1, prog: 9, stress: 5 }
};
const FIRST_WEEKS = {
  early: ['Come in early', '🌅', 'You had the building to yourself, and learned where everything is.', 'Output rises a little every year.'],
  friend: ['Learn everybody\'s name', '👋', 'Forty-one names, and one dog.', 'People at work warm to you faster.'],
  quiet: ['Keep your head down', '🎧', 'Nobody noticed you. That was rather the idea.', 'Less stress, every year.'],
  bold: ['Say that it could be done better', '💡', 'There was a silence. Then somebody asked how.', 'Promotion comes faster. Bosses take longer.']
};
const LEAVE_KINDS = {
  baby: ['For the baby', '🍼', 'A year of milk, and small socks.', s => minors(s).some(n => n.age <= 1) || s.person.expecting.length ? null : 'There is no baby.'],
  rest: ['Because you are worn out', '🛌', 'A doctor wrote it. You only had to ask.', s => s.person.job.burnout >= 45 || s.person.stats.stress >= 70 ? null : 'You are not worn out enough. That is good news.'],
  care: ['To look after a parent', '🫖', 'The stairs, the pills, the long afternoons.', s => parents(s).some(n => (n.frail || 0) >= 35) ? null : 'They say that they are fine.']
};
// Jobs that end by themselves: [age, what they say]
const SERVICE_END = { soldier: [55, 'They gave you a clock, a medal and a very firm handshake.'], firefighter: [58, 'They rang the bell for you, once, and nobody spoke.'], police: [60, 'You handed in the badge. The drawer it went into was full of badges.'], pilot: [65, 'On the last landing they told the passengers. There was a queue to shake your hand.'], prison: [60, 'You heard the gate close behind you, from the other side, for the last time.'] };

// Where people from those jobs are wanted afterwards.
const SERVICE_NEXT = { soldier: ['guard', 'driver', 'projects', 'consultant'], firefighter: ['guard', 'assistant', 'electrician'], police: ['guard', 'security', 'paralegal'], pilot: ['projects', 'consultant', 'office'], prison: ['guard', 'social', 'driver'] };

function newChief() {
  const g = pick(['male', 'female']);
  return { first: firstNameFor(g), last: pick(LAST_NAMES), nature: weightedPick(Object.keys(CHIEFS), k => ({ fair: 4, warm: 3, sharp: 3, lazy: 2, vain: 2, scared: 2, wild: 1 }[k])), years: 0 };
}
function ensurePlace(s) {
  const p = s.person;
  p.contacts = p.contacts || [];
  if (p.servicePension === undefined) p.servicePension = 0;
  if (p.lastPay === undefined) p.lastPay = 0;
  const j = p.job;
  if (!j) return;
  if (!j.chief) j.chief = newChief();
  if (j.style === undefined) j.style = null;
  if (j.leave === undefined) j.leave = null;
  if (!j.stories) j.stories = [];
}

/* ---------------- Popups ---------------- */

registerPopup('first_week', s => {
  const j = s.person.job;
  if (!j || j.style) return null;
  return { title: 'The first week', icon: '🚪', text: `Nobody at ${esc(j.employer)} knows you yet. They will decide by Friday, and it will take years to change.`, options: Object.entries(FIRST_WEEKS).map(([id, x]) => ({ label: x[0], icon: x[1], desc: x[3], act: 'first_week_do', args: [id] })), close: null };
});
registerAct('first_week_do', (s, id) => {
  const j = s.person.job;
  if (!j || j.style || !FIRST_WEEKS[id]) return null;
  j.style = id;
  if (id === 'friend') j.team.forEach(t => { t.bond = clamp(t.bond + 8, 0, 100); });
  if (id === 'bold') { j.bond = clamp(j.bond - 6, 0, 100); j.progress = clamp(j.progress + 12, 0, 100); }
  if (id === 'early') j.performance = clamp(j.performance + 8, 0, 100);
  return { ok: true, title: FIRST_WEEKS[id][0], text: FIRST_WEEKS[id][2] };
});
registerPopup('chief', s => {
  const j = s.person.job;
  if (!j) return null;
  ensurePlace(s);
  const c = j.chief;
  const n = CHIEFS[c.nature];
  const lock = usedThisYear(s, 'chief') ? 'Once a year is plenty.' : null;
  return { title: `${esc(c.first)} ${esc(c.last)}`, icon: '🕴️', text: `Your boss. ${n.desc}`, meter: j.bond || 1, options: [
    { label: 'Ask how they got here', icon: '💬', desc: 'Everybody likes that question.', act: 'chief_do', args: ['ask'], locked: lock },
    { label: 'Let them take the credit', icon: '🎁', desc: 'For your idea. In front of people.', act: 'chief_do', args: ['credit'], locked: lock },
    { label: 'Tell them the truth', icon: '🗣️', desc: 'About the thing nobody mentions.', act: 'chief_do', args: ['truth'], locked: lock },
    { label: 'Go over their head', icon: '🪜', desc: 'To the person above them. There is no way back down.', act: 'chief_do', args: ['above'], locked: lock }] };
});
registerAct('chief_do', (s, what) => {
  const j = s.person.job;
  if (!j || usedThisYear(s, 'chief')) return null;
  markUsed(s, 'chief');
  const c = j.chief;
  const move = (b, g, text, ok) => { j.bond = clamp(j.bond + b, 0, 100); j.progress = clamp(j.progress + g, 0, 100); return { ok: ok !== false, title: c.first, text, stay: true }; };
  if (what === 'ask') return move({ vain: 12, sharp: 3, lazy: 7 }[c.nature] || 8, 2, c.nature === 'vain' ? 'It took an hour and a half. There were photographs.' : 'They began in a post room, it turns out, with a broken lift. You saw them differently after that.');
  if (what === 'credit') return move({ vain: 18, scared: 14, fair: -4, sharp: -6 }[c.nature] || 8, -4, ['fair', 'sharp'].includes(c.nature) ? '"That was yours," they said afterwards, not pleased. "Do not do that again."' : 'They told it so well that you almost believed it.');
  if (what === 'truth') { const good = ['fair', 'sharp', 'wild', 'warm'].includes(c.nature) ? 0.75 : 0.25; return chance(good) ? move(12, 12, 'They looked at you for a while. "How long have you been waiting to say that?"') : move(-14, 0, 'They thanked you for your honesty. That is what they called it.', false); }
  if (chance(0.3 + (j.performance - 50) / 130 + (['lazy', 'vain', 'scared'].includes(c.nature) ? 0.15 : -0.1))) { const old = c.first; j.chief = newChief(); j.bond = 55; j.progress = clamp(j.progress + 16, 0, 100); return { ok: true, title: 'A new boss', text: `By Friday there was a pale square on ${old}'s door, where the name had been. ${j.chief.first} ${j.chief.last} would like to meet you.` }; }
  return move(-30, -10, 'The person above them plays golf with them.', false);
});
registerPopup('leave', s => {
  const j = s.person.job;
  if (!j) return null;
  return { title: 'Take a year', icon: '🗓️', text: 'Half pay, no promotion, and your place is kept. Some things only come once.', options: j.leave ? [{ label: 'Go back to work', icon: '💼', desc: 'They have moved your plant.', act: 'leave_take', args: [null] }] : Object.entries(LEAVE_KINDS).map(([id, x]) => ({ label: x[0], icon: x[1], desc: x[2], act: 'leave_take', args: [id], locked: j.partTime ? 'You are part-time.' : usedThisYear(s, 'leave') ? 'Decided this year.' : x[3](s) })) };
});
registerAct('leave_take', (s, id) => {
  const j = s.person.job;
  if (!j || (id && (!LEAVE_KINDS[id] || LEAVE_KINDS[id][3](s) || j.leave || j.partTime || usedThisYear(s, 'leave')))) return null;
  markUsed(s, 'leave');
  j.leave = id;
  return { ok: true, text: id ? 'You set the message: "I am away." You read it again. You added nothing.' : 'Somebody had been using your mug. They gave it back, washed.' };
});

/* ---------------- After work ---------------- */

const AFTER_WORK = {
  advise: ['Advise the old place', '🧭', 'Two days a month. They ring anyway; now they pay.'],
  teach: ['Teach an evening class', '🧑‍🏫', 'Twelve people, a cold hall, and what you know.'],
  shed: ['Build something in the shed', '🪚', 'Nobody has asked for it. That is the pleasure.'],
  back: ['One last job', '🧳', 'Go back to work. Your pension waits.']
};
registerPopup('after_work', s => ({ title: 'After work', icon: '🌴', text: 'You have a great deal of Tuesday.', options: Object.entries(AFTER_WORK).map(([id, x]) => ({ label: x[0], icon: x[1], desc: x[2], fx: id === 'advise' ? [[`About ${fmtMoney(s.person.lastPay * 0.18)}`]] : [], act: 'after_do', args: [id], locked: usedThisYear(s, 'after_' + id) ? 'Done this year.' : id === 'back' && s.person.age > 78 ? 'Your knees have voted.' : id === 'advise' && s.person.age > 80 ? 'They have stopped ringing.' : null })) }));
registerAct('after_do', (s, id) => {
  const p = s.person;
  if (!p.retired || !AFTER_WORK[id] || usedThisYear(s, 'after_' + id) || (id === 'back' && p.age > 78) || (id === 'advise' && p.age > 80)) return null;
  markUsed(s, 'after_' + id);
  if (id === 'advise') { const v = Math.round(p.lastPay * rand(12, 24) / 100); p.money += v; adjust(s, { stress: 5, smarts: 1 }); return { ok: true, text: `They were about to do the thing that you all did in the bad year. You told them about the bad year. ${fmtMoney(v)}.`, stay: true }; }
  if (id === 'teach') { adjust(s, { karma: 6, happiness: 6, smarts: 2 }); p.legacyBonus = (p.legacyBonus || 0) + 4; return { ok: true, text: 'A bus driver called Lena is better at it than you were. You told her so. She had to sit down.', stay: true }; }
  if (id === 'shed') { adjust(s, { creative: 3, happiness: 5, stress: -6 }); return { ok: true, text: pick(['It is a chair. One leg is shorter, so it lives by the short bit of floor.', 'It is a bird house. The birds have been to look at it, and are thinking.']), stay: true }; }
  p.retired = false;
  p.servicePension += p.pension;
  p.pension = 0;
  refreshJobBoard(s);
  return { ok: true, title: 'Back again', text: 'You ironed a shirt, and it felt like a costume, and then it felt like you. Look under Career.' };
});

/* ---------------- Every year ---------------- */

function storyChoice(s, story, i) {
  const j = s.person.job;
  const c = story.choices[i];
  if (!j) return 'You do not work there any more. It is somebody else\'s problem now.';
  const good = c[1] === null || statCheck(s.person.stats[c[1]] + (c[1] === 'crime' ? 12 : 0), 52, c[1]);
  const fx = good ? c[2] : c[4];
  const pay = jobSalary(j);
  for (const [k, v] of Object.entries(fx)) {
    if (k === 'output') j.performance = clamp(j.performance + v, 0, 100);
    else if (k === 'progress') j.progress = clamp(j.progress + v, 0, 100);
    else if (k === 'boss') j.bond = clamp(j.bond + v, 0, 100);
    else if (k === 'burn') j.burnout = clamp(j.burnout + v, 0, 100);
    else if (k === 'heat') addLawHeat(s, v);
    else if (k === 'money') { if (v > 0) s.person.money += Math.round(pay * v); else payOrOwe(s.person, Math.round(-pay * v)); }
    else adjust(s, { [k]: v });
  }
  return good ? c[3] : c[5];
}
WORK_STORIES.forEach((x, i) => {
  const e = { id: 'work_' + i, milestone: true, minAge: 15, maxAge: 99, title: x.title, text: x.text, choices: x.choices.map((c, k) => ({ label: c[0], effect: s => storyChoice(s, x, k) })) };
  EVENTS.push(e); EVENTS_BY_ID[e.id] = e;
});
const PLACE_EVENTS = [
  { id: 'place_call', milestone: true, minAge: 20, maxAge: 70, title: 'Somebody remembers you',
    setup: s => { const c = s.person.contacts.slice().sort((a, b) => b.bond - a.bond)[0] || { first: 'An old colleague', field: 'office' }; const j = s.person.job; const catchy = pick([['It is a long way from here.', 'far'], ['The last three people left within a year.', 'hard'], ['It is a small place, and it may not last.', 'risky'], ['You would be working for your old rival.', 'rival']]); return { name: c.first, employer: pick(EMPLOYERS[j ? CAREERS_BY_ID[j.careerId].field : c.field]), text: catchy[0], kind: catchy[1], pct: rand(18, 42) }; },
    text: (s, c) => `${c.name}, from the old place, has done well, and is asking for you by name: ${c.employer}, ${c.pct}% more. ${c.text}`,
    choices: [
      { label: 'Go', effect: (s, c) => { const j = s.person.job; if (!j) return 'By the time you rang back, it had gone.'; const lvl = j.level; const care = CAREERS_BY_ID[j.careerId]; const raise = (j.raise || 1) * (1 + c.pct / 100); endJob(s, 'followed a friend'); s.person.job = freshJob(care, { level: lvl, raise, employer: c.employer }); ensurePlace(s); if (c.kind === 'hard') { s.person.job.burnout = 35; adjust(s, { stress: 9 }); } if (c.kind === 'far') { for (const n of s.people) if (n.alive && n.role === 'friend') adjustCloseness(n, -8); } if (c.kind === 'risky' && chance(0.3)) s.person.job.shaky = true; if (c.kind === 'rival') s.person.job.bond = 25; s.nextPopup = { id: 'first_week', args: [] }; log(s, `You followed ${c.name} to ${c.employer}.`, 'career'); return `${c.name} met you at the door, holding two coffees, and remembered how you take it.`; } },
      { label: 'Tell your own boss about it', effect: s => { const j = s.person.job; if (!j) return 'You had no boss to tell.'; if (chance(0.35 + (j.performance + j.bond - 100) / 220)) { j.raise = (j.raise || 1) * 1.12; return 'They matched some of it, with the face of somebody swallowing a stone.'; } j.bond = clamp(j.bond - 14, 0, 100); return '"Congratulations," said your boss. "When do you leave?"'; } },
      { label: 'Stay', effect: (s, c) => { const x = s.person.contacts.find(q => q.first === c.name); if (x) x.bond = clamp(x.bond - 15, 0, 100); return `${c.name} understood. ${c.name} always understood. That was the good thing about ${c.name}.`; } }] },
  { id: 'place_last', milestone: true, minAge: 40, maxAge: 80, title: 'The last shift', setup: s => { const id = s.person.flags.lastService || 'soldier'; return { line: SERVICE_END[id][1], id }; }, text: (s, c) => `${c.line} The pension is ${fmtMoney(s.person.servicePension)} a year, for life. You are still quite young, for an old person.`, choices: [
    { label: 'Stop working', effect: s => { s.person.retired = true; s.jobBoard = []; adjust(s, { happiness: 8, stress: -12 }); return 'The first morning you woke at five anyway. You lay there and listened to other people go.'; } },
    { label: 'Start something else', effect: (s, c) => { const next = SERVICE_NEXT[c.id].map(x => CAREERS_BY_ID[x]).filter(x => !jobBlockers(s, x).length); if (next.length) { const x = pick(next); startJob(s, x, { employer: pick(EMPLOYERS[x.field]) }); return `They had kept a place for somebody like you. You start as ${jobTitle(s.person.job).toLowerCase()} at ${s.person.job.employer}.`; } refreshJobBoard(s); return 'You wrote out what you can do. It was a longer list than you had expected.'; } }] }
];
for (const e of PLACE_EVENTS) { EVENTS.push(e); EVENTS_BY_ID[e.id] = e; }

function yearPlace(s) {
  const p = s.person;
  ensurePlace(s);
  const j = p.job;
  if (!j || p.prison) return;
  p.lastPay = Math.max(p.lastPay, jobSalary(Object.assign({}, j, { leave: null })));
  const c = j.chief;
  const n = CHIEFS[c.nature];
  const at = CAREERS_BY_ID[j.careerId];
  c.years++;
  if (!j.partTime) {
    j.bond = clamp(j.bond + n.boss, 0, 100);
    if (!j.leave && j.level < at.ladder.length - 1) j.progress = clamp(j.progress + n.prog * 0.5 + (j.style === 'bold' ? 3 : 0), 0, 100);
    adjust(s, { stress: n.stress - (j.style === 'quiet' ? 2 : 0) });
    if (j.style === 'early') j.performance = clamp(j.performance + 2, 0, 100);
    if (j.style === 'friend') j.team.forEach(t => { t.bond = clamp(t.bond + 2, 0, 100); });
  }
  // Bosses do not last.
  if (chance(0.13)) {
    const rival = j.team.find(t => t.role === 'rival');
    const was = c.first;
    j.chief = newChief();
    if (rival && chance(0.22)) { Object.assign(j.chief, { first: rival.first, last: rival.last, nature: pick(['vain', 'sharp', 'fair']) }); j.bond = clamp(Math.round(rival.bond), 10, 70); j.team[j.team.indexOf(rival)] = freshTeam().find(t => t.role === 'rival'); log(s, `${was} left, and ${rival.first}, your rival, is your boss now.`, 'career'); }
    else { j.bond = clamp(Math.round(45 + (j.performance - 50) / 4), 20, 75); log(s, `${was} ${pick(['was promoted', 'retired', 'left to keep bees', 'was asked to leave'])}. Your new boss is ${j.chief.first} ${j.chief.last}.`, 'career'); }
  }
  if (j.shaky && chance(0.35)) { loseJob(s, `${cap(j.employer)} closed. They told you by leaving the lights off.`, 'closed down'); return; }
  // Leave: half a year's pay is taken in jobSalary; here is what it was for.
  if (j.leave) {
    if (j.leave === 'baby') for (const k of minors(s)) if (k.age <= 3 && k.kid) { k.kid.up = clamp(k.kid.up + 12, 0, 100); adjustCloseness(k, 8); }
    if (j.leave === 'rest') { j.burnout = 0; adjust(s, { stress: -28, health: 4, happiness: 5 }); }
    if (j.leave === 'care') for (const o of parents(s)) o.helped = (o.helped || 0) + 3;
    log(s, { baby: 'Your year at home ended. The small person waved, and then cried, and then you did.', rest: 'Your year away ended. You remembered what mornings are for.', care: 'Your year of looking after somebody ended. You know all their stories now.' }[j.leave], 'career');
    j.leave = null;
  } else {
    const baby = minors(s).find(k => k.age === 1 && k.kid);
    if (baby && !j.partTime && j.hours === 'office') { baby.kid.up = clamp(baby.kid.up - 5, 0, 100); }
  }
  // Some work ends by itself.
  const end = SERVICE_END[j.careerId];
  if (end && p.age >= end[0] && !j.partTime) {
    const share = clamp(((p.careerYears || {})[j.careerId] || 1) / 25, 0.15, 1);
    p.servicePension += Math.round(jobSalary(j) * 0.5 * share + (p.pensionPot || 0) / 22);
    p.pensionPot = 0;
    p.flags.lastService = j.careerId;
    log(s, `You finished as ${jobTitle(j)}, with a pension for life.`, 'milestone');
    endJob(s, 'served your time');
    s.eventQueue.unshift('place_last');
    return;
  }
  if (s.eventQueue.length < 2 && chance(j.partTime ? 0.12 : 0.36)) {
    const pool = WORK_STORIES.map((x, i) => i).filter(i => WORK_STORIES[i].field === at.field && !j.stories.includes(i));
    if (pool.length) { const i = pick(pool); j.stories = j.stories.concat(i).slice(-4); s.eventQueue.push('work_' + i); }
  } else if (!j.partTime && p.contacts.some(x => x.bond >= 50) && j.years >= 2 && chance(0.06)) s.eventQueue.push('place_call');
}
registerSystem({
  id: 'workplace', order: 48,
  init: ensurePlace, migrate: ensurePlace,
  heir(oldS, ns) { Object.assign(ns.person, { contacts: [], servicePension: 0, lastPay: 0 }); ensurePlace(ns); },
  year: yearPlace
});
FLOW_HOOKS.push(s => (s.person.servicePension > 0 ? [['Service pension', s.person.servicePension]] : []));
