/* ============================================================
   SECOND CHANCE - life events
   Each event: { id, minAge, maxAge, weight, once, cooldown,
   cond(s), setup(s) -> ctx, title, text, choices[] }
   title/text/labels may be strings or (s, ctx) => string.
   choice.effect(s, ctx) applies changes and returns result text.
   milestone: true events are only queued by the simulation.
   ============================================================ */

const YEARLY_EVENT_CHANCE = 0.8;

const P = s => s.person;
const ST = s => s.person.stats;

const EVENTS = [
  /* ---------- Milestones (queued by sim) ---------- */
  {
    id: 'hs_graduation', milestone: true,
    title: 'What comes next?',
    text: "You've got your diploma. Everyone keeps asking what you are doing next.",
    choices: [
      { label: 'College or trade school', effect: s => { s.nextPopup = { id: 'college_place', args: [] }; return ''; } },
      { label: 'Start working', effect: s => 'You decided to skip college and get a job. Check the Work tab for openings.' },
      { label: 'Take a gap year', effect: s => { adjust(s, { happiness: 8, stress: -10 }); return 'You took a year to figure things out. It felt good to breathe.'; } }
    ]
  },
  {
    id: 'pick_major', milestone: true,
    title: 'Choose your major',
    text: s => `Your grades: ${gradeLetter(P(s).education.grades)}. Some programs only accept stronger students.`,
    choices: MAJORS.slice(0, 8).map(m => ({
      label: m.minSmarts ? `${m.label} (Smarts ${m.minSmarts}+)` : m.label,
      effect: s => enrollCollege(s, m.id)
    })).concat([{ label: 'Never mind', effect: () => 'You decided college could wait.' }])
  },

  /* ---------- Baby (0-2) ---------- */
  {
    id: 'first_word', minAge: 1, maxAge: 2, once: true,
    title: 'Your first word',
    text: 'Everyone leans in. You open your mouth and say...',
    choices: [
      { label: '"Mama"', effect: s => { adjustCloseness(livingPeople(s, 'mother')[0], 8); return 'Your first word was "Mama." Your mother cried happy tears.'; } },
      { label: '"Dada"', effect: s => { adjustCloseness(livingPeople(s, 'father')[0], 8); return 'Your first word was "Dada." Your father told everyone for a week.'; } },
      { label: '"No!"', effect: s => { adjust(s, { happiness: 3 }); return 'Your first word was "No!" Your parents knew they were in trouble.'; } }
    ]
  },
  {
    id: 'tantrum', minAge: 2, maxAge: 4,
    title: 'Grocery store meltdown',
    text: "You want the candy at the checkout. You aren't getting it.",
    choices: [
      { label: 'Scream louder', effect: s => { parents(s).forEach(n => adjustCloseness(n, -3)); adjust(s, { happiness: chance(0.4) ? 5 : -2 }); return 'You screamed until the whole store stared. Your parents were mortified.'; } },
      { label: 'Calm down', effect: s => { parents(s).forEach(n => adjustCloseness(n, 3)); return 'You calmed yourself down. Your parents were impressed.'; } }
    ]
  },
  {
    id: 'stairs', minAge: 1, maxAge: 2,
    title: 'The forbidden stairs',
    text: 'Someone left the baby gate open.',
    choices: [
      { label: 'Climb them', effect: s => { if (chance(0.4)) { adjust(s, { health: -6 }); return 'You tumbled down a few steps and got a bump on your head.'; } adjust(s, { happiness: 4 }); return 'You made it to the top. Nobody could believe it.'; } },
      { label: 'Crawl away', effect: () => 'You decided the stairs could wait.' }
    ]
  },

  /* ---------- Child (3-12) ---------- */
  {
    id: 'bully', minAge: 6, maxAge: 13,
    title: 'Lunch money',
    text: 'An older kid corners you at recess and demands your lunch money.',
    choices: [
      { label: 'Fight back', effect: s => { if (statCheck(ST(s).fitness, 55, 'fitness')) { adjust(s, { happiness: 6, karma: -1 }); return 'You stood your ground. The bully never bothered you again.'; } adjust(s, { health: -6, happiness: -5 }); return 'You got knocked down and lost your lunch money anyway.'; } },
      { label: 'Tell a teacher', effect: s => { adjust(s, { karma: 2, happiness: -1 }); return 'You told a teacher. The bully got detention, and you got a few dirty looks.'; } },
      { label: 'Hand it over', effect: s => { adjust(s, { happiness: -4 }); return 'You handed over your money. Lunch was a sad apple.'; } }
    ]
  },
  {
    id: 'lost_tooth', minAge: 5, maxAge: 8, once: true,
    title: 'A wiggly tooth',
    text: 'Your front tooth is hanging on by a thread.',
    choices: [
      { label: 'Put it under your pillow', effect: s => { adjust(s, { money: 5, happiness: 4 }); return 'The tooth fairy left you $5.'; } },
      { label: 'Keep it as a trophy', effect: s => { adjust(s, { happiness: 2 }); return 'You kept the tooth in a jar. Your friends were impressed.'; } }
    ]
  },
  {
    id: 'science_fair', minAge: 8, maxAge: 14,
    title: 'Science fair',
    text: "The school science fair is next month.",
    choices: [
      { label: 'Build something ambitious', effect: s => { adjust(s, { stress: 5 }); if (statCheck(ST(s).smarts, 55, 'smarts')) { adjust(s, { smarts: 4, happiness: 6 }); return 'Your volcano-powered robot won first prize!'; } adjust(s, { smarts: 2, happiness: -3 }); return 'Your project collapsed during judging, but you learned a lot.'; } },
      { label: 'Do something simple', effect: s => { adjust(s, { smarts: 2 }); return 'You grew beans under different lights. Solid B work.'; } },
      { label: 'Skip it', effect: s => { adjust(s, { happiness: 2 }); return 'You skipped the science fair and played video games instead.'; } }
    ]
  },
  {
    id: 'puppy', minAge: 5, maxAge: 12, once: true, cond: s => parents(s).length > 0,
    title: 'Can we get a dog?',
    text: "There's a litter of puppies at the shelter. You really, really want one.",
    choices: [
      { label: 'Beg your parents', effect: s => { if (s.familyWealth >= 20000 && chance(0.6)) { P(s).flags.pet = true; adjust(s, { happiness: 12 }); return 'Your parents said yes! You named the puppy Biscuit.'; } adjust(s, { happiness: -4 }); return 'Your parents said no. Maybe when you are older.'; } },
      { label: 'Let it go', effect: s => { parents(s).forEach(n => adjustCloseness(n, 2)); return "You didn't push it. Your parents appreciated that."; } }
    ]
  },
  {
    id: 'found_wallet', minAge: 7, maxAge: 70,
    setup: () => ({ cash: rand(20, 200) }),
    title: 'A wallet on the sidewalk',
    text: (s, c) => `You find a wallet with ${fmtMoney(c.cash)} inside and an ID card.`,
    choices: [
      { label: 'Return it', effect: (s, c) => { adjust(s, { karma: 5 }); if (chance(0.4)) { adjust(s, { money: Math.round(c.cash / 2) }); return `You returned the wallet. The owner insisted you keep ${fmtMoney(Math.round(c.cash / 2))} as thanks.`; } return 'You returned the wallet. The owner was very grateful.'; } },
      { label: 'Keep the cash', effect: (s, c) => { adjust(s, { money: c.cash, karma: -6 }); return `You pocketed ${fmtMoney(c.cash)} and tossed the wallet.`; } }
    ]
  },
  {
    id: 'sleepover', minAge: 7, maxAge: 12,
    title: 'Sleepover invite',
    text: 'A classmate invited you to a sleepover this weekend.',
    choices: [
      { label: 'Go', effect: s => { adjust(s, { happiness: 5 }); if (chance(0.5)) { const f = addPerson(s, 'friend', { age: P(s).age, closeness: 60 }); return `You stayed up way too late. You and ${f.first} became good friends.`; } return 'You stayed up way too late eating candy. Worth it.'; } },
      { label: 'Stay home', effect: () => 'You stayed home and went to bed early.' }
    ]
  },
  {
    id: 'big_test', minAge: 9, maxAge: 17, cond: s => !!P(s).education.enrolled,
    title: 'A big test tomorrow',
    text: "You have a big test tomorrow and you haven't studied.",
    choices: [
      { label: 'Study all night', effect: s => { const e = P(s).education; e.grades = clamp(e.grades + 6, 0, 100); adjust(s, { smarts: 2, stress: 6, health: -1 }); return 'You studied until 3am and aced the test.'; } },
      { label: 'Cheat', effect: s => { const e = P(s).education; if (chance(0.3)) { e.grades = clamp(e.grades - 12, 0, 100); adjust(s, { karma: -5, happiness: -6 }); return 'You got caught cheating. Zero on the test and a call home.'; } e.grades = clamp(e.grades + 5, 0, 100); adjust(s, { karma: -3 }); return 'You copied off your neighbor and got away with it.'; } },
      { label: 'Wing it', effect: s => { const e = P(s).education; const ok = statCheck(ST(s).smarts, 55, 'smarts'); e.grades = clamp(e.grades + (ok ? 3 : -6), 0, 100); return ok ? 'You winged it and somehow passed.' : 'You winged it. It did not go well.'; } }
    ]
  },
  {
    id: 'new_sibling', minAge: 2, maxAge: 12, once: true,
    cond: s => livingPeople(s, 'mother').some(m => m.age < 42),
    title: 'A new baby in the family',
    text: s => `Your parents bring home a new baby.`,
    choices: [
      { label: 'Welcome them', effect: s => { const sib = addPerson(s, 'sibling', { age: 0, last: P(s).last, closeness: 70 }); adjust(s, { happiness: 4 }); return `You welcomed your new baby sibling, ${sib.first}.`; } },
      { label: 'Demand to stay the favorite', effect: s => { const sib = addPerson(s, 'sibling', { age: 0, last: P(s).last, closeness: 40 }); parents(s).forEach(n => adjustCloseness(n, -3)); return `${sib.first} arrived. You were not thrilled about sharing the spotlight.`; } }
    ]
  },
  {
    id: 'broken_window', minAge: 6, maxAge: 13,
    title: 'Crash!',
    text: "Your ball just went through the neighbor's window.",
    choices: [
      { label: 'Confess', effect: s => { adjust(s, { karma: 4 }); parents(s).forEach(n => adjustCloseness(n, 2)); return 'You owned up. The neighbor was annoyed but respected your honesty.'; } },
      { label: 'Run', effect: s => { if (chance(0.5)) { adjust(s, { karma: -4, happiness: -5 }); parents(s).forEach(n => adjustCloseness(n, -5)); return 'You ran, but the neighbor saw you. You were grounded for a month.'; } adjust(s, { karma: -3 }); return 'You ran and nobody ever found out.'; } }
    ]
  },
  {
    id: 'parents_fight', minAge: 8, maxAge: 17, cond: s => livingPeople(s, 'mother').length && livingPeople(s, 'father').length,
    title: 'Raised voices',
    text: 'Your parents are arguing in the kitchen again.',
    choices: [
      { label: 'Side with mom', effect: s => { adjustCloseness(livingPeople(s, 'mother')[0], 5); adjustCloseness(livingPeople(s, 'father')[0], -6); return 'You took your mom\'s side. Dinner was very quiet.'; } },
      { label: 'Side with dad', effect: s => { adjustCloseness(livingPeople(s, 'father')[0], 5); adjustCloseness(livingPeople(s, 'mother')[0], -6); return 'You took your dad\'s side. Your mom went for a long walk.'; } },
      { label: 'Stay out of it', effect: s => { adjust(s, { stress: 4 }); return 'You put on headphones and waited for it to blow over.'; } }
    ]
  },

  /* ---------- Teen (13-17) ---------- */
  {
    id: 'party', minAge: 14, maxAge: 19,
    title: 'House party',
    text: "Someone's parents are out of town and there's a party tonight.",
    choices: [
      { label: 'Go and drink', effect: s => { adjust(s, { happiness: 6, health: -3 }); if (chance(0.3) && parents(s).length) { parents(s).forEach(n => adjustCloseness(n, -8)); return 'The party got busted. Your parents had to pick you up.'; } return 'Best night of the year. Mostly.'; } },
      { label: 'Go but stay sober', effect: s => { adjust(s, { happiness: 3 }); return 'You had fun and drove a few friends home safely.'; } },
      { label: 'Stay home', effect: s => { adjust(s, { smarts: 1 }); return 'You stayed home. You heard all about it on Monday.'; } }
    ]
  },
  {
    id: 'crush', minAge: 13, maxAge: 17, cond: s => !partnerOf(s),
    setup: () => ({ gender: pick(['male', 'female']) }),
    title: 'A crush',
    text: "You can't stop thinking about someone in your class.",
    choices: [
      { label: 'Ask them out', effect: (s, c) => { if (statCheck(ST(s).looks, 50, 'looks')) { const n = addPerson(s, 'partner', { gender: c.gender, age: P(s).age, closeness: 65 }); adjust(s, { happiness: 10 }); return `${n.first} said yes! You're dating.`; } adjust(s, { happiness: -8 }); return 'They said no. Everyone found out by lunch.'; } },
      { label: 'Write an anonymous note', effect: s => { adjust(s, { happiness: 2 }); return 'You slipped a note into their locker. They never figured out who wrote it.'; } },
      { label: 'Keep it to yourself', effect: () => 'You kept your feelings to yourself.' }
    ]
  },
  {
    id: 'driving_test', minAge: 16, maxAge: 17, once: true,
    title: 'Driving test',
    text: "It's the day of your driving test.",
    choices: [
      { label: 'Practice first', effect: s => { P(s).flags.license = true; if (!P(s).licences.includes('car')) P(s).licences.push('car'); adjust(s, { happiness: 6 }); return 'All that practice paid off. You passed!'; } },
      { label: 'Wing it', effect: s => { if (chance(0.5)) { P(s).flags.license = true; if (!P(s).licences.includes('car')) P(s).licences.push('car'); adjust(s, { happiness: 6 }); return 'You passed, barely.'; } adjust(s, { happiness: -5 }); return 'You failed after rolling through a stop sign.'; } }
    ]
  },
  {
    id: 'smoke', minAge: 13, maxAge: 22, once: true,
    title: 'Peer pressure',
    text: 'Some friends offer you a cigarette behind the gym.',
    choices: [
      { label: 'Try it', effect: s => { if (chance(0.5)) { P(s).flags.smoker = true; adjust(s, { happiness: 2, health: -3 }); return 'You tried it. You kind of liked it, which is the problem. You are now a smoker.'; } adjust(s, { health: -1 }); return 'You coughed for five minutes and decided never again.'; } },
      { label: 'Say no', effect: s => { adjust(s, { karma: 2 }); return 'You said no thanks.'; } }
    ]
  },
  {
    id: 'viral', minAge: 13, maxAge: 35,
    title: 'You went viral',
    text: 'A video of you doing something ridiculous is blowing up online.',
    choices: [
      { label: 'Lean into it', effect: s => { adjust(s, { happiness: 6, money: rand(0, 1) ? rand(100, 1500) : 0 }); return 'You leaned in. For two weeks, strangers recognized you.'; } },
      { label: 'Ask for it to be taken down', effect: s => { adjust(s, { stress: 4 }); return 'You got it taken down. The internet moved on.'; } }
    ]
  },
  {
    id: 'summer_job', minAge: 15, maxAge: 17, cond: s => !P(s).job,
    title: 'Summer job',
    text: 'The corner store needs help over the summer.',
    choices: [
      { label: 'Take it', effect: s => { adjust(s, { money: 1800, stress: 3 }); return `You worked all summer and saved ${fmtMoney(1800)}.`; } },
      { label: 'Enjoy your summer', effect: s => { adjust(s, { happiness: 5 }); return 'You spent the summer at the lake.'; } }
    ]
  },

  /* ---------- Adults ---------- */
  {
    id: 'roommate', minAge: 18, maxAge: 35, cond: s => P(s).housing === 'renting',
    title: 'Roommate drama',
    text: 'Your roommate keeps eating your food and having loud guests over.',
    choices: [
      { label: 'Talk it out', effect: s => { adjust(s, { stress: -2 }); return 'You had a calm talk. Things got better.'; } },
      { label: 'Get your own place', effect: s => { adjust(s, { money: -2000, happiness: 4 }); return `You moved into your own place. Moving cost ${fmtMoney(2000)}.`; } },
      { label: 'Ignore it', effect: s => { adjust(s, { stress: 5 }); return 'You kept quiet and quietly seethed.'; } }
    ]
  },
  {
    id: 'wedding_invite', minAge: 20, maxAge: 60,
    title: 'Wedding invitation',
    text: 'An old friend is getting married and invited you.',
    choices: [
      { label: 'Go (gift $300)', effect: s => { adjust(s, { money: -300, happiness: 5 }); return 'You danced all night at the wedding.'; } },
      { label: 'Send regrets', effect: s => { adjust(s, { happiness: -1 }); return 'You skipped it. They were a little hurt.'; } }
    ]
  },
  {
    id: 'stock_tip', minAge: 20, maxAge: 70, cond: s => P(s).money >= 1000,
    setup: s => ({ stake: Math.min(Math.round(P(s).money * 0.25), 20000) }),
    title: 'A hot stock tip',
    text: (s, c) => `A friend swears a little tech company is about to take off. You could put ${fmtMoney(c.stake)} in.`,
    choices: [
      { label: 'Invest', effect: (s, c) => { const r = Math.random(); if (r < 0.45) { adjust(s, { money: -c.stake, happiness: -5 }); return `The company went bust. You lost ${fmtMoney(c.stake)}.`; } const gain = Math.round(c.stake * (r < 0.85 ? 0.5 : 3)); adjust(s, { money: gain, happiness: 6 }); return `It paid off! You made ${fmtMoney(gain)}.`; } },
      { label: 'Pass', effect: () => 'You passed on the tip.' }
    ]
  },
  {
    id: 'car_trouble', minAge: 18, maxAge: 85, cond: s => P(s).flags.license,
    setup: () => ({ cost: rand(400, 1800) }),
    title: 'Car trouble',
    text: (s, c) => `Your car broke down. The mechanic quotes ${fmtMoney(c.cost)}.`,
    choices: [
      { label: 'Fix it', effect: (s, c) => { adjust(s, { money: -c.cost }); return `You paid ${fmtMoney(c.cost)} to get back on the road.`; } },
      { label: 'Take the bus for a while', effect: s => { adjust(s, { stress: 5 }); return 'You took the bus. It added an hour to every day.'; } }
    ]
  },
  {
    id: 'headhunter', minAge: 24, maxAge: 62, cond: s => P(s).job && !P(s).job.partTime,
    title: 'A better offer',
    text: 'A rival company wants to poach you with a 20% raise, but the hours are brutal.',
    choices: [
      { label: 'Take it', effect: s => { const j = P(s).job; j.raise = (j.raise || 1) * 1.2; j.performance = 50; adjust(s, { stress: 8, happiness: 3 }); return `You switched companies. New salary: ${fmtMoney(jobSalary(j))}.`; } },
      { label: 'Stay put', effect: s => { adjust(s, { stress: -2 }); return 'You stayed where you were comfortable.'; } }
    ]
  },
  {
    id: 'credit_thief', minAge: 20, maxAge: 65, cond: s => !!P(s).job,
    title: 'Stolen credit',
    text: 'A coworker presented your work as their own in a big meeting.',
    choices: [
      { label: 'Confront them', effect: s => { adjust(s, { stress: 4 }); if (chance(0.5)) { P(s).job.performance = clamp(P(s).job.performance + 8, 0, 100); return 'You called it out. Your boss noticed who really did the work.'; } return 'It turned into an awkward shouting match.'; } },
      { label: 'Tell your boss privately', effect: s => { P(s).job.performance = clamp(P(s).job.performance + 5, 0, 100); return 'Your boss quietly made sure you got credit.'; } },
      { label: 'Let it go', effect: s => { adjust(s, { happiness: -4 }); return 'You let it go. It still bugs you.'; } }
    ]
  },
  {
    id: 'lottery', minAge: 18, maxAge: 99, cooldown: 3,
    title: 'Lottery fever',
    text: 'The jackpot is huge this week. Everyone at the corner store is buying tickets.',
    choices: [
      { label: 'Buy a ticket ($20)', effect: s => { adjust(s, { money: -20 }); const r = Math.random(); if (r < 0.002) { adjust(s, { money: 2000000, happiness: 30 }); return 'YOU WON THE JACKPOT! $2,000,000!'; } if (r < 0.05) { adjust(s, { money: 500 }); return 'You won $500!'; } return 'Not a single matching number.'; } },
      { label: 'Skip it', effect: () => 'You kept your $20.' }
    ]
  },
  {
    id: 'old_friend', minAge: 25, maxAge: 80,
    title: 'A familiar name',
    text: 'An old school friend messages you out of the blue.',
    choices: [
      { label: 'Meet up', effect: s => { adjust(s, { happiness: 5 }); const f = addPerson(s, 'friend', { age: P(s).age + rand(-1, 1), closeness: 55 }); return `You caught up with ${f.first} over coffee. Like no time had passed.`; } },
      { label: 'Leave them on read', effect: () => 'You never replied.' }
    ]
  },
  {
    id: 'charity', minAge: 18, maxAge: 99, cond: s => P(s).money >= 200,
    setup: s => ({ amount: Math.max(50, Math.min(1000, Math.round(P(s).money * 0.05))) }),
    title: 'A good cause',
    text: (s, c) => `A local shelter is raising money. A ${fmtMoney(c.amount)} donation would help a lot.`,
    choices: [
      { label: 'Donate', effect: (s, c) => { adjust(s, { money: -c.amount, karma: 6, happiness: 3 }); return `You donated ${fmtMoney(c.amount)}.`; } },
      { label: 'Not this time', effect: () => 'You decided not to donate.' }
    ]
  },
  {
    id: 'burnout', minAge: 18, maxAge: 70, cond: s => ST(s).stress >= 65,
    title: 'Running on empty',
    text: "You can't remember the last time you slept well. Something has to give.",
    choices: [
      { label: 'See a therapist ($800)', effect: s => { adjust(s, { money: -800, stress: -25, happiness: 5 }); return 'Therapy helped more than you expected.'; } },
      { label: 'Take a few days off', effect: s => { adjust(s, { stress: -12 }); if (P(s).job) P(s).job.performance = clamp(P(s).job.performance - 5, 0, 100); return 'You took some time off and slept for two days straight.'; } },
      { label: 'Push through', effect: s => { adjust(s, { stress: 6, health: -4 }); return 'You pushed through. Your body is keeping score.'; } }
    ]
  },
  {
    id: 'mugging', minAge: 16, maxAge: 85,
    setup: s => ({ cash: Math.min(Math.max(20, Math.round(P(s).money * 0.02)), 600) }),
    title: 'Mugged',
    text: 'Someone steps out of an alley and demands your wallet.',
    choices: [
      { label: 'Hand it over', effect: (s, c) => { adjust(s, { money: -c.cash, stress: 5 }); return `You handed over ${fmtMoney(c.cash)}. At least you are safe.`; } },
      { label: 'Fight back', effect: (s, c) => { if (statCheck(ST(s).fitness, 60, 'fitness')) { adjust(s, { happiness: 5 }); return 'You fought them off and they ran.'; } adjust(s, { health: -12, money: -c.cash, stress: 8 }); return 'You fought back and ended up in the hospital.'; } }
    ]
  },
  {
    id: 'distant_relative', minAge: 25, maxAge: 90, once: true, weight: 0.3,
    setup: () => ({ amount: rand(5000, 60000) }),
    title: 'A letter from a lawyer',
    text: (s, c) => `A great-aunt you barely knew has passed away and left you ${fmtMoney(c.amount)}.`,
    choices: [
      { label: 'Accept it', effect: (s, c) => { adjust(s, { money: c.amount, happiness: 5 }); return `You inherited ${fmtMoney(c.amount)}.`; } },
      { label: 'Give it to charity', effect: (s, c) => { adjust(s, { karma: 12, happiness: 4 }); return 'You gave the whole inheritance away. The shelter named a room after your great-aunt.'; } }
    ]
  },
  {
    id: 'spontaneous_trip', minAge: 20, maxAge: 75, cond: s => P(s).money >= 1500,
    title: 'Last-minute flight',
    text: 'Flights to the coast are on sale this weekend.',
    choices: [
      { label: 'Go ($1,500)', effect: s => { adjust(s, { money: -1500, happiness: 10, stress: -12 }); return 'You spent a weekend by the ocean. Just what you needed.'; } },
      { label: 'Stay home', effect: () => 'You stayed home and watched travel videos instead.' }
    ]
  },
  {
    id: 'side_hustle', minAge: 19, maxAge: 60, cond: s => P(s).money >= 500,
    title: 'Side hustle idea',
    text: 'You could start selling handmade goods online. It would take $500 to get going.',
    choices: [
      { label: 'Go for it', effect: s => { adjust(s, { money: -500, stress: 3 }); if (statCheck(ST(s).smarts, 50, 'smarts')) { const gain = rand(1500, 8000); adjust(s, { money: gain, happiness: 6 }); return `Your shop took off. You made ${fmtMoney(gain)}.`; } return 'Nobody bought anything. Lesson learned.'; } },
      { label: 'Not now', effect: () => 'You shelved the idea.' }
    ]
  },
  {
    id: 'noisy_neighbors', minAge: 18, maxAge: 99,
    title: 'Noisy neighbors',
    text: 'Your neighbors throw a loud party at 2am on a weeknight.',
    choices: [
      { label: 'Knock politely', effect: s => { if (chance(0.6)) return 'They apologized and turned it down.'; adjust(s, { stress: 3 }); return 'They laughed and turned it up.'; } },
      { label: 'Call in a noise complaint', effect: s => { adjust(s, { karma: -1 }); return 'Someone came by. The party ended and the neighbors glared at you for weeks.'; } },
      { label: 'Put in earplugs', effect: s => { adjust(s, { stress: 2 }); return 'You put in earplugs and stared at the ceiling.'; } }
    ]
  },
  {
    id: 'reunion', minAge: 28, maxAge: 70, cooldown: 10,
    title: 'Class reunion',
    text: 'Your high school reunion is this weekend.',
    choices: [
      { label: 'Go', effect: s => { adjust(s, { happiness: 4 }); if (!partnerOf(s) && chance(0.25)) { const n = addPerson(s, 'partner', { age: Math.max(18, P(s).age), closeness: 60 }); return `You reconnected with ${n.first}, an old classmate. Sparks flew.`; } return 'Everyone looked older. So did you.'; } },
      { label: 'Skip it', effect: () => 'You skipped the reunion.' }
    ]
  },

  /* ---------- Middle age & seniors ---------- */
  {
    id: 'midlife', minAge: 40, maxAge: 55, once: true,
    title: 'Midlife crisis',
    text: 'You woke up and wondered what you have done with your life.',
    choices: [
      { label: 'Buy a sports car ($30,000)', effect: s => { adjust(s, { money: -30000, happiness: 12 }); return 'You bought a bright red convertible. You feel twenty again, sort of.'; } },
      { label: 'Train for a marathon', effect: s => { adjust(s, { fitness: 12, health: 4, happiness: 6 }); return 'You trained for months and finished your first marathon.'; } },
      { label: 'Take a painting class', effect: s => { adjust(s, { happiness: 6, stress: -8 }); return 'You discovered you actually love painting.'; } },
      { label: 'Shrug it off', effect: () => 'You shrugged it off and carried on.' }
    ]
  },
  {
    id: 'chest_pain', minAge: 45, maxAge: 99,
    title: 'Chest pains',
    text: 'You feel a sharp pain in your chest climbing the stairs.',
    choices: [
      { label: 'See a doctor ($500)', effect: s => { adjust(s, { money: -500, health: 6 }); return 'The doctor caught an early warning sign and put you on medication.'; } },
      { label: 'Ignore it', effect: s => { if (chance(0.5)) { adjust(s, { health: -15 }); return 'It got worse. You ended up in the ER.'; } return 'It went away. Probably nothing. Probably.'; } }
    ]
  },
  {
    // Queued by dynasty.js when a grandchild is really born.
    id: 'grandchild', milestone: true, minAge: 30, maxAge: 120,
    setup: s => { const g = livingPeople(s, 'grandchild').slice().sort((a, b) => a.age - b.age)[0]; const c = g && s.people.find(n => n.id === g.parentId); return { childName: c ? c.first : 'Your child' }; },
    title: 'A grandchild!',
    text: (s, c) => `${c.childName} just had a baby. You are a grandparent!`,
    choices: [
      { label: 'Visit right away', effect: (s, c) => { adjust(s, { happiness: 12 }); return `You held your grandchild for the first time. ${c.childName} cried.`; } },
      { label: 'Send a gift ($500)', effect: s => { adjust(s, { money: -500, happiness: 6 }); return 'You sent a gift and a card.'; } }
    ]
  },
  {
    id: 'scam_call', minAge: 55, maxAge: 99, cond: s => P(s).money >= 2000,
    title: 'A frantic phone call',
    text: '"Grandma? Grandpa? It\'s me... I\'m in trouble and I need $2,000 for bail. Please don\'t tell anyone."',
    choices: [
      { label: 'Send the money', effect: s => { adjust(s, { money: -2000, happiness: -6 }); return 'It was a scam. The money is gone.'; } },
      { label: 'Hang up and call family', effect: s => { adjust(s, { smarts: 1 }); return 'You called your family. Everyone was fine. It was a scam.'; } }
    ]
  },
  {
    id: 'garden', minAge: 58, maxAge: 99, once: true,
    title: 'A patch of dirt',
    text: 'There is an empty patch of yard out back.',
    choices: [
      { label: 'Start a garden', effect: s => { P(s).flags.garden = true; adjust(s, { happiness: 6, stress: -6, health: 2 }); return 'You planted tomatoes and herbs. Mornings in the garden became your favorite time.'; } },
      { label: 'Leave it', effect: () => 'You left the yard as it was.' }
    ]
  },
  {
    id: 'layoffs', minAge: 30, maxAge: 66, cond: s => P(s).job && !P(s).job.partTime,
    title: 'Layoffs',
    text: 'Your company is cutting staff. HR offers a buyout to anyone who leaves voluntarily.',
    choices: [
      { label: 'Take the buyout', effect: s => { const pay = Math.round(jobSalary(P(s).job) * 0.5); adjust(s, { money: pay }); P(s).job = null; return `You took a ${fmtMoney(pay)} buyout and left the company.`; } },
      { label: 'Keep your head down', effect: s => { if (P(s).job.performance < 45 && chance(0.5)) { P(s).job = null; adjust(s, { happiness: -12 }); return 'You were laid off anyway.'; } adjust(s, { stress: 4 }); return 'You survived the cuts.'; } }
    ]
  }
];

const EVENTS_BY_ID = Object.fromEntries(EVENTS.map(e => [e.id, e]));

/* ---------------- Engine ---------------- */

function resolveText(v, s, ctx) {
  return typeof v === 'function' ? v(s, ctx) : v;
}

function setPendingEvent(s, id) {
  const def = EVENTS_BY_ID[id];
  if (!def) return;
  const ctx = def.setup ? def.setup(s) : {};
  s.pendingEvent = {
    id,
    ctx,
    title: resolveText(def.title, s, ctx),
    text: resolveText(def.text, s, ctx),
    choices: def.choices
      .map((c, idx) => ({ c, idx }))
      .filter(({ c }) => !c.cond || c.cond(s, ctx))
      .map(({ c, idx }) => ({ idx, label: resolveText(c.label, s, ctx) }))
  };
  s.eventHistory[id] = s.person.age;
}

function eligibleEvents(s) {
  const age = s.person.age;
  return EVENTS.filter(e => {
    if (e.milestone) return false;
    if (age < e.minAge || age > e.maxAge) return false;
    const last = s.eventHistory[e.id];
    if (last !== undefined) {
      if (e.once) return false;
      if (age - last < (e.cooldown || 5)) return false;
    }
    return !e.cond || e.cond(s);
  });
}

function rollYearEvent(s) {
  if (s.pendingEvent) return;
  if (s.eventQueue.length) { setPendingEvent(s, s.eventQueue.shift()); return; }
  const odds = s.person.age < 3 ? 0.5 : YEARLY_EVENT_CHANCE;
  if (!chance(odds)) return;
  const ev = weightedPick(eligibleEvents(s), e => e.weight || 1);
  if (ev) setPendingEvent(s, ev.id);
}

function resolvePendingEvent(s, idx) {
  const pe = s.pendingEvent;
  if (!pe) return null;
  const def = EVENTS_BY_ID[pe.id];
  const choice = def && def.choices[idx];
  if (!choice) return null;
  // If the situation no longer applies (e.g. you lost the job a layoff
  // offer was about), let the moment pass instead of applying it.
  if (def.cond && !def.cond(s)) {
    s.pendingEvent = null;
    return { title: pe.title, text: 'Things changed, and the moment passed.' };
  }
  const result = choice.effect(s, pe.ctx) || '';
  s.pendingEvent = null;
  if (result) log(s, result, 'event');
  // Chained events (e.g. graduation -> pick a major) show right away.
  if (s.eventQueue.length && s.person.alive) setPendingEvent(s, s.eventQueue.shift());
  return { title: pe.title, text: result };
}

/* ---------------- Shared effects ---------------- */

function enrollCollege(s, majorId) {
  const p = s.person;
  const major = MAJORS.find(m => m.id === majorId);
  if (p.education.level === 'none') return "You need a high school diploma or GED before applying to college.";
  if (major.minSmarts && p.stats.smarts < major.minSmarts) {
    return `${major.label} programs turned you down. You need more Smarts (${major.minSmarts}+). You can apply again from the School tab.`;
  }
  p.education.enrolled = 'college';
  p.education.evening = worksFull(s); // nobody loses a job by enrolling
  p.education.major = majorId;
  p.education.collegeYears = 0;
  p.education.grades = clamp(Math.round(p.stats.smarts * 0.8 + 10), 20, 95);
  adjust(s, { happiness: 6 });
  return `You enrolled in college to study ${major.label}.`;
}
