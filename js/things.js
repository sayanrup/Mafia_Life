/* ============================================================
   SECOND CHANCE - things you own: the Shop, the garage, pets

   person.bag = [{ uid, id, age }]     five things count at a time
   person.licences = [ids]
   person.garage = [{ uid, id, value, years, cond, cover }]
     cover: none | basic | full
   person.pets = [{ uid, kind, name, age, bond, health, trait }]
   s.shelf = { shopId: [item ids on sale this year] }
   ============================================================ */

/* ---------------- Shops ----------------
   [id, name, price, what it does every year, style, line] */
const SHOPS = {
  gadget: ['Best Buy', '🔌', 'If it has a plug, it is here. If it has two plugs, it is upstairs.', [
    ['phone', 'A new telephone', 900, { happiness: 1 }, 1, 'It is the same as the last one, but it is not the last one.'], ['laptop', 'A good laptop', 1600, { smarts: 1 }, 0, 'It does everything. You will do two things on it.'], ['camera', 'A proper camera', 2200, { creative: 1 }, 1, 'Everybody stands up straight.'],
    ['console', 'A games machine', 550, { stress: -2 }, 0, 'One more go.'], ['watchdig', 'A watch that nags', 380, { fitness: 1 }, 0, '"Time to stand," it says, at funerals.'], ['speaker', 'Enormous speakers', 1900, { happiness: 1, stress: -1 }, 0, 'The neighbours know your taste now.']]],
  clothes: ['Zara', '🧥', 'The mirrors are kind. The lights are kinder.', [
    ['coat', 'A coat that means it', 850, { looks: 1 }, 6, 'You stand differently in it.'], ['suit', 'A suit made for you', 3400, { looks: 1 }, 9, 'A small man with pins knows all of your secrets.'], ['shoes', 'Shoes that click', 620, { looks: 1 }, 5, 'People hear you coming, and tidy up.'],
    ['jumper', 'A jumper somebody knitted', 140, { happiness: 1 }, 2, 'One arm is longer. It is the good arm.'], ['boots', 'Boots for life', 480, { fitness: 1 }, 3, 'They will need forty years to be comfortable.'], ['hat', 'A hat', 260, {}, 4, 'You are a person in a hat now. Think about it.']]],
  home: ['IKEA', '🛋️', 'Nobody has ever bought just the candle.', [
    ['chair', 'The good chair', 1300, { stress: -2 }, 0, 'Nobody else may sit in it. Nobody has said so.'], ['bed', 'A bed like a cloud', 3800, { health: 1, stress: -1 }, 0, 'You had been sleeping on a plank. You had not known.'], ['books', 'A wall of books', 2100, { smarts: 1 }, 2, 'You have read nine of them. You have read them all twice.'],
    ['piano', 'A piano', 6500, { creative: 1, happiness: 1 }, 2, 'It came in through the window. The window has never been the same.'], ['plants', 'Far too many plants', 340, { happiness: 1 }, 1, 'One of them is winning.'], ['kitchen', 'Copper pans', 1200, { health: 1 }, 1, 'You cook for them, really.']]],
  sport: ['Decathlon', '🚲', 'Everybody who works here is slightly out of breath.', [
    ['bike', 'A bicycle', 700, { fitness: 1 }, 1, 'Uphill both ways, as promised.'], ['weights', 'Weights for the garage', 420, { fitness: 1 }, 0, 'They hold the door open beautifully.'], ['tent', 'A tent', 390, { stress: -2 }, 0, 'It rained. It was perfect.'],
    ['board', 'A surfboard', 760, { happiness: 1, fitness: 1 }, 3, 'You live a hundred miles from the sea. That is not the board\'s fault.'], ['racket', 'A racket', 310, { fitness: 1 }, 1, 'It makes a very good noise, when it hits.'], ['skates', 'Roller skates', 180, { happiness: 2, health: -1 }, 2, 'You were wonderful, and then there was a hill.']]],
  gold: ['Tiffany & Co.', '💎', 'There are no prices. There is a chair, for afterwards.', [
    ['ring', 'A ring with a story', 14000, { looks: 1 }, 7, 'The story is about a duke. It is not a nice story.'], ['wristw', 'A watch from the war', 32000, { happiness: 1 }, 10, 'It loses four minutes a day. It has earned them.'], ['pearls', 'Her pearls', 21000, { looks: 1 }, 8, 'Nobody will say whose.'],
    ['painting', 'A small, old painting', 88000, { creative: 1, happiness: 1 }, 6, 'It is of a door. You keep looking to see if it has opened.'], ['egg', 'An egg', 240000, { happiness: 1 }, 6, 'Gold, with a smaller egg inside, and inside that, a hen.'], ['violin', 'A violin nobody may play', 390000, { creative: 2 }, 7, 'It hums, on some evenings, by itself.']]]
};
const ITEMS = {};
for (const [shop, x] of Object.entries(SHOPS)) for (const i of x[3]) ITEMS[i[0]] = { id: i[0], shop, name: i[1], price: i[2], fx: i[3], style: i[4], line: i[5], keeps: shop === 'gold' };
const BAG_COUNTS = 5;
const STYLE_WORDS = [[0, 'Whatever was clean'], [6, 'Neat'], [14, 'Sharp'], [22, 'People ask where you got it'], [32, 'They copy you']];
function activeThings(s) { return (s.person.bag || []).slice(0, BAG_COUNTS); }
function styleOf(s) { return activeThings(s).reduce((t, b) => t + ITEMS[b.id].style, 0) + (s.person.garage || []).reduce((t, c) => Math.max(t, CARS[c.id].image), 0) * 0.6; }
function styleWord(s) { const v = styleOf(s); let w = STYLE_WORDS[0]; for (const x of STYLE_WORDS) if (v >= x[0]) w = x; return w[1]; }
function thingValue(b) { const i = ITEMS[b.id]; return Math.round(i.keeps ? i.price * (0.85 + Math.min(0.9, b.age * 0.03)) : i.price * Math.max(0.1, 0.5 - b.age * 0.06)); }

registerPopup('shop', (s, id) => {
  const x = SHOPS[id];
  if (!x) return null;
  const p = s.person;
  const on = (s.shelf && s.shelf[id]) || [];
  return { title: x[0], icon: x[1], text: x[2], options: on.map(k => { const i = ITEMS[k]; const has = p.bag.some(b => b.id === k); return { label: i.name, icon: ITEM_ICONS[k] || x[1], desc: i.line, fx: [[fmtMoney(i.price), 'cost'], ...thingFx(i.fx), ...(i.style ? [[`Style +${i.style}`]] : [])], act: 'thing_buy', args: [k], locked: has ? 'You have one.' : p.prison ? 'Not from in here.' : p.money < i.price ? `Needs ${fmtMoney(i.price)}. You have ${fmtMoney(p.money)}.` : null }; })
    .concat(p.age >= 8 && !p.prison && id !== 'home' ? [{ label: 'Take something without paying', icon: '🧤', desc: id === 'gold' ? 'There is a guard, a dog, and a second dog.' : 'Everybody is looking somewhere else.', fx: [['Street Smarts decides'], ['Heat', 'down']], act: 'thing_steal', args: [id], locked: usedThisYear(s, 'steal_' + id) ? 'Not twice in a year.' : null }] : []) };
});
const ITEM_ICONS = { phone: '📱', laptop: '💻', camera: '📷', console: '🎮', watchdig: '⌚', speaker: '🔊', coat: '🧥', suit: '🤵', shoes: '👞', jumper: '🧶', boots: '🥾', hat: '🎩', chair: '🪑', bed: '🛏️', books: '📚', piano: '🎹', plants: '🪴', kitchen: '🍳', bike: '🚲', weights: '🏋️', tent: '⛺', board: '🏄', racket: '🎾', skates: '🛼', ring: '💍', wristw: '⌚', pearls: '📿', painting: '🖼️', egg: '🥚', violin: '🎻' };
function thingFx(fx) { return Object.entries(fx).map(([k, v]) => [`${{ happiness: 'Happiness', smarts: 'Smarts', creative: 'Creative', stress: 'Stress', fitness: 'Fitness', looks: 'Looks', health: 'Health' }[k]} ${v > 0 ? '+' : ''}${v} a year`, (k === 'stress' ? v > 0 : v < 0) ? 'down' : '']); }
registerAct('thing_buy', (s, k) => {
  const i = ITEMS[k];
  const p = s.person;
  if (!i || p.prison || p.money < i.price || p.bag.some(b => b.id === k) || !(s.shelf[i.shop] || []).includes(k)) return null;
  p.money -= i.price;
  p.bag.push({ uid: uid('t'), id: k, age: 0 });
  adjust(s, { happiness: 3 });
  return { ok: true, title: i.name, text: `${i.line}${p.bag.length > BAG_COUNTS ? ' You own more than five things now. Only the first five on your list do you any good.' : ''}`, stay: true };
});
registerAct('thing_steal', (s, shop) => {
  const p = s.person;
  if (!SHOPS[shop] || p.age < 8 || p.prison || usedThisYear(s, 'steal_' + shop)) return null;
  markUsed(s, 'steal_' + shop);
  const pool = (s.shelf[shop] || []).filter(k => !p.bag.some(b => b.id === k));
  if (!pool.length) return { ok: false, text: 'There was nothing left that you wanted. That is what growing up is like.' };
  const k = pick(pool);
  if (statCheck(p.stats.crime + 10, shop === 'gold' ? 82 : 45, 'crime')) { p.bag.push({ uid: uid('t'), id: k, age: 0, hot: true }); adjust(s, { crime: 3, karma: -5, stress: 4 }); addLawHeat(s, shop === 'gold' ? 18 : 5); return { ok: true, title: ITEMS[k].name, text: 'You walked out with it, slowly, holding the door for a lady.' }; }
  adjust(s, { crime: 1, karma: -4, stress: 7 }); addLawHeat(s, 8);
  if (p.age >= 14) { openCase(s, shop === 'gold' ? 'burglary' : 'shoplifting', shop === 'gold' ? 2 : 1); return null; }
  parents(s).forEach(n => adjustCloseness(n, -8));
  return { ok: false, title: 'A hand on your shoulder', text: 'They rang home. The drive back was the longest eleven minutes of your life.' };
});
registerPopup('thing', (s, u) => {
  const b = s.person.bag.find(x => x.uid === u);
  if (!b) return null;
  const i = ITEMS[b.id];
  const at = s.person.bag.indexOf(b);
  return { title: i.name, icon: ITEM_ICONS[b.id], text: i.line, options: [
    { label: 'Use it more', icon: '⬆️', desc: 'Puts it first. Five things count at a time.', act: 'thing_do', args: [u, 'first'], locked: at === 0 ? 'It is first.' : null },
    { label: `Sell it for ${fmtMoney(b.hot ? thingValue(b) * 0.4 : thingValue(b))}`, icon: '🏷️', desc: b.hot ? 'To a man who does not ask.' : i.keeps ? 'Things like this go up, if you can wait.' : '', act: 'thing_do', args: [u, 'sell'] },
    { label: 'Give it away', icon: '🎁', desc: 'To somebody who likes it more.', act: 'thing_do', args: [u, 'give'] }] };
});
registerAct('thing_do', (s, u, what) => {
  const p = s.person;
  const b = p.bag.find(x => x.uid === u);
  if (!b) return null;
  if (what === 'first') { p.bag = [b].concat(p.bag.filter(x => x !== b)); return null; }
  p.bag = p.bag.filter(x => x !== b);
  if (what === 'sell') { const v = Math.round(thingValue(b) * (b.hot ? 0.4 : 1)); p.money += v; return { ok: true, text: `Somebody carried it away under one arm. ${fmtMoney(v)}.` }; }
  const n = s.people.filter(x => x.alive).sort((a, c) => c.closeness - a.closeness)[0];
  adjust(s, { karma: 3 });
  if (n) adjustCloseness(n, ITEMS[b.id].price > 3000 ? 14 : 7);
  return { ok: true, text: n ? `${n.first} said that they could not possibly, and had it on before you reached the gate.` : 'You left it on a wall, with a note. It was gone by the time you looked back.' };
});

/* ---------------- Licences and the garage ---------------- */

const LICENCES = { car: ['Driving', '🚗', 17, 600, 'smarts', 38, 'Three-point turns, and a man with a clipboard who breathes in.'], bike: ['Motorcycle', '🏍️', 18, 900, 'fitness', 42, 'Lean. No, lean.'], boat: ['Boat', '⛵', 16, 1400, 'fitness', 40, 'Port is left. It has always been left.'], plane: ['Private pilot', '🛩️', 18, 14000, 'smarts', 60, 'Forty-five hours, one of them alone.'] };
// [id, name, kind, licence, price, running cost, reliability, image, value a year, line]
const CARS = {};
for (const c of [
  ['moped', 'A Vespa', 'Two wheels', 'car', 1400, 180, 70, 1, -0.14, 'Flat out, downhill, with the wind behind you: thirty-one.'], ['rust', 'Something brown', 'Small car', 'car', 1800, 900, 32, 0, -0.1, 'It has had nine owners. Two of them are still in the glove box.'], ['pip', 'Honda Jazz', 'Small car', 'car', 11000, 900, 84, 2, -0.13, 'It is always pleased to see you.'], ['volt', 'Tesla Model 3', 'Small car', 'car', 34000, 500, 90, 6, -0.15, 'Silent. You have frightened eleven pedestrians.'],
  ['estate', 'Volvo V60', 'Family car', 'car', 26000, 1300, 86, 3, -0.12, 'You could fit a pony in it. Somebody has.'], ['bus', 'Toyota Sienna', 'Family car', 'car', 39000, 1600, 80, 3, -0.13, 'There is a raisin in there that is older than your youngest.'], ['jeep', 'Jeep Wrangler', 'Off the road', 'car', 58000, 2600, 78, 7, -0.12, 'It can cross a river. It has crossed a car park.'], ['van', 'Ford Transit', 'Van', 'car', 17000, 1300, 76, 1, -0.11, 'Nobody looks at a white van. Some people find that useful.'],
  ['coupe', 'Porsche 911', 'Fast', 'car', 92000, 3900, 74, 14, -0.12, 'You take the long way home. Then you take it again.'], ['zephyr', 'Lamborghini Huracán', 'Fast', 'car', 285000, 11000, 62, 24, -0.08, 'It is lower than some dogs.'], ['falco', 'LaFerrari', 'Fast', 'car', 1400000, 34000, 63, 34, -0.03, 'People stop talking. It is a very loud kind of silence.'], ['old', 'A 1961 Jaguar E-Type', 'Old and lovely', 'car', 64000, 3400, 45, 18, 0.05, 'It smells of leather, petrol, and somebody\'s honeymoon.'], ['duke', 'A 1959 Rolls-Royce Silver Cloud', 'Old and lovely', 'car', 420000, 9000, 50, 27, 0.06, 'There is a small bar in it, and a rug.'],
  ['cafe', 'Triumph Bonneville', 'Two wheels', 'bike', 9500, 700, 74, 9, -0.1, 'Your mother has asked you not to tell her.'], ['cruise', 'Harley-Davidson Fat Boy', 'Two wheels', 'bike', 24000, 1100, 78, 13, -0.07, 'You can hear it from the next town. So can the next town.'],
  ['dinghy', 'A rowing boat', 'On water', 'boat', 1100, 60, 92, 2, -0.06, 'It goes backwards. That is how it goes.'], ['sloop', 'A sailing boat', 'On water', 'boat', 78000, 6200, 72, 16, -0.05, 'Nine-tenths of it is varnish. The rest is rope.'], ['yacht', 'A yacht', 'On water', 'boat', 5200000, 420000, 66, 40, -0.07, 'There is a crew. They are taller than you, and better at it.'],
  ['cub', 'Cessna 152', 'In the air', 'plane', 96000, 9800, 80, 22, -0.05, 'The door is held shut by your elbow.'], ['jet', 'Cessna Citation', 'In the air', 'plane', 11500000, 900000, 84, 46, -0.06, 'Six seats. You will find out exactly who your friends are.']
]) CARS[c[0]] = { id: c[0], name: c[1], kind: c[2], lic: c[3], price: c[4], run: c[5], rel: c[6], image: c[7], drift: c[8], line: c[9] };
const KIND_ICONS = { 'Two wheels': '🏍️', 'Small car': '🚗', 'Family car': '🚙', 'Off the road': '🚜', Van: '🚐', Fast: '🏎️', 'Old and lovely': '🚘', 'On water': '⛵', 'In the air': '🛩️' };
const COVERS = { none: ['No insurance', 0, 'It will probably be fine.'], basic: ['Basic', 0.025, 'Pays for theirs, not for yours.'], full: ['Full', 0.055, 'Pays for everything, after a conversation.'] };
const garageWorth = s => (s.person.garage || []).reduce((t, c) => t + c.value, 0) + (s.person.bag || []).reduce((t, b) => t + (ITEMS[b.id].keeps ? thingValue(b) : 0), 0);
NET_WORTH_HOOKS.push(garageWorth);

registerPopup('licences', s => ({ title: 'Lessons', icon: '🪪', text: 'You can fail as often as you can afford.', options: Object.entries(LICENCES).map(([id, l]) => ({ label: l[0], icon: l[1], desc: l[6], fx: [[fmtMoney(l[3]), 'cost']], act: 'licence_try', args: [id], locked: s.person.licences.includes(id) ? 'In your wallet, with a terrible photograph.' : s.person.age < l[2] ? `From age ${l[2]}.` : usedThisYear(s, 'lic_' + id) ? 'One try a year.' : s.person.prison ? 'Not from in here.' : s.person.money < l[3] ? `Needs ${fmtMoney(l[3])}. You have ${fmtMoney(s.person.money)}.` : null })) }));
registerAct('licence_try', (s, id) => {
  const l = LICENCES[id];
  const p = s.person;
  if (!l || p.licences.includes(id) || p.age < l[2] || p.prison || p.money < l[3] || usedThisYear(s, 'lic_' + id)) return null;
  markUsed(s, 'lic_' + id);
  p.money -= l[3];
  if (chance(clamp(0.62 + (p.stats[l[4]] - l[5]) / 110 - Math.max(0, p.stats.stress - 60) / 160, 0.15, 0.95))) { p.licences.push(id); adjust(s, { happiness: 7 }); log(s, `You passed: ${l[0].toLowerCase()} licence.`, 'event'); return { ok: true, title: 'Passed', text: { car: 'You drove home alone, with the radio on, past everybody you know, twice.', bike: 'The instructor shook your hand, and then checked his own.', boat: 'You docked it on the third try. The third try was beautiful.', plane: 'You were alone up there. You said so, out loud, to nobody.' }[id], stay: true }; }
  adjust(s, { stress: 4 });
  return { ok: false, title: 'Not today', text: { car: '"That," he said, writing for a long time, "was a zebra crossing. And that was the zebra."', bike: 'It went left. You went on.', boat: 'It is still there. You can see the top of it at low tide.', plane: 'There were eleven landings. That is ten more than there should have been.' }[id], stay: true };
});
registerPopup('dealer', (s, kind) => ({ title: kind || 'For sale', icon: KIND_ICONS[kind] || '🔑', text: 'He has already wiped the bonnet with his sleeve.', options: Object.values(CARS).filter(c => c.kind === kind).map(c => ({ label: c.name, icon: KIND_ICONS[c.kind], desc: c.line, fx: [[fmtMoney(c.price), 'cost'], [`${fmtMoney(c.run)} a year`, 'cost'], [c.rel >= 80 ? 'Reliable' : c.rel >= 60 ? 'Moody' : 'Unreliable', c.rel < 60 ? 'down' : ''], ...(c.image >= 6 ? [[`Style +${Math.round(c.image * 0.6)}`]] : [])], act: 'popup_open', args: ['car_pay', c.id], locked: s.person.age < 16 ? 'Needs age 16.' : s.person.garage.length >= 8 ? 'You have run out of doors.' : s.person.money < c.price * 0.2 ? `Needs at least ${fmtMoney(c.price * 0.2)}, on credit.` : null })), close: 'Back' }));
registerAct('car_buy', (s, id) => {
  const c = CARS[id];
  const p = s.person;
  if (!c || p.age < 16 || p.prison || p.money < c.price || p.garage.length >= 8) return null;
  p.money -= c.price;
  p.garage.push({ uid: uid('g'), id, value: Math.round(c.price * 0.93), years: 0, cond: 100, cover: 'basic' });
  adjust(s, { happiness: 6 });
  log(s, `You bought ${c.name.replace(/^(A|The) /, x => x.toLowerCase())}.`, 'money');
  return { ok: true, title: c.name, text: `${c.line}${p.licences.includes(c.lic) ? '' : ` You do not have a ${LICENCES[c.lic][0].toLowerCase()} licence. You can sit in it.`}` };
});
registerPopup('car', (s, u) => {
  const g = s.person.garage.find(x => x.uid === u);
  if (!g) return null;
  const c = CARS[g.id];
  const lic = s.person.licences.includes(c.lic);
  const fix = Math.round((100 - g.cond) * Math.max(c.price, 3000) * 0.0016 / 10) * 10;
  return { title: c.name, icon: KIND_ICONS[c.kind], text: c.line, html: kvRow('Worth', fmtMoney(g.value)) + kvRow('Condition', `${Math.round(g.cond)} of 100`) + kvRow('Costs', `${fmtMoney(c.run)} a year`) + (g.fin ? kvRow('Still owed on it', `${fmtMoney(carOwed(g))}, ${fmtMoney(g.fin.pay)} a year`) : '') + '<div style="height:8px"></div>', options: [
    ...(g.fin ? [{ label: 'Pay off the rest', icon: '✂️', fx: [[fmtMoney(carOwed(g)), 'cost']], act: 'car_settle', args: [u], locked: s.person.money < carOwed(g) ? `Needs ${fmtMoney(carOwed(g))}.` : null }] : []),
    { label: c.lic === 'boat' ? 'Take it out on the water' : c.lic === 'plane' ? 'Fly somewhere for lunch' : 'Go for a drive', icon: '🛣️', desc: lic ? 'Nowhere in particular.' : 'You have no licence. That has stopped nobody before.', fx: lic ? [['Stress -5'], ['Happiness +3']] : [['Heat, if stopped', 'down']], act: 'car_do', args: [u, 'drive'], locked: usedThisYear(s, 'drive_' + u) ? 'Done this year.' : g.cond < 12 ? 'It will not start.' : null },
    { label: 'Drive it much too fast', icon: '💨', desc: 'You know the road. The road does not know you.', act: 'car_do', args: [u, 'race'], locked: usedThisYear(s, 'race_' + u) ? 'Done this year.' : g.cond < 40 ? 'It would come apart.' : !lic ? 'Not without a licence. Even you.' : null },
    { label: 'Take it to be mended', icon: '🔧', fx: [[fmtMoney(fix), 'cost']], act: 'car_do', args: [u, 'fix'], locked: g.cond > 90 ? 'Nothing is wrong with it.' : s.person.money < fix ? `Needs ${fmtMoney(fix)}.` : null },
    ...Object.entries(COVERS).map(([k, x]) => ({ label: x[0], icon: '☂️', desc: x[2], fx: x[1] ? [[`${fmtMoney(Math.max(150, g.value * x[1]))} a year`, 'cost']] : [], act: 'car_cover', args: [u, k], locked: g.cover === k ? 'What you have now.' : null })),
    { label: `Sell it for ${fmtMoney(carPrice(g))}`, icon: '🏷️', act: 'car_do', args: [u, 'sell'] }] };
});
function carPrice(g) { return Math.round(g.value * (0.45 + g.cond / 200)); }
registerAct('car_cover', (s, u, k) => { const g = s.person.garage.find(x => x.uid === u); if (!g || !COVERS[k]) return null; g.cover = k; return { popup: 'car', args: [u] }; });
function crash(s, g, hard) {
  const p = s.person;
  const c = CARS[g.id];
  const hurt = rand(6, 16) + (hard ? 12 : 0) + (['bike', 'plane'].includes(c.lic) ? 9 : 0);
  p.stats.health = Math.max(p.stats.health > 45 ? 6 : 0, p.stats.health - hurt);
  g.cond = clamp(g.cond - rand(35, 75), 0, 100);
  adjust(s, { stress: 12, happiness: -8 });
  const bill = Math.round(rand(2, 12) * 1000);
  const own = Math.round(c.price * 0.12);
  const due = g.cover === 'full' ? 500 : g.cover === 'basic' ? own : own + bill;
  payOrOwe(p, due);
  if (g.cover === 'none') addLawHeat(s, 10);
  return `It cost ${fmtMoney(due)}${g.cover === 'none' ? ', and there was no insurance' : ''}.`;
}
registerAct('car_do', (s, u, what) => {
  const p = s.person;
  const g = p.garage.find(x => x.uid === u);
  if (!g || p.prison) return null;
  const c = CARS[g.id];
  if (what === 'sell') { p.garage = p.garage.filter(x => x !== g); const v = carPrice(g) - carOwed(g); if (v >= 0) p.money += v; else payOrOwe(p, -v); return { ok: true, text: `You watched it go round the corner. The corner was very quiet. ${fmtMoney(v)}.` }; }
  if (what === 'fix') { const f = Math.round((100 - g.cond) * Math.max(c.price, 3000) * 0.0016 / 10) * 10; if (p.money < f || g.cond > 90) return null; p.money -= f; g.cond = 98; return { ok: true, text: 'He sucked air through his teeth for some time. That was the expensive part.', stay: true }; }
  if (usedThisYear(s, `${what}_${u}`)) return null;
  markUsed(s, `${what}_${u}`);
  const lic = p.licences.includes(c.lic);
  if (what === 'drive') {
    if (!lic) { if (chance(0.3)) { addLawHeat(s, 12); openCase(s, 'driving without a licence', 1); return null; } adjust(s, { happiness: 3, crime: 1, stress: 2 }); return { ok: true, text: 'You drove very, very carefully. It is what gives people away.', stay: true }; }
    adjust(s, { stress: -5, happiness: 3 });
    return { ok: true, text: pick({ boat: ['There was a seal. It looked at you as if you were the interesting one.', 'You turned the engine off, and listened to nothing at all.'], plane: ['You had a sandwich, on an island, and came back. It was a $900 sandwich.', 'From up there, your house is the size of a stamp, and so is everything in it.'] }[c.lic] || ['You ended up at the sea. You had not meant to.', 'You sang. Nobody will ever know what.', 'You got lost, on purpose, and found a very good pie.']), stay: true };
  }
  if (what === 'race') {
    if (!lic || g.cond < 40) return null;
    g.cond = clamp(g.cond - 8, 0, 100);
    if (chance(0.16 + (100 - c.rel) / 500 - p.stats.fitness / 900)) return { ok: false, title: 'The bend', text: `You remember the bend. You remember the hedge, on both sides of you, and above. ${crash(s, g, true)}` };
    adjust(s, { happiness: 8, stress: -6, crime: 1 });
    if (chance(0.25)) { addLawHeat(s, 6); payOrOwe(p, 400); return { ok: true, text: 'There was a flash. It is not a bad photograph. $400.' }; }
    return { ok: true, text: 'For about four minutes there was nothing in your head at all.', stay: true };
  }
  return null;
});

/* ---------------- Pets ---------------- */

const PETS = {
  dog: ['A dog', '🐕', 400, 900, [10, 15], 'It has decided about you already.'], cat: ['A cat', '🐈', 150, 520, [12, 19], 'You may live in its house.'], rabbit: ['A rabbit', '🐇', 60, 240, [6, 10], 'It thumps. Nobody knows about what.'], bird: ['A parrot', '🦜', 900, 420, [22, 45], 'It has been in four families, and repeats all of them.'],
  fish: ['A goldfish', '🐠', 12, 60, [2, 7], 'It is delighted, every eleven seconds.'], tortoise: ['A tortoise', '🐢', 280, 130, [60, 110], 'It will be at your funeral, and it will be late.'], hedgehog: ['A hedgehog', '🦔', 90, 160, [4, 8], 'Best admired.'], horse: ['A horse', '🐎', 7500, 6400, [20, 30], 'It can tell that you are nervous. So can everybody.']
};
const PET_NAMES = ['Biscuit', 'Admiral', 'Pudding', 'Doris', 'Button', 'Sergeant', 'Olive', 'Turnip', 'Mister Paws', 'Kevin', 'Duchess', 'Gravy'];
const PET_TRAITS = { bold: 'Afraid of nothing except the hoover', gentle: 'Gentle with small people', thief: 'Steals, and is proud of it', lazy: 'Mostly asleep', clever: 'Can open the fridge' };
registerPopup('pet_shop', s => ({ title: 'Somebody small', icon: '🐾', text: s.person.age < 18 ? 'You will have to ask. Do the eyes.' : 'They are all looking at you. One of them is looking harder.', options: Object.entries(PETS).map(([k, x]) => ({ label: x[0], icon: x[1], desc: x[5], fx: [[fmtMoney(x[2]), 'cost'], [`${fmtMoney(x[3])} a year`, 'cost']], act: 'pet_get', args: [k], locked: s.person.pets.length >= 5 ? 'Five is plenty. Ask the sofa.' : usedThisYear(s, 'pet_get') ? 'One a year.' : s.person.prison ? 'Not in here.' : k === 'horse' && !s.person.homes.some(h => h.kind === 'land' || ['Farmhouse', 'Country estate'].includes(h.name)) ? 'Needs land, or a farmhouse.' : s.person.age >= 14 && s.person.money < x[2] ? `Needs ${fmtMoney(x[2])}. You have ${fmtMoney(s.person.money)}.` : null })) }));
registerAct('pet_get', (s, k) => {
  const x = PETS[k];
  const p = s.person;
  if (!x || p.pets.length >= 5 || p.prison || usedThisYear(s, 'pet_get') || (k === 'horse' && !p.homes.some(h => h.kind === 'land' || ['Farmhouse', 'Country estate'].includes(h.name))) || (p.age >= 14 && p.money < x[2])) return null;
  markUsed(s, 'pet_get');
  if (p.age < 18) { const kind = parents(s); const ok = kind.length && chance(0.35 + kind.reduce((t, n) => t + n.closeness, 0) / kind.length / 200); if (!ok) return { ok: false, text: '"We will see," they said, which has never once meant yes.' }; }
  if (p.age >= 14) p.money -= x[2];
  const pet = { uid: uid('a'), kind: k, name: pick(PET_NAMES.filter(n => !p.pets.some(q => q.name === n))), age: rand(0, 2), bond: 45, health: 90, trait: pick(Object.keys(PET_TRAITS)), ends: rand(x[4][0], x[4][1]) };
  p.pets.push(pet);
  adjust(s, { happiness: 8 });
  log(s, `${pet.name} came to live with you: ${x[0].toLowerCase()}.`, 'family');
  return { popup: 'pet_name', args: [pet.uid] };
});
registerPopup('pet_name', (s, u) => { const x = s.person.pets.find(q => q.uid === u); return x && { title: 'What is the name?', icon: PETS[x.kind][1], text: `${PET_TRAITS[x.trait]}.`, options: [x.name].concat(PET_NAMES.filter(n => !s.person.pets.some(q => q.name === n)).slice(0, 7)).map(n => ({ label: n, icon: '🏷️', act: 'pet_named', args: [u, n] })), close: null }; });
registerAct('pet_named', (s, u, n) => { const x = s.person.pets.find(q => q.uid === u); if (!x || !PET_NAMES.includes(n)) return null; x.name = n; return { ok: true, title: n, text: `You tried it out. ${n} looked round, or looked at a fly. It is settled.` }; });
registerPopup('pet', (s, u) => {
  const x = s.person.pets.find(q => q.uid === u);
  if (!x) return null;
  const once = k => usedThisYear(s, `pet_${u}_${k}`) ? 'Done this year.' : null;
  return { title: x.name, icon: PETS[x.kind][1], text: `${PETS[x.kind][0]}, ${x.age}. ${PET_TRAITS[x.trait]}.`, html: statBar('Bond', x.bond) + statBar('Health', x.health) + '<div style="height:8px"></div>', options: [
    { label: { dog: 'Walk until it rains', cat: 'Sit still, and be chosen', fish: 'Watch it go round', horse: 'Ride out', tortoise: 'Race it' }[x.kind] || 'Play', icon: '🎾', fx: [['Stress -4'], ['Bond +']], act: 'pet_do', args: [u, 'play'], locked: once('play') },
    { label: 'Teach it something', icon: '🎓', desc: 'Or be taught.', act: 'pet_do', args: [u, 'train'], locked: once('train') },
    { label: 'Take it to the vet', icon: '🩺', fx: [['$180', 'cost'], ['Health +25']], act: 'pet_do', args: [u, 'vet'], locked: once('vet') || (s.person.money < 180 ? 'Needs $180.' : null) },
    { label: 'Tell it everything', icon: '💬', desc: 'It has never repeated a word. Except the parrot.', act: 'pet_do', args: [u, 'tell'], locked: once('tell') },
    { label: 'Find it a new home', icon: '🏡', desc: 'It will stand at the window for a while.', act: 'pet_do', args: [u, 'away'] }] };
});
registerAct('pet_do', (s, u, what) => {
  const p = s.person;
  const x = p.pets.find(q => q.uid === u);
  if (!x || usedThisYear(s, `pet_${u}_${what}`) || (what === 'vet' && p.money < 180)) return null;
  markUsed(s, `pet_${u}_${what}`);
  const up = v => { x.bond = clamp(x.bond + v, 0, 100); };
  if (what === 'play') { up(9); adjust(s, { stress: -4, happiness: 3, fitness: ['dog', 'horse'].includes(x.kind) ? 1 : 0 }); return { ok: true, title: x.name, text: { dog: `${x.name} brought back a stick, and then a larger stick, and then somebody's gate.`, cat: `After forty minutes ${x.name} sat on you. You did not move for two hours. You could not feel your legs. You were honoured.`, fish: 'Round, and round, and there is the little castle, and it is wonderful, every time.', horse: `${x.name} ran because it wanted to. You happened to be there.`, tortoise: `${x.name} won. You are not sure how. You were distracted.`, bird: `"Not tonight, Margaret," said ${x.name}. Nobody knows who Margaret is.` }[x.kind] || `${x.name} did the thing. You laughed until you had to sit down.`, stay: true }; }
  if (what === 'train') { const ok = chance(x.trait === 'clever' ? 0.8 : x.trait === 'lazy' ? 0.3 : 0.5); up(ok ? 7 : 3); adjust(s, { smarts: ok ? 1 : 0 }); return { ok, title: x.name, text: ok ? `${x.name} can do it now, on command, as long as nobody is watching.` : `You can now roll over whenever ${x.name} looks at you.`, stay: true }; }
  if (what === 'vet') { p.money -= 180; x.health = clamp(x.health + 25, 0, 100); up(-3); return { ok: true, title: x.name, text: `${x.name} sat in the box and sang, all the way there and all the way back.`, stay: true }; }
  if (what === 'tell') { up(5); adjust(s, { stress: -6, happiness: 2 }); if (x.kind === 'bird' && chance(0.4)) { const n = pick(s.people.filter(q => q.alive).concat([null])); if (n) adjustCloseness(n, -5); return { ok: false, title: x.name, text: `${x.name} listened to all of it, and said it again at dinner${n ? `, to ${n.first}` : ''}.`, stay: true }; } return { ok: true, title: x.name, text: `${x.name} listened, with the whole face. You felt better. You usually do.`, stay: true }; }
  p.pets = p.pets.filter(q => q !== x);
  adjust(s, { happiness: -7, karma: -3 });
  return { ok: true, title: x.name, text: 'They seemed kind. They had a garden. You did not look in the mirror until the main road.' };
});

/* ---------------- Every year ---------------- */

function freshShelf() { return Object.fromEntries(Object.entries(SHOPS).map(([k, x]) => [k, x[3].map(i => i[0]).sort(() => Math.random() - 0.5).slice(0, 4)])); }
function ensureThings(s) {
  const p = s.person;
  p.bag = (p.bag || []).filter(b => ITEMS[b.id]); p.licences = p.licences || []; p.garage = (p.garage || []).filter(g => CARS[g.id]); p.pets = (p.pets || []).filter(x => PETS[x.kind]);
  if (!s.shelf) s.shelf = freshShelf();
}
registerSystem({
  id: 'things', order: 56,
  init: ensureThings, migrate: ensureThings,
  heir(oldS, ns) {
    const op = oldS.person;
    ensureThings(ns);
    const every = heirEvery(oldS);
    ns.person.garage = (op.garage || []).filter((_, i) => i % every === 0);
    ns.person.bag = (op.bag || []).filter(b => ITEMS[b.id].keeps).filter((_, i) => i % every === 0);
    ns.person.pets = (op.pets || []).slice(0, 3).map(x => Object.assign({}, x, { bond: Math.min(x.bond, 40) }));
    if (ns.person.age >= 20 && chance(0.75)) ns.person.licences = ['car'];
    for (const x of ns.person.pets) log(ns, `${x.name} came with the house, and looks for ${op.first} in every room.`, 'family');
  },
  year(s) {
    const p = s.person;
    s.shelf = freshShelf();
    for (const b of p.bag) b.age++;
    if (!p.prison) for (const b of activeThings(s)) adjust(s, ITEMS[b.id].fx);
    // Ordinary things wear out.
    for (const b of p.bag.slice()) if (!ITEMS[b.id].keeps && b.age > 6 && chance(0.18)) { p.bag = p.bag.filter(x => x !== b); log(s, `${ITEMS[b.id].name.replace(/^./, c => c.toUpperCase())} gave up. You kept it for a week, in case it was only resting.`, 'money'); }
    for (const g of p.garage.slice()) {
      const c = CARS[g.id];
      g.years++;
      g.value = Math.max(200, Math.round(g.value * (1 + c.drift + rand(-3, 3) / 100)));
      g.cond = clamp(g.cond - rand(2, 6) - (100 - c.rel) / 14, 0, 100);
      payOrOwe(p, c.run + (g.cover === 'none' ? 0 : Math.max(150, Math.round(g.value * COVERS[g.cover][1]))));
      if (p.licences.includes(c.lic) && !p.prison && chance(0.006 + (p.stats.stress > 70 ? 0.018 : 0) + (p.age > 78 ? 0.02 : 0))) log(s, `There was an accident with ${c.name.replace(/^(A|The) /, x => x.toLowerCase())}. ${crash(s, g, false)}`, 'health');
      else if (chance((100 - c.rel) / 420)) { g.cond = clamp(g.cond - 20, 0, 100); log(s, `${c.name} stopped, in the rain, facing the wrong way.`, 'money'); }
    }
    for (const x of p.pets.slice()) {
      const kind = PETS[x.kind];
      x.age++;
      if (p.age >= 16) payOrOwe(p, kind[3]);
      x.bond = clamp(x.bond - 4, 0, 100);
      x.health = clamp(x.health - rand(2, 7) - (x.age > x.ends * 0.75 ? 6 : 0), 0, 100);
      adjust(s, { happiness: x.bond >= 50 ? 1 : 0, stress: x.bond >= 50 ? -1 : 0 });
      if (x.age >= x.ends || (x.health <= 0 && chance(0.6))) {
        p.pets = p.pets.filter(q => q !== x);
        adjust(s, { happiness: -Math.round(4 + x.bond / 9), stress: 4 });
        log(s, `${x.name} died, at ${x.age}. ${x.bond >= 65 ? 'You kept the bowl. You still step over the place by the door.' : 'The house has a different sort of quiet.'}`, 'death');
      }
    }
  }
});
FLOW_HOOKS.push(s => { const p = s.person; const cars = (p.garage || []).reduce((t, g) => t + CARS[g.id].run + (g.cover === 'none' ? 0 : Math.max(150, Math.round(g.value * COVERS[g.cover][1]))), 0); const pets = (p.pets || []).reduce((t, x) => t + PETS[x.kind][3], 0); return [...(cars ? [['Vehicles and insurance', -cars]] : []), ...(pets && p.age >= 16 ? [['Pets', -pets]] : [])]; });

/* ---------------- Events ---------------- */

const petNow = (s, c) => s.person.pets.find(x => x.uid === c.uid) || { name: c.name, bond: 50, health: 50 };
const petPick = s => { const x = pick(s.person.pets); return { uid: x.uid, name: x.name, kind: PETS[x.kind][0].replace(/^A /, '').toLowerCase() }; };
const THING_EVENTS = [
  { id: 'pet_lost', minAge: 5, maxAge: 99, cooldown: 6, weight: 5, cond: s => s.person.pets.some(x => !['fish', 'tortoise'].includes(x.kind)), setup: s => { const x = pick(s.person.pets.filter(q => !['fish', 'tortoise'].includes(q.kind))); return { uid: x.uid, name: x.name }; }, title: 'An open gate', text: (s, c) => `The gate is open. ${c.name} is not here.`, choices: [
    { label: 'Look all night', effect: (s, c) => { const x = petNow(s, c); x.bond = clamp(x.bond + 15, 0, 100); adjust(s, { stress: 4, happiness: 6 }); return `You found ${c.name} at four in the morning, in the bakery, being fed. Neither of you was sorry.`; } },
    { label: 'Put up posters', effect: (s, c) => { if (chance(0.7)) return `A boy brought ${c.name} back on a piece of string. He would not take any money. He took a biscuit.`; s.person.pets = s.person.pets.filter(x => x.uid !== c.uid); adjust(s, { happiness: -10 }); return `The posters are still up. You see ${c.name} sometimes, at the ends of streets, and it is never ${c.name}.`; } }] },
  { id: 'pet_ate', minAge: 8, maxAge: 99, cooldown: 7, weight: 5, cond: s => s.person.pets.some(x => ['dog', 'rabbit', 'bird', 'horse'].includes(x.kind)), setup: s => { const x = pick(s.person.pets.filter(q => ['dog', 'rabbit', 'bird', 'horse'].includes(q.kind))); return { uid: x.uid, name: x.name }; }, title: 'It was on the table', text: (s, c) => `${c.name} has eaten something. There was a cake. There was also a ring, two buttons and an important letter.`, choices: [
    { label: 'The vet, now ($600)', effect: (s, c) => { payOrOwe(s.person, 600); const x = petNow(s, c); x.health = clamp(x.health + 10, 0, 100); return 'Everything came back, except the letter. It was from the tax office.'; } },
    { label: 'Wait', effect: (s, c) => { const x = petNow(s, c); if (chance(0.7)) return 'You waited. You got the ring back. You have not told anybody how.'; x.health = clamp(x.health - 40, 0, 100); return `${c.name} was very ill, and you sat on the floor of the kitchen for two days.`; } }] },
  { id: 'pet_hero', minAge: 6, maxAge: 99, once: true, weight: 4, cond: s => s.person.pets.some(x => x.bond >= 60 && ['dog', 'cat', 'bird', 'horse'].includes(x.kind)), setup: s => { const x = pick(s.person.pets.filter(q => q.bond >= 60 && ['dog', 'cat', 'bird', 'horse'].includes(q.kind))); return { uid: x.uid, name: x.name }; }, title: 'Three in the morning', text: (s, c) => `${c.name} is on your chest, making a noise that you have never heard before. There is smoke under the door.`, choices: [
    { label: 'Take them and run', effect: (s, c) => { const x = petNow(s, c); x.bond = 100; adjust(s, { stress: 8, happiness: 8 }); return `You stood in the road in your socks, holding ${c.name}. The firemen gave ${c.name} a medal. It was a biscuit, but it was given like a medal.`; } },
    { label: 'Go back for the photographs', effect: (s, c) => { adjust(s, { health: -9, happiness: 5 }); return `You got the photographs. ${c.name} stood at the gate and shouted until you came out.`; } }] },
  { id: 'car_hitch', minAge: 18, maxAge: 85, cooldown: 9, weight: 4, cond: s => s.person.garage.some(g => CARS[g.id].lic === 'car') && s.person.licences.includes('car'), title: 'A thumb', text: () => 'It is raining, and there is somebody by the road, with a thumb out, and a cello.', choices: [
    { label: 'Stop', effect: s => { adjust(s, { karma: 4 }); if (chance(0.5)) { const n = addPerson(s, 'friend', { age: clamp(s.person.age + rand(-8, 8), 18, 80), closeness: 45, job: 'Musician' }); ensureTalk(n); return `The cello had to sit in the front. The person is called ${n.first}. You have been talking ever since.`; } return 'They played it, in the back, all the way to the coast. You did not turn the radio on for a month.'; } },
    { label: 'Drive on', effect: s => { adjust(s, { happiness: -2 }); return 'You watched them get small in the mirror. You could see the cello for a long time.'; } }] },
  { id: 'car_drink', minAge: 18, maxAge: 85, cooldown: 8, weight: 4, cond: s => s.person.garage.some(g => ['car', 'bike'].includes(CARS[g.id].lic)), title: 'One more', text: () => 'It is late. You have had four. The keys are in your hand, and it is only two miles.', choices: [
    { label: 'Give the keys to somebody', effect: s => { adjust(s, { karma: 3, money: -Math.min(30, s.person.money) }); return 'The taxi driver told you about his daughter. You got home, and so did everybody else.'; } },
    { label: 'It is only two miles', effect: s => { const g = s.person.garage.find(x => ['car', 'bike'].includes(CARS[x.id].lic)); if (chance(0.55)) { adjust(s, { karma: -6, stress: 6 }); return 'You got home. You sat in the dark, in the drive, and thought about the bicycle that you had not seen until it was beside you.'; } const t = crash(s, g, true); addLawHeat(s, 20); adjust(s, { karma: -15 }); openCase(s, 'driving drunk', 2); s.person.licences = s.person.licences.filter(x => x !== CARS[g.id].lic); return `There was somebody else on the road. They will walk again, the doctor says. ${t} They have taken your licence. You would have given it to them.`; } }] }
];
for (const e of THING_EVENTS) { EVENTS.push(e); EVENTS_BY_ID[e.id] = e; }

/* ---------------- Screens ---------------- */

function renderMall() {
  const p = G.person;
  ensureThings(G);
  const list = p.bag.map((b, i) => `<button class="asset" ${actAttr('popup_open', 'thing', b.uid)}>${px(ITEM_ICONS[b.id], 'lg')}<span class="asset-name"><b>${ITEMS[b.id].name}</b><small>${i < BAG_COUNTS ? thingFx(ITEMS[b.id].fx).map(f => f[0]).join(', ') || 'It is a hat.' : 'In the cupboard. It does nothing there.'}</small></span><span class="asset-price"><b>${shortMoney(thingValue(b))}</b></span></button>`).join('');
  return `<div class="awning" aria-hidden="true"></div><div class="tiles">${Object.entries(SHOPS).map(([id, x]) => `<button class="tile shop-tile" ${actAttr('popup_open', 'shop', id)}>${px(x[1], 'xl')}<b>${x[0]}</b><em>${G.shelf[id].length} in stock</em></button>`).join('')}<button class="tile shop-tile" onclick="uiTab('pets')">${px('🐾', 'xl')}<b>Small Paws</b><em>Bring a cardboard box</em></button></div>
    <div class="card" style="margin-top:14px"><h2>What you own</h2>${kvRow('Your style', styleWord(G))}${list || '<p class="small muted">Nothing that would not fit in a pocket.</p>'}${p.bag.length > BAG_COUNTS ? '<p class="small muted">Only the first five count.</p>' : ''}</div>`;
}
function renderGarage() {
  const p = G.person;
  ensureThings(G);
  const kinds = [...new Set(Object.values(CARS).map(c => c.kind))];
  return `<div class="card"><h2>Your garage</h2>${p.garage.map(g => { const c = CARS[g.id]; return `<button class="asset" ${actAttr('popup_open', 'car', g.uid)}>${px(KIND_ICONS[c.kind], 'lg')}<span class="asset-name"><b>${c.name}</b><small>Condition ${Math.round(g.cond)}. ${COVERS[g.cover][0]}.${p.licences.includes(c.lic) ? '' : ' No licence.'}</small></span><span class="asset-price"><b>${shortMoney(g.value)}</b></span></button>`; }).join('') || '<p class="small muted">A tin of paint, and a smell of paint.</p>'}</div>
    <div class="card"><h2>Licences</h2>${kvRow('You may drive', p.licences.map(l => LICENCES[l][0]).join(', ') || 'Nothing with an engine')}<div class="opts" style="margin-top:10px">${optionButton({ label: 'Take lessons', icon: '🪪', act: 'popup_open', args: ['licences'] })}</div></div>
    <div class="card"><h2>For sale</h2><div class="opts">${kinds.map(k => { const l = Object.values(CARS).filter(c => c.kind === k); return optionButton({ label: k, icon: KIND_ICONS[k], desc: `From ${shortMoney(Math.min(...l.map(c => c.price)))}.`, act: 'popup_open', args: ['dealer', k], locked: p.age < 16 ? 'From age 16.' : null }); }).join('')}</div></div>`;
}
function renderPets() {
  const p = G.person;
  ensureThings(G);
  return `<div class="card"><h2>Pets</h2>${p.pets.map(x => `<button class="asset" ${actAttr('popup_open', 'pet', x.uid)}>${px(PETS[x.kind][1], 'lg')}<span class="asset-name"><b>${x.name}</b><small>${PETS[x.kind][0]}, ${x.age}. ${PET_TRAITS[x.trait]}.</small></span><span class="asset-price"><b>${Math.round(x.bond)}%</b><small>Bond</small></span></button>`).join('') || '<p class="small muted">Nobody small lives here yet.</p>'}<div class="opts" style="margin-top:12px">${optionButton({ label: 'Bring somebody home', icon: '🐾', act: 'popup_open', args: ['pet_shop'], locked: p.age < 5 ? 'When you are five.' : null })}</div></div>`;
}
registerTab({ id: 'mall', label: 'Shops', order: 57, show: s => s.person.age >= 5, render: () => renderMall() });
registerTab({ id: 'garage', label: 'Garage', order: 58, show: s => s.person.age >= 14, render: () => renderGarage() });
registerTab({ id: 'pets', label: 'Pets', order: 32, show: s => s.person.age >= 4, render: () => renderPets() });
