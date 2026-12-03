/* =========================================================================
 * Motore di gioco del computer: negamax + alpha-beta + quiescenza
 * Valutazione con tabelle posizionali, struttura pedonale, coppia di alfieri.
 * ========================================================================= */

import {
  WHITE,
  typeOf,
  colorOf,
  opposite,
  applyMove,
  getLegalMoves,
  isInCheck,
  hasInsufficientMaterial,
} from './engine.js';

export const LEVELS = {
  1: {
    id: 1,
    name: 'Facile',
    depth: 1,
    timeMs: 500,
    randomness: 0.9,
    elo: '~800',
    description: 'Perfetto per imparare',
  },
  2: {
    id: 2,
    name: 'Medio',
    depth: 2,
    timeMs: 1200,
    randomness: 0.3,
    elo: '~1200',
    description: 'Un avversario onesto',
  },
  3: {
    id: 3,
    name: 'Difficile',
    depth: 3,
    timeMs: 2200,
    randomness: 0.06,
    elo: '~1600',
    description: 'Sbaglia poco',
  },
  4: {
    id: 4,
    name: 'Esperto',
    depth: 4,
    timeMs: 4000,
    randomness: 0,
    elo: '~2000',
    description: 'Calcolo profondo',
  },
};

const MATE = 100000;
const TIMEOUT = Symbol('timeout');

const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

/* Tabelle in coordinate "indice scacchiera" (0 = a8 ... 63 = h1). */
const PST = {
  p: [
    0, 0, 0, 0, 0, 0, 0, 0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
    5, 5, 10, 25, 25, 10, 5, 5,
    0, 0, 0, 20, 20, 0, 0, 0,
    5, -5, -10, 0, 0, -10, -5, 5,
    5, 10, 10, -20, -20, 10, 10, 5,
    0, 0, 0, 0, 0, 0, 0, 0,
  ],
  n: [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20, 0, 0, 0, 0, -20, -40,
    -30, 0, 10, 15, 15, 10, 0, -30,
    -30, 5, 15, 20, 20, 15, 5, -30,
    -30, 0, 15, 20, 20, 15, 0, -30,
    -30, 5, 10, 15, 15, 10, 5, -30,
    -40, -20, 0, 5, 5, 0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  b: [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 10, 10, 5, 0, -10,
    -10, 5, 5, 10, 10, 5, 5, -10,
    -10, 0, 10, 10, 10, 10, 0, -10,
    -10, 10, 10, 10, 10, 10, 10, -10,
    -10, 5, 0, 0, 0, 0, 5, -10,
    -20, -10, -10, -10, -10, -10, -10, -20,
  ],
  r: [
    0, 0, 0, 0, 0, 0, 0, 0,
    5, 10, 10, 10, 10, 10, 10, 5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    0, 0, 0, 5, 5, 0, 0, 0,
  ],
  q: [
    -20, -10, -10, -5, -5, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 5, 5, 5, 0, -10,
    -5, 0, 5, 5, 5, 5, 0, -5,
    0, 0, 5, 5, 5, 5, 0, -5,
    -10, 5, 5, 5, 5, 5, 0, -10,
    -10, 0, 5, 0, 0, 0, 0, -10,
    -20, -10, -10, -5, -5, -10, -10, -20,
  ],
  kMid: [
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    20, 20, 0, 0, 0, 0, 20, 20,
    20, 30, 10, 0, 0, 10, 30, 20,
  ],
  kEnd: [
    -50, -40, -30, -20, -20, -30, -40, -50,
    -30, -20, -10, 0, 0, -10, -20, -30,
    -30, -10, 20, 30, 30, 20, -10, -30,
    -30, -10, 30, 40, 40, 30, -10, -30,
    -30, -10, 30, 40, 40, 30, -10, -30,
    -30, -10, 20, 30, 30, 20, -10, -30,
    -30, -30, 0, 0, 0, 0, -30, -30,
    -50, -30, -30, -30, -30, -30, -30, -50,
  ],
};

const PASSED_BONUS = [0, 5, 12, 25, 45, 75, 120];

const mirror = (index) => (7 - (index >> 3)) * 8 + (index & 7);
const evalSign = (color) => (color === WHITE ? 1 : -1);

/* ----------------------------- valutazione ------------------------------ */

export function evaluate(state) {
  const { board } = state;
  let score = 0;
  let nonPawnMaterial = 0;
  const bishops = { w: 0, b: 0 };
  const pawns = { w: [], b: [] };
  const pawnFiles = { w: new Array(8).fill(0), b: new Array(8).fill(0) };
  const kingSquares = { w: -1, b: -1 };

  for (let i = 0; i < 64; i += 1) {
    const piece = board[i];
    if (!piece) continue;
    const type = typeOf(piece);
    const color = colorOf(piece);
    const sign = evalSign(color);
    const mirrored = color === WHITE ? i : mirror(i);

    score += sign * VALUE[type];
    if (type !== 'k' && type !== 'p') nonPawnMaterial += VALUE[type];
    if (type === 'b') bishops[color] += 1;
    if (type === 'p') {
      pawns[color].push(i);
      pawnFiles[color][i & 7] += 1;
    }
    if (type === 'k') kingSquares[color] = i;

    if (type === 'p') score += sign * PST.p[mirrored];
    else if (type === 'n') score += sign * PST.n[mirrored];
    else if (type === 'b') score += sign * PST.b[mirrored];
    else if (type === 'r') score += sign * PST.r[mirrored];
    else if (type === 'q') score += sign * PST.q[mirrored];
  }

  // Re: posizione in base alla fase della partita.
  const endgame = nonPawnMaterial <= 1800;
  const kingTable = endgame ? PST.kEnd : PST.kMid;
  if (kingSquares.w !== -1) score += kingTable[kingSquares.w];
  if (kingSquares.b !== -1) score += -kingTable[mirror(kingSquares.b)];

  // Coppia di alfieri.
  if (bishops.w >= 2) score += 32;
  if (bishops.b >= 2) score -= 32;

  // Colonna aperta / semiaperta per le torri.
  for (let i = 0; i < 64; i += 1) {
    const piece = board[i];
    if (!piece || typeOf(piece) !== 'r') continue;
    const color = colorOf(piece);
    const file = i & 7;
    const sign = evalSign(color);
    const own = pawnFiles[color][file];
    const enemy = pawnFiles[opposite(color)][file];
    if (own === 0 && enemy === 0) score += sign * 14;
    else if (own === 0) score += sign * 7;
  }

  // Struttura pedonale: pedoni doppi e isolati.
  for (const color of ['w', 'b']) {
    const sign = evalSign(color);
    const files = pawnFiles[color];
    for (let file = 0; file < 8; file += 1) {
      if (files[file] > 1) score += sign * -14 * (files[file] - 1);
      if (
        files[file] > 0 &&
        (file === 0 || files[file - 1] === 0) &&
        (file === 7 || files[file + 1] === 0)
      ) {
        score += sign * -16;
      }
    }

    // Pedoni passati.
    for (const square of pawns[color]) {
      const row = square >> 3;
      const col = square & 7;
      const dir = color === WHITE ? -1 : 1;
      const enemyPawn = color === WHITE ? 'p' : 'P';
      let blocked = false;
      for (let r = row + dir; r >= 0 && r < 8 && !blocked; r += dir) {
        for (let c = Math.max(0, col - 1); c <= Math.min(7, col + 1); c += 1) {
          if (board[r * 8 + c] === enemyPawn) {
            blocked = true;
            break;
          }
        }
      }
      if (!blocked) {
        const advanced = color === WHITE ? 6 - row : row - 1;
        score += sign * PASSED_BONUS[Math.max(0, Math.min(6, advanced))];
      }
    }
  }

  return Math.round(score);
}

const evaluateForTurn = (state) => evaluate(state) * (state.turn === WHITE ? 1 : -1);

/* ------------------------------- ricerca -------------------------------- */

function moveScore(state, move) {
  const captured = move.captured;
  let score = 0;
  if (captured) score += 10 * VALUE[typeOf(captured)] - VALUE[typeOf(move.piece)];
  if (move.promotion) score += VALUE[move.promotion] + 800;
  if (move.castle) score += 30;
  return score;
}

function orderMoves(state, moves) {
  moves.sort((a, b) => moveScore(state, b) - moveScore(state, a));
  return moves;
}

function checkTime(ctx) {
  ctx.nodes += 1;
  if ((ctx.nodes & 1023) === 0 && Date.now() > ctx.deadline) throw TIMEOUT;
}

function quiesce(state, alpha, beta, ply, ctx) {
  checkTime(ctx);

  if (ply > 26) return evaluateForTurn(state);

  if (state.halfmove >= 100 || hasInsufficientMaterial(state.board)) return 0;

  const inCheck = isInCheck(state, state.turn);

  if (!inCheck) {
    const standPat = evaluateForTurn(state);
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
  }

  const moves = getLegalMoves(state);
  if (moves.length === 0) return inCheck ? -MATE + ply : 0;

  const candidates = inCheck ? moves : moves.filter((m) => m.capture || m.promotion);
  if (candidates.length === 0) return alpha;

  orderMoves(state, candidates);

  let best = inCheck ? -Infinity : alpha;
  for (const move of candidates) {
    const next = applyMove(state, move);
    const score = -quiesce(next, -beta, -alpha, ply + 1, ctx);
    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }
  return best;
}

function negamax(state, depth, alpha, beta, ply, ctx) {
  checkTime(ctx);

  if (state.halfmove >= 100 || hasInsufficientMaterial(state.board)) return 0;

  if (depth <= 0) return quiesce(state, alpha, beta, ply, ctx);

  const moves = getLegalMoves(state);
  if (moves.length === 0) {
    return isInCheck(state, state.turn) ? -MATE + ply : 0;
  }

  orderMoves(state, moves);

  let best = -Infinity;
  for (const move of moves) {
    const next = applyMove(state, move);
    const score = -negamax(next, depth - 1, -beta, -alpha, ply + 1, ctx);
    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }
  return best;
}

/**
 * Trova la mossa migliore per il lato al tratto.
 * @param {object} state posizione di partenza
 * @param {{depth:number,timeMs:number,randomness?:number}} options
 * @returns {object|null} mossa legale
 */
export function findBestMove(state, options = {}) {
  const {
    depth: maxDepth = 3,
    timeMs = 2000,
    randomness = 0,
  } = options;

  const legalMoves = getLegalMoves(state);
  if (legalMoves.length === 0) return null;
  if (legalMoves.length === 1) return legalMoves[0];

  // Livello facile: ogni tanto gioca una mossa casuale (ma legale).
  if (randomness >= 0.5 && Math.random() < 0.62) {
    return legalMoves[Math.floor(Math.random() * legalMoves.length)];
  }

  const ctx = { nodes: 0, deadline: Date.now() + timeMs };
  const deadlineSafety = ctx.deadline + 250;

  let ordered = orderMoves(state, legalMoves.slice());
  let bestMove = ordered[0];
  let bestScore = -Infinity;
  let lastScores = [];

  for (let depth = 1; depth <= maxDepth; depth += 1) {
    let iterationBest = null;
    let iterationScore = -Infinity;
    const scores = [];

    try {
      for (const move of ordered) {
        const next = applyMove(state, move);
        const score = -negamax(next, depth - 1, -Infinity, Infinity, 1, ctx);
        scores.push({ move, score });
        if (score > iterationScore) {
          iterationScore = score;
          iterationBest = move;
        }
        if (Date.now() > deadlineSafety) throw TIMEOUT;
      }
    } catch (error) {
      if (error !== TIMEOUT) throw error;
      break;
    }

    if (!iterationBest) break;

    bestMove = iterationBest;
    bestScore = iterationScore;
    lastScores = scores.sort((a, b) => b.score - a.score);
    ordered = lastScores.map((entry) => entry.move);

    if (bestScore > MATE - 1000) break; // matto forzato trovato
    if (Date.now() > ctx.deadline) break;
  }

  // Un pizzico di imprevedibilità per i livelli bassi.
  if (randomness > 0 && lastScores.length > 1 && Math.random() < randomness) {
    const margin = 40 + randomness * 140;
    const pool = lastScores.filter((entry) => entry.score >= bestScore - margin);
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) return pick.move;
  }

  return bestMove;
}

export const aiInfo = { MATE, evaluate };
