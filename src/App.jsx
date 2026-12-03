import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Board from './components/Board';
import PlayerCard from './components/PlayerCard';
import MoveList from './components/MoveList';
import {
  ConfirmModal,
  PromotionModal,
  ResultModal,
  StartGameModal,
} from './components/Modals';
import {
  IconCopy,
  IconFlag,
  IconFlip,
  IconPlus,
  IconRedo,
  IconSoundOff,
  IconSoundOn,
  IconUndo,
} from './components/Icons';
import { useChessClock } from './hooks/useChessClock';
import {
  PIECE_VALUES,
  RESULT_LABELS,
  applyMove,
  colorOf,
  createInitialState,
  findKing,
  getGameStatus,
  getLegalMoves,
  moveToSan,
  opposite,
  parseFen,
  positionKey,
  toFen,
  typeOf,
} from './chess/engine';
import { LEVELS, findBestMove } from './chess/ai';
import {
  COLOR_NAMES,
  DEFAULT_SETTINGS,
  TIME_CONTROLS,
  findTimeControl,
} from './chess/settings';
import { playSound, unlockAudio } from './chess/sound';
import wordmark from './assets/brand/wordmark.png';

const SETTINGS_KEY = 'scacchi.settings.v1';
const SOUND_KEY = 'scacchi.sound.v1';
const AI_DELAY = 550;

function readSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      mode: parsed.mode === 'local' ? 'local' : 'computer',
      color: ['w', 'b', 'random'].includes(parsed.color) ? parsed.color : 'w',
      level: [1, 2, 3, 4].includes(Number(parsed.level)) ? Number(parsed.level) : 2,
      timeId: TIME_CONTROLS.some((control) => control.id === parsed.timeId)
        ? parsed.timeId
        : DEFAULT_SETTINGS.timeId,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function readSound() {
  try {
    return window.localStorage.getItem(SOUND_KEY) !== '0';
  } catch {
    return true;
  }
}

function makeConfig(settings) {
  const playerColor =
    settings.color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : settings.color;
  return { ...settings, playerColor };
}

const makeEntry = (state = createInitialState()) => ({ state, move: null, san: null });

function repetitionCountFor(timeline, upTo, state) {
  const key = positionKey(state);
  let count = 0;
  for (let index = 0; index <= upTo; index += 1) {
    if (positionKey(timeline[index].state) === key) count += 1;
  }
  return count + 1;
}

function copyWithFallback(text) {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text);
  }
  return new Promise((resolve, reject) => {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      resolve();
    } catch (error) {
      reject(error);
    }
  });
}

export default function App() {
  const [settings, setSettings] = useState(readSettings);
  const [config, setConfig] = useState(() => ({
    ...settings,
    playerColor: settings.color === 'b' ? 'b' : 'w',
  }));
  const [history, setHistory] = useState(() => ({
    timeline: [makeEntry()],
    cursor: 0,
  }));
  const [menuOpen, setMenuOpen] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);
  const [orientation, setOrientation] = useState('w');
  const [selected, setSelected] = useState(null);
  const [pendingPromotion, setPendingPromotion] = useState(null);
  const [manualResult, setManualResult] = useState(null);
  const [resultOpen, setResultOpen] = useState(false);
  const [aiThinking, setAiThinking] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(readSound);
  const [toast, setToast] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const workerRef = useRef(null);
  const aiRequestRef = useRef(null);
  const requestSeqRef = useRef(0);
  const commitLockRef = useRef(false);
  const commitRef = useRef(null);
  const lastResultKeyRef = useRef(null);
  const toastTimerRef = useRef(null);
  const soundRef = useRef(soundEnabled);

  const currentEntry = history.timeline[history.cursor];
  const currentState = currentEntry.state;
  const isLive = history.cursor === history.timeline.length - 1;

  const repetition = useMemo(() => {
    const key = positionKey(currentState);
    let count = 0;
    for (let index = 0; index <= history.cursor; index += 1) {
      if (positionKey(history.timeline[index].state) === key) count += 1;
    }
    return count;
  }, [currentState, history]);

  const status = useMemo(
    () => getGameStatus(currentState, repetition),
    [currentState, repetition],
  );
  const legalMoves = status.legalMoves;

  const result = useMemo(
    () =>
      manualResult ??
      (status.over
        ? { winner: status.winner, reason: status.reason }
        : null),
    [manualResult, status],
  );

  const timeControl = findTimeControl(config.timeId);
  const clockEnabled = timeControl.seconds > 0;

  const historyRef = useRef(history);
  const configRef = useRef(config);
  const resultRef = useRef(result);
  const menuOpenRef = useRef(menuOpen);
  const hasStartedRef = useRef(hasStarted);

  useEffect(() => {
    soundRef.current = soundEnabled;
    historyRef.current = history;
    configRef.current = config;
    resultRef.current = result;
    menuOpenRef.current = menuOpen;
    hasStartedRef.current = hasStarted;
  });

  const play = useCallback((kind) => {
    playSound(kind, soundRef.current);
  }, []);

  const showToast = useCallback((message) => {
    setToast({ message, id: Date.now() });
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimerRef.current), []);

  const finishGame = useCallback((winner, reason) => {
    setManualResult({ winner, reason });
    setSelected(null);
    setPendingPromotion(null);
    setAiThinking(false);
    aiRequestRef.current = null;
    requestSeqRef.current += 1;
  }, []);

  const handleTimeout = useCallback(
    (loserColor) => {
      finishGame(opposite(loserColor), 'timeout');
    },
    [finishGame],
  );

  const { times, addIncrement, resetTimes } = useChessClock({
    enabled: clockEnabled,
    initialMs: timeControl.seconds * 1000,
    incrementMs: timeControl.increment * 1000,
    turn: currentState.turn,
    active:
      hasStarted && !menuOpen && !result && isLive && !confirm && !pendingPromotion,
    onTimeout: handleTimeout,
  });

  const commitMove = useCallback(
    (move) => {
      if (commitLockRef.current) return false;
      const snapshot = historyRef.current;
      if (!snapshot || snapshot.cursor !== snapshot.timeline.length - 1) return false;
      if (resultRef.current) return false;

      const state = snapshot.timeline[snapshot.cursor].state;
      const moves = getLegalMoves(state);
      const chosen = moves.find(
        (candidate) =>
          candidate.from === move.from &&
          candidate.to === move.to &&
          (move.promotion ? candidate.promotion === move.promotion : true),
      );

      if (!chosen) {
        play('illegal');
        return false;
      }

      commitLockRef.current = true;
      window.setTimeout(() => {
        commitLockRef.current = false;
      }, 90);

      const san = moveToSan(state, chosen, moves);
      const next = applyMove(state, chosen);
      const nextStatus = getGameStatus(
        next,
        repetitionCountFor(snapshot.timeline, snapshot.cursor, next),
      );
      const entry = { state: next, move: chosen, san };

      setHistory((previous) => {
        if (previous.cursor !== previous.timeline.length - 1) return previous;
        if (previous.timeline[previous.cursor].state !== state) return previous;
        return {
          timeline: [...previous.timeline, entry],
          cursor: previous.cursor + 1,
        };
      });

      setSelected(null);
      setPendingPromotion(null);
      addIncrement(colorOf(chosen.piece));

      const base = chosen.promotion
        ? 'promote'
        : chosen.castle
          ? 'castle'
          : chosen.captured
            ? 'capture'
            : 'move';
      play(base);
      if (nextStatus.check && !nextStatus.over) {
        window.setTimeout(() => play('check'), 100);
      }

      return true;
    },
    [addIncrement, play],
  );

  useEffect(() => {
    commitRef.current = commitMove;
  }, [commitMove]);

  const requestMove = useCallback(
    (from, to) => {
      if (!hasStartedRef.current || menuOpenRef.current || resultRef.current) return;
      const snapshot = historyRef.current;
      if (snapshot.cursor !== snapshot.timeline.length - 1) return;
      const state = snapshot.timeline[snapshot.cursor].state;
      if (
        configRef.current.mode === 'computer' &&
        state.turn !== configRef.current.playerColor
      ) {
        return;
      }

      const moves = getLegalMoves(state).filter(
        (move) => move.from === from && move.to === to,
      );

      if (moves.length === 0) {
        play('illegal');
        return;
      }

      if (moves[0].promotion) {
        setPendingPromotion({ from, to, color: state.turn });
        return;
      }

      commitMove(moves[0]);
    },
    [commitMove, play],
  );

  const choosePromotion = (type) => {
    if (!pendingPromotion) return;
    const snapshot = historyRef.current;
    const state = snapshot.timeline[snapshot.cursor].state;
    const move = getLegalMoves(state).find(
      (candidate) =>
        candidate.from === pendingPromotion.from &&
        candidate.to === pendingPromotion.to &&
        candidate.promotion === type,
    );
    setPendingPromotion(null);
    if (move) commitMove(move);
  };

  const cancelAi = useCallback(() => {
    aiRequestRef.current = null;
    requestSeqRef.current += 1;
    setAiThinking(false);
  }, []);

  const startGame = useCallback((nextSettings) => {
    const resolved = makeConfig(nextSettings);
    const nextTimeControl = findTimeControl(nextSettings.timeId);
    unlockAudio();
    setSettings(nextSettings);
    setConfig(resolved);
    setHistory({ timeline: [makeEntry()], cursor: 0 });
    setMenuOpen(false);
    setHasStarted(true);
    setOrientation(
      resolved.mode === 'computer' && resolved.playerColor === 'b' ? 'b' : 'w',
    );
    setSelected(null);
    setPendingPromotion(null);
    setManualResult(null);
    setResultOpen(false);
    setAiThinking(false);
    setConfirm(null);
    setToast(null);
    resetTimes(nextTimeControl.seconds * 1000);
    aiRequestRef.current = null;
    requestSeqRef.current += 1;
    lastResultKeyRef.current = null;
  }, [resetTimes]);

  const openMenu = useCallback(() => {
    setMenuOpen(true);
    setResultOpen(false);
    setSelected(null);
    setPendingPromotion(null);
    cancelAi();
  }, [cancelAi]);

  const undo = useCallback(() => {
    if (!hasStartedRef.current) return;
    const snapshot = historyRef.current;
    if (snapshot.cursor === 0) return;

    cancelAi();
    setManualResult(null);
    setSelected(null);
    setPendingPromotion(null);
    setResultOpen(false);

    setHistory((previous) => {
      let target = previous.cursor - 1;
      if (configRef.current.mode === 'computer') {
        const stop = Math.max(0, previous.cursor - 2);
        while (
          target > stop &&
          previous.timeline[target].state.turn !== configRef.current.playerColor
        ) {
          target -= 1;
        }
      }
      return { ...previous, cursor: target };
    });
  }, [cancelAi]);

  const redo = useCallback(() => {
    const snapshot = historyRef.current;
    if (snapshot.cursor >= snapshot.timeline.length - 1) return;

    cancelAi();
    setManualResult(null);
    setSelected(null);
    setPendingPromotion(null);
    setResultOpen(false);

    setHistory((previous) => {
      let target = Math.min(previous.timeline.length - 1, previous.cursor + 1);
      if (configRef.current.mode === 'computer') {
        const stop = Math.min(previous.timeline.length - 1, previous.cursor + 2);
        while (
          target < stop &&
          previous.timeline[target].state.turn !== configRef.current.playerColor
        ) {
          target += 1;
        }
      }
      return { ...previous, cursor: target };
    });
  }, [cancelAi]);

  const jumpTo = useCallback(
    (ply) => {
      if (ply < 0 || ply >= historyRef.current.timeline.length) return;
      cancelAi();
      setSelected(null);
      setPendingPromotion(null);
      setResultOpen(false);
      setHistory((previous) => ({ ...previous, cursor: ply }));
    },
    [cancelAi],
  );

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (next) {
      unlockAudio();
      playSound('click', true);
    }
  };

  const askResign = () => {
    if (result || !hasStarted) return;
    const loser =
      config.mode === 'computer' ? config.playerColor : currentState.turn;
    setConfirm({
      title: 'Abbandonare la partita?',
      message:
        config.mode === 'computer'
          ? 'Vuoi davvero abbandonare? La partita verrà assegnata al computer.'
          : `Il ${COLOR_NAMES[loser]} abbandonerà: vince il ${COLOR_NAMES[opposite(loser)]}.`,
      confirmLabel: 'Abbandona',
      danger: true,
      action: () => {
        setConfirm(null);
        finishGame(opposite(loser), 'resign');
      },
    });
  };

  const askDraw = () => {
    if (result || config.mode !== 'local') return;
    setConfirm({
      title: 'Patta d’accordo?',
      message: 'Entrambi i giocatori accettano il pareggio e la partita termina subito.',
      confirmLabel: 'Accetta patta',
      danger: false,
      action: () => {
        setConfirm(null);
        finishGame(null, 'agreement');
      },
    });
  };

  const buildPgn = useCallback(() => {
    const date = new Date().toISOString().slice(0, 10).replaceAll('-', '.');
    let white = 'Bianco';
    let black = 'Nero';
    if (config.mode === 'computer') {
      white = config.playerColor === 'w' ? 'Giocatore' : 'Computer';
      black = config.playerColor === 'b' ? 'Giocatore' : 'Computer';
    }
    const resultToken = result
      ? result.winner === 'w'
        ? '1-0'
        : result.winner === 'b'
          ? '0-1'
          : '1/2-1/2'
      : '*';

    const moves = [];
    for (let ply = 1; ply < history.timeline.length; ply += 1) {
      const entry = history.timeline[ply];
      if (!entry?.move) continue;
      if (colorOf(entry.move.piece) === 'w') {
        moves.push(`${Math.ceil(ply / 2)}. ${entry.san}`);
      } else {
        moves.push(entry.san);
      }
    }

    const headers = [
      '[Event "Partita amichevole"]',
      '[Site "Scacchi React"]',
      `[Date "${date}"]`,
      '[Round "-"]',
      `[White "${white}"]`,
      `[Black "${black}"]`,
      `[Result "${resultToken}"]`,
    ];

    const body = `${moves.join(' ')}${moves.length ? ' ' : ''}${resultToken}`;
    return `${headers.join('\n')}\n\n${body}\n`;
  }, [config, history, result]);

  const copyPgn = async () => {
    try {
      await copyWithFallback(buildPgn());
      showToast('PGN copiato negli appunti');
    } catch {
      showToast('Impossibile copiare il PGN');
    }
  };

  /* ------------------------------- worker AI ------------------------------ */

  useEffect(() => {
    let worker;
    try {
      worker = new Worker(new URL('./chess/ai.worker.js', import.meta.url), {
        type: 'module',
      });
    } catch (error) {
      console.error('Worker AI non disponibile, uso il fallback sincrono.', error);
      return undefined;
    }

    workerRef.current = worker;

    worker.onmessage = (event) => {
      const data = event.data ?? {};
      const request = aiRequestRef.current;
      if (!request || data.requestId !== request.id) return;

      aiRequestRef.current = null;
      setAiThinking(false);

      if (!data.move) return;
      if (!hasStartedRef.current || menuOpenRef.current || resultRef.current) return;

      const snapshot = historyRef.current;
      if (snapshot.cursor !== snapshot.timeline.length - 1) return;
      const state = snapshot.timeline[snapshot.cursor].state;
      if (toFen(state) !== request.fen) return;

      const cfg = configRef.current;
      if (cfg.mode !== 'computer' || state.turn === cfg.playerColor) return;

      const legal = getLegalMoves(state).find(
        (move) =>
          move.from === data.move.from &&
          move.to === data.move.to &&
          (move.promotion ?? null) === (data.move.promotion ?? null),
      );
      if (legal) commitRef.current(legal);
    };

    worker.onerror = (event) => {
      console.error('Errore nel worker AI', event.message ?? event);
      workerRef.current = null;
      setAiThinking(false);
    };

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const aiTurn =
      hasStarted &&
      !menuOpen &&
      !result &&
      isLive &&
      config.mode === 'computer' &&
      currentState.turn !== config.playerColor;

    if (!aiTurn) {
      if (aiRequestRef.current) {
        aiRequestRef.current = null;
        requestSeqRef.current += 1;
        setAiThinking(false);
      }
      return undefined;
    }

    const fen = toFen(currentState);
    if (aiRequestRef.current?.fen === fen) return undefined;

    setAiThinking(true);
    const timer = window.setTimeout(() => {
      const id = requestSeqRef.current + 1;
      requestSeqRef.current = id;
      aiRequestRef.current = { id, fen };

      const worker = workerRef.current;
      if (worker) {
        worker.postMessage({ fen, level: config.level, requestId: id });
        return;
      }

      // Fallback senza worker (ambienti che non li supportano).
      try {
        const searchState = parseFen(fen);
        const best = findBestMove(searchState, LEVELS[config.level] ?? LEVELS[2]);
        const live = historyRef.current;
        const liveState = live.timeline[live.cursor]?.state;
        if (best && liveState && toFen(liveState) === fen) {
          commitRef.current(best);
        }
      } catch (error) {
        console.error('Ricerca AI fallita', error);
      } finally {
        aiRequestRef.current = null;
        setAiThinking(false);
      }
    }, AI_DELAY);

    return () => window.clearTimeout(timer);
  }, [
    hasStarted,
    menuOpen,
    result,
    isLive,
    config.mode,
    config.level,
    config.playerColor,
    currentState,
  ]);

  const resultKey = result
    ? `${result.winner ?? 'draw'}:${result.reason}`
    : null;

  // L'esito della partita è prodotto dal motore: la modale deve aprirsi e
  // chiudersi quando cambia il risultato, non durante un evento della UI.
  /* oxlint-disable react/set-state-in-effect */
  useEffect(() => {
    if (!result) {
      lastResultKeyRef.current = null;
      setResultOpen(false);
      return;
    }

    setAiThinking(false);
    aiRequestRef.current = null;

    if (lastResultKeyRef.current === resultKey) return;
    lastResultKeyRef.current = resultKey;
    setResultOpen(true);
    play(result.winner === null ? 'draw' : 'end');
  }, [result, resultKey, play]);
  /* oxlint-enable react/set-state-in-effect */

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      /* storage non disponibile */
    }
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SOUND_KEY, soundEnabled ? '1' : '0');
    } catch {
      /* storage non disponibile */
    }
  }, [soundEnabled]);

  useEffect(() => {
    const onKeyDown = (event) => {
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (menuOpen || resultOpen || confirm || pendingPromotion) return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        undo();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        redo();
      } else if (event.key === 'Escape') {
        setSelected(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, resultOpen, confirm, pendingPromotion, undo, redo]);

  /* ----------------------------- valori UI -------------------------------- */

  const capturedBy = useMemo(() => {
    const captured = { w: [], b: [] };
    for (let ply = 1; ply <= history.cursor; ply += 1) {
      const move = history.timeline[ply]?.move;
      if (move?.captured) captured[colorOf(move.piece)].push(move.captured);
    }
    return captured;
  }, [history]);

  const materialDiff = useMemo(() => {
    const value = (pieces) =>
      pieces.reduce((total, piece) => total + PIECE_VALUES[typeOf(piece)], 0);
    const white = value(capturedBy.w);
    const black = value(capturedBy.b);
    return { w: white - black, b: black - white };
  }, [capturedBy]);

  const topColor = orientation === 'w' ? 'b' : 'w';
  const bottomColor = orientation === 'w' ? 'w' : 'b';

  const playerInfo = (color) => {
    if (config.mode === 'local') {
      return {
        name: COLOR_NAMES[color],
        subtitle: 'Partita locale',
        badge: null,
      };
    }
    const isComputer = color !== config.playerColor;
    if (isComputer) {
      const level = LEVELS[config.level] ?? LEVELS[2];
      return {
        name: 'Computer',
        subtitle: `${level.name} · ${level.elo}`,
        badge: 'CPU',
      };
    }
    return {
      name: 'Tu',
      subtitle: `${COLOR_NAMES[color]} · Giocatore`,
      badge: null,
    };
  };

  const checkSquare = status.check
    ? findKing(currentState.board, currentState.turn)
    : null;

  const humanTurn =
    hasStarted &&
    !menuOpen &&
    !result &&
    isLive &&
    !pendingPromotion &&
    (config.mode === 'local' || currentState.turn === config.playerColor);

  let statusTag = 'Al tratto';
  let statusTitle = `Tocca al ${COLOR_NAMES[currentState.turn]}`;
  let statusSub = status.check
    ? 'Sei sotto scacco: devi rispondere.'
    : `Mossa ${currentState.fullmove}`;

  if (result) {
    statusTag = 'Partita terminata';
    statusTitle =
      result.winner === null
        ? 'Patta'
        : config.mode === 'computer'
          ? result.winner === config.playerColor
            ? 'Vittoria'
            : 'Sconfitta'
          : `Vince il ${COLOR_NAMES[result.winner]}`;
    statusSub = RESULT_LABELS[result.reason] ?? 'La partita è terminata.';
  } else if (!isLive) {
    statusTag = 'Revisione';
    statusTitle = `Posizione ${history.cursor}`;
    statusSub = 'Stai esaminando una mossa precedente.';
  } else if (aiThinking) {
    statusTag = 'Computer';
    statusTitle = 'Sto pensando';
    statusSub = `Livello ${LEVELS[config.level]?.name ?? 'Medio'}`;
  } else if (status.check) {
    statusTag = 'Scacco';
    statusTitle = `Scacco al ${COLOR_NAMES[currentState.turn]}`;
    statusSub = 'Devi rispondere allo scacco.';
  }

  const animatePly =
    isLive && hasStarted && !menuOpen ? history.timeline.length : null;

  const canUndo = hasStarted && history.cursor > 0;
  const canRedo = hasStarted && history.cursor < history.timeline.length - 1;

  const renderPlayer = (color) => {
    const info = playerInfo(color);
    const isTurn =
      hasStarted && !menuOpen && !result && currentState.turn === color;
    return (
      <PlayerCard
        color={color}
        name={info.name}
        subtitle={info.subtitle}
        badge={info.badge}
        isTurn={isTurn}
        timeMs={clockEnabled ? times[color] : null}
        showClock={clockEnabled}
        captured={capturedBy[color]}
        materialDiff={materialDiff[color]}
      />
    );
  };

  return (
    <div className="app" onPointerDownCapture={unlockAudio}>
      <header className="topbar">
        <div className="brand">
          <img src={wordmark} alt="Chess.com" className="brand-wordmark" />
          <span className="brand-divider" />
          <span className="brand-app">Scacchi</span>
        </div>
        <div className="topbar-actions">
          <button
            type="button"
            className="icon-button"
            onClick={toggleSound}
            aria-label={soundEnabled ? 'Disattiva suoni' : 'Attiva suoni'}
            title={soundEnabled ? 'Disattiva suoni' : 'Attiva suoni'}
          >
            {soundEnabled ? <IconSoundOn size={20} /> : <IconSoundOff size={20} />}
          </button>
          <button type="button" className="btn btn-primary btn-new-game" onClick={openMenu}>
            <IconPlus size={18} />
            <span>Nuova partita</span>
          </button>
        </div>
      </header>

      <main className="layout">
        <section className="board-column" aria-label="Area di gioco">
          {renderPlayer(topColor)}

          <div className="board-frame">
            <Board
              board={currentState.board}
              orientation={orientation}
              selected={selected}
              legalMoves={legalMoves}
              lastMove={currentEntry.move}
              checkSquare={checkSquare}
              interactive={humanTurn}
              movableColor={currentState.turn}
              animatePly={animatePly}
              onSelect={setSelected}
              onMove={requestMove}
              onInvalidMove={() => play('illegal')}
            />
          </div>

          {renderPlayer(bottomColor)}
        </section>

        <aside className="panel" aria-label="Pannello partita">
          <div className="panel-status">
            <span className="status-eyebrow">{statusTag}</span>
            <div className="status-main">
              <span
                className={`status-dot ${result?.winner === null ? 'dot-draw' : ''}`}
                data-color={result ? result.winner : currentState.turn}
              />
              <strong>{statusTitle}</strong>
              {aiThinking && (
                <span className="thinking-dots" aria-label="Il computer sta pensando">
                  <i />
                  <i />
                  <i />
                </span>
              )}
            </div>
            <p className="status-sub">{statusSub}</p>
          </div>

          <div className="moves-container">
            <div className="moves-header">
              <span>Mosse</span>
              <span className="moves-count">
                {Math.max(0, history.timeline.length - 1)} semimosse
              </span>
            </div>
            <div className="moves-scroll">
              <MoveList
                timeline={history.timeline}
                cursor={history.cursor}
                onJump={jumpTo}
              />
            </div>
          </div>

          {!isLive && (
            <div className="review-banner">
              <span>Stai rivedendo la partita.</span>
              <button
                type="button"
                className="btn btn-mini"
                onClick={() => jumpTo(history.timeline.length - 1)}
              >
                Torna al presente
              </button>
            </div>
          )}

          <div className="panel-actions">
            <div className="control-grid">
              <button type="button" className="control-button" onClick={undo} disabled={!canUndo}>
                <IconUndo size={19} />
                <span>Annulla</span>
              </button>
              <button type="button" className="control-button" onClick={redo} disabled={!canRedo}>
                <IconRedo size={19} />
                <span>Ripeti</span>
              </button>
              <button
                type="button"
                className="control-button"
                onClick={() => setOrientation((value) => (value === 'w' ? 'b' : 'w'))}
              >
                <IconFlip size={19} />
                <span>Ruota</span>
              </button>
              <button
                type="button"
                className="control-button"
                onClick={openMenu}
              >
                <IconPlus size={19} />
                <span>Nuova</span>
              </button>
            </div>

            <div className="action-row">
              <button type="button" className="btn btn-soft" onClick={copyPgn}>
                <IconCopy size={16} />
                Copia PGN
              </button>
              <button
                type="button"
                className="btn btn-soft"
                onClick={askResign}
                disabled={!!result || !hasStarted || menuOpen}
              >
                <IconFlag size={16} />
                Arrenditi
              </button>
              {config.mode === 'local' && (
                <button
                  type="button"
                  className="btn btn-soft"
                  onClick={askDraw}
                  disabled={!!result || !hasStarted || menuOpen}
                >
                  Patta
                </button>
              )}
            </div>
          </div>
        </aside>
      </main>

      <footer className="app-footer">
        <span>Scacchi React · motore proprietario</span>
        <span className="footer-sep">·</span>
        <span>Pezzi: Cburnett, CC BY-SA 3.0</span>
        <span className="footer-sep">·</span>
        <span>Brand: Chess.com</span>
      </footer>

      {menuOpen && (
        <StartGameModal
          settings={settings}
          canClose={hasStarted}
          onClose={() => setMenuOpen(false)}
          onStart={startGame}
        />
      )}

      {result && resultOpen && (
        <ResultModal
          result={result}
          mode={config.mode}
          playerColor={config.playerColor}
          onRematch={() => startGame(settings)}
          onNewGame={() => {
            setResultOpen(false);
            openMenu();
          }}
          onReview={() => setResultOpen(false)}
        />
      )}

      {pendingPromotion && (
        <PromotionModal
          color={pendingPromotion.color}
          onPick={choosePromotion}
          onCancel={() => setPendingPromotion(null)}
        />
      )}

      {confirm && (
        <ConfirmModal
          title={confirm.title}
          message={confirm.message}
          confirmLabel={confirm.confirmLabel}
          danger={confirm.danger}
          onConfirm={confirm.action}
          onCancel={() => setConfirm(null)}
        />
      )}

      {toast && (
        <div className="toast" key={toast.id} role="status">
          {toast.message}
        </div>
      )}
    </div>
  );
}
