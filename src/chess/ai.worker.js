import { parseFen } from './engine.js';
import { LEVELS, findBestMove } from './ai.js';

self.onmessage = (event) => {
  const { fen, level, requestId } = event.data ?? {};
  if (!fen) return;

  const config = LEVELS[level] ?? LEVELS[2];
  try {
    const state = parseFen(fen);
    const started = Date.now();
    const move = findBestMove(state, config);
    self.postMessage({
      requestId,
      move,
      elapsed: Date.now() - started,
    });
  } catch (error) {
    self.postMessage({
      requestId,
      move: null,
      error: error instanceof Error ? error.message : String(error),
    });
  }
};
