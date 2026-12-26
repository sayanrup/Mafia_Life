/* ============================================================
   SECOND CHANCE - Work, Boardroom: your listed companies

   Seven seats. 49% or more of the shares is four of them, and control:
   you set the direction and take the yearly decision. With fewer you
   only vote, and the board's own chief executive runs the place.

   business b.dir   : growth | stable | dividend      the direction
            b.board : { chief: { first, last, skill }, others: [{ id, name, lean, like }],
                        ask: null | { id }, news: [{ age, text }] }
   Shares can be bought here, up to 49%.
   ============================================================ */

const SEATS = 7;
const CONTROL_AT = 49;
const seatsAt = own => (own >= CONTROL_AT ? 4 : own >= 35 ? 3 : own >= 20 ? 2 : own >= 5 ? 1 : 0);
const mySeats = b => (b.listed ? seatsAt(b.own) : SEATS);
const controls = b => !b.listed || b.own >= CONTROL_AT;
const boardRuns = b => !!b && b.listed && !controls(b);
const seatWords = b => `${mySeats(b)} of ${SEATS} seats`;

// w: what each effect is worth to somebody who wants this.
const DIRECTIONS = {
  growth: { label: 'Growth', icon: '🚀', keep: 100, vision: 'growth', desc: 'Everything goes back in. No dividends. Sales grow every year.', fx: [['Sales for good +2%'], ['Dividends: none', 'down']], w: Object.assign({ mood: 0.3 }, VISIONS.growth.w) },
  stable: { label: 'Stable', icon: '⚓', keep: 50, vision: 'steady', desc: 'Half is kept, half is paid out. Quality and staff come first.', fx: [['Quality +3'], ['Morale +3'], ['Dividends: half of the profit']], w: Object.assign({ mood: 0.6 }, VISIONS.steady.w) },
  dividend: { label: 'Dividend heavy', icon: '💵', keep: 10, vision: 'steady', desc: 'Nine tenths of the profit is paid out. The owners love it. The roof does not.', fx: [['Dividends: 90% of the profit'], ['The market likes it'], ['Quality -2', 'down']], w: { s: 1.2, b: 1.5, f: 0.3, q: 0.3, m: 0.2, c: -3, cash: 1, bank: 1.6, karma: 0.1, worker: 0, mood: 1.2 } }
};
const dirOf = b => (DIRECTIONS[b.dir] ? b.dir : 'stable');
function newDirector() { const g = pick(['male', 'female']); return { id: uid('dr'), name: `${firstNameFor(g)} ${pick(LAST_NAMES)}`, lean: pick(Object.keys(DIRECTIONS)), like: rand(35, 65) }; }
function boardOf(b) {
  if (!b.board) { const g = pick(['male', 'female']); b.board = { chief: { first: firstNameFor(g), last: pick(LAST_NAMES), skill: rand(55, 85) }, others: [], ask: null, news: [] }; }
  if (!b.dir) b.dir = 'stable';
  const o = b.board.others;
  while (o.length < SEATS - mySeats(b)) o.push(newDirector());
  // When you gain a seat, the one who likes you least goes home.
  while (o.length > SEATS - mySeats(b)) o.splice(o.indexOf(o.slice().sort((x, y) => x.like - y.like)[0]), 1);
  return b.board;
}
const listedOf = s => s.person.biz.filter(b => b.listed);
function boardNews(s, b, text) { const n = boardOf(b).news; n.unshift({ age: s.person.age, text }); if (n.length > 8) n.pop(); }

/* ---------------- The yearly decision ----------------
   [id, title, text, [label, chance, effects if well, if badly, text well, text badly] ...]
   effects as in js/bizteam.js, plus mood: how the market feels. */
const MOTIONS = [
  ['rival', 'Buy the rival', 'Your oldest rival is for sale. It is bigger than you remember, and it needs new windows.', ['Buy it', 0.6, { b: 6, bank: -14, mood: 4 }, { bank: -18, m: -6, mood: -8 }, 'You own both sides of the street now.', 'It needed more than windows.'], ['Buy only the good part', 0.8, { b: 3, bank: -6 }, { bank: -7 }, 'It was the kitchen. It was always the kitchen.', 'The good part has left.'], ['Let somebody else', 1, { bank: 1 }, {}, 'You sent them flowers, and kept the money.', '']],
  ['abroad', 'Another country', 'There is a folder. On the front there is a flag.', ['Go, and go big', 0.5, { b: 7, f: 5, bank: -13, mood: 5 }, { bank: -16, mood: -10 }, 'They queue there. They queue very politely.', 'They did not want one. Nobody had asked them.'], ['Open one, and see', 0.75, { b: 3, bank: -5 }, { bank: -5, mood: -2 }, 'It is small, and it is full.', 'It is small, and it is empty.'], ['Stay at home', 1, { q: 3, m: 2 }, {}, 'You painted the head office instead.', '']],
  ['jobs', 'The list', 'The consultants have made a list. It is a list of people.', ['Follow the list', 0.7, { c: -7, m: -16, mood: 7, karma: -6 }, { c: -4, m: -20, q: -6, mood: -3, karma: -6 }, 'The shares went up by lunch. The canteen was quiet.', 'One of them knew how it all worked.'], ['Do it slowly, with nobody pushed', 0.85, { c: -3, m: -3 }, { c: -1, m: -5 }, 'They left one by one, with cake.', 'The wrong ones left.'], ['Send the consultants home', 1, { m: 9, karma: 5, mood: -4 }, {}, 'Everybody stood up when you walked in. It was awkward, and lovely.', '']],
  ['chiefpay', 'What the top is paid', 'The chief executive would like to be paid what other chief executives are paid. So would everybody.', ['Pay it', 0.6, { q: 5, s: 6, bank: -4, m: -5 }, { bank: -4, m: -8, mood: -4 }, 'It has been the best year of anybody\'s career.', 'There is a boat now. It has the company\'s name on it.'], ['Pay in shares', 0.75, { q: 4, s: 4, mood: 3 }, { mood: -2 }, 'They watch the price all day. So the price is good.', 'They watch the price all day. That is all they do.'], ['No', 0.8, { bank: 1, m: 4, mood: 1 }, { q: -5, mood: -4 }, 'There was a silence, and then some work.', 'There was a letter, on thick paper.']],
  ['invent', 'The locked room', 'They have been in there for two years. They would like two more.', ['Two more', 0.5, { b: 9, f: 8, bank: -8, mood: 6 }, { bank: -9, mood: -6 }, 'The door opened. Everybody went "oh".', 'It is a slightly better lid.'], ['One more, and show us', 0.7, { b: 4, bank: -4 }, { bank: -4 }, 'It half works. The half is wonderful.', 'It half works.'], ['Close the room', 1, { bank: 2, m: -5, mood: 1 }, {}, 'One of them took the thing home in a bag.', '']],
  ['green', 'The chimney', 'It is a good chimney. It is also in every photograph of the river.', ['Clean all of it', 0.8, { f: 9, q: 3, bank: -9, karma: 8, mood: 2 }, { bank: -11, karma: 6, mood: -3 }, 'There are otters.', 'It cost double. There are no otters yet.'], ['Clean the part people can see', 0.6, { f: 4, bank: -3, karma: -2 }, { f: -9, mood: -7, karma: -3 }, 'Nobody looked behind it.', 'Somebody looked behind it, with a drone.'], ['It meets the rules', 1, { mood: 1, karma: -4 }, {}, 'It does. They are quite old rules.', '']],
  ['office', 'A new head office', 'The architect has made a small one, out of paper. It is shaped like a leaf.', ['Build the leaf', 0.55, { f: 7, m: 8, bank: -12, mood: 2 }, { bank: -17, mood: -8 }, 'People get married in the lobby.', 'It leaks. Like a leaf.'], ['Rent three floors', 0.9, { m: 3, bank: -3 }, { bank: -4 }, 'You can see the old one from the window.', 'The lift is slow.'], ['Sell this one and work from home', 0.65, { c: -5, bank: 5, m: -2, mood: 3 }, { c: -3, bank: 4, q: -6 }, 'Everybody has a cat in meetings now.', 'Nobody has seen accounts since May.']],
  ['debt', 'Cheap money', 'The bank is nearly giving it away.', ['Take a great deal of it', 0.55, { b: 6, bank: 10, c: 3, mood: 2 }, { bank: 6, c: 6, mood: -9 }, 'You built with it while it was cheap.', 'It is not cheap any more.'], ['A little', 0.85, { bank: 5, c: 1 }, { bank: 4, c: 2 }, 'It did what it was for.', 'It went on biscuits.'], ['Owe nobody anything', 1, { c: -1, mood: 1 }, {}, 'The bank has stopped sending the calendar.', '']],
  ['price', 'What we charge', 'Everybody else has put it up. They are all looking at you.', ['Put it up', 0.65, { s: 11, f: -4, bank: 4, mood: 4 }, { s: -8, f: -9, mood: -5 }, 'Nobody noticed. It is a little sad.', 'Everybody noticed.'], ['Hold it, and say so', 0.8, { f: 9, s: 5 }, { bank: -3 }, 'They put you on the front page, smiling.', 'Nobody read it.'], ['Bring it down', 0.55, { b: 5, f: 6, bank: -4, mood: -2 }, { bank: -7, mood: -6 }, 'The others have had to follow. They are furious.', 'You sold more of them, at a loss.']],
  ['activist', 'A letter from an owner', 'He owns two in every hundred. He has written nine pages, and underlined seven of them.', ['Give him what he wants', 0.6, { bank: -8, mood: 12 }, { bank: -9, q: -5, mood: 2 }, 'He has gone. He sold on the Thursday, at the top.', 'He has written again.'], ['Meet him for lunch', 0.7, { mood: 5, q: 2 }, { mood: -4 }, 'Two of the nine pages were right.', 'He brought the nine pages.'], ['Write ten pages back', 0.5, { mood: 6, f: 4 }, { mood: -9 }, 'People have framed page six.', 'He has bought another three in every hundred.']],
  ['split', 'What to do with a good year', 'There is money left over. It happens. Everybody has an idea.', ['Pay the owners', 1, { bank: -9, mood: 10 }, {}, 'A man in Leeds has written to say that it paid for his roof.', ''], ['Pay the staff', 1, { bank: -6, m: 15, q: 4, karma: 6 }, {}, 'Somebody from the warehouse cried, and denied it.', ''], ['Keep it for the rain', 1, { bank: 3, mood: -3 }, {}, 'It has not rained. You have an umbrella the size of a field.', '']],
  ['cyber', 'They have the keys', 'Somebody has got into the computers. They were very polite about it, and they would like a sum of money.', ['Rebuild it all, and tell everybody', 0.8, { q: 6, f: 4, bank: -7, karma: 4 }, { bank: -9, s: -6 }, 'It took nine days, and people trusted you more afterwards.', 'It took nineteen.'], ['Bring in the best', 0.7, { q: 4, bank: -5 }, { bank: -6, mood: -4 }, 'She was nineteen. She did it in an afternoon.', 'He sent a very large bill, and a very small report.'], ['Say nothing yet', 0.4, { bank: -1 }, { f: -12, mood: -12, karma: -5 }, 'Nobody ever found out.', 'It was on the radio by six.']],
  ['town', 'The old factory', 'It is the oldest one, and the slowest. The town is built around it.', ['Close it', 0.8, { c: -6, mood: 6, m: -9, karma: -8 }, { c: -3, f: -9, m: -11, karma: -8 }, 'The numbers are better. You have not been back.', 'There was a march. There was a band.'], ['Mend it', 0.6, { q: 6, m: 6, bank: -8, karma: 6 }, { bank: -10, mood: -4 }, 'It makes the good ones now.', 'It is a very well mended slow factory.'], ['Leave it', 1, { m: 3, c: 1, karma: 3 }, {}, 'The clock over the gate is still wrong. They like it.', '']],
  ['name', 'A new name', 'An agency has thought about it for a year. The new name is "Blu".', ['Blu', 0.4, { f: 14, s: 6, bank: -4, mood: 3 }, { f: -10, bank: -5, mood: -6 }, 'Against everything that you believe, it worked.', 'People say it, slowly, and then laugh.'], ['Clean up the old one', 0.85, { f: 6, bank: -2 }, { bank: -2 }, 'It is the same, and somehow younger.', 'It is the same.'], ['Pay them, and forget it', 1, { bank: -1, m: 3 }, {}, 'The staff have named the lift "Blu".', '']]
];
const MOTION_BY_ID = Object.fromEntries(MOTIONS.map(m => [m[0], m]));
function newMotion(b) { const d = boardOf(b); const fresh = MOTIONS.filter(m => !(d.had || []).includes(m[0])); const m = pick(fresh.length ? fresh : MOTIONS); d.had = (d.had || []).concat(m[0]).slice(-9); d.ask = { id: m[0] }; }
const liked = (fx, w) => Object.entries(fx || {}).reduce((t, [k, x]) => t + (w[k] || 0) * x, 0);
const motionWorth = (r, w) => liked(r[2], w) * Math.min(1, r[1]) + liked(r[3], w) * (1 - Math.min(1, r[1]));

/* ---------------- Voting ---------------- */

// Everybody votes. Those who like you may follow you; the rest vote for what they want.
function castVotes(b, mine, worth, n) {
  const d = boardOf(b);
  const votes = Array(n).fill(0);
  if (mine !== null) votes[mine] += mySeats(b);
  for (const p of d.others) {
    if (mine !== null && chance(clamp((p.like - 30) / 90, 0, 0.75))) { votes[mine]++; continue; }
    const l = Array.from({ length: n }, (_, i) => [i, worth(i, p) + (Math.random() - 0.5) * 3]).sort((x, y) => y[1] - x[1]);
    votes[l[0][0]]++;
  }
  const top = Math.max(...votes);
  const tied = votes.map((v, i) => i).filter(i => votes[i] === top);
  return { votes, won: pick(tied) };
}
const tally = (names, votes) => names.map((x, i) => [x, votes[i]]).filter(x => x[1]).sort((x, y) => y[1] - x[1]).map(x => `${x[0]}: ${x[1]}`).join('; ');
const dirKeys = Object.keys(DIRECTIONS);
const dirVote = (b, mine) => castVotes(b, mine, (i, p) => (p.lean === dirKeys[i] ? 6 : 0) + (dirOf(b) === dirKeys[i] ? 2 : 0), dirKeys.length);
function setDir(b, k) { b.dir = k; b.keep = DIRECTIONS[k].keep; if (managerOf(b) && b.vision !== 'own') b.vision = DIRECTIONS[k].vision; }

registerPopup('board_dir', (s, id) => { const b = bizById(s, id); if (!b || !b.listed) return null; const c = controls(b); const done = usedThisYear(s, 'bdir_' + id); return { title: c ? 'Set the direction' : 'Vote on the direction', icon: '🧭', text: c ? `You have ${seatWords(b)}. It is yours to choose, once a year.` : mySeats(b) ? `You have ${seatWords(b)}. You vote, and so do they.` : 'You have no seat. You read about it afterwards.', options: Object.entries(DIRECTIONS).map(([k, x]) => ({ label: x.label, icon: x.icon, desc: x.desc, fx: x.fx, act: 'board_steer', args: [id, k], locked: !mySeats(b) ? 'Needs 5% of the shares.' : done ? 'Done this year.' : c && dirOf(b) === k ? 'The direction now.' : null })) }; });
registerAct('board_steer', (s, id, k) => {
  const b = bizById(s, id);
  if (!b || !b.listed || !DIRECTIONS[k] || !mySeats(b) || s.person.prison || usedThisYear(s, 'bdir_' + id)) return null;
  boardOf(b);
  markUsed(s, 'bdir_' + id);
  if (controls(b)) { setDir(b, k); boardNews(s, b, `You set the direction: ${DIRECTIONS[k].label.toLowerCase()}.`); log(s, `${b.name}: you set the direction. ${DIRECTIONS[k].label}.`, 'career'); return { ok: true, title: DIRECTIONS[k].label, text: 'Seven hands. Four of them were yours, in a manner of speaking.' }; }
  const v = dirVote(b, dirKeys.indexOf(k)); const won = dirKeys[v.won]; setDir(b, won);
  const line = tally(dirKeys.map(q => DIRECTIONS[q].label), v.votes);
  boardNews(s, b, `Direction: ${DIRECTIONS[won].label.toLowerCase()} (${line}).`); log(s, `The board of ${b.name} voted for ${DIRECTIONS[won].label.toLowerCase()}.`, 'career');
  return { ok: won === k, title: won === k ? 'Carried' : 'Outvoted', text: `${line}. ${won === k ? 'You tried not to smile. You smiled.' : `It is ${DIRECTIONS[won].label.toLowerCase()}, then. Somebody passed you the water.`}` };
});
function applyMotion(s, b, i) {
  const d = MOTION_BY_ID[boardOf(b).ask.id];
  const r = d[3 + i];
  b.board.ask = null;
  const good = chance(r[1]);
  const fx = Object.assign({}, good ? r[2] : r[3]);
  const mood = fx.mood || 0; delete fx.mood;
  const out = applyAskFx(s, b, fx, null);
  if (b.pub && mood) { b.pub.mood = clamp(b.pub.mood + mood, 0, 100); out.push(`The market ${mood > 0 ? '+' : ''}${mood}`); }
  boardNews(s, b, `${d[1]}: ${r[0].toLowerCase()}. ${good ? 'It went well.' : 'It did not go well.'}`);
  log(s, `${b.name}: ${good ? r[4] : r[5]}`, 'career');
  return { good, text: `${good ? r[4] : r[5]}${out.length ? ` ${out.join('. ')}.` : ''}` };
}
registerPopup('board_motion', (s, id) => { const b = bizById(s, id); const a = b && b.listed && boardOf(b).ask; const m = a && MOTION_BY_ID[a.id]; if (!m) return null; const c = controls(b); return { title: m[1], icon: '📋', text: `${esc(b.name)}. ${m[2]} ${c ? 'You decide.' : mySeats(b) ? `You have ${seatWords(b)}. You vote.` : 'You have no seat, and no vote.'}`, options: m.slice(3).map((r, i) => ({ label: r[0], fx: [[r[1] >= 1 ? 'Certain' : oddsWord(r[1]), r[1] < 0.5 ? 'down' : ''], ...(r[2].bank < 0 ? [[`About ${fmtMoney(-r[2].bank * bizCosts(b) / 100)}`, 'cost']] : []), ...(r[2].mood ? [[`The market ${r[2].mood > 0 ? '+' : ''}${r[2].mood}`, r[2].mood < 0 ? 'down' : '']] : [])], act: 'board_vote_on', args: [id, i], locked: mySeats(b) ? null : 'Needs 5% of the shares.' })), close: 'Later this year' }; });
function motionVote(b, mine) { const m = MOTION_BY_ID[b.board.ask.id]; const l = m.slice(3); const v = castVotes(b, mine, (i, p) => motionWorth(l[i], DIRECTIONS[p.lean].w) * 0.6, l.length); return { won: v.won, line: tally(l.map(r => r[0]), v.votes) }; }
registerAct('board_vote_on', (s, id, i) => {
  const b = bizById(s, id);
  const m = b && b.listed && boardOf(b).ask && MOTION_BY_ID[b.board.ask.id];
  if (!m || !m[3 + i] || !mySeats(b) || s.person.prison) return null;
  if (controls(b)) { const x = applyMotion(s, b, i); return { ok: x.good, title: m[1], text: x.text }; }
  const v = motionVote(b, i); const x = applyMotion(s, b, v.won);
  return { ok: v.won === i, title: v.won === i ? 'Carried' : 'Outvoted', text: `${v.line}. ${v.won === i ? '' : `They chose: ${m[3 + v.won][0].toLowerCase()}. `}${x.text}` };
});
registerPopup('director', (s, id, did) => { const b = bizById(s, id); const p = b && b.listed && boardOf(b).others.find(x => x.id === did); return p && { title: p.name, icon: '🪑', text: `Wants ${DIRECTIONS[p.lean].label.toLowerCase()}. ${p.like >= 70 ? 'Usually votes with you.' : p.like >= 45 ? 'Listens to you.' : 'Does not think much of you.'}`, html: statBar('Likes you', p.like) + '<div style="height:8px"></div>', options: [{ label: 'Lunch', icon: '🥗', desc: 'You talk about everything else.', fx: [[fmtMoney(400), 'cost']], act: 'director_do', args: [id, did, 'lunch'], locked: usedThisYear(s, 'dl_' + did) ? 'Done this year.' : s.person.money < 400 ? 'You cannot pay for lunch.' : null }, { label: 'Talk them round', icon: '🗣️', desc: `Towards ${DIRECTIONS[dirOf(b)].label.toLowerCase()}, the direction now. It may annoy them.`, act: 'director_do', args: [id, did, 'argue'], locked: usedThisYear(s, 'da_' + did) ? 'Done this year.' : p.lean === dirOf(b) ? 'They want it already.' : null }] }; });
registerAct('director_do', (s, id, did, k) => {
  const b = bizById(s, id); const p = b && b.listed && boardOf(b).others.find(x => x.id === did);
  if (!p || s.person.prison) return null;
  if (k === 'lunch') { if (usedThisYear(s, 'dl_' + did) || s.person.money < 400) return null; markUsed(s, 'dl_' + did); s.person.money -= 400; const g = rand(6, 14); p.like = clamp(p.like + g, 0, 100); return { ok: true, title: p.name, text: `${p.name.split(' ')[0]} has a small farm, and eleven opinions about cheese. Likes you +${g}.` }; }
  if (k !== 'argue' || usedThisYear(s, 'da_' + did) || p.lean === dirOf(b)) return null;
  markUsed(s, 'da_' + did);
  if (chance(clamp(0.15 + p.like / 180 + (s.person.stats.smarts - 50) / 250, 0.05, 0.85))) { p.lean = dirOf(b); return { ok: true, title: p.name, text: `"Hm," said ${p.name.split(' ')[0]}, for quite a long time. It was a yes.` }; }
  p.like = clamp(p.like - 8, 0, 100); return { ok: false, title: p.name, text: 'You were interrupted at "with respect". Likes you -8.' };
});

/* ---------------- Shares ---------------- */

const SHARE_FEE = 1.02;
const pctCost = (b, pct) => Math.ceil(bizCap(b) * pct / 100 * SHARE_FEE);
const roomLeft = b => Math.max(0, own1(CONTROL_AT - b.own));
function buyBlock(s, b) { return s.person.prison ? 'Not from prison.' : b.own >= CONTROL_AT ? `You have ${b.own}%. You can buy up to ${CONTROL_AT}% here.` : null; }
function takeShares(s, b, pct) {
  pct = own1(Math.min(pct, roomLeft(b)));
  const v = pctCost(b, pct);
  if (pct < 0.1 || s.person.money < v) return null;
  const was = mySeats(b);
  s.person.money -= v; b.invested += v; b.own = own1(b.own + pct);
  boardOf(b);
  const more = mySeats(b) - was;
  if (more) { boardNews(s, b, `You have ${seatWords(b)}.`); log(s, controls(b) ? `You control ${b.name} again: ${b.own}%, and four of the seven seats.` : `You have ${seatWords(b)} at ${b.name}.`, controls(b) ? 'milestone' : 'career'); }
  return { ok: true, title: `${b.own}% of ${b.name}`, text: `${fmtMoney(v)} for ${pct}%. ${more ? (controls(b) ? 'That is four seats of seven. They have moved your chair to the end of the table.' : `That is ${seatWords(b)}.`) : 'Nobody at the table has noticed.'}`, stay: true };
}
registerPopup('board_shares', (s, id) => {
  const b = bizById(s, id);
  if (!b || !b.listed) return null;
  const block = buyBlock(s, b); const m = s.person.money;
  const o = [{ label: 'Buy that much', icon: '📥', desc: 'Type an amount above.', act: 'board_buy', args: [id, null], locked: block }];
  const steps = [...new Set([1, 5, 10].filter(x => x < roomLeft(b)).concat([5, 20, 35, 49].map(x => own1(x - b.own)).filter(x => x > 0)))].sort((x, y) => x - y);
  for (const x of steps) { const to = own1(b.own + x); const up = seatsAt(to) - mySeats(b); o.push({ label: `Buy ${x}%, to ${to}%`, icon: up ? '🪑' : '📈', fx: [[fmtMoney(pctCost(b, x)), 'cost'], ...(up ? [[to >= CONTROL_AT ? 'Four seats: control' : `${seatsAt(to)} of ${SEATS} seats`]] : [])], act: 'board_buy', args: [id, x], locked: block || (m < pctCost(b, x) ? `Needs ${fmtMoney(pctCost(b, x))}. You have ${fmtMoney(m)}.` : null) }); }
  return { title: `Shares in ${b.name}`, icon: '📈', text: `You own ${b.own}%, and have ${seatWords(b)}. A share is ${shareText(b)}. You can go up to ${CONTROL_AT}%.`, html: block ? '' : amountBox('50,000'), options: o };
});
registerAct('board_buy', (s, id, pct) => {
  const b = bizById(s, id);
  if (!b || !b.listed || buyBlock(s, b)) return null;
  if (pct) return pct > 0 && pct <= roomLeft(b) + 0.05 ? takeShares(s, b, pct) : null;
  const v = amountTyped(s.person.money); const p = Math.floor(Math.min(roomLeft(b), v / (bizCap(b) * SHARE_FEE) * 100) * 10) / 10;
  if (!(p >= 0.1)) return { ok: false, text: `Type an amount above. The least is ${fmtMoney(pctCost(b, 0.1))}, for a tenth of a percent.`, stay: true };
  BIZ_AMOUNT = ''; return takeShares(s, b, p);
});

/* ---------------- Going public: how much do you keep? ---------------- */

const KEEP_STEPS = [80, 65, 51, 49, 40, 35, 20, 10, 5];
const sellFor = (b, keep) => (b.own - keep) / b.own * 100;
registerPopup('ipo_size', (s, id) => {
  const b = bizById(s, id);
  if (!b || b.listed) return null;
  const wait = floatBlocker(b);
  return { title: 'How much will you keep?', icon: '🔔', text: `You own ${b.own}% of ${esc(b.name)}, and it is ${readiness(b)}% ready. Keep ${CONTROL_AT}% or more, and you have four of the seven seats: you set the direction. Keep less, and you only vote.`, html: `<label class="lbl" for="biz-amount">Or type how much to keep, in percent</label><input id="biz-amount" class="amount" inputmode="decimal" autocomplete="off" placeholder="55" value="${esc(BIZ_AMOUNT)}" oninput="BIZ_AMOUNT = this.value">`, options: [{ label: 'Keep that much', icon: '✍️', act: 'ipo_keep', args: [id, null], locked: wait }].concat(KEEP_STEPS.filter(k => k < b.own).map(k => ({ label: `Keep ${k}%`, icon: k >= CONTROL_AT ? '👑' : '🪑', fx: [[k >= CONTROL_AT ? 'Control: 4 of 7 seats' : `${seatsAt(k)} of ${SEATS} seats: you only vote`, k >= CONTROL_AT ? '' : 'down'], [`About ${fmtMoney(ipoCash(s, b, sellFor(b, k), 'fair'))}`]], act: 'ipo_keep', args: [id, k], locked: wait }))) };
});
registerAct('ipo_keep', (s, id, keep) => {
  const b = bizById(s, id);
  if (!b || floatBlocker(b)) return null;
  const k = own1(keep === null ? /^\s*\d+(\.\d+)?\s*%?\s*$/.test(BIZ_AMOUNT) ? parseFloat(BIZ_AMOUNT) : NaN : keep);
  if (!(k >= 1 && k <= own1(b.own * 0.95))) return { ok: false, text: `Type a number from 1 to ${Math.floor(b.own * 0.95)}.`, stay: true };
  BIZ_AMOUNT = '';
  return { popup: 'ipo_price', args: [id, sellFor(b, k)] };
});

/* ---------------- Who may touch what ---------------- */

// The board's own chief executive does the daily work when you do not have control.
let BOARD_HANDS = false;
function withHands(fn) { const was = BOARD_HANDS; BOARD_HANDS = true; try { fn(); } finally { BOARD_HANDS = was; } }
const boardNo = b => `The board runs ${b.name}. You have ${seatWords(b)}. Vote in the Boardroom, or buy shares up to ${CONTROL_AT}%.`;
for (const id of ['biz_do', 'biz_upgrade', 'biz_set', 'biz_level', 'biz_staff', 'biz_stock_buy', 'team_add', 'team_do', 'biz_answer', 'vision_set', 'pub_promise']) { const was = ACTS[id]; ACTS[id] = (s, bid, ...a) => { const b = bizById(s, bid); return b && boardRuns(b) && !BOARD_HANDS ? { ok: false, text: boardNo(b) } : was(s, bid, ...a); }; }
// The till of a listed company is not your pocket.
for (const id of ['biz_money', 'biz_custom', 'biz_wash']) { const was = ACTS[id]; ACTS[id] = (s, bid, ...a) => { const b = bizById(s, bid); return b && b.listed ? { ok: false, text: 'It is a public company now. Its money comes to you as dividends, and yours goes in by buying shares.' } : was(s, bid, ...a); }; }
{ const was = ACTS.biz_keep; ACTS.biz_keep = (s, bid, v) => { const b = bizById(s, bid); return b && b.listed ? { ok: false, text: 'The direction decides that now. Look in the Boardroom.' } : was(s, bid, v); }; }

/* ---------------- Every year ---------------- */

// A listed company that cannot pay sells new shares. Everybody owns a little less.
function rightsIssue(s, b) {
  const need = -b.cash;
  const cap = Math.max(1, bizCap(b));
  const x = clamp(need / cap, 0.02, 0.4);
  b.cash = 0; b.own = own1(b.own / (1 + x)); b.red = (b.red || 0) + 1;
  if (b.pub) b.pub.mood = clamp(b.pub.mood - 10, 0, 100);
  boardOf(b); boardNews(s, b, `New shares were sold to pay ${shortMoney(need)} of bills. You own ${b.own}%.`);
  log(s, `${b.name} sold new shares to pay its bills. You own ${b.own}% now.`, 'money');
}
registerSystem({
  id: 'boardyear', order: 51.6, init() {}, heir() {},
  year(s) {
    for (const b of listedOf(s)) {
      const d = boardOf(b);
      // Nobody asked you, or you did not say: the board votes without you.
      if (d.ask) { const c = controls(b) && ceoFor(s, b); if (c) { const l = MOTION_BY_ID[d.ask.id].slice(3).map((r, i) => [i, motionWorth(r, DIRECTIONS[dirOf(b)].w)]).sort((x, y) => y[1] - x[1]); applyMotion(s, b, chance(0.4 + c.skill / 170) ? l[0][0] : pick(l)[0]); } else { const v = motionVote(b, null); boardNews(s, b, `They voted without you. ${v.line}.`); applyMotion(s, b, v.won); } }
      if (!controls(b) && chance(0.22)) { const won = dirKeys[dirVote(b, null).won]; if (won !== dirOf(b)) { setDir(b, won); boardNews(s, b, `The board changed direction: ${DIRECTIONS[won].label.toLowerCase()}.`); log(s, `The board of ${b.name} changed direction: ${DIRECTIONS[won].label.toLowerCase()}.`, 'career'); } }
      const k = dirOf(b); b.keep = DIRECTIONS[k].keep;
      if (k === 'growth') { b.boost += 2; b.now += 3; } else if (k === 'stable') { b.quality = clamp(b.quality + 3, 0, 100); b.morale = clamp(b.morale + 3, 0, 100); } else { b.quality = clamp(b.quality - 2, 0, 100); if (b.pub) b.pub.mood = clamp(b.pub.mood + 5, 0, 100); }
      for (const p of d.others) p.like = clamp(p.like + (p.lean === k && mySeats(b) ? 1 : 0) - (p.like > 60 ? 2 : 0), 0, 100);
    }
  }
});
registerSystem({
  id: 'boardafter', order: 52.7, init() {}, migrate(s) { for (const b of s.person.biz || []) if (b.listed) boardOf(b); }, heir(o, ns) { for (const b of ns.person.biz || []) if (b.listed) boardOf(b); },
  year(s) {
    for (const b of listedOf(s)) {
      const d = boardOf(b);
      // A board that is unhappy enough changes the person at the top, not the owners.
      if (!controls(b) && b.pub && b.pub.mood < 18 && chance(0.4)) { const g = pick(['male', 'female']); const old = d.chief; d.chief = { first: firstNameFor(g), last: pick(LAST_NAMES), skill: rand(55, 90) }; b.pub.mood += 8; boardNews(s, b, `${old.first} ${old.last} has gone. ${d.chief.first} ${d.chief.last} is the chief executive.`); log(s, `The board of ${b.name} has a new chief executive: ${d.chief.first} ${d.chief.last}.`, 'career'); }
      if (chance(0.12) && d.others.length) { const p = pick(d.others); const n = newDirector(); d.others[d.others.indexOf(p)] = n; boardNews(s, b, `${p.name} has left the board. ${n.name} has the chair.`); }
      newMotion(b);
    }
  }
});

/* ---------------- The screen ---------------- */

let BOARD_OPEN = null;
function uiBoardroom(id) { BOARD_OPEN = id; render(); }
function seatsPicture(b) { const n = mySeats(b); return `<div class="seats" role="img" aria-label="You have ${n} of ${SEATS} seats">${Array.from({ length: SEATS }, (_, i) => `<i class="${i < n ? 'mine' : ''}"></i>`).join('')}</div>`; }
function renderCompanyBoard(b) {
  const s = G; const d = boardOf(b); const c = controls(b); const n = mySeats(b); const q = b.pub || (b.pub = { mood: 50, promise: 'fair', was: b.last ? b.last.profit : 0, hist: [sharePrice(b)], bid: null });
  const m = d.ask && MOTION_BY_ID[d.ask.id];
  const paid = b.last && b.last.profit > 0 ? Math.round(b.last.profit * (100 - b.keep) / 100 * b.own / 100 * 0.8) : 0;
  return `<div class="card"><h2>${BIZ_BY_ID[b.type].icon} ${esc(b.name)}</h2>${seatsPicture(b)}<p class="center"><b>${c ? 'You control it' : n ? 'You have a vote' : 'You own shares, and no seat'}</b><br><span class="small muted">${n} of ${SEATS} seats, with ${b.own}% of the shares</span></p>
      ${kvRow('A share', shareText(b))}${kvRow('All of it', fmtMoney(bizCap(b)))}${kvRow('Yours', fmtMoney(bizCap(b) * b.own / 100))}${b.last ? kvRow('Profit last year', `${b.last.profit < 0 ? '-' : ''}${fmtMoney(Math.abs(b.last.profit))}`) : ''}${paid ? kvRow('Dividends to you, about', `${fmtMoney(paid)} a year`) : ''}${kvRow('Runs it', c ? (managerOf(b) ? `${esc(managerOf(b).first)}, your manager` : 'You') : `${esc(d.chief.first)} ${esc(d.chief.last)}, for the board`)}${statBar('How the market feels', q.mood)}</div>
    <div class="card"><h2>${c ? 'You decide' : 'You vote'}</h2><div class="opts">
      ${optionButton({ label: `Direction: ${DIRECTIONS[dirOf(b)].label}`, icon: DIRECTIONS[dirOf(b)].icon, desc: DIRECTIONS[dirOf(b)].desc, fx: [[usedThisYear(s, 'bdir_' + b.id) ? 'Done this year' : c ? 'Tap to change it' : n ? 'Tap to vote' : 'No vote']], act: 'popup_open', args: ['board_dir', b.id] })}
      ${m ? optionButton({ label: `This year: ${m[1].toLowerCase()}`, icon: '📋', desc: m[2], fx: [[c ? 'You decide' : n ? 'You vote' : 'No vote']], act: 'popup_open', args: ['board_motion', b.id] }) : optionButton({ label: 'Nothing on the table', icon: '🍃', desc: 'The next question comes next year.', act: 'popup_open', args: ['board_motion', b.id], locked: 'One a year.' })}
      ${q.bid ? optionButton({ label: `${esc(q.bid.who)} have made a bid`, icon: '🦈', desc: `${fmtMoney(q.bid.price)}. It waits until the end of the year.`, act: 'popup_open', args: ['pub_bid', b.id] }) : ''}</div></div>
    <div class="card"><h2>Your shares</h2><div class="opts">${optionButton({ label: 'Buy shares', icon: '📈', desc: b.own >= CONTROL_AT ? '' : `Up to ${CONTROL_AT}%. ${pctCost(b, 1) ? `One percent is ${fmtMoney(pctCost(b, 1))}.` : ''}`, act: 'popup_open', args: ['board_shares', b.id], locked: buyBlock(s, b) })}${optionButton({ label: PUB_ACTS.sell[0], icon: PUB_ACTS.sell[1], desc: `${PUB_ACTS.sell[2]}${mySeats(b) > seatsAt(b.own * 0.9) ? ' You would lose a seat.' : ''}`, act: 'pub_do', args: [b.id, 'sell'], locked: pubBlock(s, b, 'sell') })}</div></div>
    <div class="card"><h2>The other seats</h2>${d.others.map(p => `<button class="asset" ${actAttr('popup_open', 'director', b.id, p.id)}>${px('🪑', 'lg')}<span class="asset-name"><b>${esc(p.name)}</b><small>Wants ${DIRECTIONS[p.lean].label.toLowerCase()}</small></span><span class="asset-price"><b>${Math.round(p.like)}</b><small>Likes you</small></span></button>`).join('')}</div>
    ${c ? `<div class="card"><h2>The market</h2><p class="small muted">What you tell them about this year. Beat it and the price goes up.</p><div class="chip-row">${Object.entries(PROMISES).map(([k, x]) => `<button class="chip ${q.promise === k ? 'on' : ''}" ${actAttr('pub_promise', b.id, k)}>${x[0]}</button>`).join('')}</div><div class="opts" style="margin-top:10px">${Object.entries(PUB_ACTS).filter(([k]) => k !== 'sell').map(([k, x]) => optionButton({ label: x[0], icon: x[1], desc: x[2], act: 'pub_do', args: [b.id, k], locked: pubBlock(s, b, k) })).join('')}${optionButton({ label: 'Take it off the exchange', icon: '🚪', desc: 'Buy all of the others out, at almost a third over the price.', fx: [[fmtMoney(outCost(b)), 'cost']], act: 'round_out', args: [b.id], locked: s.person.money < outCost(b) ? `Needs ${fmtMoney(outCost(b))}.` : null })}</div></div>` : ''}
    ${d.news.length ? `<div class="card"><h2>Minutes</h2>${d.news.map(x => `<div class="kv"><span>${esc(x.text)}</span><span class="muted">Age ${x.age}</span></div>`).join('')}</div>` : ''}`;
}
function renderBoardroom() {
  const s = G; const l = listedOf(s); const other = s.corp ? s.corp.companies.filter(c => (c.seats || 0) > 0 || c.stake > 50) : [];
  const b = l.find(x => x.id === BOARD_OPEN) || l[0];
  const near = s.person.biz.filter(x => !x.listed);
  const head = `<div class="card"><h2>The boardroom</h2><p class="small muted">Seven seats. ${CONTROL_AT}% of the shares is four of them, and control. ${l.length ? '' : 'It opens when one of your businesses goes public.'}</p>${l.length > 1 ? `<div class="chips">${l.map(x => `<button class="chip ${x === b ? 'on' : ''}" onclick="uiBoardroom('${x.id}')">${esc(x.name)}</button>`).join('')}</div>` : ''}</div>`;
  return `${head}${b ? renderCompanyBoard(b) : ''}
    ${near.length ? `<div class="card"><h2>${l.length ? 'Not listed yet' : 'Going public'}</h2><div class="opts">${near.map(x => optionButton({ label: x.name, icon: BIZ_BY_ID[x.type].icon, desc: `${readiness(x)}% ready. Choose how much you keep.`, act: 'popup_open', args: ['ipo_size', x.id], locked: floatBlocker(x) })).join('')}</div></div>` : l.length ? '' : '<div class="card"><p class="muted" style="margin:0">You have no business yet. Start or buy one under Business.</p></div>'}
    ${other.length ? `<div class="card"><h2>Other people's companies</h2><div class="opts">${other.map(c => optionButton({ label: c.name, icon: BIZ_BY_ID[c.type].icon, desc: c.stake > 50 ? `You own ${c.stake}%. It is yours to run.` : `${c.seats} of nine seats, ${c.stake}%.`, act: 'popup_open', args: ['company', c.id] })).join('')}</div></div>` : ''}`;
}
registerTab({ id: 'boardroom', label: 'Boardroom', order: 43.5, show: s => s.person.age >= 18, render: () => renderBoardroom() });
registerAct('to_board', (s, id) => { BOARD_OPEN = id; return { tab: 'boardroom' }; });
// What the Business screen shows instead of the buttons.
function renderBoardNote(b) { return `<p class="small muted" style="margin-top:10px">${controls(b) ? `It is a public company. You have ${seatWords(b)} and control: the direction and the big decision of the year are in the Boardroom.` : boardNo(b)}</p><div class="opts">${optionButton({ label: 'Open the boardroom', icon: '🪑', desc: `Direction: ${DIRECTIONS[dirOf(b)].label.toLowerCase()}.`, act: 'to_board', args: [b.id] })}</div>`; }
