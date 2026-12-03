import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { PIECE_NAMES, RESULT_LABELS } from '../chess/engine';
import { TIME_CONTROLS } from '../chess/settings';
import { LEVELS } from '../chess/ai';
import { Piece } from './Pieces';
import {
  IconClose,
  IconClock,
  IconDraw,
  IconPlus,
  IconTrophy,
  IconUser,
  IconUsers,
} from './Icons';
import wordmark from '../assets/brand/wordmark.png';
import pawn from '../assets/brand/pawn.png';
import wallpaper from '../assets/brand/wallpaper.png';

export function Modal({
  children,
  onClose,
  className = '',
  closeOnBackdrop = true,
  label = 'Finestra',
}) {
  useEffect(() => {
    if (!onClose) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return createPortal(
    <div
      className={`overlay ${className}-overlay`}
      onPointerDown={(event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) onClose?.();
      }}
    >
      <div className={`modal ${className}`} role="dialog" aria-modal="true" aria-label={label}>
        {onClose && (
          <button type="button" className="modal-close" onClick={onClose} aria-label="Chiudi">
            <IconClose size={18} />
          </button>
        )}
        {children}
      </div>
    </div>,
    document.body,
  );
}

const COLOR_OPTIONS = [
  { id: 'w', label: 'Bianco', piece: 'K' },
  { id: 'random', label: 'Casuale', piece: null },
  { id: 'b', label: 'Nero', piece: 'k' },
];

const levelList = Object.values(LEVELS).sort((a, b) => a.id - b.id);

export function StartGameModal({ settings, onStart, onClose, canClose }) {
  const [form, setForm] = useState(settings);
  const update = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));

  const handleStart = () => {
    onStart(form);
  };

  return (
    <Modal
      className="start-modal"
      onClose={canClose ? onClose : undefined}
      closeOnBackdrop={false}
      label="Nuova partita"
    >
      <div className="start-layout">
        <div
          className="start-brand"
          style={{
            backgroundImage: `linear-gradient(200deg, rgba(8, 12, 7, 0.1) 0%, rgba(8, 12, 7, 0.72) 55%, #0d120b 100%), url(${wallpaper})`,
          }}
        >
          <div className="start-brand-top">
            <img src={wordmark} alt="Chess.com" className="start-wordmark" />
          </div>
          <img src={pawn} alt="" className="start-pawn" />
          <div className="start-brand-copy">
            <span className="eyebrow">Scacchi</span>
            <h2>Il gioco più bello del mondo.</h2>
            <p>
              Regole complete, motore integrato e orologio da torneo. Sfida il computer o un
              amico sulla stessa scacchiera.
            </p>
            <ul className="feature-list">
              <li>Tutte le regole FIDE, arrocco ed en passant inclusi</li>
              <li>Quattro livelli di difficoltà del computer</li>
              <li>Cronologia, notazione, PGN e orologio</li>
            </ul>
          </div>
        </div>

        <div className="start-panel">
          <div className="start-heading">
            <span className="eyebrow">Nuova partita</span>
            <h3>Come vuoi giocare?</h3>
          </div>

          <section className="field">
            <span className="field-label">Modalità</span>
            <div className="segmented" role="group" aria-label="Modalità di gioco">
              <button
                type="button"
                className={form.mode === 'computer' ? 'active' : ''}
                aria-pressed={form.mode === 'computer'}
                onClick={() => update('mode', 'computer')}
              >
                <IconUser size={18} />
                Contro il computer
              </button>
              <button
                type="button"
                className={form.mode === 'local' ? 'active' : ''}
                aria-pressed={form.mode === 'local'}
                onClick={() => update('mode', 'local')}
              >
                <IconUsers size={18} />
                Due giocatori
              </button>
            </div>
          </section>

          {form.mode === 'computer' && (
            <>
              <section className="field">
                <span className="field-label">Giochi con</span>
                <div className="color-grid" role="group" aria-label="Colore dei pezzi">
                  {COLOR_OPTIONS.map((option) => (
                    <button
                      type="button"
                      key={option.id}
                      className={`color-option ${form.color === option.id ? 'active' : ''}`}
                      aria-pressed={form.color === option.id}
                      onClick={() => update('color', option.id)}
                    >
                      <span className="color-pieces">
                        {option.piece === 'K' && <Piece piece="K" />}
                        {option.piece === 'k' && <Piece piece="k" />}
                        {option.id === 'random' && (
                          <span className="random-pieces">
                            <Piece piece="K" />
                            <Piece piece="k" />
                          </span>
                        )}
                      </span>
                      <span className="color-label">{option.label}</span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="field">
                <span className="field-label">Difficoltà</span>
                <div className="level-grid" role="group" aria-label="Difficoltà">
                  {levelList.map((level) => (
                    <button
                      type="button"
                      key={level.id}
                      className={`level-option ${form.level === level.id ? 'active' : ''}`}
                      aria-pressed={form.level === level.id}
                      onClick={() => update('level', level.id)}
                    >
                      <span className="level-name">{level.name}</span>
                      <span className="level-elo">{level.elo}</span>
                      <span className="level-description">{level.description}</span>
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}

          <section className="field">
            <span className="field-label">Tempo</span>
            <div className="time-grid" role="group" aria-label="Controllo del tempo">
              {TIME_CONTROLS.map((control) => {
                const isNone = control.seconds === 0;
                return (
                  <button
                    type="button"
                    key={control.id}
                    className={`time-option ${form.timeId === control.id ? 'active' : ''}`}
                    aria-pressed={form.timeId === control.id}
                    onClick={() => update('timeId', control.id)}
                  >
                    <IconClock size={15} />
                    <span className="time-label">{control.label}</span>
                    <span className="time-sub">
                      {isNone ? 'Nessun limite' : control.increment ? `+${control.increment}s` : 'Classica'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <button type="button" className="btn btn-primary btn-play" onClick={handleStart}>
            <IconPlus size={19} />
            Inizia partita
          </button>

          {canClose && (
            <div className="start-cancel">
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Annulla
              </button>
              <p>La partita in corso verrà abbandonata.</p>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

export function ResultModal({ result, mode, playerColor, onRematch, onNewGame, onReview }) {
  const isDraw = result.winner === null;
  const humanWon = mode === 'computer' && result.winner === playerColor;
  const title = isDraw
    ? 'Patta'
    : mode === 'computer'
      ? humanWon
        ? 'Hai vinto!'
        : 'Hai perso'
      : `Vince il ${result.winner === 'w' ? 'Bianco' : 'Nero'}`;
  const score = isDraw ? '½ – ½' : result.winner === 'w' ? '1 – 0' : '0 – 1';
  const reason = RESULT_LABELS[result.reason] ?? 'Partita terminata';

  return (
    <Modal className="result-modal" onClose={onReview} label="Risultato della partita">
      <div className={`result-emblem ${isDraw ? 'draw' : result.winner === 'w' ? 'white' : 'black'}`}>
        {isDraw ? (
          <span className="draw-kings">
            <Piece piece="K" />
            <Piece piece="k" />
          </span>
        ) : (
          <Piece piece={result.winner === 'w' ? 'K' : 'k'} />
        )}
        <span className="result-emblem-icon">
          {isDraw ? <IconDraw size={20} /> : <IconTrophy size={20} />}
        </span>
      </div>
      <h2 className="result-title">{title}</h2>
      <p className="result-reason">{reason}</p>
      <div className="result-score">{score}</div>
      <div className="result-actions">
        <button type="button" className="btn btn-primary" onClick={onRematch}>
          Rivincita
        </button>
        <button type="button" className="btn btn-secondary" onClick={onNewGame}>
          Nuova partita
        </button>
        <button type="button" className="btn btn-ghost" onClick={onReview}>
          Rivedi la scacchiera
        </button>
      </div>
    </Modal>
  );
}

export function PromotionModal({ color, onPick, onCancel }) {
  const options = ['q', 'r', 'b', 'n'];
  return (
    <Modal className="promotion-modal" onClose={onCancel} label="Scegli la promozione">
      <span className="eyebrow">Promozione</span>
      <h3>Scegli il pezzo</h3>
      <div className="promotion-options">
        {options.map((type) => {
          const piece = color === 'w' ? type.toUpperCase() : type;
          return (
            <button
              type="button"
              key={type}
              className="promotion-option"
              onClick={() => onPick(type)}
            >
              <Piece piece={piece} />
              <span>{PIECE_NAMES[type]}</span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}

export function ConfirmModal({
  title,
  message,
  confirmLabel = 'Conferma',
  cancelLabel = 'Annulla',
  danger = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal className="confirm-modal" onClose={onCancel} label={title}>
      <h3>{title}</h3>
      <p className="confirm-message">{message}</p>
      <div className="confirm-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          {cancelLabel}
        </button>
        <button
          type="button"
          className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
