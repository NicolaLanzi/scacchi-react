import { useCallback, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FILES, colorOf, typeOf, PIECE_NAMES } from '../chess/engine';
import { Piece } from './Pieces';

const DRAG_THRESHOLD = 6;

function displayCoords(index, orientation) {
  const row = index >> 3;
  const col = index & 7;
  return orientation === 'w' ? [row, col] : [7 - row, 7 - col];
}

export default function Board({
  board,
  orientation = 'w',
  selected = null,
  legalMoves = [],
  lastMove = null,
  checkSquare = null,
  interactive = false,
  movableColor = 'w',
  animatePly = null,
  onSelect,
  onMove,
  onInvalidMove,
}) {
  const boardRef = useRef(null);
  const dragRef = useRef(null);
  const suppressClick = useRef(false);
  const [drag, setDrag] = useState(null);

  const squareFromPoint = useCallback(
    (clientX, clientY) => {
      const element = boardRef.current;
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      const size = rect.width / 8;
      if (size <= 0) return null;
      const col = Math.floor((clientX - rect.left) / size);
      const row = Math.floor((clientY - rect.top) / size);
      if (col < 0 || col > 7 || row < 0 || row > 7) return null;
      const displayIndex = row * 8 + col;
      return orientation === 'w' ? displayIndex : 63 - displayIndex;
    },
    [orientation],
  );

  const handlePointerDown = (event) => {
    if (!interactive) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    const from = squareFromPoint(event.clientX, event.clientY);
    if (from === null) return;
    const piece = board[from];
    if (!piece || colorOf(piece) !== movableColor) return;

    const rect = boardRef.current.getBoundingClientRect();
    const dragInfo = {
      from,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      size: rect.width / 8,
      pointerId: event.pointerId,
      active: false,
    };
    dragRef.current = dragInfo;
    setDrag(dragInfo);
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event) => {
    const info = dragRef.current;
    if (!info || info.pointerId !== event.pointerId) return;

    if (!info.active) {
      const distance = Math.hypot(event.clientX - info.startX, event.clientY - info.startY);
      if (distance < DRAG_THRESHOLD) return;
      info.active = true;
      onSelect?.(info.from);
    }

    info.x = event.clientX;
    info.y = event.clientY;
    setDrag({ ...info });
  };

  const finishDrag = (event) => {
    const info = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    if (!info) return;

    if (event?.currentTarget?.hasPointerCapture?.(info.pointerId)) {
      event.currentTarget.releasePointerCapture(info.pointerId);
    }

    if (!info.active) return;
    if (event?.type === 'pointercancel') return;

    // Evita che il click generato al termine del trascinamento venga gestito
    // una seconda volta come selezione o come mossa.
    suppressClick.current = true;
    window.setTimeout(() => {
      suppressClick.current = false;
    }, 220);

    const to = squareFromPoint(event.clientX, event.clientY);
    if (to === null || to === info.from) return;

    const isLegal = legalMoves.some((m) => m.from === info.from && m.to === to);
    if (isLegal) onMove?.(info.from, to);
    else onInvalidMove?.(info.from, to);
  };

  const handleSquareClick = (index) => {
    if (suppressClick.current) return;
    if (!interactive) return;

    if (selected !== null && selected !== index) {
      const legal = legalMoves.some((m) => m.from === selected && m.to === index);
      if (legal) {
        onMove?.(selected, index);
        return;
      }
    }

    const piece = board[index];
    if (piece && colorOf(piece) === movableColor) {
      onSelect?.(selected === index ? null : index);
      return;
    }

    onSelect?.(null);
  };

  const targets = new Map();
  if (interactive && selected !== null) {
    for (const move of legalMoves) {
      if (move.from !== selected) continue;
      const isCapture = Boolean(move.captured) || Boolean(board[move.to]);
      const existing = targets.get(move.to);
      if (!existing || (isCapture && !existing.capture)) {
        targets.set(move.to, { capture: isCapture });
      }
    }
  }

  let animationStyle = null;
  if (lastMove && animatePly !== null && animatePly !== undefined) {
    const [fromRow, fromCol] = displayCoords(lastMove.from, orientation);
    const [toRow, toCol] = displayCoords(lastMove.to, orientation);
    animationStyle = {
      '--dx': `${(fromCol - toCol) * 100}%`,
      '--dy': `${(fromRow - toRow) * 100}%`,
    };
  }

  const squares = [];
  for (let displayIndex = 0; displayIndex < 64; displayIndex += 1) {
    const index = orientation === 'w' ? displayIndex : 63 - displayIndex;
    const row = displayIndex >> 3;
    const col = displayIndex & 7;
    const boardRow = index >> 3;
    const boardCol = index & 7;
    const isLight = (boardRow + boardCol) % 2 === 0;
    const piece = board[index];
    const target = targets.get(index);
    const isLast = lastMove && (lastMove.from === index || lastMove.to === index);
    const isDestination = lastMove && lastMove.to === index;
    const canDrag =
      interactive && piece && colorOf(piece) === movableColor;

    const classes = ['square', isLight ? 'light' : 'dark'];
    if (isLast) classes.push('last-move');
    if (selected === index) classes.push('selected');
    if (checkSquare === index) classes.push('in-check');
    if (target) classes.push(target.capture ? 'hint-capture' : 'hint');
    if (canDrag) classes.push('can-grab');
    if (drag?.active && drag.from === index) classes.push('dragging-source');

    const showAnimate =
      animationStyle && isDestination && piece;
    const pieceKey = showAnimate ? `piece-${animatePly}` : 'piece';

    const labelParts = [FILES[boardCol] + (8 - boardRow)];
    if (piece) labelParts.push(PIECE_NAMES[typeOf(piece)]);
    if (target) labelParts.push(target.capture ? 'cattura possibile' : 'mossa legale');

    squares.push(
      <button
        type="button"
        key={displayIndex}
        className={classes.join(' ')}
        data-square={FILES[boardCol] + (8 - boardRow)}
        onClick={() => handleSquareClick(index)}
        aria-label={labelParts.join(', ')}
        aria-pressed={selected === index}
        tabIndex={interactive ? 0 : -1}
      >
        {col === 0 && (
          <span className={`coord coord-rank ${isLight ? 'on-light' : 'on-dark'}`}>
            {8 - boardRow}
          </span>
        )}
        {row === 7 && (
          <span className={`coord coord-file ${isLight ? 'on-light' : 'on-dark'}`}>
            {FILES[boardCol]}
          </span>
        )}
        {target && <span className={target.capture ? 'capture-ring' : 'hint-dot'} />}
        {piece && (
          <span
            className={`piece-wrap ${showAnimate ? 'piece-animated' : ''}`}
            style={showAnimate ? animationStyle : undefined}
          >
            <Piece key={pieceKey} piece={piece} />
          </span>
        )}
      </button>,
    );
  }

  return (
    <div
      className={`board ${interactive ? 'is-interactive' : ''}`}
      ref={boardRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onContextMenu={(event) => event.preventDefault()}
      role="grid"
      aria-label="Scacchiera"
    >
      {squares}
      {drag?.active &&
        createPortal(
          <div
            className="drag-ghost"
            style={{
              left: drag.x,
              top: drag.y,
              width: drag.size,
              height: drag.size,
            }}
          >
            <Piece piece={board[drag.from]} />
          </div>,
          document.body,
        )}
    </div>
  );
}
