/* ============================================================
   SECOND CHANCE - running a business: people, money, decisions

   Every business b also has:
     team  : [{ id, first, last, role: intern | crew | senior | manager,
               skill, loyal, pay, years }]
     cands : who has applied this year, same shape
     keep  : share of the profit that stays in the business, 0-100
     ask   : null | { id: decision, ctx: { who } }   this year's question
     later : [{ in: years, fx, text }]               what a choice does afterwards
   b.manager stays true while somebody on the team is the manager.
   The rest of the staff are inside the running costs, as before.
   ============================================================ */

const TEAM_ROLE = { intern: ['Intern', 0.28, '🎒'], crew: ['Crew', 1, '🧑'], senior: ['Senior', 1.4, '⭐'], manager: ['Manager', 1.9, '🗝️'] };
const NEXT_ROLE = { intern: 'crew', crew: 'senior', senior: 'manager' };
const teamMax = b => 3 + b.level;
// One ordinary wage here. A market stall pays like a market stall.
function bizWage(b) { return Math.round(clamp(BIZ_BY_ID[b.type].costs * 0.07, 1500, 70000) * Math.pow(1.12, b.level - 1) / 100) * 100; }
const teamPay = b => (b.team || []).reduce((t, w) => t + w.pay, 0);
const managerOf = b => (b.team || []).find(w => w.role === 'manager') || null;
// Good people sell more than they cost. Tired, disloyal or new ones do not.
function teamLift(b) {
  const x = (b.team || []).reduce((t, w) => t + { intern: 0.35, crew: 1, senior: 1.45, manager: 1.7 }[w.role] * (0.0175 + w.skill * 0.00123) * (0.6 + w.loyal / 160), 0);
  return 1 + flatten(x * 100, 70) / 100;
}
function newWorker(b, role) {
  const g = pick(['male', 'female']);
  const skill = role === 'intern' ? rand(12, 38) : role === 'manager' ? rand(48, 82) : rand(28, 68);
  return { id: uid('w'), first: firstNameFor(g), last: pick(LAST_NAMES), role, skill, loyal: rand(45, 70), pay: Math.round(bizWage(b) * TEAM_ROLE[role][1] * (0.82 + skill / 260) / 100) * 100, years: 0 };
}
function newCands(b) { b.cands = [newWorker(b, 'intern'), newWorker(b, 'intern'), newWorker(b, 'crew'), newWorker(b, 'crew'), newWorker(b, 'manager')]; }
function ensureTeam(b) {
  if (!Array.isArray(b.team)) { b.team = []; if (b.manager) b.team.push(newWorker(b, 'manager')); }
  if (!Array.isArray(b.cands)) newCands(b);
  if (!Array.isArray(b.later)) b.later = [];
  if (b.keep === undefined) b.keep = 100; // businesses from before kept everything
  if (b.ask === undefined) b.ask = null;
  b.manager = !!managerOf(b);
}

registerPopup('team_hire', (s, id) => {
  const b = bizById(s, id);
  if (!b) return null;
  ensureTeam(b);
  const full = b.team.length >= teamMax(b);
  return { title: `Who has applied to ${esc(b.name)}`, icon: '📇', text: `${b.team.length} of ${teamMax(b)} people. A bigger business has room for more.`, options: b.cands.map(w => ({ label: `${esc(w.first)} ${esc(w.last)}`, icon: TEAM_ROLE[w.role][2], desc: { intern: 'Would like to learn. Will make the tea, and tell people about it.', crew: 'Has done this before.', manager: 'Would run it for you. Has a folder.' }[w.role], fx: [[TEAM_ROLE[w.role][0]], [`${fmtMoney(w.pay)} a year`, 'cost'], [`Skill ${w.skill}`, w.skill < 35 ? 'down' : '']], act: 'team_add', args: [id, w.id], locked: full ? 'There is no room.' : w.role === 'manager' && managerOf(b) ? 'You have a manager.' : null })), close: 'Not this year' };
});
registerAct('team_add', (s, id, wid) => {
  const b = bizById(s, id);
  const w = b && (b.cands || []).find(x => x.id === wid);
  if (!w || b.team.length >= teamMax(b) || (w.role === 'manager' && managerOf(b))) return null;
  b.cands = b.cands.filter(x => x !== w);
  b.team.push(w);
  b.manager = !!managerOf(b);
  if (w.role === 'manager') s.nextPopup = { id: 'vision', args: [id] };
  return { ok: true, title: `${w.first} ${w.last}`, text: pick([`${w.first} came in ten minutes early, and stood outside until it was time.`, `${w.first} has asked where to put a coat. There is not a place. There will be a place.`, `${w.first} already knows where the biscuits are.`]), stay: true };
});
registerPopup('team_one', (s, id, wid) => {
  const b = bizById(s, id);
  const w = b && (b.team || []).find(x => x.id === wid);
  if (!w) return null;
  const did = k => (usedThisYear(s, `tm_${wid}_${k}`) ? 'Done this year.' : null);
  const next = NEXT_ROLE[w.role];
  const need = { crew: 22, senior: 55, manager: 62 }[next];
  const cost = Math.round(bizWage(b) * 0.35);
  return { title: `${esc(w.first)} ${esc(w.last)}`, icon: TEAM_ROLE[w.role][2], text: `${TEAM_ROLE[w.role][0]} at ${esc(b.name)}, ${w.years ? `for ${w.years} year${w.years > 1 ? 's' : ''}` : 'new this year'}.`, html: statBar('Skill', w.skill) + statBar('Loyalty', w.loyal) + kvRow('Pay', `${fmtMoney(w.pay)} a year`) + '<div style="height:8px"></div>', options: [
    ...(w.role === 'manager' ? [{ label: `Vision: ${VISIONS[visionOf(b)].label}`, icon: VISIONS[visionOf(b)].icon, desc: 'Growth, steady, ready for an IPO, or you decide.', act: 'popup_open', args: ['vision', id] }] : []),
    { label: 'Train them', icon: '📚', fx: [[fmtMoney(cost), 'cost'], ['Skill up']], act: 'team_do', args: [id, wid, 'train'], locked: did('train') || (b.cash < cost ? `Needs ${fmtMoney(cost)} in the till.` : null) },
    { label: 'Give them a raise', icon: '💵', fx: [['Pay +10%', 'cost'], ['Loyalty +16']], act: 'team_do', args: [id, wid, 'raise'], locked: did('raise') },
    ...(next ? [{ label: w.role === 'intern' ? 'Take them on properly' : next === 'manager' ? 'Make them the manager' : 'Promote them', icon: '🪜', desc: next === 'manager' ? 'They take the decisions and stock up. You give the vision. It frees a place for another business.' : '', fx: [[TEAM_ROLE[next][0]], [`${fmtMoney(bizWage(b) * TEAM_ROLE[next][1])} a year`, 'cost']], act: 'team_do', args: [id, wid, 'up'], locked: did('up') || (w.role === 'intern' && w.years < 1 ? 'After a year.' : w.skill < need ? `Needs skill of ${need}. Has ${Math.round(w.skill)}.` : next === 'manager' && managerOf(b) ? 'You have a manager.' : null) }] : []),
    { label: 'Have lunch', icon: '🥪', fx: [['Loyalty +7']], act: 'team_do', args: [id, wid, 'lunch'], locked: did('lunch') }, { label: 'Let them go', icon: '🚪', act: 'team_do', args: [id, wid, 'fire'] }] };
});
registerAct('team_do', (s, id, wid, k) => {
  const b = bizById(s, id);
  const w = b && (b.team || []).find(x => x.id === wid);
  if (!w || (k !== 'fire' && usedThisYear(s, `tm_${wid}_${k}`))) return null;
  const name = `${w.first} ${w.last}`;
  if (k === 'train') { const c = Math.round(bizWage(b) * 0.35); if (b.cash < c) return null; markUsed(s, `tm_${wid}_train`); b.cash -= c; const g = Math.max(2, Math.round((w.role === 'intern' ? 15 : 11) * (1.1 - w.skill / 115))); w.skill = clamp(w.skill + g, 0, 100); w.loyal = clamp(w.loyal + 3, 0, 100); return { ok: true, title: name, text: `${w.first} came back with a certificate, and has laminated it. Skill +${g}.`, stay: true }; }
  if (k === 'raise') { markUsed(s, `tm_${wid}_raise`); w.pay = Math.round(w.pay * 1.1 / 100) * 100; w.loyal = clamp(w.loyal + 16, 0, 100); return { ok: true, title: name, text: `${w.first} said "Oh", and then, from the corridor, something louder.`, stay: true }; }
  if (k === 'lunch') { markUsed(s, `tm_${wid}_lunch`); w.loyal = clamp(w.loyal + 7, 0, 100); return { ok: true, title: name, text: `${w.first} has a brother who keeps bees. You had worked together for ages. You had not known about the bees.`, stay: true }; }
  if (k === 'up') {
    const next = NEXT_ROLE[w.role];
    if (!next || w.skill < { crew: 22, senior: 55, manager: 62 }[next] || (w.role === 'intern' && w.years < 1) || (next === 'manager' && managerOf(b))) return null;
    markUsed(s, `tm_${wid}_up`);
    w.role = next; w.pay = Math.max(w.pay, Math.round(bizWage(b) * TEAM_ROLE[next][1] / 100) * 100); w.loyal = clamp(w.loyal + 20, 0, 100);
    b.manager = !!managerOf(b); b.morale = clamp(b.morale + 4, 0, 100);
    if (next === 'manager') s.nextPopup = { id: 'vision', args: [id] };
    if (next === 'manager') log(s, `${name} runs ${b.name} for you now.`, 'career');
    return { ok: true, title: name, text: { crew: `${w.first} rang home from the stock room. You could hear the cheering.`, senior: `${w.first} has a chair now. It was always there. It is ${w.first}'s chair now.`, manager: `You gave ${w.first} the keys. ${w.first} counted them, and gave you back the one to the roof. "You will want that," said ${w.first}.` }[next], stay: true };
  }
  if (k !== 'fire') return null;
  b.team = b.team.filter(x => x !== w); b.manager = !!managerOf(b); if (!b.manager) b.bossWas = null; b.morale = clamp(b.morale - 6, 0, 100);
  return { ok: true, title: name, text: `${w.first} took a plant, and left you the stapler. Morale -6.` };
});

/* ---------------- Money in, money out ---------------- */

let BIZ_AMOUNT = '';
const amountTyped = max => Math.floor(clamp(Number(String(BIZ_AMOUNT).replace(/[^0-9.]/g, '')) || 0, 0, Math.max(0, max)));
const amountBox = hint => `<label class="lbl" for="biz-amount">Any amount</label><input id="biz-amount" class="amount" inputmode="numeric" autocomplete="off" placeholder="${hint}" value="${esc(BIZ_AMOUNT)}" oninput="BIZ_AMOUNT = this.value">`;
registerAct('biz_custom', (s, id, dir) => {
  const b = bizById(s, id);
  if (!b || s.person.prison) return null;
  const v = amountTyped(dir === 'in' ? s.person.money : b.cash);
  BIZ_AMOUNT = '';
  if (v < 1) return { ok: false, text: dir === 'in' ? 'Type an amount first. You can put in anything up to what you have.' : 'Type an amount first. You can take out anything up to what is in the till.', stay: true };
  if (dir === 'in') { s.person.money -= v; b.cash += v; b.invested += v; return { ok: true, title: 'Money in', text: `${fmtMoney(v)} went into ${b.name}. The till holds ${fmtMoney(b.cash)}.`, stay: true }; }
  const tax = Math.round(v * 0.2);
  b.cash -= v; s.person.money += v - tax;
  return { ok: true, title: 'Money out', text: `You took ${fmtMoney(v)} out of ${b.name}, and paid ${fmtMoney(tax)} in tax.`, stay: true };
});
registerAct('biz_keep', (s, id, v) => { const b = bizById(s, id); if (!b || ![0, 25, 50, 75, 100].includes(v)) return null; b.keep = v; return { popup: 'biz_money', args: [id] }; });
// Splits a year's profit. Reinvested money stays in the till and makes the place grow.
function splitProfit(s, b, profit) {
  if (profit <= 0) { b.cash += profit; b.paid = 0; return; }
  const stay = Math.round(profit * b.keep / 100);
  const out = profit - stay;
  b.cash += stay;
  const grow = Math.min(3, stay / Math.max(1, bizCosts(b)) * 9);
  b.boost += Math.round(grow * 10) / 10;
  const mine = Math.round(out * b.own / 100);
  b.paid = mine;
  if (mine > 0) { s.person.money += Math.round(mine * 0.8); log(s, `${b.name} paid out ${fmtMoney(out)}.${b.own < 100 ? ` Your ${b.own}% was ${fmtMoney(mine)}` : ` All of it was yours: ${fmtMoney(mine)}`}, before tax.`, 'money'); }
}

/* ---------------- Decisions ----------------
   [id, title, text, when (b, t) => bool, [reply, chance it goes well, effects if well, if badly, text well, text badly, later?] ...]
   effects: applyBizFx keys (q f m s b c cash heat) plus
     bank  : share of a year's costs, in percent, into or out of the till
     karma, stress : the owner
     worker: loyalty of {w}; skill: skill of {w}; quit: {w} leaves
   later : [years, effects, text]                                        */
const D = (id, title, text, when, ...r) => [id, title, text, when, ...r];
const hasTeam = b => b.team.some(w => w.role !== 'intern');
const BIZ_DECISIONS = [
  D('rival', 'Across the road', 'Somebody has opened across the road. It is the same as yours, with a bigger sign, and a balloon.', null, ['Cut your prices', 0.6, { s: 8, c: 3 }, { s: -5, c: 3 }, 'They lasted until March. You have their balloon.', 'They cut theirs as well. You are both very tired.'], ['Be better than them', 0.62, { q: 9, f: 6, bank: -3 }, { bank: -3, s: -4 }, 'People went to look at theirs, and came back.', 'It is better. It is also empty.'], ['Go over and say hello', 0.5, { f: 4, m: 5, karma: 3 }, { s: -5 }, 'You send each other customers now. Nobody can explain it.', 'They were charming. They were looking at your prices.']),
  D('steal', 'The till is short', 'It has been short every Friday since August. {w} works on Fridays.', hasTeam, ['Ask {w}, quietly', 0.65, { worker: 18, karma: 4, m: 4 }, { quit: 1, m: -4 }, 'It was for a hospital bill. {w} has paid back every penny, and has not been late since.', '{w} said nothing, and put the keys on the counter.'], ['Put in a camera', 0.7, { bank: 2, m: -5 }, { m: -10, worker: -20 }, 'It was the drawer. The drawer had a hole in it.', 'It was not {w}. {w} has seen the camera.'], ['Call the police', 0.5, { bank: 3, m: -6, quit: 1 }, { m: -14, f: -6, quit: 1 }, 'They found it all in a biscuit tin.', 'It was a mistake in the adding up. It was your adding up.']),
  D('viral', 'Eleven million people', 'Somebody has filmed your worst customer, and your face. It has been seen eleven million times.', null, ['Put it on a T-shirt', 0.7, { f: 15, s: 9 }, { f: -4, bank: -2 }, 'You sold four thousand. The customer bought one.', 'You have four thousand T-shirts.'], ['Say something kind about them', 0.8, { f: 9, karma: 5 }, { f: 2 }, 'They came back, and said sorry, and that was filmed too.', 'Nobody noticed. It was still kind.']),
  D('landlord', 'The rent', 'The landlord has a new watch, and would like a third more.', null, ['Pay it', 1, { c: 5 }, {}, 'He thanked you, and looked at his watch.', ''], ['Argue', 0.55, { c: -1, stress: 3 }, { c: 7, stress: 5 }, 'You had read the lease. He had not.', 'He had read the lease.'], ['Buy the building', 0.85, { bank: -28, c: -9, b: 3 }, { bank: -34, c: -6 }, 'It is yours. You raised nobody\'s rent, and slept beautifully.', 'It is yours. So is the roof.']),
  D('order', 'A very big order', 'It is six times anything you have ever done. They need it in nine weeks. They are lovely. They are always lovely.', null, ['Take it', 0.52, { bank: 22, s: 6, f: 6, m: -6 }, { bank: -14, q: -7, m: -9 }, 'You slept on the floor, and delivered it in the rain, and they paid that afternoon.', 'It was late. They have stopped being lovely.'], ['Take half', 0.8, { bank: 9, f: 3 }, { bank: -3, m: -3 }, 'It was the right half.', 'Half was still too much.'], ['Say no', 1, { m: 3 }, {}, 'You all went home at five. Somebody else took it. You heard about the somebody else.', '']),
  D('sick', '{w} is ill', 'It is the slow sort. {w} would like to keep coming in. {w} should not be coming in.', hasTeam, ['Full pay, stay at home', 1, { bank: -2, karma: 8, m: 10, worker: 30 }, {}, '{w} came back in the spring, thinner, with a cake for everybody.', '', [2, { q: 6, m: 5 }, '{w} has turned down two better jobs. Nobody had to ask why.']], ['Half pay', 1, { bank: -1, m: -3, worker: -8 }, {}, 'It was legal. Everybody looked it up.', ''], ['Let {w} go', 1, { quit: 1, m: -16, karma: -9 }, {}, 'There was a card. You were not asked to sign it.', '', [1, { f: -7 }, 'Somebody has written about how you treated {w}. It is all true.']]),
  D('inspector', 'The inspector', 'He has a clipboard. He has run a finger along something. He is looking at the finger.', null, ['Show him everything', 0.7, { q: 7, f: 3 }, { bank: -6, q: 3 }, 'He put his clipboard away. He said that he brings his mother here.', 'He wrote for forty minutes. You have mended all of it.'], ['Offer him lunch, and an envelope', 0.5, { c: -2, karma: -7 }, { heat: 14, bank: -9, f: -8 }, 'He had two helpings.', 'He ate the lunch. He has kept the envelope, as evidence.']),
  D('machine', 'The machine', 'It would do the work of four people. It is on a stand, going round, under a light.', null, ['Buy it', 0.72, { bank: -11, c: -7, m: -7 }, { bank: -14, c: -1, m: -7 }, 'It hums. In the evenings people have been seen patting it.', 'It is waiting for a part. It has been waiting since May.'], ['Buy it, and teach everybody to use it', 0.82, { bank: -15, c: -6, q: 7, m: 6 }, { bank: -15, c: -2, m: 3 }, 'They have given it a name, and a hat.', 'They have given it a name. It is not a kind one.'], ['Not yet', 1, { m: 4 }, {}, 'Four people went home and slept.', '', [3, { s: -5 }, 'Everybody else bought the machine.']]),
  D('partner', 'Somebody with money', 'She would like a fifth of it. She has put a number on a napkin. It is a good number.', b => b.own > 60, ['Take it', 1, { stake: 20 }, {}, 'You folded the napkin. She asks very good questions. She asks them on Sundays.', ''], ['Ask for more', 0.45, { stake: 20, bank: 8 }, { stress: 3 }, 'She wrote a second number, and laughed.', 'She took back the napkin.'], ['Keep all of it', 1, { stress: 2, m: 3 }, {}, 'It is yours. All of it, and the overdraft.', '']),
  D('storm', 'Water', 'It has come up through the floor. It is very calm about it.', null, ['Shut for a month, and do it properly', 1, { s: -7, bank: -8, q: 8 }, {}, 'There is a new floor. It is the best thing in the building.', ''], ['Stay open. Hand out boots.', 0.6, { f: 10, bank: -3 }, { q: -9, bank: -6 }, 'It was in the paper: "Splendid".', 'Somebody slipped. Somebody\'s cousin is a lawyer.'], ['Claim on the insurance', 0.7, { bank: 3, stress: 4 }, { bank: -7, stress: 7 }, 'They paid. It took one form, and nine other forms.', 'It turns out that you are insured against giants.']),
  D('poach', 'Somebody wants {w}', 'The big place in town has offered {w} a third more. {w} told you. {w} did not have to tell you.', hasTeam, ['Match it', 0.92, { payup: 25, worker: 25 }, { quit: 1 }, '{w} tore up the letter, slowly, so that you could hear it.', '{w} had already bought the shoes.'], ['Say what they mean to you', 0.5, { worker: 14, m: 3 }, { quit: 1, m: -4 }, '{w} went red, and went back to work.', '"That is so nice," said {w}, and went.'], ['Wish them luck', 1, { quit: 1, karma: 3 }, {}, 'You carried the box to the car.', '', [2, { f: 6, b: 1 }, '{w} has sent you the biggest customer you have ever had. There was a note: "You were nice about it."']]),
  D('review', 'One star', '"The staff were rude and the owner has a face like a shut door." It is well written. It is the best written thing about you.', null, ['Reply, beautifully', 0.65, { f: 8 }, { f: -6 }, 'Yours was better. People come in to see the door.', 'You wrote it at midnight. Everybody can tell that you wrote it at midnight.'], ['Find out what happened', 0.8, { q: 7, m: 2 }, { m: -3 }, 'It was a Tuesday. It was all because of a Tuesday. It is different on Tuesdays now.', 'Nobody remembers. Everybody is offended.'], ['Pay for forty good ones', 0.55, { f: 7, karma: -4 }, { f: -12, karma: -4 }, 'They are very enthusiastic. One of them mentions a swimming pool.', 'They were all written by the same man. He had used the same dog.']),
  D('green', 'A greener way', 'It would cost more. It would be better. A small girl has written to you about it, in crayon.', null, ['Do it', 1, { c: 3, f: 7, karma: 6 }, {}, 'The letter is on the wall. The girl has been to see that you did.', '', [2, { b: 3 }, 'Everybody has to do it now. You did it two years ago, and it was in crayon.']], ['Say that you will', 1, { f: 3, karma: -3 }, {}, 'There is a poster, with a leaf on it.', '', [1, { f: -8 }, 'The girl has written again. This time it was to a newspaper.']], ['File it', 1, {}, {}, 'It is in the drawer. It is the only thing in the drawer with a sun on it.', '']),
  D('fakes', 'It fell off something', 'He has forty boxes in a van. They are a third of the price. He does not want to come in.', null, ['Buy them', 0.6, { c: -4, s: 7, karma: -5, heat: 6 }, { heat: 16, bank: -7, f: -5 }, 'They sold by Saturday. You have not looked very closely at the labels.', 'The labels say "Smaple".'], ['Send him away', 1, { karma: 3 }, {}, 'He went across the road. They have had a visit since.', '']),
  D('award', 'Business of the year', 'You are on the list. There is a dinner. There is a form, and a fee, and a man called Clive.', null, ['Go, in the good shoes', 0.45, { f: 14, m: 8, bank: -1 }, { bank: -1, m: 3 }, 'You won! It is glass, and shaped like a flame, or a fish.', 'You lost to a garden centre. Clive cried.'], ['Send {w}', 0.5, { f: 10, worker: 18, m: 6 }, { worker: 10 }, '{w} won it for you, and thanked their mum.', '{w} had the time of their life.'], ['Stay in', 1, { q: 3 }, {}, 'You had soup, and did the accounts, and it was rather nice.', '']),
  D('strike', 'They have sat down', 'All of them. In the middle of the floor. They would like Fridays, and a kettle that works.', b => b.morale < 62, ['Give them both', 1, { c: 3, m: 22 }, {}, 'It was the kettle. It had always been the kettle.', ''], ['Give them the kettle', 0.55, { m: 10 }, { m: -9, s: -6 }, 'They looked at each other. They got up.', 'They have brought their own kettle, and a drum.'], ['Wait', 0.35, { m: -4 }, { s: -12, m: -14 }, 'It got cold. They went home.', 'It did not get cold. Somebody brought a guitar.']),
  D('tech', 'Your whole system has stopped', 'There is a small picture of a padlock, and a clock. They would like some money by midnight.', null, ['Pay', 0.6, { bank: -8 }, { bank: -8, s: -7 }, 'It all came back. They sent a survey.', 'They took it, and asked for more.'], ['Start again, on paper', 0.7, { s: -5, m: 6 }, { s: -10 }, 'Everybody could see what everybody was doing. Some of it has stayed on paper.', 'Somebody has lost the paper.'], ['Ring {w}\'s nephew', 0.5, { f: 3, q: 3 }, { s: -9 }, 'He is fourteen. He asked for a pizza.', 'He is fourteen. It is worse now.']),
  D('expand', 'An empty place, two streets away', 'You walked past it. You walked past it again. You have looked through the letter box.', null, ['Take it', 0.62, { bank: -13, b: 7, m: -3 }, { bank: -18, b: 2 }, 'There is a queue at both. They are telling each other that the other one is better.', 'It is on the wrong side of the road. Nobody can say why that matters.'], ['Try it for a summer', 0.7, { bank: 3, f: 5 }, { bank: -4 }, 'It was a lovely summer. You have kept the key.', 'It rained.'], ['Walk past it a third time', 1, {}, {}, 'It is a dentist now.', '']),
  D('kid', 'Work experience', 'A school would like you to take somebody for two weeks. He is fifteen. He has not said anything yet.', null, ['Yes', 0.75, { karma: 5, m: 3, intern: 1 }, { m: -2, karma: 3 }, 'On the last day he said, "Can I stay?"', 'He set fire to a bin. It was not a large bin.'], ['Not this year', 1, {}, {}, 'You were fifteen once. Somebody had said yes.', '']),
  D('charity', 'The hall roof', 'They are mending the roof of the hall. Your name would be on a board. It would be spelt right. They have promised.', null, ['Pay for all of it', 1, { bank: -5, f: 9, karma: 8 }, {}, 'It is spelt right. It is on the roof.', '', [2, { s: 6 }, 'In the bad winter, people walked past two others to come to you. It was the roof.']], ['Give them something for the raffle', 1, { f: 2, karma: 2 }, {}, 'It was won by a man who already had one.', '']),
  D('famous', 'She would like it to be quiet', 'Somebody extremely famous has come in, in a hat, by the back door.', null, ['Say nothing to anybody', 1, { karma: 3, m: 2 }, {}, 'She stayed for two hours. She washed up her own cup.', '', [1, { f: 13 }, 'She has told a magazine that there is only one place where she is left alone. She has told them the address.']], ['Ask for a photograph', 0.6, { f: 11 }, { f: -4, m: -3 }, 'She took off the hat. It is behind the counter, in a frame.', 'She left. She left the hat.']),
  D('recipe', 'The old way', '{w} wants to change how you do the thing that you are known for. {w} has made one. It is on your desk.', hasTeam, ['Try it', 0.62, { q: 11, worker: 14, s: 4 }, { q: -6, f: -4, worker: 4 }, 'It was better. It was annoyingly better.', 'There were letters. One was from your mother.'], ['Leave it alone', 1, { worker: -10 }, {}, '{w} ate it, at the bus stop.', ''], ['Do both', 0.75, { s: 6, c: 2, worker: 8 }, { c: 4 }, 'People argue about which. They argue about it inside, and buy things.', 'Nobody can tell which is which. Including you.']),
  D('loan', 'The bank rings', 'They are worried about you. They were not worried last year, when you were worried.', b => b.red > 0 || (b.last && b.last.profit < 0), ['Cut everything', 0.7, { c: -9, m: -12, q: -5 }, { c: -4, m: -18 }, 'It is thin, and it is alive.', 'You cut the wrong thing. It was the thing that people came for.'], ['Put your prices up', 0.5, { s: 8 }, { s: -9, f: -4 }, 'Nobody said anything. You could have done it years ago.', 'Everybody said something.'], ['Tell the staff the truth', 0.75, { m: 12, q: 6, s: 4 }, { m: -8 }, 'They stayed late, and did not write it down.', 'Two of them have started bringing in a newspaper with circles on it.']),
  D('fire', 'Smoke', 'It was the toaster. It is always the toaster. There is not very much left of the back.', null, ['Rebuild it, better', 0.8, { bank: -14, q: 12, b: 3 }, { bank: -20, q: 5 }, 'There is a window now, where the toaster was.', 'It took a year. The toaster was insured. The rest was not.'], ['Patch it', 0.6, { bank: -4, q: -4 }, { bank: -8, q: -9, f: -4 }, 'If you stand in front of it, nobody can see.', 'You cannot always be standing in front of it.'])
];
const DECISION_BY_ID = Object.fromEntries(BIZ_DECISIONS.map(d => [d[0], d]));
const askText = (t, a) => t.replace(/\{w\}/g, a && a.ctx && a.ctx.who ? a.ctx.who.name : 'somebody');
function newAsk(b) {
  // Nobody decides about themselves: with a manager in charge, it is about somebody else.
  const others = runsItself(b) ? b.team.filter(x => x.role !== 'intern' && x.role !== 'manager') : b.team.filter(x => x.role !== 'intern');
  const fit = BIZ_DECISIONS.filter(d => (!d[3] || d[3](b)) && !(b.asked || []).includes(d[0]) && (others.length > 0 || !/\{w\}/.test(d[2] + d.slice(4).map(r => r[0] + r[4] + r[5]).join(''))));
  const list = fit.length ? fit : BIZ_DECISIONS.filter(d => !d[3] && !/\{w\}/.test(JSON.stringify(d)));
  const d = pick(list);
  const who = others.length ? pick(others) : null;
  b.asked = (b.asked || []).concat(d[0]).slice(-14);
  return { id: d[0], ctx: { who: who ? { id: who.id, name: who.first } : null } };
}
function applyAskFx(s, b, fx, a) {
  const w = a && a.ctx.who ? b.team.find(x => x.id === a.ctx.who.id) : null;
  const out = [];
  const plain = {};
  for (const [k, v] of Object.entries(fx)) {
    if (k === 'bank') { const c = Math.round(bizCosts(b) * v / 100); b.cash += c; out.push(`Till ${c >= 0 ? '+' : '-'}${fmtMoney(Math.abs(c))}`); }
    else if (k === 'karma' || k === 'stress') adjust(s, { [k]: v });
    else if (k === 'worker') { if (w) { w.loyal = clamp(w.loyal + v, 0, 100); } }
    else if (k === 'payup') { if (w) { w.pay = Math.round(w.pay * (1 + v / 100) / 100) * 100; out.push(`${w.first} now earns ${fmtMoney(w.pay)}`); } }
    else if (k === 'quit') { if (w) { b.team = b.team.filter(x => x !== w); b.manager = !!managerOf(b); out.push(`${w.first} has left`); } }
    else if (k === 'intern') { if (b.team.length < teamMax(b)) { const n = newWorker(b, 'intern'); n.loyal = 85; b.team.push(n); out.push(`${n.first} is your intern now`); } }
    else if (k === 'stake') { const got = Math.round(bizValue(b) * v / 100 * 1.1); b.own -= v; b.cash += got; out.push(`Till +${fmtMoney(got)}`, `You own ${b.own}%`); }
    else plain[k] = v;
  }
  return applyBizFx(s, b, plain).map(f => f[0]).concat(out);
}
registerPopup('biz_ask', (s, id) => {
  const b = bizById(s, id);
  const d = b && b.ask && DECISION_BY_ID[b.ask.id];
  if (!d) return null;
  return { title: esc(askText(d[1], b.ask)), icon: '🤔', text: `${esc(b.name)}. ${esc(askText(d[2], b.ask))}`, options: d.slice(4).map((r, i) => ({ label: esc(askText(r[0], b.ask)), fx: [[r[1] >= 1 ? 'Certain' : oddsWord(r[1]), r[1] < 0.5 ? 'down' : ''], ...(r[2].bank < 0 ? [[`About ${fmtMoney(-r[2].bank * bizCosts(b) / 100)}`, 'cost']] : [])], act: 'biz_answer', args: [id, i] })), close: 'Decide later this year' };
});
registerAct('biz_answer', (s, id, i) => {
  const b = bizById(s, id);
  const a = b && b.ask;
  const d = a && DECISION_BY_ID[a.id];
  const r = d && d[4 + i];
  if (!r) return null;
  b.ask = null;
  const good = chance(r[1] >= 1 ? 1 : clamp(r[1] + (s.person.stats.smarts - 55) / 350, 0.1, 0.95));
  const line = askText(good ? r[4] : r[5], a);
  const out = applyAskFx(s, b, good ? r[2] : r[3], a);
  if (r[6] && good) b.later.push({ in: r[6][0], fx: r[6][1], text: askText(r[6][2], a) });
  log(s, `${b.name}: ${line}`, 'career');
  return { ok: good, title: askText(d[1], a), text: `${line}${out.length ? ` ${out.join('. ')}.` : ''}` };
});

/* ---------------- Every year, before the books are done ---------------- */

function yearTeam(s, b) {
  ensureTeam(b);
  // A question left on the desk answers itself, and not well.
  if (b.ask) { const d = DECISION_BY_ID[b.ask.id]; if (d) { applyBizFx(s, b, { m: -5, s: -4 }); log(s, `${b.name}: nobody decided about "${askText(d[1], b.ask).toLowerCase()}", so it decided itself.`, 'career'); } b.ask = null; }
  for (const l of b.later.slice()) { l.in--; if (l.in <= 0) { b.later = b.later.filter(x => x !== l); applyBizFx(s, b, l.fx); log(s, `${b.name}: ${l.text}`, 'career'); } }
  for (const w of b.team.slice()) {
    w.years++;
    w.skill = clamp(w.skill + (w.role === 'intern' ? rand(5, 10) : rand(0, 3)), 0, 100);
    w.loyal = clamp(w.loyal - (w.role === 'intern' && w.years >= 2 ? 16 : 5) + (b.morale > 70 ? 3 : 0), 0, 100);
    if (w.loyal < 24 && chance(0.5)) { b.team = b.team.filter(x => x !== w); log(s, `${w.first} ${w.last} has left ${b.name}. There was a card. It had a boat on it.`, 'career'); }
  }
  b.manager = !!managerOf(b);
}
function afterBiz(s, b) { newCands(b); b.ask = newAsk(b); yearListed(s, b); }

/* ---------------- Screen ---------------- */

let BIZ_TAB = 'run';
function uiBizTab(k) { BIZ_TAB = k; render(); }
function bizTabs(b) {
  const l = [['run', 'Run', '🏪'], ['team', 'People', '🧑'], ['ask', 'Decisions', '🤔'], ['money', 'Money', '💵'], ['own', 'Owners', '🤝']];
  return `<div class="chips career-tabs five">${l.map(t => `<button class="chip ${BIZ_TAB === t[0] ? 'on' : ''}" onclick="uiBizTab('${t[0]}')">${px(t[2])}${t[1]}${(t[0] === 'ask' && b.ask && !runsItself(b)) || (t[0] === 'own' && b.pub && b.pub.bid) ? '<i class="badge" aria-label="waiting"></i>' : ''}</button>`).join('')}</div>`;
}
function renderBizTeam(b) {
  ensureTeam(b);
  return `<p class="small muted">Good people sell more than they cost. Interns are cheap, and learn fast, and leave after two years if you do not take them on.</p>${kvRow('Their pay', `${fmtMoney(teamPay(b))} a year`)}${kvRow('What they add', `Sales +${Math.round((teamLift(b) - 1) * 100)}%`)}
    ${b.team.map(w => `<button class="asset" ${actAttr('popup_open', 'team_one', b.id, w.id)}>${px(TEAM_ROLE[w.role][2], 'lg')}<span class="asset-name"><b>${esc(w.first)} ${esc(w.last)}</b><small>${TEAM_ROLE[w.role][0]}, ${fmtMoney(w.pay)}. Loyalty ${Math.round(w.loyal)}.</small></span><span class="asset-price"><b>${Math.round(w.skill)}</b><small>Skill</small></span></button>`).join('')}
    <div class="opts" style="margin-top:10px">${optionButton({ label: `Hire: ${b.cands.length} have applied`, icon: '📇', desc: `${b.team.length} of ${teamMax(b)} people. Two interns, two crew and a manager.`, act: 'popup_open', args: ['team_hire', b.id], locked: b.team.length >= teamMax(b) ? 'There is no room. Grow first.' : !b.cands.length ? 'Nobody else this year.' : null })}</div>`;
}
function renderBizAsk(b) {
  const d = b.ask && DECISION_BY_ID[b.ask.id];
  return `<div class="opts">${optionButton({ label: d ? esc(askText(d[1], b.ask)) : 'Nothing on the desk', icon: d ? '🤔' : '🍃', desc: d ? (runsItself(b) ? `${managerOf(b).first} will decide, unless you do.` : ceoFor(G, b) ? `${ceoFor(G, b).name} will decide, unless you do.` : 'It needs you, before the end of the year.') : 'You have answered this year\'s.', act: 'popup_open', args: ['biz_ask', b.id], locked: d ? null : 'One a year. They are enough.' })}</div>${b.later.length ? `<p class="small muted" style="margin-top:10px">Something that you decided has not finished happening yet.</p>` : ''}`;
}
function renderBizMoney(b) {
  return `${kvRow('Till', fmtMoney(b.cash))}${kvRow('You have put in', fmtMoney(b.invested))}${kvRow('You own', `${b.own}%`)}${b.paid ? kvRow('Paid to you last year', fmtMoney(b.paid)) : ''}
    <p class="eyebrow" style="margin-top:12px">Of every year's profit</p><div class="chip-row">${[0, 25, 50, 75, 100].map(v => `<button class="chip ${b.keep === v ? 'on' : ''}" ${actAttr('biz_keep', b.id, v)}>Keep ${v}%</button>`).join('')}</div>
    <p class="small muted">${b.keep}% stays and makes it grow. ${100 - b.keep}% is paid out, and ${b.own < 100 ? `${b.own}% of that is yours. The rest goes to the other owners` : 'all of that is yours'}. Taxed at 20%.</p><div class="opts">${optionButton({ label: 'Put money in, or take it out', icon: '💵', desc: 'Any amount.', act: 'popup_open', args: ['biz_money', b.id] })}</div>`;
}
