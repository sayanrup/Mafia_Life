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
