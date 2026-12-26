/* ============================================================
   SECOND CHANCE - how you live, cars on credit, and the year's pay

   person.living = key of LIVING: what an ordinary year costs you
   garage item g.fin = null | { owed, pay, left }   a car on credit
   ============================================================ */

// [label, icon, line, x living costs, yearly effects]
const LIVING = {
  bare: ['As little as possible', '🍞', 'One pan. A very warm coat, indoors.', 0.62, { happiness: -4, stress: 2, health: -1 }], careful: ['Careful', '🪙', 'You turn off the lights. You turn them off behind other people.', 0.82, { happiness: -1 }], plain: ['Ordinary', '🏠', 'As most people do.', 1, {}],
  nice: ['Comfortable', '🛋️', 'The good butter.', 1.3, { happiness: 2, stress: -2 }], rich: ['Luxurious', '🥂', 'Somebody else puts the cushions back.', 2.1, { happiness: 4, stress: -4, looks: 1 }], mad: ['As if there were no tomorrow', '🛥️', 'There is ice, and it has been carved.', 4, { happiness: 6, stress: -4, looks: 1, karma: -1 }]
};
const livingOf = s => (LIVING[s.person.living] ? s.person.living : 'plain');
const livingRate = s => LIVING[livingOf(s)][3];
registerPopup('living', s => { const now = livingOf(s); const base = (livingCost(s) - routineCost(s)) / livingRate(s); return { title: 'How do you live?', icon: '🏠', text: 'You can change it every year. It takes about a week to get used to better, and about ten years to get used to worse.', options: Object.entries(LIVING).map(([k, x]) => ({ label: x[0], icon: x[1], desc: x[2], fx: [[`About ${fmtMoney(base * x[3])} a year`, 'cost'], ...Object.entries(x[4]).map(([q, v]) => [`${cap(q)} ${v > 0 ? '+' : ''}${v}`, (v < 0) !== (q === 'stress') ? 'down' : ''])], act: 'living_set', args: [k], locked: k === now ? 'This is how you live.' : s.person.age < 18 ? 'From age 18.' : null })) }; });
registerAct('living_set', (s, k) => { if (!LIVING[k] || s.person.age < 18 || s.person.prison) return null; s.person.living = k; return { ok: true, title: LIVING[k][0], text: { bare: 'You have worked out how to make one chicken last until Thursday.', careful: 'You have a jar, with a label on it.', plain: 'Bread, light, a film on Fridays.', nice: 'You bought the good towels. You stood there, holding them.', rich: 'You asked what it cost, and nobody would tell you. That is how you know.', mad: 'There is a swan. It is not a real swan. There is also a real swan.' }[k], stay: true }; });
function renderLiving() {
  const p = G.person;
  if (p.age < 18) return '';
  const x = LIVING[livingOf(G)];
  return `<div class="card"><h2>How you live</h2>${optionButton({ label: x[0], icon: x[1], desc: `${x[2]} About ${fmtMoney(livingCost(G))} a year, before rent. Tap to change it.`, act: 'popup_open', args: ['living'] })}</div>`;
}

/* ---------------- A car, and five years to pay for it ---------------- */

const CAR_YEARS = 5;
const carRate = s => Math.round((debtRate(s) + 0.02) * 1000) / 1000;
const carPay = (s, owed) => Math.round(annuity(owed, carRate(s), CAR_YEARS));
const carOwed = g => (g.fin ? Math.round(g.fin.owed) : 0);
NET_WORTH_HOOKS.push(s => -(s.person.garage || []).reduce((t, g) => t + carOwed(g), 0));
function incomeNow(s) { return Math.max(0, yearlyFlows(s).filter(r => r[1] > 0).reduce((t, r) => t + r[1], 0)); }
function carCreditBlock(s, c) {
  const p = s.person;
  if (p.age < 18) return 'From age 18.';
  if (p.bank.credit < 520) return `Needs a credit score of 520. Yours is ${Math.round(p.bank.credit)}.`;
  const down = Math.round(c.price * 0.2);
  if (p.money < down) return `Needs ${fmtMoney(down)} now. You have ${fmtMoney(p.money)}.`;
  const was = (p.garage || []).reduce((t, g) => t + (g.fin ? g.fin.pay : 0), 0);
  if (was + carPay(s, c.price - down) > incomeNow(s) * 0.35) return 'You do not earn enough for them to believe in you.';
  return null;
}
registerPopup('car_pay', (s, id) => {
  const c = CARS[id];
  if (!c) return null;
  const down = Math.round(c.price * 0.2);
  return { title: c.name, icon: KIND_ICONS[c.kind], text: c.line, html: kvRow('Price', fmtMoney(c.price)) + kvRow('To keep it', `${fmtMoney(c.run)} a year`) + '<div style="height:8px"></div>', options: [
    { label: 'Pay for it', icon: '💵', fx: [[fmtMoney(c.price), 'cost']], act: 'car_buy', args: [id], locked: s.person.money < c.price ? `Needs ${fmtMoney(c.price)}. You have ${fmtMoney(s.person.money)}.` : null },
    { label: 'On credit, over five years', icon: '📝', desc: `At ${Math.round(carRate(s) * 1000) / 10}% a year. They can take it back.`, fx: [[`${fmtMoney(down)} now`, 'cost'], [`${fmtMoney(carPay(s, c.price - down))} a year`, 'cost']], act: 'car_credit', args: [id], locked: carCreditBlock(s, c) }] };
});
registerAct('car_credit', (s, id) => {
  const c = CARS[id];
  const p = s.person;
  if (!c || p.prison || p.garage.length >= 8 || carCreditBlock(s, c)) return null;
  const down = Math.round(c.price * 0.2);
  p.money -= down;
  p.garage.push({ uid: uid('g'), id, value: Math.round(c.price * 0.93), years: 0, cond: 100, cover: 'basic', fin: { owed: c.price - down, pay: carPay(s, c.price - down), left: CAR_YEARS, rate: carRate(s) } });
  adjust(s, { happiness: 6 });
  log(s, `You bought ${c.name.replace(/^(A|The) /, x => x.toLowerCase())} on credit: ${fmtMoney(down)} now, and ${fmtMoney(carPay(s, c.price - down))} a year for five years.`, 'money');
  return { ok: true, title: 'Sign here, and here', text: 'He gave you a pen, and two keys, and a small tree that smells of vanilla.' };
});
registerAct('car_settle', (s, u) => { const g = s.person.garage.find(x => x.uid === u); if (!g || !g.fin || s.person.money < carOwed(g)) return null; s.person.money -= carOwed(g); g.fin = null; return { ok: true, title: 'It is yours', text: 'It was always yours. Now it is really yours. It looks different.' }; });

registerSystem({
  id: 'living', order: 58,
  init(s) { s.person.living = 'plain'; }, migrate(s) { if (!LIVING[s.person.living]) s.person.living = 'plain'; }, heir(oldS, ns) { ns.person.living = 'plain'; },
  year(s) {
    const p = s.person;
    if (p.age > 18 && !p.prison) adjust(s, LIVING[livingOf(s)][4]);
    for (const g of (p.garage || []).slice()) {
      const f = g.fin;
      if (!f) continue;
      const due = Math.min(f.pay, Math.round(f.owed * (1 + f.rate)));
      if (p.money < due) p.money += coverShort(s, due - p.money);
      if (p.money >= due) { p.money -= due; f.owed = Math.max(0, f.owed * (1 + f.rate) - due); f.left--; p.bank.credit = clamp(p.bank.credit + 3, 300, 850); if (f.left <= 0 || f.owed < 5) { g.fin = null; log(s, `${CARS[g.id].name} is paid for. All of it, even the ashtray.`, 'money'); } }
      else { p.garage = p.garage.filter(x => x !== g); p.bank.credit = clamp(p.bank.credit - 45, 300, 850); const short = Math.max(0, Math.round(f.owed - g.value * 0.8)); p.debt += short; adjust(s, { happiness: -8, stress: 6 }); log(s, `You missed a payment, and they came for ${CARS[g.id].name.replace(/^(A|The) /, x => x.toLowerCase())}, at six in the morning. ${short ? `You still owe ${fmtMoney(short)}.` : ''}`, 'money'); }
    }
  }
});
FLOW_HOOKS.push(s => (s.person.garage || []).filter(g => g.fin).map(g => [`Payments on ${CARS[g.id].name.replace(/^(A|The) /, x => x.toLowerCase())}`, -Math.round(g.fin.pay)]));

// One line at the end of the year: what came in, and from where.
function payLine(s, parts, costs) {
  const l = parts.filter(x => x[1] > 0);
  if (!l.length || s.person.age < 15) return;
  log(s, `Paid this year, after tax: ${l.map(x => `${x[0]} ${fmtMoney(x[1])}`).join(', ')}.${costs > 0 ? ` Living cost you ${fmtMoney(costs)}.` : ''}`, 'money');
}
