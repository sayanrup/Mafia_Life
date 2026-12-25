/* ============================================================
   SECOND CHANCE - registries
   Systems, tabs, status lines and action groups register
   themselves here, so a new feature is one new file plus one
   <script> tag instead of edits all over the code.
   ============================================================ */

/* ---------------- Systems (yearly hooks) ----------------
   registerSystem({
     id: 'law',
     order: 20,                 // lower runs first
     init(s)        { ... },    // new life: add your state fields
     migrate(s)     { ... },    // loading a save: fill missing fields
     year(s)        { ... },    // every Age Up, after yearPeople
     heir(oldS, newS) { ... }   // continuing as a child
   });
*/
const SYSTEMS = [];

function registerSystem(sys) {
  SYSTEMS.push(sys);
  SYSTEMS.sort((a, b) => (a.order || 50) - (b.order || 50));
}

function runHook(name, a, b) {
  for (const sys of SYSTEMS) {
    if (typeof sys[name] === 'function') sys[name](a, b);
  }
}

/* ---------------- Extra bottom-nav tabs ----------------
   registerTab({ id: 'law', label: 'Law', order: 60,
                 show: s => true, render: () => '<div class="card">...</div>' });
   Base tab orders: Life 10, Actions 20, People 30, Work 40, More 90.
*/
const EXTRA_TABS = [];

function registerTab(tab) {
  EXTRA_TABS.push(tab);
  EXTRA_TABS.sort((a, b) => (a.order || 50) - (b.order || 50));
}

/* ---------------- Status lines on the Life tab ----------------
   registerStatus(s => ['Heat', '42 (Suspected)'])   // return null to hide
*/
const STATUS_LINES = [];

function registerStatus(fn) {
  STATUS_LINES.push(fn);
}

/* ---------------- Action groups (category tiles) ----------------
   defineActionGroup('Exercise', { order: 30, cap: 2, desc: '...' })
   cap = how many actions from this group per year (0 = no limit).
*/
const ACTION_GROUPS = {};

function defineActionGroup(name, opts) {
  ACTION_GROUPS[name] = Object.assign({ order: 50, cap: 0, desc: '' }, ACTION_GROUPS[name] || {}, opts || {});
}

function groupCap(name) {
  const g = ACTION_GROUPS[name];
  return g ? g.cap : 0;
}

function groupOrder(name) {
  const g = ACTION_GROUPS[name];
  return g ? g.order : 50;
}

/* ---------------- Small hooks ---------------- */

const PERSON_EXTRA_HOOKS = []; // (s, person) => html, at the top of a person's popup
const PEOPLE_TOOL_HOOKS = [];  // s => html, above the list of people
const YEAR_END_HOOKS = [];     // s => nothing, before the yearly limits are cleared
