/* ============================================================
   SECOND CHANCE - going away: trips, passport, languages, living abroad
   Every place is invented, like the country the game is set in.

   person.travel = { passport: year it ends | null, seen: { id: times },
     tongues: { id: 0-5 }, abroad: null | { id, years }, souvenirs: [] }
   Two trips a year. Each is two choices: what you do, then what happens.
   ============================================================ */

const COUNTRIES = { velia: ['Italy', '🍋', 'Italian', 0.86, 0.78, 'Hot, loud, and closed between one and four.'], norrholm: ['Norway', '🏔️', 'Norwegian', 1.28, 1.34, 'Clean, cold, and everybody has a boat.'], tashira: ['Japan', '🏮', 'Japanese', 1.1, 1.06, 'The trains apologise if they are early.'], maroza: ['Morocco', '🕌', 'Arabic', 0.7, 0.55, 'Mint, dust, and very good tailors.'], sant: ['The Dominican Republic', '🌴', 'Spanish', 0.74, 0.62, 'It is always nearly five o\'clock.'] };
// [name, icon, country or null (home), price, line, four things to do [label, stat, good line, bad line]]
const TRIPS = {
  lake: ['The lakes', '🛶', null, 700, 'Grey water, good soup, one swan with a grudge.', [['Row to the island', 'fitness', 'There was nothing on it. It was yours, for an afternoon.', 'You rowed to the wrong island. There was a man on it. He was cross.'], ['Fish', 'happiness', 'You caught one. You both looked surprised.', 'You caught a boot, and then the other boot.'], ['Read by the fire', 'smarts', 'You read a whole Russian. Everybody died. You felt wonderful.', 'You fell asleep on page four, all week.']]],
  coast: ['The pier', '🎡', null, 450, 'Chips, wind, and a machine that takes your money.', [['The big wheel', 'happiness', 'You could see your own street, or somebody\'s.', 'It stopped, at the top, for an hour. You know the whole life of the man beside you now.'], ['Swim, in that', 'fitness', 'You were the only one in. People clapped, from inside their coats.', 'You went in as one colour, and came out as another.'], ['The fortune teller', 'creative', '"You will come back here," she said. It is what she says to everybody.', 'She looked at your hand, and gave you your money back.']]],
  hills: ['The high path', '⛰️', null, 600, 'Eleven days, two boots, one biscuit.', [['Walk all of it', 'fitness', 'On the ninth day you stopped talking to yourself, and it was quiet, and it was good.', 'On the second day you were carried down by a horse called Susan.'], ['Paint it', 'creative', 'You got the light. You will never know how.', 'A sheep ate Tuesday.'], ['Stay in the inn at the bottom', 'happiness', 'You heard all about the path, from people with blisters.', 'You won a pig. You had to leave it there.']]],
  veliacity: ['Naples, Italy', '🍋', 'velia', 1900, 'Washing, bells, and lemons the size of babies.', [['Get lost on purpose', 'happiness', 'A woman pulled you in off the street and fed you. You never found out whose lunch it was.', 'You got lost. Then, less on purpose, you got more lost.'], ['The church with the ceiling', 'creative', 'You lay down on the floor. So did everybody. Nobody spoke for a while.', 'It was shut. It has been shut since 1987.'], ['Haggle for a hat', 'looks', 'He wept, he called his wife, he gave you the hat.', 'You paid double, and he threw in some advice.']]],
  veliasea: ['The Amalfi Coast, Italy', '🌊', 'velia', 3200, 'A road like a dropped ribbon.', [['Drive it', 'fitness', 'Every bend had the sea in it.', 'Every bend had a bus in it.'], ['Do nothing, at length', 'happiness', 'On day four you forgot what day it was, and did not look.', 'You did nothing, in the sun, for too long. You are peeling like a wall.'], ['Learn to make the sauce', 'creative', 'She hit your hand with a spoon until it was right. It is right.', 'She has asked you never to tell anybody that she taught you.']]],
  fjord: ['Geirangerfjord, Norway', '🏔️', 'norrholm', 4200, 'It does not get dark. It just thinks about it.', [['Take the post boat', 'happiness', 'At every village somebody waved. You began waving first.', 'You were, for two days, the post.'], ['Wait for the lights', 'creative', 'At three in the morning the sky came down and moved about. You did not take a photograph.', 'Cloud. Nine nights of cloud. The cloud was quite nice.'], ['The cold water thing', 'fitness', 'You got out, and you were nineteen, for about an hour.', 'You got in. You cannot now remember your middle name.']]],
  ice: ['The ice hotel, Kirkenes, Norway', '❄️', 'norrholm', 5600, 'The bed is ice. The chair is ice. The soup, thank goodness, is soup.', [['Drive the dogs', 'fitness', 'They ran because they wanted to. You held on because you wanted to.', 'They went left. You went on, by yourself, for some way.'], ['Carve something', 'creative', 'You made a hare. It was there until April.', 'You made a potato.'], ['Talk to the old man who keeps the fire', 'smarts', 'He was a physicist. He had left because of the noise.', 'He spoke for four hours. It was about his knee.']]],
  tashicity: ['Kyoto, Japan', '🏮', 'tashira', 4600, 'A million and a half people, and you can hear a bicycle bell.', [['Eat at the counter with six stools', 'happiness', 'He did not ask what you wanted. He looked at you, and knew.', 'He looked at you, and gave you water.'], ['The quiet garden', 'creative', 'There are fifteen stones. You can only ever see fourteen. You sat until you did not mind.', 'You counted fifteen. You have ruined it for yourself.'], ['Sing in a small room', 'looks', 'You sang the slow one. Strangers came in from the next room.', 'You sang the slow one. People from the next room went home.']]],
  tashihills: ['The hot springs, Nagano, Japan', '♨️', 'tashira', 3900, 'Steam, snow, and monkeys who look like uncles.', [['Sit in the water', 'happiness', 'Snow fell on your head, and melted, and you had no opinions at all.', 'A monkey took your towel. It looked better in it.'], ['Climb to the temple', 'fitness', 'Two thousand steps. At the top there was a bell, and you were allowed to ring it.', 'You climbed fourteen hundred steps. There was a bench. It is a very good bench.'], ['Learn to write one word', 'smarts', 'It took all day. It means "again".', 'It took all day. It turns out that it means "horse".']]],
  bazaar: ['Marrakech, Morocco', '🕌', 'maroza', 2400, 'If you want it, they have it. If you do not want it, they have that too.', [['Buy a carpet', 'smarts', 'You drank eleven glasses of tea. You have a carpet, and a friend.', 'You have two carpets.'], ['Follow the drums', 'happiness', 'It was a wedding. You danced with the bride\'s grandmother. She led.', 'It was a man mending a drum.'], ['Get a suit made by Friday', 'looks', 'It is Friday. You have never looked like this. You may never again.', 'It is Friday. It has three sleeves.']]],
  desert: ['The Sahara, Morocco', '🐪', 'maroza', 3600, 'Nothing, in every direction, beautifully.', [['Ride out', 'fitness', 'The camel sighed the whole way. By the second day you were sighing together.', 'The camel sat down. It has been a day and a half.'], ['Sleep under it', 'happiness', 'You had not known that there were that many. You felt small, and it was a relief.', 'There was a scorpion. It had the better pillow.'], ['Listen to the guide\'s story', 'creative', 'It went on for three nights. You have written it down. You have changed nothing.', 'It was the story of a film that you have both seen.']]],
  isles: ['Samaná, the Dominican Republic', '🌴', 'sant', 5200, 'The sand squeaks.', [['Dive', 'fitness', 'A turtle looked at you as if you were late.', 'You swallowed most of the sea. The turtle watched.'], ['Take the ferry to the small one', 'happiness', 'There was one bar, one dog, and one chair. The dog moved over.', 'The ferry back was on Thursday. It was Friday.'], ['Drums on the beach', 'creative', 'You were not good. Nobody was good. It was very good.', 'You broke the drum. It was his father\'s.']]],
  train: ['The Orient Express', '🚂', 'velia', 6800, 'Four countries, one very small sink.', [['Eat in the dining car', 'looks', 'You sat with a countess, or somebody who said so. She paid.', 'You sat with a man who sells pipes. You know about pipes now.'], ['Stay awake for the borders', 'smarts', 'At each one a new man, a new hat, and the same question.', 'You slept through three countries.'], ['Pull the red handle', 'crime', 'You have always wanted to know. Now you know. It is $400.', 'You have always wanted to know. It is a night in a cell in a town with no name.']]],
  whale: ['Svalbard, Norway', '🐋', 'norrholm', 14000, 'A small ship, a large sea, and a cook called Ulf.', [['Stand at the front', 'happiness', 'It came up beside you, and breathed. You have not told anybody. You would only cry.', 'You were sick on Ulf.'], ['Help the scientists', 'smarts', 'You counted birds for nine days. The number is in a book.', 'You counted the same bird for nine days.'], ['Go out in the little boat', 'fitness', 'The ice cracked like a door. Everybody was quiet for a long time afterwards.', 'The little boat came back without you, at first.']]]
};
const TRAVEL_STYLE = { cheap: ['As cheaply as possible', '🎒', 0.45, -0.08, 'There is a spoon in your pocket. You do not know why.'], fair: ['Comfortably', '🧳', 1, 0, 'A window, a towel, a small soap.'], grand: ['Like a duke', '🥂', 3.6, 0.14, 'Somebody has folded the towel into a swan.'] };
// What can go wrong or right, on any trip: [text, [label, fx, line] x2]
const TRIP_TWISTS = [
  ['The aeroplane has left. You can see it. It is quite small now.', ['Sleep on the floor, on your coat', { stress: 5, happiness: 2 }, 'You woke up with somebody else\'s child asleep on your feet. It was the best sleep in weeks.'], ['Pay for another', { money: -900 }, 'You sat down in the seat, and closed your eyes, and did not think about it until Wednesday.']],
  ['It was the oysters. You know that it was the oysters.', ['Lie on the bathroom floor, and make promises', { health: -4, stress: 3 }, 'You have promised a great many things. You will keep one of them.'], ['The hospital with the painted ceiling', { money: -500, health: 1 }, 'They were very kind. There was a mermaid on the ceiling. You would go back.']],
  ['Your bag is not on the belt. It is only you and the belt.', ['Buy everything again', { money: -600, looks: 1 }, 'You look like somebody from here. You have been asked the way twice.'], ['Wear the same thing for nine days', { happiness: 4, looks: -1 }, 'By the end it could stand up without you.']],
  ['You hear a voice. It is your neighbour, from home, from number nine. In a hat.', ['Hide', { happiness: 4 }, 'You hid behind a fern. So, it turned out, was he.'], ['Have a drink together', { happiness: 5, karma: 2 }, 'In eleven years you had never spoken. He is a very funny man. You nod differently now.']],
  ['Somebody has your passport. It is not you.', ['Go to the embassy', { stress: 7, smarts: 1 }, 'There was a form, a photograph, and a man called Gerald, who had seen it all.'], ['Go and look for it', { crime: 1, fitness: 1 }, 'A boy sold it back to you. He had drawn a moustache on it. It suits you.']],
  ['The old woman at the next table is alone. It is her birthday. You can tell by the small cake.', ['Sing', { karma: 5, happiness: 6 }, 'The whole room sang. She stood up at the end, and bowed.'], ['Send over a glass of something', { karma: 3, money: -20 }, 'She lifted it, to you, and then to the empty chair.']],
  ['There is a festival. Nobody had said. They are throwing tomatoes.', ['Join in', { happiness: 9, stress: -5 }, 'You hit a policeman. He hit you back. You shook hands.'], ['Watch from upstairs', { happiness: 4, creative: 1 }, 'From above it was one enormous, happy, red animal.']],
  ['It has rained for six days. The guidebook does not have a page about rain.', ['Cards, with strangers', { happiness: 5, stress: -6 }, 'You owe a dentist from the north four thousand matchsticks.'], ['Go out in it', { health: -1, happiness: 6 }, 'There was nobody there. You had the whole famous thing to yourself, dripping.']]
];

function ensureTravel(s) { const p = s.person; p.travel = Object.assign({ passport: null, seen: {}, tongues: {}, abroad: null, souvenirs: [] }, p.travel || {}); }
const travelOf = s => s.person.travel;
function tripPrice(id, style) { return Math.round(TRIPS[id][3] * TRAVEL_STYLE[style][2] / 10) * 10; }
function tripBlocker(s, id) {
  const p = s.person;
  if (p.age < 18) return 'Needs age 18.';
  if (p.prison) return 'Not from in here.';
  if (p.law.probation > 0 && TRIPS[id][2]) return 'Your probation officer would like you to stay.';
  if (TRIPS[id][2] && !(travelOf(s).passport >= s.year)) return 'Needs a passport.';
  if (TRIPS[id][2] === 'norrholm' && p.law.offenses.some(o => o.tier >= 3)) return 'Norway has read your record.';
  return null;
}
registerPopup('trips', (s, where) => ({ title: where === 'home' ? 'Not far' : COUNTRIES[where][0], icon: where === 'home' ? '🛶' : COUNTRIES[where][1], text: where === 'home' ? 'You can be back by Monday.' : COUNTRIES[where][5], options: Object.entries(TRIPS).filter(([, t]) => (t[2] || 'home') === where).map(([id, t]) => ({ label: t[0], icon: t[1], desc: t[4], fx: [[`About ${fmtMoney(t[3])}`, 'cost'], ...(travelOf(s).seen[id] ? [['You have been']] : [])], act: 'popup_open', args: ['trip_style', id], locked: tripBlocker(s, id) || ((s.used.trips || 0) >= 2 ? 'Two trips a year. Somebody has to water the plants.' : null) })) }));
registerPopup('trip_style', (s, id) => TRIPS[id] && { title: TRIPS[id][0], icon: TRIPS[id][1], text: 'How will you go?', options: Object.entries(TRAVEL_STYLE).map(([k, x]) => ({ label: x[0], icon: x[1], desc: x[4], fx: [[fmtMoney(tripPrice(id, k)), 'cost']], act: 'popup_open', args: ['trip_who', id, k], locked: s.person.money < tripPrice(id, k) ? `Needs ${fmtMoney(tripPrice(id, k))}. You have ${fmtMoney(s.person.money)}.` : null })) });
registerPopup('trip_who', (s, id, k) => { const l = s.people.filter(n => n.alive && n.role !== 'ex' && n.age >= 5).sort((a, b) => b.closeness - a.closeness).slice(0, 5); return { title: 'Who is coming?', icon: '👥', text: 'You pay for both of you.', options: [{ label: 'Nobody. Just you.', icon: '🧍', act: 'trip_go', args: [id, k, null] }].concat(l.map(n => { const c = Math.round(tripPrice(id, k) * 1.7); return { label: esc(n.first), icon: '🧑‍🤝‍🧑', desc: `Your ${roleLabel(n).toLowerCase()}. They will remember it.`, fx: [[fmtMoney(c), 'cost']], act: 'trip_go', args: [id, k, n.id], locked: s.person.money < c ? `Needs ${fmtMoney(c)}.` : null }; })) }; });
registerAct('trip_go', (s, id, k, who) => {
  const t = TRIPS[id];
  if (!t || !TRAVEL_STYLE[k] || tripBlocker(s, id) || (s.used.trips || 0) >= 2) return null;
  const n = who ? s.people.find(x => x.id === who && x.alive) : null;
  const c = Math.round(tripPrice(id, k) * (n ? 1.7 : 1));
  if (s.person.money < c) return null;
  s.person.money -= c;
  s.used.trips = (s.used.trips || 0) + 1;
  return { popup: 'trip_do', args: [id, k, n ? n.id : null] };
});
registerPopup('trip_do', (s, id, k, who) => TRIPS[id] && { title: TRIPS[id][0], icon: TRIPS[id][1], text: `${TRIPS[id][4]} You have a week.`, options: TRIPS[id][5].map((d, i) => ({ label: d[0], act: 'trip_done', args: [id, k, who, i] })), close: null });
POPUP_LEAVE.trip_do = (s, id, k, who) => (TRIPS[id] ? ACTS.trip_done(s, id, k, who, rand(0, TRIPS[id][5].length - 1)) : null); // it is paid for: the week happens
registerAct('trip_done', (s, id, k, who, i) => {
  const t = TRIPS[id];
  const d = t && t[5][i];
  if (!d) return null;
  const tr = travelOf(s);
  const tongue = t[2] ? (tr.tongues[t[2]] || 0) : 0;
  const good = chance(clamp(0.5 + (s.person.stats[d[1]] - 50) / 170 + TRAVEL_STYLE[k][3] + tongue * 0.05, 0.15, 0.95));
  adjust(s, good ? { happiness: 11, stress: -18 } : { happiness: 5, stress: -10 });
  if (good && ['fitness', 'smarts', 'creative'].includes(d[1])) adjust(s, { [d[1]]: 1 });
  const first = !tr.seen[id];
  tr.seen[id] = (tr.seen[id] || 0) + 1;
  if (t[2] && chance(0.5) && tongue < 2) tr.tongues[t[2]] = tongue + 1;
  const n = who ? s.people.find(x => x.id === who && x.alive) : null;
  if (n) { adjustCloseness(n, good ? 13 : 7); if (n.passion !== undefined) n.passion = clamp(n.passion + 9, 0, 100); ensureTalk(n); if (n.memories.length < 8) n.memories.push({ age: s.person.age, text: `that week at ${t[0].split(',')[0].replace(/^(The|the) /, 'the ')}` }); }
  if (first) { tr.souvenirs.push(id); log(s, `You went to ${t[0].replace(/^The /, 'the ')}${n ? `, with ${n.first}` : ''}.`, 'event'); }
  if (chance(0.45)) s.nextPopup = { id: 'trip_twist', args: [rand(0, TRIP_TWISTS.length - 1)] };
  return { ok: good, title: t[0], text: good ? d[2] : d[3] };
});
registerPopup('trip_twist', (s, i) => TRIP_TWISTS[i] && { title: 'And then', icon: '🌦️', text: TRIP_TWISTS[i][0], options: TRIP_TWISTS[i].slice(1).map((c, k) => ({ label: c[0], act: 'twist_do', args: [i, k] })), close: null });
registerAct('twist_do', (s, i, k) => { const c = TRIP_TWISTS[i] && TRIP_TWISTS[i][k + 1]; if (!c) return null; const fx = Object.assign({}, c[1]); if (fx.money) { payOrOwe(s.person, -fx.money); delete fx.money; } adjust(s, fx); return { ok: true, title: c[0], text: c[2] }; });

registerAct('passport', s => { const p = s.person; if (p.age < 16 || p.prison || p.money < 150 || travelOf(s).passport >= s.year) return null; p.money -= 150; travelOf(s).passport = s.year + 10; return { ok: true, text: 'You look like somebody who has been arrested for something small. Everybody does. It lasts ten years.' }; });
registerPopup('tongues', s => ({ title: 'Languages', icon: '🗣️', text: 'Each class helps you there, and one day you may dream in it.', options: Object.entries(COUNTRIES).map(([id, c]) => { const v = travelOf(s).tongues[id] || 0; return { label: `${c[2]}: ${['not a word', 'please and thank you', 'a menu', 'an argument', 'a joke', 'you dream in it'][v]}`, icon: c[1], fx: [['$400', 'cost'], ['Smarts +']], act: 'tongue_learn', args: [id], locked: v >= 5 ? 'There is nothing left but the poetry.' : usedThisYear(s, 'tongue_' + id) ? 'One class a year.' : s.person.age < 10 ? 'From age 10.' : s.person.money < 400 ? 'Needs $400.' : null }; }) }));
registerAct('tongue_learn', (s, id) => { const t = travelOf(s); const v = t.tongues[id] || 0; if (!COUNTRIES[id] || v >= 5 || s.person.age < 10 || s.person.money < 400 || usedThisYear(s, 'tongue_' + id)) return null; markUsed(s, 'tongue_' + id); s.person.money -= 400; const ok = chance(0.45 + s.person.stats.smarts / 180 - v * 0.08); if (ok) t.tongues[id] = v + 1; adjust(s, { smarts: 1 }); return { ok, text: ok ? ['You can say "please", "thank you", and "the bill".', 'You ordered the fish. The fish came.', 'You lost an argument about parking. In another language. You have never been so proud.', 'You made a joke. They laughed before you had finished.', 'You woke up, and the dream was still in it.'][v] : 'You said that you were a small horse. You were told that you had an excellent accent.', stay: true }; });

/* ---------------- Living somewhere else ---------------- */

function moveScore(s, id) {
  const p = s.person;
  const t = travelOf(s);
  return Math.round(clamp((t.tongues[id] || 0) * 9 + Object.keys(TRIPS).filter(k => TRIPS[k][2] === id && t.seen[k]).length * 8 + (p.education.level === 'college' ? 14 : 0) + Math.min(18, p.money / 5000) + (p.job && p.job.level >= 2 ? 12 : 0) - p.law.offenses.length * 14, 0, 100));
}
registerPopup('move', s => {
  const t = travelOf(s);
  if (t.abroad) return { title: `You live in ${COUNTRIES[t.abroad.id][0]}`, icon: COUNTRIES[t.abroad.id][1], text: `${t.abroad.years} year${t.abroad.years === 1 ? '' : 's'} now. ${t.abroad.years >= 5 ? 'You have stopped saying "back home".' : 'You still convert the prices.'}`, options: [{ label: 'Go home', icon: '🏠', desc: 'It will be smaller than you remember.', fx: [['$4,000', 'cost']], act: 'move_do', args: [null], locked: usedThisYear(s, 'move') ? 'You have only just unpacked.' : s.person.money < 4000 ? 'Needs $4,000.' : null }] };
  return { title: 'Live somewhere else', icon: '🧳', text: 'They will want a reason, some money, and a few words of the language.', options: Object.entries(COUNTRIES).map(([id, c]) => { const v = moveScore(s, id); return { label: c[0], icon: c[1], desc: c[5], fx: [[`Pay ${Math.round((c[3] - 1) * 100) >= 0 ? '+' : ''}${Math.round((c[3] - 1) * 100)}%`, c[3] < 1 ? 'down' : ''], [`Costs ${c[4] >= 1 ? '+' : ''}${Math.round((c[4] - 1) * 100)}%`, c[4] > 1 ? 'down' : ''], [`You: ${v} of 45`, v < 45 ? 'down' : '']], act: 'move_do', args: [id], locked: s.person.age < 18 ? 'Needs age 18.' : s.person.prison ? 'Not from in here.' : s.person.law.probation > 0 || s.person.law.case ? 'The court would notice.' : !(t.passport >= s.year) ? 'Needs a passport.' : usedThisYear(s, 'move') ? 'Once a year.' : v < 45 ? 'They said no, very nicely. Learn the language, visit, save.' : s.person.money < 8000 ? 'Needs $8,000.' : null }; }) };
});
registerAct('move_do', (s, id) => {
  const p = s.person;
  const t = travelOf(s);
  const cost = id ? 8000 : 4000;
  if (usedThisYear(s, 'move') || p.money < cost || p.prison || (id ? !COUNTRIES[id] || t.abroad || moveScore(s, id) < 45 || p.age < 18 || !(t.passport >= s.year) : !t.abroad)) return null;
  markUsed(s, 'move');
  p.money -= cost;
  const was = t.abroad ? COUNTRIES[t.abroad.id][3] : 1;
  const now = id ? COUNTRIES[id][3] : 1;
  if (p.job) { const place = pick(EMPLOYERS[CAREERS_BY_ID[p.job.careerId].field]); p.job.raise = (p.job.raise || 1) * now / was; p.job.employer = place; p.job.chief = newChief(); p.job.team = freshTeam(); }
  if (p.housing === 'owned') { p.housing = 'renting'; p.homeId = null; }
  if (p.housing === 'parents') p.housing = 'renting';
  t.abroad = id ? { id, years: 0 } : null;
  for (const n of s.people) if (n.alive && !['partner', 'spouse', 'child'].includes(n.role)) adjustCloseness(n, -6);
  adjust(s, { happiness: 6, stress: 8 });
  log(s, id ? `You moved to ${COUNTRIES[id][0]}.` : 'You came home.', 'milestone');
  return { ok: true, title: id ? COUNTRIES[id][0] : 'Home', text: id ? 'On the first morning you bought bread, by pointing. It was the best bread of your life. You pointed again.' : 'The kitchen was smaller. Your mother\'s cup was on the same hook. You stood there for a bit.' };
});
function abroadCost(s) { const t = s.person.travel; return t && t.abroad ? COUNTRIES[t.abroad.id][4] : 1; }

registerSystem({
  id: 'travel', order: 58,
  init: ensureTravel, migrate: ensureTravel,
  heir(oldS, ns) { ns.person.travel = null; ensureTravel(ns); const t = travelOf(oldS); if (t.abroad && ns.person.age < 30) { ns.person.travel.abroad = Object.assign({}, t.abroad); ns.person.travel.tongues[t.abroad.id] = 5; } ns.person.travel.passport = ns.person.age >= 18 && chance(0.6) ? ns.year + rand(1, 9) : null; },
  year(s) {
    const t = travelOf(s);
    if (!t.abroad) return;
    t.abroad.years++;
    const id = t.abroad.id;
    if ((t.tongues[id] || 0) < 5 && chance(0.6)) t.tongues[id] = (t.tongues[id] || 0) + 1;
    for (const n of s.people) if (n.alive && ['friend', 'sibling', 'mother', 'father'].includes(n.role) && chance(0.5)) adjustCloseness(n, -1);
    if (t.abroad.years === 5) { log(s, `You became a citizen of ${COUNTRIES[id][0]}. There was a song. You knew most of it.`, 'milestone'); adjust(s, { happiness: 9 }); }
    else if (chance(0.25)) log(s, pick([`Somebody in ${COUNTRIES[id][0]} asked you the way, and you knew.`, 'A parcel came from home. It had the good biscuits in it, and a jumper.', `You explained ${COUNTRIES[id][0]} to a tourist, wrongly, with great confidence.`]), 'event');
  }
});

function renderTravel() {
  const t = travelOf(G);
  const p = G.person;
  const been = Object.keys(t.seen).length;
  return `<div class="card"><h2>${t.abroad ? `You live in ${COUNTRIES[t.abroad.id][0]}` : 'Going away'}</h2>${kvRow('Passport', t.passport >= G.year ? `Until ${t.passport}` : 'None')}${kvRow('Places you have been', `${been} of ${Object.keys(TRIPS).length}`)}${kvRow('Trips this year', `${G.used.trips || 0} of 2`)}
      <div class="opts" style="margin-top:10px">${t.passport >= G.year ? '' : optionButton({ label: 'Get a passport', icon: '🛂', fx: [['$150', 'cost']], act: 'passport', args: [], locked: p.age < 16 ? 'From age 16.' : p.prison ? 'Not from in here.' : p.money < 150 ? 'Needs $150.' : null })}${optionButton({ label: 'Languages', icon: '🗣️', desc: Object.values(t.tongues).filter(v => v >= 2).length ? `You can get by in ${Object.values(t.tongues).filter(v => v >= 2).length}.` : 'You can say "taxi" in all of them.', act: 'popup_open', args: ['tongues'] })}${optionButton({ label: t.abroad ? 'Go home' : 'Live somewhere else', icon: '🧳', desc: t.abroad ? '' : 'Different pay, different prices, different you.', act: 'popup_open', args: ['move'] })}</div></div>
    <div class="tiles">${[['home', 'Not far', '🛶']].concat(Object.entries(COUNTRIES).map(([id, c]) => [id, c[0], c[1]])).map(([id, l, i]) => `<button class="tile" ${actAttr('popup_open', 'trips', id)}>${px(i, 'lg')}${l}<small>${Object.keys(TRIPS).filter(k => (TRIPS[k][2] || 'home') === id && t.seen[k]).length}/${Object.keys(TRIPS).filter(k => (TRIPS[k][2] || 'home') === id).length}</small></button>`).join('')}</div>
    ${t.souvenirs.length ? `<div class="card" style="margin-top:14px"><h2>On the shelf</h2><div class="chip-row">${t.souvenirs.map(id => `<span class="pill">${px(TRIPS[id][1])}${TRIPS[id][0].split(',')[0]}</span>`).join('')}</div></div>` : ''}`;
}
registerTab({ id: 'travel', label: 'Travel', order: 59, show: s => s.person.age >= 16, render: () => renderTravel() });
