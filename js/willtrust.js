/* ============================================================
   SECOND CHANCE - Law, Will and trust: who comes next, and tax

   The rules are in js/dynasty.js. Here: the screen, choosing the heir,
   what goes into the family trust (tax-free up to TRUST_FREE over a life),
   gifts, and life insurance.
   person.trust = { money, rule, forId, put, homes: [], biz: [] }
   person.lifeCover = null | { sum, from }      npc.gifts = what you gave them
   ============================================================ */

const TRUST_FREE = 5000000;
const GIFT_FREE = 20000;
const GIFT_TAX = 0.2;
const trustOf = s => Object.assign({ money: 0, rule: 25, forId: null, put: 0, homes: [], biz: [] }, s.person.trust || {});
// Of what goes in, only the part over the allowance is taxed.
const trustTax = (s, v) => Math.round(Math.max(0, trustOf(s).put + v - TRUST_FREE) * TRUST_TAX) - Math.round(Math.max(0, trustOf(s).put - TRUST_FREE) * TRUST_TAX);
const trustFor = s => { const t = s.person.trust; return t && t.forId ? s.people.find(n => n.id === t.forId && n.alive) || null : null; };
// Homes and businesses inside the trust, in money.
function trustThings(s) { const t = s.person.trust; if (!t) return 0; return s.person.homes.filter(h => (t.homes || []).includes(h.id)).reduce((x, h) => x + Math.max(0, h.value - (h.mortgage || 0)), 0) + s.person.biz.filter(b => (t.biz || []).includes(b.id)).reduce((x, b) => x + Math.round(bizCap(b) * b.own / 100), 0); }
function trustShare(s, n, cut) { const f = trustFor(s); return f ? (f.id === n.id ? 1 : 0) : cut; }
function putInTrust(s, v) {
  const p = s.person;
  if (!(v >= 1000) || p.money < v || p.age < 21 || p.prison || usedThisYear(s, 'trust') || (!p.trust && v < 10000)) return null;
  markUsed(s, 'trust');
  const tax = trustTax(s, v);
  const was = !!p.trust;
  p.money -= v;
  p.trust = trustOf(s); p.trust.money += v - tax; p.trust.put += v;
  if (!was) log(s, 'You set up a family trust.', 'milestone');
  return tax;
}
registerPopup('trust', s => {
  const p = s.person; const t = p.trust; const f = trustFor(s); const left = Math.max(0, TRUST_FREE - trustOf(s).put);
  const block = p.age < 21 ? 'Needs age 21.' : usedThisYear(s, 'trust') ? 'Once a year.' : p.money < 10000 && !t ? 'The first payment must be $10,000 or more.' : p.money < 1000 ? 'You have nothing to put in.' : null;
  const go = (label, icon, desc, id, locked) => ({ label, icon, desc, act: 'popup_open', args: [id], locked });
  return { title: 'Family trust', icon: '🏛️', text: `Whatever is in it goes to your family without inheritance tax. You can put in ${fmtMoney(left)} more free of tax. After that it is 15%. You cannot take it back.`, html: (t ? kvRow('Money in it', fmtMoney(t.money)) + (trustThings(s) ? kvRow('Homes and businesses', fmtMoney(trustThings(s))) : '') + kvRow('It is for', f ? esc(f.first) : 'All of them') : '') + (block ? '<div style="height:10px"></div>' : amountBox('50,000')), options: [
    { label: 'Put that in', icon: '📥', desc: 'Type an amount above.', act: 'trust_typed', locked: block },
    ...[0.1, 0.25, 0.5].map(x => { const v = Math.floor(p.money * x / 1000) * 1000; return { label: `Put in ${fmtMoney(v)}`, icon: '📥', desc: trustTax(s, v) ? `${fmtMoney(v - trustTax(s, v))} after tax.` : 'Free of tax.', act: 'trust_put', args: [v], locked: block || (!t && v < 10000 ? 'The first payment must be $10,000 or more.' : v < 1000 ? 'Too little.' : null) }; }),
    ...(t ? [go('Who it is for', '👤', f ? `${f.first}, and nobody else.` : 'Shared, as your will says.', 'trust_who', willLine(s).length ? null : 'There is nobody yet.'), go('Put a home in it', '🏠', `${t.homes.length} in it.`, 'trust_homes', p.homes.some(h => !h.co) ? null : 'You own none.'), go('Put a business in it', '🏢', `${t.biz.length} in it. It is never split up.`, 'trust_biz', p.biz.length ? null : 'You own none.'),
      ...[[18, 'Open it at 18'], [25, 'Open it at 25'], ['degree', 'Open it after college']].map(([r, l]) => ({ label: l, icon: '🗝️', act: 'trust_rule', args: [r], locked: t.rule === r ? 'The rule now.' : null }))] : [])] };
});
registerAct('trust_put', (s, v) => (putInTrust(s, v) === null ? null : { popup: 'trust' }));
registerAct('trust_typed', s => { const v = amountTyped(s.person.money); const tax = v ? putInTrust(s, v) : null; if (tax === null) return { ok: false, text: s.person.trust ? 'Type an amount above. The least is $1,000.' : 'Type an amount above. The first payment must be $10,000 or more.', stay: true }; BIZ_AMOUNT = ''; return { ok: true, title: 'In the trust', text: `${fmtMoney(v)}. ${tax ? `${fmtMoney(tax)} of it was tax.` : 'None of it was tax.'} There was a very long document, and one very small signature.`, stay: true }; });
registerPopup('trust_who', s => ({ title: 'Who is it for?', icon: '👤', options: [{ label: 'All of them, as the will says', icon: '👪', act: 'trust_for', args: [null], locked: trustOf(s).forId ? null : 'It is.' }].concat(kinList(s).map(n => ({ label: fullName(n), icon: '👤', desc: `${roleLabel(n)}, ${n.age}.`, act: 'trust_for', args: [n.id], locked: trustOf(s).forId === n.id ? 'It is.' : null }))), close: 'Back' }));
registerAct('trust_for', (s, id) => { if (!s.person.trust || (id && !kinList(s).some(n => n.id === id))) return null; s.person.trust.forId = id; return { popup: 'trust' }; });
const inTrust = (t, k, id) => (t[k] || []).includes(id);
registerPopup('trust_homes', s => ({ title: 'Homes in the trust', icon: '🏠', text: 'You go on living in them. No inheritance tax is paid on them.', options: s.person.homes.filter(h => !h.co).map(h => ({ label: `${inTrust(trustOf(s), 'homes', h.id) ? 'Take out: ' : ''}${h.name}`, icon: '🏠', fx: [[fmtMoney(h.value)]], act: 'trust_thing', args: ['homes', h.id] })), close: 'Back' }));
registerPopup('trust_biz', s => ({ title: 'Businesses in the trust', icon: '🏢', text: 'You go on running them. They are passed on whole, and free of tax.', options: s.person.biz.map(b => ({ label: `${inTrust(trustOf(s), 'biz', b.id) ? 'Take out: ' : ''}${b.name}`, icon: BIZ_BY_ID[b.type].icon, fx: [[fmtMoney(bizCap(b) * b.own / 100)]], act: 'trust_thing', args: ['biz', b.id] })), close: 'Back' }));
registerAct('trust_thing', (s, k, id) => { const t = s.person.trust; if (!t || !['homes', 'biz'].includes(k) || !s.person[k].some(x => x.id === id)) return null; t[k] = inTrust(t, k, id) ? t[k].filter(x => x !== id) : (t[k] || []).concat(id); return { popup: k === 'homes' ? 'trust_homes' : 'trust_biz' }; });

/* ---------------- The heir ---------------- */

const kinList = s => heirCandidates(s).slice().sort((a, b) => Object.keys(HEIR_KINDS).indexOf(a.role) - Object.keys(HEIR_KINDS).indexOf(b.role) || b.closeness - a.closeness);
const heirOf = s => { const w = willOf(s); return w.mode !== 'equal' && w.heirId ? s.people.find(n => n.id === w.heirId && n.alive) || null : null; };
registerPopup('heir_pick', s => ({ title: 'Choose your heir', icon: '👑', text: 'Anybody in the family. A child, a grandchild, a brother, a niece.', options: kinList(s).slice(0, 14).map(n => ({ label: fullName(n), icon: '👤', desc: `${roleLabel(n)}, ${n.age}. Bond ${Math.round(n.closeness)}.`, act: 'popup_open', args: ['heir_share', n.id], locked: null })).concat([{ label: 'Nobody in particular', icon: '⚖️', desc: 'Equal shares.', act: 'will_set', args: ['equal', null] }]) }));
registerPopup('heir_share', (s, id) => { const n = s.people.find(x => x.id === id); return n && { title: `How much for ${n.first}?`, icon: '👑', text: willLine(s).filter(x => x.id !== id).length ? 'The others share the rest. Somebody close who gets nothing may go to court.' : 'There is nobody else in line.', options: [[0.4, 'Two fifths'], [0.6, 'Most of it'], [0.8, 'Nearly all of it']].map(([v, l]) => ({ label: `${l}: ${Math.round(v * 100)}%`, icon: '⭐', act: 'heir_set', args: [id, v] })).concat([{ label: 'Everything', icon: '👑', act: 'heir_set', args: [id, 1] }]), close: 'Back' }; });
registerAct('heir_set', (s, id, v) => { const n = kinList(s).find(x => x.id === id); if (!n || !(v > 0 && v <= 1) || s.person.age < 18) return null; saveWill(s, { mode: v >= 1 ? 'all' : 'most', heirId: id, share: v >= 1 ? 1 : v }); const x = inheritance(s, n); return { ok: true, title: `${n.first} comes next`, text: `${n.first} will have ${Math.round(x.cut * 100)}% of it, about ${fmtMoney(x.value - x.tax + x.trust)} after tax. You told the lawyer. You have not told ${n.first}.` }; });

/* ---------------- Gifts, while you are here ---------------- */

registerPopup('gifts', s => ({ title: 'Give money now', icon: '🎁', text: `The first ${fmtMoney(GIFT_FREE)} a year to each person is free of tax. After that it is 20%. They keep it, whatever happens to you.`, options: kinList(s).slice(0, 14).map(n => ({ label: fullName(n), icon: '🎁', desc: `${roleLabel(n)}, ${n.age}.${n.gifts ? ` You have given ${fmtMoney(n.gifts)}.` : ''}`, act: 'popup_open', args: ['gift_one', n.id], locked: usedThisYear(s, 'gift_kin_' + n.id) ? 'Done this year.' : null })) }));
registerPopup('gift_one', (s, id) => { const n = s.people.find(x => x.id === id); return n && { title: `For ${n.first}`, icon: '🎁', text: `${fmtMoney(GIFT_FREE)} is free of tax.`, html: amountBox('20,000'), options: [{ label: 'Give that much', icon: '🎁', act: 'gift_kin', args: [id, null] }, { label: `Give ${fmtMoney(GIFT_FREE)}`, icon: '🎁', desc: 'All of it free of tax.', act: 'gift_kin', args: [id, GIFT_FREE], locked: s.person.money < GIFT_FREE ? `You have ${fmtMoney(s.person.money)}.` : null }], close: 'Back' }; });
registerAct('gift_kin', (s, id, amount) => {
  const n = kinList(s).find(x => x.id === id);
  if (!n || s.person.age < 18 || s.person.prison || usedThisYear(s, 'gift_kin_' + id)) return null;
  const v = amount || amountTyped(s.person.money);
  if (!(v >= 100) || s.person.money < v) return { ok: false, text: 'Type an amount above. The least is $100.', stay: true };
  markUsed(s, 'gift_kin_' + id);
  const tax = Math.round(Math.max(0, v - GIFT_FREE) * GIFT_TAX);
  s.person.money -= v; n.gifts = (n.gifts || 0) + v - tax; adjustCloseness(n, Math.min(10, 2 + Math.round(Math.log10(v)))); BIZ_AMOUNT = '';
  log(s, `You gave ${n.first} ${fmtMoney(v - tax)}.`, 'family');
  return { ok: true, title: `For ${n.first}`, text: `${fmtMoney(v - tax)}${tax ? `, after ${fmtMoney(tax)} in tax` : ', and no tax'}. ${n.age < 18 ? `It is in an account, with a small elephant on the front.` : `${n.first} did not know what to say, and said it for quite a long time.`}` };
});

/* ---------------- Life insurance ---------------- */

const COVER_SUMS = [100000, 500000, 2000000];
const coverCost = (s, sum) => Math.round(sum * 0.0009 * Math.pow(1.082, Math.max(0, s.person.age - 20)) * (s.person.stats.health < 40 ? 1.8 : 1) * (s.person.flags.smoker ? 1.5 : 1));
registerPopup('life_cover', s => ({ title: 'Life insurance', icon: '🛟', text: 'It pays your family when you die, free of tax. It costs more every year that you do not.', options: COVER_SUMS.map(v => ({ label: `Cover of ${fmtMoney(v)}`, icon: '🛟', fx: [[`${fmtMoney(coverCost(s, v))} this year`, 'cost']], act: 'cover_set', args: [v], locked: s.person.lifeCover && s.person.lifeCover.sum === v ? 'You have this.' : s.person.age > 75 ? 'They stop at 75.' : s.person.money < coverCost(s, v) ? `Needs ${fmtMoney(coverCost(s, v))}.` : null })).concat(s.person.lifeCover ? [{ label: 'Cancel it', icon: '✂️', act: 'cover_set', args: [0] }] : []) }));
registerAct('cover_set', (s, v) => { const p = s.person; if (p.age < 18 || p.prison) return null; if (!v) { p.lifeCover = null; return { ok: true, text: 'You cancelled it. They sounded relieved.' }; } if (!COVER_SUMS.includes(v) || p.age > 75 || p.money < coverCost(s, v)) return null; p.lifeCover = { sum: v, from: p.age }; return { ok: true, title: 'You are covered', text: `${fmtMoney(v)}. They asked if you jump out of aeroplanes. The first bill comes at the end of the year.` }; });
FLOW_HOOKS.push(s => (s.person.lifeCover ? [['Life insurance', -coverCost(s, s.person.lifeCover.sum)]] : []));

registerSystem({
  id: 'willtrust', order: 88.5,
  init(s) { s.person.lifeCover = null; },
  migrate(s) { const p = s.person; if (p.lifeCover === undefined) p.lifeCover = null; if (p.trust) p.trust = trustOf(s); },
  heir(oldS, ns) {
    ns.person.lifeCover = null;
    const x = oldS.inherit; const n = oldS.people.find(q => q.id === x.id); const from = oldS.person.first;
    const c = oldS.person.lifeCover;
    if (c) { const v = Math.round(c.sum * x.cut); ns.person.money += v; log(ns, `${from}'s life insurance paid you ${fmtMoney(v)}, free of tax.`, 'money'); }
    if (n && n.gifts) { const v = Math.round(n.gifts * (n.age < 21 ? 1 : 0.85)); ns.person.money += v; log(ns, `You still have ${fmtMoney(v)} of what ${from} gave you.`, 'money'); }
    ns.people.forEach(q => { delete q.gifts; });
  },
  year(s) { const p = s.person; const c = p.lifeCover; if (!c || p.prison) return; const v = coverCost(s, c.sum); if (p.money >= v) p.money -= v; else { p.lifeCover = null; log(s, 'You could not pay for your life insurance, so it stopped.', 'money'); } }
});

function renderWillTab() {
  const s = G; const p = s.person; const line = willLine(s); const h = heirOf(s); const t = p.trust;
  const total = Math.max(0, netWorth(s) - officeWorth(s));
  const rows = line.map(n => { const x = inheritance(s, n); return kvRow(`${esc(n.first)}, ${roleLabel(n).toLowerCase()}`, `${Math.round(x.cut * 100)}%, ${shortMoney(x.value - x.tax + x.trust)}`); }).join('');
  const tax = line.reduce((a, n) => a + inheritance(s, n).tax, 0);
  const op = (label, icon, desc, id, locked) => optionButton({ label, icon, desc, act: 'popup_open', args: [id], locked });
  const none = kinList(s).length ? null : 'There is nobody in the family yet.';
  return `<div class="card"><h2>Who comes next</h2>${h ? `<div class="person-top"><b>${esc(fullName(h))}</b><span>${roleLabel(h)}, ${h.age}</span></div>` : '<p class="muted">Nobody chosen. It is shared out equally.</p>'}${rows}${line.length ? kvRow('Inheritance tax, if it were today', `<span class="${tax ? 'debt' : 'gain'}">${tax ? shortMoney(tax) : 'None'}</span>`) : ''}<div class="opts" style="margin-top:10px">${op('Choose your heir', '👑', 'And how much of it is theirs.', 'heir_pick', none)}${op('Your will', '📜', 'Homes, charity, who looks after the children, a letter.', 'will', null)}</div></div>
    <div class="card"><h2>Free of tax</h2><p class="small muted">Each person can have ${fmtMoney(DEATH_FREE)} without tax. After that the state takes 35%. These three get round it, politely.</p>${kvRow('What you own', fmtMoney(total))}<div class="opts" style="margin-top:10px">${op('Family trust', '🏛️', t ? `${fmtMoney(t.money + trustThings(s))} in it.` : `Up to ${fmtMoney(TRUST_FREE)}, free of tax.`, 'trust', null)}${op('Give money now', '🎁', `${fmtMoney(GIFT_FREE)} a year to each of them, free of tax.`, 'gifts', none)}${op('Life insurance', '🛟', p.lifeCover ? `${fmtMoney(p.lifeCover.sum)}, for ${fmtMoney(coverCost(s, p.lifeCover.sum))} a year.` : 'Your family gets money when you die.', 'life_cover', null)}</div>${p.trustFund ? kvRow('Waiting for you', `${fmtMoney(p.trustFund.money)}. ${TRUST_RULES[p.trustFund.rule]}`) : ''}</div>`;
}
registerTab({ id: 'heirs', label: 'Will and trust', order: 60.2, show: s => s.person.age >= 18, render: () => renderWillTab() });
