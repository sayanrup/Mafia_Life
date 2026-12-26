/* ============================================================
   SECOND CHANCE - Fortune: the House
   s.house = null | { name, motto, crest: { shield, sign }, year, gen,
     seat (home id), standing, deeds, feared, dread, best,
     office: { money, style, adviser, allowance, last },
     given: { hospital, school, art, streets }, boards: [{ id, years }],
     perks: [ids], council, feud: null | { with, heat }, rich: [...],
     allied: [names] }
   It belongs to the family, not to one person, so it survives you.
     deeds : what you have done for the name, -200 to 540 (fades slowly)
     dread : the same in the dark, 0 to 850
   standing and feared move toward what the family really is.
   ============================================================ */

const HOUSE_FLOOR = 5000000;
const HOUSE_TIERS = [[0, 'New money'], [150, 'Known'], [350, 'Respected'], [600, 'Prominent'], [850, 'Old money']];
const FEAR_TIERS = [[0, 'Nobody'], [150, 'Whispered about'], [350, 'Avoided'], [600, 'Obeyed'], [850, 'The Family']];
const SHIELDS = ['#2f6b4f', '#7a2e3a', '#2f4a7a', '#5b3f7a', '#8a5a1f', '#2c2f33'];
const SIGNS = ['🦊', '🦉', '🐻', '🦌', '🐝', '🌳', '⚓', '🗝️', '🌾', '⭐'];
const MOTTOES = ['We remember', 'Still here', 'Quietly, then all at once', 'Nothing wasted', 'Ask our neighbours', 'Bread first', 'The door is open', 'Never on a Sunday'];
const GIVING = {
  hospital: { label: 'The hospital', icon: '🏥', desc: 'More beds and nurses.', done: 'You are in better health for it. So is everybody.' },
  school: { label: 'The schools', icon: '🏫', desc: 'Better buildings, books and teachers.', done: 'Children in the family start with sharper minds.' },
  art: { label: 'The museum', icon: '🖼️', desc: 'Free entry for everybody.', done: 'People are a little happier, and so are you.' },
  streets: { label: 'The poor side of town', icon: '🥣', desc: 'Food and heating for people in need.', done: 'Your karma grows, every year.' }
};
const BOARDS = {
  bank: { label: 'The bank', icon: '🏦', perk: 'Half a percent off your mortgages and loans.' },
  museum: { label: 'The museum', icon: '🖼️', perk: 'Your deeds are remembered for longer.' },
  university: { label: 'The university', icon: '🎓', perk: 'Heirs of college age go to a good one.' },
  paper: { label: 'The newspaper', icon: '📰', perk: 'Scandals cost half as much.' }
};
const OFFICE_STYLES = { careful: ['Careful', 0.036, 0.02, 'Bonds, and a nap.'], balanced: ['Balanced', 0.058, 0.09, 'Some of everything.'], bold: ['Bold', 0.09, 0.2, 'He says "conviction" a lot.'] };
const ADVISERS = { none: ['No adviser', 0, 0, 'You, and a calculator.'], cousin: ['A cousin', -0.004, 0.02, 'Cheap. Family. Family.'], banker: ['A grey banker', 0.008, 0.007, 'Has never been seen to run.'], star: ['A famous investor', 0.018, 0.015, 'On magazine covers. Expensive, usually right.'] };
const HOUSE_PERKS = {
  school: ['A place at a good school', '🎓', 'Heirs start with better grades and Smarts +6.'], friend: ['A friend in every office', '🤝', 'Heirs start one step up in their first job.'], health: ['The family doctor', '🩺', 'Heirs start with Health +10 and Fitness +8.'],
  charm: ['Manners', '🎩', 'Heirs start with Looks +8 and Karma +5.'], streets: ['Old friends downtown', '🕶️', 'Heirs start with Street Smarts +20.'], calm: ['A quiet house', '🕯️', 'Heirs start with Stress -10 and Happiness +10.']
};
const RICH_NAMES = ['Ashgrove', 'Vandermeer', 'Castellan', 'Okonjo-Hale', 'Rothwell', 'Marchetti', 'Lindqvist', 'Pemberton', 'Saravan', 'Delacroix', 'Whitlock', 'Ferreira', 'Holloway', 'Nakagawa', 'Thorne', 'Bellamy', 'Kovalenko', 'Osei', 'Fairbanks', 'Quill'];

function houseOf(s) { return s.house; }
function tierAt(list, v) { let i = 0; while (i < list.length - 1 && v >= list[i + 1][0]) i++; return i; }
function houseTier(s) { return s.house ? tierAt(HOUSE_TIERS, s.house.standing) : 0; }
function fearTier(s) { return s.house ? tierAt(FEAR_TIERS, s.house.feared) : 0; }
function onBoard(s, id) { return !!s.house && s.house.boards.some(b => b.id === id); }
function officeWorth(s) { return s.house && s.house.office ? s.house.office.money : 0; }
NET_WORTH_HOOKS.push(officeWorth);

function houseBlocker(s) {
  const p = s.person;
  if (p.age < 18) return 'Needs age 18.';
  if (netWorth(s) >= HOUSE_FLOOR) return null;
  if (s.generation >= 2 && (s.legacyTotal || 0) >= 1000) return null;
  return s.generation >= 2 ? `Needs ${fmtMoney(HOUSE_FLOOR)}, or 1,000 legacy points across the family. You have ${fmtMoney(netWorth(s))} and ${s.legacyTotal || 0}.` : `Needs ${fmtMoney(HOUSE_FLOOR)}. You have ${fmtMoney(netWorth(s))}.`;
}
function freshHouse(s, motto) {
  return { name: `House of ${s.person.last}`, motto, crest: { shield: rand(0, 5), sign: rand(0, SIGNS.length - 1) }, year: s.year, gen: s.generation || 1, seat: null, standing: 20, deeds: 0, feared: 0, dread: 0, best: 20, office: null, given: { hospital: 0, school: 0, art: 0, streets: 0 }, boards: [], perks: [], council: 60, feud: null, allied: [],
    rich: RICH_NAMES.map((n, i) => ({ name: n, worth: Math.round(9e6 * Math.pow(1.52, i) * rand(80, 125) / 100) })) };
}
registerPopup('house_new', s => ({ title: `Found the House of ${esc(s.person.last)}`, icon: '👑', text: 'A name, a crest and a few words in stone. It will outlive you. Choose the words.', options: MOTTOES.map((m, i) => ({ label: `"${m}"`, icon: '🪨', act: 'house_found', args: [i], locked: houseBlocker(s) })) }));
registerAct('house_found', (s, i) => {
  if (s.house || houseBlocker(s) || !MOTTOES[i]) return null;
  s.house = freshHouse(s, MOTTOES[i]);
  log(s, `You founded the ${s.house.name}: "${s.house.motto}".`, 'milestone');
  return { ok: true, title: s.house.name, text: 'A stonemason asked how deep to cut the letters. You said: as deep as they go.' };
});

// What the family is worth to other people, before deeds.
function standingBase(s) {
  const p = s.person;
  const h = s.house;
  const seat = p.homes.find(x => x.id === h.seat);
  return clamp(Math.round(Math.max(0, 80 * Math.log10(Math.max(1, netWorth(s) / 1000000))) + Math.min(200, ((s.generation || 1) - h.gen) * 45) + h.boards.length * 22 + (p.stats.karma - 50) * 1.2 + (seat ? clamp(seat.value / 100000, 5, 45) : 0) + (p.age >= 18 && p.education.level === 'college' ? 10 : 0) + Math.min(40, homesBuilt(s) / 25) - Math.min(260, p.law.offenses.reduce((t, o) => t + o.tier * 28, 0)) - (p.prison ? 60 : 0) - h.feared * 0.18), 0, 420);
}
function fearBase(s) {
  const p = s.person;
  return clamp(Math.round(p.stats.crime * 1.2 + (p.crime.career ? 60 : 0) + (p.crime.victoryLogged ? 160 : 0) + Math.min(120, p.law.offenses.filter(o => o.tier > 1).length * 25) - Math.max(0, p.stats.karma - 60) * 1.5), 0, 380);
}
function deed(s, v) { if (s.house) s.house.deeds = clamp(Math.round(s.house.deeds + v), -200, 540); }
function dread(s, v) { if (s.house) s.house.dread = clamp(Math.round(s.house.dread + v), 0, 700); }
function scandal(s, v) { deed(s, -Math.round(onBoard(s, 'paper') ? v / 2 : v)); }
const houseOnce = (s, k) => usedThisYear(s, 'house_' + k) ? 'Done this year.' : null;

/* ---------------- Giving ---------------- */

const GIFTS = [[0.004, 'A cheque', 9], [0.015, 'A large cheque', 22], [0.05, 'A cheque they frame', 48]];
function giftCost(s, f) { return Math.max(20000, Math.round(Math.max(0, netWorth(s)) * f / 1000) * 1000); }
registerPopup('house_give', (s, id) => {
  const g = GIVING[id];
  if (!g || !s.house) return null;
  return { title: g.label, icon: g.icon, text: `${g.desc} The family has given ${fmtMoney(s.house.given[id])} so far.`, options: GIFTS.map(([f, label, pts], i) => { const c = giftCost(s, f); return { label, icon: ['✉️', '🧾', '🖼️'][i], fx: [[fmtMoney(c), 'cost'], [`Standing +${pts}`]], act: 'house_give_do', args: [id, i], locked: houseOnce(s, 'give_' + id) || (s.person.money < c ? `Needs ${fmtMoney(c)}. You have ${fmtMoney(s.person.money)}.` : null) }; }) };
});
registerAct('house_give_do', (s, id, i) => {
  const c = GIFTS[i] ? giftCost(s, GIFTS[i][0]) : 0;
  if (!s.house || !GIVING[id] || !c || s.person.money < c || usedThisYear(s, 'house_give_' + id)) return null;
  markUsed(s, 'house_give_' + id);
  s.person.money -= c;
  const before = s.house.given[id];
  s.house.given[id] += c;
  deed(s, GIFTS[i][2]);
  adjust(s, { karma: 2 + i * 2, happiness: 2 + i });
  const wing = before < 5000000 && s.house.given[id] >= 5000000;
  if (wing) { deed(s, 40); log(s, `${GIVING[id].label.replace(/^The /, 'The ')} named something after the ${s.house.name}.`, 'milestone'); }
  return { ok: true, title: 'Thank you', text: wing ? 'There is a wing now, with your name over the door. Somebody spelled it right.' : pick(['They sent a card signed by everybody, including the caretaker.', 'You asked for no fuss. There was some fuss.', 'A child wrote to say thank you for the roof. There was a drawing of the roof.']), stay: true };
});

/* ---------------- Boards ---------------- */

const BOARD_VOTES = {
  bank: [['Close forty small branches', 'Profitable. One of them is where your mother banked.', [6, -3, 90000], [10, 4, -30000]], ['Lend to a dictator\'s cousin', 'He has lovely manners and a private army.', [-16, 0, 200000], [9, 3, 0]], ['Forgive the farmers\' loans', 'It has not rained for two years.', [16, 6, -60000], [-7, -4, 40000]]],
  museum: [['Send the statue home', 'It was "found" in 1904. They would like it back.', [15, 5, 0], [-9, -4, 0]], ['Hang the difficult painting', 'It is of the mayor. The mayor will be there.', [8, 1, 0], [-2, 0, 0]], ['Sell a name on the stairs', 'A soap company. Tasteful soap.', [-6, 0, 60000], [6, 1, 0]]],
  university: [['Drop the fees for the poorest', 'The other governors have gone very quiet.', [15, 6, -40000], [-5, -3, 0]], ['Take money for a place', 'The boy cannot spell. The father can sign.', [-15, -6, 160000], [8, 2, 0]], ['Keep the department of old languages', 'It has one professor and four students, all brilliant.', [9, 2, -10000], [-3, 0, 10000]]],
  paper: [['Print the story about a friend', 'It is true. That is the trouble.', [14, 4, 0], [-10, -4, 0]], ['Sack the cartoonist', 'He has drawn you as a heron.', [-9, -2, 0], [8, 1, 0]], ['Back the strike', 'Your readers are on it.', [9, 4, -50000], [-5, -2, 50000]]]
};
function boardSeats(s) { return [0, 1, 2, 3, 4][houseTier(s)]; }
registerPopup('house_board', (s, id) => {
  const b = BOARDS[id];
  if (!b || !s.house) return null;
  if (!onBoard(s, id)) { const c = Math.max(100000, Math.round(netWorth(s) * 0.004 / 1000) * 1000); return { title: b.label, icon: b.icon, text: `${b.perk} A seat costs a donation, and one vote a year.`, options: [{ label: 'Take the seat', icon: '🪑', fx: [[fmtMoney(c), 'cost']], act: 'board_join', args: [id, c], locked: boardSeats(s) <= s.house.boards.length ? (houseTier(s) === 0 ? 'Nobody has heard of you. Standing of 150 first.' : `Your standing earns ${boardSeats(s)} seat${boardSeats(s) > 1 ? 's' : ''}.`) : s.person.money < c ? `Needs ${fmtMoney(c)}. You have ${fmtMoney(s.person.money)}.` : null }] }; }
  const list = BOARD_VOTES[id];
  const v = list[(s.year + id.length) % list.length];
  const lock = houseOnce(s, 'vote_' + id);
  return { title: v[0], icon: b.icon, text: v[1], options: [{ label: 'Vote yes', icon: '✋', act: 'board_vote', args: [id, 0], locked: lock }, { label: 'Vote no', icon: '👎', act: 'board_vote', args: [id, 1], locked: lock }, { label: 'Leave this board', icon: '🚪', act: 'board_leave', args: [id] }] };
});
registerAct('board_join', (s, id, c) => { if (!s.house || !BOARDS[id] || onBoard(s, id) || boardSeats(s) <= s.house.boards.length || !(c >= 100000) || s.person.money < c) return null; s.person.money -= c; s.house.boards.push({ id, years: 0 }); deed(s, 8); return { ok: true, title: 'A chair', text: 'It is a heavy chair. The last person in it left a boiled sweet in the drawer.' }; });
registerAct('board_leave', (s, id) => { if (!onBoard(s, id)) return null; s.house.boards = s.house.boards.filter(b => b.id !== id); return { ok: true, text: 'They gave you a clock. It is slow.' }; });
registerAct('board_vote', (s, id, side) => {
  if (!onBoard(s, id) || usedThisYear(s, 'house_vote_' + id)) return null;
  markUsed(s, 'house_vote_' + id);
  const list = BOARD_VOTES[id];
  const r = list[(s.year + id.length) % list.length][2 + side];
  const swung = chance(0.45 + houseTier(s) * 0.1);
  deed(s, r[0]);
  adjust(s, { karma: r[1], money: swung ? Math.max(-s.person.money, r[2]) : 0 });
  return { ok: true, title: swung ? 'It went your way' : 'You were outvoted', text: swung ? pick(['Six hands went up after yours. One of them was asleep, and was counted.', 'The chairman looked at you for a while, and then agreed with you.']) : pick(['They thanked you for your passion. That is what they call losing.', 'It is in the minutes that you objected. You made sure of the spelling.']), stay: true };
});

/* ---------------- The family office ---------------- */

registerPopup('house_office', s => {
  const h = s.house;
  if (!h) return null;
  const p = s.person;
  if (!h.office) return { title: 'The family office', icon: '🏛️', text: 'Your own team that invests the family\'s money.', options: [{ label: 'Open it', icon: '🔑', fx: [['$250,000', 'cost']], act: 'office_open', locked: houseTier(s) < 2 ? 'Needs standing of 350.' : p.money < 250000 ? `Needs $250,000. You have ${fmtMoney(p.money)}.` : null }] };
  const o = h.office;
  const opt = [];
  opt.push({ label: 'Put that in', icon: '📥', act: 'office_typed', args: ['in'], locked: houseOnce(s, 'office') || (p.money < 1000 ? 'You have nothing to put in.' : null) }, { label: 'Take that out', icon: '📤', desc: 'At most a fifth of it a year.', act: 'office_typed', args: ['out'], locked: houseOnce(s, 'office') || (o.money < 5000 ? 'There is nothing to take.' : null) });
  for (const f of [0.25, 0.6]) { const v = Math.floor(p.money * f / 1000) * 1000; opt.push({ label: `Put in ${fmtMoney(v)}`, icon: '📥', act: 'office_move', args: [v], locked: houseOnce(s, 'office') || (v < 1000 ? 'You have nothing to put in.' : null) }); }
  { const v = Math.floor(o.money * 0.2 / 1000) * 1000; opt.push({ label: `Take out ${fmtMoney(v)}`, icon: '📤', desc: 'Lowers the standing of the House.', act: 'office_move', args: [-v], locked: houseOnce(s, 'office') || (v < 1000 ? 'There is not enough in it.' : null) }); }
  for (const [id, x] of Object.entries(OFFICE_STYLES)) opt.push({ label: x[0], icon: { careful: '🐢', balanced: '⚖️', bold: '🐎' }[id], desc: x[3], fx: [[`About ${Math.round(x[1] * 1000) / 10}% a year`], [`Swings of ${Math.round(x[2] * 100)}%`, 'down']], act: 'office_style', args: [id], locked: o.style === id ? 'The way it runs now.' : null });
  opt.push({ label: 'Change the adviser', icon: '🕴️', desc: ADVISERS[o.adviser][0], act: 'popup_open', args: ['house_adviser'] });
  for (const v of [0, 0.02, 0.05]) opt.push({ label: v ? `Pay the family ${Math.round(v * 100)}% a year` : 'Pay the family nothing', icon: '💌', desc: v ? 'Half comes to you. The rest keeps everybody friendly.' : 'It grows faster. Christmas is colder.', act: 'office_pay', args: [v], locked: o.allowance === v ? 'The rule now.' : null });
  return { title: 'The family office', icon: '🏛️', html: kvRow('Inside', fmtMoney(o.money)) + kvRow('Last year', `${o.last < 0 ? '-' : '+'}${fmtMoney(Math.abs(o.last))}`) + amountBox('100,000'), options: opt };
});
registerAct('office_open', s => { const h = s.house; if (!h || h.office || houseTier(s) < 2 || s.person.money < 250000) return null; s.person.money -= 250000; h.office = { money: 200000, style: 'balanced', adviser: 'none', allowance: 0.02, last: 0 }; return { popup: 'house_office' }; });
registerAct('office_move', (s, v) => { const o = s.house && s.house.office; if (!o || !v || usedThisYear(s, 'house_office') || (v > 0 ? s.person.money < v : o.money * 0.21 < -v)) return null; markUsed(s, 'house_office'); s.person.money -= v; o.money += v; if (v < 0) s.house.council = clamp(s.house.council - 8, 0, 100); return { popup: 'house_office' }; });
registerAct('office_style', (s, id) => { if (!s.house || !s.house.office || !OFFICE_STYLES[id]) return null; s.house.office.style = id; return { popup: 'house_office' }; });
registerAct('office_pay', (s, v) => { if (!s.house || !s.house.office || ![0, 0.02, 0.05].includes(v)) return null; s.house.office.allowance = v; return { popup: 'house_office' }; });
registerPopup('house_adviser', s => ({ title: 'Who looks after it?', icon: '🕴️', options: Object.entries(ADVISERS).map(([id, a]) => ({ label: a[0], desc: a[3], fx: a[2] ? [[`Costs ${Math.round(a[2] * 1000) / 10}% a year`, 'cost']] : [], act: 'office_adviser', args: [id], locked: s.house.office.adviser === id ? 'Has the job.' : null })), close: 'Back' }));
registerAct('office_adviser', (s, id) => { if (!s.house || !s.house.office || !ADVISERS[id]) return null; s.house.office.adviser = id; return { popup: 'house_office' }; });

/* ---------------- The season ---------------- */

const SEASON = [['opera', 'The opera', '🎭', 'An evening of music with rich families.', 'creative'], ['regatta', 'The regatta', '⛵', 'Boat races and outdoor parties.', 'fitness'], ['ball', 'The winter ball', '💃', 'Dancing in formal dress. Good looks help.', 'looks'], ['dinner', 'The governor\'s dinner', '🍽️', 'Dinner with politicians. Smart talk helps.', 'smarts']];
registerPopup('house_season', s => ({ title: 'The season', icon: '🎩', text: 'Four events a year where rich families meet. They raise your standing.', options: SEASON.flatMap(([id, label, icon, desc, stat]) => {
  const cost = Math.max(40000, Math.round(netWorth(s) * 0.002 / 1000) * 1000);
  const lock = houseTier(s) < 1 ? 'You are not invited. Standing of 150 first.' : houseOnce(s, 'season_' + id);
  return [{ label, icon, desc: `${desc} ${{ creative: 'Creative', fitness: 'Fitness', looks: 'Looks', smarts: 'Smarts' }[stat]} helps.`, fx: [['$2,000', 'cost']], act: 'season_go', args: [id, false, 2000], locked: lock || (s.person.money < 2000 ? 'Needs $2,000.' : null) },
    ...(houseTier(s) >= 2 ? [{ label: `Host ${label.toLowerCase()}`, icon, desc: 'If it goes well, your standing rises.', fx: [[fmtMoney(cost), 'cost']], act: 'season_go', args: [id, true, cost], locked: lock || (s.person.money < cost ? `Needs ${fmtMoney(cost)}. You have ${fmtMoney(s.person.money)}.` : null) }] : [])];
}) }));
registerAct('season_go', (s, id, host, cost) => {
  const e = SEASON.find(x => x[0] === id);
  if (!e || !s.house || houseTier(s) < (host ? 2 : 1) || usedThisYear(s, 'house_season_' + id) || s.person.money < cost) return null;
  markUsed(s, 'house_season_' + id);
  s.person.money -= cost;
  const good = statCheck(s.person.stats[e[4]], host ? 58 : 50, e[4]);
  deed(s, good ? (host ? 20 : 7) : (host ? -8 : -2));
  adjust(s, good ? { happiness: 4 } : { stress: 4 });
  if (good && s.house.feud && chance(0.25)) { const w = s.house.feud.with; s.house.feud = null; s.house.allied.push(w); return { ok: true, title: e[1], text: `You ended up beside old ${w} on the stairs. Neither of you could remember how it started. It is over.`, stay: true }; }
  const lines = { opera: ['You wept at the right place. It was noticed.', 'You clapped between the movements. It was noticed.'], regatta: ['You took an oar when a man fell in. So did the photographers.', 'Your hat went in. Then you went in after it.'], ball: ['The room made a small space around you, the way it does.', 'You danced on a duchess. She is walking again.'], dinner: ['You answered the real question. The table went quiet, and then toasted you.', 'You answered a different question, at length.'] };
  return { ok: good, title: e[1], text: lines[id][good ? 0 : 1], stay: true };
});

/* ---------------- In the dark ---------------- */

const DARK_DEEDS = [
  ['message', 'Send a message', '🐟', 'Threaten somebody who is in your way.', 40, 0, { dread: 22, heat: 9, karma: -6 }, 'They have moved. They left the kettle on.'],
  ['protect', 'Look after a street', '🏮', 'Your people keep a street safe. They pay in respect.', 45, 60000, { dread: 14, heat: 4, karma: 1, deeds: 3 }, 'An old woman kissed your hand. A shopkeeper counted his fingers.'],
  ['judge', 'Have dinner with a judge', '⚖️', 'Pay a judge to be your friend.', 50, 150000, { dread: 16, heat: 6, karma: -5 }, 'He recommends the fish. He says that you should never worry about anything.'],
  ['peace', 'Sit down with the other families', '🍷', 'Make peace with other crime families.', 60, 40000, { dread: 26, heat: 7, karma: -2 }, 'Three hours, eleven bottles, one map. There is a line on the map now.']
];
registerPopup('house_dark', s => ({ title: 'Dark deeds', icon: '🕶️', text: 'Crimes that make people fear your family. They hurt your good name.', options: DARK_DEEDS.map(d => ({ label: d[1], icon: d[2], desc: d[3], fx: [[`Feared +${d[6].dread}`], [`Heat +${d[6].heat}`, 'down'], ...(d[5] ? [[fmtMoney(d[5]), 'cost']] : [])], act: 'dark_do', args: [d[0]], locked: houseOnce(s, 'dark_' + d[0]) || (s.person.stats.crime < d[4] ? `Needs Street Smarts of ${d[4]}. Yours is ${Math.round(s.person.stats.crime)}.` : s.person.money < d[5] ? `Needs ${fmtMoney(d[5])}. You have ${fmtMoney(s.person.money)}.` : null) })) }));
registerAct('dark_do', (s, id) => {
  const d = DARK_DEEDS.find(x => x[0] === id);
  if (!d || !s.house || usedThisYear(s, 'house_dark_' + id) || s.person.stats.crime < d[4] || s.person.money < d[5]) return null;
  markUsed(s, 'house_dark_' + id);
  s.person.money -= d[5];
  if (chance(0.1)) { addLawHeat(s, 22); openCase(s, 'intimidation', 2); return { ok: false, title: 'Somebody talked', text: 'There was a van across the road that had been there since Tuesday.' }; }
  dread(s, d[6].dread); addLawHeat(s, d[6].heat); adjust(s, { karma: d[6].karma, crime: 1 }); if (d[6].deeds) deed(s, d[6].deeds); else deed(s, -4);
  return { ok: true, title: d[1], text: d[7], stay: true };
});

/* ---------------- Crest, seat and what heirs start with ---------------- */

registerPopup('house_look', s => ({ title: 'Crest, words and seat', icon: '🛡️', options: SIGNS.map((x, i) => ({ label: ['A fox', 'An owl', 'A bear', 'A stag', 'A bee', 'An oak', 'An anchor', 'A key', 'Wheat', 'A star'][i], icon: x, act: 'crest_set', args: ['sign', i], locked: s.house.crest.sign === i ? 'On your crest.' : null })).concat(SHIELDS.map((c, i) => ({ label: ['Green', 'Wine red', 'Night blue', 'Purple', 'Bronze', 'Black'][i] + ' shield', icon: '🛡️', act: 'crest_set', args: ['shield', i], locked: s.house.crest.shield === i ? 'On your crest.' : null }))).concat(s.person.homes.filter(h => ['house', 'flat'].includes(h.kind)).map(h => ({ label: `Make ${esc(h.name.toLowerCase())} the family seat`, icon: '🏰', desc: `Worth ${fmtMoney(h.value)}. A grander seat gives more standing.`, act: 'crest_set', args: ['seat', h.id], locked: s.house.seat === h.id ? 'The seat now.' : null }))) }));
registerAct('crest_set', (s, k, v) => { if (!s.house) return null; if (k === 'seat') s.house.seat = v; else if (['sign', 'shield'].includes(k)) s.house.crest[k] = v; return { popup: 'house_look' }; });
function perkSlots(s) { return Math.min(3, houseTier(s)); }
registerPopup('house_perks', s => ({ title: 'What the next one starts with', icon: '🎁', text: `Your standing allows ${perkSlots(s)} of these. Never more than three.`, options: Object.entries(HOUSE_PERKS).map(([id, x]) => { const has = s.house.perks.includes(id); return { label: `${has ? 'Take away: ' : ''}${x[0]}`, icon: x[1], desc: x[2], act: 'perk_set', args: [id], locked: !has && s.house.perks.length >= perkSlots(s) ? (perkSlots(s) ? 'No room. Take one away first.' : 'Needs standing of 150.') : null }; }) }));
registerAct('perk_set', (s, id) => { const h = s.house; if (!h || !HOUSE_PERKS[id]) return null; if (h.perks.includes(id)) h.perks = h.perks.filter(x => x !== id); else if (h.perks.length < perkSlots(s)) h.perks.push(id); return { popup: 'house_perks' }; });

/* ---------------- Every year, and the next generation ---------------- */

function richList(s) { return s.house.rich.map(r => ({ name: r.name, worth: r.worth })).concat({ name: s.person.last, worth: Math.max(0, netWorth(s)), you: true }).sort((a, b) => b.worth - a.worth); }
registerPopup('house_rich', s => { const l = richList(s); return { title: 'The rich list', icon: '📜', text: `You are number ${l.findIndex(x => x.you) + 1}. The magazine used a very large photograph.`, html: l.map((x, i) => `<div class="kv ${x.you ? 'you' : ''}"><span>${i + 1}. ${esc(x.name)}${!x.you && s.house.feud && s.house.feud.with === x.name ? ' (feud)' : !x.you && s.house.allied.includes(x.name) ? ' (friends)' : ''}</span><span>${shortMoney(x.worth)}</span></div>`).join('') }; });

registerSystem({
  id: 'fortune', order: 88,
  init(s) { s.house = null; },
  migrate(s) { if (s.house === undefined) s.house = null; if (s.house) { s.house = Object.assign(freshHouse(s, 'We remember'), s.house); } },
  heir(oldS, ns) {
    ns.house = oldS.house ? JSON.parse(JSON.stringify(oldS.house)) : null;
    const h = ns.house;
    if (!h) return;
    const p = ns.person;
    const st = p.stats;
    const up = (k, v) => { st[k] = clamp(st[k] + v, 0, 100); };
    if (h.perks.includes('school')) { up('smarts', 6); p.education.grades = clamp(p.education.grades + 10, 0, 100); }
    if (h.perks.includes('health')) { up('health', 10); up('fitness', 8); }
    if (h.perks.includes('charm')) { up('looks', 8); up('karma', 5); }
    if (h.perks.includes('streets')) up('crime', 20);
    if (h.perks.includes('calm')) { up('stress', -10); up('happiness', 10); }
    if (h.given.school >= 1000000) up('smarts', 3);
    p.flags.houseFriend = h.perks.includes('friend');
    if (h.boards.some(b => b.id === 'university') && p.education.level === 'college') p.education.place = 'oldquad';
    // A new face has to win people over again, a little.
    h.deeds = Math.round(h.deeds * 0.85);
    h.dread = Math.round(h.dread * 0.8);
    h.boards = h.boards.slice(0, 2);
    if (h.seat && !p.homes.some(x => x.id === h.seat)) h.seat = null;
    log(ns, `You are the head of the ${h.name} now. "${h.motto}."`, 'family');
  },
  year(s) {
    const h = s.house;
    if (!h) return;
    const p = s.person;
    h.deeds = Math.round(h.deeds * (onBoard(s, 'museum') ? 0.98 : 0.95));
    h.dread = Math.round(h.dread * 0.95);
    for (const b of h.boards) b.years++;
    // Office: a year of markets.
    if (h.office) {
      const o = h.office;
      const st = OFFICE_STYLES[o.style];
      const a = ADVISERS[o.adviser];
      const swing = (Math.random() + Math.random() + Math.random() - 1.5) / 1.5 * st[2] * 1.6;
      const gain = Math.round(o.money * (st[1] + a[1] - a[2] + swing + (economyOf(s).score - 58) / 1100));
      o.money = Math.max(0, o.money + gain);
      o.last = gain;
      if (o.adviser === 'cousin' && chance(0.04)) { const gone = Math.round(o.money * 0.12); o.money -= gone; h.council = clamp(h.council - 10, 0, 100); log(s, `Your cousin has gone to live somewhere warm, with ${fmtMoney(gone)} from the family office.`, 'money'); o.adviser = 'none'; }
      const pay = Math.round(o.money * o.allowance);
      o.money -= pay;
      if (p.age >= 18) p.money += Math.round(pay / 2);
      h.council = clamp(h.council + (o.allowance === 0.05 ? 5 : o.allowance === 0.02 ? 1 : -4), 0, 100);
      if (o.allowance === 0.05) for (const n of s.people) if (n.alive && ['child', 'sibling', 'grandchild', 'nibling'].includes(n.role)) adjustCloseness(n, 1);
    }
    h.council = clamp(h.council + rand(-3, 2), 0, 100);
    // What giving has done.
    if (h.given.hospital >= 1000000) adjust(s, { health: 1 });
    if (h.given.art >= 1000000) adjust(s, { happiness: 1 });
    if (h.given.streets >= 1000000) adjust(s, { karma: 1 });
    if (h.feud) { deed(s, -4); h.feud.heat++; if (h.feud.heat > 12) h.feud = null; }
    for (const r of h.rich) r.worth = Math.max(3000000, Math.round(r.worth * (1 + rand(-9, 14) / 100 + (economyOf(s).score - 60) / 600)));
    const before = houseTier(s);
    const was = fearTier(s);
    h.standing = clamp(Math.round(h.standing + (standingBase(s) + h.deeds - h.standing) * 0.3), 0, 1000);
    h.feared = clamp(Math.round(h.feared + (fearBase(s) + h.dread - h.feared) * 0.3), 0, 1000);
    h.best = Math.max(h.best, h.standing);
    if (houseTier(s) > before) log(s, `The ${h.name} is ${HOUSE_TIERS[houseTier(s)][1].toLowerCase()} now.`, 'milestone');
    if (houseTier(s) < before) log(s, `The ${h.name} has slipped. People still nod, but later.`, 'family');
    if (fearTier(s) > was) log(s, `The ${h.name} is ${['', 'whispered about', 'avoided', 'obeyed', 'simply called The Family'][fearTier(s)]}.`, 'crime');
    // Silence: people forget what they saw.
    if (fearTier(s) >= 2) addLawHeat(s, -fearTier(s) * 2);
    if (p.homes.length && !p.homes.some(x => x.id === h.seat)) h.seat = null;
    while (h.perks.length > perkSlots(s) && h.perks.length) h.perks.pop();
  }
});

/* ---------------- The family council, and trouble ---------------- */

const relative = s => s.people.filter(n => n.alive && n.age >= 18 && ['child', 'sibling', 'grandchild', 'nibling'].includes(n.role));
const hs = s => !!s.house && s.person.age >= 18;
const relName = c => c.name;
const pickRel = s => { const n = pick(relative(s)); return { id: n.id, name: n.first, role: roleLabel(n).toLowerCase() }; };
const relOf = (s, c) => s.people.find(n => n.id === c.id) || { closeness: 0 };
const FORTUNE_EVENTS = [
  { id: 'fo_money', minAge: 25, maxAge: 99, cooldown: 6, weight: 6, cond: s => hs(s) && relative(s).length > 0, setup: pickRel, title: 'A request', text: (s, c) => `Your ${c.role}, ${relName(c)}, has an idea for a restaurant on a boat. The boat has already been bought. The family is asked for ${fmtMoney(giftCost(s, 0.01))}.`, choices: [
    { label: 'Pay for the boat', effect: (s, c) => { payOrOwe(s.person, giftCost(s, 0.01)); adjustCloseness(relOf(s, c), 18); s.house.council = clamp(s.house.council + 6, 0, 100); if (chance(0.3)) { deed(s, 14); return 'It is fully booked until next spring. There is a dish named after you. It is a cold dish.'; } return 'It sank in August, during a wedding. Nobody was hurt, and everybody agrees that the soup was good.'; } },
    { label: 'Lend it, on paper', effect: (s, c) => { payOrOwe(s.person, Math.round(giftCost(s, 0.01) * 0.4)); adjustCloseness(relOf(s, c), 4); return `${relName(c)} read every line of the paper aloud, slowly, to make a point.`; } },
    { label: 'No', effect: (s, c) => { adjustCloseness(relOf(s, c), -16); s.house.council = clamp(s.house.council - 7, 0, 100); return `${relName(c)} said that Grandfather would have said yes. Grandfather said no to everything.`; } }] },
  { id: 'fo_wed', minAge: 25, maxAge: 99, cooldown: 9, weight: 5, cond: s => hs(s) && s.house.standing > 100 && relative(s).length > 0, setup: s => Object.assign(pickRel(s), { other: pick(s.house.rich).name }), title: 'An engagement', text: (s, c) => `Your ${c.role}, ${relName(c)}, wants to marry a ${c.other}. The ${c.other}s are not pleased. They have said so in the newspaper.`, choices: [
    { label: 'Give them your blessing, loudly', effect: (s, c) => { adjustCloseness(relOf(s, c), 22); if (chance(0.6)) { s.house.allied.push(c.other); deed(s, 25); return `By the third toast old ${c.other} was crying on your shoulder. You have a powerful friend, and a damp jacket.`; } s.house.feud = { with: c.other, heat: 0 }; return `The ${c.other}s sent back the invitation in small pieces. It is a feud, apparently.`; } },
    { label: 'Invite the other family to dinner first', effect: (s, c) => { payOrOwe(s.person, 20000); if (statCheck(s.person.stats.looks, 48, 'looks')) { s.house.allied.push(c.other); deed(s, 18); return 'It began with silence and ended with a photograph of everybody.'; } return 'You all agreed about the weather, and nothing else.'; } },
    { label: 'Forbid it', effect: (s, c) => { adjustCloseness(relOf(s, c), -35); scandal(s, 10); return `They married on a Tuesday, at a town hall, in raincoats. ${relName(c)} sent you one photograph. They look very happy.`; } }] },
  { id: 'fo_saved', minAge: 30, maxAge: 99, cooldown: 14, weight: 4, cond: s => hs(s) && s.house.council >= 55 && relative(s).some(n => n.closeness >= 60) && (s.person.debt > 20000 || s.person.stats.stress > 60 || s.house.feud), setup: s => { const n = pick(relative(s).filter(x => x.closeness >= 60)); return { id: n.id, name: n.first, role: roleLabel(n).toLowerCase() }; }, title: 'Somebody noticed', text: (s, c) => `Your ${c.role}, ${relName(c)}, let themselves in, put the kettle on, and said: "Right. What is it?"`, choices: [
    { label: 'Tell them everything', effect: (s, c) => { const help = Math.min(s.person.debt, 60000); s.person.debt -= help; adjust(s, { stress: -25, happiness: 10 }); adjustCloseness(relOf(s, c), 15); if (s.house.feud) { s.house.feud = null; return `${relName(c)} went to see the other family, alone, with a cake. It is over. Nobody will say what was in the cake.`; } return `It took until two in the morning.${help ? ` ${relName(c)} had brought a cheque, in case.` : ''} You slept.`; } },
    { label: 'Say that you are fine', effect: (s, c) => { adjustCloseness(relOf(s, c), -4); return `${relName(c)} washed two cups that were already clean, and left the light on in the hall.`; } }] },
  { id: 'fo_scandal', minAge: 25, maxAge: 99, cooldown: 7, weight: 5, cond: s => hs(s) && s.house.standing >= 150 && relative(s).length > 0, setup: pickRel, title: 'It is in the papers', text: (s, c) => `Your ${c.role}, ${relName(c)}, has been photographed asleep in a fountain. It is a listed fountain.`, choices: [
    { label: 'Laugh about it in public', effect: (s, c) => { if (statCheck(s.person.stats.looks, 52, 'looks')) { deed(s, 6); return 'You said the fountain had started it. People liked that.'; } scandal(s, 18); return 'Nobody else was laughing. You heard yourself, on the radio, laughing.'; } },
    { label: 'Pay for the fountain, and a new one', effect: s => { payOrOwe(s.person, 90000); scandal(s, 4); return 'There are now two fountains. Neither has had anybody in it since.'; } },
    { label: 'Send them abroad for a year', effect: (s, c) => { adjustCloseness(relOf(s, c), -18); scandal(s, 7); return `${relName(c)} writes from a mountain. The letters are short. There is a goat in all of them.`; } }] },
  { id: 'fo_feud', minAge: 25, maxAge: 99, cooldown: 10, weight: 4, cond: s => hs(s) && !s.house.feud && s.house.standing >= 200, setup: s => ({ other: pick(s.house.rich.filter(r => !s.house.allied.includes(r.name)).concat(s.house.rich[0])).name }), title: 'An insult', text: (s, c) => `At a dinner you were not at, old ${c.other} called your family "very good at selling things". Eleven people have rung to tell you.`, choices: [
    { label: 'Send a case of excellent wine', effect: s => { payOrOwe(s.person, 9000); deed(s, 9); return 'With a card: "Fresh from the shop." It was told at every table in the city by the weekend.'; } },
    { label: 'Answer in kind', effect: (s, c) => { s.house.feud = { with: c.other, heat: 0 }; deed(s, 5); adjust(s, { stress: 5 }); return `You called the ${c.other}s "very good at having had things". It is a feud.`; } },
    { label: 'Have somebody talk to him', cond: s => s.person.stats.crime >= 45, effect: (s, c) => { dread(s, 25); addLawHeat(s, 9); scandal(s, 6); return `Old ${c.other} wrote to apologise. The handwriting was not steady.`; } }] },
  { id: 'fo_commission', minAge: 25, maxAge: 99, once: true, weight: 14, cond: s => hs(s) && s.house.feared >= 600, title: 'An empty chair', text: () => 'A car you did not order takes you to a restaurant that is closed. There are six people at a table for seven. Nobody stands up, but they all move their glasses to make room.', choices: [
    { label: 'Sit down', effect: s => { dread(s, 90); addLawHeat(s, 10); adjust(s, { crime: 5, happiness: 6 }); return 'Nobody said what you had joined. Nobody ever will. The veal was extraordinary.'; } },
    { label: 'Stay standing', effect: s => { dread(s, 40); deed(s, 20); return 'You said that you preferred your own table. After a long time, the oldest one laughed. You walked home. Nobody followed you, and you noticed that.'; } }] }
];
for (const e of FORTUNE_EVENTS) { EVENTS.push(e); EVENTS_BY_ID[e.id] = e; }

/* ---------------- Screens ---------------- */

function crestSvg(s, size) {
  const c = s.house.crest;
  return `<div class="crest" style="width:${size}px;height:${size * 1.15}px"><svg viewBox="0 0 20 23" shape-rendering="crispEdges" width="100%" height="100%" aria-hidden="true"><path d="M1 1h18v12h-1v3h-2v2h-2v2h-2v2H8v-2H6v-2H4v-2H2v-3H1z" fill="#2c2320"/><path d="M2 2h16v10h-1v3h-2v2h-2v2h-2v2H9v-2H7v-2H5v-2H3v-3H2z" fill="${SHIELDS[c.shield]}"/><path d="M2 2h16v2H2z" fill="#e3c06a"/></svg>${px(SIGNS[c.sign], 'xl')}</div>`;
}
function ladder(list, v, cls) {
  const i = tierAt(list, v);
  const next = list[i + 1];
  return `<div class="person-top"><b>${list[i][1]}</b><span>${v} / 1,000</span></div><span class="meter ${cls}" style="display:block;margin:6px 0 4px"><i style="width:${v / 10}%"></i></span><div class="small muted">${next ? `${next[1]} at ${next[0]}.` : 'There is nothing above this.'}</div>`;
}
function renderHouse() {
  const h = G.house;
  if (!h) return `<div class="card"><h2>The House</h2><p class="small muted" style="margin:0 0 10px">Rich people die. Families do not have to. Found a House, and what you do for its name is kept by whoever comes next.</p>${kvRow('Net worth', fmtMoney(netWorth(G)))}${kvRow('Family legacy points', G.legacyTotal || 0)}<div class="opts" style="margin-top:10px">${optionButton({ label: 'Found your House', icon: '👑', act: 'popup_open', args: ['house_new'], locked: houseBlocker(G) })}</div></div>`;
  const rank = richList(G).findIndex(x => x.you) + 1;
  const dark = G.person.stats.crime >= 40 || h.feared > 60 || G.person.crime.career;
  const seat = G.person.homes.find(x => x.id === h.seat);
  const op = (label, icon, desc, popup, locked) => optionButton({ label, icon, desc, act: 'popup_open', args: [popup], locked });
  return `<div class="card house-card">${crestSvg(G, 78)}<div class="dev-name">${esc(h.name)}</div><div class="quote muted">"${esc(h.motto)}"</div><div class="small muted">Since ${h.year}</div></div>
    <div class="card"><h2>Standing</h2>${ladder(HOUSE_TIERS, h.standing, 'fill-good')}</div>
    ${dark ? `<div class="card"><h2>Feared</h2>${ladder(FEAR_TIERS, h.feared, 'fill-bad')}<div class="small muted">${['', 'Shopkeepers know the name.', 'People forget what they saw: heat fades faster.', 'Judges listen when you are in court.', 'The city asks before it does anything.'][fearTier(G)]}</div></div>` : ''}
    <div class="card"><h2>The family</h2>${kvRow('Seat', seat ? esc(seat.name) : 'None chosen')}${kvRow('Rich list', `Number ${rank}`)}${kvRow('Council', h.council >= 65 ? 'Fond of you' : h.council >= 35 ? 'Patient' : 'Meeting without you')}${h.feud ? kvRow('Feud', `With the ${h.feud.with}s`) : ''}${h.allied.length ? kvRow('Friends', [...new Set(h.allied)].slice(-3).join(', ')) : ''}
      <div class="opts" style="margin-top:10px">${op('The season', '🎩', 'Four evenings a year.', 'house_season')}${op('What the next one starts with', '🎁', `${h.perks.length} of ${perkSlots(G)} chosen.`, 'house_perks')}${dark ? op('Dark deeds', '🕶️', 'Crimes that make people fear your family.', 'house_dark') : ''}${op('The rich list', '📜', 'Compare yourself with twenty other families.', 'house_rich')}${op('Crest and seat', '🛡️', 'Colours, animal, address.', 'house_look')}</div></div>`;
}
function renderGiving() {
  const h = G.house;
  return `<div class="card"><h2>Giving</h2><p class="small muted" style="margin:0 0 10px">Each once a year. At $1 million it changes the city. At $5 million they name something after you.</p><div class="opts">${Object.entries(GIVING).map(([id, g]) => optionButton({ label: g.label, icon: g.icon, desc: h.given[id] >= 1000000 ? g.done : g.desc, fx: h.given[id] ? [[`${shortMoney(h.given[id])} given`]] : [], act: 'popup_open', args: ['house_give', id], locked: houseOnce(G, 'give_' + id) })).join('')}</div></div>
    <div class="card"><h2>Boards: ${h.boards.length} of ${boardSeats(G)} seats</h2><div class="opts">${Object.entries(BOARDS).map(([id, b]) => optionButton({ label: `${b.label}${onBoard(G, id) ? ', your seat' : ''}`, icon: b.icon, desc: b.perk, act: 'popup_open', args: ['house_board', id], fx: onBoard(G, id) && !usedThisYear(G, 'house_vote_' + id) ? [['One vote waiting']] : [] })).join('')}</div></div>`;
}
function renderOffice() {
  const o = G.house.office;
  return `<div class="card"><h2>Family office</h2>${o ? `<div class="networth">${fmtMoney(o.money)}</div>${kvRow('Last year', `<span class="${o.last < 0 ? 'debt' : 'gain'}">${o.last < 0 ? '-' : '+'}${fmtMoney(Math.abs(o.last))}</span>`)}${kvRow('Style', OFFICE_STYLES[o.style][0])}${kvRow('Adviser', ADVISERS[o.adviser][0])}${kvRow('Paid to the family', `${Math.round(o.allowance * 100)}% a year`)}` : '<p class="small muted" style="margin:0">Money that works without you. It belongs to the family, and passes on untaxed.</p>'}<div class="opts" style="margin-top:10px">${optionButton({ label: o ? 'Give instructions' : 'Open a family office', icon: '🏛️', act: 'popup_open', args: ['house_office'], locked: !o && houseTier(G) < 2 ? 'Needs standing of 350.' : null })}</div></div>${renderStaff()}`;
}
// Ancestors above, you in the middle, the rest of the family around you.
function renderTree() {
  const p = G.person;
  const face = (look, age, name, sub, id, dead) => `<button class="kin ${dead ? 'deceased' : ''}" ${id ? actAttr('popup_open', 'person', id) : 'disabled'}><span class="avatar">${renderAvatar(look, age, hashId(name) % 6)}</span><b>${esc(name)}</b><small>${sub}</small></button>`;
  const row = (title, html) => html ? `<p class="eyebrow center">${title}</p><div class="tree-row">${html}</div>` : '';
  const of2 = roles => G.people.filter(n => roles.includes(n.role)).map(n => face(lookFor(n), n.age, n.first, `${roleLabel(n)}, ${n.alive ? n.age : 'gone'}`, n.alive ? n.id : null, !n.alive)).join('');
  return `<div class="card tree">${row('Before you', G.lineage.slice(-6).map(l => face(l.look || { skin: p.look.skin, hair: 2, style: 0 }, l.age, l.name.split(' ')[0], `${l.born} to ${l.died}`)).join(''))}${row('Parents', of2(['mother', 'father']))}
    ${row('Your generation', face(p.look, p.age, p.first, `You, ${p.age}`) + of2(['spouse', 'partner', 'sibling']))}${row('The next one', of2(['child', 'nibling']))}${row('And the one after', of2(['grandchild']))}</div>`;
}
const houseShown = s => s.person.age >= 18 && (!!s.house || s.generation >= 2 || netWorth(s) >= 1000000);
registerTab({ id: 'house', label: 'The House', order: 61, show: houseShown, render: () => renderHouse() });
registerTab({ id: 'giving', label: 'Giving', order: 62, show: s => houseShown(s) && !!s.house, render: () => renderGiving() });
registerTab({ id: 'office', label: 'Office', order: 63, show: s => houseShown(s) && !!s.house, render: () => renderOffice() });
registerTab({ id: 'tree', label: 'Family tree', order: 31, show: s => s.person.age >= 4, render: () => renderTree() });
