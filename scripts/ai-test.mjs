import { parseFen, applyMove, getLegalMoves, moveToSan, getGameStatus, toFen, START_FEN } from '../src/chess/engine.js';
import { findBestMove, LEVELS, evaluate } from '../src/chess/ai.js';

const mate = parseFen('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1');
const mateMove = findBestMove(mate, LEVELS[3]);
console.log('Matto in 1:', mateMove && moveToSan(mate, mateMove), 'eval start:', evaluate(parseFen(START_FEN)));

let state = parseFen(START_FEN);
for (let i = 0; i < 12; i += 1) {
  const started = Date.now();
  const move = findBestMove(state, LEVELS[2]);
  const elapsed = Date.now() - started;
  if (!move) break;
  const san = moveToSan(state, move);
  state = applyMove(state, move);
  const status = getGameStatus(state);
  console.log(`${i + 1}. ${san} (${elapsed}ms) turn=${state.turn} over=${status.over} check=${status.check}`);
  if (status.over) break;
}

// Posizione tattica: la donna nera è appesa su a8, il bianco deve prenderla.
const tactic = parseFen('q3k3/8/8/8/8/8/8/Q3K3 w - - 0 1');
const t0 = Date.now();
const tactical = findBestMove(tactic, LEVELS[3]);
console.log('Tattica:', tactical && moveToSan(tactic, tactical), `${Date.now() - t0}ms`, 'legal:', getLegalMoves(tactic).length);
console.log('FEN finale:', toFen(state));
