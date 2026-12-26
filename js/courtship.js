/* ============================================================
   SECOND CHANCE - courtship: meeting, dating, engagement, weddings
   For adults only. Everybody here is 18 or older; teenagers have the
   simple date in actions.js, with somebody of their own age.

   person.seek = 'women' | 'men' | 'anyone'   (private, can change)
   person.prospects = [{ uid, first, last, gender, age, job, trait,
     look, spark, match, dates, good, met, bio, told }]
     spark: how keen they are, 0-100. match: hidden until three dates.
   A partner keeps `match` and `st` (their stats), and may be `engaged`,
   with `prenup` and `paper` (which terms).
   person.seekAges = [indexes of AGE_RANGES]; person.appLine
   ============================================================ */

// The one place that decides who may be with whom.
// Adults may ask for one range of ages or several. Every range starts at 18 or later.
const AGE_RANGES = [[18, 24, '18 to 24'], [25, 34, '25 to 34'], [35, 44, '35 to 44'], [45, 54, '45 to 54'], [55, 64, '55 to 64'], [65, 82, '65 and over']];
const agesWord = s => { const l = (s.person.seekAges || []).filter(i => AGE_RANGES[i]); return l.length ? l.map(i => AGE_RANGES[i][2]).join(', ') : 'about your own'; };
function dateAge(s, spread) {
  const a = s.person.age;
  if (a < 18) return clamp(a + rand(-1, 1), 16, 17);
  const asked = (s.person.seekAges || []).filter(i => AGE_RANGES[i]);
  if (asked.length) { const r = AGE_RANGES[pick(asked)]; return Math.max(18, rand(r[0], r[1])); }
  return Math.max(18, a + rand(-(spread || 5), spread || 5));
}
function dateGender(s) {
  const k = s.person.seek;
  return k === 'women' ? 'female' : k === 'men' ? 'male' : pick(['male', 'female', 'male', 'female', 'nonbinary']);
}
const MAX_PROSPECTS = 6;
const LIKES = { nurturing: 'kind', loyal: 'honest', funny: 'joke', adventurous: 'bold', intellectual: 'curious', creative: 'curious', ambitious: 'honest', reserved: 'kind', independent: 'bold', jealous: 'kind' };
const HATES = { nurturing: 'bold', loyal: 'joke', funny: 'honest', adventurous: 'kind', intellectual: 'joke', creative: 'honest', ambitious: 'kind', reserved: 'bold', independent: 'kind', jealous: 'bold' };
const BIOS = ['Can fold a fitted sheet. Will not show you on a first date.', 'Two truths and a lie: I have a boat, a brother, and a boat.', 'Looking for somebody to stand next to at weddings.', 'I will learn your sandwich.', 'My mother wrote this. She says hello.', 'Allergic to nothing. Afraid of geese.', 'I have read the book. I have also seen the film. I have opinions about both.', 'Six foot, in the right shoes.', 'I am better in person, and best in October.', 'Swipe if you know what to do with an artichoke.', 'Divorced. Cheerful. Owns a drill.', 'The dog comes too.', 'I cook one thing, but I cook it like an apology.', 'I was told to put a joke here. That was it.', 'Good at maps. Good at being lost.', 'Quiet until the second drink, then quiet but smiling.'];
const COURT_JOBS = ['nurse', 'baker', 'pilot', 'librarian', 'plumber', 'violinist', 'accountant', 'vet', 'bus driver', 'teacher', 'chef', 'architect', 'florist', 'judge', 'postman', 'marine biologist', 'tailor', 'engineer', 'photographer', 'farmer', 'dentist', 'translator', 'stage hand', 'clockmaker'];

function newProspect(s, met, lo) {
  const g = dateGender(s);
  const q = { uid: uid('q'), first: firstNameFor(g), last: pick(LAST_NAMES), gender: g, age: dateAge(s, 6), job: pick(COURT_JOBS), trait: pick(PARTNER_TRAITS).id, look: randomLook(), spark: clamp(rand(lo || 30, 68) + Math.round((s.person.stats.looks - 50) / 8 + styleOf(s) / 6), 20, 85), match: rand(40, 92), dates: 0, good: 0, met, bio: pick(BIOS), told: false };
  ensureDateStats(q);
  // What you share brings you closer; a great many years between you does not.
  q.match = clamp(q.match + (shares(s, q) ? 9 : -2) + Math.round((14 - Math.abs(q.st.smarts - s.person.stats.smarts) / 2) / 3) - Math.max(0, Math.round((Math.abs(q.age - s.person.age) - 12) / 3)), 20, 96);
  return q;
}
const DATE_STATS = [['looks', 'Looks', '--s-looks'], ['smarts', 'Smarts', '--s-smarts'], ['fit', 'Fitness', '--s-fitness'], ['kind', 'Kindness', '--s-karma'], ['fun', 'Fun', '--s-happiness']];
const DATE_PAY = { nurse: 62, baker: 34, pilot: 138, librarian: 48, plumber: 66, violinist: 41, accountant: 82, vet: 104, 'bus driver': 45, teacher: 58, chef: 47, architect: 96, florist: 33, judge: 171, postman: 46, 'marine biologist': 71, tailor: 37, engineer: 108, photographer: 44, farmer: 52, dentist: 152, translator: 55, 'stage hand': 36, clockmaker: 39 };
const DATE_KIDS = ['Would like children', 'Does not want children', 'Is not sure about children', 'Has a child already'];
// The same person always has the same numbers, also in saves from before there were any.
function ensureDateStats(q) {
  if (q.st) return q.st;
  const h = k => hashId(`${q.first}${q.last}${q.job}${k}`) % 100;
  const v = k => clamp(28 + Math.round(h(k) * 0.66), 20, 96);
  q.st = { looks: v('l'), smarts: clamp(v('s') + (/judge|dentist|engineer|architect|vet|biologist|pilot/.test(String(q.job).toLowerCase()) ? 12 : 0), 20, 98), fit: v('f'), kind: clamp(v('k') + (/nurse|teacher|vet/i.test(q.job) ? 12 : 0), 20, 98), fun: v('u'), earns: (DATE_PAY[String(q.job).toLowerCase()] || 50) * 1000 + h('e') * 90, likes: HOBBIES[h('h') % HOBBIES.length].id, kids: q.age > 60 ? 3 : h('c') % (q.age < 24 ? 3 : 4) };
  return q.st;
}
const shares = (s, q) => s.person.hobbies.active.includes(ensureDateStats(q).likes);
function dateStats(s, q) {
  const st = ensureDateStats(q);
  const hobby = HOBBIES.find(x => x.id === st.likes);
  return `<div class="date-stats">${DATE_STATS.map(([k, l, c]) => `<div><span>${l}</span><b>${st[k]}</b><span class="meter"><i style="width:${st[k]}%;--c:var(${c})"></i></span></div>`).join('')}</div>${kvRow('Earns', `${fmtMoney(st.earns)} a year`)}${kvRow('Likes', `${hobby ? (hobby.label || hobby.name) : 'Quiet'}${shares(s, q) ? ', like you' : ''}`)}${kvRow('Children', DATE_KIDS[st.kids])}`;
}
const anA = w => `${/^[aeiou]/i.test(w) ? 'an' : 'a'} ${w}`;
function prospectById(s, id) { return (s.person.prospects || []).find(q => q.uid === id); }
function courtBlocker(s) { const p = s.person; return p.age < 18 ? 'Needs age 18.' : p.prison ? 'Not from in here.' : partnerOf(s) ? `You are with ${partnerOf(s).first}.` : null; }

/* ---------------- Meeting people ---------------- */

const MEET = {
  friends: ['Ask your friends', '🧑‍🤝‍🧑', 'They have been waiting for you to ask. They have a list.', s => s.people.some(n => n.alive && n.role === 'friend') ? null : 'You need a friend for that.', 48, 'a friend of a friend', 0],
  work: ['Somebody at work', '💼', 'It is either a very good idea or a very bad one.', s => s.person.job ? null : 'You need a job for that.', 42, 'at work', 0],
  hobby: ['Through a hobby', '🎨', 'You already know that you both like it.', s => s.person.hobbies.active.length ? null : 'You need a hobby for that.', 50, 'through your hobby', 0],
  out: ['Go out, and stay out', '🍸', 'Wear the good shoes.', () => null, 32, 'at a bar', 80],
  table: ['A table for one', '🍽️', 'With a book. A proper one. You never know.', () => null, 38, 'at the next table', 45]
};
registerPopup('meet', s => ({ title: 'Meet somebody', icon: '👋', text: `${(s.person.prospects || []).length} of ${MAX_PROSPECTS} people in your life right now who might be something.`, options: Object.entries(MEET).map(([k, m]) => ({ label: m[0], icon: m[1], desc: m[2], fx: m[6] ? [[fmtMoney(m[6]), 'cost']] : [], act: 'meet_do', args: [k], locked: courtBlocker(s) || (s.person.prospects.length >= MAX_PROSPECTS ? 'That is plenty of people to be charming to.' : null) || (usedThisYear(s, 'meet_' + k) ? 'Once a year.' : null) || m[3](s) || (s.person.money < m[6] ? `Needs ${fmtMoney(m[6])}.` : null) })).concat([{ label: 'The app', icon: '📱', desc: `Faces, stats, ages: ${agesWord(s)}.`, act: 'popup_open', args: ['app_home'], locked: courtBlocker(s) }]) }));
registerAct('meet_do', (s, k) => {
  const m = MEET[k];
  const p = s.person;
  if (!m || courtBlocker(s) || p.prospects.length >= MAX_PROSPECTS || usedThisYear(s, 'meet_' + k) || m[3](s) || p.money < m[6]) return null;
  markUsed(s, 'meet_' + k);
  p.money -= m[6];
  if (!chance(['friends', 'hobby'].includes(k) ? 0.85 : 0.68)) { adjust(s, { happiness: 1 }); return { ok: false, title: m[0], text: pick(['You talked to a man about gutters until two.', 'Nobody. But the soup was very good.', 'You met somebody wonderful, and their husband.']), stay: true }; }
  const q = newProspect(s, m[5], m[4]);
  p.prospects.push(q);
  return { ok: true, title: `${q.first}, ${q.age}`, text: `${cap(anA(q.job))}, ${q.met}. ${pick([`${q.first} laughed before you had finished. It is a good sign, or a bad joke.`, `You talked by the coats until there was only one coat.`, `${q.first} wrote a number on your hand, and you have not washed it.`])}`, stay: true };
});
/* ---------------- The app ---------------- */

const APP_LINES = { joke: ['Something funny', '🤡', '"I have eleven spoons, and no explanation."'], honest: ['The plain truth', '📜', '"I am quite tired, and I would like to meet somebody nice."'], bold: ['Something bold', '🔥', '"Friday. Eight. Wear shoes."'], kind: ['Something kind', '🕊️', '"I will carry the heavy bag."'], curious: ['A question', '🔎', '"What did you want to be, when you were nine?"'] };
const APP_PLUS = 180;
const appFaces = s => (usedThisYear(s, 'app_plus') ? 10 : 6);
const appBlock = s => courtBlocker(s) || (usedThisYear(s, 'meet_app') && !(s.person.deck || []).length ? 'You have seen everybody this year.' : null);
registerPopup('app_home', s => {
  const p = s.person;
  const left = (p.deck || []).length;
  return { title: 'The app', icon: '📱', text: `${p.prospects.length} of ${MAX_PROSPECTS} people in your life who might be something.`, options: [
    { label: left ? `Go on looking: ${left} left` : `Look: ${appFaces(s)} faces`, icon: '👀', desc: 'Who they are, what they are like, and what you share.', act: 'app_open', args: [], locked: appBlock(s) },
    { label: `Ages: ${agesWord(s)}`, icon: '🎂', desc: 'Choose one range, or several.', act: 'popup_open', args: ['app_ages'], locked: courtBlocker(s) },
    { label: `What you wrote: ${APP_LINES[p.appLine || 'honest'][0].toLowerCase()}`, icon: '✍️', desc: APP_LINES[p.appLine || 'honest'][2], act: 'popup_open', args: ['app_line'], locked: courtBlocker(s) },
    { label: 'Who do you fall for?', icon: '💭', desc: SEEK_WORDS[p.seek] || 'Not sure yet.', act: 'popup_open', args: ['seek'] },
    { label: 'The paid one, for a year', icon: '⭐', desc: 'Ten faces, not six, and you can see who has already said yes.', fx: [[fmtMoney(APP_PLUS), 'cost']], act: 'app_plus', args: [], locked: courtBlocker(s) || (usedThisYear(s, 'app_plus') ? 'You have it.' : usedThisYear(s, 'meet_app') ? 'Next year. Buy it before you look.' : p.money < APP_PLUS ? `Needs ${fmtMoney(APP_PLUS)}.` : null) }] };
});
registerPopup('app_ages', s => { const l = s.person.seekAges || []; return { title: 'How old?', icon: '🎂', text: 'Choose as many as you like. With none chosen, it is people of about your own age.', options: AGE_RANGES.map((r, i) => ({ label: r[2], icon: l.includes(i) ? '✅' : '👤', desc: l.includes(i) ? 'Yes. Tap to take it off.' : '', act: 'app_age', args: [i] })).concat([{ label: 'About my own age', icon: '🔁', act: 'app_age', args: [-1], locked: l.length ? null : 'As it is now.' }]), close: 'Done' }; });
registerAct('app_age', (s, i) => { const p = s.person; if (p.age < 18) return null; if (i === -1) p.seekAges = []; else if (AGE_RANGES[i]) p.seekAges = (p.seekAges || []).includes(i) ? p.seekAges.filter(x => x !== i) : (p.seekAges || []).concat(i).sort(); return { popup: 'app_ages' }; });
registerPopup('app_line', s => ({ title: 'One line about you', icon: '✍️', text: 'Some people like a joke. Some people close the app.', options: Object.entries(APP_LINES).map(([k, l]) => ({ label: l[0], icon: l[1], desc: l[2], act: 'app_line', args: [k], locked: (s.person.appLine || 'honest') === k ? 'What it says now.' : null })) }));
registerAct('app_line', (s, k) => { if (!APP_LINES[k] || s.person.age < 18) return null; s.person.appLine = k; return { popup: 'app_home' }; });
registerAct('app_plus', s => { if (courtBlocker(s) || usedThisYear(s, 'app_plus') || usedThisYear(s, 'meet_app') || s.person.money < APP_PLUS) return null; markUsed(s, 'app_plus'); s.person.money -= APP_PLUS; return { popup: 'app_home' }; });
registerAct('app_open', s => { if (appBlock(s)) return null; if (!(s.person.deck || []).length) { markUsed(s, 'meet_app'); s.person.deck = Array.from({ length: appFaces(s) }, () => { const q = newProspect(s, 'on the app', 30); q.said = chance(appOdds(s, q)); return q; }); } return { popup: 'app' }; });
// How likely they are to say yes: how keen they are, and whether they liked your line.
function appOdds(s, q) { const line = s.person.appLine || 'honest'; return clamp(0.24 + q.spark / 170 + (LIKES[q.trait] === line ? 0.2 : HATES[q.trait] === line ? -0.14 : 0), 0.08, 0.92); }
registerPopup('app', s => {
  const d = (s.person.deck || [])[0];
  if (!d) return null;
  const plus = usedThisYear(s, 'app_plus');
  return { title: `${esc(d.first)}, ${d.age}`, icon: '📱', text: `${cap(d.job)}. ${s.person.deck.length} left to see.`, html: `<div class="app-face"><div class="avatar face-big">${renderAvatar(d.look, d.age)}</div><p class="quote">"${d.bio}"</p></div>${plus && d.said ? '<div class="pills"><span class="pill">Has already said yes</span></div>' : ''}${dateStats(s, d)}<div style="height:10px"></div>`, options: [{ label: 'Yes', icon: '💚', act: 'app_do', args: [true] }, { label: 'Yes, very much', icon: '⭐', desc: 'Once a year. They will know.', act: 'app_do', args: ['very'], locked: usedThisYear(s, 'app_very') ? 'Once a year.' : null }, { label: 'No', icon: '✋', act: 'app_do', args: [false] }], close: 'Put it away' };
});
registerAct('app_do', (s, yes) => {
  const p = s.person;
  if (courtBlocker(s) || (yes === 'very' && usedThisYear(s, 'app_very'))) return null;
  if (yes && p.prospects.length >= MAX_PROSPECTS) return { ok: false, text: 'You are already being charming to six people.', stay: true };
  const d = (p.deck || []).shift();
  if (!d) return null;
  const next = p.deck.length ? { popup: 'app' } : null;
  if (!yes) return next || { popup: 'app_home' };
  if (yes === 'very') markUsed(s, 'app_very');
  if (d.said || (yes === 'very' && chance(0.55))) { delete d.said; p.prospects.push(d); d.spark = clamp(d.spark + (yes === 'very' ? 10 : 4), 0, 100); return { ok: true, title: 'They said yes too', text: `${d.first} wrote first. It said: "Hello. I have never known what to do with an artichoke." You will find them under People, Romance.`, stay: !!next }; }
  return next || { ok: false, text: 'Nothing. The telephone lay there, being a telephone.' };
});

/* ---------------- Dates ---------------- */

const COURT_DATES = {
  coffee: ['Coffee', '☕', 25, 0.02, 'smarts', 'It can end after one cup. It can also not.'], walk: ['A long walk', '🌳', 0, 0.01, 'fitness', 'Free, and nobody has to look at anybody.'], cook: ['Cook for them', '🍝', 60, 0.05, 'creative', 'At yours. Hide the laundry.'], museum: ['The museum', '🏛️', 45, 0.03, 'smarts', 'Stand in front of something, and say nothing about it.'],
  dinner: ['Dinner', '🍷', 190, 0.08, 'looks', 'Candles, and two forks too many.'], dance: ['Dancing', '💃', 90, 0.06, 'fitness', 'You will find out everything, very quickly.'], theatre: ['The theatre', '🎭', 140, 0.06, 'creative', 'Three hours of not talking. Then a great deal of talking.'], away: ['A weekend away', '🧳', 1900, 0.17, 'happiness', 'One bathroom. It is a test of character.']
};
// [what happens, [reply, tag] x3]
const DATE_SCENES = [
  ['The waiter has dropped the entire tray. It is on {n}. {n} is looking at you, to see what you will do.', ['Hand over your own jacket', 'kind'], ['"I ordered that"', 'joke'], ['Ask the waiter if he is all right', 'honest']],
  ['"So," says {n}. "What happened with the last one?"', ['The truth, and it is not all their fault', 'honest'], ['"Pirates"', 'joke'], ['"What happened with yours?"', 'curious']],
  ['It has begun to rain, hard, and the only shelter is a very small bus stop.', ['Walk home in it', 'bold'], ['Give {n} the dry side', 'kind'], ['Ask what they were like at ten', 'curious']],
  ['There is a piano in the corner. Nobody is playing it. {n} says "I dare you".', ['Play the only thing you know', 'bold'], ['Bow, deeply, and sit down again', 'joke'], ['"I would, but I am terrible"', 'honest']],
  ['{n} has gone quiet. It is not a bad quiet. You do not think that it is a bad quiet.', ['Be quiet too', 'kind'], ['"What are you thinking about?"', 'curious'], ['"I am having a very good time"', 'honest']],
  ['{n}\'s old love has just walked in, with somebody tall.', ['Take {n}\'s hand', 'kind'], ['Go over, and introduce yourself', 'bold'], ['Do an impression of the tall one', 'joke']],
  ['{n} is explaining the thing they love. It is moss. There are eleven thousand kinds.', ['Ask about the fourth kind', 'curious'], ['"I will be honest. Moss?"', 'honest'], ['"Marry me," you say, to a piece of moss', 'joke']],
  ['The bill has come. You both look at it. You both look at each other.', ['Pay, without a word', 'kind'], ['Run', 'bold'], ['"Halves? And I had the pudding"', 'honest']],
  ['{n} asks what you want. Not to eat. Generally.', ['Tell them the real one', 'honest'], ['"What do you want?"', 'curious'], ['"This, tomorrow, again"', 'bold']],
  ['There is spinach. It is on {n}\'s tooth. It has been there for an hour.', ['Say so, gently', 'honest'], ['Put some on yours', 'joke'], ['Say nothing, and like them for it', 'kind']]
];
const TAG_LINES = {
  kind: ['{n} looked at you as if you had put down something heavy that they were carrying.', '{n} said "you do not have to do that", and meant it.'], joke: ['{n} laughed so hard that a stranger laughed too.', 'There was a silence. Somewhere, a fork was put down.'],
  honest: ['{n} breathed out. "Oh, good," said {n}. "You are a person."', '{n} nodded, slowly, the way people nod at doctors.'], bold: ['{n} said "you did not", and you had, and they were already holding your arm.', '{n} would have liked to be asked.'], curious: ['Nobody had ever asked {n} that. It took two hours to answer.', '"Is this an interview?" asked {n}.']
};
registerPopup('prospect', (s, id) => {
  const q = prospectById(s, id);
  if (!q) return null;
  const t = PARTNER_TRAITS_BY_ID[q.trait];
  const left = 3 - (s.used[`court_n_${id}`] || 0);
  const lock = courtBlocker(s);
  const o = [];
  if (q.good >= 3) o.push({ label: 'Ask them to be yours', icon: '💞', desc: 'You have practised it in the mirror. The mirror said yes.', act: 'court_ask', args: [id], locked: lock || (usedThisYear(s, 'court_ask_' + id) ? 'You asked. Give it a year.' : null) });
  for (const [k, d] of Object.entries(COURT_DATES)) o.push({ label: d[0], icon: d[1], desc: d[5], fx: d[2] ? [[fmtMoney(d[2]), 'cost']] : [], act: 'court_date', args: [id, k], locked: lock || (left <= 0 ? 'Three times a year. Leave them wanting a fourth.' : null) || (usedThisYear(s, `court_${k}`) ? 'You did that this year.' : null) || (k === 'away' && q.good < 2 ? 'Too soon. Even for you.' : null) || (s.person.money < d[2] ? `Needs ${fmtMoney(d[2])}.` : null) });
  o.push({ label: 'Say goodbye', icon: '🚪', desc: 'Kindly.', act: 'court_end', args: [id] });
  return { title: `<span class="avatar">${renderAvatar(q.look, q.age)}</span>${esc(q.first)} ${esc(q.last)}`, icon: '', text: `${q.age}, ${anA(q.job)}. You met ${q.met}.`, html: `<p class="quote" style="margin:0 0 8px">"${q.bio}"</p>` + statBar('Spark', q.spark) + dateStats(s, q) + kvRow('Good dates', `${q.good} of ${q.dates}`) + kvRow('What they are like', q.dates >= 2 ? t.label : 'Too early to say') + kvRow('Right for you', q.dates >= 3 ? (q.match >= 80 ? 'Very' : q.match >= 62 ? 'Yes, mostly' : 'If you are honest, no') : 'Three dates will tell') + '<div style="height:8px"></div>', options: o };
});
registerAct('court_date', (s, id, k) => {
  const q = prospectById(s, id);
  const d = COURT_DATES[k];
  if (!q || !d || courtBlocker(s) || usedThisYear(s, 'court_' + k) || (s.used[`court_n_${id}`] || 0) >= 3 || (k === 'away' && q.good < 2) || s.person.money < d[2]) return null;
  markUsed(s, 'court_' + k);
  s.used[`court_n_${id}`] = (s.used[`court_n_${id}`] || 0) + 1;
  s.person.money -= d[2];
  q.dates++;
  return { popup: 'court_scene', args: [id, k, rand(0, DATE_SCENES.length - 1)] };
});
registerPopup('court_scene', (s, id, k, n) => {
  const q = prospectById(s, id);
  const c = DATE_SCENES[n];
  if (!q || !c) return null;
  return { title: `${COURT_DATES[k][0]} with ${esc(q.first)}`, icon: COURT_DATES[k][1], text: c[0].replace(/\{n\}/g, esc(q.first)), options: c.slice(1).map(r => ({ label: r[0].replace(/\{n\}/g, esc(q.first)), act: 'court_reply', args: [id, k, r[1]] })), close: null };
});
POPUP_LEAVE.court_scene = (s, id) => { const q = prospectById(s, id); if (!q) return null; q.spark = clamp(q.spark - 5, 13, 100); return { ok: false, title: q.first, text: `You said that you had left something in the oven. "What?" said ${q.first}. You could not think of anything that goes in an oven.` }; };
registerAct('court_reply', (s, id, k, tag) => {
  const q = prospectById(s, id);
  const d = COURT_DATES[k];
  if (!q || !d || !TAG_LINES[tag]) return null;
  const st = s.person.stats;
  const odds = clamp(0.3 + d[3] + (q.match - 60) / 170 + (q.spark - 50) / 260 + (LIKES[q.trait] === tag ? 0.26 : HATES[q.trait] === tag ? -0.24 : 0.02) + (st[d[4]] - 50) / 260 + styleOf(s) / 400, 0.08, 0.95);
  const good = chance(odds);
  q.spark = clamp(q.spark + (good ? rand(9, 17) : -rand(7, 13)), 0, 100);
  if (good) q.good++;
  adjust(s, good ? { happiness: 5, stress: -3 } : { happiness: -2 });
  const line = TAG_LINES[tag][good ? 0 : 1].replace(/\{n\}/g, q.first);
  if (q.spark <= 12) { s.person.prospects = s.person.prospects.filter(x => x !== q); return { ok: false, title: q.first, text: `${line} There was a message in the morning. It began with "Look".` }; }
  return { ok: good, title: good ? 'It went well' : 'It went', text: `${line}${good && q.good === 3 ? ` You walked home the long way. You could ask ${q.first} to be yours, you think.` : ''}`, stay: true };
});
registerAct('court_ask', (s, id) => {
  const q = prospectById(s, id);
  const p = s.person;
  if (!q || q.good < 3 || courtBlocker(s) || usedThisYear(s, 'court_ask_' + id)) return null;
  markUsed(s, 'court_ask_' + id);
  if (!chance(clamp(0.35 + q.spark / 150, 0.2, 0.97))) { q.spark = clamp(q.spark - 10, 0, 100); return { ok: false, title: q.first, text: '"Not yet," said ' + q.first + ', and held on to your sleeve, which was confusing.' }; }
  const n = addPerson(s, 'partner', { first: q.first, last: q.last, gender: q.gender, age: q.age, job: cap(q.job), closeness: clamp(50 + Math.round(q.match / 5), 55, 80) });
  Object.assign(n, { trait: q.trait, match: q.match, trust: rand(58, 72), passion: clamp(q.spark, 55, 95), look: q.look, st: ensureDateStats(q) });
  p.prospects = [];
  p.deck = [];
  adjust(s, { happiness: 14, stress: -6 });
  log(s, `You and ${n.first} are together.`, 'love');
  return { ok: true, title: 'Yes', text: `${n.first} said "I thought you would never ask", which was not true. ${n.first} had been sure that you would ask on Tuesday.` };
});
registerAct('court_end', (s, id) => { const q = prospectById(s, id); if (!q) return null; s.person.prospects = s.person.prospects.filter(x => x !== q); return { ok: true, title: q.first, text: 'You both said "friends", and both knew how long that lasts.' }; });
registerPopup('seek', s => ({ title: 'Who do you fall for?', icon: '💭', text: 'Nobody sees this but you. It can change, or not be known yet.', options: [['women', 'Women'], ['men', 'Men'], ['anyone', 'Anybody, if they are the right one']].map(([k, l]) => ({ label: l, icon: '💗', act: 'seek_set', args: [k], locked: s.person.seek === k ? 'What you feel now.' : null })).concat([{ label: 'I do not know yet', icon: '🌫️', desc: 'That is an answer.', act: 'seek_set', args: [null], locked: !s.person.seek ? 'Where you are now.' : null }]) }));
registerAct('seek_set', (s, k) => { s.person.seek = ['women', 'men', 'anyone'].includes(k) ? k : null; return null; });

/* ---------------- Rings and weddings ---------------- */

const RINGS = { string: ['A piece of string', '🧵', 0, -4, 'It was the thought. It was also string.'], plain: ['A plain band', '💍', 900, 3, 'It fits. You had measured it, asleep, with a noodle.'], stone: ['Your grandmother\'s stone', '💎', 3200, 8, 'It has been to four weddings and a flood.'], huge: ['Something with its own weather', '✨', 24000, 11, 'People will ask about it from across the street.'] };
const MOMENTS = { kitchen: ['In the kitchen, on a Tuesday', '🍳', { nurturing: 9, reserved: 10, loyal: 7 }], top: ['On top of something high', '⛰️', { adventurous: 12, independent: 7 }], crowd: ['In front of everybody', '📣', { funny: 7, ambitious: 6, reserved: -18, independent: -10 }], where: ['Where you first met', '📍', { creative: 9, intellectual: 8, jealous: 9 }] };
const WEDDINGS = { office: ['A registry office', '🏛️', 300, 4, 'Four witnesses, one of whom was waiting for a parking permit.'], garden: ['A garden, and forty people', '🌼', 8000, 9, 'There were lights in the trees, and somebody\'s uncle in the pond.'], big: ['The big one', '🎪', 38000, 12, 'Two hundred people, nine doves, and a cake with its own scaffolding.'], away: ['Run away, and tell nobody', '🏝️', 2200, 10, 'Barefoot, with a goat as a witness. The goat signed.'] };
const MISHAPS = ['The band knew only one song. By midnight everybody knew it.', 'The ring rolled under the organ. It took three men and a magnet.', 'Your new mother-in-law gave a speech. It had chapters.', 'It rained so hard that the river came in to have a look.', 'The cake was for somebody called Gary.', 'A dove would not leave. It lives with you now, more or less.'];
registerPopup('ring', (s, id) => { const n = s.people.find(x => x.id === id && x.alive && x.role === 'partner'); return n && { title: 'First, a ring', icon: '💍', options: Object.entries(RINGS).map(([k, r]) => ({ label: r[0], icon: r[1], fx: r[2] ? [[fmtMoney(r[2]), 'cost']] : [], act: 'popup_open', args: ['moment', id, k], locked: s.person.money < r[2] ? `Needs ${fmtMoney(r[2])}.` : null })) }; });
registerPopup('moment', (s, id, r) => { const n = s.people.find(x => x.id === id); return n && RINGS[r] && { title: 'Then, a moment', icon: '🕯️', text: `Think about who ${esc(n.first)} is. ${PARTNER_TRAITS_BY_ID[n.trait].label}, for one thing.`, options: Object.entries(MOMENTS).map(([k, m]) => ({ label: m[0], icon: m[1], act: 'propose_do', args: [id, r, k], locked: usedThisYear(s, `p_${id}_propose`) ? 'You asked this year.' : null })) }; });
registerAct('propose_do', (s, id, r, m) => {
  const n = s.people.find(x => x.id === id && x.alive && x.role === 'partner');
  const p = s.person;
  if (!n || !RINGS[r] || !MOMENTS[m] || p.age < 18 || n.age < 18 || p.money < RINGS[r][2] || n.engaged || usedThisYear(s, `p_${id}_propose`)) return null;
  markUsed(s, `p_${id}_propose`);
  const odds = clamp((n.closeness + RINGS[r][3] + (MOMENTS[m][2][n.trait] || 0) + Math.min(12, n.together * 4) + ((n.match || 65) - 65) / 3 - 20) / 72, 0.03, 0.97);
  if (n.together < 1 || !chance(odds)) { adjustCloseness(n, -7); adjust(s, { happiness: -10, stress: 5 }); return { ok: false, title: 'A long pause', text: n.together < 1 ? `"We have not even had a winter," said ${n.first}.` : `${n.first} looked at the ring, and at you, and at the door. "Can we just have dinner?"` }; }
  p.money -= RINGS[r][2];
  n.engaged = true;
  adjustCloseness(n, 8); n.passion = clamp(n.passion + 10, 0, 100); adjust(s, { happiness: 14 });
  log(s, `${n.first} said yes.`, 'love');
  return { ok: true, title: 'Yes', text: `${RINGS[r][4]} ${n.first} said yes before you had got to the end, and then made you say the end.` };
});
// What each of you takes if it ends: [name, icon, line, their part of what is yours, how easily they agree]
const PAPERS = { fair: ['A third', '⚖️', 'A third of it is theirs. Nobody has ever cried over a third.', 0.33, 0.88], tenth: ['A tenth', '📜', 'They take a tenth, and the good saucepan.', 0.1, 0.6], own: ['Each keeps their own', '🔐', 'What was yours is yours. It is not a romantic sentence.', 0, 0.42] };
const paperShare = n => (n.prenup ? (typeof n.paper === 'string' && PAPERS[n.paper] ? PAPERS[n.paper][3] : 0) : null);
const paperOdds = (s, n, k, lawyer) => clamp(PAPERS[k][4] + (['ambitious', 'independent', 'intellectual'].includes(n.trait) ? 0.25 : ['jealous', 'loyal'].includes(n.trait) ? -0.08 : 0) + ((n.trust || 60) - 60) / 160 + (lawyer ? 0.14 : 0), 0.08, 0.96);
const paperBlock = (s, n) => (n.prenup ? 'You have one, signed.' : usedThisYear(s, 'prenup') ? 'You asked this year.' : null);
registerPopup('prenup', (s, id) => {
  const n = s.people.find(x => x.id === id && x.alive && x.engaged);
  if (!n) return null;
  const st = ensureDateStats(n);
  return { title: 'A prenup', icon: '📃', text: n.prenup ? 'It is signed. It is in a drawer, under the candles.' : `If it ends without one, up to half of your cash and savings is ${esc(n.first)}'s. You can ask once a year.`, html: kvRow('What you have', fmtMoney(netWorth(s))) + kvRow(`${esc(n.first)} earns`, `${fmtMoney(st.earns)} a year`) + kvRow('Trust', Math.round(n.trust || 60)) + (n.prenup ? kvRow('If it ends', PAPERS[n.paper] ? PAPERS[n.paper][0] : PAPERS.own[0]) : '') + '<div style="height:8px"></div>',
    options: n.prenup ? [] : Object.entries(PAPERS).map(([k, x]) => ({ label: x[0], icon: x[1], desc: x[2], fx: [[oddsLabel(paperOdds(s, n, k) * 100), paperOdds(s, n, k) < 0.5 ? 'down' : '']], act: 'prenup_do', args: [id, k, false], locked: paperBlock(s, n) })).concat([{ label: 'Each keeps their own, with two lawyers', icon: '🏛️', desc: 'One for each of you. It feels fairer, because it is.', fx: [['$7,500', 'cost'], [oddsLabel(paperOdds(s, n, 'own', true) * 100)]], act: 'prenup_do', args: [id, 'own', true], locked: paperBlock(s, n) || (s.person.money < 7500 ? 'Needs $7,500.' : null) }]) };
});
registerPopup('wedding', (s, id) => {
  const n = s.people.find(x => x.id === id && x.alive && x.engaged);
  return n && { title: `You and ${esc(n.first)}`, icon: '💒', text: n.prenup ? 'There is a paper, signed by both. Nobody mentions the paper.' : 'Choose the day. If you want a prenup, it has to come first.', options: [{ label: n.prenup ? 'Your prenup is signed' : 'A prenup first', icon: '📃', desc: n.prenup ? (PAPERS[n.paper] || PAPERS.own)[2] : 'Decide who keeps what, if it ends.', act: 'popup_open', args: ['prenup', id] }].concat(Object.entries(WEDDINGS).map(([k, w]) => ({ label: w[0], icon: w[1], fx: w[2] ? [[fmtMoney(w[2]), 'cost']] : [], act: 'wed_do', args: [id, k], locked: s.person.money < w[2] ? `Needs ${fmtMoney(w[2])}. You have ${fmtMoney(s.person.money)}.` : null }))) };
});
registerAct('prenup_do', (s, id, k, lawyer) => {
  const n = s.people.find(x => x.id === id && x.alive && x.engaged);
  k = PAPERS[k] ? k : 'own';
  if (!n || paperBlock(s, n) || (lawyer && s.person.money < 7500)) return null;
  markUsed(s, 'prenup');
  if (lawyer) s.person.money -= 7500;
  if (chance(paperOdds(s, n, k, lawyer))) { n.prenup = true; n.paper = k; adjustCloseness(n, k === 'fair' ? 0 : -3); log(s, `You and ${n.first} signed a prenup.`, 'love'); return { ok: true, title: n.first, text: `${n.first} read all of it, corrected a comma, and signed. ${PAPERS[k][2]}`, stay: true }; }
  adjustCloseness(n, k === 'own' ? -11 : -6); n.trust = clamp((n.trust || 60) - (k === 'own' ? 11 : 5), 0, 100);
  return { ok: false, title: n.first, text: `"What are you planning?" said ${n.first}. There was no good answer to that. You gave two. You are still engaged.`, stay: true };
});
registerAct('wed_do', (s, id, k) => {
  const n = s.people.find(x => x.id === id && x.alive && x.engaged);
  const w = WEDDINGS[k];
  const p = s.person;
  if (!n || !w || p.money < w[2] || p.age < 18 || n.age < 18) return null;
  p.money -= w[2];
  n.role = 'spouse'; n.engaged = false; n.wedYear = s.year;
  adjustCloseness(n, w[3]); n.passion = clamp((n.passion || 60) + 8, 0, 100);
  adjust(s, { happiness: 15 });
  if (k === 'away') for (const x of parents(s)) adjustCloseness(x, -6);
  else for (const x of s.people) if (x.alive && ['mother', 'father', 'sibling', 'friend'].includes(x.role)) adjustCloseness(x, 3);
  log(s, `You married ${n.first}.`, 'milestone');
  return { ok: true, title: 'Married', text: `${w[4]} ${k === 'office' ? '' : pick(MISHAPS)}`.trim() };
});

/* ---------------- Ending it ---------------- */

registerPopup('part', (s, id) => {
  const n = s.people.find(x => x.id === id && x.alive && x.role === 'spouse');
  if (!n) return null;
  return { title: `Leave ${esc(n.first)}?`, icon: '💔', text: n.prenup ? `There is a paper. ${(PAPERS[n.paper] || PAPERS.own)[2]}` : 'Half of the cash and savings is theirs. How you do it matters more than you think.', options: [
    { label: 'Sit down together', icon: '🪑', desc: 'Two chairs, one lamp, no lawyers.', act: 'part_do', args: [id, 'talk'] }, { label: 'Let a lawyer do it', icon: '⚖️', desc: 'Politely expensive.', fx: [['$6,000', 'cost']], act: 'part_do', args: [id, 'lawyer'], locked: s.person.money < 6000 ? 'Needs $6,000.' : null }, { label: 'Fight for all of it', icon: '🥊', desc: 'You may keep more. You will not keep anything else.', fx: [['$20,000', 'cost']], act: 'part_do', args: [id, 'fight'], locked: s.person.money < 20000 ? 'Needs $20,000.' : null }], close: 'Stay' };
});
registerAct('part_do', (s, id, how) => {
  const n = s.people.find(x => x.id === id && x.alive && x.role === 'spouse');
  const p = s.person;
  const fee = { talk: 0, lawyer: 6000, fight: 20000 }[how];
  if (!n || fee === undefined || p.money < fee) return null;
  p.money -= fee;
  const share = n.prenup ? paperShare(n) : how === 'talk' ? (n.closeness >= 30 ? 0.4 : 0.5) : how === 'lawyer' ? 0.42 : chance(0.4 + p.stats.smarts / 400) ? 0.15 : 0.65;
  const lost = Math.round(Math.max(0, p.money) * share); const sav = Math.round(p.bank.savings * share);
  p.money -= lost; p.bank.savings -= sav;
  n.role = 'ex'; n.together = 0;
  adjustCloseness(n, how === 'talk' ? 10 : how === 'lawyer' ? -8 : -40);
  adjust(s, { happiness: how === 'fight' ? -20 : -12, stress: how === 'talk' ? 5 : how === 'lawyer' ? 9 : 20 });
  if (minors(s).length) { if (how === 'fight') for (const c of minors(s)) { ensureKid(s, c).up = clamp(c.kid.up - 12, 0, 100); } s.eventQueue.push('custody'); }
  log(s, `You and ${n.first} divorced. It cost you ${fmtMoney(lost + sav + fee)}.`, 'love');
  return { ok: true, title: 'It is over', text: { talk: `You divided the books by who had read them. ${n.first} made tea, for the last time, in the blue cups.`, lawyer: 'It took nine letters. In the ninth, somebody had written "Yours sincerely", and you both cried, separately.', fight: share < 0.3 ? 'You won. You got the house, the money and the silence.' : 'You lost. The judge had once had a wedding with a dove.' }[how] };
});

/* ---------------- Hooks ---------------- */

PERSON_ACTION_HOOKS.push((s, n, acts) => {
  if (s.person.prison) return;
  const swap = (id, x) => { const i = acts.findIndex(a => a.id === id); if (i >= 0) acts[i] = Object.assign({ id }, x); };
  if (n.role === 'partner') {
    ensureLove(n);
    if (n.engaged) acts.unshift({ id: 'prenup', label: n.prenup ? 'Your prenup' : 'Ask for a prenup', desc: n.prenup ? 'Signed.' : 'Before the wedding, not after.', act: 'prenup_open' });
    if (n.engaged) swap('propose', { label: 'Get married', desc: 'Choose the day, and how loud.', act: 'wedding_open' });
    else swap('propose', { label: 'Propose', desc: 'A ring, a moment, a question.', act: 'ring_open' });
  }
  if (n.role === 'spouse') swap('divorce', { label: 'Leave', desc: 'There is more than one way.', act: 'part_open' });
  // Under 18: coffee and talking, nothing else.
  if (['partner', 'spouse'].includes(n.role) && (s.person.age < 18 || n.age < 18)) for (const id of ['propose', 'baby', 'date_weekend', 'date_dinner', 'romance', 'therapy']) { const i = acts.findIndex(a => a.id === id); if (i >= 0) acts.splice(i, 1); }
});
for (const [act, popup] of [['prenup_open', 'prenup'], ['ring_open', 'ring'], ['wedding_open', 'wedding'], ['part_open', 'part']]) registerAct(act, (s, id) => ({ popup, args: [id] }));

registerSystem({
  id: 'courtship', order: 41,
  init(s) { Object.assign(s.person, { prospects: [], deck: [], seek: null, seekAges: [], appLine: 'honest' }); },
  migrate(s) { const p = s.person; p.prospects = p.prospects || []; p.deck = p.deck || []; if (p.seek === undefined) p.seek = null; p.seekAges = p.seekAges || []; p.appLine = p.appLine || 'honest'; for (const q of p.prospects.concat(p.deck)) ensureDateStats(q); },
  heir(oldS, ns) { Object.assign(ns.person, { prospects: [], deck: [], seek: null, seekAges: [], appLine: 'honest' }); },
  year(s) {
    const p = s.person;
    p.deck = [];
    for (const q of p.prospects.slice()) {
      q.age++;
      q.spark = clamp(q.spark - 9, 0, 100);
      if (q.spark < 22 || p.prison) { p.prospects = p.prospects.filter(x => x !== q); if (q.dates >= 2) log(s, `${q.first} ${pick(['met somebody', 'moved away', 'stopped answering, one letter at a time'])}.`, 'love'); }
    }
    const n = partnerOf(s);
    if (!n) return;
    // Being right for each other matters more every year.
    if (n.match) adjustCloseness(n, Math.round((n.match - 66) / 14));
    if ([10, 25, 50].includes(n.together) && n.role === 'spouse') s.eventQueue.push('years_together');
    if (n.closeness < 40 && chance(n.closeness < 15 ? 0.09 : 0.045) && !s.eventQueue.includes('their_affair')) s.eventQueue.push('their_affair');
  }
});

/* ---------------- Living together ---------------- */

const lover = s => partnerOf(s) || { first: 'Your partner', closeness: 50, trust: 50, passion: 50, trait: 'loyal' };
function LE(id, title, text, ok, choices, x) {
  return Object.assign({ id: 'l_' + id, minAge: 18, maxAge: 99, cooldown: 7, weight: 4, cond: s => !!partnerOf(s) && !s.person.prison && partnerOf(s).together >= 1 && (!ok || ok(s, partnerOf(s))), title, text: s => (typeof text === 'function' ? text(s) : text).replace(/\{n\}/g, lover(s).first),
    choices: choices.map(([label, love, trust, passion, fx, line, more]) => ({ label, effect: s => { const n = lover(s); adjustCloseness(n, love); n.trust = clamp((n.trust || 60) + trust, 0, 100); n.passion = clamp((n.passion || 60) + passion, 0, 100); adjust(s, fx || {}); const t = more ? more(s, n) : null; return (t || line).replace(/\{n\}/g, n.first); } })) }, x || {});
}
const COURT_EVENTS = [
  LE('money', 'The envelope', '{n} has opened the envelope from the bank. {n} has put it on the table, and put a cup on it.', s => s.person.debt > 5000 || s.person.money < 2000, [['Go through all of it, together', 5, 10, 0, { stress: 3 }, 'It took until midnight. At the bottom of the pile there was a holiday photograph. You had both forgotten the hats.'], ['"I have it under control"', -8, -10, 0, {}, '{n} said "right", in the voice that is not about right.'], ['Sell something', 2, 4, 0, { happiness: -2 }, 'You sold the thing you never use. You have never missed anything so much.', s => { s.person.money += 1200; }]]),
  LE('late', 'Eleven o\'clock', 'You come home at eleven, again. There is a plate, with another plate on top of it.', s => s.person.job && (s.person.job.burnout > 40 || CAREERS_BY_ID[s.person.job.careerId].stress >= 5), [['Eat it, cold, at the table, with them', 7, 4, 2, {}, '{n} sat with you, and stole the potato.'], ['Promise that it is the last time', -3, -7, 0, {}, '{n} has a list of last times. It is quite long.'], ['Take Friday off', 9, 5, 8, { stress: -4 }, 'You did nothing at all, all day, at great length.', s => { if (s.person.job) s.person.job.performance = clamp(s.person.job.performance - 5, 0, 100); }]]),
  LE('inlaw', 'A visit', '{n}\'s mother is coming for a week. She has already been here for two days.', null, [['Be charming', 6, 3, 0, { stress: 5 }, 'She told {n} that you will do. {n} says that nobody has ever done before.'], ['Work late', -6, -3, 0, { stress: -1 }, 'She has moved the furniture. She says that it was {n}\'s idea.'], ['Tell her about the furniture', 1, 5, 3, {}, 'There was a silence. Then she laughed. She has been waiting for forty years for somebody to say it.']]),
  LE('jealous', 'Somebody called Alex', 'There is a message on your telephone, from Alex, with a kiss on the end. Alex puts kisses on everything. {n} has read it.', (s, n) => n.trust < 60 || n.trait === 'jealous', [['Hand over the telephone', 4, 12, 0, {}, '{n} read two hundred messages about photocopiers, and said sorry.'], ['Laugh', -7, -8, 0, {}, 'It was the wrong laugh.'], ['Invite Alex to dinner', 5, 9, 0, {}, 'Alex is sixty-one, and brought a trifle.']]),
  LE('chores', 'The bin', 'It is about the bin. It is not about the bin.', null, [['Take out the bin, and come back, and listen', 7, 6, 0, {}, 'It was about March. You had both been cross about March since March.'], ['Point out that you did it last time', -7, -2, 0, {}, 'You were right. You were right all evening, on your own, in the kitchen.'], ['Dance, with the bin', 5, 0, 9, { happiness: 4 }, '{n} tried very hard not to laugh, and failed at the turn.']]),
  LE('ill', 'A small cough', '{n} has a cough, and a face, and has made a will.', null, [['Soup, and the good blanket', 8, 5, 0, { stress: 2 }, '{n} was brave about it, at length.'], ['"It is a cold"', -5, 0, 0, {}, 'It was a cold. That is not the point, apparently.']]),
  LE('dream', 'Four in the morning', '{n} is awake. "I want to give it all up," says {n}, to the ceiling, "and make cheese."', (s, n) => n.together >= 3, [['"What kind of cheese?"', 10, 8, 6, { happiness: 3 }, 'It is a hard cheese. It has won a ribbon. The house smells, and {n} sings.', s => { payOrOwe(s.person, 4000); }], ['"Go to sleep"', -6, -3, -4, {}, '{n} went to sleep. You were awake then, thinking about cheese.'], ['"One year. Try it for one year"', 7, 7, 3, {}, '{n} tried it for one year. The cheese was terrible. It was the best year.', s => { payOrOwe(s.person, 1500); }]]),
  LE('spark', 'The same sofa', 'You and {n} have watched every programme there is.', (s, n) => n.together >= 4 && n.passion < 45, [['Book something, tonight, anywhere', 6, 2, 22, { stress: -4 }, 'It was a terrible hotel in a wonderful storm.', s => { payOrOwe(s.person, 700); }], ['Learn to dance, badly', 6, 2, 15, { fitness: 1 }, 'You are the worst two in the class. You have never missed a week.'], ['Start again from the first programme', 2, 0, -4, {}, 'You had both forgotten who did it.']]),
  { id: 'years_together', milestone: true, minAge: 18, maxAge: 120, title: 'Another year', text: s => `${lover(s).together} years with ${lover(s).first}. You can hear them in the next room, looking for their glasses. They are on their head.`, choices: [
    { label: 'Say it all, out loud', effect: s => { const n = lover(s); adjustCloseness(n, 12); n.passion = clamp((n.passion || 50) + 12, 0, 100); adjust(s, { happiness: 9 }); return `${n.first} listened to all of it, and then said, "I know," and then, "Go on."`; } },
    { label: 'Do it again, with the same people', effect: s => { const n = lover(s); payOrOwe(s.person, 5000); adjustCloseness(n, 10); for (const x of s.people) if (x.alive) adjustCloseness(x, 3); return 'Some of the chairs were empty this time. You left them there, with flowers on.'; } },
    { label: 'Tell them about the glasses', effect: s => { adjustCloseness(lover(s), 6); adjust(s, { happiness: 5 }); return 'You had not laughed like that since the pond.'; } }] },
  { id: 'their_affair', milestone: true, minAge: 18, maxAge: 99, title: 'Two tickets', text: s => `There are two theatre tickets in ${lover(s).first}'s coat, for a night when you were at home with a cold.`, choices: [
    { label: 'Ask', effect: s => { const n = lover(s); if (chance(0.7)) { n.trust = 12; adjustCloseness(n, -12); adjust(s, { happiness: -12, stress: 9 }); return `${n.first} told you. All of it. It was worse than you had thought, and then, oddly, you could breathe.`; } n.trust = clamp((n.trust || 50) + 6, 0, 100); return 'It was their sister. It was a surprise, for you. There is a third ticket.'; } },
    { label: 'Say nothing', effect: s => { const n = lover(s); n.trust = clamp((n.trust || 50) - 25, 0, 100); adjust(s, { stress: 12 }); return 'You put them back exactly as they were. You are very good at it. You wish that you were not.'; } },
    { label: 'Go to the theatre', effect: s => { const n = lover(s); if (n.role) { n.role = 'ex'; n.together = 0; n.engaged = false; adjustCloseness(n, -25); } adjust(s, { happiness: -10, stress: 6 }); if (minors(s).length) s.eventQueue.push('custody'); return `You sat in the row behind. In the interval you said "good evening". It is over. It was not even a good play.`; } }] }
];
for (const e of COURT_EVENTS) { EVENTS.push(e); EVENTS_BY_ID[e.id] = e; }

/* ---------------- The Love screen ---------------- */

const SEEK_WORDS = { women: 'Women', men: 'Men', anyone: 'Anybody' };
function prospectCards(p) {
  return p.prospects.map(q => `<button class="person" ${actAttr('popup_open', 'prospect', q.uid)}><span class="avatar">${renderAvatar(q.look, q.age)}</span><span class="person-info"><span class="item-title">${esc(q.first)}</span><span class="muted small one">${q.age}, ${anA(q.job)}</span><span class="muted small one">${q.good >= 3 ? 'You could ask.' : q.dates ? `${q.good} good date${q.good === 1 ? '' : 's'}.` : `You met ${q.met}.`}</span></span><span class="bond" style="--c:var(--s-looks);--v:${Math.round(q.spark)}" aria-label="Spark ${Math.round(q.spark)}"><b>${Math.round(q.spark)}</b></span></button>`).join('');
}
// People you have matched with or met belong with everybody else, too.
PEOPLE_TOOL_HOOKS.push(s => { const p = s.person; return p.age >= 18 && !partnerOf(s) && p.prospects.length ? `<div class="card people"><h2>Dating</h2>${prospectCards(p)}</div>` : ''; });
function renderLove() {
  const p = G.person;
  const n = partnerOf(G);
  if (n) {
    ensureLove(n);
    return `<div class="card"><h2>${n.role === 'spouse' ? 'Married' : n.engaged ? 'Engaged' : 'Together'}</h2>${renderPersonCard(n)}<div style="height:12px"></div>${statBar('Love', n.closeness)}${statBar('Trust', n.trust)}${statBar('Passion', n.passion)}${kvRow('How it is', loveTier(n.closeness))}${kvRow('Years', n.together)}${kvRow('Stage', loveStage(n).label)}${n.engaged || n.role === 'spouse' ? kvRow('Prenup', n.prenup ? (PAPERS[n.paper] || PAPERS.own)[0] : 'None') : ''}${kvRow('Right for each other', n.match === undefined ? 'You have never asked' : n.match >= 80 ? 'Very' : n.match >= 62 ? 'Yes, mostly' : 'It takes work')}${n.engaged ? `<div class="opts">${optionButton({ label: n.prenup ? 'Your prenup' : 'Ask for a prenup', icon: '📃', desc: n.prenup ? 'Signed.' : 'Before the wedding, not after.', act: 'popup_open', args: ['prenup', n.id] })}${optionButton({ label: 'Get married', icon: '💒', desc: 'Choose the day, and how loud.', act: 'popup_open', args: ['wedding', n.id] })}</div>` : ''}</div><div class="card"><h2>About ${esc(n.first)}</h2>${dateStats(G, n)}</div>`;
  }
  const list = prospectCards(p);
  return `<div class="card"><h2>Somebody new</h2><div class="opts">${optionButton({ label: 'The app', icon: '📱', desc: `${usedThisYear(G, 'meet_app') && !(p.deck || []).length ? 'You have seen everybody this year.' : `${(p.deck || []).length || appFaces(G)} faces. Ages: ${agesWord(G)}.`}`, act: 'popup_open', args: ['app_home'], locked: courtBlocker(G) })}${optionButton({ label: 'Meet somebody', icon: '👋', desc: 'Friends, work, a hobby, a bar.', act: 'popup_open', args: ['meet'], locked: courtBlocker(G) })}${optionButton({ label: 'Who do you fall for?', icon: '💭', desc: SEEK_WORDS[p.seek] || 'Not sure yet.', act: 'popup_open', args: ['seek'] })}</div></div>
    ${list ? `<div class="card people"><h2>Who there is</h2>${list}</div>` : '<p class="small muted pad">Nobody yet. The telephone is lying there, being a telephone.</p>'}`;
}
registerTab({ id: 'love', label: 'Love', order: 30.5, show: s => s.person.age >= 18, render: () => renderLove() });
