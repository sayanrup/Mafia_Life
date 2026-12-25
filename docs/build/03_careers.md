# Build phase 3: 81 careers, interviews and working life

The Career screen becomes a game of its own, modelled on what a job in Verdant does from the first interview to the last day.

**Model:** Haiku, low effort. **Steps:** 17. **Files changed:** `css/theme.css`, `index.html`, `js/actions.js`, `js/careers_data.js`, `js/data.js`, `js/economy.js`, `js/events_young.js`, `js/main.js`, `js/sim.js`, `js/specialisms.js`, `js/ui.js`, `js/work.js`.

Read `docs/build/00_START_HERE.md` sections 2 and 3 first. Do the steps in order. Copy every block exactly, without the `~~~~` lines around it.

## What the player gets

- 81 careers in 16 fields with six levels each, an economy that turns, and a job board of up to 36 openings
- Interviews with three questions, internships, experience that lets you start higher
- Output, promotion progress, the boss, burnout, warnings, layoffs, pension, hours
- A mentor, an ally and a rival at every job
- Ten specialisms with their own meters and moves: law, police, technology, medicine, finance, teaching, trades, kitchens, uniforms, studios

## How it is put together

- `js/careers_data.js` holds the careers. One line each.
- `js/economy.js` is read everywhere through `economyFactor(s)`.
- `js/work.js` owns the job object. Old three-level jobs are converted in `ensureWork`.
- `js/specialisms.js` holds the inside of careers as data, plus a small engine.

## Step 3.1: Edit `js/actions.js`, line 241

FIND (starts at line 241):

~~~~js
function applyForJob(s, boardIdx) {
  const p = s.person;
  const posting = s.jobBoard[boardIdx];
  if (!posting) return { ok: false, text: 'That opening is gone.' };
  if (p.education.enrolled === 'college' && !posting.partTime) return { ok: false, text: 'You can only work part-time while in college. Finish your degree first.' };
  if (usedThisYear(s, 'apply_' + posting.careerId)) return { ok: false, text: "You've already applied there this year." };
  const career = CAREERS_BY_ID[posting.careerId];
  markUsed(s, 'apply_' + posting.careerId);
  const blocker = meetsJobRequirements(s, career);
  if (blocker) return { ok: false, text: `Application rejected: ${blocker}.` };
  // Background checks: a criminal record makes employers nervous.
  const heatPenalty = p.law && p.law.heat > 40 ? 10 : 0;
  if (!statCheck((p.stats.smarts + p.stats.looks) / 2 + 15 - p.crime.record * 8 - heatPenalty, 50)) {
    const text = `You interviewed for ${career.ladder[0]} but didn't get the job.`;
    log(s, text, 'career');
    return { ok: true, text };
  }
  const prev = p.job;
  p.job = { careerId: career.id, level: 0, years: 0, levelYears: 0, performance: 55, raise: 1, partTime: !!posting.partTime };
  s.jobBoard.splice(boardIdx, 1);
  adjust(s, { happiness: 6 });
  const text = `You got the job! You're now a ${jobTitle(p.job)} earning ${fmtMoney(jobSalary(p.job))}/yr.${prev ? ` You left your old job as ${jobTitle(prev)}.` : ''}`;
  log(s, text, 'career');
  return { ok: true, text };
}

function careerAction(s, act) {
  const p = s.person;
  const job = p.job;
~~~~

REPLACE WITH:

~~~~js
function careerAction(s, act) {
  const p = s.person;
~~~~

## Step 3.2: Edit `js/actions.js`, line 246

FIND (starts at line 246):

~~~~js
  switch (act) {
    case 'work_hard':
      if (!job) return { ok: false, text: "You don't have a job." };
      job.performance = clamp(job.performance + rand(8, 15), 0, 100);
      adjust(s, { stress: 6 });
      text = 'You put in long hours. Your boss noticed.';
      break;
    case 'raise':
      if (!job) return { ok: false, text: "You don't have a job." };
      if (job.performance >= 65 && chance(0.6)) {
        job.raise = (job.raise || 1) * 1.08;
        text = `Your boss approved an 8% raise. New salary: ${fmtMoney(jobSalary(job))}.`;
        adjust(s, { happiness: 5 });
      } else {
        job.performance = clamp(job.performance - 5, 0, 100);
        text = 'Your boss said "not right now." It was awkward.';
      }
      break;
    case 'quit':
      if (!job) return { ok: false, text: "You don't have a job." };
      text = `You quit your job as ${jobTitle(job)}.`;
      p.job = null;
      adjust(s, { stress: -6 });
      break;
    case 'retire':
      if (!job || p.age < 60) return { ok: false, text: 'You can retire from a job at 60+.' };
      p.pension = Math.round(jobSalary(job) * 0.4);
      p.retired = true;
      text = `You retired as ${jobTitle(job)} with a pension of ${fmtMoney(p.pension)}/yr.`;
      p.job = null;
      adjust(s, { happiness: 10, stress: -15 });
      s.jobBoard = [];
      break;
~~~~

REPLACE WITH:

~~~~js
  switch (act) {
~~~~

## Step 3.3: Create `js/careers_data.js` (155 lines)

Create the file with the Write tool. Use exactly this content.

~~~~js
/* ============================================================
   SECOND CHANCE - careers
   job(id, field, name, titles, low, high, opts)
     titles : six job titles, or a LADDERS key
     low    : pay at level 1, high: pay at level 6
     opts   : age (18), req (none | highschool | college), majors [ids],
              postgrad id, cert id, smarts, creative, fitness, looks, hobby,
              tier (how good the university must be, 1-4),
              clean (no record), stress (yearly, 2 = neutral),
              stability (0-100), teen (open part-time from 15)
   ============================================================ */

const JOB_FIELDS = {
  service: 'Service', trades: 'Trades', office: 'Office', tech: 'Technology', health: 'Health', public: 'Public service',
  law: 'Law', education: 'Education', science: 'Science', creative: 'Creative', media: 'Media', finance: 'Finance',
  engineering: 'Engineering', property: 'Property', aviation: 'Aviation', kitchen: 'Kitchens'
};

const LADDERS = {
  service: n => [`Trainee ${n}`, cap(n), `Senior ${n}`, 'Team leader', 'Manager', 'Area manager'],
  trade: n => [`Apprentice ${n}`, cap(n), `Senior ${n}`, `Master ${n}`, 'Site manager', 'Contracts director'],
  graduate: n => [`Junior ${n}`, cap(n), `Senior ${n}`, `Lead ${n}`, 'Head of department', 'Director'],
  creative: n => [`Aspiring ${n}`, `Working ${n}`, `Established ${n}`, `Sought-after ${n}`, `Celebrated ${n}`, `Legendary ${n}`]
};
function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

const CAREERS = [];
function job(id, field, name, titles, low, high, opts) {
  const o = Object.assign({ age: 18, req: 'none', stress: 3, stability: 60 }, opts || {});
  const ladder = Array.isArray(titles) ? titles : LADDERS[titles](name);
  // Pay climbs by the same percentage at every step.
  const salary = ladder.map((_, i) => Math.round(low * Math.pow(high / low, i / (ladder.length - 1)) / 100) * 100);
  CAREERS.push({ id, field, name: cap(name), ladder, salary, minAge: o.age, req: o.req, majors: o.majors || null, postgrad: o.postgrad, cert: o.cert,
    minSmarts: o.smarts, minCreative: o.creative, minFitness: o.fitness, minLooks: o.looks, minTier: o.tier, hobby: o.hobby, cleanRecord: !!o.clean, stress: o.stress, stability: o.stability, teen: !!o.teen });
}
const DEG = (majors, x) => Object.assign({ req: 'college', age: 21, majors }, x);

/* ---------- Service ---------- */
job('retail', 'service', 'sales assistant', 'service', 24000, 62000, { teen: true, age: 15, stress: 2, stability: 45 });
job('barista', 'service', 'barista', 'service', 22000, 52000, { teen: true, age: 15, stress: 2, stability: 45 });
job('waiter', 'service', 'server', 'service', 21000, 58000, { teen: true, age: 15, stability: 40 });
job('cleaner', 'service', 'cleaner', 'service', 23000, 48000, { teen: true, age: 15, stress: 2, stability: 60 });
job('farmhand', 'service', 'farm worker', 'service', 24000, 52000, { teen: true, age: 15, fitness: 30, stability: 50 });
job('warehouse', 'service', 'warehouse worker', 'service', 30000, 68000, { fitness: 30, stability: 50 });
job('driver', 'service', 'delivery driver', 'service', 32000, 66000, { stability: 50 });
job('trucker', 'service', 'long-haul driver', 'service', 46000, 88000, { cert: 'heavy', stress: 4, stability: 65 });
job('guard', 'service', 'security guard', 'service', 30000, 64000, { fitness: 35, clean: true });
job('callcentre', 'service', 'call centre agent', 'service', 28000, 60000, { smarts: 25, stress: 4, stability: 42 });
job('hairdresser', 'service', 'hairdresser', 'service', 25000, 72000, { creative: 30, stress: 2 });
job('hotel', 'service', 'hotel receptionist', 'service', 28000, 92000, { smarts: 25, stability: 55 });
job('carer', 'service', 'care worker', 'service', 27000, 56000, { stress: 4, stability: 75 });
job('postal', 'service', 'postal worker', 'service', 34000, 62000, { fitness: 25, stress: 2, stability: 75 });

/* ---------- Kitchens ---------- */
job('cook', 'kitchen', 'line cook', ['Kitchen porter', 'Line cook', 'Chef de partie', 'Sous chef', 'Head chef', 'Executive chef'], 24000, 115000, { stress: 5, stability: 45 });
job('baker', 'kitchen', 'baker', 'trade', 26000, 78000, { creative: 25, stability: 58 });

/* ---------- Trades ---------- */
job('electrician', 'trades', 'electrician', 'trade', 38000, 112000, { smarts: 30, majors: ['electrics'], stability: 75 });
job('plumber', 'trades', 'plumber', 'trade', 37000, 108000, { fitness: 25, majors: ['electrics'], stability: 76 });
job('carpenter', 'trades', 'carpenter', 'trade', 34000, 94000, { creative: 20, fitness: 25, majors: ['building'], stability: 65 });
job('mechanic', 'trades', 'mechanic', 'trade', 32000, 90000, { smarts: 25, majors: ['motor'], stability: 65 });
job('builder', 'trades', 'builder', 'trade', 31000, 98000, { fitness: 45, majors: ['building'], stress: 4, stability: 50 });
job('welder', 'trades', 'welder', 'trade', 38000, 99000, { fitness: 35, majors: ['motor', 'building'], stability: 66 });
job('gardener', 'trades', 'gardener', 'trade', 26000, 70000, { fitness: 30, stress: 1, hobby: 'gardening', stability: 60 });

/* ---------- Office ---------- */
job('office', 'office', 'office assistant', 'service', 32000, 78000, { req: 'highschool', smarts: 30, stress: 2, stability: 66 });
job('hr', 'office', 'HR adviser', 'graduate', 46000, 135000, DEG(null, { smarts: 45, stability: 70 }));
job('marketer', 'office', 'marketer', 'graduate', 48000, 160000, DEG(['business', 'journalism', 'arts'], { smarts: 45, creative: 40, stability: 55 }));
job('sales', 'office', 'sales executive', 'graduate', 38000, 210000, { req: 'highschool', smarts: 35, stress: 5, stability: 42 });
job('projects', 'office', 'project manager', 'graduate', 58000, 165000, { age: 23, req: 'highschool', cert: 'project', smarts: 50, stress: 4 });
job('consultant', 'office', 'consultant', ['Analyst', 'Consultant', 'Senior consultant', 'Manager', 'Principal', 'Partner'], 70000, 380000, DEG(null, { age: 22, smarts: 65, stress: 6, stability: 55, tier: 3 }));
job('events', 'office', 'event planner', 'graduate', 36000, 96000, { smarts: 35, creative: 35, stress: 5, stability: 48 });
job('executive', 'office', 'executive', ['Management trainee', 'Business manager', 'Division head', 'Vice president', 'Chief operating officer', 'Chief executive'], 72000, 950000, DEG(null, { age: 25, postgrad: 'mba', smarts: 70, stress: 7, stability: 50 }));

/* ---------- Finance ---------- */
job('teller', 'finance', 'bank teller', 'service', 33000, 84000, { req: 'highschool', smarts: 35, clean: true, stress: 2, stability: 72 });
job('accountant', 'finance', 'accountant', ['Accounts assistant', 'Accountant', 'Senior accountant', 'Finance manager', 'Finance director', 'Partner'], 54000, 210000, DEG(['business', 'accounting', 'finance'], { smarts: 45, clean: true, stability: 80 }));
job('analyst', 'finance', 'financial analyst', 'graduate', 68000, 260000, DEG(['finance', 'accounting', 'business'], { smarts: 60, stress: 5, clean: true }));
job('banker', 'finance', 'investment banker', ['Analyst', 'Associate', 'Vice president', 'Director', 'Managing director', 'Partner'], 98000, 720000, DEG(['finance', 'accounting', 'physics'], { smarts: 72, stress: 8, clean: true, stability: 45 }));
job('trader', 'finance', 'trader', 'graduate', 90000, 900000, DEG(['finance', 'physics', 'data'], { smarts: 78, stress: 8, clean: true, stability: 35 }));

/* ---------- Technology ---------- */
job('itsupport', 'tech', 'IT technician', 'service', 40000, 94000, { smarts: 40, stability: 65 });
job('programmer', 'tech', 'software engineer', ['Junior developer', 'Software engineer', 'Senior engineer', 'Staff engineer', 'Engineering manager', 'Head of engineering'], 74000, 320000, DEG(['cs', 'data', 'physics'], { smarts: 55, stress: 4, stability: 62 }));
job('webdev', 'tech', 'web developer', 'graduate', 46000, 150000, { smarts: 45, hobby: 'coding', stability: 55 });
job('datasci', 'tech', 'data scientist', 'graduate', 78000, 290000, DEG(['data', 'cs', 'physics'], { smarts: 68, stability: 62 }));
job('security', 'tech', 'security analyst', 'graduate', 70000, 240000, DEG(['cs', 'data'], { smarts: 60, clean: true, stability: 72 }));
job('gamedev', 'tech', 'game designer', 'graduate', 52000, 170000, DEG(['cs', 'arts', 'film'], { smarts: 45, creative: 50, stress: 5, stability: 42 }));

/* ---------- Health ---------- */
job('paramedic', 'health', 'paramedic', 'graduate', 44000, 92000, { req: 'highschool', cert: 'firstaid', smarts: 40, fitness: 40, stress: 6, stability: 85 });
job('nurse', 'health', 'nurse', ['Student nurse', 'Nurse', 'Senior nurse', 'Charge nurse', 'Nurse practitioner', 'Director of nursing'], 56000, 145000, DEG(['nursing'], { smarts: 45, stress: 6, stability: 88 }));
job('pharmacist', 'health', 'pharmacist', 'graduate', 82000, 170000, DEG(['pharmacy'], { smarts: 58, clean: true, stability: 84 }));
job('therapist', 'health', 'therapist', 'graduate', 54000, 150000, DEG(['psychology'], { smarts: 50, stress: 4, stability: 74 }));
job('vet', 'health', 'vet', 'graduate', 72000, 180000, DEG(['biology'], { postgrad: 'masters', smarts: 65, stress: 5, stability: 80 }));
job('dentist', 'health', 'dentist', 'graduate', 110000, 330000, DEG(['medicine', 'biology'], { age: 24, postgrad: 'masters', smarts: 68, stability: 85 }));
job('doctor', 'health', 'doctor', ['Resident', 'Junior doctor', 'Registrar', 'Consultant', 'Senior consultant', 'Medical director'], 66000, 480000, DEG(['medicine'], { age: 25, postgrad: 'med_school', smarts: 72, stress: 7, clean: true, stability: 92 }));

/* ---------- Public service ---------- */
job('police', 'public', 'police officer', ['Cadet', 'Police officer', 'Sergeant', 'Detective', 'Captain', 'Chief of police'], 48000, 155000, { req: 'highschool', fitness: 50, clean: true, stress: 6, stability: 85 });
job('firefighter', 'public', 'firefighter', ['Recruit', 'Firefighter', 'Engine driver', 'Lieutenant', 'Station captain', 'Fire chief'], 46000, 135000, { req: 'highschool', fitness: 60, stress: 5, stability: 88 });
job('soldier', 'public', 'soldier', ['Private', 'Corporal', 'Sergeant', 'Lieutenant', 'Major', 'Colonel'], 32000, 150000, { fitness: 45, smarts: 25, clean: true, stress: 6, stability: 90 });
job('prison', 'public', 'prison officer', 'service', 40000, 88000, { req: 'highschool', fitness: 35, clean: true, stress: 6, stability: 82 });
job('civil', 'public', 'civil servant', 'graduate', 44000, 140000, DEG(null, { smarts: 45, clean: true, stress: 2, stability: 90 }));
job('social', 'public', 'social worker', 'graduate', 42000, 92000, DEG(['socialwork', 'psychology'], { smarts: 40, stress: 6, stability: 84 }));
job('planner', 'public', 'town planner', 'graduate', 52000, 128000, DEG(['civil', 'environment', 'politics'], { smarts: 50, stress: 2, stability: 82 }));
job('diplomat', 'public', 'diplomat', ['Attache', 'Third secretary', 'First secretary', 'Counsellor', 'Consul', 'Ambassador'], 58000, 230000, DEG(['politics', 'law'], { smarts: 68, clean: true, stability: 85 }));

/* ---------- Law ---------- */
job('paralegal', 'law', 'paralegal', 'service', 40000, 92000, { req: 'highschool', smarts: 48, clean: true, stability: 70 });
job('lawyer', 'law', 'lawyer', ['Trainee lawyer', 'Associate', 'Senior associate', 'Counsel', 'Partner', 'Senior partner'], 78000, 620000, DEG(null, { age: 24, postgrad: 'law_school', smarts: 68, clean: true, stress: 7, stability: 70 }));

/* ---------- Education and science ---------- */
job('assistant', 'education', 'teaching assistant', 'service', 26000, 50000, { req: 'highschool', smarts: 35, clean: true, stability: 76 });
job('teacher', 'education', 'teacher', ['Trainee teacher', 'Teacher', 'Senior teacher', 'Head of department', 'Deputy head', 'Head teacher'], 45000, 128000, DEG(['education', 'arts', 'physics', 'biology', 'music_deg'], { smarts: 45, clean: true, stress: 5, stability: 88 }));
job('lecturer', 'education', 'lecturer', ['Teaching fellow', 'Lecturer', 'Senior lecturer', 'Reader', 'Professor', 'Dean'], 56000, 190000, DEG(null, { age: 25, postgrad: 'doctorate', smarts: 72, stability: 80 }));
job('labtech', 'science', 'lab technician', 'service', 38000, 74000, { req: 'highschool', smarts: 48, stability: 74 });
job('scientist', 'science', 'research scientist', 'graduate', 60000, 185000, DEG(['biology', 'physics', 'environment', 'pharmacy'], { smarts: 68, postgrad: 'masters', stability: 70 }));
job('ecologist', 'science', 'ecologist', 'graduate', 42000, 105000, DEG(['environment', 'biology'], { smarts: 48, stress: 1, stability: 62 }));

/* ---------- Engineering ---------- */
job('engineer', 'engineering', 'mechanical engineer', 'graduate', 68000, 215000, DEG(['engineering', 'aerospace'], { smarts: 55, stability: 76 }));
job('civileng', 'engineering', 'civil engineer', 'graduate', 64000, 195000, DEG(['civil', 'engineering'], { smarts: 55, stability: 80 }));
job('aerospace', 'engineering', 'aerospace engineer', 'graduate', 80000, 255000, DEG(['aerospace'], { smarts: 70, clean: true, stability: 74 }));
job('architect', 'engineering', 'architect', 'graduate', 54000, 210000, DEG(['architecture'], { smarts: 55, creative: 55, stress: 5, stability: 62 }));

/* ---------- Creative and media ---------- */
job('artist', 'creative', 'artist', 'creative', 16000, 190000, { creative: 35, hobby: 'painting', stress: 2, stability: 25 });
job('musician', 'creative', 'session musician', 'creative', 17000, 210000, { creative: 40, hobby: 'guitar', stability: 22 });
job('writer', 'creative', 'staff writer', 'creative', 22000, 230000, { creative: 45, hobby: 'writing', stress: 2, stability: 35 });
job('photographer', 'creative', 'photographer', 'creative', 24000, 150000, { creative: 45, hobby: 'photography', stress: 2, stability: 32 });
job('designer', 'creative', 'graphic designer', 'graduate', 44000, 150000, DEG(['arts', 'film'], { creative: 45, stability: 55 }));
job('filmcrew', 'creative', 'film crew member', 'graduate', 32000, 240000, { creative: 45, stress: 5, stability: 30 });
job('journalist', 'media', 'journalist', ['Junior reporter', 'Reporter', 'Senior reporter', 'Correspondent', 'Editor', 'Editor-in-chief'], 36000, 165000, DEG(['journalism', 'politics'], { smarts: 48, creative: 35, stress: 5, stability: 42 }));
job('presenter', 'media', 'radio presenter', 'creative', 28000, 260000, { creative: 50, smarts: 30, stability: 30 });

/* ---------- Property and aviation ---------- */
job('realtor', 'property', 'estate agent', 'service', 30000, 240000, { cert: 'realty', smarts: 32, stability: 38 });
job('surveyor', 'property', 'surveyor', 'graduate', 50000, 145000, DEG(['civil', 'building', 'architecture'], { smarts: 45, stability: 70 }));
job('cabin', 'aviation', 'cabin crew member', 'service', 32000, 78000, { looks: 35, stability: 58 });
job('pilot', 'aviation', 'pilot', ['Cadet pilot', 'First officer', 'Senior first officer', 'Captain', 'Training captain', 'Chief pilot'], 62000, 330000, { age: 21, cert: 'pilot', smarts: 58, fitness: 40, clean: true, stress: 5, stability: 74 });

const CAREERS_BY_ID = Object.fromEntries(CAREERS.map(c => [c.id, c]));

// Invented employers, by field.
const EMPLOYERS = {
  service: ['Bright & Daughters', 'Corner Lane Stores', 'The Copper Kettle', 'Swiftlock', 'Marigold Group'], kitchen: ['The Long Table', 'Salt Cellar', 'Oak & Ember'],
  trades: ['Hollis & Sons', 'Plumb Line', 'Ironbridge Works', 'Fairweather Building'], office: ['Northway Partners', 'Pell Associates', 'Harrow House', 'Lattice Group'],
  tech: ['Papercrane', 'Bluepoint Systems', 'Oddly Useful', 'Foxglove Labs'], health: ['St Brigid Hospital', 'Riverbank Clinic', 'Lakeshore Health'],
  public: ['the city', 'the county', 'the state'], law: ['Vance & Okoro', 'Marsh Whitlock', 'Tilly Crane LLP'], education: ['Elm Road School', 'Harbor Academy', 'the university'],
  science: ['the Greyfield Institute', 'Tern Research', 'Hollow Hill Lab'], creative: ['yourself', 'Paper Moon Studio', 'the Third Floor'], media: ['The Harbor Post', 'Radio Nine', 'The Lantern'],
  finance: ['Greywater Capital', 'First Harbor Bank', 'Corbel & Finch'], engineering: ['Span & Arch', 'Keystone Engineering', 'Aldgate Dynamics'], property: ['Key & Lintel', 'Threshold Homes'], aviation: ['Heron Air', 'Skylark Airways']
};
~~~~

## Step 3.4: Edit `js/data.js`, line 114

FIND (starts at line 114):

~~~~js
const COLLEGE_YEARS = 4;

// req: 'none' | 'highschool' | 'college'. major: required college major.
// stress: yearly stress pressure from the job (2 = neutral).
const CAREERS = [
  { id: 'retail',    ladder: ['Retail Associate', 'Shift Lead', 'Store Manager'],          salary: [24000, 31000, 52000],   req: 'none', stress: 2 },
  { id: 'barista',   ladder: ['Barista', 'Head Barista', 'Cafe Manager'],                   salary: [22000, 28000, 45000],   req: 'none', stress: 2 },
  { id: 'warehouse', ladder: ['Warehouse Worker', 'Forklift Operator', 'Warehouse Supervisor'], salary: [30000, 38000, 55000], req: 'none', stress: 3, minFitness: 30 },
  { id: 'cook',      ladder: ['Line Cook', 'Sous Chef', 'Head Chef'],                       salary: [28000, 42000, 70000],   req: 'none', stress: 4 },
  { id: 'driver',    ladder: ['Delivery Driver', 'Route Lead', 'Fleet Manager'],            salary: [32000, 40000, 60000],   req: 'none', stress: 3 },
  { id: 'artist',    ladder: ['Freelance Artist', 'Working Artist', 'Renowned Artist'],     salary: [18000, 45000, 120000],  req: 'none', stress: 2, minCreative: 35, hobby: 'painting' },
  { id: 'musician',  ladder: ['Busker', 'Session Musician', 'Recording Artist'],             salary: [15000, 45000, 150000],  req: 'none', stress: 3, minCreative: 40, hobby: 'guitar' },
  { id: 'writer',    ladder: ['Freelance Writer', 'Staff Writer', 'Bestselling Author'],     salary: [20000, 50000, 180000],  req: 'none', stress: 2, minCreative: 45, hobby: 'writing' },
  { id: 'office',    ladder: ['Office Assistant', 'Office Coordinator', 'Office Manager'],  salary: [34000, 44000, 65000],   req: 'highschool', stress: 2 },
  { id: 'police',    ladder: ['Police Officer', 'Detective', 'Police Captain'],             salary: [52000, 72000, 105000],  req: 'highschool', stress: 5, minFitness: 50, cleanRecord: true },
  { id: 'electrician', ladder: ['Apprentice Electrician', 'Electrician', 'Master Electrician'], salary: [38000, 62000, 90000], req: 'highschool', stress: 3 },
  { id: 'teacher',   ladder: ['Teacher', 'Senior Teacher', 'Principal'],                    salary: [46000, 60000, 98000],   req: 'college', major: 'education', stress: 4 },
  { id: 'nurse',     ladder: ['Nurse', 'Charge Nurse', 'Nurse Practitioner'],               salary: [64000, 80000, 118000],  req: 'college', major: 'nursing', stress: 5 },
  { id: 'accountant', ladder: ['Junior Accountant', 'Accountant', 'Finance Director'],      salary: [55000, 75000, 140000],  req: 'college', major: 'business', stress: 3 },
  { id: 'programmer', ladder: ['Junior Developer', 'Software Engineer', 'Engineering Lead'], salary: [72000, 115000, 175000], req: 'college', major: 'cs', stress: 4 },
  { id: 'engineer',  ladder: ['Junior Engineer', 'Engineer', 'Chief Engineer'],             salary: [68000, 98000, 150000],  req: 'college', major: 'engineering', stress: 4 },
  { id: 'designer',  ladder: ['Junior Designer', 'Designer', 'Creative Director'],          salary: [45000, 68000, 125000],  req: 'college', major: 'arts', stress: 3, minCreative: 45 },
  { id: 'lawyer',    ladder: ['Associate Lawyer', 'Senior Associate', 'Partner'],           salary: [85000, 140000, 260000], req: 'college', major: 'law', stress: 5, minSmarts: 60 },
  { id: 'doctor',    ladder: ['Resident Doctor', 'Physician', 'Chief of Medicine'],         salary: [65000, 210000, 340000], req: 'college', major: 'medicine', stress: 5, minSmarts: 70 }
];
const CAREERS_BY_ID = Object.fromEntries(CAREERS.map(c => [c.id, c]));

const RENT_PER_YEAR = 15000;
~~~~

REPLACE WITH:

~~~~js
const COLLEGE_YEARS = 4;

const RENT_PER_YEAR = 15000;
~~~~

## Step 3.5: Create `js/economy.js` (34 lines)

Create the file with the Write tool. Use exactly this content.

~~~~js
/* ============================================================
   SECOND CHANCE - the economy
   s.economy = { phase, score, left }. It sets how many jobs there
   are, how hard interviews get, raises, layoffs, house prices and
   business sales.
   ============================================================ */

const PHASES = {
  boom: { label: 'Boom', score: 82, next: ['growth', 'slowdown'], text: 'Everyone is hiring. Everyone is a genius.' },
  growth: { label: 'Growth', score: 64, next: ['boom', 'slowdown', 'growth'], text: 'Steady work, steady prices.' },
  slowdown: { label: 'Slowdown', score: 46, next: ['recession', 'growth'], text: 'Shops are quieter. Bosses are louder.' },
  recession: { label: 'Recession', score: 26, next: ['recovery', 'recession'], text: 'Jobs are scarce, and so is patience.' },
  recovery: { label: 'Recovery', score: 52, next: ['growth', 'growth', 'boom'], text: 'The signs in the windows are changing back.' }
};
function freshEconomy() { return { phase: 'growth', score: 64, left: rand(2, 5) }; }
function economyOf(s) { return s.economy || (s.economy = freshEconomy()); }
// 1 in an ordinary year, about 0.75 in a recession, about 1.2 in a boom.
function economyFactor(s) { return 1 + (economyOf(s).score - 60) / 130; }

registerSystem({
  id: 'economy', order: 2,
  init: s => { s.economy = freshEconomy(); }, migrate: s => { economyOf(s); }, heir: (oldS, ns) => { ns.economy = Object.assign({}, economyOf(oldS)); },
  year(s) {
    const e = economyOf(s);
    e.left--;
    if (e.left <= 0) {
      const next = pick(PHASES[e.phase].next);
      if (next !== e.phase && s.person.age >= 14) log(s, `The economy turned: ${PHASES[next].label.toLowerCase()}. ${PHASES[next].text}`, 'money');
      e.phase = next;
      e.left = next === 'recession' ? rand(1, 3) : rand(2, 6);
    }
    e.score = clamp(Math.round(e.score + (PHASES[e.phase].score - e.score) * 0.6 + rand(-5, 5)), 5, 95);
  }
});
~~~~

## Step 3.6: Edit `js/events_young.js`, line 71

FIND (starts at line 71):

~~~~js
young('science_fair', 8, 13, 'The science fair', 'You have a poster board, two weeks and a volcano-shaped hole in your imagination.', [
~~~~

REPLACE WITH:

~~~~js
young('poster_board', 8, 13, 'The science fair', 'You have a poster board, two weeks and a volcano-shaped hole in your imagination.', [
~~~~

## Step 3.7: Edit `js/events_young.js`, line 95

FIND (starts at line 95):

~~~~js
young('lost_tooth', 6, 8, 'A gap in the front', 'The tooth is out. There is a market for teeth, and you have heard the prices vary.', [
~~~~

REPLACE WITH:

~~~~js
young('gap_tooth', 6, 8, 'A gap in the front', 'The tooth is out. There is a market for teeth, and you have heard the prices vary.', [
~~~~

## Step 3.8: Edit `js/main.js`, line 120

FIND (starts at line 120):

~~~~js
function uiPerson(pid, act) { commit(doPersonAction(G, pid, act)); }
function uiApply(i) { commit(applyForJob(G, i)); }
~~~~

REPLACE WITH:

~~~~js
function uiPerson(pid, act) { commit(doPersonAction(G, pid, act)); }
~~~~

## Step 3.9: Edit `js/sim.js`, line 89

FIND (starts at line 89):

~~~~js
}

/* ---------------- Work ---------------- */

function jobSalary(job) {
  const career = CAREERS_BY_ID[job.careerId];
  return Math.round(career.salary[job.level] * (job.raise || 1) * (job.partTime ? 0.4 : 1));
}

function jobTitle(job) {
  const career = CAREERS_BY_ID[job.careerId];
  return (job.partTime ? 'Part-time ' : '') + career.ladder[job.level];
}

function yearWork(s) {
  const p = s.person;
  const job = p.job;
  if (!job) return;
  const career = CAREERS_BY_ID[job.careerId];

  job.years++;
  job.levelYears++;
  job.performance = clamp(Math.round(job.performance + rand(-7, 6) + (p.stats.smarts - 50) / 20 - (p.stats.stress > 75 ? 6 : 0)), 0, 100);
  adjust(s, { stress: career.stress - 2 + (job.partTime ? -1 : 0) });

  if (!job.partTime && job.performance >= 75 && job.levelYears >= 2 && job.level < career.ladder.length - 1 && chance(0.5)) {
    job.level++;
    job.levelYears = 0;
    job.performance = clamp(job.performance - 20, 30, 100);
    log(s, `You were promoted to ${career.ladder[job.level]}! New salary: ${fmtMoney(jobSalary(job))}.`, 'career');
    adjust(s, { happiness: 8 });
  } else if (job.performance < 15 && chance(0.6)) {
    log(s, `You were fired from your job as ${jobTitle(job)}.`, 'career');
    p.job = null;
    adjust(s, { happiness: -12, stress: 8 });
  }
}

function meetsJobRequirements(s, career) {
  const p = s.person;
  if (career.req === 'highschool' && p.education.level === 'none') return 'Needs a high school diploma';
  if (career.req === 'college') {
    if (p.education.level !== 'college') return 'Needs a college degree';
    if (career.major && p.education.major !== career.major) {
      const m = MAJORS.find(x => x.id === career.major);
      return `Needs a degree in ${m ? m.label : career.major}`;
    }
  }
  if (career.cleanRecord && p.crime.record > 0) return 'Needs a clean criminal record';
  if (career.minSmarts && p.stats.smarts < career.minSmarts) return `Needs Smarts ${career.minSmarts}+`;
  if (career.minFitness && p.stats.fitness < career.minFitness) return `Needs Fitness ${career.minFitness}+`;
  if (career.minCreative && p.stats.creative < career.minCreative) return `Needs Creative ${career.minCreative}+`;
  if (career.hobby && !(p.hobbies && p.hobbies.active.includes(career.hobby))) {
    const h = typeof HOBBIES_BY_ID !== 'undefined' ? HOBBIES_BY_ID[career.hobby] : null;
    return `Needs the ${h ? h.label : career.hobby} hobby`;
  }
  return null;
}

function refreshJobBoard(s) {
  const p = s.person;
  if (p.age < 16 || p.retired || p.prison) { s.jobBoard = []; return; }
  const teen = p.age < 18;
  const pool = CAREERS.filter(c => !teen || c.req === 'none');
  const picks = [];
  const shuffled = pool.slice().sort(() => Math.random() - 0.5);
  // Always surface at least one job the player qualifies for, if any exist.
  // Graduates always see the job their degree is for.
  const qualified = shuffled.filter(c => !meetsJobRequirements(s, c));
  const degreeJob = qualified.find(c => c.major && c.major === p.education.major);
  if (degreeJob) picks.push(degreeJob);
  if (qualified.length && !picks.includes(qualified[0])) picks.push(qualified[0]);
  for (const c of shuffled) {
    if (picks.length >= 6) break;
    if (!picks.includes(c)) picks.push(c);
  }
  s.jobBoard = picks.map(c => ({ careerId: c.id, partTime: teen }));
}

/* ---------------- Money ---------------- */
~~~~

REPLACE WITH:

~~~~js
}

/* ---------------- Money ---------------- */
~~~~

## Step 3.10: Edit `js/sim.js`, line 98

FIND (starts at line 98):

~~~~js
  if (p.job) income += jobSalary(p.job) * TAKE_HOME_RATE;
~~~~

REPLACE WITH:

~~~~js
  if (p.job) income += jobSalary(p.job) * TAKE_HOME_RATE * (1 - (p.job.partTime ? 0 : p.job.pension || 0) / 100);
~~~~

## Step 3.11: Create `js/specialisms.js` (223 lines)

Create the file with the Write tool. Use exactly this content.

~~~~js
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
    ['criminal', 'Criminal', 'Liberty, drama, vending machine dinners.', 0.8], ['family', 'Family', 'The worst week of other people\'s lives.', 0.85], ['civil', 'Civil disputes', 'Fences, contracts, grudges.', 1],
    ['property', 'Property', 'Quiet, steady, stapled.', 1], ['ip', 'Ideas and patents', 'Who thought of it first.', 1.2], ['corporate', 'Corporate deals', 'You will see the sunrise from the office.', 1.45]] },
  meters: [['advocacy', 'Advocacy', 20, -1], ['drafting', 'Drafting', 20, -1], ['clients', 'Clients', 15, -2], ['name', 'Reputation', 40, -1]],
  actions: [
    ['case', 'Take a case', 'Win it and people hear about it.', 'advocacy', { advocacy: 6, name: 8, output: 8, progress: 8, win: 1 }, 'The jury was out for eleven minutes. You counted.', { advocacy: 4, name: -4, stress: 5, win: -1 }, 'You lost. Your client thanked you, which was worse.'],
    ['study', 'Study the law', 'Read until the words move.', null, { advocacy: 4, drafting: 6, smarts: 1 }, 'You found a ruling from 1954 that nobody else had opened since 1955.'],
    ['network', 'Work the room', 'Clients come from people.', 'looks', { clients: 10, boss: 4 }, 'You left with four cards and one real conversation.', { clients: 2, stress: 3 }, 'You talked for an hour to a man who sold printers.'],
    ['probono', 'Take one for free', 'Someone who cannot pay.', 'advocacy', { karma: 8, name: 7, advocacy: 4, win: 1 }, 'She kept her home. She sends you a cake every June.', { karma: 7, advocacy: 3, win: -1 }, 'You lost, and she held your hand on the steps.'],
    ['publish', 'Write an article', 'Forty footnotes.', 'drafting', { name: 10, drafting: 4 }, 'A judge quoted it. You bought the newspaper twice.', { drafting: 3 }, 'It was read by both of its editors.']] });

spec('police', { careers: ['police'], title: 'The job',
  choose: { title: 'Choose your unit', options: [['patrol', 'Patrol', 'The city, one street at a time.', 1], ['detective', 'Detectives', 'Slow work and cold coffee.', 1.12], ['narcotics', 'Narcotics', 'Money, doors and long memories.', 1.15], ['traffic', 'Traffic', 'You have heard every excuse.', 0.98], ['fraud', 'Fraud', 'The crimes are in the spreadsheets.', 1.1]] },
  meters: [['casework', 'Casework', 20, -1], ['trust', 'Street trust', 45, -1], ['squad', 'Squad', 50, -2], ['trauma', 'What stays with you', 5, 4, true]],
  actions: [
    ['shift', 'Work a hard shift', 'Anything can happen.', 'fitness', { casework: 5, squad: 6, output: 7, trauma: 4 }, 'You talked a man down from a bridge with a story about soup.', { health: -7, trauma: 9, squad: 4 }, 'It went wrong on a staircase. You were lucky, they said.'],
    ['investigate', 'Work a case', 'Close it and it counts.', 'casework', { casework: 8, progress: 12, win: 1 }, 'It was the brother. It was in the receipts all along.', { casework: 4, stress: 4, win: -1 }, 'It went cold. You kept the photo in your desk.'],
    ['community', 'Walk the neighbourhood', 'Without a reason.', null, { trust: 10, karma: 4 }, 'A shopkeeper told you something she had never told a uniform.'],
    ['envelope', 'Accept an envelope', 'Someone would like you to be somewhere else.', 'crime', { money: 9000, crime: 5, karma: -8, heat: 8, trust: -6 }, 'You were somewhere else. It was that easy.', { crime: 2, karma: -8, heat: 25, boss: -20 }, 'The man with the envelope worked for Internal Affairs.'],
    ['talk', 'Talk to someone', 'About what you have seen.', null, { trauma: -22, stress: -8, happiness: 3 }, 'You said it out loud. The room did not fall down.']],
  year: (s, j) => { if (j.skill.trauma > 60) { adjust(s, { stress: 6, happiness: -5 }); return 'You wake at four most nights now.'; } } });

spec('tech', { careers: ['programmer', 'webdev', 'datasci', 'security', 'gamedev', 'itsupport'], title: 'The codebase',
  choose: { title: 'Choose a direction', options: [['product', 'Product', 'Things people can see.', 1], ['platform', 'Platform', 'Things nobody sees until they stop.', 1.08], ['ai', 'Machine learning', 'You teach it, and then it surprises you.', 1.22], ['startup', 'Small company', 'Less pay, more keys to the building.', 0.88]] },
  meters: [['velocity', 'Speed', 45, -2], ['quality', 'Quality', 45, -2], ['debt', 'Technical debt', 20, 6, true], ['open', 'Open source name', 5, -1]],
  actions: [
    ['ship', 'Ship it', 'Fast, visible, a little untidy.', 'velocity', { velocity: 6, debt: 9, output: 10, progress: 8, win: 1 }, 'It went out on a Friday, and nothing happened, which is the best that can happen.', { debt: 8, stress: 7, win: -1 }, 'It went out on a Friday. You came in on Saturday.'],
    ['refactor', 'Clean it up', 'Nobody will thank you.', null, { debt: -18, quality: 8, output: 2 }, 'You deleted nine thousand lines. It felt like opening a window.'],
    ['sideproject', 'Build something in the open', 'Your evenings, your name on it.', 'smarts', { open: 14, smarts: 2, creative: 2 }, 'Strangers in four countries depend on it now. One of them is rude.', { open: 3, stress: 4 }, 'It has one star. It is yours.'],
    ['mentor', 'Teach a junior', 'The slowest way to go faster.', null, { quality: 5, boss: 5, karma: 3, progress: 5 }, 'They fixed a bug you had been stepping around for a year.'],
    ['equity', 'Sell your old shares', 'Whatever they are worth today.', 'open', { money: 15000 }, 'Somebody bought the company, and so, a little, you.', { money: 400 }, 'They were worth a nice dinner.']],
  year: (s, j) => { if (j.skill.debt > 75) { j.performance = clamp(j.performance - 8, 0, 100); return 'Everything you touch at work breaks something else.'; } } });

spec('medicine', { careers: ['doctor', 'nurse', 'paramedic', 'vet', 'dentist', 'therapist', 'pharmacist'], title: 'The ward',
  choose: { title: 'Choose where you work', options: [['general', 'General practice', 'Everybody, with everything.', 1], ['emergency', 'Emergency', 'You will never sit down again.', 1.08], ['surgery', 'Surgery', 'Quiet hands, loud music.', 1.35], ['children', 'Children', 'Small patients, large parents.', 1], ['private', 'Private clinic', 'Thicker carpets.', 1.3]] },
  meters: [['skill', 'Clinical skill', 25, -1], ['bedside', 'Bedside manner', 40, -1], ['research', 'Research', 5, -1], ['fatigue', 'Fatigue', 20, 8, true]],
  actions: [
    ['hard', 'Take the hard case', 'If you are good enough.', 'skill', { skill: 7, output: 8, progress: 10, happiness: 5, win: 1 }, 'They walked out on their own. They waved at the wrong window.', { skill: 5, happiness: -9, stress: 8, win: -1 }, 'You did everything right. You went and sat in the stairwell.'],
    ['sit', 'Sit with a patient', 'You do not have time. Do it anyway.', null, { bedside: 10, karma: 5, fatigue: 2 }, 'He told you about his boat. In the morning the bed was made.'],
    ['nights', 'Cover the nights', 'Extra pay, extra everything.', null, { money: 6000, fatigue: 16, skill: 4, boss: 6 }, 'At four in the morning the whole hospital breathes together.'],
    ['trial', 'Join a study', 'Slow work that could matter.', 'smarts', { research: 14, progress: 6 }, 'Your name is ninth of eleven on a paper that changed a dose.', { research: 3 }, 'It proved that it did not work, which is also an answer.'],
    ['rest', 'Take real time off', 'With the phone in a drawer.', null, { fatigue: -30, stress: -10, happiness: 4 }, 'You slept for eleven hours and woke up a person.']],
  year: (s, j) => { if (j.skill.fatigue > 75) { adjust(s, { health: -4 }); if (chance(0.3)) { j.bond = clamp(j.bond - 12, 0, 100); return 'Tired, you wrote down the wrong dose. A nurse caught it.'; } } } });

spec('finance', { careers: ['analyst', 'banker', 'trader', 'accountant', 'teller'], title: 'The desk',
  choose: { title: 'Choose your desk', options: [['clients', 'Clients', 'Lunches and trust.', 1], ['deals', 'Deals', 'Other people\'s companies.', 1.2], ['markets', 'Markets', 'Every minute has a number.', 1.25], ['risk', 'Risk', 'You are paid to say no.', 0.95]] },
  meters: [['book', 'Track record', 35, -2], ['clients', 'Client list', 20, -2], ['nerve', 'Nerve', 40, 0], ['limit', 'Risk you are carrying', 20, 5, true]],
  actions: [
    ['deal', 'Close a big deal', 'Bonus if it lands.', 'book', { book: 9, progress: 12, money: 12000, stress: 6, win: 1 }, 'It closed at ten past three in the morning. Somebody cried, professionally.', { book: -6, stress: 9, win: -1 }, 'It died in the last meeting over a comma.'],
    ['bet', 'Take a big position', 'Your nerve against the world.', 'nerve', { money: 25000, limit: 18, nerve: 5, win: 1 }, 'You were right, early and alone. The bonus had a comma in it.', { limit: 24, boss: -14, stress: 12, win: -1 }, 'You were right eventually. They do not pay for eventually.'],
    ['court', 'Look after a client', 'Remember the names of their children.', 'looks', { clients: 10, boss: 3 }, 'They moved the whole account because you remembered the dog.', { clients: 2 }, 'You called the husband by the first husband\'s name.'],
    ['unwind', 'Cut your risk', 'Sleep better, earn less.', null, { limit: -25, stress: -5 }, 'You closed three positions and slept for the first time since March.'],
    ['tip', 'Use something you should not know', 'You overheard it. That is not a defence.', 'crime', { money: 60000, crime: 5, karma: -8, heat: 12 }, 'It went up on Thursday, as you had heard it would.', { heat: 35, karma: -8, stress: 14, boss: -25 }, 'Somebody else was reading the same messages: a regulator.']],
  year: (s, j) => { if (j.skill.limit > 70 && chance(0.4)) { j.performance = clamp(j.performance - 22, 0, 100); j.bond = clamp(j.bond - 10, 0, 100); return 'The market turned on what you were holding. It was a long, silent afternoon.'; } } });

spec('teaching', { careers: ['teacher', 'assistant', 'lecturer'], title: 'Your class',
  meters: [['control', 'The room', 40, -2], ['results', 'Results', 45, -2], ['inspire', 'Spark', 35, -2]],
  actions: [
    ['lesson', 'Try something new', 'It might be chaos.', 'creative', { inspire: 10, happiness: 4, output: 6, win: 1 }, 'They did not hear the bell.', { control: -6, stress: 5 }, 'There is still paint on the ceiling.'],
    ['drill', 'Drill for the exam', 'Not beautiful. Effective.', null, { results: 10, inspire: -4, progress: 6 }, 'The results went up. So did the sighing.'],
    ['difficult', 'Reach the difficult one', 'Third row, hood up.', 'control', { karma: 7, control: 7, inspire: 5, win: 1 }, 'Years later they told you it was the day you did not shout.', { stress: 5, control: -3 }, 'They walked out. You left the door open.'],
    ['trip', 'Run a school trip', 'Forty children, one coach.', null, { inspire: 7, stress: 7, boss: 6 }, 'You came back with forty-one. It took an hour to work out why.']] });

spec('trades', { careers: ['electrician', 'plumber', 'carpenter', 'mechanic', 'builder', 'welder', 'gardener', 'surveyor', 'engineer', 'civileng', 'aerospace', 'architect'], title: 'Your work',
  choose: { title: 'Choose your kind of work', options: [['homes', 'Homes', 'Tea, dogs, opinions.', 1], ['sites', 'Big sites', 'Mud and overtime.', 1.12], ['repairs', 'Repairs', 'Nobody rings when it is working.', 1.05], ['craft', 'Fine work', 'Slow, and people stroke it.', 0.95]] },
  meters: [['craft', 'Craft', 30, -1], ['wordmouth', 'Word of mouth', 25, -2], ['wear', 'Wear and tear', 10, 3, true]],
  actions: [
    ['bigjob', 'Take on a big job', 'Good money if it holds.', 'craft', { craft: 6, money: 5000, output: 8, progress: 9, win: 1 }, 'You drove past it on Sundays for years, slowly.', { craft: 4, money: -1500, wordmouth: -8, win: -1 }, 'You did it twice, and were paid for it once.'],
    ['perfect', 'Do it properly', 'Longer than they are paying for.', null, { craft: 8, wordmouth: 7 }, 'Nobody will ever see the back of it. You know.'],
    ['cashjob', 'Weekend cash job', 'No paperwork.', null, { money: 3500, wear: 8, heat: 2 }, 'You were paid in an envelope and a jar of chutney.'],
    ['apprentice', 'Train an apprentice', 'You were useless once, too.', null, { karma: 4, boss: 6, wear: -6, progress: 5 }, 'They hold the torch exactly where you want it now.']],
  year: (s, j) => { if (j.skill.wear > 65) { adjust(s, { health: -3, fitness: -2 }); return 'Your knees have started forecasting the weather.'; } } });

spec('kitchen', { careers: ['cook', 'baker', 'waiter', 'barista', 'hotel'], title: 'The kitchen',
  meters: [['palate', 'Palate', 30, -1], ['pace', 'Pace', 40, -2], ['heatk', 'Pressure', 30, 5, true]],
  actions: [
    ['special', 'Put your own dish on', 'Your name, in chalk.', 'palate', { palate: 7, creative: 3, output: 9, progress: 10, win: 1 }, 'It sold out by eight. Someone asked who made it.', { palate: 4, happiness: -4, win: -1 }, 'It came back, mostly.'],
    ['rush', 'Run the rush', 'Two hundred covers, one of you.', 'pace', { pace: 8, output: 8, boss: 6, heatk: 8 }, 'It was a dance, and nobody fell over.', { heatk: 14, stress: 7, health: -2 }, 'Table nine is still waiting.'],
    ['eat', 'Eat somewhere better', 'Research, with wine.', null, { palate: 8, money: -180, happiness: 4 }, 'You wrote "burnt butter??" on your arm.'],
    ['calm', 'Bring the temperature down', 'No shouting for a month.', null, { heatk: -25, stress: -5, boss: 2 }, 'People began to sing. It was awful. It was lovely.']] });

spec('service', { careers: ['soldier', 'firefighter', 'prison', 'guard'], title: 'Your unit',
  meters: [['drill', 'Training', 35, -2], ['unit', 'The people beside you', 45, -2], ['medals', 'Commendations', 0, 0], ['scars', 'What it cost', 5, 3, true]],
  actions: [
    ['callout', 'Go in first', 'Somebody has to.', 'drill', { unit: 9, medals: 10, output: 9, progress: 10, scars: 5, win: 1 }, 'You came out carrying more than you went in with. They made you stand still for a photograph.', { health: -12, scars: 14, unit: 7, win: -1 }, 'You do not remember the ambulance. You remember the ceiling.'],
    ['train', 'Train hard', 'Again. And again.', null, { drill: 10, fitness: 3 }, 'You can do it blindfolded. You have done it blindfolded.'],
    ['bond', 'Look after your own', 'Letters, lifts, listening.', null, { unit: 10, karma: 3, happiness: 3 }, 'You drove six hours to stand at the back of a wedding.'],
    ['tour', 'Volunteer for a posting', 'Away, for a year.', 'fitness', { money: 14000, medals: 6, progress: 14, scars: 9, stress: 7 }, 'You came home brown and quiet, and slept on the floor for a week.', { health: -10, scars: 16, money: 14000 }, 'You came home early, by air, lying down.']],
  year: (s, j) => { if (j.skill.scars > 60) { adjust(s, { stress: 5, happiness: -4 }); return 'Fireworks are not for you any more.'; } } });

spec('studio', { careers: ['artist', 'musician', 'writer', 'photographer', 'designer', 'filmcrew', 'journalist', 'presenter', 'marketer', 'events'], title: 'Your work',
  choose: { title: 'Choose who you work for', options: [['self', 'Yourself', 'Free, and frightening.', 0.9], ['agency', 'An agency', 'Deadlines, and biscuits.', 1.1], ['press', 'The press', 'By five o\'clock, or not at all.', 1], ['stars', 'Famous people', 'They have people. You are now people.', 1.25]] },
  meters: [['craft', 'Craft', 30, -1], ['buzz', 'Buzz', 15, -4], ['block', 'The blank page', 15, 5, true]],
  actions: [
    ['piece', 'Make something good', 'It decides how long it takes.', 'craft', { craft: 6, buzz: 9, creative: 2, output: 9, progress: 8, win: 1 }, 'Someone put it on a wall in a city you have never visited.', { block: 10, happiness: -4, win: -1 }, 'You put it in the cupboard with its face to the wall.'],
    ['commission', 'Take the boring commission', 'It pays.', null, { money: 4000, block: 5, output: 5 }, 'It was for a bathroom company. You gave the taps a certain sadness.'],
    ['party', 'Go to the opening', 'Warm wine, cold people.', 'looks', { buzz: 11, stress: 2 }, 'You said one funny thing to the right person.', { happiness: -2 }, 'You talked to the coat rack attendant, who was the best person there.'],
    ['walk', 'Do nothing on purpose', 'It is part of the work.', null, { block: -22, stress: -6, creative: 1 }, 'On day four, by the canal, it arrived.']],
  year: (s, j) => { if (j.skill.block > 70) { j.performance = clamp(j.performance - 9, 0, 100); return 'Nothing has come for months. You have cleaned everything.'; } } });

/* ---------------- Engine ---------------- */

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
  return isMeter ? chance(clamp(0.35 + j.skill[key] / 160, 0.2, 0.95)) : statCheck(s.person.stats[key], 42);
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
    const good = d.meters.filter(m => !m[4]);
    const avg = good.reduce((t, m) => t + j.skill[m[0]], 0) / good.length;
    j.progress = clamp(Math.round(j.progress + (avg - 35) / 8), 0, 100);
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
~~~~

## Step 3.12: Edit `js/ui.js`, line 446

FIND (starts at line 446):

~~~~js
});

/* ---------------- Career tab ---------------- */

function renderCareer() {
  const p = G.person;
  const e = p.education;
  const used = k => usedThisYear(G, 'career_' + k);
  const btn = (act, label, cls) => used(act) ? `<span class="muted small done">${label}: done</span>` : `<button class="${cls || ''}" onclick="uiCareer('${act}')">${label}</button>`;

  let eduHtml = `<div class="kv"><span class="muted">Status</span><span>${statusLines()[0][1]}</span></div>`;
  if (p.age >= 18 && !e.enrolled) {
    if (e.level === 'none') eduHtml += `<div class="row">${btn('ged', 'Take the GED ($300)')}</div>`;
    else if (e.level === 'highschool') eduHtml += `<div class="row"><button onclick="uiCareer('college')">Apply to college</button></div>`;
  }
  if (e.enrolled === 'college') eduHtml += `<div class="row">${btn('drop_out', 'Drop out')}</div>`;
  if (p.debt > 0) eduHtml += `<div class="row"><span class="muted small">Debt: ${fmtMoney(p.debt)} (5%/yr interest)</span><button onclick="uiPayDebt()">Pay off what you can</button></div>`;

  let jobHtml;
  if (p.job) {
    const job = p.job;
    jobHtml = `
      <div class="kv"><span class="muted">Title</span><span>${jobTitle(job)}</span></div>
      <div class="kv"><span class="muted">Salary</span><span>${fmtMoney(jobSalary(job))}/yr</span></div>
      <div class="kv"><span class="muted">Years</span><span>${job.years}</span></div>
      ${statBar('Performance', job.performance)}
      <div class="row wrap">
        ${btn('work_hard', 'Work harder')}
        ${btn('raise', 'Ask for a raise')}
        ${btn('quit', 'Quit')}
        ${p.age >= 60 ? btn('retire', 'Retire') : ''}
      </div>
      <div class="muted small">Strong performance for 2+ years can earn a promotion.</div>
    `;
  } else if (p.retired) {
    jobHtml = `<div>You're retired. Pension: ${fmtMoney(p.pension)}/yr.</div>`;
  } else if (p.age < 16) {
    jobHtml = '<div class="muted">You can start working at 16.</div>';
  } else {
    jobHtml = '<div class="muted">You are not working.</div>';
  }

  const board = G.jobBoard.length ? G.jobBoard.map((post, i) => {
    const c = CAREERS_BY_ID[post.careerId];
    const blocker = meetsJobRequirements(G, c);
    const applied = usedThisYear(G, 'apply_' + c.id);
    const salary = Math.round(c.salary[0] * (post.partTime ? 0.4 : 1));
    return `<div class="item">
      <div class="item-info"><div class="item-title">${post.partTime ? 'Part-time ' : ''}${c.ladder[0]}</div>
        <div class="muted small">${fmtMoney(salary)}/yr${blocker ? ` &middot; <span class="warn">${blocker}</span>` : ''}</div></div>
      ${applied ? '<span class="muted small done">Applied</span>' : `<button onclick="uiApply(${i})">Apply</button>`}
    </div>`;
  }).join('') : '<div class="muted">No openings for you right now.</div>';

  return `
    ${p.prison ? `<div class="card prison-card"><h2>Prison</h2><div>You're serving time for ${p.prison.reason}. ${p.prison.yearsLeft} year${p.prison.yearsLeft > 1 ? 's' : ''} left. Check Activities for what you can do inside.</div></div>` : ''}
    <div class="card"><h2>Education</h2>${eduHtml}${p.age >= 5 ? '<div class="row"><button onclick="uiTab(\'school\')">Open School</button></div>' : ''}</div>
    <div class="card"><h2>Job</h2>${jobHtml}</div>
    ${renderStreetsCard()}
    ${p.age >= 16 && !p.retired ? `<div class="card"><h2>Job Openings</h2><div class="muted small">New openings every year.</div>${board}</div>` : ''}
  `;
}

/* ---------------- Settings ---------------- */
~~~~

REPLACE WITH:

~~~~js
});

/* ---------------- Settings ---------------- */
~~~~

## Step 3.13: Create `js/work.js` (527 lines)

Create the file with the Write tool. Use exactly this content.

~~~~js
/* ============================================================
   SECOND CHANCE - working life
   Job board, interviews, internships, the work dashboard,
   promotions, colleagues, pensions and getting fired.

   job = { careerId, employer, level, years, levelYears, partTime,
           performance (output), progress (to promotion), raise,
           bond (with the boss), burnout, warnings, team: [], pension,
           skill: {}, spec }      skill and spec belong to specialisms.js
   person gains workYears, experience { field: years }, workHistory [],
   pensionPot, interns { field: age it ends }
   ============================================================ */

function jobSalary(job) {
  const career = CAREERS_BY_ID[job.careerId];
  const spec = typeof specPay === 'function' ? specPay(job) : 1;
  return Math.round(career.salary[job.level] * (job.raise || 1) * spec * (job.partTime ? 0.4 : 1) * (job.hours === 'four' ? 0.92 : 1));
}
function jobTitle(job) {
  const career = CAREERS_BY_ID[job.careerId];
  return (job.partTime ? 'Part-time ' : '') + (job.partTime ? career.name.toLowerCase() : career.ladder[job.level]);
}

/* ---------------- Requirements ---------------- */

// Every reason you can't have this job yet. Empty means you qualify.
function jobBlockers(s, c) {
  const p = s.person;
  const e = p.education;
  const out = [];
  const min = Math.min(c.minAge || 16, c.teen ? 15 : 99);
  if (p.age < min) out.push(`Needs age ${min}`);
  if (c.req === 'highschool' && e.level === 'none') out.push('Needs a high school diploma');
  if (c.req === 'college' && e.level !== 'college') out.push('Needs a college degree');
  else if (c.req === 'college' && c.majors && !c.majors.includes(e.major)) out.push(`Needs a degree in ${c.majors.slice(0, 3).map(id => MAJORS.find(m => m.id === id).label).join(' or ')}`);
  if (c.minTier && e.level === 'college' && (e.place ? PLACES_BY_ID[e.place].tier : 2) < c.minTier && !(e.postgrad || []).length) out.push('Needs a stronger university, or a postgraduate degree');
  if (c.postgrad && !(e.postgrad || []).includes(c.postgrad) && !(e.postgrad || []).includes('doctorate')) out.push(`Needs ${POSTGRAD_BY_ID[c.postgrad].label.toLowerCase()}`);
  if (c.cert && !(e.certs || []).includes(c.cert)) out.push(`Needs the ${CERTS_BY_ID[c.cert].label.toLowerCase()} certificate`);
  if (c.cleanRecord && p.crime.record > 0) out.push('Needs a clean criminal record');
  for (const [k, stat, name] of [['minSmarts', 'smarts', 'Smarts'], ['minCreative', 'creative', 'Creative'], ['minFitness', 'fitness', 'Fitness'], ['minLooks', 'looks', 'Looks']]) {
    if (c[k] && p.stats[stat] < c[k]) out.push(`Needs ${name} ${c[k]} (you have ${Math.round(p.stats[stat])})`);
  }
  if (c.hobby && !(p.hobbies && p.hobbies.active.includes(c.hobby))) {
    const h = HOBBIES_BY_ID[c.hobby];
    out.push(`Needs the ${h ? h.label.toLowerCase() : c.hobby} hobby`);
  }
  return out;
}
function meetsJobRequirements(s, c) { return jobBlockers(s, c)[0] || null; }

/* ---------------- The job board ---------------- */

function refreshJobBoard(s) {
  const p = s.person;
  if (p.age < 15 || p.retired || p.prison) { s.jobBoard = []; return; }
  const young = p.age < 18;
  const pool = CAREERS.filter(c => !young || c.teen).sort(() => Math.random() - 0.5);
  const size = young ? 5 : Math.round(12 + economyOf(s).score / 4);
  const open = pool.filter(c => !jobBlockers(s, c).length);
  // At least three you could get, and always one that uses your degree.
  const picks = open.filter(c => c.majors && c.majors.includes(p.education.major)).slice(0, 3);
  for (const c of open) if (picks.length < 6 && !picks.includes(c)) picks.push(c);
  for (const c of pool) if (picks.length < size && !picks.includes(c)) picks.push(c);
  s.jobBoard = picks.map(c => ({ careerId: c.id, partTime: young, employer: pick(EMPLOYERS[c.field]) }));
}

// Chance in percent. `score` is 0-3 good interview answers.
function hireChance(s, c, partTime, score) {
  const p = s.person;
  const e = p.education;
  let v = 28 + score * 12 + (economyOf(s).score - 55) / 4;
  v += clamp((p.stats.smarts - (c.minSmarts || 30)) / 3, -5, 12) + clamp((p.stats.looks - 50) / 8, -4, 5);
  v += Math.min(15, ((p.experience || {})[c.field] || 0) * 3);
  if (e.level === 'college' && e.place) v += PLACES_BY_ID[e.place].bonus;
  if ((e.certs || []).some(id => CERTS_BY_ID[id].fields.includes(c.field))) v += 10;
  if (e.postgrad && e.postgrad.length) v += 5;
  if (p.interns && p.interns[c.field] >= p.age) v += 25;
  v -= p.crime.record * 8 + (p.law && p.law.heat > 40 ? 10 : 0);
  if (partTime) v += 25;
  return Math.round(clamp(v, 5, 96));
}

const INTERVIEW_QUESTIONS = [
  ['Tell us about yourself.', ['A short story that ends at this job', 1], ['Everything, in order, from birth', 0], ['Three strengths, one example each', 1], ['"What would you like to know?"', 0]],
  ['Why did you leave your last place?', ['"I wanted to learn more than they could teach me."', 1], ['"The manager was a fool."', 0], ['"It was time, and I left it tidy."', 1], ['A long silence', 0]],
  ['What is your biggest weakness?', ['"I work too hard."', 0], ['A real one, and what you do about it', 1], ['"Chocolate."', 0], ['"I take on too much. I have started making lists."', 1]],
  ['Describe a mistake you made.', ['The real one, and what you changed after', 1], ['"I have never made one."', 0], ['One that was mostly somebody else', 0], ['A small one, told well', 1]],
  ['Two people on your team will not speak to each other.', ['Talk to each of them alone first', 1], ['Email everybody', 0], ['Give them one job that needs both', 1], ['Wait for one of them to leave', 0]],
  ['Everything is late. What do you do first?', ['Tell the people it affects', 1], ['Find out who is to blame', 0], ['Work out what can be dropped', 1], ['Work all night and say nothing', 0]],
  ['Where do you see yourself in five years?', ['"In your chair."', 0], ['"Better at this, and teaching it to someone."', 1], ['"Running something small, and running it well."', 1], ['"Alive, I hope."', 0]],
  ['A customer is shouting at you.', ['Let them finish, then ask one question', 1], ['Shout back, but politely', 0], ['Give them something free', 0], ['Agree with the part that is true', 1]],
  ['How much do you want to be paid?', ['A number, with a reason', 1], ['"As much as possible."', 0], ['Ask what the range is', 1], ['"I would do it for nothing."', 0]],
  ['Do you have any questions for us?', ['"What does a bad week look like here?"', 1], ['"No."', 0], ['"How many holidays do I get?"', 0], ['"What would you want me to fix first?"', 1]]
];

registerPopup('interview', (s, idx, round, score, qs) => {
  const post = s.jobBoard[idx];
  if (!post) return null;
  const q = INTERVIEW_QUESTIONS[qs[round]];
  return {
    title: `Interview at ${post.employer}`, text: `Question ${round + 1} of ${qs.length}. "${q[0]}"`,
    options: q.slice(1).map(a => ({ label: a[0], act: 'interview_answer', args: [idx, round, score + a[1], qs] })), close: null
  };
});
registerAct('apply', (s, idx) => {
  const err = applyBlocker(s, idx);
  if (err) return { ok: false, text: err };
  const post = s.jobBoard[idx];
  if (post.partTime) return applyForJob(s, idx);
  const qs = INTERVIEW_QUESTIONS.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, 3);
  return { popup: 'interview', args: [idx, 0, 0, qs] };
});
registerAct('interview_answer', (s, idx, round, score, qs) => round + 1 < qs.length ? { popup: 'interview', args: [idx, round + 1, score, qs] } : applyForJob(s, idx, score));

function applyBlocker(s, idx) {
  const p = s.person;
  const post = s.jobBoard[idx];
  if (!post) return 'That opening is gone.';
  if (p.prison) return 'Not from in here.';
  if (p.education.enrolled && !post.partTime) return 'You can only work part-time while you study.';
  if (usedThisYear(s, 'apply_' + post.careerId)) return "You've already applied there this year.";
  if ((s.applied || 0) >= 4) return 'Four applications a year is enough for anyone. Try again next year.';
  const b = meetsJobRequirements(s, CAREERS_BY_ID[post.careerId]);
  return b ? `${b}.` : null;
}

// Resolve an application. score: good answers out of 3 (2 if not given).
function applyForJob(s, idx, score) {
  const p = s.person;
  const err = applyBlocker(s, idx);
  if (err) return { ok: false, text: err };
  const post = s.jobBoard[idx];
  const c = CAREERS_BY_ID[post.careerId];
  markUsed(s, 'apply_' + c.id);
  s.applied = (s.applied || 0) + 1;
  const odds = hireChance(s, c, post.partTime, score === undefined ? 2 : score);
  if (rand(1, 100) > odds) {
    const text = `${cap(post.employer)} went with somebody else. ${pick(['They said it was close.', 'They kept your umbrella.', 'They will keep your details on file, which is a drawer.'])}`;
    log(s, `You interviewed to be a ${c.name.toLowerCase()} and did not get it.`, 'career');
    return { ok: true, title: 'No luck', text };
  }
  startJob(s, c, post);
  s.jobBoard.splice(idx, 1);
  const text = `You got the job. ${jobTitle(p.job)} at ${post.employer}, ${fmtMoney(jobSalary(p.job))} a year.`;
  return { ok: true, title: 'You start Monday', text };
}

function startJob(s, c, post) {
  const p = s.person;
  const prev = p.job;
  if (prev) endJob(s, 'left for something new');
  const known = (p.experience || {})[c.field] || 0;
  // Experience in the field lets you start higher up.
  const level = post.partTime ? 0 : clamp(Math.floor(known / 4), 0, 3);
  p.job = freshJob(c, { level, partTime: !!post.partTime, employer: post.employer });
  adjust(s, { happiness: 6 });
  log(s, `You started work as ${jobTitle(p.job)} at ${post.employer}, on ${fmtMoney(jobSalary(p.job))} a year.`, 'career');
}
function freshJob(c, x) {
  return Object.assign({ careerId: c.id, employer: pick(EMPLOYERS[c.field]), level: 0, years: 0, levelYears: 0, partTime: false, performance: 55, progress: 0, raise: 1,
    bond: 50, burnout: 0, warnings: 0, pension: 5, hours: 'office', skill: {}, spec: null, team: freshTeam(), v: 2 }, x || {});
}
const TEAM_ROLES = { mentor: 'Mentor', ally: 'Ally', rival: 'Rival' };
function freshTeam() {
  return Object.keys(TEAM_ROLES).map(role => {
    const gender = pick(['male', 'female']);
    return { role, first: firstNameFor(gender), last: pick(LAST_NAMES), bond: role === 'rival' ? rand(20, 45) : rand(40, 65) };
  });
}
function endJob(s, why) {
  const p = s.person;
  if (!p.job) return;
  p.workHistory.push({ title: jobTitle(p.job), employer: p.job.employer, years: p.job.years, pay: jobSalary(p.job), why });
  if (p.workHistory.length > 12) p.workHistory.shift();
  p.job = null;
}

/* ---------------- Internships ---------------- */

const INTERNSHIPS = [
  { id: 'tech', label: 'Software internship', field: 'tech', pay: 12000, smarts: 50 }, { id: 'law', label: 'Law clerkship', field: 'law', pay: 16000, smarts: 60 },
  { id: 'finance', label: 'Bank summer scheme', field: 'finance', pay: 15000, smarts: 58 }, { id: 'health', label: 'Hospital placement', field: 'health', pay: 9000, smarts: 48 },
  { id: 'office', label: 'Marketing placement', field: 'office', pay: 10000, smarts: 42 }, { id: 'engineering', label: 'Engineering placement', field: 'engineering', pay: 14000, smarts: 52 },
  { id: 'creative', label: 'Studio runner', field: 'creative', pay: 7000, creative: 45 }, { id: 'media', label: 'Newsroom internship', field: 'media', pay: 7500, smarts: 42 },
  { id: 'trades', label: 'Trade apprenticeship', field: 'trades', pay: 17000, fitness: 25 }, { id: 'science', label: 'Lab placement', field: 'science', pay: 9000, smarts: 55 }
];
registerPopup('internships', s => ({
  title: 'Internships', text: 'A year of making tea next to the job you want. You get +25 on interviews in that field for three years.',
  options: INTERNSHIPS.map(i => {
    const st = s.person.stats;
    const short = ['smarts', 'creative', 'fitness'].find(k => i[k] && st[k] < i[k]);
    return { label: i.label, desc: JOB_FIELDS[i.field], fx: [[`${fmtMoney(i.pay)} stipend`], ['Hiring +25']], act: 'intern', args: [i.id],
      locked: usedThisYear(s, 'intern') ? 'One a year.' : short ? `Needs ${cap(short)} ${i[short]}. You have ${Math.round(st[short])}.` : s.person.job && !s.person.job.partTime ? 'You have a full-time job.' : null };
  })
}));
registerAct('intern', (s, id) => {
  const p = s.person;
  const i = INTERNSHIPS.find(x => x.id === id);
  if (!i || usedThisYear(s, 'intern')) return null;
  markUsed(s, 'intern');
  p.money += i.pay;
  p.interns[i.field] = p.age + 3;
  adjust(s, { stress: 6, smarts: 1 });
  log(s, `You did a ${i.label.toLowerCase()}.`, 'career');
  return { ok: true, text: pick(['By August they let you touch something important.', 'You learned the work, and also how everyone takes their coffee.', 'Someone senior remembered your name. You wrote theirs on your hand.']) };
});

/* ---------------- Work actions ---------------- */

const WORK_ACTIONS = {
  hard: { label: 'Work harder', desc: 'More output, more progress, more strain.', fx: [['Output +'], ['Stress +6', 'down']],
    run: (s, j) => { j.performance = clamp(j.performance + rand(8, 14), 0, 100); j.progress = clamp(j.progress + 12, 0, 100); j.burnout = clamp(j.burnout + 10, 0, 100); adjust(s, { stress: 6 }); return pick(['You were first in and last out. The cleaner knows your birthday.', 'You carried the project over the line and then carried its boxes.']); } },
  coast: { label: 'Take it easy', desc: 'Do the job and go home.', fx: [['Stress -8'], ['Output -6', 'down']],
    run: (s, j) => { j.performance = clamp(j.performance - 6, 0, 100); j.burnout = clamp(j.burnout - 20, 0, 100); adjust(s, { stress: -8, happiness: 3 }); return 'You left at five, every day, in daylight.'; } },
  learn: { label: 'Learn a new skill', desc: 'Pay for a course that helps the next promotion.', cost: 1500, fx: [['Progress +15'], ['Smarts +']],
    run: (s, j) => { j.progress = clamp(j.progress + 15, 0, 100); adjust(s, { smarts: 2 }); return 'You came back with a folder, a badge and two useful ideas.'; } },
  boss: { label: 'Lunch with the boss', desc: 'Gets you noticed, for better or worse.', fx: [['Boss +']],
    run: (s, j) => { const ok = statCheck((s.person.stats.looks + s.person.stats.smarts) / 2, 45); j.bond = clamp(j.bond + (ok ? 12 : -6), 0, 100); return ok ? 'You talked about sailing. You have never been on a boat.' : 'You had the soup. It was not a day for soup.'; } }
};

registerAct('work', (s, id) => {
  const p = s.person;
  const a = WORK_ACTIONS[id];
  if (!p.job || !a || p.prison) return null;
  if (usedThisYear(s, 'work_' + id)) return { ok: false, text: "You've already done that this year." };
  if (a.cost && p.money < a.cost) return { ok: false, text: `Needs ${fmtMoney(a.cost)}. You have ${fmtMoney(p.money)}.` };
  markUsed(s, 'work_' + id);
  if (a.cost) p.money -= a.cost;
  const before = [p.job.performance, p.job.progress];
  const text = a.run(s, p.job);
  const d = [p.job.performance - before[0], p.job.progress - before[1]];
  return { ok: true, title: a.label, text: `${text}${d[0] ? ` Output ${d[0] > 0 ? '+' : ''}${Math.round(d[0])}.` : ''}${d[1] ? ` Promotion progress +${Math.round(d[1])}.` : ''}` };
});

function promotionOdds(s) {
  const j = s.person.job;
  return Math.round(clamp(j.progress * 0.5 + j.performance * 0.25 + (j.bond - 50) / 3 + (economyOf(s).score - 55) / 5, 5, 92));
}
registerPopup('promotion', s => {
  const j = s.person.job;
  if (!j) return null;
  const c = CAREERS_BY_ID[j.careerId];
  const top = j.level >= c.ladder.length - 1;
  return {
    title: 'Ask for promotion', text: top ? 'There is nothing above you but the roof.' : `Next: ${c.ladder[j.level + 1]}, from ${fmtMoney(c.salary[j.level + 1])}. Progress ${Math.round(j.progress)} of 100, output ${Math.round(j.performance)}.`, meter: j.progress || 1,
    options: top ? [] : [{ label: 'Make your case', desc: `About a ${promotionOdds(s)}% chance. A no costs you some standing.`, act: 'promotion_ask', args: [],
      locked: usedThisYear(s, 'work_promo') ? 'You asked this year.' : j.progress < 50 ? 'Needs progress of 50. Good work builds it every year.' : null }]
  };
});
registerAct('promotion_ask', s => {
  const j = s.person.job;
  if (!j || usedThisYear(s, 'work_promo') || j.progress < 50) return null;
  markUsed(s, 'work_promo');
  if (rand(1, 100) <= promotionOdds(s)) { promote(s); return { ok: true, title: 'Promoted', text: `You are now ${jobTitle(j)} on ${fmtMoney(jobSalary(j))} a year. The chair is worse. The door is better.` }; }
  j.progress = clamp(j.progress - 15, 0, 100);
  j.bond = clamp(j.bond - 5, 0, 100);
  adjust(s, { happiness: -4 });
  return { ok: true, title: 'Not this time', text: '"You are very nearly there," they said, and looked at the clock.' };
});
function promote(s) {
  const j = s.person.job;
  const c = CAREERS_BY_ID[j.careerId];
  if (j.level >= c.ladder.length - 1) return;
  const before = jobSalary(j);
  j.level++;
  j.levelYears = 0;
  j.progress = 0;
  j.raise = Math.max(1, (j.raise || 1) * 0.94);
  if (jobSalary(j) < before) j.raise *= before / jobSalary(j);
  adjust(s, { happiness: 9 });
  log(s, `You were promoted to ${jobTitle(j)}, on ${fmtMoney(jobSalary(j))} a year.`, 'career');
}

registerPopup('raise', s => {
  const j = s.person.job;
  if (!j) return null;
  const used = usedThisYear(s, 'work_raise') ? 'You asked this year.' : null;
  return {
    title: 'Ask for a raise', text: `You earn ${fmtMoney(jobSalary(j))} a year. How do you open?`,
    options: [
      { label: 'With results', desc: 'Best when your output is high.', act: 'raise_ask', args: ['results'], locked: used },
      { label: 'With the market', desc: 'Best in good times, and if you did your homework.', act: 'raise_ask', args: ['market'], locked: used },
      { label: 'With loyalty', desc: 'Best after five years or more.', act: 'raise_ask', args: ['loyalty'], locked: used }
    ]
  };
});
registerAct('raise_ask', (s, how) => {
  const j = s.person.job;
  if (!j || usedThisYear(s, 'work_raise')) return null;
  markUsed(s, 'work_raise');
  const base = { results: j.performance - 25, market: economyOf(s).score - 10 + s.person.stats.smarts / 5, loyalty: 15 + j.years * 7 }[how] + (j.bond - 50) / 3;
  const strong = rand(1, 100) <= clamp(base, 8, 90);
  return { popup: 'raise_offer', args: [strong ? rand(5, 9) : rand(0, 3)] };
});
registerPopup('raise_offer', (s, pct) => pct < 1
  ? { title: 'A slow shake of the head', text: '"Not this year." It was said kindly, which made it worse.', options: [{ label: 'Take it well', act: 'raise_done', args: [0, false] }], close: null }
  : { title: `They offer ${pct}%`, text: `That would make it ${fmtMoney(jobSalary(s.person.job) * (1 + pct / 100))} a year.`, close: null,
    options: [{ label: 'Accept', act: 'raise_done', args: [pct, false] }, { label: `Ask for ${pct * 2}%`, desc: 'They may agree, or take the offer back.', act: 'raise_done', args: [pct * 2, true] }] });
registerAct('raise_done', (s, pct, pushy) => {
  const j = s.person.job;
  if (!j) return null;
  if (!pct) return null;
  if (pushy && rand(1, 100) > 42 + (j.bond - 50) / 2) { j.bond = clamp(j.bond - 8, 0, 100); return { ok: true, title: 'Too far', text: 'The offer went back in the drawer. You heard it click.' }; }
  j.raise = (j.raise || 1) * (1 + pct / 100);
  adjust(s, { happiness: 5 });
  log(s, `You got a ${pct}% raise.`, 'career');
  return { ok: true, title: 'Agreed', text: `You now earn ${fmtMoney(jobSalary(j))} a year.` };
});

registerPopup('hours', s => !s.person.job ? null : ({
  title: 'Change how you work',
  options: [['office', 'In the office', 'Boss notices you more.'], ['home', 'From home', 'Less stress, slower promotion.'], ['four', 'Four-day week', '8% less pay, much less stress.']].map(([id, label, desc]) =>
    ({ label, desc, act: 'hours_set', args: [id], locked: s.person.job && s.person.job.hours === id ? 'This is what you do now.' : usedThisYear(s, 'work_hours') ? 'You asked this year.' : null }))
}));
registerAct('hours_set', (s, id) => {
  const j = s.person.job;
  if (!j) return null;
  markUsed(s, 'work_hours');
  if (id !== 'office' && rand(1, 100) > 45 + j.performance / 3) { j.bond = clamp(j.bond - 3, 0, 100); return { ok: true, text: 'They would love to, they said, but not in this quarter, or any other.' }; }
  j.hours = id;
  return { ok: true, text: { office: 'You got your desk back, and somebody else\'s mug.', home: 'Your commute is now eleven steps.', four: 'Fridays belong to you.' }[id] };
});
registerPopup('pension', s => !s.person.job ? null : ({
  title: 'Workplace pension', text: `Pot: ${fmtMoney(s.person.pensionPot || 0)}. Your employer adds 3%, and it grows about 5% a year. You draw on it when you retire.`,
  options: [0, 3, 5, 8, 15].map(p => ({ label: p ? `Pay in ${p}%` : 'Opt out', desc: p ? `${fmtMoney(jobSalary(s.person.job) * p / 100)} a year from your pay.` : 'You lose the employer money too.', act: 'pension_set', args: [p], locked: s.person.job.pension === p ? 'Your choice now.' : null }))
}));
registerAct('pension_set', (s, p) => { if (s.person.job) s.person.job.pension = p; return { popup: 'pension' }; });

registerPopup('colleague', (s, i) => {
  const c = s.person.job && s.person.job.team[i];
  if (!c) return null;
  const used = usedThisYear(s, 'team_' + i) ? 'You had your moment this year.' : null;
  const o = [{ label: 'Buy them a coffee', desc: 'Small, and it adds up.', act: 'team', args: [i, 'coffee'], locked: used }];
  if (c.role === 'mentor') o.push({ label: 'Ask for advice', desc: 'They have made all the mistakes already.', act: 'team', args: [i, 'advice'], locked: used });
  if (c.role === 'rival') o.push({ label: 'Clear the air', desc: 'It could go either way.', act: 'team', args: [i, 'truce'], locked: used }, { label: 'Undermine them', desc: 'Quietly. It works until it does not.', act: 'team', args: [i, 'undermine'], locked: used });
  if (c.role === 'ally') o.push({ label: 'Cover for each other', desc: 'You both get more done.', act: 'team', args: [i, 'cover'], locked: used });
  if (c.bond >= 70 && c.role !== 'rival') o.push({ label: 'See them outside work', desc: 'They become a friend.', act: 'team', args: [i, 'friend'], locked: used });
  return { title: `${c.first} ${c.last}`, text: `${TEAM_ROLES[c.role]}. Bond ${Math.round(c.bond)}.`, meter: c.bond || 1, options: o };
});
registerAct('team', (s, i, what) => {
  const j = s.person.job;
  const c = j && j.team[i];
  if (!c || usedThisYear(s, 'team_' + i)) return null;
  markUsed(s, 'team_' + i);
  const up = v => { c.bond = clamp(c.bond + v, 0, 100); };
  if (what === 'coffee') { up(rand(6, 12)); return { ok: true, text: `${c.first} takes it black, as it turns out.` }; }
  if (what === 'advice') { up(5); j.progress = clamp(j.progress + 10, 0, 100); return { ok: true, text: `"Finish things," said ${c.first}. "Nobody finishes things." Promotion progress +10.` }; }
  if (what === 'cover') { up(6); j.performance = clamp(j.performance + 7, 0, 100); adjust(s, { stress: -3 }); return { ok: true, text: `Between you and ${c.first}, there was one very good employee. Output +7.` }; }
  if (what === 'truce') { if (statCheck(s.person.stats.karma, 45)) { up(30); if (c.bond >= 55) c.role = 'ally'; return { ok: true, text: `It turned out ${c.first} thought you hated them.` }; } up(-8); return { ok: true, text: `${c.first} said there was no problem, twice, with a smile like a drawer.` }; }
  if (what === 'undermine') {
    if (statCheck(s.person.stats.crime + 15, 45)) { up(-15); j.progress = clamp(j.progress + 14, 0, 100); adjust(s, { karma: -5, crime: 2 }); return { ok: true, text: `A date moved in a calendar. ${c.first} missed the meeting that mattered. Promotion progress +14.` }; }
    up(-20); j.bond = clamp(j.bond - 15, 0, 100); adjust(s, { karma: -5, stress: 6 }); return { ok: true, text: 'The email went to the wrong person, who was the right person.' };
  }
  const f = addPerson(s, 'friend', { first: c.first, last: c.last, age: clamp(s.person.age + rand(-8, 8), 18, 70), closeness: 60, job: CAREERS_BY_ID[j.careerId].name });
  ensureTalk(f);
  j.team[i] = Object.assign(freshTeam().find(x => x.role === c.role), { bond: 45 });
  return { ok: true, text: `You and ${c.first} went for one drink. It was four. You have a new friend.` };
});

// Every field has one thing that pays and should not be done.
const TEMPTATIONS = { service: 'Skim the till', kitchen: 'Sell stock out the back', trades: 'Do cash jobs with their tools', office: 'Pad your expenses', tech: 'Sell user data', health: 'Take medicine from the store', public: 'Take a bribe', law: 'Move client money', education: 'Sell exam papers', science: 'Fake a result', creative: 'Sell copied work', media: 'Take money for a story', finance: 'Trade on a secret', engineering: 'Sign off a bad part', property: 'Hide the damp', aviation: 'Carry a package' };
registerAct('tempt', s => {
  const p = s.person;
  const j = p.job;
  if (!j || usedThisYear(s, 'work_tempt')) return null;
  markUsed(s, 'work_tempt');
  const take = Math.round(jobSalary(j) * rand(8, 25) / 100);
  if (statCheck(p.stats.crime + 20, 50)) {
    p.money += take;
    adjust(s, { crime: 4, karma: -6, stress: 4 });
    addLawHeat(s, 6);
    return { ok: true, title: TEMPTATIONS[CAREERS_BY_ID[j.careerId].field], text: `Nobody noticed. ${fmtMoney(take)}, and a habit of checking behind you.` };
  }
  adjust(s, { crime: 2, karma: -6, stress: 12 });
  const place = j.employer;
  endJob(s, 'dismissed');
  openCase(s, 'theft from an employer', 1);
  log(s, `You were caught stealing from ${place} and dismissed.`, 'crime');
  return null;
});

function quitJob(s, how) {
  const p = s.person;
  if (!p.job) return { ok: false, text: "You don't have a job." };
  const t = jobTitle(p.job);
  endJob(s, 'resigned');
  adjust(s, how === 'loud' ? { happiness: 8, stress: -12, karma: -2 } : { stress: -6 });
  const text = how === 'loud' ? 'You said everything you had been saving, from the top of the stairs.' : 'You shook hands, returned the key and took your plant.';
  log(s, `You left your job as ${t}.`, 'career');
  return { ok: true, text };
}
registerPopup('quit', () => ({ title: 'Leave your job?', options: [{ label: 'Give notice', desc: 'Politely, with a cake.', act: 'quit', args: ['notice'] }, { label: 'Walk out', desc: 'Loudly. It will feel wonderful for a week.', act: 'quit', args: ['loud'] }], close: 'Stay' }));
registerAct('quit', (s, how) => quitJob(s, how));
registerAct('retire', s => {
  const p = s.person;
  if (!p.job || p.age < 55) return null;
  const work = Math.min(40, p.workYears || 0) / 40;
  p.pension = Math.round(jobSalary(p.job) * 0.32 * work + (p.pensionPot || 0) / 18);
  const t = jobTitle(p.job);
  endJob(s, 'retired');
  p.retired = true;
  s.jobBoard = [];
  adjust(s, { happiness: 10, stress: -15 });
  log(s, `You retired as ${t}, with ${fmtMoney(p.pension)} a year.`, 'milestone');
  return { ok: true, title: 'The last day', text: `There was a card with forty names on it, and a clock, which seemed unkind. You will have ${fmtMoney(p.pension)} a year.` };
});

/* ---------------- Every year ---------------- */

function yearWork(s) {
  const p = s.person;
  const j = p.job;
  s.applied = 0;
  if (!j) {
    if (p.age >= 19 && !p.retired && !p.education.enrolled && !p.prison && !(typeof hasVenture === 'function' && hasVenture(s))) adjust(s, { happiness: -3 });
    return;
  }
  const c = CAREERS_BY_ID[j.careerId];
  if (j.partTime && p.age >= 18 && !p.education.enrolled) {
    j.partTime = false;
    log(s, `You finished studying, so ${j.employer} gave you full hours: ${jobTitle(j)}, ${fmtMoney(jobSalary(j))} a year.`, 'career');
  }
  p.workYears = (p.workYears || 0) + 1;
  p.experience[c.field] = (p.experience[c.field] || 0) + (j.partTime ? 0.5 : 1);
  j.years++;
  j.levelYears++;
  const drag = p.stats.stress > 75 ? 6 : 0;
  j.performance = clamp(Math.round(j.performance + (58 - j.performance) * 0.12 + rand(-6, 6) + (p.stats.smarts - 50) / 20 - drag - (j.burnout > 70 ? 8 : 0)), 0, 100);
  j.burnout = clamp(j.burnout - 6 + (p.stats.stress > 65 ? 12 : 0) - (j.hours === 'home' ? 4 : j.hours === 'four' ? 10 : 0), 0, 100);
  adjust(s, { stress: c.stress - 2 - (j.partTime ? 1 : 0) - (j.hours === 'four' ? 3 : j.hours === 'home' ? 1 : 0) });
  if (!j.partTime) j.progress = clamp(Math.round(j.progress + (j.performance - 35) / 4 + (j.hours === 'home' ? -3 : 0)), 0, 100);
  j.team.forEach(t => { t.bond = clamp(t.bond - 3, 0, 100); });
  // Pension: your share comes out of pay in yearMoney.
  if (!j.partTime && j.pension > 0) p.pensionPot = Math.round((p.pensionPot || 0) * 1.05 + jobSalary(j) * (j.pension + 3) / 100);
  else if (p.pensionPot) p.pensionPot = Math.round(p.pensionPot * 1.05);
  // A raise for good work, when there is money about.
  if (j.performance >= 68 && chance(0.5 * economyFactor(s))) { const r = rand(2, 5); j.raise = (j.raise || 1) * (1 + r / 100); }
  if (!j.partTime && j.progress >= 100 && j.levelYears >= 2 && j.level < c.ladder.length - 1 && chance(0.55)) promote(s);
  // Losing it: bad work, or bad times.
  if (j.performance < 25) {
    j.warnings++;
    if (j.warnings >= 2 && chance(0.6)) { loseJob(s, `You were fired as ${jobTitle(j)}.`, 'fired'); return; }
    log(s, 'You had a written warning at work. They had it framed in their minds.', 'career');
  } else if (j.warnings) j.warnings--;
  if (!j.partTime && chance((100 - c.stability) / 100 * (economyOf(s).score < 40 ? 0.14 : 0.03))) {
    const pay = Math.round(jobSalary(j) * Math.min(1, j.years / 12));
    p.money += pay;
    loseJob(s, `${cap(j.employer)} let people go, and you were one of them. You got ${fmtMoney(pay)} on the way out.`, 'laid off');
  }
}
function loseJob(s, text, why) {
  log(s, text, 'career');
  endJob(s, why);
  adjust(s, { happiness: -12, stress: 8 });
}

/* ---------------- Old saves ---------------- */

function ensureWork(s) {
  const p = s.person;
  p.experience = p.experience || {};
  p.workHistory = p.workHistory || [];
  p.interns = p.interns || {};
  p.pensionPot = p.pensionPot || 0;
  p.workYears = p.workYears || (p.job ? p.job.years : 0);
  s.jobBoard = (s.jobBoard || []).filter(x => CAREERS_BY_ID[x.careerId]);
  s.jobBoard.forEach(x => { x.employer = x.employer || pick(EMPLOYERS[CAREERS_BY_ID[x.careerId].field]); });
  if (p.job && !CAREERS_BY_ID[p.job.careerId]) p.job = null;
  // Three-level jobs from before this phase become levels 1, 3 and 5.
  if (p.job && !p.job.v) p.job = freshJob(CAREERS_BY_ID[p.job.careerId], Object.assign({}, p.job, { level: [0, 2, 4][p.job.level] || 0, v: 2 }));
}
registerSystem({ id: 'work', order: 8, init: ensureWork, migrate: ensureWork, heir: (oldS, ns) => ensureWork(ns) });

/* ---------------- The Career screen ---------------- */

let BOARD_OPEN_ONLY = true;
let BOARD_FIELD = 'all';
function uiBoard(key, v) { if (key === 'open') BOARD_OPEN_ONLY = v; else BOARD_FIELD = v; render(); }

function renderCareer() {
  const p = G.person;
  const eco = economyOf(G);
  const j = p.job;
  const kv = (k, v) => `<div class="kv"><span class="muted">${k}</span><span>${v}</span></div>`;
  if (p.prison) return `<div class="card"><h2>Prison</h2><div>You're serving time for ${p.prison.reason}. ${p.prison.yearsLeft} year${p.prison.yearsLeft > 1 ? 's' : ''} left.</div></div>`;
  let html = `<div class="card"><h2>The economy: ${PHASES[eco.phase].label}</h2><div class="muted">${PHASES[eco.phase].text}</div>${statBar('Confidence', eco.score)}</div>`;
  if (j) {
    const c = CAREERS_BY_ID[j.careerId];
    const act = (id, a) => { const used = usedThisYear(G, 'work_' + id); return optionButton({ label: a.label, desc: a.desc, fx: (a.fx || []).concat(a.cost ? [[fmtMoney(a.cost), 'cost']] : []), act: 'work', args: [id], locked: used ? 'Done this year.' : a.cost && p.money < a.cost ? `Needs ${fmtMoney(a.cost)}. You have ${fmtMoney(p.money)}.` : null }); };
    html += `<div class="card"><h2>${esc(jobTitle(j))}</h2><div class="muted">${esc(cap(j.employer))}, ${JOB_FIELDS[c.field].toLowerCase()}</div>
      ${kv('Pay before tax', `${fmtMoney(jobSalary(j))} a year`)}${kv('Time here', `${j.years} year${j.years === 1 ? '' : 's'}`)}
      ${statBar('Output', j.performance)}${j.partTime ? '' : statBar('Progress to promotion', j.progress)}${statBar('Boss', j.bond)}${statBar('Burnout', j.burnout, true)}
      ${j.warnings ? `<div class="warn small">You have ${j.warnings} warning${j.warnings > 1 ? 's' : ''}.</div>` : ''}</div>
      ${typeof renderSpecialism === 'function' && !j.partTime ? renderSpecialism(G) : ''}
      <div class="card"><h2>This year at work</h2><div class="opts">${Object.entries(WORK_ACTIONS).map(([id, a]) => act(id, a)).join('')}
        ${j.partTime ? '' : optionButton({ label: 'Ask for promotion', desc: `Progress ${Math.round(j.progress)} of 100.`, act: 'popup_open', args: ['promotion'] })}
        ${optionButton({ label: 'Ask for a raise', desc: 'Pick your argument.', act: 'popup_open', args: ['raise'] })}
        ${optionButton({ label: TEMPTATIONS[c.field], desc: 'Pays well. Ends jobs, and worse.', fx: [['Heat', 'down']], act: 'tempt', args: [], locked: usedThisYear(G, 'work_tempt') ? 'Done this year.' : null })}</div></div>
      <div class="card"><h2>People at work</h2>${j.team.map((t, i) => `<button class="person" ${actAttr('popup_open', 'colleague', i)}><span class="avatar">${renderAvatar({ skin: hashId(t.first + t.last) % 6, hair: hashId(t.last) % 6, style: hashId(t.first) % 6 }, 38, i)}</span>
        <span class="person-info"><span class="item-title">${esc(t.first)} ${esc(t.last)}</span><span class="muted small" style="display:block">${TEAM_ROLES[t.role]}, bond ${Math.round(t.bond)}</span></span></button>`).join('')}</div>
      <div class="card"><h2>Terms</h2>${j.partTime ? '' : kv('Pension', `${j.pension}% (pot ${fmtMoney(p.pensionPot)})`)}${kv('Hours', { office: 'In the office', home: 'From home', four: 'Four-day week' }[j.hours])}
        <div class="row wrap">${j.partTime ? '' : actBtn('Pension', 'popup_open', ['pension']) + actBtn('Hours', 'popup_open', ['hours'])}${actBtn('Leave', 'popup_open', ['quit'])}${p.age >= 55 && !j.partTime ? actBtn('Retire', 'retire', []) : ''}</div></div>`;
  } else if (p.retired) html += `<div class="card"><h2>Retired</h2>${kv('Pension', `${fmtMoney(p.pension)} a year`)}</div>`;
  else html += `<div class="card"><h2>Looking for work</h2><div class="muted">${p.age < 15 ? 'You can work part-time from 15.' : `Smarts ${Math.round(p.stats.smarts)}, Creative ${Math.round(p.stats.creative)}, Fitness ${Math.round(p.stats.fitness)}. ${EDUCATION_LABELS[p.education.level]}.`}</div></div>`;
  html += typeof renderStreetsCard === 'function' ? renderStreetsCard() : '';
  if (p.age >= 15 && !p.retired) html += renderJobBoard();
  if (p.workHistory.length) html += `<div class="card"><h2>Work history</h2>${p.workHistory.slice().reverse().map(w => kv(esc(w.title), `${w.years} yr, ${fmtMoney(w.pay)}, ${w.why}`)).join('')}</div>`;
  return html;
}

function renderJobBoard() {
  const p = G.person;
  const rows = G.jobBoard.map((x, i) => ({ x, i, c: CAREERS_BY_ID[x.careerId], b: jobBlockers(G, CAREERS_BY_ID[x.careerId]) }));
  const shown = rows.filter(r => (!BOARD_OPEN_ONLY || !r.b.length) && (BOARD_FIELD === 'all' || r.c.field === BOARD_FIELD)).sort((a, b) => a.b.length - b.b.length || b.c.salary[0] - a.c.salary[0]);
  const fields = [...new Set(rows.map(r => r.c.field))];
  const chip = (on, label, code) => `<button class="chip ${on ? 'on' : ''}" onclick="${code}">${label}</button>`;
  return `<div class="card"><h2>Job board</h2><div class="muted small">${rows.length} openings this year. ${rows.filter(r => !r.b.length).length} you qualify for. Four applications a year.</div>
    <div class="chips" style="margin-top:8px">${chip(BOARD_OPEN_ONLY, 'I qualify', 'uiBoard(\'open\', true)')}${chip(!BOARD_OPEN_ONLY, 'Show all', 'uiBoard(\'open\', false)')}</div>
    <div class="chips" style="margin:8px 0">${chip(BOARD_FIELD === 'all', 'Any field', 'uiBoard(\'field\', \'all\')')}${fields.map(f => chip(BOARD_FIELD === f, JOB_FIELDS[f], `uiBoard('field', '${f}')`)).join('')}</div>
    <div class="opts">${shown.map(({ x, i, c, b }) => {
      const k = x.partTime ? 0.4 : 1;
      const used = usedThisYear(G, 'apply_' + c.id) ? 'You applied this year.' : p.education.enrolled && !x.partTime ? 'Only part-time work while you study.' : null;
      return optionButton({ label: `${x.partTime ? 'Part-time ' : ''}${x.partTime ? c.name.toLowerCase() : c.name}`, desc: `${cap(x.employer)}. Steady: ${c.stability >= 75 ? 'very' : c.stability >= 50 ? 'fairly' : 'not very'}.`, act: 'apply', args: [i],
        fx: [[`${fmtMoney(c.salary[0] * k)} to start`], ...(x.partTime ? [] : [[`${fmtMoney(c.salary[c.salary.length - 1])} at the top`]])], locked: b.length ? `${b.join('. ')}.` : used });
    }).join('') || '<div class="muted">Nothing here right now. Try "Show all" to see what you could work toward.</div>'}</div>
    ${p.age >= 17 && p.age <= 28 ? `<div class="row wrap">${actBtn('Internships', 'popup_open', ['internships'])}</div>` : ''}</div>`;
}
~~~~

## Step 3.14: Edit `css/theme.css`, line 34

FIND (starts at line 34):

~~~~css
.app { max-width: 560px; margin: 0 auto; padding: 10px 10px calc(var(--nav-h) + 24px); display: grid; gap: 12px; }
~~~~

REPLACE WITH:

~~~~css
.app { max-width: 560px; margin: 0 auto; padding: 10px 10px calc(var(--nav-h) + 24px); display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
.app > * { min-width: 0; }
~~~~

## Step 3.15: Edit `css/theme.css`, line 128

FIND (starts at line 128):

~~~~css
.item:last-child { border-bottom: 0; } .item-info { flex: 1; min-width: 0; } .item-title { font: 650 16px/1.35 var(--serif); }
~~~~

REPLACE WITH:

~~~~css
.item:last-child { border-bottom: 0; } .item-info { flex: 1; min-width: 0; } .item-title { font: 650 16px/1.35 var(--serif); }
button.opt, .card button.opt { font-weight: 400; padding: 11px 13px; font-size: 15px; }
.card .kv button { padding: 6px 12px; }
~~~~

## Step 3.16: Edit `index.html`, line 14

FIND (starts at line 14):

~~~~html
  <script src="js/data.js"></script>
~~~~

REPLACE WITH:

~~~~html
  <script src="js/data.js"></script>
  <script src="js/careers_data.js"></script>
~~~~

## Step 3.17: Edit `index.html`, line 28

FIND (starts at line 28):

~~~~html
  <script src="js/talk.js"></script>
~~~~

REPLACE WITH:

~~~~html
  <script src="js/talk.js"></script>
  <script src="js/economy.js"></script>
  <script src="js/work.js"></script>
  <script src="js/specialisms.js"></script>
~~~~

## Verify

Run from the repository root. Every line must say `OK`, and there must be no `FAIL`.

```bash
python3 docs/build/tools/verify.py 3
```

If a file is reported as different, go back to the step that wrote it and compare. Do not "fix" the code in another way.

## Look at it

- At 25, open Work, Career. Switch the board to Show all and read why jobs are locked.
- Get hired, then use a move from the specialism card.

## Commit

```bash
git add -A && git commit -m "Build phase 3: 81 careers, interviews and working life"
```
