/* ============================================================
   SECOND CHANCE - one Career screen, evening work, and changing jobs

   CAREER_TAB: now | full | part | hustle (a screen setting, not saved)
   person.gigs   = [{ id, years, pay }]     at most one, beside a job or studies
   person.offers = [{ kind, careerId, employer, level, raise, hours, stress, shaky }]
   Experience carries: carryLevel() says at what level somebody with your
   past would be hired, in your own field or one close to it.
   ============================================================ */

/* ---------------- What your past is worth ---------------- */

const FIELD_KIN = {
  service: ['kitchen', 'office', 'property'], kitchen: ['service'], trades: ['engineering', 'property'], office: ['finance', 'service', 'property', 'media', 'tech', 'public'], tech: ['engineering', 'science', 'finance', 'office', 'gaming'], health: ['science', 'education', 'public'], public: ['office', 'law', 'education', 'service'],
  law: ['public', 'finance', 'office'], education: ['public', 'science', 'office', 'media'], science: ['health', 'engineering', 'education', 'tech'], creative: ['media', 'office'], media: ['creative', 'office', 'public'], finance: ['office', 'property', 'tech'], engineering: ['tech', 'trades', 'science', 'property', 'office'], property: ['office', 'finance', 'trades', 'service'], aviation: ['service', 'engineering', 'public'], gaming: ['media', 'tech', 'creative']
};
// Uniforms, wards and courts do not care what you were somewhere else.
const NO_CARRY = ['doctor', 'nurse', 'dentist', 'vet', 'pharmacist', 'paramedic', 'therapist', 'pilot', 'police', 'firefighter', 'soldier', 'prison', 'lawyer', 'lecturer', 'diplomat', 'banker', 'trader', 'executive', 'esports', 'artist', 'musician', 'photographer', 'writer'];
function pastLevels(s) {
  const p = s.person;
  const m = Object.assign({}, p.peak || {});
  if (p.job && !p.job.partTime) m[p.job.careerId] = Math.max(m[p.job.careerId] || 0, p.job.level);
  return m;
}
function carryLevel(s, c) {
  if (NO_CARRY.includes(c.id)) return { level: 0, from: null };
  let best = { level: 0, from: null };
  for (const [id, lv] of Object.entries(pastLevels(s))) {
    const q = CAREERS_BY_ID[id];
    if (!q || lv < 1 || id === c.id) continue;
    const near = q.field === c.field || (lv >= 2 && (FIELD_KIN[q.field] || []).includes(c.field));
    const v = Math.min(lv, 4);
    if (near && v > best.level) best = { level: v, from: q.name.toLowerCase() };
  }
  return best;
}
// The level people expect of you now: your job, or the best you have been.
function standingLevel(s) { const p = s.person; return p.job && !p.job.partTime ? p.job.level : Math.max(0, ...Object.values(p.peak || {})); }
function usualPay(s) {
  const p = s.person;
  if (p.job && !p.job.partTime) return CAREERS_BY_ID[p.job.careerId].salary[p.job.level];
  return Math.max(0, ...Object.entries(p.peak || {}).map(([id, lv]) => (CAREERS_BY_ID[id] ? CAREERS_BY_ID[id].salary[lv] : 0)));
}
// Would this be a step down?
function worthIt(s, c) {
  const lv = standingLevel(s);
  if (lv < 1) return true;
  const st = startLevel(s, c).level;
  return st >= lv || c.salary[st] >= usualPay(s) * 0.95;
}

/* ---------------- Evenings and weekends ---------------- */

// [name, icon, line, from age, a year before tax, hours, stress, effects a year, needs [stat, n]]
const GIGS = {
  paper: ['Paper round', '🗞️', 'Eleven streets, before breakfast. One of them has a goose.', 12, 1900, 5, 0, { fitness: 1 }], sitter: ['Babysitting', '🍼', 'They will be asleep by seven. They will not be asleep by seven.', 13, 2600, 6, 1, { karma: 1 }], dogs: ['Walking dogs', '🐕', 'Six leads, one of you.', 13, 3400, 8, -1, { fitness: 1, happiness: 1 }],
  shelves: ['Stacking shelves at night', '🥫', 'Just you, and nine thousand tins.', 16, 7800, 14, 1, {}], tutor: ['Tutoring', '📐', 'He says that he understands. He does not understand.', 16, 8600, 8, 1, { smarts: 1, karma: 1 }, ['smarts', 55]], bar: ['Bar work', '🍺', 'You learn to hear one person in a crowd.', 18, 9600, 14, 2, { happiness: 1 }],
  rides: ['Driving people home', '🚕', 'They tell you everything, and then they get out.', 21, 11500, 15, 1, {}], riders: ['Delivering food by bicycle', '🚲', 'It is always the top floor.', 16, 8200, 14, 1, { fitness: 2 }], fix: ['Fixing things for neighbours', '🔧', 'A drawer. A door. A marriage, once.', 18, 8800, 9, 0, { karma: 1 }, ['smarts', 40]],
  model: ['Life model', '🪑', 'You sit extremely still. You keep your coat on, in this class.', 18, 5200, 5, -1, { looks: 1 }, ['looks', 50]], typing: ['Typing up interviews', '⌨️', 'At home, in your socks.', 16, 7000, 10, 1, { smarts: 1 }, ['smarts', 45]], choirboy: ['Weddings, with a keyboard', '🎹', 'You have played that song four hundred times.', 16, 7600, 7, 0, { creative: 1 }, ['creative', 50]]
};
const MAX_GIGS = 1;
function gigBlock(s, id) {
  const p = s.person;
  const g = GIGS[id];
  return p.prison ? 'Not from in here.' : p.age < g[3] ? `From age ${g[3]}.` : (p.gigs || []).some(x => x.id === id) ? 'You do this.' : (p.gigs || []).length >= MAX_GIGS ? 'One part-time job at a time. Stop the other one first.' : g[8] && p.stats[g[8][0]] < g[8][1] ? `Needs ${cap(g[8][0])} ${g[8][1]}. You have ${Math.round(p.stats[g[8][0]])}.` : id === 'rides' && !(p.licences || []).includes('car') ? 'Needs a driving licence.' : null;
}
const gigPay = s => (s.person.gigs || []).reduce((t, g) => t + g.pay, 0);
registerAct('gig_start', (s, id) => { if (!GIGS[id] || gigBlock(s, id)) return null; const g = GIGS[id]; s.person.gigs.push({ id, years: 0, pay: g[4] }); log(s, `You took on evening work: ${g[0].toLowerCase()}.`, 'career'); return { ok: true, title: g[0], text: `${fmtMoney(g[4])} a year, for about ${g[5]} hours a week. ${g[2]}` }; });
registerAct('gig_stop', (s, id) => { const g = GIGS[id]; if (!g || !s.person.gigs.some(x => x.id === id)) return null; s.person.gigs = s.person.gigs.filter(x => x.id !== id); return { ok: true, title: g[0], text: 'You had your evenings back. For a week you did not know where to put them.' }; });
FLOW_HOOKS.push(s => (gigPay(s) ? [['Evening work', Math.round(gigPay(s) * 0.88)]] : []));

/* ---------------- Looking for something better ---------------- */

const TOP_RAISE = 1.8;
const HUNTS = {
  quiet: ['Look around, quietly', '🔎', 'Lunch hours, and a second telephone.', 0, 3, 0.12, -12], open: ['Tell everybody', '📣', 'You will hear from more people. So will your boss.', 0, 4, 1, -9], agent: ['Pay a recruiter', '📇', 'She calls you "candidate". She is very good.', 1500, 4, 0.05, -12]
};
const OFFER_KINDS = {
  same: ['The same job, for more', '💵'], up: ['A step up', '🪜'], field: ['Something different', '🧭'], calm: ['Four days a week', '🌿'], risky: ['A very new company', '🎢']
};
function huntBase(s) {
  const p = s.person;
  if (p.job && !p.job.partTime) return { c: CAREERS_BY_ID[p.job.careerId], level: p.job.level, raise: p.job.raise || 1, perf: p.job.performance };
  const best = Object.entries(p.peak || {}).filter(([id]) => CAREERS_BY_ID[id] && !jobBlockers(s, CAREERS_BY_ID[id]).length).sort((a, b) => b[1] - a[1])[0];
  return best ? { c: CAREERS_BY_ID[best[0]], level: best[1], raise: 1, perf: 55 } : null;
}
const offerPay = o => Math.round(CAREERS_BY_ID[o.careerId].salary[o.level] * o.raise * (o.hours === 'four' ? 0.92 : 1));
function newOffer(s, kind) {
  const b = huntBase(s);
  if (!b) return null;
  const now = b.c.salary[b.level] * b.raise;
  const old = s.person.job ? s.person.job.employer : null;
  const place = c => pick(EMPLOYERS[c.field].filter(x => x !== old).concat(EMPLOYERS[c.field].length < 2 ? ['somebody new'] : []));
  const o = { kind, careerId: b.c.id, employer: place(b.c), level: b.level, raise: Math.min(TOP_RAISE, b.raise * 1.2), hours: 'office', stress: 20, shaky: false };
  if (kind === 'same' && o.raise < b.raise * 1.05) return null;
  if (kind === 'up') {
    if (b.level >= 5 || b.perf < (b.level === 4 ? 74 : b.level === 3 ? 62 : 45)) return null;
    o.level++; o.raise = clamp(now * 1.12 / b.c.salary[o.level], 1, TOP_RAISE); o.stress = 15;
  }
  if (kind === 'field') {
    const l = CAREERS.filter(c => c.id !== b.c.id && !jobBlockers(s, c).length && startLevel(s, c).level >= b.level && b.level >= 1 && c.salary[startLevel(s, c).level] >= b.c.salary[b.level] * 0.8);
    if (!l.length) return null;
    const c = pick(l);
    Object.assign(o, { careerId: c.id, employer: place(c), level: startLevel(s, c).level, stress: 10 });
    o.raise = clamp(now * 1.08 / c.salary[o.level], 1, TOP_RAISE);
  }
  if (kind === 'calm') { o.hours = 'four'; o.raise = b.raise; o.stress = -15; }
  if (kind === 'risky') { o.raise = Math.min(TOP_RAISE, b.raise * 1.35); if (o.raise < b.raise * 1.1) return null; o.stress = 20; o.shaky = true; o.employer = pick(['three people in a kitchen', 'a company called Yes', 'somebody\'s nephew', 'Zebra Tomorrow']); }
  return o;
}
function findOffers(s, n, sure) {
  const b = huntBase(s);
  if (!b) return [];
  const odds = clamp(0.12 + b.perf / 260 + economyOf(s).score / 300 + (sure ? 0.18 : 0) - (s.person.job && s.person.job.years < 1 ? 0.25 : 0) - s.person.crime.record * 0.08, 0.1, 0.95);
  const kinds = ['same', 'up', 'field', 'calm', 'risky'].sort(() => Math.random() - 0.5).sort((a, c) => (sure ? (['same', 'up'].includes(c) - ['same', 'up'].includes(a)) : 0));
  const out = [];
  for (const k of kinds) if (out.length < n && chance(odds)) { const o = newOffer(s, k); if (o) out.push(o); }
  return out;
}
function huntBlock(s, k) {
  const p = s.person;
  const h = HUNTS[k];
  return p.prison ? 'Not from in here.' : p.retired ? 'You are retired.' : isPro(s) ? 'You have a contract, in sport.' : p.education.enrolled && !p.education.evening ? 'Finish your studies first.' : !huntBase(s) ? 'Get a first full-time job. Then they will come to you.' : usedThisYear(s, 'hunt_' + k) ? 'Done this year.' : p.money < h[3] ? `Needs ${fmtMoney(h[3])}.` : null;
}
registerAct('hunt', (s, k) => {
  const h = HUNTS[k];
  if (!h || huntBlock(s, k)) return null;
  markUsed(s, 'hunt_' + k);
  s.person.money -= h[3];
  const l = findOffers(s, h[4], k === 'agent');
  s.person.offers = (s.person.offers || []).concat(l).slice(-6);
  let seen = '';
  if (s.person.job && !s.person.job.partTime && chance(h[5])) { s.person.job.bond = clamp(s.person.job.bond + h[6], 0, 100); seen = ' Your boss has heard. Your boss has said nothing, twice.'; }
  if (!l.length) { adjust(s, { stress: 3 }); return { ok: false, title: 'Nothing yet', text: `Four interviews, nine coffees, and "we will be in touch".${seen}` }; }
  log(s, `You looked for something better, and had ${l.length} offer${l.length > 1 ? 's' : ''}.`, 'career');
  return { ok: true, title: `${l.length} offer${l.length > 1 ? 's' : ''}`, text: `${l.map(o => `${CAREERS_BY_ID[o.careerId].ladder[o.level]} at ${o.employer}, ${fmtMoney(offerPay(o))}`).join('. ')}. They will wait until the end of the year.${seen}` };
});
registerPopup('offer', (s, i) => {
  const o = (s.person.offers || [])[i];
  if (!o) return null;
  const j = s.person.job;
  const c = CAREERS_BY_ID[o.careerId];
  const diff = j && !j.partTime ? Math.round((offerPay(o) / jobSalary(j) - 1) * 100) : null;
  return { title: `${c.ladder[o.level]}`, icon: OFFER_KINDS[o.kind][1], text: `${cap(o.employer)}. ${OFFER_KINDS[o.kind][0]}.`, html: kvRow('Pay', `${fmtMoney(offerPay(o))} a year`) + (diff !== null ? kvRow('Against now', `${diff >= 0 ? '+' : ''}${diff}%`) : '') + kvRow('Stress', `${o.stress > 0 ? '+' : ''}${o.stress}`) + (o.shaky ? '<p class="small debt">It may not be there in a year.</p>' : '') + '<div style="height:8px"></div>', options: [
    { label: 'Take it', icon: '🤝', act: 'offer_take', args: [i] }, ...(j && !j.partTime ? [{ label: 'Show it to your boss', icon: '📄', desc: 'They may pay you to stay. They may hold the door.', act: 'offer_show', args: [i], locked: usedThisYear(s, 'offer_show') ? 'You have done that this year.' : diff < 5 ? 'It is not enough to frighten anybody.' : null }] : []), { label: 'Turn it down', icon: '✋', act: 'offer_no', args: [i] }], close: 'Think about it' };
});
registerAct('offer_take', (s, i) => {
  const p = s.person;
  const o = (p.offers || [])[i];
  if (!o || p.prison || p.retired || isPro(s) || (p.education.enrolled && !p.education.evening)) return null;
  const c = CAREERS_BY_ID[o.careerId];
  if (p.job) endJob(s, 'left for something better');
  p.job = freshJob(c, { level: o.level, raise: o.raise, employer: o.employer, hours: o.hours, performance: o.kind === 'up' ? 48 : 55 });
  if (o.shaky) p.job.shaky = true;
  ensurePlace(s);
  p.offers = [];
  if (!s.nextPopup) s.nextPopup = { id: 'first_week', args: [] };
  adjust(s, { stress: o.stress, happiness: 6 });
  log(s, `You changed jobs: ${jobTitle(p.job)} at ${o.employer}, on ${fmtMoney(jobSalary(p.job))} a year.`, o.kind === 'up' ? 'milestone' : 'career');
  return { ok: true, title: jobTitle(p.job), text: pick(['You carried a plant out of one door, and in at another.', 'On the last day they gave you a card. Somebody had signed it "Good luck, Brian".', 'There was a new chair. It goes up, and down, and very nearly round.']) };
});
registerAct('offer_no', (s, i) => { if (!(s.person.offers || [])[i]) return null; s.person.offers.splice(i, 1); return { ok: true, text: '"If you ever change your mind," they said. They have already rung somebody else.' }; });
registerAct('offer_show', (s, i) => {
  const j = s.person.job;
  const o = (s.person.offers || [])[i];
  if (!o || !j || j.partTime || usedThisYear(s, 'offer_show') || offerPay(o) < jobSalary(j) * 1.05) return null;
  markUsed(s, 'offer_show');
  if (chance(clamp(0.12 + j.bond / 200 + j.performance / 320, 0.1, 0.8))) { const now = j.raise || 1; const to = Math.min(TOP_RAISE, now * (1 + Math.min(0.18, (offerPay(o) / jobSalary(j) - 1) * 0.8))); const up = Math.round((to / now - 1) * 100); if (up < 1) return { ok: false, title: 'A long look', text: '"You are at the top of what we can pay," said your boss, and it was true.' }; j.raise = to; j.bond = clamp(j.bond - 4, 0, 100); s.person.offers.splice(i, 1); return { ok: true, title: `+${up}%, to stay`, text: 'Your boss read it twice, and went out, and came back with a different number.' }; }
  j.bond = clamp(j.bond - 14, 0, 100);
  return { ok: false, title: 'A long look', text: '"I think you should take it," said your boss, and held the door.' };
});

registerSystem({
  id: 'jobhunt', order: 24,
  init(s) { s.person.gigs = []; s.person.offers = []; }, migrate(s) { const p = s.person; p.gigs = (p.gigs || []).filter(g => GIGS[g.id]); p.offers = p.offers || []; }, heir(oldS, ns) { ns.person.gigs = []; ns.person.offers = []; },
  year(s) {
    const p = s.person;
    p.offers = [];
    if (p.prison) { p.gigs = []; return; }
    for (const g of p.gigs) { const d = GIGS[g.id]; g.years++; p.money += Math.round(g.pay * 0.88); g.pay = Math.round(g.pay * 1.03); adjust(s, Object.assign({ stress: d[6] }, d[7])); }
    const j = p.job;
    if (j && j.shaky && !j.partTime) { if (chance(0.25)) { loseJob(s, `There is a bicycle shop where ${j.employer} used to be. Nobody rang you.`, 'the company closed'); return; } if (j.years >= 3) j.shaky = false; }
    // Good people are sometimes telephoned.
    if (j && !j.partTime && !p.retired && !isPro(s) && !(p.education.enrolled && !p.education.evening) && j.years >= 2 && j.performance >= 60 && chance(0.14)) { const o = newOffer(s, pick(['same', 'up', 'up', 'field'])); if (o) { p.offers = [o]; log(s, `Somebody rang you at work, and asked if you were happy. ${cap(o.employer)} would like you as ${CAREERS_BY_ID[o.careerId].ladder[o.level].toLowerCase()} (Work, Jobs and hustles).`, 'career'); } }
  }
});

/* ---------------- Gaming ---------------- */

W('gaming', 'The patch', 'They have changed the game overnight. The thing that you are best at does not work any more.', ['Learn it again, from nothing', 'smarts', { progress: 13, output: 9, burn: 6 }, 'By Thursday you had found something worse. Worse for them.', { output: -8, stress: 6 }, 'By Thursday everybody else had found it.'], ['Complain, at length, in public', null, { happiness: 3, boss: -5 }, 'Nine thousand people agreed. It is still in the game.']);
W('gaming', 'Your wrist', 'It clicks. It has a rhythm now. The new boy is moving his chair closer.', ['Rest it, and say so', null, { health: 3, burn: -12, output: -4 }, 'The doctor plays as well. She told you what you are doing wrong. It was not the wrist.'], ['Tape', 'fitness', { output: 10, boss: 6 }, 'You played nine hours with a hand like a parcel.', { health: -7, output: -6 }, 'It stopped clicking. It stopped everything.']);
W('gaming', 'Forty thousand people', 'It is a stadium. It is a real one. They are holding up signs with your name on. It is spelt with a 7.', ['Look up', 'happiness', { progress: 15, happiness: 7 }, 'You looked up once. It was enough to win on.', { output: -8, stress: 7 }, 'You looked up. When you looked down again it was over.'], ['Keep your headphones on', null, { output: 7, stress: 2 }, 'You won, and did not find out how loud it was until you saw it on the news.']);
W('gaming', 'Somebody is cheating', 'It is not on their side. It is on yours.', ['Say so', null, { karma: 8, boss: -8 }, 'You were all sent home. A year later a boy asked you to sign his mouse, and said that was why.'], ['Speak to him, alone', 'looks', { karma: 4, boss: 5, progress: 6 }, 'He cried. He was good without it. Nobody had told him.', { boss: -6 }, 'He told everybody that you were jealous.']);
W('gaming', 'Your mother has come', 'She has never understood what it is. She has brought sandwiches, and a cushion, and is sitting in row two.', ['Explain it to her', null, { happiness: 6 }, '"So the blue ones are bad," she said. Nobody has ever explained it better.'], ['Win it for her', 'creative', { progress: 14, happiness: 8 }, 'She stood up at the wrong moment, cheering. So everybody stood up.', { happiness: 2, output: -4 }, 'You lost. She said that the other boy had looked hungry, so it was fair.']);

/* ---------------- The screen ---------------- */

let CAREER_TAB = null;
const CAREER_TABS = [['now', 'My work', '💼'], ['full', 'Full time', '🏢'], ['part', 'Part time', '🌙'], ['hustle', 'Hustles', '🚀']];
function uiCareerTab(k) { CAREER_TAB = k; TAB = 'career'; render(); const x = document.querySelector('.sheet-scroll'); if (x) x.scrollTop = 0; }
function careerTabNow() { const p = G.person; return TAB === 'hustles' ? 'hustle' : CAREER_TAB || (p.job || p.age < 16 || p.retired || p.prison ? 'now' : 'full'); }
function renderCareer() {
  const p = G.person;
  const k = careerTabNow();
  if (p.prison && k !== 'hustle') return renderMyWork();
  const chips = `<div class="chips career-tabs">${CAREER_TABS.map(t => `<button class="chip ${t[0] === k ? 'on' : ''}" onclick="uiCareerTab('${t[0]}')">${px(t[2])}${t[1]}</button>`).join('')}</div>`;
  return chips + (k === 'now' ? renderMyWork() : k === 'full' ? renderFullTime() : k === 'part' ? renderPartTime() : p.age >= 13 ? renderHustles() : '<div class="card"><h2>Hustles</h2><p class="muted">🔒 From age 13. Take up a free hobby until then: it gives you a head start.</p></div>');
}
function renderAlsoDoing() {
  const p = G.person;
  const rows = p.gigs.map(g => kvRow(GIGS[g.id][0], `${fmtMoney(g.pay)} a year`)).concat(p.hustles.list.map(h => kvRow(HUSTLES_BY_ID[h.id].name, h.paused ? 'On hold' : `${fmtMoney(h.last || 0)} last year`)));
  return rows.length ? `<div class="card"><h2>You also do</h2>${rows.join('')}${kvRow('Your week', `<span class="${weekHours(G) > 60 ? 'debt' : ''}">${weekHours(G)} of 60 hours</span>`)}</div>` : '';
}
function renderOffers() {
  const l = G.person.offers || [];
  return l.length ? `<div class="card"><h2>Offers: ${l.length}</h2><p class="small muted">They end with the year.</p><div class="opts">${l.map((o, i) => optionButton({ label: `${CAREERS_BY_ID[o.careerId].ladder[o.level]}, ${esc(cap(o.employer))}`, icon: OFFER_KINDS[o.kind][1], desc: OFFER_KINDS[o.kind][0], fx: [[`${fmtMoney(offerPay(o))}`], [`Stress ${o.stress > 0 ? '+' : ''}${o.stress}`, o.stress > 0 ? 'down' : '']], act: 'popup_open', args: ['offer', i] })).join('')}</div></div>` : '';
}
function renderFullTime() {
  const p = G.person;
  if (p.age < 15) return '<div class="card"><h2>Full time</h2><p class="muted">🔒 From age 16. Your grades decide a good deal of it.</p></div>';
  if (p.retired) return '<div class="card"><h2>Full time</h2><p class="muted">You are retired. See My work for what comes after.</p></div>';
  return `${renderOffers()}<div class="card"><h2>${p.job && !p.job.partTime ? 'Find something better' : 'Look for work'}</h2><p class="small muted">Changing jobs usually means about 20% more pay, and 20 more stress.</p><div class="opts">${Object.entries(HUNTS).map(([k, h]) => optionButton({ label: h[0], icon: h[1], desc: h[2], fx: h[3] ? [[fmtMoney(h[3]), 'cost']] : [], act: 'hunt', args: [k], locked: huntBlock(G, k) })).join('')}</div></div>${p.age < 18 ? '<div class="card"><h2>Job board</h2><p class="muted">Until 18 the jobs are part time. They are on the next tab.</p></div>' : renderJobBoard()}`;
}
function renderPartTime() {
  const p = G.person;
  const mine = p.gigs.length ? `<div class="card"><h2>Your evenings</h2>${p.gigs.map(g => `<div class="item"><div class="item-info"><div class="item-title">${GIGS[g.id][0]}</div><div class="muted small">${fmtMoney(g.pay)} a year, ${GIGS[g.id][5]} hours a week</div></div>${actBtn('Stop', 'gig_stop', [g.id])}</div>`).join('')}</div>` : '';
  return `${mine}<div class="card"><h2>Evenings and weekends</h2><p class="small muted">Beside a full-time job or a contract, a hustle, or school. One at a time.</p>${kvRow('Your week', `<span class="${weekHours(G) > 60 ? 'debt' : ''}">${weekHours(G)} of 60 hours</span>`)}<div class="opts" style="margin-top:10px">${Object.entries(GIGS).filter(([id]) => !p.gigs.some(g => g.id === id)).map(([id, g]) => optionButton({ label: g[0], icon: g[1], desc: g[2], fx: [[`${fmtMoney(g[4])} a year`], [`${g[5]} hours`]], act: 'gig_start', args: [id], locked: gigBlock(G, id) })).join('')}</div></div>${p.age >= 15 && p.age < 18 ? renderJobBoard() : ''}`;
}
