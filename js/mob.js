/* ============================================================
   SECOND CHANCE - organised crime, inside the life

   The old mafia game, rebuilt in the life's own screens: gigs, an
   outfit to join or found, people under you, rackets, streets, and
   money that needs cleaning. Each option is one press a year.

   person.mob = { dirty, out: null | { id, name, own, rank 0-4, standing,
     chief: { first, last, nature, age }, since }, men: [{ id, first, last,
     role, skill, loyal }], rackets: [{ id, kind, level, cond, boss, boost }],
     gangs: [{ id, name, nature, power, rel, war, truce }], turf: [{ name,
     who: 'you' | gang id | null, hold }], probe 0-100, gigs: [ids], cands,
     way, last, took, won }
   crime.career is true while you are in the life. law.heat is what the
   street police think of you; probe is what the serious ones know.
   Words and numbers are in js/mob_data.js.
   ============================================================ */

const RACKET_SLOTS = [1, 2, 4, 6, 10];
const MEN_MAX = [0, 2, 5, 9, 16];
const MOB_CUT = [0.4, 0.3, 0.24, 0.15, 0];
const MOB_UP = [[45, 35], [55, 48], [66, 60]]; // standing and Street Smarts for the next chair
const MAX_LEVEL = 5;
const GIGS_A_YEAR = 3;

const freshMob = () => ({ dirty: 0, out: null, men: [], rackets: [], gangs: null, turf: null, probe: 0, gigs: [], cands: [], way: 'earn', last: 0, took: 0, won: false });
const newSoldier = (lo, hi) => { const g = pick(['male', 'female']); return { id: uid('m'), first: firstNameFor(g), last: pick(LAST_NAMES), role: pick(Object.keys(MOB_ROLES)), skill: rand(lo, hi), loyal: rand(38, 68) }; };
const mobChief = () => { const g = pick(['male', 'female']); return { first: firstNameFor(g), last: pick(LAST_NAMES), nature: pick(Object.keys(MOB_NATURES)), age: rand(48, 72) }; };
function ensureMob(s) {
  const p = s.person;
  p.mob = Object.assign(freshMob(), p.mob || {});
  const c = p.crime;
  if (c.state) { p.mob = fromOldMafia(s, c.state); c.state = null; }
  if (c.inherit && c.inherit.state) c.inherit = { from: c.inherit.from, mob: fromOldMafia(s, c.inherit.state) };
  delete c.monthsLeft; delete c.openNow;
}
function ensureTown(s) {
  const m = s.person.mob;
  if (m.gangs) return;
  const names = MOB_NAMES.slice().sort(() => Math.random() - 0.5);
  m.gangs = [0, 1, 2].map(i => ({ id: 'g' + i, name: names[i], nature: Object.keys(MOB_NATURES)[(i + rand(0, 3)) % 4], power: rand(34, 62), rel: rand(-10, 10), war: false, truce: 0 }));
  const who = ['g0', 'g0', 'g1', 'g1', 'g2', 'g2', null, null].sort(() => Math.random() - 0.5);
  m.turf = TURF_NAMES.map((name, i) => ({ name, who: who[i], hold: 0 }));
}
// A save from when the mafia game was a game of its own.
function fromOldMafia(s, old) {
  const m = freshMob();
  const keep = s.person.mob;
  const pl = old.player || {};
  const cash = pl.cash || {};
  m.dirty = Math.max(0, Math.round(cash.dirty || 0));
  // What it owned there comes across as money.
  for (const b of old.ownedBusinesses || []) m.dirty += Math.round((b.invested || b.purchasePrice || 0) * 0.8);
  m.probe = clamp(Math.round(((pl.heat || {}).feds || 0) / 2), 0, 80);
  const rank = clamp(['Associate', 'Soldier', 'Capo', 'Underboss', 'Boss'].indexOf(pl.rank), 0, 4);
  s.person.mob = m;
  ensureTown(s);
  if (s.person.crime.career || rank > 0) {
    const aff = pl.affiliation || {};
    const name = aff.gangId && old.gangs && old.gangs[aff.gangId] ? old.gangs[aff.gangId].name : null;
    joinOutfit(s, m.gangs[0].id);
    m.out.rank = rank; m.out.standing = 60;
    if (name) m.out.name = String(name).slice(0, 40);
    const n = Math.min(MEN_MAX[rank], (pl.crew || {}).size || 0);
    for (let i = 0; i < n; i++) m.men.push(newSoldier(40, 70));
    if ((pl.extortionRackets || []).length) m.rackets.push(newRacket('shops'));
    if (rank >= 1 && pl.operations) m.rackets.push(newRacket('green'));
  }
  s.person.mob = keep;
  return m;
}

/* ---------------- Dirty money ---------------- */

const dirtyCash = s => (s.person.mob ? s.person.mob.dirty : 0);
function takeDirty(s, v) { s.person.mob.dirty = Math.max(0, Math.round(s.person.mob.dirty - v)); }
const mobCan = (s, v) => dirtyCash(s) + Math.max(0, s.person.money) >= v;
function mobPay(s, v) { const d = Math.min(dirtyCash(s), v); takeDirty(s, d); s.person.money -= Math.round(v - d); }
const mobNeeds = (s, v) => (mobCan(s, v) ? null : `Needs ${fmtMoney(v)}. Dirty money counts.`);
function probeUp(s, v) { const m = s.person.mob; m.probe = clamp(m.probe + (v > 0 && m.men.some(x => x.role === 'talker') ? v * 0.8 : v), 0, 100); }
const mobRank = s => (s.person.mob.out ? s.person.mob.out.rank : -1);
const probeWord = v => (v >= 80 ? 'The police are close to arresting you' : v >= 55 ? 'The police are watching you' : v >= 30 ? 'The police have opened a file on you' : v >= 10 ? 'The police know your name' : 'The police are not looking at you');
function mobBlock(s) { const p = s.person; return p.prison ? 'You are inside.' : p.law.case ? 'You have a court date. Not now.' : null; }
const mobName = m => `${esc(m.first)} ${esc(m.last)}`;

/* ---------------- Gigs ---------------- */

function freshGigs(s) {
  const st = s.person.stats.crime;
  s.person.mob.gigs = GIGS_MOB.filter(g => g.street <= st + 8).sort((a, b) => b.street - a.street).slice(0, 9).sort(() => Math.random() - 0.5).slice(0, 5).sort((a, b) => a.street - b.street).map(g => g.id);
}
const gigOdds = (s, g) => clamp(56 + (s.person.stats.crime - g.diff) * 0.85 - (s.person.law.heat > 50 ? 8 : 0), 10, 92);
function mobGigBlock(s, g) { return mobBlock(s) || (usedThisYear(s, 'gig_' + g.id) ? 'Done this year.' : (s.used.mobGigs || 0) >= GIGS_A_YEAR ? 'Three a year. You do have to sleep.' : s.person.stats.crime < g.street ? `Needs Street Smarts of ${g.street}. Yours is ${Math.round(s.person.stats.crime)}.` : null); }
registerPopup('gig', (s, id) => { const g = GIGS_MOB.find(x => x.id === id); return g && { title: g.name, icon: g.icon, text: g.line, html: kvRow('It pays', `${fmtMoney(g.lo)} to ${fmtMoney(g.hi)}`) + kvRow('Your chances', jobWord(gigOdds(s, g))) + '<div style="height:10px"></div>', options: [{ label: 'I will do it', icon: g.icon, act: 'gig_go', args: [id], locked: mobGigBlock(s, g) }], close: 'Not this one' }; });
registerAct('gig_go', (s, id) => { const g = GIGS_MOB.find(x => x.id === id); if (!g || mobGigBlock(s, g)) return null; markUsed(s, 'gig_' + id); s.used.mobGigs = (s.used.mobGigs || 0) + 1; return { popup: 'gig_scene', args: [id] }; });
registerPopup('gig_scene', (s, id) => { const g = GIGS_MOB.find(x => x.id === id); return g && { title: g.name, icon: g.icon, text: g.scene[0], options: g.scene.slice(1).map((r, i) => ({ label: r[0], icon: '', act: 'gig_reply', args: [id, i] })), close: null }; });
POPUP_LEAVE.gig_scene = (s, id) => { markUsed(s, 'gigd_' + id); const o = s.person.mob.out; if (o) o.standing = clamp(o.standing - 4, 0, 100); return { ok: false, title: 'You went home', text: 'You put it down where it was, and went home, not quickly. Somebody else will have to do it. They will mention that.' }; };
registerAct('gig_reply', (s, id, i) => {
  const g = GIGS_MOB.find(x => x.id === id);
  const r = g && g.scene[i + 1];
  if (!r || !usedThisYear(s, 'gig_' + id) || usedThisYear(s, 'gigd_' + id)) return null;
  markUsed(s, 'gigd_' + id);
  const m = s.person.mob;
  const good = chance(clamp(4 + gigOdds(s, g) * 0.6 + s.person.stats[r[1]] * 0.42, 8, 94) / 100);
  if (!good) {
    addLawHeat(s, 5 + Math.round(g.street / 7)); adjust(s, { stress: 7, crime: 1 });
    if (m.out) m.out.standing = clamp(m.out.standing - 4, 0, 100);
    if (chance(0.42)) { log(s, `${g.name}: it went wrong.`, 'crime'); openCase(s, g.street >= 44 ? 'conspiracy' : 'handling stolen goods', g.street >= 50 ? 3 : g.street >= 26 ? 2 : 1); return null; }
    return { ok: false, title: 'Not like that', text: r[3] };
  }
  const pay = rand(g.lo, g.hi);
  if (pay > 5000) m.dirty += pay; else s.person.money += pay;
  m.took += pay;
  adjust(s, { crime: 2 + Math.round(g.street / 25), karma: -2, stress: 1, happiness: 2 });
  addLawHeat(s, 1 + Math.round(g.street / 18));
  if (m.out) m.out.standing = clamp(m.out.standing + 5, 0, 100);
  else if (m.gangs) pick(m.gangs).rel += 6;
  return { ok: true, title: pay > 5000 ? `${fmtMoney(pay)}, dirty money` : fmtMoney(pay), text: r[2] };
});

/* ---------------- The outfit ---------------- */

function joinOutfit(s, gid) {
  const m = s.person.mob;
  const g = m.gangs.find(x => x.id === gid);
  if (!g) return null;
  m.out = { id: g.id, name: g.name, own: false, rank: 0, standing: 35, chief: Object.assign(mobChief(), { nature: g.nature }), since: s.person.age, power: g.power };
  m.gangs = m.gangs.filter(x => x !== g);
  for (const t of m.turf) if (t.who === gid) { t.who = 'you'; t.hold = 60; }
  s.person.crime.career = true;
  s.person.flags.inMob = true;
  return m.out;
}
function leaveOutfit(s) {
  const m = s.person.mob;
  const o = m.out;
  if (!o) return;
  m.gangs.push({ id: o.id, name: o.name, nature: o.chief ? o.chief.nature : 'loud', power: o.power || 40, rel: o.own ? 0 : -20, war: false, truce: 0 });
  for (const t of m.turf) if (t.who === 'you') { t.who = o.id; t.hold = 0; }
  m.out = null; m.men = [];
}
const canJoin = (s, g) => mobBlock(s) || (s.person.age < 16 ? 'From age 16.' : s.person.stats.crime < 25 ? `They want Street Smarts of 25. Yours is ${Math.round(s.person.stats.crime)}.` : g && g.rel <= -40 ? 'Not after what you did.' : null);
const FOUND_COST = 50000;
const canFound = s => mobBlock(s) || (s.person.age < 21 ? 'From age 21.' : s.person.stats.crime < 60 ? `Needs Street Smarts of 60. Yours is ${Math.round(s.person.stats.crime)}.` : crewOf(s).length < 2 ? 'Needs two people in your crew.' : mobNeeds(s, FOUND_COST));
registerPopup('mob_join', s => { ensureTown(s); return { title: 'Join a gang', icon: '🚪', text: 'Three gangs run this town. Pick one to join, or start your own.', options: s.person.mob.gangs.map(g => ({ label: g.name, icon: '🎩', desc: `The boss is ${MOB_NATURES[g.nature][0]}. They control: ${s.person.mob.turf.filter(t => t.who === g.id).map(t => t.name).join(', ') || 'nothing'}.`, act: 'mob_in', args: [g.id], locked: canJoin(s, g) })).concat([{ label: 'Start your own', icon: '👑', desc: 'You are the boss from the start, with one area and two people.', fx: [[fmtMoney(FOUND_COST), 'cost']], act: 'popup_open', args: ['mob_found'], locked: canFound(s) }]) }; });
registerAct('mob_in', (s, gid) => {
  const m = s.person.mob;
  const g = m.gangs && m.gangs.find(x => x.id === gid);
  if (!g || m.out || canJoin(s, g)) return null;
  const o = joinOutfit(s, gid);
  log(s, `You were let in by ${o.name}.`, 'milestone');
  return { ok: true, title: o.name, text: `There was a table, a lamp, and ${o.chief.first} ${o.chief.last}, who is ${MOB_NATURES[o.chief.nature][0]}. "You can start," they said, "by moving my car."` };
});
registerPopup('mob_found', s => ({ title: 'Name your gang', icon: '👑', options: MOB_NAMES.filter(n => !(s.person.mob.gangs || []).some(g => g.name === n)).slice(0, 7).map(n => ({ label: n, icon: '🎩', act: 'mob_start', args: [n], locked: canFound(s) })) }));
registerAct('mob_start', (s, name) => {
  const m = s.person.mob;
  if (m.out || !MOB_NAMES.includes(name) || canFound(s)) return null;
  ensureTown(s);
  mobPay(s, FOUND_COST);
  m.out = { id: 'own', name, own: true, rank: 4, standing: 60, chief: null, since: s.person.age, power: 8 };
  const t = m.turf.find(x => !x.who) || m.turf[0];
  t.who = 'you'; t.hold = 45;
  m.men.push(newSoldier(45, 65), newSoldier(45, 65));
  for (const g of m.gangs) g.rel -= 12;
  s.person.crime.career = true; s.person.flags.inMob = true;
  log(s, `You started ${name}, in one room, with four chairs.`, 'milestone');
  return { ok: true, title: name, text: `Four chairs, one lamp, and ${t.name}. Somebody has already written the name on the wall, and spelt it right.` };
});

const chairBlock = s => { const o = s.person.mob.out; if (!o || o.rank !== 3) return 'Only an Underboss can do this.'; return usedThisYear(s, 'mob_up') ? 'Once a year.' : o.standing < 60 ? `Needs respect of 60. Yours is ${Math.round(o.standing)}.` : s.person.mob.men.length < 4 ? 'Needs 4 people under you.' : null; };
const upBlock = s => { const o = s.person.mob.out; const need = MOB_UP[o.rank]; return mobBlock(s) || (usedThisYear(s, 'mob_up') ? 'You asked this year.' : s.person.age - o.since < 2 ? 'You need 2 years at this rank first.' : o.standing < need[0] ? `Needs respect of ${need[0]}. Yours is ${Math.round(o.standing)}.` : s.person.stats.crime < need[1] ? `Needs Street Smarts of ${need[1]}. Yours is ${Math.round(s.person.stats.crime)}.` : null); };
function takeChair(s, how) {
  const o = s.person.mob.out;
  o.rank = 4; o.since = s.person.age; o.chief = null; o.standing = 55;
  adjust(s, { happiness: 10, stress: 12 });
  log(s, `${how} You are the boss of ${o.name}.`, 'milestone');
}
registerAct('mob_up', s => {
  const m = s.person.mob;
  const o = m.out;
  if (!o || o.rank > 2 || upBlock(s)) return null;
  markUsed(s, 'mob_up');
  const need = MOB_UP[o.rank];
  if (!chance(clamp(0.45 + (o.standing - need[0]) / 70, 0.3, 0.92))) { o.standing = clamp(o.standing - 5, 0, 100); return { ok: false, title: 'Not yet', text: pick(['"You are in a hurry," they said. "People in a hurry leave things behind."', 'There was a long silence, and then somebody offered you a biscuit.']) }; }
  o.rank++; o.since = s.person.age; o.standing = clamp(o.standing - 12, 0, 100);
  adjust(s, { happiness: 9, crime: 3 });
  log(s, `${o.name} made you ${MOB_RANKS[o.rank][0].toLowerCase()}.`, 'milestone');
  return { ok: true, title: MOB_RANKS[o.rank][0], text: `They all stood up, and then they all kissed you, on both cheeks, and one of them had been eating onions. ${MOB_RANKS[o.rank][1]}` };
});
registerPopup('mob_coup', s => { const o = s.person.mob.out; return o && o.rank === 3 && { title: 'Become the boss by force', icon: '👑', text: `${o.chief.first} ${o.chief.last} is ${o.chief.age}, and ${MOB_NATURES[o.chief.nature][0]}, and not going anywhere. If it fails, you are thrown out of the gang and badly hurt.`, html: kvRow('Your chances', jobWord(Math.round(coupOdds(s) * 100))) + '<div style="height:10px"></div>', options: [{ label: 'Do it tonight', icon: '🌙', act: 'mob_coup', args: [], locked: mobBlock(s) || chairBlock(s) }], close: 'Wait' }; });
function coupOdds(s) { const m = s.person.mob; return clamp(0.2 + (m.out.standing - 60) / 110 + m.men.reduce((t, x) => t + x.loyal, 0) / 1600 + (m.out.chief.age > 68 ? 0.1 : 0), 0.12, 0.8); }
registerAct('mob_coup', s => {
  const m = s.person.mob;
  if (!m.out || mobBlock(s) || chairBlock(s)) return null;
  markUsed(s, 'mob_up');
  const old = m.out.chief;
  if (chance(coupOdds(s))) { adjust(s, { karma: -12, crime: 5 }); takeChair(s, `${old.first} ${old.last} has retired, to an island.`); return { ok: true, title: 'The chair', text: `${old.first} looked round the table, and then at you, and put on their coat. It was a warm evening. "It is a hard chair," they said.` }; }
  adjust(s, { health: -28, stress: 20 }); const n = m.out.name; leaveOutfit(s); const g = m.gangs.find(x => x.name === n); if (g) g.rel = -80;
  s.person.crime.career = m.rackets.length > 0;
  log(s, `You tried to take the chair at ${n}. It is still taken.`, 'crime');
  return { ok: false, title: 'It was still taken', text: 'Four of your own people were at the table. They were not sitting on your side of it. You woke up in a hospital, in another town, with somebody else\'s name on your wrist.' };
});

registerPopup('mob_orders', s => { const o = s.person.mob.out; if (!o || o.rank > 3) return null; const l = ordersNow(s); return { title: 'A job for the boss', icon: '📜', text: `${o.chief.first} wants one of these done. If it works you gain respect. If it fails you lose some.`, options: l.map(i => { const x = ORDERS[i]; return { label: x[0], icon: x[1], desc: x[2], fx: [[jobWord(orderOdds(s, x)), orderOdds(s, x) < 45 ? 'down' : ''], [`Respect +${x[5]}`]].concat(x[6] ? [[`${fmtMoney(x[6])} dirty money`]] : []), act: 'mob_order', args: [i], locked: mobBlock(s) || (usedThisYear(s, 'mob_order') ? 'One a year.' : null) }; }) }; });
const ordersNow = s => [0, 1, 2].map(i => (hashId(`${s.person.age}${s.person.mob.out.name}`) + i * 3) % ORDERS.length);
const orderOdds = (s, x) => clamp(52 + (s.person.stats[x[3]] - x[4]) * 0.9, 12, 92);
registerAct('mob_order', (s, i) => {
  const m = s.person.mob;
  const x = ORDERS[i];
  if (!m.out || !x || m.out.rank > 3 || !ordersNow(s).includes(i) || mobBlock(s) || usedThisYear(s, 'mob_order')) return null;
  markUsed(s, 'mob_order');
  if (chance(orderOdds(s, x) / 100)) { m.out.standing = clamp(m.out.standing + x[5], 0, 100); m.dirty += x[6]; probeUp(s, x[7]); adjust(s, { crime: 3, karma: -2, stress: 3 }); return { ok: true, title: 'Done', text: x[8] }; }
  m.out.standing = clamp(m.out.standing - 8, 0, 100); probeUp(s, Math.max(3, x[7] + 3)); adjust(s, { stress: 8, health: x[3] === 'fitness' ? -9 : 0 });
  return { ok: false, title: 'Ah', text: x[9] };
});
registerAct('mob_lunch', s => {
  const m = s.person.mob;
  if (!m.out || !m.out.chief || mobBlock(s) || usedThisYear(s, 'mob_lunch')) return null;
  markUsed(s, 'mob_lunch');
  const n = m.out.chief.nature;
  if (statCheck(s.person.stats[{ old: 'karma', greedy: 'smarts', careful: 'smarts', loud: 'looks' }[n]] + 12, 50)) { m.out.standing = clamp(m.out.standing + 9, 0, 100); adjust(s, { happiness: 3 }); return { ok: true, title: 'Sunday', text: { old: 'You stood up when the grandmother came in. Nobody else did. It was noticed.', greedy: 'You brought your own wine, and left the rest of it there.', careful: 'You did not ask one question. They saw you not asking.', loud: 'There was singing. You knew the second verse.' }[n] }; }
  m.out.standing = clamp(m.out.standing - 5, 0, 100);
  return { ok: false, title: 'Sunday', text: { old: 'You put your elbows on the table.', greedy: 'You had seconds. You saw them count it.', careful: 'You asked what was behind the door.', loud: 'You did not laugh. It turned out that it had been the joke.' }[n] };
});
registerPopup('mob_kick', s => ({ title: 'Give the boss extra', icon: '✉️', text: `You have ${fmtMoney(dirtyCash(s))} of dirty money. Every ${fmtMoney(5000)} gives 1 respect, up to 20.`, html: amountBox('How much?'), options: [{ label: 'Give it', icon: '💵', act: 'mob_kick', args: [], locked: usedThisYear(s, 'mob_kick') ? 'Once a year.' : dirtyCash(s) < 1000 ? 'You have no dirty money to give.' : null }] }));
registerAct('mob_kick', s => { const m = s.person.mob; if (!m.out || m.out.own || usedThisYear(s, 'mob_kick')) return null; const v = amountTyped(dirtyCash(s)); BIZ_AMOUNT = ''; if (v < 1) return { ok: false, text: 'Type an amount first.', stay: true }; markUsed(s, 'mob_kick'); takeDirty(s, v); m.out.standing = clamp(m.out.standing + clamp(Math.round(v / 5000), 1, 20), 0, 100); return { ok: true, title: 'On the table', text: 'Nobody counted it while you were there. They counted it before you had reached the stairs.' }; });
registerAct('mob_way', (s, w) => { const m = s.person.mob; if (mobRank(s) !== 4 || !MOB_WAYS[w] || usedThisYear(s, 'mob_way')) return null; markUsed(s, 'mob_way'); m.way = w; return { ok: true, title: MOB_WAYS[w][0], text: { quiet: 'You turned the lamp down. Everybody understood.', earn: '"More," you said. It is a short speech, and they like it.', push: 'You put a map on the table, and a finger on the map.' }[w], stay: true }; });
registerPopup('mob_way', s => ({ title: 'How should the gang work?', icon: '🧭', options: Object.entries(MOB_WAYS).map(([k, w]) => ({ label: w[0], icon: w[1], desc: w[2], act: 'mob_way', args: [k], locked: s.person.mob.way === k ? 'As it is now.' : usedThisYear(s, 'mob_way') ? 'Once a year.' : null })) }));
registerPopup('mob_out', s => { const o = s.person.mob.out; return { title: 'Leave crime', icon: '🌅', text: `You lose your illegal businesses${o ? ', your people and your place in the gang' : ''}. You keep your dirty money.${o && o.rank > 0 ? ' The gang may hurt you for leaving.' : ''}`, options: [{ label: 'Leave for good', icon: '🚶', act: 'mob_leave', args: [], locked: mobBlock(s) }], close: 'Stay' }; });
registerAct('mob_leave', s => {
  if (mobBlock(s) || !s.person.crime.career) return null;
  const m = s.person.mob;
  const risk = m.out ? (m.out.rank * 0.09) + (50 - m.out.standing) / 200 : 0;
  const res = goStraight(s);
  if (chance(clamp(risk, 0, 0.55))) { adjust(s, { health: -22, stress: 14 }); return { ok: true, title: 'Out', text: 'There were two of them, at the bottom of the stairs. It took a minute. "He says goodbye," said one, and helped you to find your glasses.' }; }
  return { ok: true, title: 'Out', text: `${res.text} It is very quiet in the mornings. There are birds. There were always birds.` };
});

/* ---------------- People under you ---------------- */

const menMax = s => (mobRank(s) < 0 ? 0 : MEN_MAX[mobRank(s)]);
const hiresMax = s => (s.person.mob.men.some(x => x.role === 'finder') ? 2 : 1);
const hireBlock = s => mobBlock(s) || (s.person.mob.men.length >= menMax(s) ? (mobRank(s) < 1 ? 'You can hire from the rank of Soldier.' : 'You are full. A higher rank allows more people.') : (s.used.mobHire || 0) >= hiresMax(s) ? 'You have hired this year.' : mobNeeds(s, 5000));
registerPopup('mob_hire', s => { const m = s.person.mob; if (!m.cands.length) m.cands = [0, 1, 2].map(() => newSoldier(m.men.some(x => x.role === 'finder') ? 45 : 30, 78)); return { title: 'Hire somebody', icon: '🤜', text: `${m.men.length} of ${menMax(s)} people. ${fmtMoney(5000)} to hire, then $9,000 a year each.`, options: m.cands.map(c => ({ label: mobName(c), icon: MOB_ROLES[c.role][1], desc: `${MOB_ROLES[c.role][0]}. ${MOB_ROLES[c.role][2]}`, fx: [[`Skill ${c.skill}`], [`Loyalty ${c.loyal}`, c.loyal < 45 ? 'down' : '']], act: 'mob_hire', args: [c.id], locked: hireBlock(s) })) }; });
registerAct('mob_hire', (s, id) => { const m = s.person.mob; const c = m.cands.find(x => x.id === id); if (!c || hireBlock(s)) return null; s.used.mobHire = (s.used.mobHire || 0) + 1; mobPay(s, 5000); m.cands = m.cands.filter(x => x !== c); m.men.push(c); return { ok: true, title: c.first, text: pick([`${c.first} wiped their feet. You liked that.`, `"What do I do?" said ${c.first}. "Stand there," you said. ${c.first} stood there extremely well.`]), stay: true }; });
registerPopup('mob_man', (s, id) => {
  const m = s.person.mob;
  const c = m.men.find(x => x.id === id);
  if (!c) return null;
  const used = mobBlock(s) || (usedThisYear(s, 'mm_' + id) ? 'Once a year.' : null);
  const r = m.rackets.find(x => x.boss === id);
  return { title: mobName(c), icon: MOB_ROLES[c.role][1], text: `${MOB_ROLES[c.role][0]}. ${MOB_ROLES[c.role][2]}`, html: statBar('Skill', c.skill) + statBar('Loyalty', c.loyal) + kvRow('Runs', r ? RACKETS[r.kind].name : 'Nothing yet') + '<div style="height:8px"></div>', options: [
    { label: 'Pay a bonus', icon: '💵', fx: [['$6,000', 'cost'], ['Loyalty +15']], act: 'mob_man_do', args: [id, 'pay'], locked: used || mobNeeds(s, 6000) }, { label: 'Train them', icon: '🎯', desc: 'Free. They get better at their work.', fx: [['Skill +5 to 11']], act: 'mob_man_do', args: [id, 'train'], locked: used }, { label: 'Spend time with them', icon: '🍲', fx: [['Loyalty +8']], act: 'mob_man_do', args: [id, 'talk'], locked: used },
    { label: 'Put in charge of a business', icon: '🔑', desc: 'A business with somebody in charge earns more.', act: 'popup_open', args: ['mob_charge', id], locked: m.rackets.length ? null : 'You have no illegal businesses yet.' }, { label: 'Let them go', icon: '🚪', act: 'mob_man_do', args: [id, 'drop'] }] };
});
registerAct('mob_man_do', (s, id, w) => {
  const m = s.person.mob;
  const c = m.men.find(x => x.id === id);
  if (!c) return null;
  if (w === 'drop') { m.men = m.men.filter(x => x !== c); for (const r of m.rackets) if (r.boss === id) r.boss = null; if (c.loyal < 35 && chance(0.4)) { probeUp(s, 12); return { ok: false, title: c.first, text: `${c.first} shook your hand, and went down the stairs, and across the road, and into the police station.` }; } return { ok: true, title: c.first, text: `${c.first} is going to open a shop for lamps.` }; }
  if (mobBlock(s) || usedThisYear(s, 'mm_' + id) || (w === 'pay' && !mobCan(s, 6000))) return null;
  markUsed(s, 'mm_' + id);
  if (w === 'pay') { mobPay(s, 6000); c.loyal = clamp(c.loyal + 15, 0, 100); return { ok: true, title: c.first, text: `${c.first} put it inside a hat, and put on the hat.`, stay: true }; }
  if (w === 'train') { c.skill = clamp(c.skill + rand(5, 11), 0, 100); return { ok: true, title: c.first, text: `${c.first} wrote it down. You made ${c.first} eat the page.`, stay: true }; }
  c.loyal = clamp(c.loyal + 8, 0, 100); return { ok: true, title: c.first, text: 'There are three, and a fourth on the way. You were shown all of the photographs.', stay: true };
});
registerPopup('mob_charge', (s, id) => ({ title: 'Which business?', icon: '🔑', options: s.person.mob.rackets.map(r => ({ label: RACKETS[r.kind].name, icon: RACKETS[r.kind].icon, desc: r.boss ? `${(s.person.mob.men.find(x => x.id === r.boss) || {}).first || 'Somebody'} has it now.` : 'Nobody has it now.', act: 'mob_charge', args: [id, r.id], locked: r.boss === id ? 'Already.' : null })) }));
registerAct('mob_charge', (s, id, rid) => { const m = s.person.mob; const r = m.rackets.find(x => x.id === rid); const c = m.men.find(x => x.id === id); if (!r || !c) return null; for (const x of m.rackets) if (x.boss === id) x.boss = null; r.boss = id; return { ok: true, title: c.first, text: `${c.first} has the key now, and keeps touching the pocket it is in.` }; });

/* ---------------- Rackets ---------------- */

const newRacket = kind => ({ id: uid('r'), kind, level: 1, cond: 60, boss: null, boost: 0 });
const racketSlots = s => (mobRank(s) < 0 ? 1 : RACKET_SLOTS[mobRank(s)]);
function racketTake(s, r) {
  const m = s.person.mob;
  const c = r.boss && m.men.find(x => x.id === r.boss);
  return Math.round(RACKETS[r.kind].take * Math.pow(1.3, r.level - 1) * (0.55 + r.cond / 170) * (1 + Math.min(40, r.boost) / 100) * (c ? 0.95 + c.skill / (c.role === 'earner' ? 260 : 420) : 0.8) * (1 + (m.turf || []).filter(t => t.who === 'you').length * 0.035) * (mobRank(s) === 4 ? MOB_WAYS[m.way][3] : 1));
}
const growPrice = r => Math.round(RACKETS[r.kind].price * 0.9 * Math.pow(1.8, r.level) / 100) * 100;
function racketBlock(s, k) { const x = RACKETS[k]; const m = s.person.mob; return mobBlock(s) || (s.person.age < 18 ? 'From age 18.' : m.rackets.some(r => r.kind === k) ? 'You have one.' : Math.max(0, mobRank(s)) < x.rank ? `Needs ${MOB_RANKS[x.rank][0]}.` : s.person.stats.crime < x.street ? `Needs Street Smarts of ${x.street}. Yours is ${Math.round(s.person.stats.crime)}.` : m.rackets.length >= racketSlots(s) ? `${racketSlots(s)} is the most your rank allows. Get promoted to run more.` : mobNeeds(s, x.price)); }
registerPopup('rackets_new', s => ({ title: 'Start an illegal business', icon: '🗝️', text: `${s.person.mob.rackets.length} of ${racketSlots(s)} running. They pay in dirty money, which you have to launder before you can spend it on most things.`, options: Object.values(RACKETS).map(x => ({ label: x.name, icon: x.icon, desc: x.line, fx: [[fmtMoney(x.price), 'cost'], [`About ${shortMoney(x.take)} a year`]].concat(x.heat >= 4 ? [['Police watch it closely', 'down']] : []), act: 'racket_open', args: [x.id], locked: racketBlock(s, x.id) })) }));
registerAct('racket_open', (s, k) => { const x = RACKETS[k]; if (!x || racketBlock(s, k)) return null; ensureTown(s); mobPay(s, x.price); s.person.mob.rackets.push(newRacket(k)); s.person.crime.career = true; s.person.flags.inMob = true; adjust(s, { crime: 3, karma: -5 }); log(s, `You started something: ${x.name.toLowerCase()}.`, 'crime'); return { ok: true, title: x.name, text: `${x.line} It is yours now.` }; });
registerPopup('racket', (s, id) => {
  const m = s.person.mob;
  const r = m.rackets.find(x => x.id === id);
  if (!r) return null;
  const x = RACKETS[r.kind];
  const c = m.men.find(q => q.id === r.boss);
  const b = mobBlock(s);
  const done = k => b || (usedThisYear(s, `rk_${id}_${k}`) ? 'Done this year.' : null);
  const fxOf = f => Object.entries(f).map(([k, v]) => [`${{ take: 'Income', cond: 'Condition', probe: 'Police attention' }[k]} ${v > 0 ? '+' : ''}${v}${k === 'take' ? '%' : ''}`, (k === 'probe') === (v > 0) ? 'down' : '']);
  return { title: x.name, icon: x.icon, text: x.line, html: kvRow('Size', `${r.level} of ${MAX_LEVEL}`) + kvRow('Income this year', `About ${fmtMoney(racketTake(s, r))}`) + (m.out && !m.out.own && m.out.rank < 4 ? kvRow('The boss takes', `${Math.round(MOB_CUT[m.out.rank] * 100)}%`) : '') + kvRow('Run by', c ? mobName(c) : 'Nobody yet') + statBar('Condition', r.cond) + '<div style="height:8px"></div>', options: x.moves.map((v, i) => ({ label: v[1], icon: iconFor(`${v[1]} ${v[2]}`, x.icon), desc: v[2], fx: fxOf(v[4]), act: 'racket_do', args: [id, i], locked: done(i) })).concat([
    { label: 'Make it bigger', icon: '📈', fx: [[fmtMoney(growPrice(r)), 'cost'], ['Income +30%']], act: 'racket_do', args: [id, 'grow'], locked: r.level >= MAX_LEVEL ? 'As big as it gets.' : done('grow') || mobNeeds(s, growPrice(r)) },
    { label: 'Lie low this year', icon: '🤫', desc: 'Earn less, and be noticed less.', fx: [['Income -45%', 'down'], ['Police attention -7']], act: 'racket_do', args: [id, 'hush'], locked: done('hush') },
    { label: 'Close it down', icon: '🚪', fx: [[fmtMoney(RACKETS[r.kind].price * 0.4 * r.level)]], act: 'racket_do', args: [id, 'close'] }]) };
});
registerAct('racket_do', (s, id, w) => {
  const m = s.person.mob;
  const r = m.rackets.find(x => x.id === id);
  if (!r || mobBlock(s)) return null;
  const x = RACKETS[r.kind];
  if (w === 'close') { m.rackets = m.rackets.filter(q => q !== r); m.dirty += Math.round(x.price * 0.4 * r.level); return { ok: true, title: x.name, text: 'You turned off the lamp yourself. Somebody had left a glove.' }; }
  if (usedThisYear(s, `rk_${id}_${w}`)) return null;
  if (w === 'grow') { const v = growPrice(r); if (r.level >= MAX_LEVEL || !mobCan(s, v)) return null; markUsed(s, `rk_${id}_${w}`); mobPay(s, v); r.level++; probeUp(s, x.heat); return { ok: true, title: x.name, text: pick(['There is a second door now, and a man for the second door.', 'It took a month, and nobody asked what the noise was.']), stay: true }; }
  if (w === 'hush') { markUsed(s, `rk_${id}_${w}`); r.boost -= 45; probeUp(s, -7); return { ok: true, title: x.name, text: 'You put a sheet over it.', stay: true }; }
  const v = x.moves[w];
  if (!v) return null;
  markUsed(s, `rk_${id}_${w}`);
  const c = m.men.find(q => q.id === r.boss);
  const good = v[3] === null || statCheck(s.person.stats[v[3]] + (v[3] === 'crime' ? 0 : 8) + (c ? c.skill / 9 : 0), 50, v[3]);
  const f = v[4];
  // Good: all of it. Bad: the price without the gain.
  if (good) { r.boost += f.take || 0; r.cond = clamp(r.cond + (f.cond || 0), 0, 100); probeUp(s, f.probe || 0); }
  else { r.cond = clamp(r.cond - 7, 0, 100); r.boost -= 6; probeUp(s, Math.max(2, f.probe || 0)); }
  if (v[3] === 'karma' && good) adjust(s, { karma: 3 }); else if (v[3] === 'crime') adjust(s, { karma: -2, crime: good ? 1 : 0 });
  return { ok: good, title: v[1], text: good ? v[5] : v[6], stay: true };
});

/* ---------------- Streets, and the others ---------------- */

const turfMine = s => (s.person.mob.turf || []).filter(t => t.who === 'you');
function mobPower(s) { const m = s.person.mob; return Math.round((m.out ? (m.out.own ? 8 : 24 + m.out.rank * 3) : 0) + m.men.reduce((t, x) => t + x.skill * (x.role === 'muscle' ? 1.3 : 0.7), 0) / 11 + turfMine(s).length * 3 + crewSkill(s) / 8); }
const turfBlock = s => mobBlock(s) || (mobRank(s) < 2 ? `Only a Captain or higher can do this. Your rank: ${MOB_RANKS[Math.max(0, mobRank(s))][0]}. Earn respect to be promoted.` : (s.used.mobTurf || 0) >= 3 ? 'You have used your 3 moves this year.' : null);
registerPopup('turf', (s, i) => {
  const m = s.person.mob;
  const t = m.turf[i];
  if (!t) return null;
  const g = m.gangs.find(x => x.id === t.who);
  const b = turfBlock(s) || (usedThisYear(s, 'turf_' + i) ? 'Once a year each.' : null);
  const truce = g && g.truce > 0 ? 'You gave your word.' : null;
  const mine = t.who === 'you';
  return { title: t.name, icon: '🗺️', text: mine ? 'Your gang controls this area. If control falls to 0, a rival takes it.' : `${g ? `${g.name} control this area.` : 'Nobody controls this area.'} Get to 100% and it is yours.`, html: statBar(mine ? 'Control' : 'Taken over', t.hold) + '<div style="height:8px"></div>', options: mine ? [{ label: 'Patrol the area', icon: '👟', desc: 'You and your people walk the streets, so that rivals stay away.', fx: [['Control +22']], act: 'turf_do', args: [i, 'walk'], locked: b }, { label: 'Build a playground', icon: '🎡', desc: 'The people who live here take your side.', fx: [['$20,000', 'cost'], ['Control +35'], ['Karma +4']], act: 'turf_do', args: [i, 'gift'], locked: b || mobNeeds(s, 20000) }]
    : [{ label: 'Take it by force', icon: '👊', desc: g ? 'Adds 34 to 52% if it works. The rival gang will be angry.' : 'Adds 34 to 52% if it works.', fx: [[jobWord(turfOdds(s, t)), turfOdds(s, t) < 45 ? 'down' : '']], act: 'turf_do', args: [i, 'lean'], locked: b || truce }, { label: 'Win over the shops', icon: '🤝', desc: 'Pay the shopkeepers to work with you. Always adds 22 to 32%.', fx: [['$15,000', 'cost'], ['Always works']], act: 'turf_do', args: [i, 'shops'], locked: b || truce || mobNeeds(s, 15000) }] };
});
function turfOdds(s, t) { const m = s.person.mob; const g = m.gangs.find(x => x.id === t.who); return clamp(56 + (mobPower(s) - (g ? g.power : 22)) * 0.8 + (mobRank(s) === 4 && m.way === 'push' ? 12 : 0), 8, 92); }
function winTurf(s, t) {
  const m = s.person.mob;
  const g = m.gangs.find(x => x.id === t.who);
  t.who = 'you'; t.hold = 55;
  if (m.out) m.out.standing = clamp(m.out.standing + 10, 0, 100);
  log(s, `${t.name} is ${m.out && m.out.own ? 'yours' : 'ours'} now.`, 'crime');
  if (g) { g.power = Math.max(6, g.power - 9); g.rel -= 12; if (!m.turf.some(x => x.who === g.id)) { m.gangs = m.gangs.filter(x => x !== g); log(s, `${g.name} have nowhere left to stand. Somebody saw them at the station, with suitcases.`, 'milestone'); } }
  if (m.turf.every(x => x.who === 'you') && !m.won) { m.won = true; s.person.crime.victoryLogged = true; adjust(s, { happiness: 20 }); log(s, `Every street in ${s.person.city} is yours. You drove round all of it once, at night, with the window down.`, 'milestone'); }
}
registerAct('turf_do', (s, i, w) => {
  const m = s.person.mob;
  const t = m.turf && m.turf[i];
  if (!t || turfBlock(s) || usedThisYear(s, 'turf_' + i) || (w === 'gift' && !mobCan(s, 20000)) || (w === 'shops' && !mobCan(s, 15000))) return null;
  const mine = t.who === 'you';
  if (mine !== ['walk', 'gift'].includes(w)) return null;
  const g = m.gangs.find(x => x.id === t.who);
  if (g && g.truce > 0) return null;
  markUsed(s, 'turf_' + i); s.used.mobTurf = (s.used.mobTurf || 0) + 1;
  if (w === 'walk') { t.hold = clamp(t.hold + 22, 0, 100); return { ok: true, title: t.name, text: 'You were given eleven coffees, and a kitten.', stay: true }; }
  if (w === 'gift') { mobPay(s, 20000); t.hold = clamp(t.hold + 35, 0, 100); adjust(s, { karma: 4 }); return { ok: true, title: t.name, text: 'You went down the slide first, to see that it was safe. There is a photograph.', stay: true }; }
  if (w === 'shops') { mobPay(s, 15000); t.hold += rand(22, 32); if (g) g.rel -= 4; }
  else if (chance(turfOdds(s, t) / 100)) { t.hold += rand(34, 52); probeUp(s, 3); addLawHeat(s, 3); if (g) g.rel -= 14; adjust(s, { crime: 2, karma: -3 }); }
  else { probeUp(s, 4); addLawHeat(s, 5); if (g) g.rel -= 14; adjust(s, { health: -6, stress: 6 }); const c = m.men.length && chance(0.3) ? pick(m.men) : null; if (c) { c.loyal = clamp(c.loyal - 12, 0, 100); } return { ok: false, title: t.name, text: c ? `They were ready. ${c.first} has a broken arm, and has drawn on the plaster what happened.` : 'They were ready. You walked home a different way, with one shoe.', stay: true }; }
  if (t.hold >= 100) { winTurf(s, t); return { ok: true, title: t.name, text: 'On Monday the baker gave you your bread first. That is how you know.', stay: true }; }
  return { ok: true, title: t.name, text: w === 'shops' ? 'You bought a hat, a clock, eleven loaves, and a canary. They all like you now.' : 'A few evenings, a few conversations. There are fewer of them on the corner.', stay: true };
});
const relWord = v => (v >= 50 ? 'Friendly' : v >= 15 ? 'Good' : v > -15 ? 'Neutral' : v > -50 ? 'Bad' : 'Very bad, war is likely');
registerPopup('gang', (s, id) => {
  const m = s.person.mob;
  const g = (m.gangs || []).find(x => x.id === id);
  if (!g) return null;
  const top = mobRank(s) >= 3;
  const b = k => mobBlock(s) || (!top ? `Only an Underboss or the Boss can do this. Your rank: ${MOB_RANKS[Math.max(0, mobRank(s))][0]}.` : usedThisYear(s, `gang_${id}_${k}`) ? 'Once a year.' : null);
  const war = g.war;
  return { title: g.name, icon: '🎩', text: `Their chief is ${MOB_NATURES[g.nature][0]}. ${MOB_NATURES[g.nature][1]}`, html: kvRow('Strength', `${g.power}. You: ${mobPower(s)}`) + kvRow('Relations', war ? 'War' : g.truce > 0 ? `A truce, ${g.truce} more year${g.truce > 1 ? 's' : ''}` : relWord(g.rel)) + kvRow('Areas they control', m.turf.filter(t => t.who === id).length) + '<div style="height:10px"></div>', options: (war ? [
    { label: 'Attack', icon: '👊', desc: 'Win, and you take one of their areas. Lose, and people get hurt.', fx: [[jobWord(warOdds(s, g, 0)), warOdds(s, g, 0) < 45 ? 'down' : '']], act: 'war_do', args: [id, 'push'], locked: b('war') }, { label: 'Defend', icon: '🛡️', desc: 'The safest choice. It weakens them a little.', fx: [[jobWord(warOdds(s, g, 18)), '']], act: 'war_do', args: [id, 'hold'], locked: b('war') }, { label: 'Rob them', icon: '💸', desc: 'Win, and you take $40,000 to $140,000.', fx: [[jobWord(warOdds(s, g, -8)), warOdds(s, g, -8) < 45 ? 'down' : '']], act: 'war_do', args: [id, 'money'], locked: b('war') }] : [
    { label: 'Meet their boss', icon: '🍲', desc: 'Improves relations if the talk goes well.', act: 'gang_do', args: [id, 'talk'], locked: b('talk') }, { label: 'Send a gift', icon: '🎁', desc: 'Always improves relations.', fx: [['$25,000', 'cost'], ['Relations +20']], act: 'gang_do', args: [id, 'gift'], locked: b('gift') || mobNeeds(s, 25000) }, { label: 'Agree a truce', icon: '🕊️', desc: 'No attacks for 3 years, on either side.', act: 'gang_do', args: [id, 'truce'], locked: b('truce') || (g.truce > 0 ? 'You have.' : g.rel < 10 ? 'Relations are too bad. Improve them first.' : null) },
    { label: 'Demand money', icon: '💰', desc: 'Works only if you are stronger. Relations get worse.', act: 'gang_do', args: [id, 'tribute'], locked: b('tribute') || (g.truce > 0 ? 'You gave your word.' : null) }, { label: 'Start a war', icon: '⚔️', desc: 'Fight them each year until one side is finished.', act: 'gang_do', args: [id, 'war'], locked: b('talk') || (g.truce > 0 ? 'You gave your word.' : null) }]) };
});
const warOdds = (s, g, plus) => clamp(50 + (mobPower(s) - g.power) * 0.9 + plus, 7, 93);
registerAct('gang_do', (s, id, w) => {
  const m = s.person.mob;
  const g = (m.gangs || []).find(x => x.id === id);
  const key = `gang_${id}_${w === 'war' ? 'talk' : w}`;
  if (!g || mobRank(s) < 3 || mobBlock(s) || usedThisYear(s, key) || g.war) return null;
  if (w === 'gift' && !mobCan(s, 25000)) return null;
  if (['truce', 'tribute', 'war'].includes(w) && g.truce > 0) return null;
  if (w === 'truce' && g.rel < 10) return null;
  markUsed(s, key);
  if (w === 'talk') { if (statCheck(s.person.stats.looks * 0.5 + s.person.stats.smarts * 0.5 + (m.men.some(x => x.role === 'talker') ? 12 : 0), 46)) { g.rel = clamp(g.rel + rand(14, 24), -100, 100); return { ok: true, title: 'Lunch', text: 'You talked about knees. You all have knees. It went on until four.', stay: true }; } g.rel -= 6; return { ok: false, title: 'Lunch', text: 'You were both early, and both pretended not to have been.', stay: true }; }
  if (w === 'gift') { mobPay(s, 25000); g.rel = clamp(g.rel + rand(16, 26), -100, 100); return { ok: true, title: g.name, text: 'They sent back the box, empty, with a ribbon on it. It is apparently a compliment.', stay: true }; }
  if (w === 'truce') { if (chance(clamp(0.35 + g.rel / 120, 0.2, 0.95))) { g.truce = 3; return { ok: true, title: 'Three years', text: 'You both spat, and shook. It was disgusting, and it was binding.', stay: true }; } return { ok: false, title: 'Not today', text: 'They would like to think about it. They would like to think about it for a year.', stay: true }; }
  if (w === 'tribute') { g.rel -= 22; if (chance(clamp((mobPower(s) - g.power) / 60 + 0.15, 0.04, 0.85))) { const v = rand(30, 90) * 1000; m.dirty += v; return { ok: true, title: `${fmtMoney(v)}, dirty money`, text: 'A boy brought it, on a bicycle. He would not look at you.', stay: true }; } if (g.rel < -55) g.war = true; return { ok: false, title: 'They laughed', text: g.war ? 'They laughed. Then they stopped. That was the beginning of it.' : 'They laughed. It was not friendly, but it was sincere.', stay: true }; }
  if (w === 'war') { g.war = true; g.rel = Math.min(g.rel, -60); log(s, `There is a war with ${g.name}.`, 'crime'); adjust(s, { stress: 10 }); return { ok: true, title: 'War', text: 'You said it quietly. Everybody in the room began to look for their coat.' }; }
  return null;
});
registerAct('war_do', (s, id, w) => {
  const m = s.person.mob;
  const g = (m.gangs || []).find(x => x.id === id);
  if (!g || !g.war || mobRank(s) < 3 || mobBlock(s) || usedThisYear(s, `gang_${id}_war`)) return null;
  markUsed(s, `gang_${id}_war`);
  const good = chance(warOdds(s, g, w === 'hold' ? 18 : w === 'money' ? -8 : 0) / 100);
  probeUp(s, w === 'push' ? 9 : 4); addLawHeat(s, w === 'push' ? 10 : 4);
  if (good) {
    g.power = Math.max(5, g.power - (w === 'hold' ? 5 : 12));
    if (w === 'money') { const v = rand(40, 140) * 1000; m.dirty += v; return { ok: true, title: `${fmtMoney(v)}, dirty money`, text: 'It was in a freezer, under the peas. They will not be able to pay anybody on Friday.' }; }
    if (w === 'push') { const t = m.turf.find(x => x.who === id); if (t) { t.hold = 100; winTurf(s, t); if (g.power <= 12) g.war = false; return { ok: true, title: t.name, text: 'By the morning there was only glass, and a cat. The street is yours. So is the cat.' }; } g.war = false; return { ok: true, title: 'Over', text: 'There was nobody left to shout at.' }; }
    return { ok: true, title: 'Still here', text: 'They came three times. The third time they looked bored.' };
  }
  const lost = m.men.length && chance(w === 'hold' ? 0.25 : 0.5) ? pick(m.men) : null;
  if (lost) { m.men = m.men.filter(x => x !== lost); for (const r of m.rackets) if (r.boss === lost.id) r.boss = null; for (const x of m.men) x.loyal = clamp(x.loyal - 5, 0, 100); log(s, `${lost.first} ${lost.last} was killed in the war with ${g.name}.`, 'crime'); }
  adjust(s, { health: -rand(4, w === 'push' ? 24 : 10), stress: 12, happiness: lost ? -10 : -4 });
  return { ok: false, title: lost ? lost.first : 'A bad night', text: lost ? `${lost.first} is dead. You went to tell the family. They already knew, from how you stood.` : 'You held a door shut with your back for an hour. You can still feel the handle.' };
});

/* ---------------- Clean money, and who is looking ---------------- */

// [name, icon, line, most in a year, fee, eyes, rank, luck, caught]
const WASHES = {
  car: ['A car wash', '🫧', 'Mix it with the takings of a car wash. Small, and safe.', 25000, 0.3, 2, -1, 0.04, 'They counted the cars. Then they counted the soap.'], chips: ['Casino chips', '🎰', 'The money looks like prizes won at a casino.', 80000, 0.2, 4, -1, 0.07, 'The man at the window has a very good memory for faces that do not play.'],
  coins: ['Cryptocurrency', '🪙', 'More at a time, with a little more risk.', 250000, 0.16, 5, 0, 0.1, 'It went in at one end.'], art: ['An art auction', '🖼️', 'You sell a bad painting to yourself.', 900000, 0.12, 5, 1, 0.08, 'Somebody else bid. Somebody else really wanted it.'],
  island: ['An offshore bank', '🏝️', 'A bank on an island that asks no questions.', 4000000, 0.1, 6, 2, 0.07, 'There was an election on the island. All nine hundred of them voted.'], hotel: ['An empty hotel', '🏨', 'A hotel whose guests exist only on paper.', 25000000, 0.08, 8, 3, 0.07, 'An inspector booked a room.']
};
function washBlock(s, k) { const w = WASHES[k]; return mobBlock(s) || (usedThisYear(s, 'mw_' + k) ? 'Done this year.' : mobRank(s) < w[6] ? `Needs ${MOB_RANKS[w[6]][0]}.` : dirtyCash(s) < 1 ? 'You have no dirty money.' : null); }
registerPopup('wash', (s, k) => { const w = WASHES[k]; return w && { title: w[0], icon: w[1], text: w[2], html: kvRow('Dirty money', fmtMoney(dirtyCash(s))) + kvRow('Most in a year', fmtMoney(w[3])) + kvRow('Fee', `${Math.round(w[4] * 100)}%`) + amountBox('How much?'), options: [{ label: 'That much', icon: '🧺', act: 'wash', args: [k, 'typed'], locked: washBlock(s, k) }, { label: `As much as it takes: ${fmtMoney(Math.min(dirtyCash(s), w[3]))}`, icon: '🧺', act: 'wash', args: [k, 'all'], locked: washBlock(s, k) }] }; });
registerAct('wash', (s, k, how) => {
  const w = WASHES[k];
  if (!w || washBlock(s, k)) return null;
  const max = Math.min(dirtyCash(s), w[3]);
  const v = how === 'all' ? max : amountTyped(max);
  BIZ_AMOUNT = '';
  if (v < 1) return { ok: false, text: 'Type an amount first.', stay: true };
  markUsed(s, 'mw_' + k);
  takeDirty(s, v);
  probeUp(s, w[5] * (0.4 + 0.6 * v / w[3]));
  if (chance(w[7] + s.person.mob.probe / 900)) { probeUp(s, 12); adjust(s, { stress: 8 }); return { ok: false, title: 'It did not come out', text: `${w[8]} The ${fmtMoney(v)} is evidence now.` }; }
  const got = Math.round(v * (1 - w[4]));
  s.person.money += got;
  return { ok: true, title: `${fmtMoney(got)}, clean`, text: pick(['It smells of nothing at all. You checked.', 'There is a receipt. You have not had a receipt for years.', 'It could be anybody\'s. That is the beauty of it.']) };
});
const EYES = { lawyer: ['Hire a top lawyer', '⚖️', 'Slows the investigation down.', 40000, 14, 0], friend: ['Bribe an official', '🏛️', 'Works well, but there is a small chance that it is a trap.', 110000, 28, 0.08], bonfire: ['Burn the records', '🔥', 'Free. Helps a little.', 0, 6, 0] };
registerAct('eyes', (s, k) => {
  const x = EYES[k];
  if (!x || mobBlock(s) || usedThisYear(s, 'eye_' + k) || !mobCan(s, x[3]) || s.person.mob.probe < 1) return null;
  markUsed(s, 'eye_' + k); mobPay(s, x[3]);
  if (chance(x[5])) { probeUp(s, 18); return { ok: false, title: x[0], text: 'He is very sorry. He has been wearing a wire since the tiles.' }; }
  probeUp(s, -x[4]);
  return { ok: true, title: x[0], text: { lawyer: 'Eleven boxes went into a room. Four came out.', friend: 'It was on his desk, and then it was behind his desk. The kitchen is yellow.', bonfire: 'The potatoes were very good. You read the last page before it went.' }[k] };
});

/* ---------------- What happens to people who do this ---------------- */

const askFits = (s, need) => { const m = s.person.mob; return need === 'any' || (need === 'men' && m.men.length) || (need === 'chief' && m.out && m.out.chief) || (need === 'rackets' && m.rackets.length) || (need === 'gangs' && (m.gangs || []).length && m.out) || (need === 'war' && (m.gangs || []).some(g => g.war)); };
function askFx(s, f, ctx) {
  const m = s.person.mob;
  const stats = {};
  for (const [k, v] of Object.entries(f)) {
    if (k === 'dirty') { if (v > 0) m.dirty += v; else mobPay(s, Math.min(-v, dirtyCash(s) + Math.max(0, s.person.money))); }
    else if (k === 'stand') { if (m.out) m.out.standing = clamp(m.out.standing + v, 0, 100); }
    else if (k === 'probe') probeUp(s, v);
    else if (k === 'loyal') { for (const x of m.men) x.loyal = clamp(x.loyal + (x.id === ctx.m ? v * 1.5 : v / 2), 0, 100); }
    else if (k === 'rel') { const g = (m.gangs || []).find(x => x.id === ctx.g); if (g) g.rel = clamp(g.rel + v, -100, 100); }
    else if (k === 'cond') { for (const r of m.rackets) r.cond = clamp(r.cond + v, 0, 100); }
    else if (k === 'truce') { const g = (m.gangs || []).find(x => x.id === ctx.g); if (g) { g.war = false; g.truce = 3; } }
    else if (k === 'join') { if (m.men.length < menMax(s)) m.men.push(newSoldier(50, 80)); }
    else if (k === 'lose') m.men = m.men.filter(x => x.id !== ctx.m);
    else stats[k] = v;
  }
  adjust(s, stats);
}
const askLine = (t, ctx) => String(t).replace(/\{m\}/g, ctx.name || 'Somebody');
const MOB_EVENTS = [{
  id: 'mob_ask', milestone: true, minAge: 16, maxAge: 120,
  setup: s => {
    const m = s.person.mob;
    m.asked = m.asked || [];
    let l = MOB_ASK.map((x, i) => i).filter(i => askFits(s, MOB_ASK[i][1]));
    const fresh = l.filter(i => !m.asked.includes(i));
    if (fresh.length) l = fresh; else m.asked = [];
    const i = pick(l);
    m.asked.push(i);
    const c = m.men.length ? pick(m.men) : null;
    const war = (m.gangs || []).filter(g => g.war);
    const g = war.length && MOB_ASK[i][1] === 'war' ? pick(war) : (m.gangs || []).length ? pick(m.gangs) : null;
    return { i, m: c && c.id, name: c && c.first, g: g && g.id };
  },
  title: (s, c) => MOB_ASK[c.i][2], text: (s, c) => askLine(MOB_ASK[c.i][3], c),
  choices: [0, 1, 2].map(k => ({
    label: (s, c) => askLine(MOB_ASK[c.i][4 + k][0], c),
    effect: (s, c) => { const r = MOB_ASK[c.i][4 + k]; const good = r[1] === null || r[4] === undefined || statCheck(s.person.stats[r[1]] + 8, 50, r[1]); askFx(s, good ? r[2] : r[4], c); return askLine(good ? r[3] : r[5], c); }
  }))
}, {
  id: 'mob_empty', milestone: true, minAge: 16, maxAge: 120,
  title: 'An empty chair', text: s => { const o = s.person.mob.out; return o && o.chief ? `${o.chief.first} ${o.chief.last} did not wake up. There is a table, and eleven people who are not looking at the chair. Then they look at you.` : 'There is an empty chair.'; },
  choices: [{ label: 'Sit down', effect: s => { if (!s.person.mob.out || s.person.mob.out.rank !== 3) return 'You stood behind it.'; takeChair(s, 'They looked at you, and you sat down.'); return 'It is a hard chair. Nobody had ever said.'; } }, { label: 'Pull it out for somebody else', effect: s => { const o = s.person.mob.out; if (!o) return 'You went home.'; o.chief = mobChief(); o.standing = clamp(o.standing + 25, 0, 100); adjust(s, { stress: -8 }); return `${o.chief.first} ${o.chief.last} sat down, and has never forgotten it, and is a little afraid of you.`; } }]
}];
for (const e of MOB_EVENTS) { EVENTS.push(e); EVENTS_BY_ID[e.id] = e; }

function mobArrest(s, years) {
  const m = s.person.mob;
  const v = Math.round(m.dirty * 0.85);
  m.dirty -= v; m.probe = 25;
  for (const r of m.rackets) { r.cond = clamp(r.cond - 25, 0, 100); if (r.level > 1) r.level--; }
  log(s, `They came at five in the morning, with a list.${v > 0 ? ` They took ${fmtMoney(v)}.` : ''}`, 'crime');
  openCase(s, 'running a criminal organisation', 3, { years: years || rand(5, 12) });
}
function yearMob(s) {
  const p = s.person;
  ensureMob(s);
  const m = p.mob;
  m.cands = [];
  if (p.age >= 14) freshGigs(s);
  if (!m.out && !m.rackets.length) { m.probe = Math.max(0, m.probe - 8); return; }
  // Takings, and what goes upstairs.
  let all = 0;
  const cut = m.out ? MOB_CUT[m.out.rank] : 0;
  let heat = 0;
  for (const r of m.rackets) {
    all += racketTake(s, r) * (0.85 + Math.random() * 0.32) * (p.prison ? 0.5 : 1);
    heat += RACKETS[r.kind].heat * (0.7 + r.level * 0.3) * (r.boost <= -40 ? 0.4 : 1);
    r.cond = clamp(r.cond - rand(5, 11) + (r.boss ? 4 : 0), 0, 100); r.boost = 0;
  }
  let mine = Math.round(all * (1 - cut));
  if (m.rackets.length && !m.out && chance(0.3)) { const g = m.gangs ? pick(m.gangs) : null; mine = Math.round(mine * 0.55); log(s, `${g ? g.name : 'Somebody'} came for their share. You had not known that there was a share.`, 'crime'); }
  m.dirty += mine; m.last = mine; m.took += mine;
  if (mine > 0) log(s, `Your illegal businesses brought in ${fmtMoney(mine)}${cut ? `, after ${Math.round(cut * 100)}% for the boss` : ''}. It is dirty money.`, 'crime');
  // People cost money, and drift.
  const wages = m.men.length * 9000;
  if (wages) { const ok = mobCan(s, wages); if (ok) mobPay(s, wages); for (const c of m.men.slice()) { c.loyal = clamp(c.loyal - (ok ? rand(1, 4) : 16) - (p.prison ? 4 : 0), 0, 100); if (c.loyal < 10) { m.men = m.men.filter(x => x !== c); for (const r of m.rackets) if (r.boss === c.id) r.boss = null; const told = chance(0.4); if (told) probeUp(s, 14); log(s, told ? `${c.first} has gone, and has told somebody everything.` : `${c.first} has gone to work for somebody else.`, 'crime'); } } }
  if (m.out) {
    m.out.standing = clamp(m.out.standing - 3 + (all * cut > 60000 ? 4 : all * cut > 10000 ? 2 : 0), 0, 100);
    if (m.out.chief) { m.out.chief.age++; if (!p.prison && chance(m.out.chief.age > 78 ? 0.3 : m.out.chief.age > 66 ? 0.1 : 0.03)) { if (m.out.rank === 3 && m.out.standing >= 45) s.eventQueue.push('mob_empty'); else { const old = m.out.chief; m.out.chief = mobChief(); m.out.standing = clamp(m.out.standing - 8, 0, 100); log(s, `${old.first} ${old.last} is dead. ${m.out.chief.first} ${m.out.chief.last} has the chair now, and does not know you.`, 'crime'); } } }
    else if (!m.out.own && m.out.rank < 4) m.out.chief = mobChief();
  }
  // The others.
  for (const g of m.gangs || []) {
    if (g.truce > 0) g.truce--;
    g.power = clamp(g.power + rand(-3, 4), 8, 82);
    g.rel = clamp(g.rel + (g.rel < 0 ? 2 : -1), -100, 100);
    if (!m.out) continue;
    if (!g.war && g.truce < 1 && g.rel < -45 && chance(0.3)) { g.war = true; log(s, `${g.name} have started a war with ${m.out.name}.`, 'crime'); }
    else if (g.war && g.rel > -20) g.war = false;
    else if (g.war && !usedThisYear(s, `gang_${g.id}_war`)) {
      const t = pick(turfMine(s).concat(null));
      if (t) t.hold -= rand(15, 40);
      if (m.out.rank >= 2 && !p.prison && chance(0.3)) adjust(s, { health: -rand(6, 20), stress: 8 });
      if (m.out.rank >= 2 && !p.prison && chance(0.03)) { killPlayer(s, 'shot in a gang war'); return; }
    } else if (!g.war && g.truce < 1 && chance(0.25)) { const l = turfMine(s); if (l.length) pick(l).hold -= rand(8, 24); }
    if (g.war && chance(0.12)) { g.war = false; g.rel = -30; log(s, `The war with ${g.name} has stopped. Nobody can say who won.`, 'crime'); }
  }
  for (const t of turfMine(s)) if (t.hold <= 0) { const g = (m.gangs || []).slice().sort((a, b) => b.power - a.power)[0]; if (turfMine(s).length > 1 && g) { t.who = g.id; t.hold = 0; log(s, `${m.out ? m.out.name : 'You'} lost ${t.name}.`, 'crime'); } else t.hold = 15; }
  // Who is looking. Many rackets are not many times as visible.
  const way = m.out && m.out.rank === 4 ? MOB_WAYS[m.way][4] : 1;
  probeUp(s, 17 * (1 - Math.exp(-heat / 12)) * way - 5);
  if (p.prison || p.law.case) return;
  if (m.probe >= 99) { mobArrest(s); return; }
  if (m.probe >= 50 && m.rackets.length && chance((m.probe - 38) / 130)) { const r = pick(m.rackets); r.cond = clamp(r.cond - 30, 0, 100); const v = Math.round(m.dirty * 0.2); m.dirty -= v; m.probe -= 10; if (r.level > 1) r.level--; else if (chance(0.4)) m.rackets = m.rackets.filter(x => x !== r); log(s, `The police walked into ${RACKETS[r.kind].name.toLowerCase()}. They took the chairs${v > 0 ? `, and ${fmtMoney(v)}` : ''}.`, 'crime'); }
  if (chance(0.7)) s.eventQueue.push('mob_ask');
}
registerSystem({
  id: 'mob', order: 21.5, init: ensureMob, migrate: ensureMob, year: yearMob,
  heir(oldS, ns) {
    ns.person.mob = null; ensureMob(ns);
    const o = oldS.person.mob;
    if (!o) return;
    if (o.out || o.rackets.length) ns.person.crime.inherit = { from: oldS.person.first, mob: JSON.parse(JSON.stringify(o)) };
    else ns.person.mob.dirty = Math.round(o.dirty * heirCut(oldS) * 0.5);
  }
});
// Taking over from somebody in the family.
function mobInherit(s) {
  const c = s.person.crime;
  if (!c.inherit || !c.inherit.mob) return null;
  const from = c.inherit.from;
  const m = Object.assign(freshMob(), c.inherit.mob);
  m.dirty = Math.round(m.dirty * 0.5); m.probe = Math.round(m.probe / 2);
  for (const x of m.men) x.loyal = clamp(x.loyal - 15, 12, 100);
  if (m.out) { m.out.since = s.person.age; m.out.standing = 45; if (!m.out.own && m.out.rank === 4) { m.out.rank = 3; m.out.chief = mobChief(); } }
  s.person.mob = m; c.inherit = null; c.career = true; s.person.flags.inMob = true;
  log(s, `You took over what ${from} left behind.`, 'milestone');
  return `You sat down in ${from}'s chair. It was still warm, or you thought that it was.`;
}

/* ---------------- Screens ---------------- */

function renderGigs() {
  const m = G.person.mob;
  if (!m.gigs.length) freshGigs(G);
  const left = Math.max(0, GIGS_A_YEAR - (G.used.mobGigs || 0));
  return `<div class="card"><h2>Small jobs on offer</h2><p class="small muted">${left} of ${GIGS_A_YEAR} left this year. Paid work for criminals. Better jobs come with more Street Smarts.</p><div class="opts">${m.gigs.map(id => GIGS_MOB.find(g => g.id === id)).filter(Boolean).map(g => optionButton({ label: g.name, icon: g.icon, desc: g.line, fx: [[`${shortMoney(g.lo)} to ${shortMoney(g.hi)}`], [jobWord(gigOdds(G, g)), gigOdds(G, g) < 45 ? 'down' : '']], act: 'popup_open', args: ['gig', g.id], locked: mobGigBlock(G, g) })).join('')}</div></div>`;
}
function renderOutfit() {
  ensureTown(G);
  const p = G.person;
  const m = p.mob;
  const o = m.out;
  if (!o) return `<div class="card"><h2>${m.rackets.length ? 'You work alone' : 'You are not in a gang'}</h2><p class="small muted">${p.crime.inherit ? `You can take over the gang that ${esc(p.crime.inherit.from)} left behind.` : 'In a gang you can run more businesses, hire people and fight for territory. If you work alone, gangs may take a share of what you earn.'}</p><div class="opts">${p.crime.inherit ? optionButton({ label: `Take over from ${esc(p.crime.inherit.from)}`, icon: '👑', act: 'mob_heir', args: [], locked: mobBlock(G) || (p.age < 18 ? 'From age 18.' : null) }) : ''}${optionButton({ label: 'Join a gang', icon: '🚪', desc: 'Three to choose from, or start your own.', act: 'popup_open', args: ['mob_join'], locked: mobBlock(G) || (p.age < 16 ? 'From age 16.' : null) })}</div></div>`;
  const boss = o.rank === 4;
  const once = k => mobBlock(G) || (usedThisYear(G, k) ? 'Done this year.' : null);
  const need = boss ? '' : o.rank === 3 ? '' : `<div class="small muted">Next rank: ${MOB_RANKS[o.rank + 1][0]}. Needs respect of ${MOB_UP[o.rank][0]} and Street Smarts ${MOB_UP[o.rank][1]}.</div>`;
  return `<div class="card"><h2>${esc(o.name)}</h2><div class="dev-name">${MOB_RANKS[o.rank][0]}</div><p class="small muted" style="margin:4px 0 8px">${MOB_RANKS[o.rank][1]}</p>${o.chief ? kvRow('The boss', `${mobName(o.chief)}, ${o.chief.age}, ${MOB_NATURES[o.chief.nature][0]}`) : ''}${kvRow('Areas controlled', `${turfMine(G).length} of 8`)}${m.last ? kvRow('Earned last year', fmtMoney(m.last)) : ''}${statBar('Respect', o.standing)}${need}</div>
    <div class="card"><h2>This year</h2><div class="opts">${boss ? optionButton({ label: `How the gang works: ${MOB_WAYS[m.way][0].toLowerCase()}`, icon: MOB_WAYS[m.way][1], desc: MOB_WAYS[m.way][2], act: 'popup_open', args: ['mob_way'] })
      : optionButton({ label: 'Do a job for the boss', icon: '📜', desc: 'The best way to earn respect. Choose one of three.', act: 'popup_open', args: ['mob_orders'], locked: once('mob_order') }) + optionButton({ label: `Sunday lunch with ${esc(o.chief ? o.chief.first : 'them')}`, icon: '🍝', desc: 'Respect +9 if you get on well.', act: 'mob_lunch', args: [], locked: once('mob_lunch') }) + optionButton({ label: 'Give the boss extra money', icon: '✉️', desc: `Buys respect. The boss already takes ${Math.round(MOB_CUT[o.rank] * 100)}% of what you earn.`, act: 'popup_open', args: ['mob_kick'], locked: once('mob_kick') })
        + (o.rank === 3 ? optionButton({ label: 'Become the boss by force', icon: '👑', desc: 'Risky. Or wait until the boss dies, and take over.', act: 'popup_open', args: ['mob_coup'], locked: mobBlock(G) || chairBlock(G) }) : optionButton({ label: `Ask to be promoted to ${MOB_RANKS[o.rank + 1][0]}`, icon: '📈', desc: MOB_RANKS[o.rank + 1][1], act: 'mob_up', args: [], locked: upBlock(G) }))}${optionButton({ label: 'Leave crime', icon: '🌅', desc: 'Give it all up and go straight.', act: 'popup_open', args: ['mob_out'] })}</div></div>
    <div class="card"><h2>People under you: ${m.men.length} of ${menMax(G)}</h2>${m.men.map(c => `<button class="asset" ${actAttr('popup_open', 'mob_man', c.id)}>${px(MOB_ROLES[c.role][1], 'lg')}<span class="asset-name"><b>${mobName(c)}</b><small>${MOB_ROLES[c.role][0]}, skill ${Math.round(c.skill)}</small></span><span class="asset-price"><b>${Math.round(c.loyal)}%</b><small>Loyalty</small></span></button>`).join('')}<div class="opts" style="margin-top:10px">${optionButton({ label: 'Hire somebody', icon: '🤜', desc: 'They run businesses, fight, or keep the police away. $9,000 a year each.', act: 'popup_open', args: ['mob_hire'], locked: hireBlock(G) })}</div></div>`;
}
registerAct('mob_heir', s => { if (mobBlock(s) || s.person.age < 18) return null; const t = mobInherit(s); return t && { ok: true, title: 'The chair', text: t }; });
function renderRackets() {
  const m = G.person.mob;
  const total = m.rackets.reduce((t, r) => t + racketTake(G, r), 0);
  return `<div class="card"><h2>Running: ${m.rackets.length} of ${racketSlots(G)}</h2>${m.rackets.length ? kvRow('Income this year, about', fmtMoney(total * (1 - (m.out ? MOB_CUT[m.out.rank] : 0)))) : '<p class="small muted">Nothing yet. An illegal business pays you every year, in dirty money.</p>'}${m.rackets.map(r => { const x = RACKETS[r.kind]; const c = m.men.find(q => q.id === r.boss); return `<button class="asset" ${actAttr('popup_open', 'racket', r.id)}>${px(x.icon, 'lg')}<span class="asset-name"><b>${x.name}</b><small>Size ${r.level}, ${r.cond >= 65 ? 'in good shape' : r.cond >= 35 ? 'in fair shape' : 'falling apart'}${c ? `, run by ${esc(c.first)}` : ''}</small></span><span class="asset-price"><b>${shortMoney(racketTake(G, r))}</b><small>a year</small></span></button>`; }).join('')}<div class="opts" style="margin-top:10px">${optionButton({ label: 'Start an illegal business', icon: '🗝️', desc: `${Object.keys(RACKETS).length} kinds. Better ones need a higher rank.`, act: 'popup_open', args: ['rackets_new'], locked: mobBlock(G) })}</div></div>`;
}
function renderTurf() {
  ensureTown(G);
  const m = G.person.mob;
  const who = t => (t.who === 'you' ? 'Your gang' : t.who ? (m.gangs.find(g => g.id === t.who) || { name: 'Somebody' }).name : 'Nobody controls it');
  return `<div class="card"><h2>Areas you control: ${turfMine(G).length} of 8</h2><p class="small muted">Each area you control adds 3.5% to what your illegal businesses earn. ${Math.max(0, 3 - (G.used.mobTurf || 0))} of 3 moves left this year.${mobRank(G) < 2 ? ' You can make moves from the rank of Captain.' : ''}</p>${m.turf.map((t, i) => `<button class="asset" ${actAttr('popup_open', 'turf', i)}>${px(t.who === 'you' ? '🏘️' : '🏙️', 'lg')}<span class="asset-name"><b>${t.name}</b><small>${who(t)}</small></span><span class="asset-price"><b>${Math.max(0, Math.round(t.hold))}%</b><small>${t.who === 'you' ? 'control' : 'taken over'}</small></span></button>`).join('')}</div>
    <div class="card"><h2>Rival gangs: ${m.gangs.length}</h2>${m.gangs.map(g => `<button class="asset" ${actAttr('popup_open', 'gang', g.id)}>${px('🎩', 'lg')}<span class="asset-name"><b>${esc(g.name)}</b><small>${g.war ? 'War' : g.truce > 0 ? 'A truce' : relWord(g.rel)}</small></span><span class="asset-price"><b>Strength ${g.power}</b><small>You ${mobPower(G)}</small></span></button>`).join('') || '<p class="muted">There is nobody left. It is rather quiet.</p>'}</div>`;
}
function renderWash() {
  const p = G.person;
  const m = p.mob;
  const eyes = Object.entries(EYES).map(([k, x]) => optionButton({ label: x[0], icon: x[1], desc: x[2], fx: (x[3] ? [[fmtMoney(x[3]), 'cost']] : []).concat([[`Police attention -${x[4]}`]]), act: 'eyes', args: [k], locked: mobBlock(G) || (usedThisYear(G, 'eye_' + k) ? 'Done this year.' : m.probe < 1 ? 'The police are not looking at you.' : mobNeeds(G, x[3])) })).join('');
  const own = (p.biz || []).map(b => optionButton({ label: `Through ${esc(b.name)}`, icon: '🧾', desc: `Up to ${fmtMoney(washLimit(G, b))}. It goes into its till.`, act: 'biz_wash', args: [b.id, 1], locked: mobBlock(G) || (usedThisYear(G, 'wash_' + b.id) ? 'Done this year.' : dirtyCash(G) < 1 ? 'You have no dirty money.' : null) })).join('');
  return `<div class="card"><h2>Dirty money</h2><div class="networth">${fmtMoney(m.dirty)}</div><p class="small muted">Money from crime. You can use it as it is for your gang, your illegal businesses and territory. For everything else you have to launder it first.</p></div>
    <div class="card"><h2>Launder it</h2><div class="opts">${Object.entries(WASHES).map(([k, w]) => optionButton({ label: w[0], icon: w[1], desc: w[2], fx: [[`Up to ${shortMoney(w[3])}`], [`Fee ${Math.round(w[4] * 100)}%`, 'cost']], act: 'popup_open', args: ['wash', k], locked: washBlock(G, k) })).join('')}${own}</div></div>
    <div class="card"><h2>The police</h2>${statBar('Police attention', m.probe, true)}<p class="small muted">${probeWord(m.probe)}. At 100 you are arrested and lose most of your dirty money.</p><div class="opts">${eyes}</div></div>`;
}
const streetAge = (s, a, c) => !s.person.prison && s.person.age >= a && (s.person.stats.crime >= c || s.person.crime.career);
registerTab({ id: 'gigs', label: 'Small jobs', order: 59.6, show: s => streetAge(s, 14, 12), render: () => renderGigs() });
registerTab({ id: 'outfit', label: 'Your gang', order: 59.7, show: s => streetAge(s, 16, 25) || (!!s.person.crime.inherit && s.person.age >= 16 && !s.person.prison), render: () => renderOutfit() });
registerTab({ id: 'turf', label: 'Territory', order: 59.75, show: s => !s.person.prison && !!(s.person.mob && s.person.mob.out), render: () => renderTurf() });
registerTab({ id: 'rackets', label: 'Illegal businesses', order: 59.8, show: s => streetAge(s, 18, 28), render: () => renderRackets() });
registerTab({ id: 'wash', label: 'Launder money', order: 59.9, show: s => !s.person.prison && !!s.person.mob && (s.person.mob.dirty > 0 || !!s.person.mob.out || s.person.mob.rackets.length > 0), render: () => renderWash() });
