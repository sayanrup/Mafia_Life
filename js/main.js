/* ============================================================
   SECOND CHANCE - entry point and UI handlers
   ============================================================ */

function commit(result, title) {
  if (result && result.text) G.banner = { title: title || null, text: result.text };
  saveGame();
  render();
}

function startLife(s) {
  G = s;
  TAB = 'life';
  POPUP = null;
  LAST_STATS = null;
  LOG_EXPANDED = false;
  saveGame();
  render();
  window.scrollTo(0, 0);
}

function uiStartRandom() { startLife(newLife({})); }
function uiShowCustom() { START_MODE = 'custom'; render(); }
function uiBackToMenu() { START_MODE = 'menu'; render(); }
function uiContinue() {
  const s = loadGame();
  if (!s) { deleteSave(); render(); return; }
  G = s;
  TAB = 'life';
  render();
}
function uiStartCustom() {
  const val = id => document.getElementById(id).value;
  START_MODE = 'menu';
  startLife(newLife({
    first: val('cl-first'),
    last: val('cl-last'),
    gender: val('cl-gender') || undefined,
    city: val('cl-city') || undefined,
    background: val('cl-bg') || undefined
  }));
}

// Bring the sheet into view on a phone, where it sits below Age Up.
function showSheet() {
  const sheet = document.querySelector('.sheet');
  if (sheet && window.innerWidth < 1000) sheet.scrollIntoView({ block: 'start' });
}
function uiTab(id) { TAB = id; POPUP = null; render(); showSheet(); }
function uiHub(id) {
  const hub = HUBS.find(h => h.id === id);
  const open = navTabs().map(t => t.id);
  const first = hub.tabs.find(t => open.includes(t));
  if (id === 'work' && G.person.age >= 18 && open.includes('career')) uiTab('career');
  else uiTab(hub.tabs.includes(TAB) && TAB !== 'crime' ? TAB : first);
}
function uiLogFilter(id) { LOG_FILTER = id; LOG_EXPANDED = false; render(); }
function uiDismissBanner() { G.banner = null; render(); }
function uiToggleLog() { LOG_EXPANDED = !LOG_EXPANDED; render(); }

function uiAgeUp() {
  if (!G || !G.person.alive || G.pendingEvent) return;
  LAST_STATS = Object.assign({}, G.person.stats);
  POPUP = null;
  ageUp(G);
  LOG_EXPANDED = false;
  saveGame();
  render();
  const story = document.querySelector('.story');
  if (story) story.scrollTop = 0;
  window.scrollTo(0, 0);
}

function uiChoose(idx) {
  const res = resolvePendingEvent(G, idx);
  if (res) G.banner = { title: res.title, text: res.text };
  // Starting a criminal career drops you straight onto the streets.
  if (G.person.crime.openNow) {
    G.person.crime.openNow = false;
    if (!G.pendingEvent && crimeTabAvailable()) TAB = 'crime';
  }
  saveGame();
  render();
}

function uiEnterCrime() {
  const blocker = canEnterCrime(G);
  if (blocker) { commit({ text: blocker }); return; }
  if (G.pendingEvent) return;
  setPendingEvent(G, 'crime_entry');
  saveGame();
  render();
}

function uiGoStraight() {
  if (!confirm('Walk away from your criminal career?')) return;
  commit(goStraight(G));
}

function uiActivity(id) { commit(doActivity(G, id)); }
function uiSchool(id) { commit(doSchoolAction(G, id)); }
function uiClub(id) { commit(toggleClub(G, id)); }
function uiFocus(id) { commit(setFocus(G, id)); }
function uiLawLieLow() { commit(lieLow(G)); }
function uiStartHobby(id) { commit(startHobby(G, id)); }
function uiDropHobby(id) { commit(dropHobby(G, id)); }
function uiCheckup() { commit(fullCheckup(G)); }
function uiTreat(id) { commit(treatCondition(G, id)); }
function uiInsurance(tier) { commit(setInsurance(G, tier)); }
function uiEveryone(group) { commit(timeWithEveryone(G, group)); }
function uiDeposit(fraction) { commit(deposit(G, fraction)); }
function uiWithdraw() { commit(withdrawAll(G)); }
function uiLoan(amount) { commit(takeLoan(G, amount)); }
function uiBuyHome(id) { commit(buyHome(G, id)); }
function uiMoveInto(id) { commit(moveInto(G, id)); }
function uiToggleRent(id) { commit(toggleRent(G, id)); }
function uiSellHome(id) { if (confirm('Sell this home?')) commit(sellHome(G, id)); }
function uiSetWill(id) { commit(setWill(G, id)); }
function uiPickGoal(id) { commit({ text: pickGoal(G, id) }); }
function uiPerson(pid, act) { commit(doPersonAction(G, pid, act)); }
function uiApply(i) { commit(applyForJob(G, i)); }
function uiCareer(act) { commit(careerAction(G, act)); }

function uiPayDebt() {
  const p = G.person;
  const amt = Math.min(p.money, p.debt);
  if (amt <= 0) { commit({ text: "You don't have any cash to put toward your debt." }); return; }
  p.money -= amt;
  p.debt -= amt;
  log(G, `You paid ${fmtMoney(amt)} toward your debt.`, 'money');
  commit({ text: `You paid ${fmtMoney(amt)} toward your debt.${p.debt > 0 ? ` ${fmtMoney(p.debt)} left.` : ' Debt free!'}` });
}

function uiHeir(childId) {
  const ns = continueAsHeir(G, childId);
  if (ns) startLife(ns);
}

function uiNewLife(skipConfirm) {
  if (!skipConfirm && !confirm('Start a new life? Your current life will be lost.')) return;
  deleteSave();
  G = null;
  START_MODE = 'menu';
  render();
}

function uiMainMenu() {
  saveGame();
  G = null;
  START_MODE = 'menu';
  render();
}

// Space or Enter ages up (desktop), unless you're typing or pressing a button.
window.addEventListener('keydown', e => {
  if (e.key !== ' ' && e.key !== 'Enter') return;
  const tag = (e.target && e.target.tagName) || '';
  if (['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON', 'A'].includes(tag)) return;
  if (!G || !G.person.alive || G.pendingEvent || POPUP || G.banner || TAB === 'crime') return;
  e.preventDefault();
  uiAgeUp();
});

window.addEventListener('DOMContentLoaded', () => {
  document.title = GAME_TITLE;
  render();
});
