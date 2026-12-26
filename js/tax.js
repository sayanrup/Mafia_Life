/* ============================================================
   SECOND CHANCE - tax: do it yourself, or pay somebody

   person.books = { accountant: key of ACCOUNTANTS, style: key of TAX_STYLES,
     filed: year you did it yourself, care: 0-1, yearTax, abroad, back }
   Tax itself is taken before you see the money. This is the return:
   what you get back, what it costs, and what happens if they look.
   ============================================================ */

// [label, icon, a year, share of tax they get back, chance the tax office looks, line]
const ACCOUNTANTS = {
  none: ['Do it yourself', '👟', 0, 0, 0.05, 'In a shoebox, in April. You have to remember to do it.'], clerk: ['A local accountant', '✏️', 600, 0.05, 0.03, 'Two pencils. Never hurries.'], firm: ['An accountancy firm', '🏢', 3500, 0.1, 0.022, 'They found your bicycle, and deducted it.'],
  ca: ['A chartered accountant', '🎓', 9000, 0.15, 0.012, 'Letters after the name. Reads page nine.'], big4: ['One of the Big Four', '🏙️', 45000, 0.24, 0.006, 'Eleven people in one room, all called James. They bill for the biscuits. For the very rich.'], office: ['The family office', '🏛️', 0, 0.26, 0.004, 'She sits down the hall. The office pays her.'], shark: ['Somebody Danny knows', '🦈', 9000, 0.32, 0.075, 'Does not write to you. Rings. From a car.']
};
const TAX_STYLES = { honest: ['Tell them everything', '🕊️', 0, 0, 0.15, 'You sleep.'], claims: ['Claim for everything', '🧾', 0.08, 0.03, 0.55, 'The dog is a security expense.'], hide: ['Leave some of it out', '🤫', 0.32, 0.1, 1.8, 'A second notebook. It is a crime, and it has a cupboard.'] };

// Everything that came in this year, not only wages.
function taxPaid(s) {
  const p = s.person;
  const job = p.job && !p.prison ? jobSalary(p.job) : 0;
  let other = 0;
  for (const fn of FLOW_HOOKS) for (const [name, v] of fn(s)) if (v > 0 && name !== 'Accountant, after what they save') other += v;
  return Math.max(0, Math.round(job - takeHome(job) + other * 0.22));
}
const taxRisk = b => clamp(ACCOUNTANTS[b.accountant][4] * (b.accountant === 'none' && b.care ? 1 - b.care : 1) + TAX_STYLES[b.style][3], 0.002, 0.4);
const riskWord = v => (v >= 0.13 ? 'High' : v >= 0.06 ? 'Real' : v >= 0.025 ? 'Small' : 'Very small');

registerPopup('accountant', s => {
  const b = s.person.books;
  const t = taxPaid(s);
  return { title: 'Who does your tax?', icon: '🧾', text: `About ${fmtMoney(t)} of tax this year, on everything that comes in.`, options: Object.entries(ACCOUNTANTS).map(([id, a]) => ({ label: a[0], icon: a[1], desc: a[5], fx: [[a[2] ? `${fmtMoney(a[2])} a year` : 'Free', a[2] ? 'cost' : ''], ...(a[3] ? [[`Gets back about ${fmtMoney(t * a[3])}`]] : []), [`Risk: ${riskWord(a[4]).toLowerCase()}`, a[4] >= 0.06 ? 'down' : '']], act: 'acc_set', args: [id], locked: b.accountant === id ? 'You have this one.' : id === 'office' && !(staffOf(s) || {}).books ? 'Hire an accountant for the family office first (Legacy, Family office).' : null })) };
});
registerAct('acc_set', (s, id) => { if (!ACCOUNTANTS[id] || s.person.age < 18 || (id === 'office' && !(staffOf(s) || {}).books)) return null; s.person.books.accountant = id; return { ok: true, title: ACCOUNTANTS[id][0], text: { shark: 'He asked for nothing in writing. He asked for it twice.', none: 'You bought a new shoebox. Remember to use it: it is a button, on this screen, every year.', big4: 'They gave you a pen, a lunch, and a contract as thick as a loaf.' }[id] || 'They read your papers, and closed their eyes for a moment.', stay: true }; });
registerPopup('tax_style', s => ({ title: 'What do you tell them?', icon: '🕯️', text: 'The tax office reads nearly everything. It reads slowly.', options: Object.entries(TAX_STYLES).map(([id, x]) => ({ label: x[0], icon: x[1], desc: x[5], fx: [[x[2] ? `Gets back ${Math.round(x[2] * 100)}% more` : 'Nothing extra'], [`Risk ${x[3] ? `+${Math.round(x[3] * 100)}%` : 'none'}`, x[3] > 0.05 ? 'down' : '']], act: 'tax_say', args: [id], locked: s.person.books.style === id ? 'This is what you do.' : null })) }));
registerAct('tax_say', (s, id) => { if (!TAX_STYLES[id] || s.person.age < 18) return null; s.person.books.style = id; if (id === 'hide') adjust(s, { karma: -4 }); return { ok: true, title: TAX_STYLES[id][0], text: { honest: 'You wrote it all down. It took one side of paper. You had thought that it would be more.', claims: 'Your sofa is an office now. It has not been told.', hide: 'It is only a number. You left out the number.' }[id], stay: true }; });
registerAct('tax_file', s => {
  const p = s.person;
  const b = p.books;
  if (p.age < 18 || p.prison || b.accountant !== 'none' || usedThisYear(s, 'tax_file')) return null;
  markUsed(s, 'tax_file');
  b.filed = s.year;
  const good = statCheck(p.stats.smarts + 6, 45, 'smarts');
  b.care = good ? 0.8 : 0;
  adjust(s, { stress: 4 });
  if (!good) return { ok: false, title: 'Your return', text: 'You sent it off. That night, in bed, you remembered box eleven.', stay: true };
  const back = Math.round(Math.min(2500, taxPaid(s) * 0.03));
  p.money += back;
  return { ok: true, title: 'Your return', text: back > 0 ? `It took a Sunday. You found ${fmtMoney(back)} that was yours all along.` : 'It took a Sunday. They owe you nothing. You owe them nothing. It is a kind of friendship.', stay: true };
});

// Called once a year from the invest system.
function yearTax(s) {
  const p = s.person;
  const b = p.books;
  b.yearTax = taxPaid(s);
  if (p.age < 19 || p.prison) return;
  const a = ACCOUNTANTS[b.accountant];
  const st = TAX_STYLES[b.style];
  let back = Math.round(b.yearTax * (a[3] + st[2]));
  if (a[2]) { if (payOrOwe(p, a[2])) { log(s, `You could not pay ${a[0].toLowerCase()}. You have the shoebox back.`, 'money'); b.accountant = 'none'; } }
  else if (b.accountant === 'none' && b.filed !== s.year - 1 && b.yearTax > 2000) { const late = Math.round(clamp(b.yearTax * 0.02, 100, 2000)); payOrOwe(p, late); back = 0; log(s, `You forgot your tax return. They did not. ${fmtMoney(late)} (Legacy, Tax and record).`, 'money'); }
  p.money += back;
  b.back = back;
  if (b.yearTax > 1500 && chance(taxRisk(b))) auditYou(s, a, st);
  b.care = 0;
}
function auditYou(s, a, st) {
  const p = s.person;
  const b = p.books;
  const hid = b.style === 'hide' || b.accountant === 'shark';
  const fine = Math.round(b.yearTax * (hid ? 1.8 : st[4]) * (b.accountant === 'big4' ? 0.6 : b.accountant === 'ca' ? 0.75 : 1));
  payOrOwe(p, fine);
  adjust(s, { stress: hid ? 14 : 6 });
  if (!hid) { log(s, `The tax office went through your books. ${b.style === 'claims' ? 'They do not think that the dog is an office.' : 'There was a mistake. It was an honest one, and they were nearly nice about it.'} ${fmtMoney(fine)}.`, 'money'); return; }
  addLawHeat(s, 15);
  log(s, `The tax office went through your books${b.accountant === 'big4' ? ', and eleven people called James went very quiet' : ''}. You owe them ${fmtMoney(fine)}${b.accountant === 'shark' ? ', and Danny\'s friend has changed his number' : ''}.`, 'money');
  if (b.accountant === 'shark') b.accountant = 'none';
  if (chance(0.3) && !p.law.case) openCase(s, 'tax evasion', 2);
}
function ensureTax(s) { const b = s.person.books; if (!b) return; if (!TAX_STYLES[b.style]) b.style = 'honest'; if (!ACCOUNTANTS[b.accountant]) b.accountant = 'none'; if (b.care === undefined) b.care = 0; }
registerSystem({ id: 'tax', order: 55, init: ensureTax, migrate: ensureTax, heir: (oldS, ns) => ensureTax(ns) });
function renderTaxCard() {
  const p = G.person;
  if (p.age < 18) return '';
  ensureTax(G);
  const b = p.books;
  const a = ACCOUNTANTS[b.accountant];
  const self = b.accountant === 'none';
  return `<div class="card"><h2>Tax</h2>${kvRow('This year, about', fmtMoney(taxPaid(G)))}${kvRow('Who does it', a[0])}${kvRow('What you tell them', TAX_STYLES[b.style][0])}${kvRow('Chance that they look', riskWord(taxRisk(b)))}${b.back ? kvRow('Got back last year', fmtMoney(b.back)) : ''}<div class="opts" style="margin-top:10px">
    ${self ? optionButton({ label: 'Do your tax return', icon: '👟', desc: 'Every year, or there is a fine.', act: 'tax_file', locked: usedThisYear(G, 'tax_file') ? 'Sent.' : p.prison ? 'Not from in here.' : null }) : ''}${optionButton({ label: 'Choose who does it', icon: '🧾', desc: 'A local accountant, a firm, a chartered accountant, the Big Four.', act: 'popup_open', args: ['accountant'] })}${optionButton({ label: 'What to tell them', icon: '🕯️', act: 'popup_open', args: ['tax_style'] })}</div></div>`;
}
