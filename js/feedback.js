/* ============================================================
   SECOND CHANCE - feedback: a report the player can send

   Nothing is sent by the game. The player reads the report, copies
   it, and pastes it where they like. It holds no names: no player
   name, no people, no story text. Errors are kept in the browser,
   the last five.
   ============================================================ */

const ISSUES_URL = 'https://github.com/sayanrup/Mafia_Life/issues/new';
const ERR_KEY = 'secondchance_errors';
function keptErrors() { try { const l = JSON.parse(localStorage.getItem(ERR_KEY)); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
function keepError(message, stack) {
  // Where it happened: the first two lines of our own files.
  const at = (String(stack || '').match(/[\w-]+\.js:\d+/g) || []).slice(0, 2).join(' < ');
  const line = `${String(message || 'Unknown').slice(0, 140)}${at ? ` (${at})` : ''}, on ${POPUP && POPUP.id ? `${TAB}/${POPUP.id}` : TAB}${G && G.person ? `, age ${G.person.age}` : ''}`;
  const l = keptErrors(); if (l[l.length - 1] === line) return;
  try { localStorage.setItem(ERR_KEY, JSON.stringify(l.concat(line).slice(-5))); } catch (e) { /* storage is full or shut */ }
}
window.addEventListener('error', e => { if (e.message) keepError(e.message, e.error && e.error.stack); });
window.addEventListener('unhandledrejection', e => keepError(e.reason && e.reason.message || e.reason, e.reason && e.reason.stack));

function feedbackReport(s) {
  const p = s.person; const st = p.stats;
  const when = new Date(document.lastModified);
  const rows = [
    ['Version', isNaN(when) ? 'unknown' : when.toISOString().slice(0, 16).replace('T', ' ')],
    ['Device', `${innerWidth}x${innerHeight}, ${navigator.userAgent.replace(/^Mozilla\/5\.0 /, '').slice(0, 120)}`],
    ['Life', `age ${p.age}, ${p.alive === false ? `died (${p.cause})` : 'alive'}, generation ${s.generation || 1}, ${s.level || 'normal'}`],
    ['Stats', Object.entries(st).map(([k, v]) => `${k} ${Math.round(v)}`).join(', ')],
    ['Money', `cash ${fmtMoney(p.money)}, debt ${fmtMoney(p.debt || 0)}, worth ${fmtMoney(netWorth(s))}`],
    ['Job', p.job ? `${p.job.careerId}, level ${p.job.level + 1}` : 'none'],
    ['Hustles', p.hustles && p.hustles.list.length ? p.hustles.list.map(h => `${h.id}${h.paused ? ' (on hold)' : ''}`).join(', ') : 'none'],
    ['Businesses', p.biz && p.biz.length ? p.biz.map(b => `${b.type} level ${b.level}`).join(', ') : 'none'],
    ['Homes', String((p.homes || []).length)],
    ['People', `${s.people.filter(n => n.alive !== false).length} alive`],
    ['Prison', p.prison ? 'yes' : 'no'],
    ['Errors', keptErrors().join(' | ') || 'none']
  ];
  return rows.map(([k, v]) => `${k}: ${v}`).join('\n');
}
const feedbackText = s => { const t = document.getElementById('fb-text'); const said = t ? t.value.trim() : ''; return `${said || '(write what happened here)'}\n\n--- Game report ---\n${feedbackReport(s)}`; };

registerPopup('feedback', s => ({
  title: 'Send feedback', icon: '💌', text: 'Write what you liked, what was confusing, or what broke. Then copy it, and paste it where you found the game.',
  html: `<textarea id="fb-text" class="fb-text" rows="4" maxlength="1500" placeholder="What happened? What did you expect?" aria-label="Your feedback"></textarea>
    <details class="wiki-more fb-more"><summary>What the report contains<span>Show</span></summary><pre class="fb-report">${esc(feedbackReport(s))}</pre></details>
    <p class="small muted">It has no names in it. The game sends nothing by itself.</p>
    <div class="opts"><button class="opt" onclick="uiCopyFeedback(this)"><span class="oi">${px('📋')}</span><span class="ob"><b>Copy feedback and report</b><small>Then paste it in a comment or a message.</small></span></button>
    <button class="opt" onclick="uiIssue()"><span class="oi">${px('🐝')}</span><span class="ob"><b>Report it on GitHub</b><small>Opens a new tab. Needs a free account, and everybody can read it.</small></span></button></div>`,
  options: []
}));
async function uiCopyFeedback(btn) {
  const text = feedbackText(G); let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
    // Older browsers, and pages inside other apps.
    const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.querySelector('.popup').append(t); t.select();
    try { ok = document.execCommand('copy'); } catch (x) { /* shown below */ } t.remove();
  }
  btn.querySelector('b').textContent = ok ? 'Copied' : 'Could not copy';
  btn.querySelector('small').textContent = ok ? 'Now paste it in a comment or a message.' : 'Open the report above, and select the text by hand.';
}
function uiIssue() {
  const said = document.getElementById('fb-text').value.trim();
  window.open(`${ISSUES_URL}?title=${encodeURIComponent((said.split('\n')[0] || 'Feedback').slice(0, 70))}&body=${encodeURIComponent(feedbackText(G))}`, '_blank', 'noopener');
}
