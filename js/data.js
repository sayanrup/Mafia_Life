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

const CITIES = ['New York', 'Los Angeles', 'Chicago', 'London', 'Manchester', 'Mumbai', 'Delhi', 'Kolkata', 'Bengaluru', 'Toronto', 'Sydney', 'Dublin', 'Singapore', 'Dubai', 'Cape Town', 'Lagos'];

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

const RENT_PER_YEAR = 15000;
const CHILD_COST_PER_YEAR = 6000;
// Income tax: nothing on the first $12,000, then more on each slice.
const TAX_BANDS = [[12000, 0], [50000, 0.2], [150000, 0.32], [Infinity, 0.43]];
function takeHome(gross) {
  let tax = 0;
  let from = 0;
  for (const [to, rate] of TAX_BANDS) {
    if (gross <= from) break;
    tax += (Math.min(gross, to) - from) * rate;
    from = to;
  }
  return Math.round(gross - tax);
}
// Food, bills, transport, clothes. People spend more when they earn more.
function livingCost(s) {
  const p = s.person;
  if (p.age < 18 || p.prison) return 0;
  const income = (p.job ? takeHome(jobSalary(p.job)) : p.retired ? p.pension : 0) + sportPay(s) + royalPay(s);
  const base = p.housing === 'parents' ? 3500 : 9500;
  const shared = partnerOf(s) && p.housing !== 'parents' ? 0.85 : 1;
  return Math.round(livingRate(s) * abroadCost(s) * levelCost(s) * (base + Math.max(0, income - 15000) * 0.745) * shared) + routineCost(s);
}

const EDUCATION_LABELS = { none: 'No diploma', highschool: 'High school diploma', college: 'College degree' };
