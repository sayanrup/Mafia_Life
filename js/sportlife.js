/* ============================================================
   SECOND CHANCE - sport as a job: contracts, transfers, the table

   person.sport also has:
     bond   : how you stand with the club or your team, 0-100
     agent  : true if somebody does the talking, for 8%
     market : offers you went looking for, same shape as sport.offer
     seen   : the last moments you were given, so they do not repeat
     table  : { pos, of, pts, rows } from the last season
   SPORT_SHARED moments suit every sport; with the ones in sport.js each
   sport has at least twenty.
   ============================================================ */

const SPORT_SHARED = [
  ['Your boot, or your glove, or your shoe, has split. There is no other one.', ['Tape', 'smarts', 'It held. You have kept it. It is mostly tape.', 'It did not hold. It went further than you did.'], ['Borrow one, two sizes up', 'happiness', 'You flapped. You were magnificent.', 'You flapped.'], ['Do without', 'fitness', 'They have written a song about that foot.', 'It hurt, from the beginning.']],
  ['They have booed you since you came out. All of them. You can hear one voice above the rest. It is quite a good voice.', ['Smile at the good voice', 'looks', 'He stopped. Then he clapped, once, by mistake.', 'He got better.'], ['Use it', 'skill', 'It was the best you have ever been. It went very quiet.', 'You heard every word.'], ['Hum', 'happiness', 'You hummed until you could not hear them.', 'You were humming their song.']],
  ['Your old coach is in the stand. The first one. He has brought a flask.', ['Do it the way he taught you', 'karma', 'He nodded. It took him twenty years, but he nodded.', 'He looked into the flask.'], ['Show him what you have learnt since', 'skill', 'He stood up. He spilt the flask.', 'He put his coat on.'], ['Do not look', 'smarts', 'You looked afterwards. He was asleep, with a smile on.', 'You thought about not looking, all the way through.']],
  ['It has snowed. They have swept it. They have not swept it well.', ['Small steps', 'smarts', 'You were the only one still standing up.', 'You took a small step. You travelled a long way.'], ['Enjoy it', 'happiness', 'For one afternoon you were nine.', 'You enjoyed it until you landed.'], ['Exactly as usual', 'skill', 'The snow had not been told who you were. It has now.', 'The snow won.']],
  ['There is a rumour that you are leaving. You are not leaving. It is on a bedsheet, over the bridge.', ['Say that it is not true', 'karma', 'They have changed the bedsheet. It is spelt better.', 'Nobody believes anybody who says that it is not true.'], ['Say nothing, and win', 'skill', 'You pointed at the bedsheet, and then at the ground. They sang all the way home.', 'You said nothing, and lost. That was taken as an answer.'], ['Start another rumour', 'crime', 'They are talking about somebody\'s hair now.', 'It was traced to you in an hour.']],
  ['You have a cold. It is the sort where your head is somewhere else, in a bucket.', ['Do not tell them', 'fitness', 'You do not remember it. Apparently you were wonderful.', 'You sneezed at the worst possible moment.'], ['Tell them', 'smarts', 'They used you for the last ten minutes. It was enough.', 'They sent you home. You heard it on the radio, in bed.'], ['Soup', 'happiness', 'It was the soup. You have it before every one now.', 'It was too much soup.']],
  ['The one who was going to look after you today has forgotten to come. There is a boy, instead. He is fifteen, and has a bucket.', ['Trust the boy', 'karma', 'He was a genius with that bucket. He runs the place now.', 'He is good with buckets. It was not a day for buckets.'], ['Do it yourself', 'smarts', 'You did all of it, and then you won.', 'You could not reach.'], ['Shout until somebody comes', 'looks', 'Somebody came, running, in a suit.', 'Everybody came. It was on television.']],
  ['You have made a mistake. A very large one. It has been shown eleven times on the big screen.', ['Laugh', 'happiness', 'So they laughed with you, and it was over.', 'You laughed. Nobody else had started.'], ['Forget it', 'smarts', 'You put it in a box, and put the box down. The next one was perfect.', 'It was in the box. You kept opening the box.'], ['Take it back', 'skill', 'Ten minutes later you did the opposite of it. They showed that twelve times.', 'You tried to take it back. You made another one.']],
  ['A child has run out. In pyjamas. She would like you to have a drawing.', ['Stop, and look at it properly', 'karma', 'It is of you, with eleven fingers. Everybody waited. The whole place went soft, and so did the other side.', 'You lost your rhythm. You have the drawing.'], ['Put it in your sock', 'happiness', 'You won with it in your sock.', 'It fell out. A linesman has it.'], ['Point her at her mother', 'smarts', 'She went. She waved. You waved.', 'It was not her mother.']],
  ['They have found your weakness. They have written it on a board. You saw the board.', ['Do the other thing', 'smarts', 'They looked at the board, and at you, and at the board.', 'You are not very good at the other thing. That was on the board as well.'], ['Do it better', 'skill', 'It is not your weakness any more. They have wiped the board.', 'They had underlined it.'], ['Change the board', 'crime', 'It says "his left ear" now. They spent an hour on your left ear.', 'There is a photograph of you, with a pen.']],
  ['The lights have gone out. All of them. You are all standing there, in the dark, breathing.', ['Tell a joke', 'looks', 'Forty thousand people laughed, in the dark. When the lights came on you had already won.', 'It was a long one. The lights came on in the middle.'], ['Stay warm', 'fitness', 'You were the only one who had kept moving.', 'You ran into somebody. It was the referee.'], ['Listen', 'creative', 'You could hear all of it: the flags, the river, somebody eating. You played like that for the rest of the night.', 'You heard somebody say that you looked tired.']],
  ['You have not slept. There was a party, or a baby, or a dog. It does not matter which.', ['Coffee', 'happiness', 'Six of them. You vibrated to victory.', 'Six of them. You vibrated.'], ['One thing at a time', 'smarts', 'You only did the easy things. It turned out that the easy things were enough.', 'You missed the easy things.'], ['Hit it as hard as you can', 'fitness', 'It is still going.', 'So are you.']],
  ['They have changed the rules. It was in a letter. You have not read the letter.', ['Read it now, quickly', 'smarts', 'Page four! Nobody else had got to page four.', 'It is a different letter. It is about parking.'], ['Watch what the others do', 'crime', 'They did not know either. You all made it up. It was wonderful.', 'They were watching you.'], ['Carry on as before', 'skill', 'You were good enough that it did not matter.', 'It mattered.']],
  ['{c} has asked you, quietly, whether you would not try too hard today. {c} owes somebody some money.', ['"No"', 'karma', 'You lent {c} the money. {c} has never forgotten it, and nor has the other side.', '{c} did not try too hard either.'], ['Pretend that you did not hear', 'smarts', 'You played as if you had not heard. So did {c}, in the end.', 'You kept hearing it.'], ['Tell the coach', 'looks', 'It was dealt with, with the door shut. {c} thanked you, a year later.', 'Everybody has stopped talking when you come in.']],
  ['The great one is retiring. It is their last time. It is against you. Everybody is crying already.', ['Give everything', 'skill', '"Thank you," they said, at the end. "Nobody else tried."', 'They beat you, one last time, and winked.'], ['Let them have one', 'karma', 'Everybody knew. Nobody has ever said so. It is the thing that people like best about you.', 'They noticed. They were not pleased.'], ['Ask for the shirt first', 'happiness', 'You wore it under yours.', 'They had promised it to a boy with a sign.']],
  ['It is the last day. You have to win, and somebody else, a long way away, has to lose.', ['Do not ask the score', 'smarts', 'You found out from the noise.', 'You found out from the silence.'], ['Ask', 'happiness', 'They were losing. You had wings.', 'They were winning. You had boots.'], ['Do your part, twice over', 'fitness', 'You did it. Then you all stood round one small radio, holding hands.', 'You ran until there was nothing left, and there was nothing left.']]
];
for (const k of Object.keys(SPORT_MOMENTS)) SPORT_MOMENTS[k].push(...SPORT_SHARED);
// Three that you have not had lately.
function newMoments(x) {
  const n = SPORT_MOMENTS[SPORTS[x.id][3]].length;
  const all = Array.from({ length: n }, (_, i) => i).filter(i => !(x.seen || []).includes(i)).sort(() => Math.random() - 0.5);
  const order = all.slice(0, 3);
  x.seen = (x.seen || []).concat(order).slice(-Math.min(12, n - 4));
  return order;
}

/* ---------------- Where you finished ---------------- */

const nth = n => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'}`;
// r is how the season went: 0 champions .. 3 bad.
function finishTable(s, x, r) {
  const team = isTeam(x);
  const of = team ? (x.id === 'basketball' ? 16 : 20) : x.id === 'racing' ? 22 : [60, 40, 30, 24, 16][x.tier];
  const cut = [1, Math.round(of * 0.25), Math.round(of * 0.68), of];
  const pos = r === 0 ? 1 : rand(cut[r - 1] + 1, cut[r]);
  const top = team ? rand(76, 92) : rand(280, 420);
  const step = top / of * 0.72;
  const me = x.club || `${s.person.first} ${s.person.last}`;
  const names = new Set([me]);
  const other = () => { for (let i = 0; i < 30; i++) { const n = team ? newClub(x.id, x.tier) : `${firstNameFor(pick(['male', 'female']))} ${pick(LAST_NAMES)}`; if (!names.has(n)) { names.add(n); return n; } } return `Number ${names.size + 1}`; };
  // The top three, and the ones around you.
  const want = [...new Set([1, 2, 3, pos - 1, pos, pos + 1, of].filter(n => n >= 1 && n <= of))].sort((a, b) => a - b);
  const pts = n => Math.max(3, Math.round(top - (n - 1) * step - (n > 1 ? 1 : 0)));
  x.table = { pos, of, pts: pts(pos), rows: want.map(n => [n, n === pos ? me : other(), pts(n)]) };
  return pos;
}
registerPopup('sport_table', s => {
  const x = sportOf(s);
  const t = x && x.table;
  if (!t) return null;
  let last = 0;
  return { title: `${nth(t.pos)} of ${t.of}`, icon: '📊', text: `${SPORTS[x.id][8][x.tier]}, last season.`, html: `<div class="league">${t.rows.map(q => { const gap = q[0] > last + 1 ? '<div class="gap">&middot;&middot;&middot;</div>' : ''; last = q[0]; return `${gap}<div class="${q[0] === t.pos ? 'me' : ''}"><b>${q[0]}</b><span>${esc(q[1])}</span><i>${q[2]}</i></div>`; }).join('')}</div>` };
});

/* ---------------- Talking about money ---------------- */

const topPay = x => TIER_PAY[x.tier] * SPORTS[x.id][7] * 2.2;
const sportBase = s => { const x = sportOf(s); return !x || x.role !== 'player' ? 'You have stopped.' : s.person.prison ? 'You are inside.' : null; };
function talkBlock(s, k) {
  const x = sportOf(s);
  const b = sportBase(s);
  if (b) return b;
  if (k === 'agent') return x.tier < 1 ? 'Nobody would pay to talk about you yet.' : null;
  if (x.tier < 1) return 'You play for oranges.';
  if (usedThisYear(s, 'sp_' + k)) return 'Done this year.';
  if (k === 'raise') return x.pay >= topPay(x) ? 'It is as much as anybody gets, at this level.' : null;
  if (k === 'longer') return !isTeam(x) ? 'You work for yourself.' : x.left >= 5 ? 'You have five years already.' : null;
  if (k === 'move') return !isTeam(x) ? 'You go where the tournament is.' : x.out ? 'Nobody buys somebody in plaster.' : null;
  if (k === 'loan') return !isTeam(x) ? 'You work for yourself.' : s.person.age > 23 ? 'It is for the young ones.' : x.tier < 2 ? 'You are already somewhere small.' : x.out ? 'You are injured.' : null;
  return null;
}
const RAISE_LINES = [['Your numbers', 'smarts', 'You had them on one sheet of paper. He turned it over, to see if there was a catch.', '"I have numbers as well," he said.'], ['The people who sing your name', 'fans', 'You opened the window. They were singing it.', 'You opened the window. It was a van, reversing.'], ['Say that you have a family', 'karma', 'He has a family too. He showed you a photograph. It took an hour, and it worked.', '"We are all a family here," he said. It was not good news.']];
registerPopup('sport_raise', s => { const x = sportOf(s); return x ? { title: isTeam(x) ? 'Ask for a raise' : 'Ask your sponsor for more', icon: '💵', text: `${fmtMoney(x.pay)} a year now. What will you say?`, options: RAISE_LINES.map((q, i) => ({ label: q[0], fx: [[q[1] === 'fans' ? `Fans ${Math.round(x.fans)}` : cap(q[1])]], act: 'sport_raise_do', args: [i], locked: talkBlock(s, 'raise') })) } : null; });
registerAct('sport_raise_do', (s, i) => {
  const x = sportOf(s);
  const q = RAISE_LINES[i];
  if (!q || talkBlock(s, 'raise')) return null;
  markUsed(s, 'sp_raise');
  const v = (q[1] === 'fans' ? x.fans + 22 : s.person.stats[q[1]]) * 0.5 + x.form * 0.3 + x.bond * 0.2 + (x.agent ? 10 : 0);
  if (statCheck(v, 52, q[1] === 'fans' ? 'looks' : q[1])) { const up = rand(10, 22); x.pay = Math.round(Math.min(topPay(x), x.pay * (1 + up / 100))); adjust(s, { happiness: 6 }); log(s, `A better contract: ${fmtMoney(x.pay)} a year.`, 'sport'); return { ok: true, title: `+${up}%`, text: `${q[2]} ${fmtMoney(x.pay)} a year.` }; }
  x.bond = clamp(x.bond - 9, 0, 100);
  return { ok: false, title: 'Not this year', text: q[3] };
});
registerAct('sport_longer', s => {
  const x = sportOf(s);
  if (talkBlock(s, 'longer')) return null;
  markUsed(s, 'sp_longer');
  const odds = 0.35 + x.bond / 220 + (x.skill - TIER_NEED[x.tier]) / 60 + (x.agent ? 0.08 : 0) - Math.max(0, s.person.age - 30) * 0.05;
  if (!chance(clamp(odds, 0.05, 0.95))) return { ok: false, title: 'We will see', text: '"Let us talk in the summer," he said. He looked at your knees when he said it.' };
  const y = rand(2, 3); x.left = Math.min(6, x.left + y); x.bond = clamp(x.bond + 8, 0, 100);
  return { ok: true, title: `${y} more years`, text: `You held up the shirt again. It was the same shirt. ${x.left} years, now, with ${x.club}.` };
});
registerAct('sport_agent', s => { const x = sportOf(s); if (talkBlock(s, 'agent')) return null; x.agent = !x.agent; return { ok: true, title: x.agent ? 'An agent' : 'On your own', text: x.agent ? 'She has two telephones, and was on both of them. "I love you already," she said, to one of them. She takes 8%.' : 'You rang to tell her. She was on the other line, talking about somebody taller.' }; });
registerAct('sport_loan', s => {
  const x = sportOf(s);
  if (talkBlock(s, 'loan')) return null;
  markUsed(s, 'sp_loan');
  const g = Math.min(Math.max(0, capOf(x) - x.skill), rand(2, 4));
  x.skill = clamp(x.skill + g, 0, 100); x.form = clamp(x.form + 12, 0, 100); x.fans = clamp(x.fans - 2, 0, 100);
  return { ok: true, title: 'A year away', text: `They sent you to a small place, by the sea. You played every single week, in the wind. Skill +${Math.round(g * 10) / 10}.` };
});
// Ask to leave: up to three clubs, one of them perhaps bigger.
registerAct('sport_move', s => {
  const x = sportOf(s);
  if (talkBlock(s, 'move')) return null;
  markUsed(s, 'sp_move');
  const keep = x.offer;
  const l = [];
  const tries = x.agent ? 4 : 3;
  for (let i = 0; i < tries && l.length < 3; i++) {
    const t = i === 0 && x.tier < 4 && x.skill >= TIER_NEED[x.tier + 1] - 5 ? x.tier + 1 : i === 2 && x.tier > 1 ? x.tier - (chance(0.4) ? 1 : 0) : x.tier;
    if (!chance(clamp(0.2 + (x.skill - TIER_NEED[t]) / 40 + x.form / 500 + (x.agent ? 0.12 : 0) - Math.max(0, s.person.age - 31) * 0.06, 0.05, 0.95))) continue;
    x.offer = null; makeOffer(s, t);
    if (t < x.tier) x.offer.pay = Math.round(x.offer.pay * 1.5);
    l.push(x.offer);
  }
  x.offer = keep;
  x.market = l;
  x.bond = clamp(x.bond - (l.length ? 12 : 18), 0, 100);
  if (!l.length) return { ok: false, title: 'Nobody rang', text: 'You asked to leave, and nobody rang. You had to go in on Monday. They had saved you your usual peg. That was worse.' };
  log(s, `You asked to leave ${x.club}. ${l.length} club${l.length > 1 ? 's' : ''} rang.`, 'sport');
  return { popup: 'sport_market' };
});
registerPopup('sport_market', s => { const x = sportOf(s); return x && x.market && x.market.length ? { title: 'Who rang', icon: '📞', text: `You are with ${esc(x.club)}, on ${fmtMoney(x.pay)}.`, options: x.market.map((o, i) => ({ label: esc(o.club), icon: '✍️', desc: SPORTS[x.id][8][o.tier] + '.', fx: [[`${fmtMoney(o.pay)} a year`], [`${o.years} years`], ...(o.tier > x.tier ? [['A step up']] : o.tier < x.tier ? [['A step down', 'down']] : [])], act: 'sport_pick', args: [i] })), close: 'Stay, and say sorry' } : null; });
registerAct('sport_pick', (s, i) => { const x = sportOf(s); const o = x && x.market && x.market[i]; if (!o || sportBase(s)) return null; const fee = Math.round(o.pay * rand(2, 6)); x.market = []; x.offer = null; signSport(s, o); x.bond = 55; const cut = Math.round(fee * 0.03); s.person.money += cut; return { ok: true, title: o.club, text: `${fmtMoney(fee)}, they paid for you. It was read out on the radio, between a flood and a cake. ${fmtMoney(cut)} of it was yours.` }; });

/* ---------------- One of each ----------------
   A full-time job or a contract, one part-time job, one hustle at a time. */

const activeHustle = s => s.person.hustles.list.find(h => !h.paused) || null;
function onlyHustle(s, id) {
  for (const h of s.person.hustles.list) if (h.id !== id && !h.paused) { h.paused = true; log(s, `You put ${HUSTLES_BY_ID[h.id].name.toLowerCase()} on hold.`, 'career'); }
}

/* ---------------- Studying with a job ---------------- */

const NO_ONLINE = ['med_school', 'dental_school', 'vet_school'];
const worksFull = s => !!(s.person.job && !s.person.job.partTime) || isPro(s);
registerPopup('study_how', (s, act, args, id) => ({ title: 'You have a full-time job', icon: '🎒', text: isPro(s) && !s.person.job ? 'The club would like to know how you are going to do both.' : `${cap(s.person.job ? s.person.job.employer : 'They')} would like to know how you are going to do both. In the daytime, you cannot.`, options: [
  { label: 'Night classes', icon: '🌙', desc: 'Keep the job. It takes a year longer, and you will be tired.', fx: [['One year longer', 'down'], ['Stress', 'down']], act, args: args.concat('night') },
  { label: 'Online', icon: '💻', desc: 'Keep the job. In slippers. People take it a little less seriously.', fx: [['Marks a little lower', 'down']], act, args: args.concat('online'), locked: NO_ONLINE.includes(id) ? 'Nobody should learn that in slippers.' : null },
  { label: isPro(s) && !s.person.job ? 'Give up the contract, and go in the daytime' : 'Resign, and go in the daytime', icon: '🚪', act, args: args.concat('quit') }], close: 'Not now' }));
function studyMode(s, mode) {
  const p = s.person;
  const e = p.education;
  if (mode === 'quit') { if (p.job) endJob(s, 'went back to study'); if (isPro(s)) leaveSport(s, 'stop'); return; }
  if (mode !== 'night' && mode !== 'online') return;
  e.evening = true; e.mode = mode;
  if (mode === 'night') e.courseYears += 1; else e.grades = clamp(e.grades - 5, 20, 95);
}
// A day student who has been offered a real job.
registerPopup('study_switch', s => { const e = s.person.education; return e.enrolled === 'college' && !e.evening ? { title: 'Change how you study', icon: '🔁', text: 'A full-time job and daytime classes do not fit into one day.', options: [{ label: 'Night classes', icon: '🌙', desc: 'One year longer. You may work full time.', act: 'study_change', args: ['night'] }, { label: 'Online', icon: '💻', desc: 'Marks a little lower. You may work full time.', act: 'study_change', args: ['online'], locked: NO_ONLINE.includes(e.program) ? 'Nobody should learn that in slippers.' : null }] } : null; });
registerAct('study_change', (s, m) => { const e = s.person.education; if (e.enrolled !== 'college' || e.evening || !['night', 'online'].includes(m) || (m === 'online' && NO_ONLINE.includes(e.program))) return null; studyMode(s, m); return { ok: true, title: m === 'night' ? 'Night classes' : 'Online', text: m === 'night' ? 'There are eleven of you, and one radiator. Everybody has come from work. It is the best class that you have ever been in.' : 'Your professor is a small square. Behind her there is a cat, and the cat has views.' }; });

registerSystem({
  id: 'sportlife', order: 22.5,
  init() {}, heir() {},
  migrate(s) {
    const x = s.person.sport;
    if (x) { if (x.bond === undefined) x.bond = 55; x.market = x.market || []; if (x.play && x.play.order.some(i => !SPORT_MOMENTS[SPORTS[x.id][3]][i])) x.play = null; }
    // Old saves with several hustles: the biggest one carries on.
    const on = s.person.hustles ? s.person.hustles.list.filter(h => !h.paused).sort((a, b) => b.crowd - a.crowd) : [];
    if (on.length > 1) onlyHustle(s, on[0].id);
    if (s.person.gigs && s.person.gigs.length > MAX_GIGS) s.person.gigs = s.person.gigs.slice(0, MAX_GIGS);
  },
  year(s) { const x = s.person.sport; if (!x) return; if (x.bond === undefined) x.bond = 55; x.bond = clamp(Math.round(x.bond + (55 - x.bond) * 0.2 + (x.form - 50) / 12), 0, 100); x.market = []; }
});
function renderSportTalks(x) {
  const o = (k, label, icon, desc, act, args) => optionButton({ label, icon, desc, act, args, locked: talkBlock(G, k) });
  return `<div class="card"><h2>${isTeam(x) ? 'Your contract' : 'Your money'}</h2>${isTeam(x) && x.tier ? statBar('The club likes you', x.bond === undefined ? 55 : x.bond) : ''}<div class="opts">${o('raise', isTeam(x) ? 'Ask for a raise' : 'Ask your sponsor for more', '💵', 'Pick your argument.', 'popup_open', ['sport_raise'])}${isTeam(x) ? o('longer', 'Ask for a longer contract', '📝', 'Two or three more years.', 'sport_longer') + o('move', 'Ask to be transferred', '✈️', 'See who rings. Your club will not like it.', 'sport_move') + (x.market && x.market.length ? optionButton({ label: `${x.market.length} club${x.market.length > 1 ? 's' : ''} rang`, icon: '📞', act: 'popup_open', args: ['sport_market'] }) : '') + (G.person.age <= 23 ? o('loan', 'Go on loan for a year', '🌊', 'Somewhere small, where you would play every week.', 'sport_loan') : '') : ''}${o('agent', x.agent ? 'Let your agent go' : 'Get an agent', '🕶️', x.agent ? 'She takes 8%.' : 'Better talks and more offers, for 8%.', 'sport_agent')}</div></div>`;
}
