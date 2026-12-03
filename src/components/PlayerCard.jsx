import { PIECE_VALUES, typeOf } from '../chess/engine';
import { Piece } from './Pieces';

function formatClock(ms) {
  const safe = Math.max(0, ms);
  if (safe < 20000) {
    const seconds = Math.floor(safe / 1000);
    const tenths = Math.floor((safe % 1000) / 100);
    return `0:${String(seconds).padStart(2, '0')}.${tenths}`;
  }
  const total = Math.ceil(safe / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export default function PlayerCard({
  color,
  name,
  subtitle,
  isTurn = false,
  timeMs = null,
  showClock = false,
  captured = [],
  materialDiff = 0,
  badge = null,
}) {
  const low = showClock && timeMs !== null && timeMs < 20000;
  const critical = showClock && timeMs !== null && timeMs < 10000;
  const sortedCaptured = [...captured].sort(
    (a, b) => PIECE_VALUES[typeOf(a)] - PIECE_VALUES[typeOf(b)],
  );

  return (
    <div className={`player-card ${isTurn ? 'active' : ''}`}>
      <div className={`avatar ${color === 'w' ? 'avatar-white' : 'avatar-black'}`}>
        <Piece piece={color === 'w' ? 'K' : 'k'} />
      </div>

      <div className="player-body">
        <div className="player-line">
          <span className="player-name">{name}</span>
          {badge && <span className="player-badge">{badge}</span>}
          {isTurn && <span className="turn-pip" title="Al tratto" />}
        </div>
        <div className="player-sub">{subtitle}</div>
        <div className="captured-row" aria-hidden={sortedCaptured.length === 0}>
          {sortedCaptured.map((piece, index) => (
            <Piece key={`${piece}-${index}`} piece={piece} className="captured-piece" />
          ))}
          {materialDiff > 0 && <span className="material-diff">+{materialDiff}</span>}
        </div>
      </div>

      {showClock && (
        <div
          className={`clock ${isTurn ? 'clock-active' : ''} ${low ? 'clock-low' : ''} ${
            critical ? 'clock-critical' : ''
          }`}
          aria-label={`Tempo rimasto ${formatClock(timeMs ?? 0)}`}
        >
          {formatClock(timeMs ?? 0)}
        </div>
      )}
    </div>
  );
}
