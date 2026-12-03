/* =========================================================================
 * Engine scacchistico completo (regole FIDE)
 * - Generazione mosse legali, scacco, matto, stallo
 * - Arrocco, en passant, promozione
 * - Triplice ripetizione, regola delle 50 mosse, materiale insufficiente
 * - Notazione algebrica (SAN), FEN e chiavi di posizione
 * ========================================================================= */

export const WHITE = 'w';
export const BLACK = 'b';
export const FILES = 'abcdefgh';
export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const PIECE_NAMES = {
  p: 'Pedone',
  n: 'Cavallo',
  b: 'Alfiere',
  r: 'Torre',
  q: 'Donna',
  k: 'Re',
};

const KNIGHT_OFFSETS = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2], [1, 2], [2, -1], [2, 1],
];
const KING_OFFSETS = [
  [-1, -1], [-1, 0], [-1, 1], [0, -1],
  [0, 1], [1, -1], [1, 0], [1, 1],
];
const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

/* ------------------------------- utils --------------------------------- */

export const colorOf = (piece) => (piece === piece.toUpperCase() ? WHITE : BLACK);
export const typeOf = (piece) => piece.toLowerCase();
export const opposite = (color) => (color === WHITE ? BLACK : WHITE);

export const rowOf = (square) => square >> 3;
export const colOf = (square) => square & 7;
export const squareAt = (row, col) => row * 8 + col;
export const inside = (row, col) => row >= 0 && row < 8 && col >= 0 && col < 8;
export const squareName = (square) => FILES[square & 7] + (8 - (square >> 3));

export function squareIndex(name) {
  if (!name || name === '-') return null;
  return (8 - Number(name[1])) * 8 + FILES.indexOf(name[0]);
}

export function parseFen(fen = START_FEN) {
  const parts = fen.trim().split(/\s+/);
  const placement = parts[0] || '8/8/8/8/8/8/8/8';
  const turn = parts[1] === 'b' ? BLACK : WHITE;
  const castling = parts[2] || '-';
  const ep = parts[3] || '-';
  const halfmove = Number.parseInt(parts[4] ?? '0', 10) || 0;
  const fullmove = Number.parseInt(parts[5] ?? '1', 10) || 1;

  const board = new Array(64).fill(null);
  let index = 0;
  for (const ch of placement) {
    if (ch === '/') continue;
    if (ch >= '1' && ch <= '8') index += Number(ch);
    else board[index++] = ch;
  }

  return {
    board,
    turn,
    castling: {
      wK: castling.includes('K'),
      wQ: castling.includes('Q'),
      bK: castling.includes('k'),
      bQ: castling.includes('q'),
    },
    ep: squareIndex(ep),
    halfmove,
    fullmove,
  };
}

export function toFen(state) {
  let placement = '';
  for (let row = 0; row < 8; row += 1) {
    let empty = 0;
    for (let col = 0; col < 8; col += 1) {
      const piece = state.board[row * 8 + col];
      if (piece) {
        if (empty) placement += empty;
        empty = 0;
        placement += piece;
      } else {
        empty += 1;
      }
    }
    if (empty) placement += empty;
    if (row < 7) placement += '/';
  }

  const { castling } = state;
  const rights =
    `${castling.wK ? 'K' : ''}${castling.wQ ? 'Q' : ''}` +
    `${castling.bK ? 'k' : ''}${castling.bQ ? 'q' : ''}`;

  const ep = state.ep === null ? '-' : squareName(state.ep);
  return `${placement} ${state.turn} ${rights || '-'} ${ep} ${state.halfmove} ${state.fullmove}`;
}

export const createInitialState = () => parseFen(START_FEN);
export const cloneState = (state) => ({
  ...state,
  board: state.board.slice(),
  castling: { ...state.castling },
});

/** Chiave per la triplice ripetizione: posizione + tratto + arrocchi + ep. */
export function positionKey(state) {
  return toFen(state).split(' ').slice(0, 4).join(' ');
}

/* --------------------------- attacchi / scacco -------------------------- */

export function findKing(board, color) {
  const king = color === WHITE ? 'K' : 'k';
  for (let i = 0; i < 64; i += 1) if (board[i] === king) return i;
  return -1;
}

export function isSquareAttacked(board, square, byColor) {
  if (square === null || square === undefined) return false;
  const row = rowOf(square);
  const col = colOf(square);

  // Pedoni
  const pawn = byColor === WHITE ? 'P' : 'p';
  const pawnRow = byColor === WHITE ? row + 1 : row - 1;
  if (inside(pawnRow, col - 1) && board[squareAt(pawnRow, col - 1)] === pawn) return true;
  if (inside(pawnRow, col + 1) && board[squareAt(pawnRow, col + 1)] === pawn) return true;

  // Cavalli
  const knight = byColor === WHITE ? 'N' : 'n';
  for (const [dr, dc] of KNIGHT_OFFSETS) {
    const r = row + dr;
    const c = col + dc;
    if (inside(r, c) && board[squareAt(r, c)] === knight) return true;
  }

  // Re
  const king = byColor === WHITE ? 'K' : 'k';
  for (const [dr, dc] of KING_OFFSETS) {
    const r = row + dr;
    const c = col + dc;
    if (inside(r, c) && board[squareAt(r, c)] === king) return true;
  }

  // Torre / Donna
  const rook = byColor === WHITE ? 'R' : 'r';
  const queen = byColor === WHITE ? 'Q' : 'q';
  for (const [dr, dc] of ROOK_DIRS) {
    let r = row + dr;
    let c = col + dc;
    while (inside(r, c)) {
      const piece = board[squareAt(r, c)];
      if (piece) {
        if (piece === rook || piece === queen) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Alfiere / Donna
  const bishop = byColor === WHITE ? 'B' : 'b';
  for (const [dr, dc] of BISHOP_DIRS) {
    let r = row + dr;
    let c = col + dc;
    while (inside(r, c)) {
      const piece = board[squareAt(r, c)];
      if (piece) {
        if (piece === bishop || piece === queen) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

export function isInCheck(state, color = state.turn) {
  const king = findKing(state.board, color);
  if (king === -1) return false;
  return isSquareAttacked(state.board, king, opposite(color));
}

/* ------------------------------ mosse ----------------------------------- */

function makeMove(state, from, to, extra = {}) {
  return {
    from,
    to,
    piece: state.board[from],
    captured: state.board[to] ?? null,
    promotion: null,
    castle: null,
    enPassant: false,
    double: false,
    ...extra,
  };
}

function addPromotions(moves, state, from, to, captured) {
  for (const promotion of ['q', 'r', 'b', 'n']) {
    moves.push(makeMove(state, from, to, { promotion, captured }));
  }
}

export function generatePseudoMoves(state) {
  const { board, turn } = state;
  const moves = [];
  const enemy = opposite(turn);

  for (let from = 0; from < 64; from += 1) {
    const piece = board[from];
    if (!piece || colorOf(piece) !== turn) continue;

    const type = typeOf(piece);
    const row = rowOf(from);
    const col = colOf(from);

    if (type === 'p') {
      const dir = turn === WHITE ? -1 : 1;
      const startRow = turn === WHITE ? 6 : 1;
      const promoRow = turn === WHITE ? 0 : 7;

      const oneRow = row + dir;
      if (inside(oneRow, col)) {
        const one = squareAt(oneRow, col);
        if (!board[one]) {
          if (oneRow === promoRow) addPromotions(moves, state, from, one, null);
          else moves.push(makeMove(state, from, one));

          const twoRow = row + dir * 2;
          if (row === startRow) {
            const two = squareAt(twoRow, col);
            if (!board[two]) moves.push(makeMove(state, from, two, { double: true }));
          }
        }
      }

      for (const dc of [-1, 1]) {
        const r = row + dir;
        const c = col + dc;
        if (!inside(r, c)) continue;
        const target = squareAt(r, c);
        const targetPiece = board[target];
        if (targetPiece && colorOf(targetPiece) === enemy) {
          if (r === promoRow) addPromotions(moves, state, from, target, targetPiece);
          else moves.push(makeMove(state, from, target));
        } else if (!targetPiece && state.ep === target) {
          const capturedSquare = target + (turn === WHITE ? 8 : -8);
          moves.push(
            makeMove(state, from, target, {
              enPassant: true,
              captured: board[capturedSquare],
            }),
          );
        }
      }
    } else if (type === 'n' || type === 'k') {
      const offsets = type === 'n' ? KNIGHT_OFFSETS : KING_OFFSETS;
      for (const [dr, dc] of offsets) {
        const r = row + dr;
        const c = col + dc;
        if (!inside(r, c)) continue;
        const target = squareAt(r, c);
        const targetPiece = board[target];
        if (!targetPiece || colorOf(targetPiece) === enemy) {
          moves.push(makeMove(state, from, target));
        }
      }

      if (type === 'k') {
        const home = turn === WHITE ? 60 : 4;
        if (from === home) {
          const rookChar = turn === WHITE ? 'R' : 'r';
          const canK = turn === WHITE ? state.castling.wK : state.castling.bK;
          const canQ = turn === WHITE ? state.castling.wQ : state.castling.bQ;

          if (
            canK &&
            board[home + 3] === rookChar &&
            !board[home + 1] &&
            !board[home + 2] &&
            !isSquareAttacked(board, home, enemy) &&
            !isSquareAttacked(board, home + 1, enemy) &&
            !isSquareAttacked(board, home + 2, enemy)
          ) {
            moves.push(makeMove(state, from, home + 2, { castle: 'k' }));
          }

          if (
            canQ &&
            board[home - 4] === rookChar &&
            !board[home - 1] &&
            !board[home - 2] &&
            !board[home - 3] &&
            !isSquareAttacked(board, home, enemy) &&
            !isSquareAttacked(board, home - 1, enemy) &&
            !isSquareAttacked(board, home - 2, enemy)
          ) {
            moves.push(makeMove(state, from, home - 2, { castle: 'q' }));
          }
        }
      }
    } else {
      const dirs =
        type === 'r' ? ROOK_DIRS : type === 'b' ? BISHOP_DIRS : [...ROOK_DIRS, ...BISHOP_DIRS];
      for (const [dr, dc] of dirs) {
        let r = row + dr;
        let c = col + dc;
        while (inside(r, c)) {
          const target = squareAt(r, c);
          const targetPiece = board[target];
          if (!targetPiece) {
            moves.push(makeMove(state, from, target));
          } else {
            if (colorOf(targetPiece) === enemy) moves.push(makeMove(state, from, target));
            break;
          }
          r += dr;
          c += dc;
        }
      }
    }
  }

  return moves;
}

export function applyMove(state, move) {
  const board = state.board.slice();
  const piece = board[move.from] ?? move.piece;
  const color = colorOf(piece);
  const capturedSquare = move.enPassant
    ? move.to + (color === WHITE ? 8 : -8)
    : move.to;
  const captured = board[capturedSquare] ?? null;

  board[move.from] = null;
  if (move.enPassant) board[capturedSquare] = null;

  board[move.to] = move.promotion
    ? color === WHITE
      ? move.promotion.toUpperCase()
      : move.promotion.toLowerCase()
    : piece;

  if (move.castle) {
    const rook = color === WHITE ? 'R' : 'r';
    if (move.castle === 'k') {
      board[move.to + 1] = null;
      board[move.to - 1] = rook;
    } else {
      board[move.to - 2] = null;
      board[move.to + 1] = rook;
    }
  }

  const castling = { ...state.castling };
  const type = typeOf(piece);

  if (type === 'k') {
    if (color === WHITE) {
      castling.wK = false;
      castling.wQ = false;
    } else {
      castling.bK = false;
      castling.bQ = false;
    }
  }

  if (type === 'r') {
    if (move.from === 56) castling.wQ = false;
    if (move.from === 63) castling.wK = false;
    if (move.from === 0) castling.bQ = false;
    if (move.from === 7) castling.bK = false;
  }

  if (captured && typeOf(captured) === 'r') {
    if (capturedSquare === 56) castling.wQ = false;
    if (capturedSquare === 63) castling.wK = false;
    if (capturedSquare === 0) castling.bQ = false;
    if (capturedSquare === 7) castling.bK = false;
  }

  const pawnMove = type === 'p';
  const isCapture = Boolean(captured);

  return {
    board,
    turn: opposite(state.turn),
    castling,
    ep: pawnMove && Math.abs(move.to - move.from) === 16 ? (move.to + move.from) / 2 : null,
    halfmove: pawnMove || isCapture ? 0 : state.halfmove + 1,
    fullmove: state.turn === BLACK ? state.fullmove + 1 : state.fullmove,
  };
}

export function getLegalMoves(state) {
  const legal = [];
  const mover = state.turn;
  for (const move of generatePseudoMoves(state)) {
    const next = applyMove(state, move);
    if (!isInCheck(next, mover)) legal.push(move);
  }
  return legal;
}

export function findLegalMove(state, from, to, promotion = null) {
  return (
    getLegalMoves(state).find(
      (m) =>
        m.from === from &&
        m.to === to &&
        (promotion ? m.promotion === promotion : !m.promotion),
    ) ?? null
  );
}

/* --------------------------- notazione / stato -------------------------- */

function checkSuffix(state) {
  if (!isInCheck(state, state.turn)) return '';
  return getLegalMoves(state).length === 0 ? '#' : '+';
}

export function moveToSan(state, move, legalMoves = getLegalMoves(state)) {
  const type = typeOf(move.piece ?? state.board[move.from]);
  const isCapture = Boolean(move.captured) || move.enPassant;
  const next = applyMove(state, move);
  const suffix = checkSuffix(next);

  if (move.castle === 'k') return `O-O${suffix}`;
  if (move.castle === 'q') return `O-O-O${suffix}`;

  if (type === 'p') {
    let san = '';
    if (isCapture) san += `${FILES[colOf(move.from)]}x`;
    san += squareName(move.to);
    if (move.promotion) san += `=${move.promotion.toUpperCase()}`;
    return san + suffix;
  }

  let san = type.toUpperCase();
  const others = legalMoves.filter(
    (m) => m.to === move.to && m.from !== move.from && typeOf(m.piece) === type,
  );
  if (others.length > 0) {
    const sameFile = others.some((m) => colOf(m.from) === colOf(move.from));
    const sameRank = others.some((m) => rowOf(m.from) === rowOf(move.from));
    if (!sameFile) san += FILES[colOf(move.from)];
    else if (!sameRank) san += String(8 - rowOf(move.from));
    else san += squareName(move.from);
  }

  if (isCapture) san += 'x';
  san += squareName(move.to);
  return san + suffix;
}

export function hasInsufficientMaterial(board) {
  const pieces = [];
  const bishopSquares = [];

  for (let i = 0; i < 64; i += 1) {
    const piece = board[i];
    if (!piece) continue;
    const type = typeOf(piece);
    if (type === 'k') continue;
    pieces.push(piece);
    if (type === 'b') bishopSquares.push(i);
  }

  if (pieces.length === 0) return true;
  if (pieces.length === 1) return ['b', 'n'].includes(typeOf(pieces[0]));

  if (
    pieces.length === 2 &&
    pieces.every((p) => typeOf(p) === 'b') &&
    colorOf(pieces[0]) !== colorOf(pieces[1])
  ) {
    const color = (i) => ((i >> 3) + (i & 7)) % 2;
    return color(bishopSquares[0]) === color(bishopSquares[1]);
  }

  return false;
}

/**
 * Stato della partita.
 * @param {object} state
 * @param {number} repetitionCount quante volte la posizione attuale è già comparsa
 */
export function getGameStatus(state, repetitionCount = 1) {
  const legalMoves = getLegalMoves(state);
  const check = isInCheck(state, state.turn);

  if (legalMoves.length === 0) {
    return check
      ? { over: true, winner: opposite(state.turn), reason: 'checkmate', check, legalMoves }
      : { over: true, winner: null, reason: 'stalemate', check, legalMoves };
  }

  if (state.halfmove >= 100) {
    return { over: true, winner: null, reason: 'fifty', check, legalMoves };
  }

  if (repetitionCount >= 3) {
    return { over: true, winner: null, reason: 'repetition', check, legalMoves };
  }

  if (hasInsufficientMaterial(state.board)) {
    return { over: true, winner: null, reason: 'material', check, legalMoves };
  }

  return { over: false, winner: null, reason: null, check, legalMoves };
}

export const RESULT_LABELS = {
  checkmate: 'Scacco matto',
  stalemate: 'Stallo',
  fifty: 'Regola delle 50 mosse',
  repetition: 'Triplice ripetizione',
  material: 'Materiale insufficiente',
  timeout: 'Tempo scaduto',
  resign: 'Abbandono',
  agreement: 'Patta d’accordo',
};
