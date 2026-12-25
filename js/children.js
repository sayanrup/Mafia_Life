/* ============================================================
   SECOND CHANCE - children and old parents
   A child is a person with a `kid` record:
     kid = { up, st: { smarts, creative, fitness, looks, street, joy },
       grades, styles: { play, help, teach, strict, there }, school,
       trouble, custody, careerId, level, love, home }
     up = upbringing 0-100. One choice per child a year moves it.
   person.expecting = [{ kind, left, partnerId }]
   A parent past 72 can be frail: n.frail 0-100, n.helped (this year).
   ============================================================ */

const RAISING = {
  play: ['Play with them', '🪁', 'On the floor, with the good voices.', { joy: 7, creative: 3 }, 4, 6, ['You were a horse for four hours. You were quite a good horse.', 'The fort had rules. You broke one, and were tried.', 'They laughed until they had hiccups, and then blamed you for the hiccups.']],
  help: ['Help with school', '📚', 'Fractions, at the kitchen table.', { smarts: 4, grades: 7 }, 4, 3, ['It turns out that you do not know fractions either. You learned them together.', 'The volcano worked. The ceiling will need paint.', 'They got it, suddenly, and explained it to you slowly.']],
  teach: ['Teach them something of yours', '🧰', 'Whatever you are best at. For better or worse.', {}, 4, 4, ['They hold it the way you hold it. You had not noticed that you hold it that way.', 'They were terrible, and then, on the fourth Sunday, they were not.']],
  strict: ['Be strict', '📏', 'Bed at eight. Yes, tonight as well.', { grades: 5, joy: -5 }, 0, -4, ['A door was slammed. It was opened again, a little, to check that you had heard.', 'They said that nobody else has to. You rang nobody else. Nobody else has to.']],
  there: ['Just be there', '🛋️', 'Same sofa. Nobody saying much.', { joy: 5 }, 5, 8, ['Halfway through the film they put their feet on you, as if you were furniture. It was the best part.', 'They told you nothing for an hour, and then everything in four minutes.']]
};
const KID_SCHOOLS = { public: ['The school down the road', 0, 0, 'Noisy, warm, close.'], good: ['The good school', 9000, 6, 'There is a waiting list for the waiting list.'], board: ['Boarding school', 26000, 11, 'Latin, mud, and letters home.'] };
const kidList = s => s.people.filter(n => n.alive && n.role === 'child');
const minors = s => kidList(s).filter(n => n.age < 18);
const kidById = (s, id) => s.people.find(n => n.id === id && n.kid);

function ensureKid(s, n) {
  if (n.kid) return n.kid;
  const p = s.person;
  const half = (k, d) => clamp(Math.round(((p.stats[k] || d) + rand(15, 85)) / 2), 8, 92);
  n.kid = { up: clamp(Math.round(40 + (n.closeness - 50) / 2), 20, 75), st: { smarts: half('smarts', 45), creative: half('creative', 40), fitness: half('fitness', 50), looks: half('looks', 50), street: Math.round(p.stats.crime / 3), joy: rand(55, 80) }, grades: rand(45, 70), styles: { play: 0, help: 0, teach: 0, strict: 0, there: 0 }, school: 'public', trouble: 0, custody: 'home', careerId: null, level: 0, love: null };
  if (n.age >= 18) kidGrowsUp(s, n, true);
  return n.kid;
}
function upWord(v) { return v >= 80 ? 'A happy childhood' : v >= 60 ? 'Doing well' : v >= 40 ? 'Getting by' : v >= 20 ? 'Having a hard time' : 'Alone too much'; }

/* ---------------- Having children ---------------- */

const canConceive = (s, n) => !!n && n.age >= 18 && s.person.age >= 18 && ((n.gender !== s.person.gender) || n.gender === 'nonbinary' || s.person.gender === 'nonbinary') && n.age <= 47 && s.person.age <= 50;
const PATHS = {
  ivf: ['With a doctor\'s help', '🧪', 21000, [1, 2], 'A year or two of clinics. It does not always work.', 0.62],
  carry: ['Somebody carries the child for you', '🤰', 74000, [1, 2], 'A kind stranger, a great many forms.', 0.95],
  adopt: ['Adopt a baby', '🍼', 14000, [1, 3], 'A long wait, and then a phone call on a Tuesday.', 0.95],
  older: ['Adopt an older child', '🎒', 7000, [1, 1], 'They come with a bag, a favourite cup, and some questions.', 0.97]
};
function pathBlocker(s, k) {
  const p = s.person;
  if (p.age < 21) return 'Needs age 21.';
  if (p.prison) return 'Not from in here.';
  if (p.age > 62) return 'They think you should rest.';
  if (k === 'ivf' && !partnerOf(s)) return 'Needs a partner.';
  if (k === 'ivf' && (p.age > 50 || partnerOf(s).age > 50)) return 'The doctor was kind about it.';
  if (['adopt', 'older'].includes(k) && p.law.offenses.some(o => o.tier >= 2)) return 'They read your record twice.';
  if (['adopt', 'older'].includes(k) && !p.job && !p.retired && p.money < 60000) return 'They want to see some steady money.';
  if (p.expecting.some(e => e.kind === k)) return 'Under way.';
  return p.money < PATHS[k][2] ? `Needs ${fmtMoney(PATHS[k][2])}. You have ${fmtMoney(p.money)}.` : null;
}
registerPopup('kid_paths', s => ({ title: 'A child', icon: '🍼', text: 'There is more than one way for somebody to arrive.', options: Object.entries(PATHS).map(([k, x]) => ({ label: x[0], icon: x[1], desc: x[4], fx: [[fmtMoney(x[2]), 'cost'], [`${x[3][0] === x[3][1] ? 'A year' : `${x[3][0]} to ${x[3][1]} years`}`]], act: 'kid_path', args: [k], locked: pathBlocker(s, k) })) }));
registerAct('kid_path', (s, k) => {
  if (!PATHS[k] || pathBlocker(s, k)) return null;
  const x = PATHS[k];
  s.person.money -= x[2];
  s.person.expecting.push({ kind: k, left: rand(x[3][0], x[3][1]), partnerId: partnerOf(s) ? partnerOf(s).id : null });
  return { ok: true, title: x[0], text: { ivf: 'You drove home without the radio on. You held hands at the lights.', carry: 'She has done this before. She says the odd part is afterwards, when everybody stops ringing.', adopt: 'You filled in a form that asked what you are like. You both looked at it for a long time.', older: 'You painted the small room yellow, and then worried about yellow.' }[k] };
});
function birth(s, e) {
  const p = s.person;
  const twins = ['born', 'ivf'].includes(e.kind) && chance(e.kind === 'ivf' ? 0.12 : 0.02) ? 2 : 1;
  const out = [];
  for (let i = 0; i < twins; i++) {
    const kid = addPerson(s, 'child', { age: e.kind === 'older' ? rand(3, 9) : 0, last: p.last, closeness: e.kind === 'older' ? 42 : 82 });
    ensureKid(s, kid);
    if (e.kind === 'older') { kid.kid.up = rand(18, 40); kid.adopted = true; }
    if (e.kind === 'adopt') { kid.adopted = true; }
    out.push(kid);
  }
  adjust(s, { happiness: 14, stress: 6 });
  log(s, e.kind === 'older' ? `${out[0].first}, who is ${out[0].age}, came to live with you.` : twins === 2 ? `Twins: ${out[0].first} and ${out[1].first}.` : `${out[0].first} was born${e.kind === 'adopt' ? ', and came home with you' : ''}.`, 'milestone');
  if (e.kind !== 'older' && !s.nextPopup) s.nextPopup = { id: 'kid_name', args: [out[0].id] };
  return out;
}
registerPopup('kid_name', (s, id) => {
  const n = kidById(s, id);
  if (!n) return null;
  const names = new Set([n.first]);
  while (names.size < 7) names.add(firstNameFor(n.gender));
  return { title: n.gender === 'female' ? 'It is a girl' : n.gender === 'male' ? 'It is a boy' : 'Somebody new', icon: '👶', text: 'Very small, very loud, and looking at you. What is the name?', html: '<input id="kid-name" maxlength="20" placeholder="Or write one here" style="margin-bottom:10px" />', options: [{ label: 'Use the name I wrote', icon: '✏️', act: 'kid_named', args: [id, null] }].concat([...names].map(x => ({ label: x, icon: '🏷️', act: 'kid_named', args: [id, x] }))), close: null };
});
registerAct('kid_named', (s, id, name) => {
  const n = kidById(s, id);
  if (!n) return null;
  const el = document.getElementById('kid-name');
  const typed = el ? el.value.trim().slice(0, 20) : '';
  if (name === null && !typed) return { popup: 'kid_name', args: [id] };
  n.first = name || typed;
  return { ok: true, title: n.first, text: `You said it out loud, to see. ${n.first}. Yes.` };
});

/* ---------------- A year with a child ---------------- */

registerPopup('kid_year', (s, id) => {
  const n = kidById(s, id);
  if (!n || n.age >= 18) return null;
  const k = n.kid;
  const lock = usedThisYear(s, 'kid_' + id) ? 'You had your year together.' : s.person.prison ? 'Only through glass.' : k.custody === 'away' && s.year % 2 ? 'They are with their other parent this year.' : null;
  const best = bestToTeach(s);
  return { title: `This year with ${esc(n.first)}`, icon: '🧒', text: `One thing, chosen well. ${upWord(k.up)}.`, options: Object.entries(RAISING).filter(([r]) => n.age >= 5 || ['play', 'there', 'strict'].includes(r)).map(([r, x]) => ({ label: x[0], icon: x[1], desc: r === 'teach' ? `${x[2]} Yours is ${best[1]}.` : x[2], act: 'kid_do', args: [id, r], locked: lock })) };
});
function bestToTeach(s) {
  const st = s.person.stats;
  return [['smarts', 'thinking'], ['creative', 'making things'], ['fitness', 'moving'], ['crime', 'the streets']].sort((a, b) => st[b[0]] - st[a[0]])[0];
}
registerAct('kid_do', (s, id, r) => {
  const n = kidById(s, id);
  const x = RAISING[r];
  if (!n || !x || n.age >= 18 || usedThisYear(s, 'kid_' + id) || s.person.prison) return null;
  markUsed(s, 'kid_' + id);
  const k = n.kid;
  k.styles[r]++;
  // Doing only one thing works less and less; children need a bit of everything.
  const same = k.styles[r] / Math.max(1, Object.values(k.styles).reduce((a, b) => a + b, 0));
  const f = same > 0.6 && k.styles[r] > 3 ? 0.62 : 1;
  k.up = clamp(k.up + Math.round((x[4] + (r === 'strict' && n.age >= 12 && k.trouble > 1 ? 4 : 0) + 2) * f * (1.15 - k.up / 110)), 0, 100);
  for (const [key, v] of Object.entries(x[3])) { if (key === 'grades') k.grades = clamp(k.grades + v, 0, 100); else k.st[key] = clamp(k.st[key] + v, 0, 100); }
  if (r === 'teach') { const b = bestToTeach(s)[0]; const key = b === 'crime' ? 'street' : b; k.st[key] = clamp(k.st[key] + Math.max(3, Math.round(s.person.stats[b] / 12)), 0, 100); }
  if (r === 'strict') k.trouble = Math.max(0, k.trouble - 1);
  adjustCloseness(n, x[5]);
  adjust(s, { happiness: r === 'strict' ? -1 : 3, stress: r === 'help' || r === 'strict' ? 2 : -2 });
  if (chance(0.22) && r !== 'strict') { ensureTalk(n); if (n.memories.length < 8) n.memories.push({ age: s.person.age, text: { play: 'the fort', help: 'the volcano', teach: 'the fourth Sunday', there: 'the sofa' }[r] }); }
  return { ok: true, title: n.first, text: pick(x[6]), stay: true };
});
registerPopup('kid_school', (s, id) => { const n = kidById(s, id); return n && n.age < 18 ? { title: `A school for ${esc(n.first)}`, icon: '🏫', options: Object.entries(KID_SCHOOLS).map(([k, x]) => ({ label: x[0], icon: { public: '🏫', good: '🎓', board: '🏰' }[k], desc: x[3], fx: x[1] ? [[`${fmtMoney(x[1])} a year`, 'cost']] : [], act: 'kid_school_set', args: [id, k], locked: n.kid.school === k ? 'Goes there now.' : n.age < (k === 'board' ? 10 : 4) ? `From age ${k === 'board' ? 10 : 4}.` : s.person.money < x[1] ? `Needs ${fmtMoney(x[1])}. You have ${fmtMoney(s.person.money)}.` : null })) } : null; });
registerAct('kid_school_set', (s, id, k) => { const n = kidById(s, id); if (!n || !KID_SCHOOLS[k]) return null; n.kid.school = k; if (k === 'board') adjustCloseness(n, -8); return { ok: true, text: k === 'board' ? 'There was a trunk with their name on it. They waved until the bend.' : 'New shoes, too big, to grow into.', stay: true }; });

/* ---------------- Grown children ---------------- */

registerPopup('kid_grown', (s, id) => {
  const n = kidById(s, id);
  if (!n || n.age < 18) return null;
  const once = k => usedThisYear(s, `kg_${id}_${k}`) ? 'Done this year.' : null;
  const gift = Math.max(1000, Math.round(s.person.money * 0.05 / 500) * 500);
  const babies = s.people.some(x => x.parentId === id && x.alive && x.age < 12);
  return { title: `${esc(n.first)}, grown up`, icon: '📞', text: kidLine(n), options: [
    { label: 'Ring them', icon: '📞', desc: 'About nothing. That is the point.', act: 'kg_do', args: [id, 'ring'], locked: once('ring') },
    { label: 'Go and stay', icon: '🧳', desc: 'Three days. Not four.', fx: [['$300', 'cost']], act: 'kg_do', args: [id, 'stay'], locked: once('stay') || (s.person.money < 300 ? 'Needs $300.' : null) },
    { label: 'Help them out', icon: '💵', desc: 'Pretend that it is a loan.', fx: [[fmtMoney(gift), 'cost']], act: 'kg_do', args: [id, 'money'], locked: once('money') || (s.person.money < gift ? `Needs ${fmtMoney(gift)}.` : null) },
    { label: 'Give advice', icon: '🧭', desc: 'They did not ask.', act: 'kg_do', args: [id, 'advice'], locked: once('advice') },
    ...(babies ? [{ label: 'Look after the little ones', icon: '🧸', desc: 'A weekend. You will need another weekend.', act: 'kg_do', args: [id, 'sit'], locked: once('sit') }] : []),
    ...(n.closeness < 30 ? [{ label: 'Say sorry', icon: '✉️', desc: 'Without the word "but".', act: 'kg_do', args: [id, 'sorry'], locked: once('sorry') }] : [])] };
});
registerAct('kg_do', (s, id, what) => {
  const n = kidById(s, id);
  const key = `kg_${id}_${what}`;
  if (!n || n.age < 18 || usedThisYear(s, key)) return null;
  const p = s.person;
  const gift = Math.max(1000, Math.round(p.money * 0.05 / 500) * 500);
  if ((what === 'stay' && p.money < 300) || (what === 'money' && p.money < gift)) return null;
  markUsed(s, key);
  const k = n.kid;
  const say = (b, fx, text) => { adjustCloseness(n, b); adjust(s, fx); return { ok: b >= 0, title: n.first, text, stay: true }; };
  if (what === 'ring') return say(5, { happiness: 2 }, pick(['They put you on speaker while they cooked. You could hear the whole kitchen.', 'You both said "anyway" four times and did not hang up.']));
  if (what === 'stay') { p.money -= 300; return say(8, { happiness: 5, stress: -3 }, pick(['They have your grandmother\'s way of folding towels. Nobody taught them.', 'They cooked for you. It was your recipe, and it was better.'])); }
  if (what === 'money') { p.money -= gift; k.st.joy = clamp(k.st.joy + 6, 0, 100); return say(7, { karma: 1 }, 'You both called it a loan. You both know.'); }
  if (what === 'advice') { const good = chance(0.35 + n.closeness / 220); if (good && k.careerId && chance(0.4)) k.level = Math.min(5, k.level + 1); return say(good ? 4 : -5, {}, good ? 'There was a silence, and then: "That is actually quite good."' : 'They said "mm", in your own mother\'s voice.'); }
  if (what === 'sit') return say(9, { happiness: 6, stress: 4 }, 'They ate cake for breakfast, and were sworn to secrecy. They told in the car.');
  return say(chance(0.65) ? 16 : 3, { happiness: 3, stress: -4 }, 'You wrote it four times. They read it standing up, in the hall, with their coat on, and then sat down.');
});
function kidLine(n) {
  const k = n.kid;
  const c = k.careerId && CAREERS_BY_ID[k.careerId];
  return `${c ? c.ladder[k.level] : 'Between things'}${k.love ? `, with ${esc(k.love)}` : ''}. ${k.st.joy >= 70 ? 'Happy, on the whole.' : k.st.joy >= 45 ? 'All right.' : 'Not all right, if you ask twice.'}`;
}
function kidGrowsUp(s, n, quiet) {
  const k = n.kid;
  k.st.joy = clamp(Math.round(24 + k.up * 0.55 + rand(-10, 10)), 5, 98);
  const clever = k.grades * 0.5 + k.st.smarts * 0.5;
  const bad = k.st.street >= 55 && k.up < 45;
  const fit = CAREERS.filter(c => (clever >= 58 ? c.req === 'college' && !c.postgrad : c.req !== 'college') && (c.smarts || 0) <= k.st.smarts + 8 && (c.creative || 0) <= k.st.creative + 8 && (c.fitness || 0) <= k.st.fitness + 10);
  k.careerId = bad ? null : pick(fit.length ? fit : [CAREERS_BY_ID.retail]).id;
  k.level = clamp(Math.floor((n.age - (clever >= 58 ? 22 : 18)) / 6), 0, 4);
  k.college = clever >= 58;
  k.bad = bad;
  n.job = k.careerId ? CAREERS_BY_ID[k.careerId].ladder[k.level] : bad ? 'Nobody asks' : null;
  if (!quiet) log(s, `${n.first} left home. ${k.up >= 75 ? 'They hugged you twice, and came back for a third.' : k.up >= 45 ? 'They left their old coat on the hook, on purpose.' : 'They did not look back. You noticed.'}`, 'family');
}

/* ---------------- Old parents ---------------- */

registerPopup('old_parent', (s, id) => {
  const n = s.people.find(x => x.id === id && x.alive);
  if (!n) return null;
  const once = k => usedThisYear(s, `op_${id}_${k}`) ? 'Done this year.' : null;
  const f = Math.round(n.frail || 0);
  return { title: `Looking after ${esc(n.first)}`, icon: '🫖', text: `${f >= 70 ? 'They need somebody every day now.' : f >= 40 ? 'The stairs have got longer.' : 'Slower, but still winning at cards.'}`, html: statBar('Frail', f, true) + '<div style="height:8px"></div>', options: [
    { label: 'Visit every week', icon: '🚪', desc: 'Milk, news, the same story.', fx: [['Stress +4', 'down']], act: 'op_do', args: [id, 'visit'], locked: once('visit') },
    { label: 'Pay for a nurse', icon: '🩺', fx: [['$18,000', 'cost']], act: 'op_do', args: [id, 'nurse'], locked: once('nurse') || (f < 25 ? 'They would throw her out.' : s.person.money < 18000 ? `Needs $18,000. You have ${fmtMoney(s.person.money)}.` : null) },
    { label: n.livesHere ? 'They live with you' : 'Have them move in', icon: '🛏️', desc: 'The small room, and the big chair.', act: 'op_do', args: [id, 'move'], locked: n.livesHere ? 'Every morning, the radio.' : s.person.housing === 'parents' ? 'You live with them.' : f < 35 ? 'They like their own kettle.' : null },
    { label: 'Ask them everything', icon: '🎙️', desc: 'How they met. What the war was like. Where the photographs are.', act: 'op_do', args: [id, 'ask'], locked: n.asked ? 'You have it all, on a tape.' : null }] };
});
registerAct('op_do', (s, id, what) => {
  const n = s.people.find(x => x.id === id && x.alive);
  if (!n || usedThisYear(s, `op_${id}_${what}`) || (what === 'nurse' && s.person.money < 18000) || (what === 'ask' && n.asked) || (what === 'move' && n.livesHere)) return null;
  markUsed(s, `op_${id}_${what}`);
  if (what === 'visit') { n.helped = (n.helped || 0) + 1; adjustCloseness(n, 9); adjust(s, { stress: 4, karma: 3 }); return { ok: true, title: n.first, text: pick(['They told you the one about the donkey. You laughed in the right place, and it was real.', 'You changed a light bulb. They held the chair, and also your ankle.']), stay: true }; }
  if (what === 'nurse') { n.helped = (n.helped || 0) + 2; s.person.money -= 18000; adjustCloseness(n, 2); return { ok: true, title: n.first, text: 'They do not like her. They have learned her children\'s names.', stay: true }; }
  if (what === 'move') { n.livesHere = true; adjustCloseness(n, 14); adjust(s, { stress: 6, karma: 5 }); return { ok: true, title: n.first, text: 'Everything they own came in one small van. They brought their own spoon.', stay: true }; }
  n.asked = true; adjustCloseness(n, 14); adjust(s, { happiness: 8, stress: -5 });
  ensureTalk(n); n.memories.push({ age: s.person.age, text: 'the night with the tape recorder' });
  log(s, `You asked ${n.first} everything, and wrote it down.`, 'family');
  s.person.legacyBonus = (s.person.legacyBonus || 0) + 10;
  return { ok: true, title: 'All of it', text: 'It took until midnight. There was somebody before your other parent. There was a boat. You had no idea about the boat.' };
});

/* ---------------- Hooks into the People screen ---------------- */

PERSON_ACTION_HOOKS.push((s, n, acts) => {
  if (s.person.prison) return;
  if (n.role === 'child') {
    ensureKid(s, n);
    if (n.age < 18) { acts.unshift({ id: 'year', label: `This year with ${n.first}`, desc: usedThisYear(s, 'kid_' + n.id) ? 'Done. It was a good one.' : 'Choose how you spend it.', act: 'kid_year_open' }); if (n.age >= 4) acts.push({ id: 'school', label: 'Choose a school', desc: KID_SCHOOLS[n.kid.school][0] + '.', act: 'kid_school_open' }); }
    else acts.unshift({ id: 'grown', label: 'Be their parent', desc: 'Ring, stay, help, or give advice.', act: 'kid_grown_open' });
  }
  if ((n.role === 'mother' || n.role === 'father') && n.age >= 72 && s.person.age >= 18) acts.unshift({ id: 'care', label: 'Look after them', desc: n.frail >= 40 ? 'They need it now.' : 'While they still say they do not need it.', act: 'old_parent_open' });
  const i = acts.findIndex(a => a.id === 'baby');
  if (i >= 0 && (!canConceive(s, n) || s.person.expecting.some(e => e.kind === 'born'))) acts.splice(i, 1);
});
for (const [act, popup] of [['kid_year_open', 'kid_year'], ['kid_school_open', 'kid_school'], ['kid_grown_open', 'kid_grown'], ['old_parent_open', 'old_parent']]) registerAct(act, (s, id) => ({ popup, args: [id] }));
PERSON_EXTRA_HOOKS.push((s, n) => {
  if (n.role !== 'child') return '';
  const k = ensureKid(s, n);
  if (n.age >= 18) return `<p class="small muted">${kidLine(n)}</p>${statBar('Happy', k.st.joy)}<div style="height:6px"></div>`;
  const best = Object.entries(k.st).filter(x => x[0] !== 'joy').sort((a, b) => b[1] - a[1])[0][0];
  return `<p class="small muted">${upWord(k.up)}. Best at ${{ smarts: 'thinking', creative: 'making things', fitness: 'sport', looks: 'getting away with it', street: 'finding a way in' }[best]}.</p>${statBar('Upbringing', k.up)}${n.age >= 5 ? statBar('Grades', k.grades) : ''}${statBar('Happy', k.st.joy)}<div style="height:6px"></div>`;
});
// Shown above the list of people.
PEOPLE_TOOL_HOOKS.push(s => {
  const p = s.person;
  if (p.age < 21 || p.age > 62 || p.prison) return '';
  const wait = p.expecting.map(e => `<div class="small muted">${{ born: 'A baby is on the way.', ivf: 'The clinic will ring.', carry: 'Somebody is carrying your child.', adopt: 'You are on the list for a baby.', older: 'A child is coming to live with you.' }[e.kind]}</div>`).join('');
  return `<div class="card">${wait}<div class="opts">${optionButton({ label: 'Have or adopt a child', icon: '🍼', desc: 'Doctors, surrogates, adoption.', act: 'popup_open', args: ['kid_paths'] })}</div></div>`;
});

/* ---------------- Every year ---------------- */

function yearKid(s, n) {
  const p = s.person;
  const k = ensureKid(s, n);
  if (n.age < 18) {
    const cost = KID_SCHOOLS[k.school][1];
    if (cost && n.age >= 4) { if (p.money >= cost) p.money -= cost; else { k.school = 'public'; log(s, `You could not pay for ${n.first}'s school. They start down the road in September.`, 'family'); } }
    if (k.custody === 'away') { if (p.money >= 6000) p.money -= 6000; adjustCloseness(n, -3); }
    const spent = k.lastYear;
    if (p.job && ['four', 'half'].includes(p.job.hours) && k.custody === 'home') k.up = clamp(k.up + (p.job.hours === 'half' ? 3 : 1), 0, 100);
    k.lastYear = false;
    if (!spent && n.age >= 1) { k.up = clamp(k.up - (p.prison ? 6 : 4), 0, 100); adjustCloseness(n, -2); }
    k.up = clamp(Math.round(k.up + (42 - k.up) * 0.05), 0, 100);
    if (partnerOf(s) && k.custody === 'home') k.up = clamp(k.up + 1, 0, 100);
    if (p.stats.stress > 75) k.up = clamp(k.up - 2, 0, 100);
    k.st.joy = clamp(Math.round(k.st.joy + (k.up - k.st.joy) * 0.2 + rand(-4, 4)), 0, 100);
    if (n.age >= 5) k.grades = clamp(Math.round(k.grades + (k.st.smarts * 0.55 + k.up * 0.35 + KID_SCHOOLS[k.school][2] - k.grades) * 0.25 + rand(-4, 4)), 0, 100);
    for (const key of ['smarts', 'creative', 'fitness']) if (chance(0.4)) k.st[key] = clamp(k.st[key] + 1, 0, 100);
    if (n.age >= 12 && k.up < 35 && chance(0.25)) k.trouble++;
    if (n.age === 1) log(s, `${n.first} said a first word. It was "${pick(['no', 'moon', 'more', 'dog', 'your name, sort of', 'biscuit'])}".`, 'family');
    if (n.age === 5) log(s, `${n.first} started school, and did not cry. You did.`, 'family');
  } else {
    if (n.age === 18) kidGrowsUp(s, n);
    if (k.careerId && n.age < 66 && k.level < 5 && chance(0.09 + k.st.joy / 1500)) k.level++;
    if (!k.careerId && !k.bad && chance(0.4)) k.careerId = 'retail';
    n.job = n.age >= 66 ? 'Retired' : k.careerId ? CAREERS_BY_ID[k.careerId].ladder[k.level] : k.bad ? 'Nobody asks' : null;
    if (!k.love && n.age >= 22 && n.age <= 45 && chance(0.12)) { k.love = firstNameFor(pick(['male', 'female'])); if (n.closeness >= 35) log(s, `${n.first} brought somebody home. ${k.love} ate everything, and washed up.`, 'family'); }
    k.st.joy = clamp(k.st.joy + rand(-3, 3), 5, 98);
    if (n.closeness >= 60 && chance(0.3)) adjustCloseness(n, 2);
  }
}
registerSystem({
  id: 'children', order: 87,
  init(s) { s.person.expecting = []; },
  migrate(s) { s.person.expecting = s.person.expecting || []; for (const n of kidList(s)) ensureKid(s, n); },
  heir(oldS, ns) { ns.person.expecting = []; for (const n of ns.people) { if (n.role !== 'child') delete n.kid; else delete n.kid; delete n.livesHere; } },
  year(s) {
    const p = s.person;
    for (const e of p.expecting.slice()) {
      e.left--;
      if (e.left > 0) continue;
      p.expecting = p.expecting.filter(x => x !== e);
      if (e.kind === 'born' || chance(PATHS[e.kind][5])) birth(s, e);
      else { adjust(s, { happiness: -9, stress: 5 }); log(s, e.kind === 'ivf' ? 'It did not work. You kept the small blanket.' : 'It fell through, two days before. You closed the door of the yellow room.', 'family'); }
    }
    for (const n of kidList(s)) yearKid(s, n);
    if (p.expecting.some(e => e.kind === 'born') && !s.eventQueue.includes('kid_expect')) s.eventQueue.push('kid_expect');
    for (const n of parents(s)) {
      if (n.age < 72) continue;
      const helped = (n.helped || 0) + (n.livesHere ? 2 : 0);
      n.frail = clamp((n.frail || 0) + rand(2, 9) - helped * 3, 0, 100);
      n.helped = 0;
      if (n.frail > 60 && !helped) { adjustCloseness(n, -3); if (chance(0.3)) adjust(s, { stress: 3 }); }
      if (n.livesHere) adjust(s, { stress: 2, happiness: 1 });
    }
  }
});
// `s.used` is cleared before the systems run, so remember who had their year.
YEAR_END_HOOKS.push(s => { for (const n of minors(s)) if (n.kid) n.kid.lastYear = !!usedThisYear(s, 'kid_' + n.id); });

/* ---------------- Events ---------------- */

const kidOf = (s, c) => s.people.find(n => n.id === c.id) || { first: 'Your child', closeness: 50, kid: { up: 50, st: { joy: 50, street: 0, smarts: 50 }, grades: 50, trouble: 0, styles: {} } };
const kidPick = (lo, hi, ok) => s => kidList(s).filter(n => n.kid && n.age >= lo && n.age <= hi && n.kid.custody !== 'away' && (!ok || ok(n)));
function KE(id, lo, hi, weight, title, text, choices, ok, cooldown) {
  const from = kidPick(lo, hi, ok);
  return { id: 'k_' + id, minAge: 18, maxAge: 99, cooldown: cooldown || 6, weight, cond: s => !s.person.prison && from(s).length > 0, setup: s => { const n = pick(from(s)); return { id: n.id, name: n.first }; }, title, text: (s, c) => text.replace(/\{n\}/g, c.name),
    choices: choices.map(([label, up, bond, fx, line, more]) => ({ label, effect: (s, c) => { const n = kidOf(s, c); n.kid.up = clamp(n.kid.up + up, 0, 100); adjustCloseness(n, bond); adjust(s, fx || {}); const extra = more ? more(s, n) : null; return (extra || line).replace(/\{n\}/g, c.name); } })) };
}
const CHILD_EVENTS = [
  KE('monster', 3, 8, 5, 'Under the bed', '{n} cannot sleep. There is something under the bed. It has asked for a biscuit.', [['Leave it a biscuit', 5, 6, { happiness: 3 }, 'In the morning the biscuit was gone. {n} said thank you to the floor.'], ['Look, together, with a torch', 4, 5, {}, 'There were two socks and a spoon. You agreed that the spoon was suspicious.'], ['"Go to sleep"', -4, -4, {}, '{n} went to sleep eventually, in the bath, with a sword.']]),
  KE('why', 3, 9, 5, 'A question', '"What happens when you die?" says {n}, at a bus stop, loudly.', [['Tell the truth, as far as you know it', 5, 5, { karma: 1 }, '{n} thought about it. "And then who feeds the cat?"'], ['Tell a beautiful story', 3, 6, { creative: 1 }, 'A woman at the bus stop wiped her eyes.'], ['"Look, the bus"', -2, -1, {}, 'It was not your bus.']]),
  KE('report', 7, 16, 6, 'A school report', 'The report says that {n} "has potential", which is what they write when they are tired.', [['Talk about it, calmly', 4, 4, {}, 'It turned out that {n} cannot see the board. There are glasses now.', (s, n) => { n.kid.grades = clamp(n.kid.grades + 10, 0, 100); }], ['No screens until it changes', 1, -7, {}, 'It changed. So did the way {n} says goodnight.', (s, n) => { n.kid.grades = clamp(n.kid.grades + 12, 0, 100); }], ['Say that school is not everything', 1, 6, {}, '{n} agreed, at once, and rather too warmly.', (s, n) => { n.kid.grades = clamp(n.kid.grades - 8, 0, 100); }]], n => n.kid.grades < 60),
  KE('bully', 7, 14, 5, 'A torn bag', '{n} says that the bag tore by itself. Bags do not do that.', [['Go to the school', 4, 3, { stress: 2 }, 'The head teacher said there were two sides. You asked to see the other bag.'], ['Teach them what to say', 6, 6, {}, '{n} practised it on you, forty times. On the day it only took once.'], ['Teach them what to do', 1, 4, { karma: -2 }, 'There was a letter home. You framed it, privately.', (s, n) => { n.kid.st.street = clamp(n.kid.st.street + 9, 0, 100); }], ['"It will pass"', -9, -8, {}, 'It passed, in the spring. {n} remembers who said that.']]),
  KE('steal', 9, 16, 5, 'In the coat pocket', 'You find eleven chocolate bars and a watch in {n}\'s coat. The watch is not even set to the right time.', [['March them back to the shop', 5, -3, { karma: 3 }, 'The shopkeeper was very serious, and winked at you over {n}\'s head.'], ['Ask why', 6, 5, {}, 'It was a dare, and then it was not a dare. You talked until the food was cold.', (s, n) => { n.kid.trouble = Math.max(0, n.kid.trouble - 1); }], ['Show them how it is done properly', -6, 9, { karma: -7, crime: 1 }, '{n} has never listened to you so carefully about anything.', (s, n) => { n.kid.st.street = clamp(n.kid.st.street + 18, 0, 100); n.kid.trouble++; }]], n => n.kid.st.street >= 15 || n.kid.up < 50),
  KE('heart', 13, 17, 5, 'A closed door', '{n} has been in their room since Friday. There is music. It is the same song.', [['Sit outside the door', 6, 9, {}, 'After an hour a hand came out, and took the toast. After two, the rest of {n} followed.'], ['Tell them about yours', 5, 8, { happiness: 2 }, 'You had not said that name in years. {n} laughed at the haircut.'], ['Ring the other parents', -4, -12, {}, 'You could hear {n} not forgiving you through two walls.']]),
  KE('secret', 13, 17, 5, 'In the car', 'You are driving. {n} is looking straight ahead, which is how you know it is important. "Can I tell you something?"', [['Turn the radio off, and keep driving', 9, 14, { happiness: 4 }, '{n} told you. You drove right past the house, and round again, twice.'], ['Pull over', 3, 5, {}, 'It became a very big thing, on a very small road. But {n} told you.'], ['"Is this about money?"', -6, -9, {}, '"Never mind," said {n}. You have thought about that never mind ever since.']]),
  KE('party', 15, 17, 5, 'You come home early', 'There are forty people in your house. One of them is in the bath, dressed, asleep. {n} says that it was meant to be six.', [['Turn the lights on', 2, -5, { stress: 4 }, 'They left like water. Somebody had been sick in the piano.'], ['Make toast for forty', 5, 12, { happiness: 4 }, '{n}\'s friends still ask about you. {n} pretends to mind.'], ['Go back out again', -3, 8, {}, 'You had a very long dinner. In the morning the house was cleaner than you had left it. That was the frightening part.']]),
  KE('uni', 18, 19, 14, 'An envelope', '{n} has a place at university. The letter also mentions the price: $42,000, over three years.', [['Pay for all of it', 6, 14, { karma: 2 }, '{n} read the letter again, and then hugged you so hard that something clicked.', (s, n) => { payOrOwe(s.person, 42000); n.kid.st.joy = clamp(n.kid.st.joy + 10, 0, 100); n.kid.level = Math.min(5, n.kid.level + 1); }], ['Pay half', 3, 5, {}, '{n} got a job in a bakery, and has opinions about bread now.', (s, n) => { payOrOwe(s.person, 21000); }], ['They will have to borrow it', 0, -6, {}, '{n} said that it was fine, twice.', (s, n) => { n.kid.st.joy = clamp(n.kid.st.joy - 6, 0, 100); }]], n => n.kid.college && n.age <= 19, 1),
  KE('trouble', 15, 24, 6, 'A telephone at night', 'It is the police. They have {n}. There was a car, and it was not {n}\'s car.', [['Go and get them', 5, 9, { stress: 6 }, 'You did not say anything all the way home. {n} said that it was worse than shouting.'], ['Pay a lawyer', 1, 6, {}, 'It went away. {n} learned something, and you hope it was the right thing.', (s, n) => { payOrOwe(s.person, 6000); n.kid.trouble = Math.max(0, n.kid.trouble - 1); }], ['Leave them there until morning', 4, -13, {}, '{n} has never stolen a car again. {n} has also never mentioned it, in a way that mentions it.', (s, n) => { n.kid.trouble = 0; }]], n => n.kid.trouble >= 1),
  KE('wedding', 23, 45, 6, 'A wedding', '{n} is getting married, in a barn, in the rain. You are asked to say a few words.', [['Say a few words', 0, 8, { happiness: 7 }, 'You said nine words. Eight of them were good, and the ninth was the name.'], ['Say a great many words', 0, 2, { happiness: 5 }, 'You told the one about the bath. {n} has asked the photographer to delete it.'], ['Pay for the barn', 0, 12, { happiness: 6 }, 'There were lights in the roof. You danced until your knee said something.', s => { payOrOwe(s.person, 15000); }]], n => n.kid.love && !n.kid.wed && n.closeness >= 20, 3),
  KE('money', 21, 50, 4, 'Not about money', '{n} rings, asks about your knee, the garden, the neighbours, and your knee again.', [['"How much?"', 0, 7, {}, '"Four thousand," said {n}, and then, after a while, "How did you know?"', s => { payOrOwe(s.person, 4000); }], ['Answer about the knee', 0, -2, {}, 'You had a very thorough conversation about the knee.'], ['Ask what is really wrong', 0, 11, { happiness: 3 }, 'It was not about money. You are so glad that you asked.', (s, n) => { n.kid.st.joy = clamp(n.kid.st.joy + 10, 0, 100); }]]),
  KE('silent', 20, 60, 5, 'No answer', 'It is your birthday. {n} has not rung. {n} did not ring last year either.', [['Ring them yourself', 0, 10, {}, 'It rang nine times. "I was just about to," said {n}. Neither of you believed it, and it did not matter.'], ['Write a letter', 0, 13, { stress: -2 }, 'Three weeks later there was a postcard. It said: "Got it. Thank you. Soon."'], ['Wait', 0, -6, { happiness: -5 }, 'You waited. There was cake.']], n => n.closeness < 28),
  { id: 'kid_expect', milestone: true, minAge: 18, maxAge: 60, title: 'A small room', text: () => 'There is a baby coming. You have a small room, a list, and no idea.', choices: [
    { label: 'Paint the room', effect: s => { adjust(s, { happiness: 5, creative: 1 }); return 'It was meant to be a sun. It is a very friendly fried egg.'; } },
    { label: 'Read every book', effect: s => { adjust(s, { smarts: 2, stress: 3 }); return 'The books disagree with each other. One of them disagrees with itself.'; } },
    { label: 'Sleep, while you can', effect: s => { adjust(s, { stress: -8, health: 2 }); return 'It was the best decision you ever made, and you will never make it again.'; } }] },
  { id: 'custody', milestone: true, minAge: 18, maxAge: 99, title: 'Two houses', text: s => `You are no longer together, and there ${minors(s).length > 1 ? 'are children' : `is ${minors(s)[0] ? minors(s)[0].first : 'a child'}`}. A tired man with a folder asks where they should live.`, choices: [
    { label: 'Half and half', effect: s => { for (const n of minors(s)) { ensureKid(s, n).up = clamp(n.kid.up - 3, 0, 100); } return 'Two toothbrushes, two pairs of pyjamas, and one bear that travels.'; } },
    { label: 'With you', effect: s => { const ok = s.person.stats.karma >= 40 && (s.person.job || s.person.money > 20000) && !s.person.law.offenses.some(o => o.tier > 1); if (ok) { adjust(s, { stress: 8 }); return 'They came with everything in black bags. You did not sleep, and nobody was happier.'; } for (const n of minors(s)) ensureKid(s, n).custody = 'away'; return 'The tired man read something in the folder, and shook his head. You have them every second year, and in August.'; } },
    { label: 'With their other parent', effect: s => { for (const n of minors(s)) { ensureKid(s, n).custody = 'away'; n.kid.up = clamp(n.kid.up - 6, 0, 100); adjustCloseness(n, -12); } return 'You said that it was better for them. You said it several times.'; } }] },
  { id: 'op_fall', minAge: 25, maxAge: 85, cooldown: 7, weight: 6, cond: s => parents(s).some(n => n.age >= 72 && (n.frail || 0) >= 30), setup: s => { const n = pick(parents(s).filter(x => x.age >= 72 && (x.frail || 0) >= 30)); return { id: n.id, name: n.first, role: roleLabel(n).toLowerCase() }; }, title: 'A fall', text: (s, c) => `Your ${c.role}, ${c.name}, fell in the kitchen, and lay there for a while "having a think".`, choices: [
    { label: 'Go, tonight', effect: (s, c) => { const n = s.people.find(x => x.id === c.id); if (n) { adjustCloseness(n, 14); n.helped = (n.helped || 0) + 1; } adjust(s, { stress: 5, karma: 4 }); return `${c.name} was cross that you had come, and held your hand until one in the morning.`; } },
    { label: 'Send flowers and a carer', effect: (s, c) => { payOrOwe(s.person, 3000); const n = s.people.find(x => x.id === c.id); if (n) n.helped = (n.helped || 0) + 1; return `The flowers are in the good vase. The carer is called Doreen, and stands no nonsense.`; } },
    { label: 'Ring at the weekend', effect: (s, c) => { const n = s.people.find(x => x.id === c.id); if (n) { adjustCloseness(n, -12); n.frail = clamp((n.frail || 0) + 8, 0, 100); } adjust(s, { karma: -5 }); return '"Do not worry about me," said the voice. That was all it said, really.'; } }] }
];
for (const e of CHILD_EVENTS) { EVENTS.push(e); EVENTS_BY_ID[e.id] = e; }
{ const w = CHILD_EVENTS.find(e => e.id === 'k_wedding'); for (const c of w.choices) { const f = c.effect; c.effect = (s, x) => { const n = kidOf(s, x); n.kid.wed = true; return f(s, x); }; } }
ICON_WORDS.unshift([/play with|horse|fort/i, '🪁'], [/this year with|be their parent/i, '🧒'], [/look after them/i, '🫖']);
