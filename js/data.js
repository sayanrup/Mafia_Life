/* ============================================================
   SECOND CHANCE - static game data
   ============================================================ */

const GAME_TITLE = 'Second Chance';

const STAGES = [
  { id: 'baby',   label: 'Baby',        min: 0,  max: 2 },
  { id: 'child',  label: 'Child',       min: 3,  max: 12 },
  { id: 'teen',   label: 'Teen',        min: 13, max: 17 },
  { id: 'young',  label: 'Young Adult', min: 18, max: 29 },
  { id: 'adult',  label: 'Adult',       min: 30, max: 49 },
  { id: 'middle', label: 'Middle Age',  min: 50, max: 64 },
  { id: 'senior', label: 'Senior',      min: 65, max: 999 }
];

function stageFor(age) {
  return STAGES.find(s => age >= s.min && age <= s.max);
}

const STAT_DEFS = [
  { id: 'health',    label: 'Health' },
  { id: 'happiness', label: 'Happiness' },
  { id: 'smarts',    label: 'Smarts' },
  { id: 'looks',     label: 'Looks' },
  { id: 'fitness',   label: 'Fitness' },
  { id: 'creative',  label: 'Creative' },
  { id: 'stress',    label: 'Stress', inverse: true },
  { id: 'karma',     label: 'Karma' },
  { id: 'crime',     label: 'Street Smarts' }
];
const STAT_IDS = ['health', 'happiness', 'smarts', 'looks', 'fitness', 'stress', 'karma', 'crime', 'creative'];

// IQ is fixed at birth. It never blocks Smarts; it sets how fast you learn.
// Past smartsComfort(iq) learning still works, but slowly.
function smartsComfort(iq) {
  if (!iq) return 100;
  if (iq >= 130) return 95;
  if (iq >= 120) return 88;
  if (iq >= 110) return 80;
  if (iq >= 90) return 72;
  if (iq >= 80) return 62;
  return 50;
}

function learningSpeed(iq) {
  return clamp(1 + ((iq || 100) - 100) / 75, 0.6, 1.6);
}

function learningLabel(iq) {
  if (iq >= 125) return 'learns very fast';
  if (iq >= 110) return 'learns fast';
  if (iq >= 90) return 'learns at a steady pace';
  return 'has to work harder to learn';
}

// Bell-curve IQ between 70 and 145 (mean 100).
function rollIQ() {
  const z = (Math.random() + Math.random() + Math.random() - 1.5) / 0.5;
  return clamp(Math.round(100 + 15 * z), 70, 145);
}

const MONTHS_PER_YEAR = 12; // mafia turns per year of life

const CITIES = ['Harbor City', 'Brookfield', 'Ashford', 'Pine Valley', 'Port Mira', 'Silverton', 'Redwater', 'Lakeshore'];

const BACKGROUNDS = {
  poor:    { label: 'Struggling family', weight: 25, familyWealth: 3000,    happiness: -5, parentJobs: ['Cashier', 'Janitor', 'Day Laborer', 'Unemployed', 'Dishwasher'] },
  working: { label: 'Working-class family', weight: 35, familyWealth: 25000, happiness: 0, parentJobs: ['Mechanic', 'Bus Driver', 'Nurse Aide', 'Electrician', 'Line Cook'] },
  middle:  { label: 'Middle-class family', weight: 30, familyWealth: 120000, happiness: 3, parentJobs: ['Teacher', 'Accountant', 'Nurse', 'Office Manager', 'Engineer'] },
  wealthy: { label: 'Wealthy family', weight: 10, familyWealth: 900000,  happiness: 5, parentJobs: ['Surgeon', 'Lawyer', 'CEO', 'Investor', 'Architect'] }
};

const FIRST_NAMES = {
  male: ['James', 'Leo', 'Mateo', 'Noah', 'Arjun', 'Kenji', 'Omar', 'Lucas', 'Ethan', 'Samuel', 'Diego', 'Ravi', 'Theo', 'Malik', 'Owen', 'Felix', 'Hugo', 'Isaac', 'Caleb', 'Elias'],
  female: ['Ava', 'Maya', 'Sofia', 'Priya', 'Hana', 'Amara', 'Chloe', 'Isla', 'Zara', 'Lucia', 'Nora', 'Leila', 'Grace', 'Mei', 'Ruby', 'Elena', 'Aisha', 'Clara', 'Ivy', 'Naomi'],
  neutral: ['Alex', 'Jordan', 'Riley', 'Sam', 'Quinn', 'Avery', 'Rowan', 'Kai', 'Jamie', 'Sage']
};

const LAST_NAMES = ['Rivera', 'Chen', 'Patel', 'Okafor', 'Novak', 'Silva', 'Kim', 'Haddad', 'Morgan', 'Ito', 'Brennan', 'Costa', 'Andersen', 'Mensah', 'Reyes', 'Kowalski', 'Sharma', 'Duarte', 'Walsh', 'Nakamura', 'Fischer', 'Adeyemi', 'Lindqvist', 'Moreau'];

// field: see STUDY_FIELDS in college.js.
const MAJORS = [
  { id: 'business',  label: 'Business', field: 'business' },
  { id: 'cs',        label: 'Computer Science', field: 'computing', minSmarts: 45 },
  { id: 'engineering', label: 'Mechanical Engineering', field: 'engineering', minSmarts: 50 },
  { id: 'nursing',   label: 'Nursing', field: 'health' },
  { id: 'education', label: 'Education', field: 'society' },
  { id: 'medicine',  label: 'Medicine', field: 'health', minSmarts: 70 },
  { id: 'law',       label: 'Law', field: 'society', minSmarts: 60 },
  { id: 'arts',      label: 'Fine Art and Design', field: 'arts' },
  { id: 'pharmacy',  label: 'Pharmacy', field: 'health', minSmarts: 55 },
  { id: 'psychology', label: 'Psychology', field: 'health', minSmarts: 45 },
  { id: 'biology',   label: 'Biology', field: 'science', minSmarts: 45 },
  { id: 'physics',   label: 'Physics', field: 'science', minSmarts: 60 },
  { id: 'environment', label: 'Environmental Science', field: 'science', minSmarts: 40 },
  { id: 'civil',     label: 'Civil Engineering', field: 'engineering', minSmarts: 50 },
  { id: 'aerospace', label: 'Aerospace Engineering', field: 'engineering', minSmarts: 65 },
  { id: 'data',      label: 'Data Science', field: 'computing', minSmarts: 55 },
  { id: 'accounting', label: 'Accounting', field: 'business', minSmarts: 40 },
  { id: 'finance',   label: 'Finance', field: 'business', minSmarts: 50 },
  { id: 'socialwork', label: 'Social Work', field: 'society' },
  { id: 'politics',  label: 'Politics', field: 'society', minSmarts: 45 },
  { id: 'journalism', label: 'Journalism', field: 'society', minSmarts: 40 },
  { id: 'music_deg', label: 'Music', field: 'arts' },
  { id: 'film',      label: 'Film', field: 'arts' },
  { id: 'architecture', label: 'Architecture', field: 'engineering', minSmarts: 50 },
  { id: 'electrics', label: 'Electrical and Plumbing', field: 'trades' },
  { id: 'culinary',  label: 'Culinary Arts', field: 'trades' },
  { id: 'building',  label: 'Building and Carpentry', field: 'trades' },
  { id: 'motor',     label: 'Motor Vehicle', field: 'trades' }
];
const COLLEGE_TUITION = 12000;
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
const CHILD_COST_PER_YEAR = 6000;
const TAKE_HOME_RATE = 0.75;

const EDUCATION_LABELS = { none: 'No diploma', highschool: 'High school diploma', college: 'College degree' };
