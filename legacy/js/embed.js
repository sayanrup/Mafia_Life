/* ============================================================
   UNDERWORLD - Embedded mode (crime career inside Second Chance)
   Loaded last. Only active when the page is opened as
   legacy/index.html?embed=1 inside the life sim's Crime screen.

   - The life sim owns the save: autosave() hands state to the parent
     instead of writing localStorage.
   - Each End Turn is one month; the life sim grants 12 per year.
   - Game-over outcomes (arrest, death, gang heat, victory) are
     reported to the parent, which turns them into life events.
   ============================================================ */

(function () {
  const params = new URLSearchParams(window.location.search);
  if (params.get('embed') !== '1') return;
  const BRIDGE = window.parent && window.parent !== window ? window.parent.CRIME_BRIDGE : null;
  if (!BRIDGE) return;

  window.EMBEDDED = true;
  document.documentElement.classList.add('embedded');

  const clone = obj => JSON.parse(JSON.stringify(obj));

  // Saves go to the life sim.
  window.autosave = function (state) {
    try {
      trimEventLog(state);
      BRIDGE.onSave(clone(state));
    } catch (e) {
      console.error('Embedded save failed', e);
    }
  };

  // One End Turn = one month of your life.
  const realEndTurn = window.endTurn;
  window.endTurn = function () {
    if (!BRIDGE.monthsLeft()) {
      showMsg('Out of time this year', "You've used all 12 months this year. Go back to your life and Age Up to keep going.");
      return;
    }
    BRIDGE.useMonth();
    realEndTurn();
  };

  // Menus that only make sense for the standalone game.
  const notHere = () => showMsg('Not available here', 'Your criminal career saves automatically with your life.');
  window.actionSaveGame = notHere;
  window.actionLoadGame = notHere;
  window.actionResetGame = notHere;
  window.actionExitGame = () => BRIDGE.backToLife();
  window.startOver = () => BRIDGE.backToLife();

  // Build or restore the criminal career from the life sim.
  function boot() {
    const req = BRIDGE.getBoot();
    if (!req) { BRIDGE.backToLife(); return; }
    if (req.mode === 'load') {
      GAME = migrateState(clone(req.state));
    } else {
      GAME = createNewGame(req.charData);
      applyBoost(GAME, req.boost || {});
      if (req.inherit) inheritEmpire(GAME, req.inherit);
    }
    // Shared with the life sim: clean cash and health.
    GAME.player.cash.clean = Math.max(0, Math.round(req.cleanCash || 0));
    GAME.player.health = clamp(Math.round(req.health || GAME.player.health), 1, GAME.player.maxHealth);
    ACTIVE_TAB = 'home';
    MODAL = null;
    autosave(GAME);
    renderApp();
  }

  // Childhood mischief gives a head start.
  function applyBoost(state, boost) {
    const p = state.player;
    if (boost.streetRep) p.reputation.street = clamp(p.reputation.street + boost.streetRep, 0, 100);
    if (boost.crew) p.crew.size += boost.crew;
    if (boost.dirtyCash) p.cash.dirty += boost.dirtyCash;
    if (boost.pdHeat) p.heat.pd = clamp(p.heat.pd + boost.pdHeat, 0, 100);
    if (typeof syncCrewMembers === 'function') syncCrewMembers(state);
  }

  // An heir taking over a parent's operation keeps the world (districts,
  // gangs, businesses) but starts personally fresh, like continueAsFamilyMember.
  function inheritEmpire(fresh, inherit) {
    const old = migrateState(clone(inherit.state));
    old.player = fresh.player;
    old.player.cash.dirty += Math.round((inherit.dirtyCash || 0) * 0.5);
    old.meta.gameOver = false;
    old.meta.gameOverReason = null;
    old.meta.pendingArrest = false;
    old.eventLog.push(logEntry(old, `${fresh.player.name} steps into the family business. The old crew is watching.`, 'system'));
    GAME = old;
  }

  window.addEventListener('DOMContentLoaded', boot);
})();
