/* ============================================================
   SECOND CHANCE - milestones: 100 in ten groups of ten.
   [id, label, what to do, points, s => how far along (0 to 1)]
   person.miles = { id: age }. Checked every year. The points of what
   you reached are added to the Legacy Score.
   ============================================================ */

const of = (now, need) => clamp(now / need, 0, 1);
const yes = v => (v ? 1 : 0);
const kin = (s, role) => s.people.filter(n => n.role === role);
const near = (s, bond) => s.people.filter(n => n.alive && n.closeness >= bond).length;
const loverYears = s => { const n = partnerOf(s); return n ? n.together || 0 : 0; };
const hustleWorks = (s, k) => s.person.hustles.list.reduce((t, h) => t + h.works.filter(w => k.includes(w.result)).length, 0);
const homesBuilt = s => (s.person.estate ? s.person.estate.built : []).concat(s.person.oldBuilt || []).reduce((t, b) => t + b.homes, 0);
const hobbyLevels = s => Object.values(s.person.hobbies.levels);
const workYears = s => Object.values(s.person.careerYears || {}).reduce((t, v) => t + v, 0);

const MILESTONES = {
  Family: ['👪', [
    ['kid1', 'Somebody\'s parent', 'Have a child.', 10, s => of(kin(s, 'child').length, 1)],
    ['kid3', 'A full table', 'Have three children.', 20, s => of(kin(s, 'child').length, 3)],
    ['kid5', 'A minibus', 'Have five children.', 40, s => of(kin(s, 'child').length, 5)],
    ['gkid1', 'Somebody\'s grandparent', 'Have a grandchild.', 20, s => of(kin(s, 'grandchild').length, 1)],
    ['gkid4', 'Small shoes in the hall', 'Have four grandchildren.', 40, s => of(kin(s, 'grandchild').length, 4)],
    ['kidslove', 'They ring on Sundays', 'Two or more grown children, all close to you at 70.', 40, s => { const k = kin(s, 'child').filter(n => n.alive && n.age >= 18); return k.length < 2 ? 0 : of(Math.min(...k.map(n => n.closeness)), 70); }],
    ['parents50', 'Still somebody\'s child', 'Turn 50 with a living parent.', 20, s => (parents(s).length ? of(s.person.age, 50) : 0)],
    ['sib90', 'Same roof, once', 'A bond of 90 with a brother or sister.', 20, s => of(Math.max(0, ...kin(s, 'sibling').filter(n => n.alive).map(n => n.closeness)), 90)],
    ['gen2', 'The second verse', 'Live as the second generation.', 20, s => of(s.generation, 2)],
    ['gen5', 'An old name', 'Live as the fifth generation.', 100, s => of(s.generation, 5)]]],
  Love: ['❤️', [
    ['love1', 'Not just friends', 'Be with somebody.', 5, s => yes(partnerOf(s))],
    ['wed', 'Two signatures', 'Get married.', 15, s => yes(kin(s, 'spouse').length)],
    ['tog10', 'Ten years', 'Stay with one person for 10 years.', 20, s => of(loverYears(s), 10)],
    ['tog25', 'Silver', 'Stay with one person for 25 years.', 40, s => of(loverYears(s), 25)],
    ['tog50', 'Gold', 'Stay with one person for 50 years.', 100, s => of(loverYears(s), 50)],
    ['trust', 'Knows your password', 'Trust of 90 with your partner.', 20, s => { const n = partnerOf(s); return n ? of(n.trust || 0, 90) : 0; }],
    ['spark', 'Still doing that', 'Passion of 80 after 10 years together.', 30, s => { const n = partnerOf(s); return n && loverYears(s) >= 10 ? of(n.passion || 0, 80) : 0; }],
    ['bond95', 'Half of you', 'A bond of 95 with your partner.', 25, s => { const n = partnerOf(s); return n ? of(n.closeness, 95) : 0; }],
    ['exok', 'No hard feelings', 'A bond of 50 with somebody you used to love.', 10, s => of(Math.max(0, ...kin(s, 'ex').filter(n => n.alive).map(n => n.closeness)), 50)],
    ['wed70', 'Two chairs by a window', 'Be married at 70.', 30, s => (kin(s, 'spouse').some(n => n.alive) ? of(s.person.age, 70) : 0)]]],
  People: ['🧑‍🤝‍🧑', [
    ['fr1', 'Somebody to sit with', 'Make a friend.', 5, s => of(kin(s, 'friend').length, 1)],
    ['fr5', 'A round of drinks', 'Have five friends.', 15, s => of(kin(s, 'friend').filter(n => n.alive).length, 5)],
    ['fr10', 'A surprise party', 'Have ten friends.', 40, s => of(kin(s, 'friend').filter(n => n.alive).length, 10)],
    ['fr90', 'Would help you move', 'A bond of 90 with a friend.', 15, s => of(Math.max(0, ...kin(s, 'friend').filter(n => n.alive).map(n => n.closeness)), 90)],
    ['close6', 'Never alone at Christmas', 'Six people at a bond of 70.', 25, s => of(near(s, 70), 6)],
    ['close12', 'You need a bigger table', 'Twelve people at a bond of 70.', 60, s => of(near(s, 70), 12)],
    ['oldfr', 'Remembers everything', 'A close friend who is over 70.', 20, s => yes(kin(s, 'friend').some(n => n.alive && n.age >= 70 && n.closeness >= 60))],
    ['pop', 'Picked first', 'Popularity of 85 at school.', 10, s => of(s.person.school ? s.person.school.popularity : 0, 85)],
    ['karma80', 'Holds the door', 'Karma of 80.', 15, s => of(s.person.stats.karma, 80)],
    ['karma98', 'They named a bench', 'Karma of 98.', 60, s => of(s.person.stats.karma, 98)]]],
  Learning: ['🎓', [
    ['gradeA', 'On the fridge', 'Get your grades to 85.', 5, s => of(s.person.education.grades, 85)],
    ['grade97', 'The teacher checked twice', 'Get your grades to 97.', 15, s => of(s.person.education.grades, 97)],
    ['deg', 'A silly hat', 'Finish college.', 15, s => yes(s.person.education.level === 'college')],
    ['degA', 'With honours', 'Finish college with 85 or better.', 25, s => (s.person.education.level === 'college' ? of(s.person.education.degreeGrade || 0, 85) : 0)],
    ['quad', 'Ivy', 'Finish at Old Quad University.', 40, s => yes(s.person.education.level === 'college' && s.person.education.place === 'oldquad')],
    ['post', 'And then some more', 'Finish a postgraduate course.', 25, s => of((s.person.education.postgrad || []).length, 1)],
    ['doc', 'Not that kind of doctor', 'Earn a doctorate.', 40, s => yes((s.person.education.postgrad || []).includes('doctorate'))],
    ['cert3', 'A drawer of certificates', 'Hold three certificates.', 15, s => of((s.person.education.certs || []).length, 3)],
    ['sm85', 'Finishes the crossword', 'Smarts of 85.', 15, s => of(s.person.stats.smarts, 85)],
    ['sm99', 'Writes the crossword', 'Smarts of 99.', 50, s => of(s.person.stats.smarts, 99)]]],
  Work: ['💼', [
    ['job1', 'A desk, or a broom', 'Work for a year.', 5, s => of(workYears(s), 1)],
    ['prom1', 'A better chair', 'Be promoted.', 10, s => of(s.person.bestLevel || 0, 1)],
    ['prom3', 'People stop talking when you come in', 'Reach the fourth level of a career.', 25, s => of(s.person.bestLevel || 0, 3)],
    ['top', 'Nobody above you', 'Reach the top of a career.', 60, s => of(s.person.bestLevel || 0, 5)],
    ['two', 'A second start', 'Work in two careers.', 10, s => of(Object.keys(s.person.careerYears || {}).length, 2)],
    ['five', 'Interesting at parties', 'Work in five careers.', 30, s => of(Object.keys(s.person.careerYears || {}).length, 5)],
    ['yrs30', 'Thirty years of Mondays', 'Work for 30 years.', 25, s => of(workYears(s), 30)],
    ['pay100', 'Six figures', 'Earn $100,000 a year.', 15, s => (s.person.job ? of(jobSalary(s.person.job), 100000) : 0)],
    ['pay400', 'An embarrassing number', 'Earn $400,000 a year.', 50, s => (s.person.job ? of(jobSalary(s.person.job), 400000) : 0)],
    ['pens', 'The good biscuits', 'Retire on $50,000 a year.', 25, s => (s.person.retired ? of(s.person.pension, 50000) : 0)]]],
  Money: ['💰', [
    ['nw10', 'A cushion', 'Be worth $10,000.', 5, s => of(netWorth(s), 10000)],
    ['nw100', 'A proper cushion', 'Be worth $100,000.', 10, s => of(netWorth(s), 100000)],
    ['nw1m', 'A sofa', 'Be worth $1 million.', 30, s => of(netWorth(s), 1000000)],
    ['nw10m', 'A house to put it in', 'Be worth $10 million.', 60, s => of(netWorth(s), 10000000)],
    ['nw100m', 'Needs its own accountant', 'Be worth $100 million.', 100, s => of(netWorth(s), 100000000)],
    ['cred', 'The bank stands up', 'A credit score of 820.', 15, s => (s.person.age >= 18 ? of(s.person.bank.credit - 300, 520) : 0)],
    ['save', 'For a rainy decade', 'Have $250,000 in savings.', 15, s => of(s.person.bank.savings, 250000)],
    ['clear', 'The last payment', 'Pay off a mortgage.', 20, s => yes(s.person.propertyMarks.includes('clear'))],
    ['homes5', 'Keys on a big ring', 'Own five properties.', 25, s => of(s.person.homes.length, 5)],
    ['trust1', 'For later', 'Put $100,000 into a family trust.', 25, s => of(s.person.trust ? s.person.trust.money : 0, 85000)]]],
  Building: ['🏗️', [
    ['biz1', 'Open', 'Start a business.', 10, s => of(s.person.biz.length, 1)],
    ['biz5', 'There is a queue', 'Grow a business to level 5.', 30, s => of(Math.max(0, ...s.person.biz.map(b => b.level)), 5)],
    ['biz3', 'A small empire', 'Own three businesses at once.', 25, s => of(s.person.biz.length, 3)],
    ['corp', 'The big table', 'Control a company.', 40, s => of(controlled(s).length, 1)],
    ['hit', 'You are on the radio', 'Have a hit in any hustle.', 25, s => of(hustleWorks(s, ['hit', 'smash']), 1)],
    ['smash', 'You are on every radio', 'Have a sensation in any hustle.', 60, s => of(hustleWorks(s, ['smash']), 1)],
    ['works10', 'A shelf of your own', 'Finish ten works.', 25, s => of(s.person.hustles.list.reduce((t, h) => t + h.works.length, 0), 10)],
    ['dev1', 'It was a field', 'Finish a housing development.', 30, s => of(homesBuilt(s), 1)],
    ['dev500', 'Somebody\'s street', 'Build 500 homes.', 70, s => of(homesBuilt(s), 500)],
    ['office', 'Your face on a poster', 'Win an election.', 40, s => yes(s.person.hustles.list.some(h => h.office >= 0))]]],
  Health: ['🩺', [
    ['age60', 'Sixty', 'Live to 60.', 10, s => of(s.person.age, 60)],
    ['age80', 'Eighty', 'Live to 80.', 25, s => of(s.person.age, 80)],
    ['age90', 'Ninety', 'Live to 90.', 40, s => of(s.person.age, 90)],
    ['age100', 'A letter from the president', 'Live to 100.', 100, s => of(s.person.age, 100)],
    ['fit90', 'Takes the stairs', 'Fitness of 90.', 20, s => of(s.person.stats.fitness, 90)],
    ['fit70', 'Still takes the stairs', 'Fitness of 60 at 70.', 30, s => (s.person.stats.fitness >= 60 ? of(s.person.age, 70) : 0)],
    ['calm', 'Somehow calm', 'Stress under 10 after 40.', 15, s => (s.person.age >= 40 ? yes(s.person.stats.stress < 10) : 0)],
    ['joy', 'It was a good year', 'Happiness of 98.', 15, s => of(s.person.stats.happiness, 98)],
    ['look', 'Turns heads', 'Looks of 92.', 15, s => of(s.person.stats.looks, 92)],
    ['well', 'Nothing to report', 'Turn 65 with health of 80.', 25, s => (s.person.stats.health >= 80 ? of(s.person.age, 65) : 0)]]],
  Making: ['🎨', [
    ['hob1', 'Something for the evenings', 'Take up a hobby.', 5, s => of(hobbyLevels(s).length, 1)],
    ['hob5', 'People ask you about it', 'Reach level 5 in a hobby.', 20, s => of(Math.max(0, ...hobbyLevels(s)), 5)],
    ['hob10', 'People pay to watch', 'Reach level 10 in a hobby.', 40, s => of(Math.max(0, ...hobbyLevels(s)), 10)],
    ['hob3', 'Three cupboards of equipment', 'Level 5 in three hobbies.', 50, s => of(hobbyLevels(s).filter(l => l >= 5).length, 3)],
    ['cr70', 'An eye for it', 'Creative of 70.', 10, s => of(s.person.stats.creative, 70)],
    ['cr95', 'Sees colours twice', 'Creative of 95.', 40, s => of(s.person.stats.creative, 95)],
    ['club3', 'Never home before six', 'Be in two school clubs at once.', 10, s => of(s.person.school ? s.person.school.clubs.length : 0, 2)],
    ['journ', 'Dear me', 'Write 300 letters in your journal.', 10, s => of((s.journal || '').length, 300)],
    ['memo', 'Chapter one', 'Earn 25 points from legacy actions.', 15, s => of(s.person.legacyBonus || 0, 25)],
    ['goal', 'What you said at sixteen', 'Reach your life goal.', 50, s => yes(s.person.goal && s.person.goal.done)]]],
  Streets: ['🕶️', [
    ['st30', 'Knows a shortcut', 'Street Smarts of 30.', 10, s => of(s.person.stats.crime, 30)],
    ['st85', 'Knows everyone\'s shortcut', 'Street Smarts of 85.', 40, s => of(s.person.stats.crime, 85)],
    ['career', 'In the life', 'Start a criminal career.', 10, s => yes(s.person.crime.career)],
    ['dirty', 'Under the floorboards', 'Hold $250,000 of dirty cash.', 30, s => of(dirtyCash(s), 250000)],
    ['heat90', 'They know your car', 'Heat of 90, and still free.', 20, s => (s.person.prison ? 0 : of(s.person.law.heat, 90))],
    ['time', 'A long year', 'Come out of prison.', 10, s => yes(s.person.prisonYears > 0 && !s.person.prison)],
    ['time10', 'They kept your room', 'Spend ten years inside.', 20, s => of(s.person.prisonYears || 0, 10)],
    ['victory', 'The whole city', 'Take over every district.', 100, s => yes(s.person.crime.victoryLogged)],
    ['clean70', 'Not so much as a ticket', 'Turn 70 with a clean record.', 25, s => (s.person.crime.record === 0 ? of(s.person.age, 70) : 0)],
    ['straight', 'Out', 'Leave a criminal career, and stay out until 60.', 40, s => (s.person.crime.state && !s.person.crime.career ? of(s.person.age, 60) : 0)]]]
};
const MILESTONE_LIST = Object.entries(MILESTONES).flatMap(([group, [icon, list]]) => list.map(m => ({ id: m[0], label: m[1], desc: m[2], pts: m[3], far: m[4], group, icon })));

function milestonePoints(s) { return MILESTONE_LIST.reduce((t, m) => t + (s.person.miles[m.id] !== undefined ? m.pts : 0), 0); }
function checkMilestones(s) {
  const p = s.person;
  if (p.age < 5) return;
  const got = MILESTONE_LIST.filter(m => p.miles[m.id] === undefined && m.far(s) >= 1);
  for (const m of got) {
    p.miles[m.id] = p.age;
    // Only the big ones stop the music.
    log(s, `Milestone: ${m.label}. ${m.desc.replace(/\.$/, '')}, +${m.pts}.`, m.pts >= 40 ? 'milestone' : 'info');
  }
}
registerSystem({
  id: 'milestones', order: 95,
  init(s) { s.person.miles = {}; },
  migrate(s) { s.person.miles = s.person.miles || {}; },
  heir(oldS, ns) { ns.person.miles = {}; },
  year: checkMilestones
});

registerPopup('miles', (s, group) => {
  const list = MILESTONE_LIST.filter(m => m.group === group);
  if (!list.length) return null;
  const rows = list.map(m => {
    const at = s.person.miles[m.id];
    const f = at !== undefined ? 1 : clamp(m.far(s), 0, 0.99);
    return `<div class="mile ${at !== undefined ? 'got' : ''}"><div class="person-top"><span class="item-title">${at !== undefined ? '✓ ' : ''}${m.label}</span><b>+${m.pts}</b></div><div class="small muted">${m.desc}${at !== undefined ? ` Reached at ${at}.` : ''}</div>${at === undefined ? `<span class="meter" style="display:block;margin-top:5px"><i style="width:${Math.round(f * 100)}%"></i></span>` : ''}</div>`;
  }).join('');
  return { title: group, icon: MILESTONES[group][0], text: `${list.filter(m => s.person.miles[m.id] !== undefined).length} of ${list.length} reached.`, html: rows };
});
function renderMilestones() {
  const p = G.person;
  const done = MILESTONE_LIST.filter(m => p.miles[m.id] !== undefined).length;
  const close = MILESTONE_LIST.filter(m => p.miles[m.id] === undefined).map(m => [m, m.far(G)]).filter(x => x[1] >= 0.45 && x[1] < 1).sort((a, b) => b[1] - a[1]).slice(0, 3);
  return `<div class="card"><h2>Milestones: ${done} of ${MILESTONE_LIST.length}, ${milestonePoints(G)} points</h2>
    ${close.length ? `<div class="small muted">Nearly there</div>${close.map(([m, f]) => `<div class="mile"><div class="person-top"><span>${px(m.icon)} ${m.label}</span><b>${Math.round(f * 100)}%</b></div><div class="small muted">${m.desc}</div></div>`).join('')}` : ''}
    <div class="tiles" style="margin-top:12px">${Object.entries(MILESTONES).map(([g, [icon, list]]) => `<button class="tile" ${actAttr('popup_open', 'miles', g)}>${px(icon, 'lg')}${g}<small>${list.filter(m => p.miles[m[0]] !== undefined).length}/${list.length}</small></button>`).join('')}</div></div>`;
}
