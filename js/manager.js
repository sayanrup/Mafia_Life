/* ============================================================
   SECOND CHANCE - a manager runs the place; you give the vision

   business b.vision: growth | steady | ipo | own (you decide everything)
            b.report: { age, did: [lines] }   what they did last year
            b.moves / b.lines: what you did or stocked yourself this year,
            so that it is never done twice
   How well it goes, and how much gets done, depends on their skill.
   Spends only what is in the till. Ringing the bell stays yours.
   ============================================================ */

// weights: what each effect is worth to somebody with this in mind. reserve: share of a year's costs left alone.
const VISIONS = {
  growth: { label: 'Growth', icon: '🚀', keep: 100, ads: 'big', reserve: 0.12, desc: 'Bigger every year. All of the profit goes back in, and so does some of your sleep.', w: { s: 1, b: 5, f: 1, q: 0.7, m: 0.3, c: -2, cash: 0.5, bank: 0.7, karma: 0.2, worker: 0.1 } },
  steady: { label: 'Steady', icon: '⚓', keep: 50, ads: 'small', reserve: 0.3, desc: 'Good work, happy staff, low costs. Half of the profit comes to you.', w: { s: 0.5, b: 3, f: 0.4, q: 1.1, m: 1, c: -4.5, cash: 0.8, bank: 1.2, karma: 0.5, worker: 0.3 } },
  ipo: { label: 'Ready for an IPO', icon: '🔔', keep: 75, ads: 'big', reserve: 0.15, desc: 'Known, tidy and profitable. The books, the board, the bank and the roadshow, one after the other.', w: { s: 0.8, b: 4, f: 1.3, q: 1, m: 0.4, c: -3, cash: 0.4, bank: 1, karma: 0.4, worker: 0.1 } },
  own: { label: 'I decide everything', icon: '✋', keep: null, desc: 'They open the door, and close it. The rest is for you.' }
};
const visionOf = b => (b && managerOf(b) ? (VISIONS[b.vision] ? b.vision : 'steady') : null);
const runsItself = b => { if (boardRuns(b)) return true; const v = visionOf(b); return !!v && v !== 'own'; };
// Whoever runs it from day to day: the board's person, or your own manager.
const headOf = b => (boardRuns(b) ? boardOf(b).chief : managerOf(b));
const skillWord = v => (v >= 80 ? 'superb' : v >= 62 ? 'good' : v >= 45 ? 'fair' : 'still learning');
const movesBy = w => clamp(2 + Math.round(w.skill / 25), 2, BIZ_MOVES);
registerPopup('vision', (s, id) => {
  const b = bizById(s, id);
  const w = b && managerOf(b);
  if (!w) return null;
  return { title: `What do you want from ${w.first}?`, icon: '🧭', text: `Skill ${Math.round(w.skill)}: ${skillWord(w.skill)}. About ${movesBy(w)} moves a year, the stock and the decisions. Give the direction. You can change it whenever you like.`, options: Object.entries(VISIONS).map(([k, x]) => ({ label: x.label, icon: x.icon, desc: x.desc, fx: x.keep === null ? [] : [[`${x.keep}% of the profit stays in`]], act: 'vision_set', args: [id, k], locked: visionOf(b) === k && b.vision ? 'The direction now.' : k === 'ipo' && b.listed ? 'It is on the exchange already.' : null })) };
});
registerAct('vision_set', (s, id, k) => {
  const b = bizById(s, id);
  const w = b && managerOf(b);
  if (!w || !VISIONS[k] || (k === 'ipo' && b.listed)) return null;
  b.vision = k;
  if (VISIONS[k].keep !== null) b.keep = VISIONS[k].keep;
  return { ok: true, title: VISIONS[k].label, text: { growth: `${w.first} has bought a very large map, and a box of pins.`, steady: `"Oh, thank goodness," said ${w.first}, and watered the plant.`, ipo: `${w.first} has bought a suit, and a book called "Shares".`, own: `${w.first} nodded, and put the list on your desk. It is quite a long list.` }[k] };
});

/* ---------------- A year of it ---------------- */

const worthTo = (fx, w) => Object.entries(fx || {}).reduce((t, [k, x]) => t + (w[k] || 0) * x + (k === 'heat' ? -40 : k === 'quit' ? -7 : k === 'stake' ? -60 : 0), 0);
// Somebody who is still learning does not always see which is best.
const eye = w => (Math.random() - 0.5) * (100 - w.skill) / 4;
function managerYear(s, b) {
  const w = headOf(b);
  const v = boardRuns(b) ? DIRECTIONS[dirOf(b)].vision : visionOf(b);
  if (!w || !runsItself(b)) return;
  const x = VISIONS[v];
  const t = BIZ_BY_ID[b.type];
  const did = [];
  const spare = () => b.cash - bizCosts(b) * x.reserve;
  const kept = s.log.slice();
  const smarts = s.person.stats.smarts;
  s.person.stats.smarts = w.skill;
  freshHands(s, () => withHands(() => {
    if (b.ask && DECISION_BY_ID[b.ask.id]) {
      const d = DECISION_BY_ID[b.ask.id]; const title = askText(d[1], b.ask);
      const l = d.slice(4).map((r, i) => [i, worthTo(r[2], x.w) * Math.min(1, r[1]) + worthTo(r[3], x.w) * (1 - Math.min(1, r[1])) + eye(w), r[0]]).sort((p, q) => q[1] - p[1]);
      const reply = askText(l[0][2], b.ask); const a = ACTS.biz_answer(s, b.id, l[0][0]);
      if (a) did.push(`${title}: ${reply.charAt(0).toLowerCase()}${reply.slice(1)}. ${a.ok ? 'It went well' : 'It did not go well'}`);
    }
    // Stock: everything you have not bought yourself, dearest last, as far as the money goes.
    const have = b.lines || []; let lines = 0;
    (BIZ_GOODS[b.type] || []).map((_, i) => i).filter(i => !have.includes(i)).sort((p, q) => (q === (b.want || 0) % BIZ_GOODS[b.type].length) - (p === (b.want || 0) % BIZ_GOODS[b.type].length) || goodAt(b, p).x - goodAt(b, q).x).forEach(i => { if (chance(0.45 + w.skill / 150) && spare() > stockCost(b) * goodAt(b, i).x && ACTS.biz_stock_buy(s, b.id, i)) lines++; });
    if (lines) did.push(`Stocked ${lines} thing${lines > 1 ? 's' : ''}`);
    const mine = b.moves || [];
    const cost = a => t.price * a[3] / 100 * Math.pow(1.25, b.level - 1);
    const good = []; const bad = [];
    for (const a of t.actions.filter(q => !q[5].heat && !mine.includes(q[0])).map(q => [q, worthTo(q[5], x.w) * q[4] - q[3] * 0.4 + eye(w)]).sort((p, q) => q[1] - p[1]).slice(0, Math.max(0, Math.min(movesBy(w), BIZ_MOVES - mine.length))).map(q => q[0])) {
      if (spare() < cost(a)) continue;
      const r = ACTS.biz_do(s, b.id, a[0]);
      if (r && r.ok) (r.text.startsWith(a[6]) ? good : bad).push(a[1].charAt(0).toLowerCase() + a[1].slice(1));
    }
    if (good.length) did.push(`Worked: ${good.join(', ')}`);
    if (bad.length) did.push(`Did not work: ${bad.join(', ')}`);
    if (spare() > bizCosts(b) * 0.03 && ACTS.biz_staff(s, b.id, 'train')) did.push('Trained the staff');
    if (b.morale < 50 && spare() > bizCosts(b) * 0.01 && ACTS.biz_staff(s, b.id, 'party')) did.push('Gave them a party');
    b.ads = b.last && b.last.profit < 0 && v === 'steady' ? 'none' : x.ads;
    if (b.quality >= 78 && w.skill >= 60) b.price = 'premium'; else if (b.price === 'premium' && b.quality < 65) b.price = 'fair';
    for (const u of t.upgrades) if (!b.done.includes(u[0]) && spare() > t.price * u[3] / 100) { ACTS.biz_upgrade(s, b.id, u[0]); did.push(`Built: ${u[1].charAt(0).toLowerCase()}${u[1].slice(1)}`); break; }
    // Bigger: always for growth; for the exchange, until the sales are large enough.
    const small = !b.last || b.last.sales < 900000;
    if ((v === 'growth' || (v === 'ipo' && small)) && spare() > bizLevelCost(b) && b.quality >= 40 && ACTS.biz_level(s, b.id)) did.push(`Grew to level ${b.level}`);
    if (v === 'ipo' && !b.listed) prepare(s, b, w, did, spare);
    if (b.pub && controls(b)) for (const k of ['agm', 'analyst']) if (!pubBlock(s, b, k)) ACTS.pub_do(s, b.id, k);
  }));
  s.person.stats.smarts = smarts;
  s.log = kept;
  b.report = { age: s.person.age, did };
  log(s, `${w.first} ran ${b.name}. ${did.slice(0, 3).join('. ')}${did.length ? '.' : 'It was a very quiet year.'}`, 'career');
}
// One step towards the exchange a year; two for somebody very good.
function prepare(s, b, w, did, spare) {
  let steps = w.skill >= 75 ? 2 : 1;
  if (!(b.prep || {}).bank && (b.prep || {}).books) { ACTS.ipo_lead(s, b.id, w.skill >= 72 ? 'big' : 'mid'); did.push(`Chose a bank: ${LEAD_BANKS[b.prep.bank][0]}`); }
  for (const k of ['books', 'board', 'tour']) if (steps > 0 && !(b.prep || {})[k] && spare() > prepCost(b, k) && ACTS.ipo_prep(s, b.id, k)) { did.push(`For the exchange: ${PREP[k][0].toLowerCase()}`); steps--; }
}
const canList = b => runsItself(b) && b.vision === 'ipo' && !b.listed && !floatBlocker(b) && readiness(b) >= 85;
const IPO_READY = {
  id: 'ipo_ready', milestone: true, minAge: 18, maxAge: 120,
  setup: s => { const b = s.person.biz.find(q => canList(q) && q.told === s.person.age) || s.person.biz.find(canList); return b ? { id: b.id, name: b.name, who: managerOf(b).first, ready: readiness(b) } : { id: null, name: 'The business', who: 'The manager', ready: 0 }; },
  title: 'It is ready',
  text: (s, c) => (c.id ? `${c.who} has put a folder on your desk, very gently. ${c.name} is ${c.ready}% ready for the exchange. Only you can ring the bell.` : 'It was a false alarm.'),
  choices: [{ label: 'Open the folder', cond: (s, c) => !!c.id, effect: (s, c) => { if (bizById(s, c.id)) s.nextPopup = { id: 'ipo_size', args: [c.id] }; return 'It has tabs. The tabs are colour-coded.'; } }, { label: 'Not yet', effect: (s, c) => (c.id ? `"Of course," said ${c.who}, and took the suit off.` : 'Good.') }]
};
EVENTS.push(IPO_READY); EVENTS_BY_ID.ipo_ready = IPO_READY;
registerSystem({
  id: 'manager', order: 51.7, init() {}, heir() {},
  year(s) { for (const b of s.person.biz.slice()) managerYear(s, b); }
});
// A manager who leaves is not something to find out by accident.
const BOSS_LEFT = {
  id: 'boss_left', milestone: true, minAge: 18, maxAge: 120,
  setup: s => { const b = s.person.biz.find(q => q.bossLeft); const c = b ? { id: b.id, name: b.name, who: b.bossLeft } : { id: null, name: 'The business', who: 'The manager' }; if (b) b.bossLeft = null; return c; },
  title: (s, c) => `${c.who} has gone`, text: (s, c) => `${c.who} ran ${c.name} for you. Nobody does now. The decisions and the shelves are yours again, until you find somebody.`,
  choices: [{ label: 'Find somebody', effect: (s, c) => { const b = c.id && bizById(s, c.id); if (!b) return 'There is nothing left to run.'; if (b.cands.some(w => w.role === 'manager') && b.team.length < teamMax(b)) { s.nextPopup = { id: 'team_hire', args: [b.id] }; return 'Several people have already written.'; } return 'Look under Work, Businesses, People.'; } }, { label: 'Run it yourself', effect: () => 'You found the apron. It still fits, nearly.' }]
};
EVENTS.push(BOSS_LEFT); EVENTS_BY_ID.boss_left = BOSS_LEFT;
// After the books are done: is anything ready to list? Asked every third year.
registerSystem({
  id: 'managerafter', order: 52.6, init() {}, heir() {},
  year(s) {
    for (const q of s.person.biz) { if (boardRuns(q)) { q.bossWas = null; continue; } const w = managerOf(q); if (!w && q.bossWas) { q.bossLeft = q.bossWas; if (!s.eventQueue.includes('boss_left')) s.eventQueue.push('boss_left'); } q.bossWas = w ? w.first : null; }
    const b = s.person.biz.find(q => canList(q) && (q.told === undefined || s.person.age - q.told >= 3)); if (b && !s.person.prison && !s.eventQueue.includes('ipo_ready')) { b.told = s.person.age; s.eventQueue.push('ipo_ready'); }
  }
});

function renderVision(b) {
  const w = managerOf(b);
  if (!w || boardRuns(b)) return '';
  const v = visionOf(b);
  const r = b.report;
  return `<p class="eyebrow" style="margin-top:14px">${esc(w.first)} runs it</p><div class="opts">${optionButton({ label: `Vision: ${VISIONS[v].label}`, icon: VISIONS[v].icon, desc: v === 'own' ? 'You take the decisions. Tap to hand them over.' : `${w.first} takes the decisions, makes the moves and stocks up. Tap to change the direction.`, fx: [[`Skill ${Math.round(w.skill)}, ${skillWord(w.skill)}`]], act: 'popup_open', args: ['vision', b.id] })}</div>
    ${r && r.did.length ? `<p class="small muted" style="margin-top:8px">Last year: ${r.did.map(esc).join('. ')}.</p>` : ''}`;
}
