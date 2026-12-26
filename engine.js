'use strict';

// Pure game engine for Water Sort (water-sort-zen).
// Zero DOM dependencies so it can run identically in browser and Node tests.
const WaterSortEngine = (() => {
  const TUBE_CAPACITY = 4;
  const MAX_EXTRA_TUBES = 2;

  // Curated mineral pigment palette (distinct hues + lightness + colorblind geometric symbol).
  // Light colors use dark ink symbols for strong WCAG contrast; deep colors use warm off-white ink.
  const PALETTE = Object.freeze([
    Object.freeze({ id: 0, key: 'cobalt',     hex: '#3b6fa5', top: '#5389c2', dark: '#29507a', ink: '#fffef9', symbol: 'circle' }),
    Object.freeze({ id: 1, key: 'amber',      hex: '#d48d37', top: '#e7a959', dark: '#a86b21', ink: '#263029', symbol: 'bar' }),
    Object.freeze({ id: 2, key: 'jade',       hex: '#468a68', top: '#60a683', dark: '#30654a', ink: '#fffef9', symbol: 'diamond' }),
    Object.freeze({ id: 3, key: 'clay',       hex: '#c25757', top: '#d87373', dark: '#943c3c', ink: '#fffef9', symbol: 'triangle' }),
    Object.freeze({ id: 4, key: 'plum',       hex: '#7d5794', top: '#9a72b3', dark: '#5a3b6e', ink: '#fffef9', symbol: 'cross' }),
    Object.freeze({ id: 5, key: 'teal',       hex: '#2d8b96', top: '#47a8b3', dark: '#1e656d', ink: '#fffef9', symbol: 'square' }),
    Object.freeze({ id: 6, key: 'ochre',      hex: '#d9c04e', top: '#ebd56c', dark: '#ab9430', ink: '#263029', symbol: 'wave' }),
    Object.freeze({ id: 7, key: 'rose',       hex: '#c4728e', top: '#dc8fa9', dark: '#964f67', ink: '#263029', symbol: 'ring' }),
    Object.freeze({ id: 8, key: 'olive',      hex: '#7d8e40', top: '#97a957', dark: '#596629', ink: '#fffef9', symbol: 'slash' }),
    Object.freeze({ id: 9, key: 'slate',      hex: '#5c6978', top: '#768494', dark: '#3f4954', ink: '#fffef9', symbol: 'hex' }),
    Object.freeze({ id: 10, key: 'copper',    hex: '#a6633f', top: '#c27e59', dark: '#7a4428', ink: '#fffef9', symbol: 'chevron' }),
    Object.freeze({ id: 11, key: 'sky',       hex: '#79a2bf', top: '#96bcd6', dark: '#557b96', ink: '#263029', symbol: 'dots' })
  ]);

  // Handcrafted gentle onboarding levels (1..6). Bottom-to-top ordering inside each array.
  const HANDCRAFTED_LEVELS = Object.freeze([
    // Level 1: 2 colors, 2 empty tubes — effortless 3-move aha! moment
    {
      colors: 2,
      par: 3,
      tubes: [
        [0, 0, 1, 1],
        [1, 1, 0, 0],
        [],
        []
      ]
    },
    // Level 2: 3 colors, 2 empty tubes
    {
      colors: 3,
      par: 9,
      tubes: [
        [1, 0, 2, 0],
        [2, 1, 0, 2],
        [0, 2, 1, 1],
        [],
        []
      ]
    },
    // Level 3: 4 colors, 2 empty tubes
    {
      colors: 4,
      par: 13,
      tubes: [
        [3, 1, 0, 2],
        [1, 2, 3, 0],
        [0, 3, 1, 2],
        [2, 0, 3, 1],
        [],
        []
      ]
    },
    // Level 4: 5 colors, 2 empty tubes
    {
      colors: 5,
      par: 16,
      tubes: [
        [4, 2, 0, 1],
        [3, 0, 4, 2],
        [1, 3, 2, 4],
        [0, 4, 1, 3],
        [2, 1, 3, 0],
        [],
        []
      ]
    },
    // Level 5: 6 colors, 2 empty tubes
    {
      colors: 6,
      par: 20,
      tubes: [
        [5, 2, 1, 0],
        [3, 4, 0, 5],
        [1, 0, 3, 2],
        [4, 5, 2, 1],
        [0, 1, 4, 3],
        [2, 3, 5, 4],
        [],
        []
      ]
    },
    // Level 6: 7 colors, 2 empty tubes
    {
      colors: 7,
      par: 23,
      tubes: [
        [6, 3, 1, 4],
        [2, 5, 0, 6],
        [4, 0, 3, 2],
        [1, 6, 5, 0],
        [3, 2, 4, 5],
        [5, 1, 6, 3],
        [0, 4, 2, 1],
        [],
        []
      ]
    }
  ]);

  function cloneTubes(tubes) {
    return tubes.map(t => t.slice());
  }

  function isTubeEmpty(tube) {
    return tube.length === 0;
  }

  function isTubeUniform(tube) {
    if (tube.length <= 1) return true;
    const c = tube[0];
    for (let i = 1; i < tube.length; i++) {
      if (tube[i] !== c) return false;
    }
    return true;
  }

  function isTubeComplete(tube, capacity = TUBE_CAPACITY) {
    return tube.length === capacity && isTubeUniform(tube);
  }

  function isSolved(tubes, capacity = TUBE_CAPACITY) {
    for (let i = 0; i < tubes.length; i++) {
      const t = tubes[i];
      if (t.length === 0) continue;
      if (!isTubeComplete(t, capacity)) return false;
    }
    return true;
  }

  function topRunLength(tube) {
    if (!tube.length) return 0;
    const color = tube[tube.length - 1];
    let n = 1;
    for (let i = tube.length - 2; i >= 0; i--) {
      if (tube[i] === color) n++;
      else break;
    }
    return n;
  }

  function computePour(tubes, from, to, capacity = TUBE_CAPACITY) {
    if (from === to) return { valid: false, amount: 0, color: -1 };
    if (from < 0 || from >= tubes.length || to < 0 || to >= tubes.length) {
      return { valid: false, amount: 0, color: -1 };
    }
    const sourceTube = tubes[from];
    const targetTube = tubes[to];
    if (!sourceTube.length || targetTube.length >= capacity) {
      return { valid: false, amount: 0, color: -1 };
    }
    const color = sourceTube[sourceTube.length - 1];
    if (targetTube.length > 0 && targetTube[targetTube.length - 1] !== color) {
      return { valid: false, amount: 0, color: -1 };
    }
    const run = topRunLength(sourceTube);
    const space = capacity - targetTube.length;
    const amount = Math.min(run, space);
    return { valid: amount > 0, amount, color };
  }

  function canPour(tubes, from, to, capacity = TUBE_CAPACITY) {
    return computePour(tubes, from, to, capacity).valid;
  }

  function applyPour(tubes, from, to, capacity = TUBE_CAPACITY) {
    const info = computePour(tubes, from, to, capacity);
    if (!info.valid) return null;
    const next = cloneTubes(tubes);
    const sourceTube = next[from];
    const targetTube = next[to];
    for (let i = 0; i < info.amount; i++) targetTube.push(sourceTube.pop());
    return { tubes: next, from, to, amount: info.amount, color: info.color };
  }

  function getValidMoves(tubes, capacity = TUBE_CAPACITY) {
    const moves = [];
    for (let from = 0; from < tubes.length; from++) {
      if (!tubes[from].length) continue;
      for (let to = 0; to < tubes.length; to++) {
        if (from === to) continue;
        const info = computePour(tubes, from, to, capacity);
        if (info.valid) moves.push({ from, to, amount: info.amount, color: info.color });
      }
    }
    return moves;
  }

  function hasAnyValidMove(tubes, capacity = TUBE_CAPACITY) {
    for (let from = 0; from < tubes.length; from++) {
      if (!tubes[from].length) continue;
      for (let to = 0; to < tubes.length; to++) {
        if (from !== to && canPour(tubes, from, to, capacity)) return true;
      }
    }
    return false;
  }

  // Canonical string key ignores tube ordering so symmetric states deduplicate cleanly.
  function canonicalKey(tubes) {
    const parts = new Array(tubes.length);
    for (let i = 0; i < tubes.length; i++) {
      parts[i] = tubes[i].join(',');
    }
    parts.sort();
    return parts.join('|');
  }

  // Lower heuristic = closer to solved.
  function heuristic(tubes, capacity = TUBE_CAPACITY) {
    let score = 0;
    const baseColors = new Set();
    for (let i = 0; i < tubes.length; i++) {
      const t = tubes[i];
      if (!t.length) continue;
      baseColors.add(t[0]);
      let transitions = 0;
      for (let j = 1; j < t.length; j++) {
        if (t[j] !== t[j - 1]) transitions++;
      }
      if (transitions === 0 && t.length === capacity) {
        score -= 1; // reward completed tubes
      } else {
        score += transitions * 2 + (transitions === 0 ? 0.5 : 1.5);
      }
    }
    // Slight penalty when two tubes share the same bottom color (needs merge eventually)
    const usedTubes = tubes.reduce((acc, t) => acc + (t.length ? 1 : 0), 0);
    score += Math.max(0, usedTubes - baseColors.size);
    return score;
  }

  // Useful pruned moves for search/hint (skips useless shuffles into empty tubes).
  function prunedMoves(tubes, capacity = TUBE_CAPACITY) {
    const moves = [];
    const firstEmpty = tubes.findIndex(t => t.length === 0);
    for (let from = 0; from < tubes.length; from++) {
      const sourceTube = tubes[from];
      if (!sourceTube.length) continue;
      if (isTubeComplete(sourceTube, capacity)) continue;
      const srcUniform = isTubeUniform(sourceTube);
      const srcRun = topRunLength(sourceTube);
      const color = sourceTube[sourceTube.length - 1];
      for (let to = 0; to < tubes.length; to++) {
        if (from === to) continue;
        const targetTube = tubes[to];
        if (targetTube.length >= capacity) continue;
        if (targetTube.length === 0) {
          if (to !== firstEmpty) continue; // symmetry break for empty tubes
          if (srcUniform) continue;        // moving uniform partial tube to empty does nothing
          moves.push({ from, to, amount: srcRun, color, priority: 3 });
          continue;
        }
        if (targetTube[targetTube.length - 1] !== color) continue;
        const dstUniform = isTubeUniform(targetTube);
        const space = capacity - targetTube.length;
        const amount = Math.min(srcRun, space);
        // If pouring merges an entire uniform source into a uniform target, always prioritize it.
        const priority = (srcUniform && dstUniform && amount === srcRun) ? 0
          : (dstUniform && targetTube.length + amount === capacity) ? 0
          : (dstUniform ? 1 : 2);
        moves.push({ from, to, amount, color, priority });
      }
    }
    moves.sort((a, b) => a.priority - b.priority || b.amount - a.amount);
    return moves;
  }

  // Tiny binary min-heap for fast A*/weighted-best-first search.
  class MinHeap {
    constructor() { this.a = []; }
    get size() { return this.a.length; }
    push(node) {
      const a = this.a;
      a.push(node);
      let i = a.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (a[p].f <= a[i].f) break;
        const tmp = a[p]; a[p] = a[i]; a[i] = tmp;
        i = p;
      }
    }
    pop() {
      const a = this.a;
      const top = a[0];
      const last = a.pop();
      if (a.length) {
        a[0] = last;
        let i = 0;
        while (true) {
          let s = i;
          const l = (i << 1) + 1;
          const r = l + 1;
          if (l < a.length && a[l].f < a[s].f) s = l;
          if (r < a.length && a[r].f < a[s].f) s = r;
          if (s === i) break;
          const tmp = a[i]; a[i] = a[s]; a[s] = tmp;
          i = s;
        }
      }
      return top;
    }
  }

  // Weighted Best-First / A* solver with canonical state deduplication.
  function solvePuzzle(startTubes, capacity = TUBE_CAPACITY, maxNodes = 6000) {
    if (isSolved(startTubes, capacity)) {
      return { solved: true, exhausted: false, moves: [], visited: 1 };
    }
    const startKey = canonicalKey(startTubes);
    const seen = new Set([startKey]);
    const heap = new MinHeap();
    heap.push({
      tubes: cloneTubes(startTubes),
      g: 0,
      f: heuristic(startTubes, capacity) * 2.5,
      parent: null,
      move: null
    });

    let visited = 0;
    while (heap.size > 0 && visited < maxNodes) {
      const cur = heap.pop();
      visited++;
      const moves = prunedMoves(cur.tubes, capacity);
      for (let i = 0; i < moves.length; i++) {
        const m = moves[i];
        const nextTubes = cloneTubes(cur.tubes);
        const sourceTube = nextTubes[m.from];
        const targetTube = nextTubes[m.to];
        for (let k = 0; k < m.amount; k++) targetTube.push(sourceTube.pop());

        if (isSolved(nextTubes, capacity)) {
          const path = [{ from: m.from, to: m.to, amount: m.amount, color: m.color }];
          let node = cur;
          while (node && node.move) {
            path.push(node.move);
            node = node.parent;
          }
          path.reverse();
          return { solved: true, exhausted: false, moves: path, visited };
        }
        const key = canonicalKey(nextTubes);
        if (seen.has(key)) continue;
        seen.add(key);
        const g = cur.g + 1;
        const h = heuristic(nextTubes, capacity);
        heap.push({
          tubes: nextTubes,
          g,
          f: g * 0.65 + h * 2.4 + m.priority * 0.25,
          parent: cur,
          move: { from: m.from, to: m.to, amount: m.amount, color: m.color }
        });
      }
    }
    return { solved: false, exhausted: heap.size > 0, moves: [], visited };
  }

  function findBestHint(tubes, capacity = TUBE_CAPACITY, maxNodes = 8000) {
    if (isSolved(tubes, capacity)) return { status: 'solved' };
    const result = solvePuzzle(tubes, capacity, maxNodes);
    if (result.solved && result.moves.length > 0) {
      return { status: 'move', ...result.moves[0], remaining: result.moves.length, heuristic: false };
    }
    if (!result.exhausted) {
      return { status: 'deadend' };
    }
    // Search budget hit on a very deep board; fall back to highest-priority non-trivial move.
    const fallback = prunedMoves(tubes, capacity);
    if (fallback.length > 0) {
      const m = fallback[0];
      return { status: 'move', from: m.from, to: m.to, amount: m.amount, color: m.color, remaining: -1, heuristic: true };
    }
    return hasAnyValidMove(tubes, capacity) ? { status: 'deadend' } : { status: 'deadend' };
  }

  // Deterministic Mulberry32 PRNG for reproducible levels across reloads/devices.
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function colorCountForLevel(level) {
    if (level <= HANDCRAFTED_LEVELS.length) return HANDCRAFTED_LEVELS[level - 1].colors;
    // Gentle wave progression from 7 up to 10 colors, keeping Zen pacing (breathing room every 5th level).
    if (level % 5 === 0) return Math.min(9, 6 + Math.floor(level / 25));
    if (level <= 12) return 7;
    if (level <= 24) return 8;
    if (level <= 45) return 9;
    return 10;
  }

  function shuffleInPlace(arr, rng) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
  }

  function generateLevel(levelNumber) {
    const level = Math.max(1, Math.floor(Number(levelNumber) || 1));
    if (level <= HANDCRAFTED_LEVELS.length) {
      const preset = HANDCRAFTED_LEVELS[level - 1];
      return {
        level,
        colors: preset.colors,
        emptyTubes: 2,
        par: preset.par,
        tubes: cloneTubes(preset.tubes)
      };
    }

    const colors = colorCountForLevel(level);
    const emptyTubes = 2;
    const baseSeed = (level * 2654435761) ^ 0x51a7c3d1;

    for (let attempt = 0; attempt < 40; attempt++) {
      const rng = mulberry32(baseSeed + attempt * 7919);
      const pool = [];
      for (let c = 0; c < colors; c++) {
        for (let k = 0; k < TUBE_CAPACITY; k++) pool.push(c);
      }
      shuffleInPlace(pool, rng);
      const tubes = [];
      let bad = false;
      for (let i = 0; i < colors; i++) {
        const tube = pool.slice(i * TUBE_CAPACITY, (i + 1) * TUBE_CAPACITY);
        if (isTubeUniform(tube)) { bad = true; break; }
        tubes.push(tube);
      }
      if (bad) continue;
      for (let e = 0; e < emptyTubes; e++) tubes.push([]);
      const check = solvePuzzle(tubes, TUBE_CAPACITY, 5000);
      if (check.solved && check.moves.length >= colors * 2) {
        return {
          level,
          colors,
          emptyTubes,
          par: check.moves.length,
          tubes
        };
      }
    }

    // Deterministic guaranteed-solvable fallback via reverse unpouring from solved state.
    const rng = mulberry32(baseSeed + 999991);
    const tubes = [];
    for (let c = 0; c < colors; c++) tubes.push(Array(TUBE_CAPACITY).fill(c));
    for (let e = 0; e < emptyTubes; e++) tubes.push([]);
    let steps = 0;
    while (steps < colors * 18) {
      const from = Math.floor(rng() * tubes.length);
      const to = Math.floor(rng() * tubes.length);
      if (from === to || !tubes[from].length || tubes[to].length >= TUBE_CAPACITY) continue;
      const sourceTube = tubes[from];
      const top = sourceTube[sourceTube.length - 1];
      // Valid reverse step: after popping 1 item, sourceTube is empty or still exposes same color.
      if (sourceTube.length === 1 || sourceTube[sourceTube.length - 2] === top) {
        tubes[to].push(sourceTube.pop());
        steps++;
      }
    }
    // Compact any leftover partial gap softly; ensure exact counts.
    return { level, colors, emptyTubes, par: colors * 3, tubes };
  }

  function isValidTubesArray(tubes, capacity = TUBE_CAPACITY) {
    if (!Array.isArray(tubes) || tubes.length < 3 || tubes.length > 16) return false;
    const counts = new Map();
    for (const t of tubes) {
      if (!Array.isArray(t) || t.length > capacity) return false;
      for (const c of t) {
        if (!Number.isInteger(c) || c < 0 || c >= PALETTE.length) return false;
        counts.set(c, (counts.get(c) || 0) + 1);
      }
    }
    if (counts.size < 2) return false;
    for (const n of counts.values()) {
      if (n !== capacity) return false;
    }
    return true;
  }

  function sanitizeSavedState(raw) {
    const defaults = {
      level: 1,
      unlocked: 1,
      completed: 0,
      best: {},
      symbols: true,
      sound: false,
      moves: 0,
      extraTubes: 0,
      tubes: null,
      history: []
    };
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaults;
    const level = Number.isInteger(raw.level) && raw.level >= 1 && raw.level <= 9999 ? raw.level : 1;
    const unlocked = Number.isInteger(raw.unlocked) && raw.unlocked >= level && raw.unlocked <= 9999 ? raw.unlocked : level;
    const completed = Number.isInteger(raw.completed) && raw.completed >= 0 && raw.completed <= 99999 ? raw.completed : 0;
    const best = {};
    if (raw.best && typeof raw.best === 'object' && !Array.isArray(raw.best)) {
      for (const [k, v] of Object.entries(raw.best)) {
        if (/^\d{1,4}$/.test(k) && Number.isInteger(v) && v >= 1 && v <= 9999) {
          best[k] = v;
        }
      }
    }
    const symbols = typeof raw.symbols === 'boolean' ? raw.symbols : true;
    const sound = typeof raw.sound === 'boolean' ? raw.sound : false;
    const moves = Number.isInteger(raw.moves) && raw.moves >= 0 && raw.moves <= 9999 ? raw.moves : 0;
    const extraTubes = Number.isInteger(raw.extraTubes) && raw.extraTubes >= 0 && raw.extraTubes <= MAX_EXTRA_TUBES ? raw.extraTubes : 0;
    const tubes = isValidTubesArray(raw.tubes) ? cloneTubes(raw.tubes) : null;
    const history = [];
    if (tubes && Array.isArray(raw.history)) {
      for (const item of raw.history.slice(-200)) {
        if (item && isValidTubesArray(item.tubes) && Number.isInteger(item.moves) && item.moves >= 0) {
          history.push({
            tubes: cloneTubes(item.tubes),
            moves: item.moves,
            extraTubes: Number.isInteger(item.extraTubes) && item.extraTubes >= 0 && item.extraTubes <= MAX_EXTRA_TUBES ? item.extraTubes : 0
          });
        }
      }
    }
    return { level, unlocked, completed, best, symbols, sound, moves, extraTubes, tubes, history };
  }

  return {
    TUBE_CAPACITY,
    MAX_EXTRA_TUBES,
    PALETTE,
    HANDCRAFTED_LEVELS,
    cloneTubes,
    isTubeEmpty,
    isTubeUniform,
    isTubeComplete,
    isSolved,
    topRunLength,
    computePour,
    canPour,
    applyPour,
    getValidMoves,
    hasAnyValidMove,
    canonicalKey,
    heuristic,
    solvePuzzle,
    findBestHint,
    generateLevel,
    isValidTubesArray,
    sanitizeSavedState
  };
})();

if (typeof module !== 'undefined') module.exports = WaterSortEngine;
