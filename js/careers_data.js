/* ============================================================
   SECOND CHANCE - careers
   job(id, field, name, titles, low, high, opts)
     titles : six job titles, or a LADDERS key
     low    : pay at level 1, high: pay at level 6
     opts   : age (18), req (none | highschool | college), majors [ids],
              postgrad id, cert id, smarts, creative, fitness, looks, hobby,
              tier (how good the university must be, 1-4),
              clean (no record), stress (yearly, 2 = neutral),
              stability (0-100), teen (open part-time from 15),
              pace [years at each level], oldest (last age they hire),
              course [majors]: a trade course that skips the first level,
              fast: level a college graduate starts at
   ============================================================ */

const JOB_FIELDS = {
  service: 'Service', trades: 'Trades', office: 'Office', tech: 'Technology', health: 'Health', public: 'Public service',
  law: 'Law', education: 'Education', science: 'Science', creative: 'Creative', media: 'Media', finance: 'Finance',
  engineering: 'Engineering', gaming: 'Gaming', property: 'Property', aviation: 'Aviation', kitchen: 'Kitchens'
};

const LADDERS = {
  service: n => [`Trainee ${n}`, cap(n), `Senior ${n}`, 'Team leader', 'Manager', 'Area manager'],
  trade: n => [`Apprentice ${n}`, cap(n), `Senior ${n}`, `Master ${n}`, 'Site manager', 'Contracts director'],
  graduate: n => [`Junior ${n}`, cap(n), `Senior ${n}`, `Lead ${n}`, 'Head of department', 'Director'],
  creative: n => [`Aspiring ${n}`, `Working ${n}`, `Established ${n}`, `Sought-after ${n}`, `Celebrated ${n}`, `Legendary ${n}`]
};
// Years an average worker needs at each level before the next one.
const PACES = { service: [2, 2, 3, 3, 4], trade: [3, 3, 4, 4, 5], graduate: [2, 3, 4, 4, 5], creative: [2, 3, 4, 5, 6] };
function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

const CAREERS = [];
function job(id, field, name, titles, low, high, opts) {
  const o = Object.assign({ age: 18, req: 'none', stress: 3, stability: 60 }, opts || {});
  const ladder = Array.isArray(titles) ? titles : LADDERS[titles](name);
  // Pay climbs by the same percentage at every step.
  const salary = ladder.map((_, i) => Math.round(low * Math.pow(high / low, i / (ladder.length - 1)) / 100) * 100);
  CAREERS.push({ id, field, name: cap(name), ladder, salary, minAge: o.age, req: o.req, majors: o.majors || null, postgrad: o.postgrad, cert: o.cert,
    minSmarts: o.smarts, minCreative: o.creative, minFitness: o.fitness, minLooks: o.looks, minTier: o.tier, hobby: o.hobby, cleanRecord: !!o.clean, stress: o.stress, stability: o.stability, teen: !!o.teen,
    pace: o.pace || PACES[titles] || PACES.graduate, oldest: o.oldest, course: o.course || null, fast: o.fast || 0 });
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
job('cook', 'kitchen', 'line cook', ['Kitchen porter', 'Line cook', 'Chef de partie', 'Sous chef', 'Head chef', 'Executive chef'], 24000, 115000, { stress: 5, stability: 45, course: ['culinary'], pace: [1, 2, 3, 4, 5] });
job('baker', 'kitchen', 'baker', 'trade', 26000, 78000, { creative: 25, stability: 58, course: ['culinary'] });

/* ---------- Trades ---------- */
job('electrician', 'trades', 'electrician', 'trade', 38000, 112000, { smarts: 30, course: ['electrics'], stability: 75 });
job('plumber', 'trades', 'plumber', 'trade', 37000, 108000, { fitness: 25, course: ['electrics'], stability: 76 });
job('carpenter', 'trades', 'carpenter', 'trade', 34000, 94000, { creative: 20, fitness: 25, course: ['building'], stability: 65 });
job('mechanic', 'trades', 'mechanic', 'trade', 32000, 90000, { smarts: 25, course: ['motor'], stability: 65 });
job('builder', 'trades', 'builder', 'trade', 31000, 98000, { fitness: 45, course: ['building'], stress: 4, stability: 50 });
job('welder', 'trades', 'welder', 'trade', 38000, 99000, { fitness: 35, course: ['motor', 'building'], stability: 66 });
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
job('vet', 'health', 'vet', 'graduate', 72000, 180000, DEG(['biology'], { age: 24, postgrad: 'vet_school', smarts: 65, stress: 5, stability: 80 }));
job('dentist', 'health', 'dentist', 'graduate', 110000, 330000, DEG(['medicine', 'biology'], { age: 24, postgrad: 'dental_school', smarts: 68, stability: 85 }));
job('doctor', 'health', 'doctor', ['Resident', 'Junior doctor', 'Registrar', 'Consultant', 'Senior consultant', 'Medical director'], 66000, 480000, DEG(['medicine'], { age: 25, postgrad: 'med_school', smarts: 72, stress: 7, clean: true, stability: 92, pace: [2, 3, 4, 5, 5] }));

/* ---------- Public service ---------- */
job('police', 'public', 'police officer', ['Cadet', 'Police officer', 'Sergeant', 'Detective', 'Captain', 'Chief of police'], 48000, 155000, { req: 'highschool', fitness: 50, clean: true, stress: 6, stability: 85, oldest: 45, fast: 1 });
job('firefighter', 'public', 'firefighter', ['Recruit', 'Firefighter', 'Engine driver', 'Lieutenant', 'Station captain', 'Fire chief'], 46000, 135000, { req: 'highschool', fitness: 60, stress: 5, stability: 88, oldest: 40 });
job('soldier', 'public', 'soldier', ['Private', 'Corporal', 'Sergeant', 'Lieutenant', 'Major', 'Colonel'], 32000, 150000, { fitness: 45, smarts: 25, clean: true, stress: 6, stability: 90, oldest: 38, fast: 3, pace: [2, 3, 3, 4, 4] });
job('prison', 'public', 'prison officer', 'service', 40000, 88000, { req: 'highschool', fitness: 35, clean: true, stress: 6, stability: 82 });
job('civil', 'public', 'civil servant', 'graduate', 44000, 140000, DEG(null, { smarts: 45, clean: true, stress: 2, stability: 90 }));
job('social', 'public', 'social worker', 'graduate', 42000, 92000, DEG(['socialwork', 'psychology'], { smarts: 40, stress: 6, stability: 84 }));
job('planner', 'public', 'town planner', 'graduate', 52000, 128000, DEG(['civil', 'environment', 'politics'], { smarts: 50, stress: 2, stability: 82 }));
job('diplomat', 'public', 'diplomat', ['Attache', 'Third secretary', 'First secretary', 'Counsellor', 'Consul', 'Ambassador'], 58000, 230000, DEG(['politics', 'law', 'finance'], { smarts: 68, clean: true, stability: 85 }));

/* ---------- Law ---------- */
job('paralegal', 'law', 'paralegal', 'service', 40000, 92000, { req: 'highschool', smarts: 48, clean: true, stability: 70 });
job('lawyer', 'law', 'lawyer', ['Trainee lawyer', 'Associate', 'Senior associate', 'Counsel', 'Partner', 'Senior partner'], 78000, 620000, DEG(null, { age: 24, postgrad: 'law_school', smarts: 68, clean: true, stress: 7, stability: 70, pace: [2, 3, 4, 4, 5] }));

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

/* ---------- Gaming ---------- */
job('tester', 'gaming', 'game tester', ['Bug finder', 'Game tester', 'Senior tester', 'Test lead', 'Quality manager', 'Head of quality'], 27000, 92000, { teen: true, age: 15, smarts: 25, stress: 2, stability: 45 });
job('esports', 'gaming', 'professional gamer', ['Ranked hopeful', 'Substitute', 'Starting player', 'Team captain', 'Star player', 'World champion'], 15000, 980000, { age: 16, smarts: 35, hobby: 'gaming', stress: 6, stability: 28, oldest: 28, pace: [1, 2, 2, 3, 3] });
job('caster', 'gaming', 'match commentator', 'creative', 24000, 260000, { smarts: 35, looks: 30, hobby: 'gaming', stability: 36 });
job('gamecoach', 'gaming', 'esports coach', ['Analyst', 'Assistant coach', 'Coach', 'Head coach', 'Performance director', 'General manager'], 34000, 310000, { age: 20, smarts: 50, hobby: 'gaming', stress: 5, stability: 40 });
job('community', 'gaming', 'community manager', 'service', 34000, 104000, { req: 'highschool', smarts: 35, stress: 4, stability: 50 });

/* ---------- Property and aviation ---------- */
job('realtor', 'property', 'estate agent', 'service', 30000, 240000, { cert: 'realty', smarts: 32, stability: 38 });
job('surveyor', 'property', 'surveyor', 'graduate', 50000, 145000, DEG(['civil', 'architecture'], { smarts: 45, stability: 70 }));
job('cabin', 'aviation', 'cabin crew member', 'service', 32000, 78000, { looks: 35, stability: 58 });
job('pilot', 'aviation', 'pilot', ['Cadet pilot', 'First officer', 'Senior first officer', 'Captain', 'Training captain', 'Chief pilot'], 62000, 330000, { age: 21, cert: 'pilot', smarts: 58, fitness: 40, clean: true, stress: 5, stability: 74, oldest: 55 });

/* Work that leads to other work: [from, years, to, level you start at].
   You still need whatever the new job asks for. */
const CAREER_PATHS = [
  ['esports', 3, 'gamecoach', 2], ['esports', 2, 'caster', 2], ['tester', 3, 'gamedev', 1], ['tester', 2, 'community', 1], ['community', 4, 'marketer', 2], ['caster', 4, 'presenter', 2], ['gamecoach', 5, 'executive', 1],
  ['paralegal', 3, 'lawyer', 1], ['police', 6, 'lawyer', 1], ['assistant', 2, 'teacher', 1], ['teacher', 6, 'lecturer', 1], ['scientist', 5, 'lecturer', 1], ['nurse', 5, 'doctor', 1], ['paramedic', 4, 'nurse', 1], ['paramedic', 5, 'doctor', 1], ['carer', 3, 'nurse', 1], ['carer', 3, 'social', 1],
  ['labtech', 3, 'scientist', 1], ['labtech', 3, 'pharmacist', 1], ['itsupport', 3, 'webdev', 1], ['itsupport', 3, 'security', 1], ['webdev', 3, 'programmer', 1], ['programmer', 4, 'datasci', 2], ['programmer', 4, 'security', 2], ['programmer', 4, 'gamedev', 2], ['datasci', 4, 'trader', 1],
  ['teller', 4, 'accountant', 1], ['accountant', 4, 'analyst', 2], ['analyst', 3, 'banker', 1], ['analyst', 3, 'trader', 1], ['banker', 6, 'executive', 3], ['consultant', 6, 'executive', 3], ['projects', 8, 'executive', 2], ['marketer', 8, 'executive', 2], ['engineer', 10, 'executive', 2], ['programmer', 10, 'executive', 2],
  ['office', 3, 'hr', 1], ['office', 4, 'projects', 1], ['retail', 3, 'sales', 1], ['callcentre', 3, 'sales', 1], ['sales', 4, 'realtor', 2], ['sales', 4, 'marketer', 1], ['waiter', 3, 'hotel', 1], ['waiter', 2, 'cook', 1], ['hotel', 4, 'events', 2], ['barista', 3, 'baker', 1],
  ['soldier', 4, 'police', 1], ['soldier', 4, 'firefighter', 1], ['soldier', 4, 'pilot', 1], ['guard', 3, 'prison', 1], ['guard', 3, 'police', 1], ['prison', 4, 'police', 1], ['police', 6, 'security', 1], ['cabin', 4, 'pilot', 1], ['driver', 2, 'trucker', 1], ['warehouse', 3, 'driver', 1],
  ['builder', 5, 'surveyor', 1], ['electrician', 6, 'engineer', 1], ['mechanic', 6, 'engineer', 1], ['builder', 6, 'civileng', 1], ['carpenter', 6, 'architect', 1], ['engineer', 4, 'aerospace', 1], ['farmhand', 2, 'gardener', 1], ['gardener', 4, 'ecologist', 1], ['realtor', 5, 'surveyor', 1], ['surveyor', 4, 'planner', 2],
  ['writer', 3, 'journalist', 1], ['journalist', 4, 'presenter', 2], ['journalist', 6, 'diplomat', 1], ['civil', 5, 'diplomat', 1], ['social', 5, 'therapist', 1], ['photographer', 3, 'filmcrew', 2], ['photographer', 3, 'designer', 1], ['artist', 4, 'designer', 1], ['designer', 4, 'gamedev', 1], ['designer', 4, 'marketer', 1], ['lawyer', 6, 'diplomat', 2], ['musician', 4, 'presenter', 1]
];

const CAREERS_BY_ID = Object.fromEntries(CAREERS.map(c => [c.id, c]));

// Invented employers, by field.
const EMPLOYERS = {
  service: ['Bright & Daughters', 'Corner Lane Stores', 'The Copper Kettle', 'Swiftlock', 'Marigold Group'], kitchen: ['The Long Table', 'Salt Cellar', 'Oak & Ember'],
  trades: ['Hollis & Sons', 'Plumb Line', 'Ironbridge Works', 'Fairweather Building'], office: ['Northway Partners', 'Pell Associates', 'Harrow House', 'Lattice Group'],
  tech: ['Papercrane', 'Bluepoint Systems', 'Oddly Useful', 'Foxglove Labs'], health: ['St Brigid Hospital', 'Riverbank Clinic', 'Lakeshore Health'],
  public: ['the city', 'the county', 'the state'], law: ['Vance & Okoro', 'Marsh Whitlock', 'Tilly Crane LLP'], education: ['Elm Road School', 'Harbor Academy', 'the university'],
  science: ['the Greyfield Institute', 'Tern Research', 'Hollow Hill Lab'], creative: ['yourself', 'Paper Moon Studio', 'the Third Floor'], media: ['The Harbor Post', 'Radio Nine', 'The Lantern'],
  finance: ['Greywater Capital', 'First Harbor Bank', 'Corbel & Finch'], engineering: ['Span & Arch', 'Keystone Engineering', 'Aldgate Dynamics'], property: ['Key & Lintel', 'Threshold Homes'], aviation: ['Heron Air', 'Skylark Airways'], gaming: ['Nine Lives Esports', 'Team Marmot', 'Papercrane Games', 'The Long Queue']
};
