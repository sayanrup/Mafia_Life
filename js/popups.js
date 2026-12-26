/* ============================================================
   SECOND CHANCE - popups and acts
   Every choice in the game opens one popup component.

   registerPopup(id, (s, args) => ({ title, text, meter, html,
     options: [{ label, desc, fx, locked, act, args }], close }))
     fx      : [['Smarts +3'], ['Stress +3', 'down'], ['$300', 'cost']]
     locked  : null, or the reason shown instead of desc
     close   : label of the way out (default "Close"), null = must choose
   registerAct(id, (s, ...args) => result)
     result  : { ok, text, title } shows a result card with what changed
               { popup: id, args }  moves on to another popup
               { tab: id }          closes and opens a screen
               null                 closes the popup
   Buttons use actBtn() / data-act, never inline code.
   ============================================================ */

const POPUPS = {};
const ACTS = {};
let POPUP = null; // { id, args } or { result: {...} }
let POPUP_FROM = null; // selector of the button that opened it

function registerPopup(id, fn) { POPUPS[id] = fn; }
function registerAct(id, fn) { ACTS[id] = fn; }

// Data attributes for any clickable element.
function actAttr(act, ...args) {
  return `data-act="${act}" data-args="${esc(JSON.stringify(args))}"`;
}
function actBtn(label, act, args, cls, disabled) {
  return `<button class="${cls || ''}" ${disabled ? 'disabled' : ''} ${actAttr(act, ...(args || []))}>${label}</button>`;
}

function openPopup(id, ...args) {
  POPUP = { id, args };
  render();
}
function closePopup() {
  POPUP = null;
  render();
}

// Snapshot of everything a result card reports on.
function fullSnapshot(s) {
  const snap = effectSnapshot(s);
  snap.money = s.person.money;
  snap.debt = s.person.debt;
  snap.heat = s.person.law ? s.person.law.heat : 0;
  return snap;
}
function snapshotFx(s, before) {
  const now = fullSnapshot(s);
  const names = { grades: 'Grades', money: 'Cash', debt: 'Debt', heat: 'Heat' };
  for (const d of STAT_DEFS) names[d.id] = d.label;
  const badUp = ['stress', 'debt', 'heat'];
  const fx = [];
  for (const k of Object.keys(names)) {
    const v = Math.round(now[k]) - Math.round(before[k]);
    if (!v || !isFinite(v)) continue;
    const cash = k === 'money' || k === 'debt';
    const amount = cash ? `${v > 0 ? '+' : '-'}${fmtMoney(Math.abs(v))}` : `${v > 0 ? '+' : ''}${v}`;
    fx.push([`${names[k]} ${amount}`, (v > 0) === badUp.includes(k) ? 'down' : '']);
  }
  return fx;
}

// The single way a button changes the game.
function runAct(id, args) {
  const fn = ACTS[id];
  if (!fn || !G) return null;
  const before = fullSnapshot(G);
  const res = fn(G, ...(args || []));
  if (!res) POPUP = null;
  else if (res.popup) POPUP = { id: res.popup, args: res.args || [] };
  else if (res.tab) { POPUP = null; TAB = res.tab; }
  else if (res.text) {
    const back = POPUP && POPUP.id && res.stay ? POPUP : null;
    POPUP = { result: { title: res.title || null, text: res.text, fx: snapshotFx(G, before), ok: res.ok !== false }, back };
    sound(res.ok === false ? 'bad' : 'good');
  } else POPUP = null;
  saveGame();
  render();
  return res;
}

function fxTags(fx) {
  if (!fx || !fx.length) return '';
  return `<span class="fx">${fx.map(f => `<span class="${f[1] || ''}">${f[0]}</span>`).join('')}</span>`;
}

function optionButton(o) {
  const locked = !!o.locked;
  return `<button class="opt" ${locked ? 'disabled' : ''} ${actAttr(o.act, ...(o.args || []))}>
    ${o.icon === '' ? '' : `<span class="oi">${px(o.icon || iconFor(`${o.label} ${o.desc || ''}`))}</span>`}<span class="ob"><b>${o.label}</b>
    ${locked ? `<small class="lock">${o.locked}</small>` : o.desc ? `<small>${o.desc}</small>` : ''}${fxTags(o.fx)}</span></button>`;
}

function popupShell(title, inner, close, rootId, text, icon) {
  return `<div class="scrim" id="${rootId}"><div class="popup" tabindex="-1" role="dialog" aria-modal="true" aria-label="${esc(String(title || 'Popup').replace(/<[^>]+>/g, ''))}">
    ${title ? `<div class="pop-head"><h2>${icon === '' ? '' : `${px(icon || iconFor(title))} `}${title}</h2>${text ? `<p>${text}</p>` : ''}</div>` : text ? `<p>${text}</p>` : ''}${close ? '<button class="round" data-act="popup_close" data-args="[]" aria-label="Close">' + glyph('x') + '</button>' : ''}${inner}${close ? `<button class="close" data-act="popup_close" data-args="[]">${close === 'Continue' ? 'Continue &rarr;' : `&larr; ${close}`}</button>` : ''}</div></div>`;
}

function renderPopup() {
  if (!POPUP) return '';
  if (POPUP.result) {
    const r = POPUP.result;
    return popupShell(r.title ? esc(r.title) : '', `<p class="result-text">${esc(r.text)}</p>${fxTags(r.fx)}`, 'Continue', 'popup-root', '', iconFor(`${r.title} ${r.text}`, r.ok ? '✨' : '🌧️'));
  }
  const def = POPUPS[POPUP.id];
  if (!def) { POPUP = null; return ''; }
  const v = def(G, ...(POPUP.args || []));
  if (!v) { POPUP = null; return ''; }
  const meter = v.meter ? `<div class="meter"><i style="width:${clamp(v.meter, 0, 100)}%"></i></div>` : '';
  const options = v.options && v.options.length ? `<div class="opts">${v.options.map(o => optionButton(v.close === null && !o.icon ? Object.assign({}, o, { icon: '' }) : o)).join('')}</div>` : '';
  return popupShell(v.title, `${meter}${v.html || ''}${options}`, v.close || (v.close === null ? 'Leave it' : 'Close'), 'popup-root', v.text, v.icon);
}

// Every popup can be closed. Walking out of a scene that has begun (close: null)
// still means something: POPUP_LEAVE says what, by popup id.
const POPUP_LEAVE = {};
registerAct('popup_close', s => {
  const leave = POPUP && !POPUP.result && POPUP_LEAVE[POPUP.id];
  if (leave) { const res = leave(s, ...(POPUP.args || [])); if (res) return res; }
  const back = POPUP && POPUP.back;
  return back ? { popup: back.id, args: back.args } : null;
});
registerAct('popup_open', (s, id, ...args) => ({ popup: id, args }));
registerAct('goto', (s, tab) => ({ tab }));

document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  if (!POPUP) POPUP_FROM = el.getAttribute('data-act') + '|' + el.getAttribute('data-args');
  runAct(el.getAttribute('data-act'), JSON.parse(el.getAttribute('data-args') || '[]'));
});

// Focus goes into a popup when it opens and back to its button when it closes.
function managePopupFocus(wasOpen) {
  const box = document.querySelector('.scrim .popup');
  if (box) {
    box.focus({ preventScroll: true });
  } else if (wasOpen && POPUP_FROM) {
    const [act, args] = POPUP_FROM.split('|');
    const el = [...document.querySelectorAll(`[data-act="${act}"]`)].find(x => x.getAttribute('data-args') === args);
    if (el) el.focus({ preventScroll: true });
    POPUP_FROM = null;
  }
}

document.addEventListener('keydown', e => {
  if (!POPUP) return;
  if (e.key === 'Escape' && document.querySelector('#popup-root .close')) { runAct('popup_close', []); return; }
  if (e.key !== 'Tab') return;
  const items = [...document.querySelectorAll('#popup-root button:not([disabled]), #popup-root textarea')];
  if (!items.length) return;
  const i = items.indexOf(document.activeElement);
  if (i < 0) { e.preventDefault(); items[e.shiftKey ? items.length - 1 : 0].focus(); }
  else if (e.shiftKey && i === 0) { e.preventDefault(); items[items.length - 1].focus(); }
  else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0].focus(); }
});
