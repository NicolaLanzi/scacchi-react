import wK from '../assets/pieces/wK.svg';
import wQ from '../assets/pieces/wQ.svg';
import wR from '../assets/pieces/wR.svg';
import wB from '../assets/pieces/wB.svg';
import wN from '../assets/pieces/wN.svg';
import wP from '../assets/pieces/wP.svg';
import bK from '../assets/pieces/bK.svg';
import bQ from '../assets/pieces/bQ.svg';
import bR from '../assets/pieces/bR.svg';
import bB from '../assets/pieces/bB.svg';
import bN from '../assets/pieces/bN.svg';
import bP from '../assets/pieces/bP.svg';

const PIECE_SOURCES = {
  K: wK,
  Q: wQ,
  R: wR,
  B: wB,
  N: wN,
  P: wP,
  k: bK,
  q: bQ,
  r: bR,
  b: bB,
  n: bN,
  p: bP,
};

const PIECE_LABELS = {
  K: 'Re bianco',
  Q: 'Donna bianca',
  R: 'Torre bianca',
  B: 'Alfiere bianco',
  N: 'Cavallo bianco',
  P: 'Pedone bianco',
  k: 'Re nero',
  q: 'Donna nera',
  r: 'Torre nera',
  b: 'Alfiere nero',
  n: 'Cavallo nero',
  p: 'Pedone nero',
};

export function Piece({ piece, className = '', style, label = false }) {
  if (!piece) return null;
  return (
    <img
      className={`piece ${className}`.trim()}
      src={PIECE_SOURCES[piece]}
      alt={label ? PIECE_LABELS[piece] : ''}
      draggable={false}
      style={style}
    />
  );
}
