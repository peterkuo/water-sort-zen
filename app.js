'use strict';

const el = id => document.getElementById(id);
const langStorageKey = 'water-sort-zen.language';
const stateStorageKey = 'water-sort-zen.state';
const language = el('language');
const helpDialog = el('helpDialog');
const levelsDialog = el('levelsDialog');
const winDialog = el('winDialog');
const boardEl = el('board');
const pourLayer = el('pourLayer');
const hintBanner = el('hintBanner');
const toast = el('toast');

let toastTimer = 0;
let pourTimer = 0;
let isAnimating = false;
let pendingWin = false;
let selectedTube = -1;
let hintPair = null;
let audioCtx = null;

const Engine = WaterSortEngine;

// Read language preference: URL param > saved preference > navigator.languages[0] > en.
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(langStorageKey)); } catch {}

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function tr(key, vars) {
  let str = getLabel(currentLang(), key);
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replaceAll('{' + k + '}', String(v));
    }
  }
  return str;
}

function showToast(message, durationMs = 1800) {
  if (!toast) return;
  clearTimeout(toastTimer);
  toast.textContent = String(message ?? '');
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

// Populate language dropdown.
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) {
  language.add(new Option(text.name, code));
}

// Load saved game state safely (self-heals on corrupted browser storage).
function loadState() {
  try {
    const raw = localStorage.getItem(stateStorageKey);
    if (!raw) return Engine.sanitizeSavedState(null);
    return Engine.sanitizeSavedState(JSON.parse(raw));
  } catch {
    return Engine.sanitizeSavedState(null);
  }
}

let state = loadState();
let levelMeta = Engine.generateLevel(state.level);
let tubes = state.tubes && state.tubes.length >= levelMeta.colors + 2
  ? Engine.cloneTubes(state.tubes)
  : Engine.cloneTubes(levelMeta.tubes);
let undoStack = state.tubes ? state.history : [];
if (!state.tubes) {
  state.moves = 0;
  state.extraTubes = 0;
  state.tubes = Engine.cloneTubes(tubes);
}
if (Engine.isSolved(tubes, Engine.TUBE_CAPACITY)) {
  // Never open onto an already-finished stale board; start fresh cleanly.
  tubes = Engine.cloneTubes(levelMeta.tubes);
  state.moves = 0;
  state.extraTubes = 0;
  undoStack = [];
}

function saveState() {
  try {
    localStorage.setItem(stateStorageKey, JSON.stringify({
      level: state.level,
      unlocked: state.unlocked,
      completed: state.completed,
      best: state.best,
      symbols: state.symbols,
      sound: state.sound,
      moves: state.moves,
      extraTubes: state.extraTubes,
      tubes,
      history: undoStack.slice(-200)
    }));
  } catch {}
}

// Subtle Web Audio synthesis (muted by default per R020; activates only after user opt-in).
function playTone(kind) {
  if (!state.sound) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    if (kind === 'select') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.05);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.065);
    } else if (kind === 'pour') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(540, now + 0.14);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.17);
    } else if (kind === 'complete') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.08);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (kind === 'win') {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq, now + idx * 0.085);
        g.gain.setValueAtTime(0.055, now + idx * 0.085);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.085 + 0.32);
        o.connect(g);
        g.connect(audioCtx.destination);
        o.start(now + idx * 0.085);
        o.stop(now + idx * 0.085 + 0.34);
      });
    } else if (kind === 'bad') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.08);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.1);
    }
  } catch {}
}

// Colorblind-friendly geometric SVG mark for each palette entry.
function makeSymbolSvg(entry) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'liquid-sym');
  svg.setAttribute('aria-hidden', 'true');
  const add = (tag, attrs) => {
    const n = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    svg.appendChild(n);
  };
  const stroke = entry.ink;
  switch (entry.symbol) {
    case 'circle':
      add('circle', { cx: 12, cy: 12, r: 5.2, fill: stroke });
      break;
    case 'bar':
      add('rect', { x: 5, y: 9.5, width: 14, height: 5, rx: 2.5, fill: stroke });
      break;
    case 'diamond':
      add('polygon', { points: '12,4 20,12 12,20 4,12', fill: 'none', stroke, 'stroke-width': 2.6, 'stroke-linejoin': 'round' });
      break;
    case 'triangle':
      add('polygon', { points: '12,5 19.5,18.5 4.5,18.5', fill: 'none', stroke, 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
      break;
    case 'cross':
      add('path', { d: 'M12 5v14M5 12h14', stroke, 'stroke-width': 2.8, 'stroke-linecap': 'round' });
      break;
    case 'square':
      add('rect', { x: 6.5, y: 6.5, width: 11, height: 11, rx: 2, fill: 'none', stroke, 'stroke-width': 2.5 });
      break;
    case 'wave':
      add('path', { d: 'M4 13c2.5-4 5.5-4 8 0s5.5 4 8 0', fill: 'none', stroke, 'stroke-width': 2.6, 'stroke-linecap': 'round' });
      break;
    case 'ring':
      add('circle', { cx: 12, cy: 12, r: 6.2, fill: 'none', stroke, 'stroke-width': 2.6 });
      break;
    case 'slash':
      add('path', { d: 'M6 18L18 6M6 6l12 12', stroke, 'stroke-width': 2.5, 'stroke-linecap': 'round' });
      break;
    case 'hex':
      add('polygon', { points: '12,4.5 18.8,8.5 18.8,15.5 12,19.5 5.2,15.5 5.2,8.5', fill: 'none', stroke, 'stroke-width': 2.4, 'stroke-linejoin': 'round' });
      break;
    case 'chevron':
      add('path', { d: 'M5 15l7-7 7 7', fill: 'none', stroke, 'stroke-width': 2.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      break;
    case 'dots':
      add('circle', { cx: 7.5, cy: 12, r: 2.3, fill: stroke });
      add('circle', { cx: 16.5, cy: 12, r: 2.3, fill: stroke });
      break;
    default:
      add('circle', { cx: 12, cy: 12, r: 4, fill: stroke });
  }
  return svg;
}

function updateSoundIcon() {
  const icon = el('soundIcon');
  if (!icon) return;
  icon.replaceChildren();
  const ns = 'http://www.w3.org/2000/svg';
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('fill', 'none');
  p.setAttribute('stroke', 'currentColor');
  p.setAttribute('stroke-width', '1.8');
  p.setAttribute('stroke-linecap', 'round');
  p.setAttribute('stroke-linejoin', 'round');
  p.setAttribute('d', state.sound
    ? 'M11 5L6 9H3v6h3l5 4V5zm4.5 3.5a5 5 0 0 1 0 7m2.8-9.8a9 9 0 0 1 0 12.6'
    : 'M11 5L6 9H3v6h3l5 4V5zm5.5 4.5l4 5m0-5l-4 5');
  icon.appendChild(p);
}

function tubeAriaLabel(idx, tube) {
  const prefix = tr('tubeLabel') + ' ' + (idx + 1);
  if (!tube.length) return prefix + ': ' + tr('emptyTube');
  const names = tube.map(c => {
    const k = 'color' + c;
    return tr(k) || Engine.PALETTE[c]?.key || String(c);
  });
  const suffix = Engine.isTubeComplete(tube, Engine.TUBE_CAPACITY) ? ', ' + tr('completeTube') : '';
  return prefix + ': ' + names.join(', ') + suffix;
}

function computeLayout(count) {
  const mobile = window.innerWidth <= 560;
  const rows = [];
  if (count <= (mobile ? 5 : 7)) {
    rows.push({ start: 0, len: count });
  } else {
    const top = Math.ceil(count / 2);
    rows.push({ start: 0, len: top });
    rows.push({ start: top, len: count - top });
  }
  const maxCols = Math.max(...rows.map(r => r.len));
  const stageW = Math.max(260, Math.min(720, (boardEl.parentElement?.clientWidth || window.innerWidth - 36) - 24));
  const gap = mobile ? (maxCols >= 6 ? 9 : 16) : 24;
  const rawW = Math.floor((stageW - gap * (maxCols - 1)) / maxCols);
  const tubeW = Math.max(44, Math.min(mobile ? 56 : 64, rawW));
  const tubeH = Math.round(Math.max(122, Math.min(184, tubeW * 2.95)));
  return { rows, tubeW, tubeH, gap };
}

function renderBoard(risingTubeIdx = -1, risingFromIdx = 0) {
  const { rows, tubeW, tubeH, gap } = computeLayout(tubes.length);
  boardEl.style.setProperty('--tube-w', tubeW + 'px');
  boardEl.style.setProperty('--tube-h', tubeH + 'px');
  boardEl.style.setProperty('--row-gap', gap + 'px');
  boardEl.classList.toggle('hide-symbols', !state.symbols);
  boardEl.replaceChildren();

  for (const rowSpec of rows) {
    const rowEl = document.createElement('div');
    rowEl.className = 'tube-row';
    for (let i = rowSpec.start; i < rowSpec.start + rowSpec.len; i++) {
      const tube = tubes[i];
      const slot = document.createElement('div');
      slot.className = 'tube-slot';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tube';
      btn.dataset.index = String(i);
      btn.setAttribute('aria-label', tubeAriaLabel(i, tube));
      btn.setAttribute('aria-pressed', selectedTube === i ? 'true' : 'false');
      if (selectedTube === i) btn.classList.add('selected');
      if (Engine.isTubeComplete(tube, Engine.TUBE_CAPACITY)) btn.classList.add('complete');
      if (hintPair && hintPair.from === i) btn.classList.add('hint-from');
      if (hintPair && hintPair.to === i) btn.classList.add('hint-to');

      const cork = document.createElement('span');
      cork.className = 'tube-cork';
      cork.setAttribute('aria-hidden', 'true');

      const rim = document.createElement('span');
      rim.className = 'tube-rim';
      rim.setAttribute('aria-hidden', 'true');

      const glass = document.createElement('span');
      glass.className = 'tube-glass';

      for (let j = 0; j < tube.length; j++) {
        const entry = Engine.PALETTE[tube[j]] || Engine.PALETTE[0];
        const layer = document.createElement('span');
        layer.className = 'liquid';
        if (j === tube.length - 1) layer.classList.add('is-top');
        if (i === risingTubeIdx && j >= risingFromIdx) layer.classList.add('pouring-in');
        layer.style.setProperty('--liq-color', entry.hex);
        layer.style.setProperty('--liq-top', entry.top);
        layer.appendChild(makeSymbolSvg(entry));
        glass.appendChild(layer);
      }

      const shine = document.createElement('span');
      shine.className = 'tube-shine';
      shine.setAttribute('aria-hidden', 'true');
      glass.appendChild(shine);

      btn.append(cork, rim, glass);
      btn.addEventListener('click', () => handleTubeTap(i));

      const num = document.createElement('span');
      num.className = 'tube-index';
      num.setAttribute('aria-hidden', 'true');
      num.textContent = String(i + 1);

      slot.append(btn, num);
      rowEl.appendChild(slot);
    }
    boardEl.appendChild(rowEl);
  }
}

function updateHud() {
  el('levelNum').textContent = String(state.level);
  el('movesNum').textContent = String(state.moves);
  const savedBest = state.best[String(state.level)];
  el('bestLabel').dataset.text = savedBest ? 'best' : 'par';
  el('bestLabel').textContent = tr(savedBest ? 'best' : 'par');
  el('bestNum').textContent = String(savedBest || levelMeta.par);
  el('undoBtn').disabled = undoStack.length === 0;
  const remainingExtra = Engine.MAX_EXTRA_TUBES - state.extraTubes;
  el('addTubeBtn').disabled = remainingExtra <= 0;
  el('addTubeText').textContent = remainingExtra > 0
    ? tr('addTube') + ' (' + remainingExtra + ')'
    : tr('addTube') + ' (0)';
  el('symbolsBtn').setAttribute('aria-pressed', state.symbols ? 'true' : 'false');
  el('soundBtn').setAttribute('aria-pressed', state.sound ? 'true' : 'false');
  updateSoundIcon();
}

function clearHint() {
  hintPair = null;
  hintBanner.hidden = true;
  hintBanner.textContent = '';
}

function shakeTube(idx) {
  const btn = boardEl.querySelector(`.tube[data-index="${idx}"]`);
  if (!btn) return;
  btn.classList.remove('shake');
  void btn.offsetWidth;
  btn.classList.add('shake');
  playTone('bad');
}

function reducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function drawPourStream(fromIdx, toIdx, colorId) {
  pourLayer.replaceChildren();
  const stageRect = boardEl.parentElement.getBoundingClientRect();
  const srcBtn = boardEl.querySelector(`.tube[data-index="${fromIdx}"]`);
  const dstBtn = boardEl.querySelector(`.tube[data-index="${toIdx}"]`);
  if (!srcBtn || !dstBtn || !stageRect.width) return;

  const sRect = srcBtn.getBoundingClientRect();
  const dRect = dstBtn.getBoundingClientRect();
  const sx = sRect.left - stageRect.left + sRect.width / 2;
  const sy = sRect.top - stageRect.top + 8;
  const dx = dRect.left - stageRect.left + dRect.width / 2;
  const dy = dRect.top - stageRect.top + 18;
  const midX = (sx + dx) / 2;
  const arcY = Math.min(sy, dy) - Math.max(38, Math.abs(dx - sx) * 0.2);

  pourLayer.setAttribute('viewBox', `0 0 ${stageRect.width} ${stageRect.height}`);
  const ns = 'http://www.w3.org/2000/svg';
  const entry = Engine.PALETTE[colorId] || Engine.PALETTE[0];
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', `M ${sx} ${sy} Q ${midX} ${arcY} ${dx} ${dy}`);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', entry.hex);
  path.setAttribute('stroke-width', '9');
  path.setAttribute('stroke-linecap', 'round');
  pourLayer.appendChild(path);
}

function finishPendingMove() {
  if (!isAnimating) return;
  clearTimeout(pourTimer);
  pourTimer = 0;
  isAnimating = false;
  pourLayer.replaceChildren();
  if (pendingWin) {
    pendingWin = false;
    openWinDialog();
  }
}

function openWinDialog() {
  const key = String(state.level);
  const prevBest = state.best[key];
  const isNewBest = !prevBest || state.moves < prevBest;
  if (isNewBest) state.best[key] = state.moves;
  if (state.level >= state.unlocked) state.unlocked = state.level + 1;
  state.completed += 1;
  saveState();
  updateHud();

  el('winLevel').textContent = String(state.level);
  el('winMoves').textContent = String(state.moves);
  el('winBest').textContent = String(state.best[key]);
  el('newBestTag').hidden = !isNewBest;
  playTone('win');
  if (!winDialog.open) winDialog.showModal();
}

function executePour(from, to) {
  const result = Engine.applyPour(tubes, from, to, Engine.TUBE_CAPACITY);
  if (!result) return false;

  const prevLen = tubes[to].length;
  undoStack.push({
    tubes: Engine.cloneTubes(tubes),
    moves: state.moves,
    extraTubes: state.extraTubes
  });
  tubes = result.tubes;
  state.moves += 1;
  selectedTube = -1;
  clearHint();

  const tubeJustCompleted = Engine.isTubeComplete(tubes[to], Engine.TUBE_CAPACITY);
  const boardSolved = Engine.isSolved(tubes, Engine.TUBE_CAPACITY);

  saveState();
  updateHud();

  if (reducedMotion()) {
    renderBoard();
    if (boardSolved) openWinDialog();
    else if (tubeJustCompleted) playTone('complete');
    else playTone('pour');
    return true;
  }

  isAnimating = true;
  pendingWin = boardSolved;
  renderBoard(to, prevLen);
  drawPourStream(from, to, result.color);
  playTone(tubeJustCompleted ? 'complete' : 'pour');

  pourTimer = setTimeout(() => {
    isAnimating = false;
    pourLayer.replaceChildren();
    if (pendingWin) {
      pendingWin = false;
      openWinDialog();
    } else if (!Engine.hasAnyValidMove(tubes, Engine.TUBE_CAPACITY)) {
      hintBanner.textContent = tr('noMoves');
      hintBanner.hidden = false;
    }
  }, 240);
  return true;
}

function handleTubeTap(idx) {
  if (isAnimating) finishPendingMove();
  if (idx < 0 || idx >= tubes.length) return;
  if (winDialog.open) return;

  if (selectedTube === -1) {
    if (!tubes[idx].length) return;
    if (Engine.isTubeComplete(tubes[idx], Engine.TUBE_CAPACITY)) {
      shakeTube(idx);
      return;
    }
    selectedTube = idx;
    playTone('select');
    renderBoard();
    return;
  }

  if (selectedTube === idx) {
    selectedTube = -1;
    renderBoard();
    return;
  }

  if (Engine.canPour(tubes, selectedTube, idx, Engine.TUBE_CAPACITY)) {
    executePour(selectedTube, idx);
    return;
  }

  // Smooth UX: tapping another movable non-empty tube immediately switches selection.
  if (tubes[idx].length > 0 && !Engine.isTubeComplete(tubes[idx], Engine.TUBE_CAPACITY)) {
    selectedTube = idx;
    playTone('select');
    renderBoard();
  } else {
    shakeTube(idx);
  }
}

function loadLevel(lvlNum) {
  finishPendingMove();
  const level = Math.max(1, Math.floor(Number(lvlNum) || 1));
  state.level = level;
  if (level > state.unlocked) state.unlocked = level;
  levelMeta = Engine.generateLevel(level);
  tubes = Engine.cloneTubes(levelMeta.tubes);
  state.moves = 0;
  state.extraTubes = 0;
  undoStack = [];
  selectedTube = -1;
  clearHint();
  saveState();
  renderBoard();
  updateHud();
}

function undoMove() {
  finishPendingMove();
  if (!undoStack.length) return;
  const prev = undoStack.pop();
  tubes = Engine.cloneTubes(prev.tubes);
  state.moves = prev.moves;
  state.extraTubes = prev.extraTubes;
  selectedTube = -1;
  clearHint();
  saveState();
  renderBoard();
  updateHud();
}

function resetLevel() {
  finishPendingMove();
  // Push pre-reset state onto undoStack so even an accidental reset is 1-tap reversible!
  if (state.moves > 0 || state.extraTubes > 0) {
    undoStack.push({
      tubes: Engine.cloneTubes(tubes),
      moves: state.moves,
      extraTubes: state.extraTubes
    });
  }
  tubes = Engine.cloneTubes(levelMeta.tubes);
  state.moves = 0;
  state.extraTubes = 0;
  selectedTube = -1;
  clearHint();
  saveState();
  renderBoard();
  updateHud();
  showToast(tr('resetUndone'));
}

function addExtraTube() {
  finishPendingMove();
  if (state.extraTubes >= Engine.MAX_EXTRA_TUBES) {
    showToast(tr('maxExtraTubes'));
    return;
  }
  undoStack.push({
    tubes: Engine.cloneTubes(tubes),
    moves: state.moves,
    extraTubes: state.extraTubes
  });
  tubes.push([]);
  state.extraTubes += 1;
  selectedTube = -1;
  clearHint();
  saveState();
  renderBoard();
  updateHud();
  showToast(tr('addedTube'));
}

function showHint() {
  finishPendingMove();
  const h = Engine.findBestHint(tubes, Engine.TUBE_CAPACITY, 8000);
  if (h.status === 'solved') {
    showToast(tr('hintAlreadySolved'));
    return;
  }
  if (h.status === 'deadend') {
    hintPair = null;
    hintBanner.textContent = tr('noMoves');
    hintBanner.hidden = false;
    renderBoard();
    showToast(tr('noMoves'), 2400);
    return;
  }
  hintPair = { from: h.from, to: h.to };
  selectedTube = h.from;
  hintBanner.textContent = tr('hintText', { from: h.from + 1, to: h.to + 1 });
  hintBanner.hidden = false;
  renderBoard();
}

function toggleSymbols() {
  state.symbols = !state.symbols;
  saveState();
  updateHud();
  boardEl.classList.toggle('hide-symbols', !state.symbols);
  showToast(tr(state.symbols ? 'symbolsOn' : 'symbolsOff'), 1400);
}

function toggleSound() {
  state.sound = !state.sound;
  saveState();
  updateHud();
  if (state.sound) playTone('select');
  showToast(tr(state.sound ? 'soundOn' : 'soundOff'), 1400);
}

async function shareProgress() {
  const text = tr('shareText', { level: state.level, moves: state.moves });
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      showToast(tr('copied'));
      return;
    }
  } catch {}
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(tr(ok ? 'copied' : 'copyFailed'));
  } catch {
    showToast(tr('copyFailed'));
  }
}

function openLevelsDialog() {
  const grid = el('levelsGrid');
  grid.replaceChildren();
  const maxShow = Math.max(12, state.unlocked + 3);
  for (let i = 1; i <= maxShow; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lvl-tile';
    if (i === state.level) btn.classList.add('current');
    if (state.best[String(i)]) btn.classList.add('done');
    const n = document.createElement('span');
    n.textContent = String(i);
    btn.appendChild(n);
    if (state.best[String(i)]) {
      const b = document.createElement('small');
      b.textContent = state.best[String(i)] + '';
      btn.appendChild(b);
    }
    btn.addEventListener('click', () => {
      levelsDialog.close();
      loadLevel(i);
    });
    grid.appendChild(btn);
  }
  levelsDialog.showModal();
}

function translate() {
  const code = currentLang();
  const t = messages[code] || messages.en;
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = getLabel(code, 'appName');
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  el('language').setAttribute('aria-label', getLabel(code, 'language'));
  el('help').setAttribute('aria-label', getLabel(code, 'help'));
  el('close').setAttribute('aria-label', getLabel(code, 'close'));
  el('closeLevels').setAttribute('aria-label', getLabel(code, 'close'));
  el('closeWin').setAttribute('aria-label', getLabel(code, 'close'));
  el('shareBtn').setAttribute('aria-label', getLabel(code, 'share'));
  for (const node of document.querySelectorAll('[data-text]')) {
    node.textContent = getLabel(code, node.dataset.text);
  }
  el('version').textContent = RELEASE + ' · Beta';
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'water-sort-zen', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  updateHud();
  renderBoard();
}

// Wire controls.
language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(langStorageKey, choice);
    else localStorage.removeItem(langStorageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};
window.addEventListener('languagechange', () => { if (!choice) translate(); });

el('help').onclick = () => helpDialog.showModal();
el('levelBtn').onclick = openLevelsDialog;
el('skipLevelBtn').onclick = () => { levelsDialog.close(); loadLevel(state.level + 1); };
el('shareBtn').onclick = shareProgress;
el('undoBtn').onclick = undoMove;
el('hintBtn').onclick = showHint;
el('addTubeBtn').onclick = addExtraTube;
el('resetBtn').onclick = resetLevel;
el('symbolsBtn').onclick = toggleSymbols;
el('soundBtn').onclick = toggleSound;
el('winNextBtn').onclick = () => { winDialog.close(); loadLevel(state.level + 1); };
el('winReplayBtn').onclick = () => { winDialog.close(); loadLevel(state.level); };
el('winShareBtn').onclick = shareProgress;

// Keyboard shortcuts (do not intercept Ctrl/Meta+S download shortcut).
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (helpDialog.open || levelsDialog.open || winDialog.open) return;
  const tag = document.activeElement?.tagName;
  if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;
  const k = e.key.toLowerCase();
  if (k === 'z') { e.preventDefault(); undoMove(); }
  else if (k === 'h') { e.preventDefault(); showHint(); }
  else if (k === 'r') { e.preventDefault(); resetLevel(); }
  else if (/^[1-9]$/.test(k)) {
    const idx = Number(k) - 1;
    if (idx < tubes.length) {
      e.preventDefault();
      handleTubeTap(idx);
    }
  }
});

let resizeTimer = 0;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => renderBoard(), 80);
});

translate();
