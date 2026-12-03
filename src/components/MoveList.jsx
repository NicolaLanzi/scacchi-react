import { useEffect, useRef } from 'react';
import { colorOf } from '../chess/engine';

function buildRows(timeline) {
  const rows = [];

  for (let ply = 1; ply < timeline.length; ply += 1) {
    const entry = timeline[ply];
    if (!entry?.move) continue;
    const color = colorOf(entry.move.piece);
    const number = Math.floor((ply - 1) / 2) + 1;
    let row = rows[rows.length - 1];

    if (!row || row.number !== number || row[color]) {
      row = { number, w: null, b: null };
      rows.push(row);
    }
    row[color] = { san: entry.san, ply };
  }

  return rows;
}

export default function MoveList({ timeline, cursor, onJump }) {
  const rows = buildRows(timeline);
  const activeRef = useRef(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest' });
  }, [cursor, timeline.length]);

  if (rows.length === 0) {
    return (
      <div className="moves-empty">
        <p>La partita inizia qui.</p>
        <span>Le mosse compariranno in notazione algebrica.</span>
      </div>
    );
  }

  return (
    <div className="moves-list" role="list">
      {rows.map((row) => (
        <div className="move-row" key={row.number} role="listitem">
          <span className="move-number">{row.number}.</span>
          {['w', 'b'].map((side) => {
            const move = row[side];
            if (!move) return <span className="move-blank" key={side} />;
            const isActive = move.ply === cursor;
            return (
              <button
                type="button"
                key={side}
                ref={isActive ? activeRef : null}
                className={`move-san ${isActive ? 'move-active' : ''}`}
                onClick={() => onJump(move.ply)}
                title={`Vai alla mossa ${row.number}${side === 'w' ? '' : '…'} (${move.san})`}
              >
                {move.san}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
