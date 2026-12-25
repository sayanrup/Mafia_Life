/* ============================================================
   SECOND CHANCE - more actions
   Options inside the action categories: Study, Exercise,
   Mind & Wellbeing, Socialise, Self-Care, Chores, Volunteer.
   Each entry follows the ACTIVITIES format in actions.js:
   { id, group, label, desc, minAge, maxAge?, cond?, cost?, prison?, run(s) -> text }
   ============================================================ */

// A random living friend, or null.
function randomFriend(s) {
  const friends = livingPeople(s, 'friend');
  return friends.length ? pick(friends) : null;
}

const MORE_ACTIVITIES = [
  /* ---------- Study ---------- */
  { id: 'library', group: 'Study', label: 'Hit the library', desc: 'Best Smarts gain. Adds stress.', minAge: 8, prison: true,
    run: s => { const e = s.person.education; if (e.enrolled) e.grades = clamp(e.grades + 4, 0, 100); adjust(s, { smarts: rand(1, 4), stress: 3 }); return 'You spent long evenings in the library.'; } },
  { id: 'workshop', group: 'Study', label: 'Creative workshop', desc: 'Art, writing and design. Builds Creative.', minAge: 8,
    run: s => { adjust(s, { creative: rand(2, 5), happiness: 1 }); return `You joined a ${pick(['painting', 'creative writing', 'design', 'pottery', 'film-making'])} workshop.`; } },
  { id: 'online_course', group: 'Study', label: 'Online course', desc: 'Smarts and Creative. $300.', minAge: 13, cost: () => 300,
    run: s => { adjust(s, { smarts: rand(2, 3), creative: rand(1, 2) }); return `You finished an online course in ${pick(['coding', 'economics', 'psychology', 'marketing', 'graphic design'])}.`; } },
  { id: 'language', group: 'Study', label: 'Language class', desc: 'Smarts and happiness. $600.', minAge: 13, cost: () => 600,
    run: s => { const p = s.person; p.flags.languages = (p.flags.languages || 0) + 1; adjust(s, { smarts: rand(3, 5), happiness: 2 }); return `You took a ${pick(['Spanish', 'Japanese', 'French', 'Arabic', 'Portuguese', 'Mandarin'])} class.`; } },

  /* ---------- Exercise ---------- */
  { id: 'playground', group: 'Exercise', label: 'Climb everything in the park', desc: 'Free. Fitness and happiness.', minAge: 3, maxAge: 12,
    run: s => { adjust(s, { fitness: rand(2, 3), happiness: 3 }); return 'You got to the top. Getting down took a grown-up, and a ladder.'; } },
  { id: 'dance', group: 'Exercise', label: 'Dance in the kitchen', desc: 'Free. Happiness, and a little Fitness.', minAge: 3,
    run: s => { adjust(s, { fitness: 1, happiness: 4, stress: -3 }); return 'Somebody was watching from the door. They joined in.'; } },
  { id: 'bike', group: 'Exercise', label: 'Ride your bike', desc: 'Free. Fitness, and somewhere to go.', minAge: 5,
    run: s => { adjust(s, { fitness: rand(2, 3), happiness: 2, health: 1 }); return 'You went right to the edge of the map, and had a sandwich, and came back.'; } },
  { id: 'gym', group: 'Exercise', label: 'Gym membership', desc: 'Heavy weights. Best Fitness gain. $500.', minAge: 14, cost: () => 500,
    run: s => { adjust(s, { fitness: rand(3, 6), health: 2, looks: 1 }); return 'You hit the gym all year.'; } },
  { id: 'run', group: 'Exercise', label: 'Morning runs', desc: 'Free cardio and a mood boost.', minAge: 7,
    run: s => { adjust(s, { fitness: rand(2, 4), happiness: 2, health: 1 }); return 'You ran most mornings.'; } },
  { id: 'climbing', group: 'Exercise', label: 'Rock climbing', desc: 'Fitness and looks. $400.', minAge: 12, cost: () => 400,
    run: s => { adjust(s, { fitness: 3, looks: 2, health: 1 }); return 'You spent weekends at the climbing wall.'; } },
  { id: 'martial_arts', group: 'Exercise', label: 'Martial arts', desc: 'Fitness, discipline and Karma. $600.', minAge: 8, cost: () => 600,
    run: s => { s.person.flags.martialArts = true; adjust(s, { fitness: 3, health: 2, karma: 2 }); return `You trained in ${pick(['karate', 'judo', 'taekwondo', 'Brazilian jiu-jitsu', 'kickboxing'])}.`; } },
  { id: 'swimming', group: 'Exercise', label: 'Swimming', desc: 'Easy on the joints. $300.', minAge: 6, cost: () => 300,
    run: s => { adjust(s, { fitness: rand(2, 4), health: 2, looks: 1 }); return 'You swam laps all year.'; } },
  { id: 'yoga', group: 'Exercise', label: 'Yoga', desc: 'Stress relief and health. $300.', minAge: 13, cost: () => 300,
    run: s => { adjust(s, { stress: -6, health: 2, happiness: 2, fitness: 1 }); return 'You found your balance at yoga.'; } },
  { id: 'team_sport', group: 'Exercise', label: 'Team sport', desc: 'Fitness, fun and maybe a new friend.', minAge: 8, maxAge: 45,
    run: s => { adjust(s, { fitness: 3, happiness: 3 }); if (chance(0.3)) { const f = addPerson(s, 'friend', { age: clamp(s.person.age + rand(-2, 2), 6, 99), closeness: 50 }); return `You played ${pick(['football', 'basketball', 'volleyball', 'cricket'])} and became friends with ${f.first}, a teammate.`; } return `You played ${pick(['football', 'basketball', 'volleyball', 'cricket'])} on a local team.`; } },
  { id: 'boxing', group: 'Exercise', label: 'Boxing class', desc: 'Great stress outlet. $500.', minAge: 14, cost: () => 500,
    run: s => { adjust(s, { fitness: 3, stress: -8 }); return 'You learned to throw a proper punch.'; } },
  { id: 'hiking', group: 'Exercise', label: 'Hiking', desc: 'Free. A mental and physical reset.', minAge: 6,
    run: s => { adjust(s, { stress: -5, health: 2, happiness: 2 }); return 'You hiked the trails outside town.'; } },

  /* ---------- Mind & Wellbeing ---------- */
  { id: 'journal', group: 'Mind & Wellbeing', label: 'Keep a journal', desc: 'Creative and happiness.', minAge: 10, prison: true,
    run: s => { adjust(s, { creative: 2, happiness: 2, stress: -3 }); return 'You wrote in your journal every night.'; } },
  { id: 'rest', group: 'Mind & Wellbeing', label: 'Rest and recover', desc: 'Best when you are sick or worn out.', minAge: 13, prison: true,
    run: s => { adjust(s, { health: rand(3, 6), stress: -4 }); return 'You slowed down and let your body recover.'; } },
  { id: 'therapy', group: 'Mind & Wellbeing', label: 'Therapy', desc: 'Big happiness boost, big stress relief. $800.', minAge: 16, cost: () => 800,
    run: s => { adjust(s, { happiness: 8, stress: -15, karma: 2 }); return 'Weekly therapy sessions helped you work through a lot.'; } },

  /* ---------- Socialise ---------- */
  { id: 'hang_out', group: 'Socialise', label: 'Hang out with friends', desc: 'Happiness, and a closer friendship.', minAge: 6, cond: s => livingPeople(s, 'friend').length > 0,
    run: s => { const f = randomFriend(s); adjustCloseness(f, rand(6, 12)); adjust(s, { happiness: 3 }); return `You spent a lot of time with ${f.first} this year.`; } },
  { id: 'house_party', group: 'Socialise', label: 'Throw a house party', desc: 'Great time or total disaster.', minAge: 13, maxAge: 17,
    run: s => { if (chance(0.6)) { adjust(s, { happiness: 8 }); return 'You threw a legendary party while your parents were away.'; } parents(s).forEach(n => adjustCloseness(n, -6)); adjust(s, { health: -3, stress: 4 }); return 'The party got out of hand. Your parents came home early.'; } },
  { id: 'night_out', group: 'Socialise', label: 'Night out', desc: 'Bars and clubs. Maybe romance. $100.', minAge: 18, cost: () => 100,
    run: s => { adjust(s, { happiness: 5, stress: -3 }); if (!courtBlocker(s) && s.person.prospects.length < MAX_PROSPECTS && chance(0.35)) { const q = newProspect(s, 'at a bar'); s.person.prospects.push(q); return `You met ${q.first} at a bar, and talked until the chairs were on the tables. Look under Love.`; } return 'You had a great night out on the town.'; } },
  { id: 'concert', group: 'Socialise', label: 'Go to a concert', desc: 'Happiness and stress relief. $150.', minAge: 13, cost: () => 150,
    run: s => { adjust(s, { happiness: 6, stress: -4 }); return `You saw ${pick(['a huge pop star', 'a local punk band', 'an orchestra', 'a jazz trio', 'a rap legend'])} live.`; } },
  { id: 'gaming', group: 'Socialise', label: 'Gaming session', desc: 'Fun with friends. A little Smarts.', minAge: 8,
    run: s => { adjust(s, { happiness: 3, smarts: 1 }); const f = randomFriend(s); if (f) adjustCloseness(f, 4); return f ? `You and ${f.first} played games late into the night.` : 'You got really good at a strategy game.'; } },
  { id: 'grow_circle', group: 'Socialise', label: 'Grow your circle', desc: 'Meet new people.', minAge: 12,
    run: s => { if (chance(0.6)) { const f = addPerson(s, 'friend', { age: clamp(s.person.age + rand(-3, 3), 6, 99), closeness: 45 }); adjust(s, { happiness: 2 }); return `You met ${f.first} through friends of friends.`; } return 'You put yourself out there, but nothing stuck.'; } },

  /* ---------- Self-Care ---------- */
  { id: 'spa', group: 'Self-Care', label: 'Spa day', desc: 'Looks, happiness and calm. $300.', minAge: 16, cost: () => 300,
    run: s => { adjust(s, { looks: 2, happiness: 4, stress: -8 }); return 'You treated yourself to a spa day.'; } },
  { id: 'nutrition', group: 'Self-Care', label: 'Nutrition overhaul', desc: 'Health and looks over time. $400.', minAge: 16, cost: () => 400,
    run: s => { adjust(s, { health: 3, looks: 1 }); return 'You cleaned up your diet and cooked at home.'; } },
  { id: 'sleep', group: 'Self-Care', label: 'Fix your sleep', desc: 'Free. Health and less stress.', minAge: 10, prison: true,
    run: s => { adjust(s, { health: 2, stress: -4 }); return 'You started going to bed on time.'; } },

  /* ---------- Chores (pocket money) ---------- */
  { id: 'tidy_room', group: 'Chores', label: 'Tidy your room', desc: 'Small pocket money.', minAge: 4, maxAge: 15, cond: s => parents(s).length > 0,
    run: s => { const m = rand(5, 15); adjust(s, { money: m, karma: 1 }); parents(s).forEach(n => adjustCloseness(n, 1)); return `You kept your room spotless and earned ${fmtMoney(m)}.`; } },
  { id: 'help_dinner', group: 'Chores', label: 'Help with dinner', desc: 'Pocket money and a little Creative.', minAge: 5, maxAge: 15, cond: s => parents(s).length > 0,
    run: s => { const m = rand(5, 20); adjust(s, { money: m, creative: 1 }); parents(s).forEach(n => adjustCloseness(n, 2)); return `You helped cook dinner most nights and earned ${fmtMoney(m)}.`; } },
  { id: 'garden_work', group: 'Chores', label: 'Garden work', desc: 'Pocket money and fresh air.', minAge: 6, maxAge: 15,
    run: s => { const m = rand(10, 30); adjust(s, { money: m, health: 1 }); return `You pulled weeds and mowed lawns for ${fmtMoney(m)}.`; } },
  { id: 'wash_car', group: 'Chores', label: 'Wash cars', desc: 'Better pocket money.', minAge: 7, maxAge: 15,
    run: s => { const m = rand(15, 40); adjust(s, { money: m }); return `You washed cars around the block and made ${fmtMoney(m)}.`; } },
  { id: 'walk_dog', group: 'Chores', label: "Walk the neighbor's dog", desc: 'Money and a happy dog.', minAge: 8, maxAge: 15,
    run: s => { const m = rand(20, 50); adjust(s, { money: m, happiness: 1 }); return `You walked the neighbor's dog every day and earned ${fmtMoney(m)}.`; } },
  { id: 'paper_round', group: 'Chores', label: 'Paper round', desc: 'A regular pocket-money job.', minAge: 10, maxAge: 15,
    run: s => { const m = rand(150, 400); adjust(s, { money: m, stress: 1 }); return `You delivered papers before school and saved ${fmtMoney(m)}.`; } },

  /* ---------- Volunteer ---------- */
  { id: 'vol_hospital', group: 'Volunteer', label: 'Hospital volunteer', desc: 'Karma and happiness.', minAge: 14,
    run: s => { adjust(s, { karma: 5, happiness: 3 }); return 'You volunteered on the children\'s ward.'; } },
  { id: 'vol_cleanup', group: 'Volunteer', label: 'Environmental cleanup', desc: 'Karma and fresh air.', minAge: 10,
    run: s => { adjust(s, { karma: 4, health: 1 }); return 'You helped clean up the river banks.'; } },
  { id: 'vol_tutoring', group: 'Volunteer', label: 'Literacy tutoring', desc: 'Karma and a little Smarts.', minAge: 13,
    run: s => { adjust(s, { karma: 4, smarts: 1 }); return 'You taught kids to read after school.'; } },
  { id: 'vol_shelter', group: 'Volunteer', label: 'Animal shelter', desc: 'Karma and happiness.', minAge: 10,
    run: s => { adjust(s, { karma: 4, happiness: 4 }); return 'You walked and fed dogs at the shelter.'; } },
  { id: 'vol_food_bank', group: 'Volunteer', label: 'Food bank', desc: 'A big Karma boost.', minAge: 12,
    run: s => { adjust(s, { karma: 6 }); return 'You sorted and handed out food at the food bank.'; } }
];

for (const a of MORE_ACTIVITIES) ACTIVITIES.push(a);
