/* ============================================================
   SECOND CHANCE - specialisms: the inside of a career
   Some careers have their own card on the Career screen: a choice of
   direction, meters that drift, and three moves a year.

   spec(id, { careers, title, choose: { title, options }, meters, actions, year })
     option : [id, label, desc, pay multiplier]
     meter  : [id, label, start, yearly drift, inverse]
     action : [id, label, desc, check, good, goodText, bad, badText]
       check: null (always works), a stat, or a meter id
       good/bad: { meters, stats, output, progress, boss, money, heat }
   job.skill = { meterId: 0-100 }, job.spec = option id, job.wins, job.losses
   ============================================================ */

const SPECIALISMS = [];
const SPEC_MOVES = 3;
function spec(id, def) { SPECIALISMS.push(Object.assign({ id }, def)); }
function specOf(job) { return job ? SPECIALISMS.find(x => x.careers.includes(job.careerId)) || null : null; }
function specPay(job) {
  const d = specOf(job);
  const o = d && d.choose && d.choose.options.find(x => x[0] === job.spec);
  return o ? o[3] : 1;
}

spec('law', { careers: ['lawyer', 'paralegal'], title: 'Your practice',
  choose: { title: 'Choose your practice area', options: [
    ['criminal', 'Criminal', 'Defend people accused of crimes.', 0.8], ['family', 'Family', 'Divorces and custody.', 0.85], ['civil', 'Civil disputes', 'Arguments between people or companies.', 1],
    ['property', 'Property', 'Buying and selling homes. Low stress.', 1], ['ip', 'Ideas and patents', 'Protect inventions and brands.', 1.2], ['corporate', 'Corporate deals', 'High pay and very long hours.', 1.45]] },
  meters: [['advocacy', 'Advocacy', 20, -1], ['drafting', 'Drafting', 20, -1], ['clients', 'Clients', 15, -2], ['name', 'Reputation', 40, -1]],
  actions: [
    ['case', 'Take a big case', 'If you win, your name grows.', 'advocacy', { advocacy: 6, name: 8, output: 8, progress: 8, win: 1 }, 'The jury was out for eleven minutes. You counted.', { advocacy: 4, name: -4, stress: 5, win: -1 }, 'You lost. Your client thanked you, which was worse.'],
    ['study', 'Study the law', 'Improve your knowledge.', null, { advocacy: 4, drafting: 6, smarts: 1 }, 'You found a ruling from 1954 that nobody else had opened since 1955.'],
    ['network', 'Meet possible clients', 'New clients come from people you know.', 'looks', { clients: 10, boss: 4 }, 'You left with four cards and one real conversation.', { clients: 2, stress: 3 }, 'You talked for an hour to a man who sold printers.'],
    ['probono', 'Take a case for free', 'Help somebody who cannot pay.', 'advocacy', { karma: 8, name: 7, advocacy: 4, win: 1 }, 'She kept her home. She sends you a cake every June.', { karma: 7, advocacy: 3, win: -1 }, 'You lost, and she held your hand on the steps.'],
    ['publish', 'Write an article', 'Builds your name among lawyers.', 'drafting', { name: 10, drafting: 4 }, 'A judge quoted it. You bought the newspaper twice.', { drafting: 3 }, 'It was read by both of its editors.']] });

spec('police', { careers: ['police'], title: 'The job',
  choose: { title: 'Choose your unit', options: [['patrol', 'Patrol', 'Walk the streets and help people.', 1], ['detective', 'Detectives', 'Solve serious crimes.', 1.12], ['narcotics', 'Narcotics', 'Drug crime. Dangerous.', 1.15], ['traffic', 'Traffic', 'Road safety. Calmer work.', 0.98], ['fraud', 'Fraud', 'Money crimes, mostly at a desk.', 1.1]] },
  meters: [['casework', 'Casework', 20, -1], ['trust', 'Street trust', 45, -1], ['squad', 'Squad', 50, -2], ['trauma', 'What stays with you', 5, 4, true]],
  actions: [
    ['shift', 'Work a dangerous shift', 'More results, more risk.', 'fitness', { casework: 5, squad: 6, output: 7, trauma: 4 }, 'You talked a man down from a bridge with a story about soup.', { health: -7, trauma: 9, squad: 4 }, 'It went wrong on a staircase. You were lucky, they said.'],
    ['investigate', 'Work on a case', 'Solving it helps your career.', 'casework', { casework: 8, progress: 12, win: 1 }, 'It was the brother. It was in the receipts all along.', { casework: 4, stress: 4, win: -1 }, 'It went cold. You kept the photo in your desk.'],
    ['community', 'Walk the neighbourhood', 'People learn to trust you.', null, { trust: 10, karma: 4 }, 'A shopkeeper told you something she had never told a uniform.'],
    ['envelope', 'Take a bribe', 'Extra money. It is a crime.', 'crime', { money: 9000, crime: 5, karma: -8, heat: 8, trust: -6 }, 'You were somewhere else. It was that easy.', { crime: 2, karma: -8, heat: 25, boss: -20 }, 'The man with the envelope worked for Internal Affairs.'],
    ['talk', 'Talk to a counsellor', 'Lowers stress from the job.', null, { trauma: -22, stress: -8, happiness: 3 }, 'You said it out loud. The room did not fall down.']],
  year: (s, j) => { if (j.skill.trauma > 60) { adjust(s, { stress: 6, happiness: -5 }); return 'You wake at four most nights now.'; } } });

spec('tech', { careers: ['programmer', 'webdev', 'datasci', 'security', 'gamedev', 'itsupport'], title: 'The codebase',
  choose: { title: 'Choose a direction', options: [['product', 'Product', 'Build what customers use.', 1], ['platform', 'Platform', 'Keep the systems running.', 1.08], ['ai', 'Machine learning', 'Artificial intelligence. Best paid.', 1.22], ['startup', 'Small company', 'Less pay, more freedom.', 0.88]] },
  meters: [['velocity', 'Speed', 45, -2], ['quality', 'Quality', 45, -2], ['debt', 'Technical debt', 20, 6, true], ['open', 'Open source name', 5, -1]],
  actions: [
    ['ship', 'Release it quickly', 'Fast results, more errors.', 'velocity', { velocity: 6, debt: 9, output: 10, progress: 8, win: 1 }, 'It went out on a Friday, and nothing happened, which is the best that can happen.', { debt: 8, stress: 7, win: -1 }, 'It went out on a Friday. You came in on Saturday.'],
    ['refactor', 'Fix old code', 'Better quality, little praise.', null, { debt: -18, quality: 8, output: 2 }, 'You deleted nine thousand lines. It felt like opening a window.'],
    ['sideproject', 'Build a public project', 'Do it in your free time, under your own name.', 'smarts', { open: 14, smarts: 2, creative: 2 }, 'Strangers in four countries depend on it now. One of them is rude.', { open: 3, stress: 4 }, 'It has one star. It is yours.'],
    ['mentor', 'Teach a junior', 'Slow now, better for the team later.', null, { quality: 5, boss: 5, karma: 3, progress: 5 }, 'They fixed a bug you had been stepping around for a year.'],
    ['equity', 'Sell your company shares', 'Get their value in cash today.', 'open', { money: 15000 }, 'Somebody bought the company, and so, a little, you.', { money: 400 }, 'They were worth a nice dinner.']],
  year: (s, j) => { if (j.skill.debt > 75) { j.performance = clamp(j.performance - 8, 0, 100); return 'Everything you touch at work breaks something else.'; } } });

spec('medicine', { careers: ['doctor', 'nurse', 'paramedic', 'vet', 'dentist', 'therapist', 'pharmacist'], title: 'The ward',
  choose: { title: 'Choose where you work', options: [['general', 'General practice', 'Treat all kinds of patients.', 1], ['emergency', 'Emergency', 'Urgent cases. Very busy.', 1.08], ['surgery', 'Surgery', 'Operations. High pay, high pressure.', 1.35], ['children', 'Children', 'Look after young patients.', 1], ['private', 'Private clinic', 'Rich patients and higher pay.', 1.3]] },
  meters: [['skill', 'Clinical skill', 25, -1], ['bedside', 'Bedside manner', 40, -1], ['research', 'Research', 5, -1], ['fatigue', 'Fatigue', 20, 8, true]],
  actions: [
    ['hard', 'Take a difficult case', 'Great if it goes well. It needs skill.', 'skill', { skill: 7, output: 8, progress: 10, happiness: 5, win: 1 }, 'They walked out on their own. They waved at the wrong window.', { skill: 5, happiness: -9, stress: 8, win: -1 }, 'You did everything right. You went and sat in the stairwell.'],
    ['sit', 'Spend time with a patient', 'Patients trust you more.', null, { bedside: 10, karma: 5, fatigue: 2 }, 'He told you about his boat. In the morning the bed was made.'],
    ['nights', 'Work night shifts', 'Extra pay, more tiredness.', null, { money: 6000, fatigue: 16, skill: 4, boss: 6 }, 'At four in the morning the whole hospital breathes together.'],
    ['trial', 'Join a research study', 'Slow work that builds your name.', 'smarts', { research: 14, progress: 6 }, 'Your name is ninth of eleven on a paper that changed a dose.', { research: 3 }, 'It proved that it did not work, which is also an answer.'],
    ['rest', 'Take proper time off', 'Lowers stress.', null, { fatigue: -30, stress: -10, happiness: 4 }, 'You slept for eleven hours and woke up a person.']],
  year: (s, j) => { if (j.skill.fatigue > 75) { adjust(s, { health: -4 }); if (chance(0.3)) { j.bond = clamp(j.bond - 12, 0, 100); return 'Tired, you wrote down the wrong dose. A nurse caught it.'; } } } });

spec('finance', { careers: ['analyst', 'banker', 'trader', 'accountant', 'teller'], title: 'The desk',
  choose: { title: 'Choose your desk', options: [['clients', 'Clients', 'Look after customers and their money.', 1], ['deals', 'Deals', 'Help companies to buy and sell each other.', 1.2], ['markets', 'Markets', 'Buy and sell shares. Fast and stressful.', 1.25], ['risk', 'Risk', 'Prevent losses. Calmer work.', 0.95]] },
  meters: [['book', 'Track record', 35, -2], ['clients', 'Client list', 20, -2], ['nerve', 'Nerve', 40, 0], ['limit', 'Risk you are carrying', 20, 5, true]],
  actions: [
    ['deal', 'Close a big deal', 'A bonus if it works.', 'book', { book: 9, progress: 12, money: 12000, stress: 6, win: 1 }, 'It closed at ten past three in the morning. Somebody cried, professionally.', { book: -6, stress: 9, win: -1 }, 'It died in the last meeting over a comma.'],
    ['bet', 'Make a risky investment', 'You can win or lose a lot.', 'nerve', { money: 25000, limit: 18, nerve: 5, win: 1 }, 'You were right, early and alone. The bonus had a comma in it.', { limit: 24, boss: -14, stress: 12, win: -1 }, 'You were right eventually. They do not pay for eventually.'],
    ['court', 'Look after a client', 'Clients trust you and stay.', 'looks', { clients: 10, boss: 3 }, 'They moved the whole account because you remembered the dog.', { clients: 2 }, 'You called the husband by the first husband\'s name.'],
    ['unwind', 'Lower your risk', 'Safer, but you earn less.', null, { limit: -25, stress: -5 }, 'You closed three positions and slept for the first time since March.'],
    ['tip', 'Trade on secret information', 'Easy profit. It is a crime.', 'crime', { money: 60000, crime: 5, karma: -8, heat: 12 }, 'It went up on Thursday, as you had heard it would.', { heat: 35, karma: -8, stress: 14, boss: -25 }, 'Somebody else was reading the same messages: a regulator.']],
  year: (s, j) => { if (j.skill.limit > 70 && chance(0.4)) { j.performance = clamp(j.performance - 22, 0, 100); j.bond = clamp(j.bond - 10, 0, 100); return 'The market turned on what you were holding. It was a long, silent afternoon.'; } } });

spec('teaching', { careers: ['teacher', 'assistant', 'lecturer'], title: 'Your class',
  meters: [['control', 'The room', 40, -2], ['results', 'Results', 45, -2], ['inspire', 'Spark', 35, -2]],
  actions: [
    ['lesson', 'Try a new way to teach', 'Pupils may love it, or it may fail.', 'creative', { inspire: 10, happiness: 4, output: 6, win: 1 }, 'They did not hear the bell.', { control: -6, stress: 5 }, 'There is still paint on the ceiling.'],
    ['drill', 'Practise for the exam', 'Better results, less fun.', null, { results: 10, inspire: -4, progress: 6 }, 'The results went up. So did the sighing.'],
    ['difficult', 'Help a difficult pupil', 'Slow, and it can change a life.', 'control', { karma: 7, control: 7, inspire: 5, win: 1 }, 'Years later they told you it was the day you did not shout.', { stress: 5, control: -3 }, 'They walked out. You left the door open.'],
    ['trip', 'Run a school trip', 'Pupils remember it.', null, { inspire: 7, stress: 7, boss: 6 }, 'You came back with forty-one. It took an hour to work out why.']] });

spec('trades', { careers: ['electrician', 'plumber', 'carpenter', 'mechanic', 'builder', 'welder', 'gardener', 'surveyor', 'engineer', 'civileng', 'aerospace', 'architect'], title: 'Your work',
  choose: { title: 'Choose your kind of work', options: [['homes', 'Homes', 'Work in people\'s houses.', 1], ['sites', 'Big sites', 'Large building projects. Better pay.', 1.12], ['repairs', 'Repairs', 'Fix what is broken.', 1.05], ['craft', 'Fine work', 'Careful, beautiful work. Slower.', 0.95]] },
  meters: [['craft', 'Craft', 30, -1], ['wordmouth', 'Word of mouth', 25, -2], ['wear', 'Wear and tear', 10, 3, true]],
  actions: [
    ['bigjob', 'Take a big job', 'Good money if it goes well.', 'craft', { craft: 6, money: 5000, output: 8, progress: 9, win: 1 }, 'You drove past it on Sundays for years, slowly.', { craft: 4, money: -1500, wordmouth: -8, win: -1 }, 'You did it twice, and were paid for it once.'],
    ['perfect', 'Do careful work', 'Takes longer and builds your name.', null, { craft: 8, wordmouth: 7 }, 'Nobody will ever see the back of it. You know.'],
    ['cashjob', 'Work at weekends for cash', 'Extra money without tax. Not legal.', null, { money: 3500, wear: 8, heat: 2 }, 'You were paid in an envelope and a jar of chutney.'],
    ['apprentice', 'Train an apprentice', 'Pass on what you know.', null, { karma: 4, boss: 6, wear: -6, progress: 5 }, 'They hold the torch exactly where you want it now.']],
  year: (s, j) => { if (j.skill.wear > 65) { adjust(s, { health: -3, fitness: -2 }); return 'Your knees have started forecasting the weather.'; } } });

spec('kitchen', { careers: ['cook', 'baker', 'waiter', 'barista', 'hotel'], title: 'The kitchen',
  meters: [['palate', 'Palate', 30, -1], ['pace', 'Pace', 40, -2], ['heatk', 'Pressure', 30, 5, true]],
  actions: [
    ['special', 'Add your own dish', 'Show what you can do.', 'palate', { palate: 7, creative: 3, output: 9, progress: 10, win: 1 }, 'It sold out by eight. Someone asked who made it.', { palate: 4, happiness: -4, win: -1 }, 'It came back, mostly.'],
    ['rush', 'Lead the busiest shift', 'Hard work that people notice.', 'pace', { pace: 8, output: 8, boss: 6, heatk: 8 }, 'It was a dance, and nobody fell over.', { heatk: 14, stress: 7, health: -2 }, 'Table nine is still waiting.'],
    ['eat', 'Eat at a better restaurant', 'Learn from good cooks.', null, { palate: 8, money: -180, happiness: 4 }, 'You wrote "burnt butter??" on your arm.'],
    ['calm', 'Keep the kitchen calm', 'No shouting. The team works better.', null, { heatk: -25, stress: -5, boss: 2 }, 'People began to sing. It was awful. It was lovely.']] });

spec('service', { careers: ['soldier', 'firefighter', 'prison', 'guard'], title: 'Your unit',
  meters: [['drill', 'Training', 35, -2], ['unit', 'The people beside you', 45, -2], ['medals', 'Commendations', 0, 0], ['scars', 'What it cost', 5, 3, true]],
  actions: [
    ['callout', 'Lead a dangerous mission', 'Earns respect, with real risk.', 'drill', { unit: 9, medals: 10, output: 9, progress: 10, scars: 5, win: 1 }, 'You came out carrying more than you went in with. They made you stand still for a photograph.', { health: -12, scars: 14, unit: 7, win: -1 }, 'You do not remember the ambulance. You remember the ceiling.'],
    ['train', 'Train hard', 'Become fitter and better prepared.', null, { drill: 10, fitness: 3 }, 'You can do it blindfolded. You have done it blindfolded.'],
    ['bond', 'Support your team', 'They trust you more.', null, { unit: 10, karma: 3, happiness: 3 }, 'You drove six hours to stand at the back of a wedding.'],
    ['tour', 'Volunteer to serve abroad', 'Away for a year. Good for your career.', 'fitness', { money: 14000, medals: 6, progress: 14, scars: 9, stress: 7 }, 'You came home brown and quiet, and slept on the floor for a week.', { health: -10, scars: 16, money: 14000 }, 'You came home early, by air, lying down.']],
  year: (s, j) => { if (j.skill.scars > 60) { adjust(s, { stress: 5, happiness: -4 }); return 'Fireworks are not for you any more.'; } } });

spec('studio', { careers: ['artist', 'musician', 'writer', 'photographer', 'designer', 'filmcrew', 'journalist', 'presenter', 'marketer', 'events'], title: 'Your work',
  choose: { title: 'Choose who you work for', options: [['self', 'Yourself', 'Freedom, but less money.', 0.9], ['agency', 'An agency', 'Work for many clients. Steady pay.', 1.1], ['press', 'The press', 'Work for newspapers. Tight deadlines.', 1], ['stars', 'Famous people', 'Well-paid work for celebrities.', 1.25]] },
  meters: [['craft', 'Craft', 30, -1], ['buzz', 'Buzz', 15, -4], ['block', 'The blank page', 15, 5, true]],
  actions: [
    ['piece', 'Make your best work', 'Takes time and builds your name.', 'craft', { craft: 6, buzz: 9, creative: 2, output: 9, progress: 8, win: 1 }, 'Someone put it on a wall in a city you have never visited.', { block: 10, happiness: -4, win: -1 }, 'You put it in the cupboard with its face to the wall.'],
    ['commission', 'Take a dull paid job', 'Money, but nothing to be proud of.', null, { money: 4000, block: 5, output: 5 }, 'It was for a bathroom company. You gave the taps a certain sadness.'],
    ['party', 'Go to an exhibition', 'Meet people who can help you.', 'looks', { buzz: 11, stress: 2 }, 'You said one funny thing to the right person.', { happiness: -2 }, 'You talked to the coat rack attendant, who was the best person there.'],
    ['walk', 'Rest and find ideas', 'Lowers stress and brings inspiration.', null, { block: -22, stress: -6, creative: 1 }, 'On day four, by the canal, it arrived.']],
  year: (s, j) => { if (j.skill.block > 70) { j.performance = clamp(j.performance - 9, 0, 100); return 'Nothing has come for months. You have cleaned everything.'; } } });

spec('sales', { careers: ['retail', 'callcentre', 'hairdresser', 'sales', 'realtor'], title: 'Your customers',
  meters: [['charm', 'Charm', 35, -1], ['regulars', 'Regulars', 20, -2], ['target', 'Targets met', 35, -3]],
  actions: [
    ['pitch', 'Try for a big sale', 'A bonus if it works.', 'charm', { target: 10, money: 2500, output: 8, win: 1 }, 'You stopped talking at exactly the right moment.', { target: -5, stress: 4, win: -1 }, 'You talked them into it, and then out of it.'],
    ['honest', 'Tell a customer not to buy', 'You lose a sale and gain trust.', null, { regulars: 11, karma: 4, target: -2 }, 'She came back with her sister, her mother and a list.'],
    ['floor', 'Tidy the shop', 'Everything is easier to find.', null, { output: 6, boss: 5 }, 'You found eleven things nobody knew you sold.'],
    ['complaint', 'Handle a difficult complaint', 'Your boss notices.', 'charm', { boss: 7, regulars: 6, progress: 7 }, 'By the end he was showing you photographs of his boat.', { stress: 7 }, 'He read you the whole folder.']] });

spec('haul', { careers: ['warehouse', 'driver', 'trucker', 'postal', 'farmhand', 'cleaner'], title: 'The round',
  meters: [['pace', 'Pace', 40, -2], ['care', 'Care', 40, -1], ['ache', 'Aches', 10, 5, true]],
  actions: [
    ['double', 'Take a double shift', 'Extra pay, more tiredness.', null, { money: 2600, pace: 6, ache: 12, boss: 5 }, 'You saw both sunrises.'],
    ['short', 'Find a faster route', 'Save time every day.', 'smarts', { pace: 9, output: 8, progress: 9, win: 1 }, 'It saved forty minutes a day. They named it after somebody else.', { stress: 3, win: -1 }, 'There was a reason nobody went that way.'],
    ['check', 'Check on somebody on your route', 'A kind act for somebody who lives alone.', null, { care: 9, karma: 7 }, 'She had fallen on Tuesday. It was Wednesday. You were in time.'],
    ['stretch', 'Protect your back', 'Stretch and lift correctly to stay healthy.', null, { ache: -22, health: 2 }, 'You lift with your knees now, and tell everyone about it.']],
  year: (s, j) => { if (j.skill.ache > 65) { adjust(s, { health: -3 }); return 'You made a noise getting out of a chair.'; } } });

spec('care', { careers: ['carer', 'social'], title: 'Your people',
  meters: [['trust', 'Trust', 35, -1], ['skill', 'Know-how', 30, -1], ['weight', 'The weight of it', 20, 7, true]],
  actions: [
    ['visit', 'Visit a difficult client', 'They need help, and it takes patience.', 'trust', { trust: 8, output: 7, progress: 9, win: 1 }, 'The door opened as wide as the chain. It was enough.', { weight: 9, win: -1 }, 'You left a card. You drove past again on the way home.'],
    ['fight', 'Fight for a client', 'Get them the support they should have.', 'smarts', { trust: 9, karma: 6, boss: -3 }, 'They got the flat. It has a window that opens.', { stress: 6 }, 'They lost form nineteen.'],
    ['learn', 'Take a training course', 'Improve your skills.', null, { skill: 10, progress: 5 }, 'One sentence of it changed how you knock on doors.'],
    ['letgo', 'Do not take work home', 'Lowers stress.', null, { weight: -25, stress: -7 }, 'You sat in the car until the song ended, and went in as yourself.']],
  year: (s, j) => { if (j.skill.weight > 70) { adjust(s, { stress: 6, happiness: -5 }); return 'You carry all of them home with you now.'; } } });

spec('office', { careers: ['office', 'hr', 'projects', 'civil', 'planner', 'diplomat'], title: 'The building',
  meters: [['order', 'Getting things done', 35, -2], ['allies', 'People who owe you', 25, -2], ['paper', 'Paperwork', 25, 6, true]],
  actions: [
    ['deliver', 'Finish a big project on time', 'People notice.', 'order', { order: 7, output: 9, progress: 10, win: 1 }, 'It was finished on the day it was meant to be. People came to look.', { stress: 6, paper: 8, win: -1 }, 'It was finished in the sense that everyone stopped.'],
    ['favour', 'Do somebody a favour', 'They will remember it.', null, { allies: 10, karma: 2 }, 'Three months later a door opened before you knocked.'],
    ['meeting', 'Say what everybody is thinking', 'Honest. It may annoy your boss.', 'happiness', { boss: 8, allies: 6, progress: 6 }, 'There was a silence, and then somebody said, "Thank you."', { boss: -7 }, 'There was a silence. It is still going on.'],
    ['clear', 'Finish all your old tasks', 'A clear desk and less stress.', null, { paper: -28, stress: -4 }, 'You found a letter from 2009, and answered it.']],
  year: (s, j) => { if (j.skill.paper > 75) { j.performance = clamp(j.performance - 7, 0, 100); return 'You can no longer see your desk, or be seen from it.'; } } });

spec('board', { careers: ['consultant', 'executive'], title: 'The top floor',
  choose: { title: 'What are you known for?', options: [['growth', 'Growth', 'Make companies bigger.', 1.12], ['rescue', 'Rescues', 'Save companies in trouble.', 1.2], ['people', 'People', 'Lead by looking after the staff.', 1], ['cuts', 'Cuts', 'Save money by cutting jobs. High pay.', 1.25]] },
  meters: [['vision', 'Judgement', 35, -1], ['boardm', 'The board', 45, -3], ['staff', 'The staff', 45, -2]],
  actions: [
    ['bet', 'Bet on one big idea', 'Great if it works, bad if it fails.', 'vision', { vision: 7, boardm: 10, money: 20000, progress: 12, win: 1 }, 'They called it obvious, afterwards. It is the best thing they can call it.', { boardm: -14, stress: 9, win: -1 }, 'It is taught now, as an example.'],
    ['walk', 'Visit the staff', 'Learn what is really going on.', null, { staff: 10, vision: 4 }, 'The night cleaner told you what was wrong with the company. He was right.'],
    ['cut', 'Cut a tenth of the jobs', 'Higher profit, unhappy staff.', null, { boardm: 9, staff: -14, karma: -7, output: 8 }, 'You signed them one at a time. It took all day. You thought it should.'],
    ['dinner', 'Have dinner with the chair', 'Keep the board on your side.', 'looks', { boardm: 9, boss: 6 }, 'You both agreed about someone who was not there.', { boardm: -5 }, 'You agreed about someone who was, it turned out, there.']],
  year: (s, j) => { if (j.skill.boardm < 20 && chance(0.35)) { j.warnings++; return 'The board has started to meet without telling you.'; } } });

spec('esports', { careers: ['esports', 'gamecoach', 'caster', 'tester', 'community'], title: 'The game',
  choose: { title: 'Choose your game', options: [['shooter', 'Shooting games', 'Fast reactions and good aim.', 1.1], ['strategy', 'Strategy games', 'Long games that need planning.', 1], ['cards', 'Card games', 'Planning and some luck.', 0.95], ['football', 'Football games', 'Virtual football matches.', 1.05]] },
  meters: [['aim', 'Hands', 32, -2], ['read', 'Reading the game', 28, 0], ['tilt', 'Temper', 18, 4, true]],
  actions: [
    ['grind', 'Practise ten hours a day', 'Fast progress, more tiredness.', null, { aim: 9, tilt: 7, output: 7, health: -1 }, 'You do it in your sleep. You have been told that you do it in your sleep.'],
    ['tape', 'Study your opponents', 'Learn how they play.', 'smarts', { read: 10, progress: 8, output: 5 }, 'You knew what he would do before he did. He asked how.', { read: 3, stress: 3 }, 'You studied him for a month. He retired.'],
    ['cup', 'Enter a big tournament', 'Large prizes and strong rivals.', 'aim', { progress: 13, output: 9, money: 9000, win: 1 }, 'You won, and there was paper falling out of the ceiling, and it was for you.', { tilt: 12, happiness: -4, win: -1 }, 'Out in the first round. You watched the rest of it from a sofa in the corridor.'],
    ['outside', 'Spend time outdoors', 'Lowers stress.', null, { tilt: -24, health: 2, stress: -6 }, 'You saw a duck. You looked at it for a long time.']],
  year: (s, j) => { if (j.skill.tilt > 70) { j.bond = clamp(j.bond - 8, 0, 100); return 'You threw a keyboard. It was not your keyboard.'; } if (s.person.age > 30 && j.careerId === 'esports') { j.skill.aim = clamp(j.skill.aim - 9, 0, 100); return 'He is sixteen, and faster. He says that he had your poster.'; } } });

spec('lab', { careers: ['labtech', 'scientist', 'ecologist'], title: 'The work',
  choose: { title: 'Choose your question', options: [['cure', 'Medicine', 'Look for new cures. Slow.', 1.1], ['stars', 'Space', 'Study stars and planets.', 0.95], ['industry', 'Industry', 'Research for companies. Best paid.', 1.25], ['wild', 'Animals and nature', 'Study living things outdoors.', 0.95]] },
  meters: [['method', 'Method', 35, -1], ['papers', 'Name in the field', 10, -2], ['grant', 'Funding', 35, -7]],
  actions: [
    ['experiment', 'Run a big experiment', 'A long test that may give a great result.', 'method', { method: 6, papers: 12, progress: 10, happiness: 5, win: 1 }, 'You were the only person in the world who knew. You waited an hour before you told anyone.', { method: 5, happiness: -4, win: -1 }, 'It was the fridge. The fridge had been off since March.'],
    ['apply', 'Apply for research money', 'Pays for future work.', 'smarts', { grant: 24, progress: 5 }, 'They gave you all of it, and a pen.', { stress: 6 }, 'Reviewer two did not care for it.'],
    ['fudge', 'Change a result', 'Looks better, but it is dishonest.', 'crime', { papers: 14, karma: -9, progress: 8 }, 'Nobody checked. That is the worst part.', { papers: -16, boss: -18, karma: -9 }, 'A student in another country checked.'],
    ['teach', 'Explain your work to children', 'Good for your name and your mood.', null, { papers: 3, karma: 4, happiness: 4 }, '"But why?" she said, nine times, and by the ninth you did not know either.']],
  year: (s, j) => { if (j.skill.grant < 10) { j.performance = clamp(j.performance - 9, 0, 100); return 'There is no money left for glassware. You are washing the old ones.'; } } });

spec('air', { careers: ['pilot', 'cabin'], title: 'In the air',
  choose: { title: 'Choose your routes', options: [['short', 'Short hops', 'Many short flights. Home every night.', 1], ['long', 'Long haul', 'Long flights abroad. Better pay.', 1.15], ['cargo', 'Cargo', 'Carry goods. Quieter work.', 1.08], ['private', 'Private jets', 'Fly rich clients. High pay.', 1.2]] },
  meters: [['hours', 'Flying hours', 20, 0], ['calm', 'Calm', 45, -1], ['jet', 'Jet lag', 20, 8, true]],
  actions: [
    ['storm', 'Fly in bad weather', 'Difficult, and it proves your skill.', 'calm', { hours: 8, calm: 7, output: 9, progress: 9, win: 1 }, 'You put it down like a cup on a saucer. Somebody clapped. For once it was fair.', { stress: 10, calm: -6, win: -1 }, 'You went around twice. Nobody was hurt. Your hands shook in the hotel.'],
    ['extra', 'Take extra flights', 'More pay, more tiredness.', null, { hours: 10, money: 5000, jet: 14 }, 'You had breakfast three times and dinner never.'],
    ['sim', 'Do extra simulator training', 'Practise for emergencies.', null, { calm: 9, progress: 5 }, 'Both engines, at night, over water. You were almost bored.'],
    ['ground', 'Ask for a month on the ground', 'Rest at home.', null, { jet: -32, stress: -7, happiness: 3 }, 'You slept through a whole Tuesday, in the same country as your shoes.']],
  year: (s, j) => { if (j.skill.jet > 75) { adjust(s, { health: -3, happiness: -3 }); return 'You woke in the dark and did not know which hotel, or which ocean.'; } } });

/* ---------------- Engine ---------------- */

function specAverage(d, job) {
  const good = d.meters.filter(m => !m[4]);
  return good.reduce((t, m) => t + job.skill[m[0]], 0) / good.length;
}

function ensureSpec(job) {
  const d = specOf(job);
  if (!d) return null;
  job.skill = job.skill || {};
  for (const [id, , start] of d.meters) if (job.skill[id] === undefined) job.skill[id] = start;
  job.wins = job.wins || 0;
  job.losses = job.losses || 0;
  return d;
}
function applySpecFx(s, j, d, fx) {
  const stats = {};
  for (const [k, v] of Object.entries(fx || {})) {
    if (d.meters.some(m => m[0] === k)) j.skill[k] = clamp(j.skill[k] + v, 0, 100);
    else if (k === 'output') j.performance = clamp(j.performance + v, 0, 100);
    else if (k === 'progress') j.progress = clamp(j.progress + v, 0, 100);
    else if (k === 'boss') j.bond = clamp(j.bond + v, 0, 100);
    else if (k === 'heat') addLawHeat(s, v);
    else if (k === 'win') { if (v > 0) j.wins++; else j.losses++; }
    else if (k === 'money') s.person.money = Math.max(0, s.person.money + Math.round(v * (1 + j.level * 0.4)));
    else stats[k] = v;
  }
  adjust(s, stats);
}
function specCheck(s, j, d, key) {
  if (!key) return true;
  const isMeter = d.meters.some(m => m[0] === key);
  return isMeter ? chance(clamp(0.35 + j.skill[key] / 160, 0.2, 0.95)) : statCheck(s.person.stats[key], 42, key);
}
function specMovesLeft(s) { return SPEC_MOVES - ((s.groupUsed && s.groupUsed.spec) || 0); }

registerAct('spec', (s, id) => {
  const j = s.person.job;
  const d = ensureSpec(j);
  const a = d && d.actions.find(x => x[0] === id);
  if (!a || j.partTime || specMovesLeft(s) <= 0 || usedThisYear(s, 'spec_' + id)) return null;
  markUsed(s, 'spec_' + id);
  s.groupUsed.spec = ((s.groupUsed && s.groupUsed.spec) || 0) + 1;
  const before = Object.assign({}, j.skill, { output: j.performance, progress: j.progress });
  const ok = specCheck(s, j, d, a[3]);
  applySpecFx(s, j, d, ok ? a[4] : a[6]);
  const names = Object.fromEntries(d.meters.map(m => [m[0], m[1]]).concat([['output', 'Output'], ['progress', 'Promotion progress']]));
  const now = Object.assign({}, j.skill, { output: j.performance, progress: j.progress });
  const moved = Object.keys(names).filter(k => Math.round(now[k] - before[k])).map(k => `${names[k]} ${now[k] > before[k] ? '+' : ''}${Math.round(now[k] - before[k])}`);
  const text = ok ? a[5] : a[7];
  log(s, text, 'career');
  return { ok: true, title: a[1], text: `${text}${moved.length ? ` ${moved.join('. ')}.` : ''}` };
});
registerPopup('spec_choose', s => {
  const j = s.person.job;
  const d = specOf(j);
  if (!d || !d.choose || j.partTime) return null;
  return { title: d.choose.title, text: j.spec ? 'Changing direction costs you some of what you have built.' : '', close: 'Not now',
    options: d.choose.options.map(o => ({ label: o[1], desc: o[2], fx: [[`Pay ${o[3] >= 1 ? '+' : ''}${Math.round((o[3] - 1) * 100)}%`, o[3] < 1 ? 'down' : '']], act: 'spec_pick', args: [o[0]], locked: j.spec === o[0] ? 'Where you are now.' : usedThisYear(s, 'spec_pick') ? 'Once a year.' : null })) };
});
registerAct('spec_pick', (s, id) => {
  const j = s.person.job;
  const d = ensureSpec(j);
  if (!d || usedThisYear(s, 'spec_pick')) return null;
  markUsed(s, 'spec_pick');
  if (j.spec) for (const m of d.meters) if (!m[4]) j.skill[m[0]] = Math.round(j.skill[m[0]] * 0.7);
  j.spec = id;
  const o = d.choose.options.find(x => x[0] === id);
  log(s, `At work you moved into ${o[1].toLowerCase()}.`, 'career');
  return { ok: true, text: `${o[1]} it is. You now earn ${fmtMoney(jobSalary(j))} a year.` };
});

registerSystem({
  id: 'specialisms', order: 9,
  year(s) {
    const j = s.person.job;
    if (!j || j.partTime || s.person.prison) return;
    const d = ensureSpec(j);
    if (!d) return;
    for (const [id, , , drift] of d.meters) j.skill[id] = clamp(j.skill[id] + (drift || 0), 0, 100);
    // A strong record moves you up faster.
    j.progress = clamp(Math.round(j.progress + (specAverage(d, j) - 35) / 8), 0, 100);
    const line = d.year && d.year(s, j);
    if (line) log(s, line, 'career');
  }
});

function renderSpecialism(s) {
  const j = s.person.job;
  const d = ensureSpec(j);
  if (!d) return '';
  const left = specMovesLeft(s);
  const now = d.choose && d.choose.options.find(o => o[0] === j.spec);
  return `<div class="card"><h2>${d.title}</h2>
    ${d.choose ? `<div class="kv"><span class="muted">Direction</span>${actBtn(now ? now[1] : 'Choose one', 'popup_open', ['spec_choose'])}</div>` : ''}
    ${d.meters.map(m => statBar(m[1], j.skill[m[0]], m[4])).join('')}
    ${j.wins + j.losses ? `<div class="kv"><span class="muted">Record</span><span>${j.wins} good, ${j.losses} bad</span></div>` : ''}
    <p class="eyebrow" style="margin-top:12px">${left > 0 ? `${left} of ${SPEC_MOVES} moves left this year` : 'No moves left this year'}</p>
    <div class="opts">${d.actions.map(a => optionButton({ label: a[1], desc: a[2], act: 'spec', args: [a[0]], locked: usedThisYear(s, 'spec_' + a[0]) ? 'Done this year.' : left <= 0 ? 'No moves left this year.' : null })).join('')}</div></div>`;
}
