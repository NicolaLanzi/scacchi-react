import { parseFen, getLegalMoves, applyMove, START_FEN } from '../src/chess/engine.js';

function perft(state, depth) {
  if (depth === 0) return 1;
  const moves = getLegalMoves(state);
  if (depth === 1) return moves.length;
  let nodes = 0;
  for (const move of moves) nodes += perft(applyMove(state, move), depth - 1);
  return nodes;
}

const cases = [
  { name: 'start', fen: START_FEN, expected: [20, 400, 8902, 197281] },
  {
    name: 'kiwipete',
    fen: 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',
    expected: [48, 2039, 97862],
  },
  {
    name: 'position3',
    fen: '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1',
    expected: [14, 191, 2812, 43238],
  },
  {
    name: 'position4',
    fen: 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1',
    expected: [6, 264, 9467],
  },
  {
    name: 'position5',
    fen: 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8',
    expected: [44, 1486, 62379],
  },
];

let failed = false;
for (const test of cases) {
  for (let depth = 1; depth <= test.expected.length; depth += 1) {
    const started = Date.now();
    const nodes = perft(parseFen(test.fen), depth);
    const ok = nodes === test.expected[depth - 1];
    if (!ok) failed = true;
    console.log(
      `${ok ? 'OK  ' : 'FAIL'} ${test.name} depth ${depth}: ${nodes} (atteso ${test.expected[depth - 1]}) ${Date.now() - started}ms`,
    );
  }
}
process.exit(failed ? 1 : 0);
