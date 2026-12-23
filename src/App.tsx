import { useCallback, useEffect, useRef, useState } from 'react';
import titleAsset from './assets/title.png';
import { ControlPanel } from './components/ControlPanel';
import { GameBoard } from './components/GameBoard';
import { QuestionModal } from './components/QuestionModal';
import { SettingsScreen } from './components/SettingsScreen';
import { VictoryOverlay } from './components/VictoryOverlay';
import { playSound } from './game/audio';
import { DICE_FACE_ROTATIONS, MAX_SQUARE, RAW_ASSET_URLS, STORAGE_KEYS } from './game/constants';
import {
  buildPlayers,
  computeMovePlan,
  evaluateAnswerSubmission,
  getNextPlayerIndex,
  getSavedNamesCount,
  hasSavedQuestion,
  parseSavedNames,
  parseSavedQuestions,
  sanitizeName,
} from './game/rules';
import type { GameState, PlayMode, QuestionRecord } from './game/types';

function loadInitialNames(): string[] {
  try {
    return parseSavedNames(window.localStorage.getItem(STORAGE_KEYS.names));
  } catch {
    return ['', '', '', '', ''];
  }
}

function loadInitialQuestions(): QuestionRecord[] {
  try {
    return parseSavedQuestions(window.localStorage.getItem(STORAGE_KEYS.questions));
  } catch {
    return parseSavedQuestions(null);
  }
}

export default function App() {
  const [titleSrc, setTitleSrc] = useState<string>(titleAsset);
  const [modalFeedback, setModalFeedback] = useState<{
    text: string;
    type: 'neutral' | 'ok' | 'err';
  }>({ text: '', type: 'neutral' });
  const [hoppingPlayerId, setHoppingPlayerId] = useState<number | null>(null);

  const [state, setState] = useState<GameState>(() => {
    const savedNames = loadInitialNames();
    const savedCount = getSavedNamesCount(savedNames);
    const questions = loadInitialQuestions();
    const autoStart =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1';

    return {
      screen: autoStart ? 'game' : 'settings',
      mode: 'cpu',
      playerCount: 2,
      savedNames,
      draftNames: [...savedNames],
      namesStatus: savedCount > 0 ? `✓ ${savedCount} names saved` : 'Names are optional.',
      namesDirty: false,
      players: buildPlayers('cpu', 2, savedNames),
      activeIndex: 0,
      rolledValue: null,
      awaitingMove: false,
      diceSpinning: false,
      diceValue: 1,
      diceRotation: { ...DICE_FACE_ROTATIONS[1] },
      busy: false,
      soundOn: true,
      questions,
      openSquare: null,
      gameOver: false,
      winnerName: '',
      winReason: '',
      statusMessage: 'Click the dice to roll.',
      liveAnnouncement: '',
      showSnakeCry: false,
    };
  });

  const stateRef = useRef(state);
  stateRef.current = state;

  const spinTurnRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const runIdRef = useRef(0);

  const clearTimers = useCallback(() => {
    runIdRef.current += 1;
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number, expectedRunId: number) => {
    const id = window.setTimeout(() => {
      if (runIdRef.current !== expectedRunId) return;
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  useEffect(() => {
    document.body.dataset.state = state.gameOver
      ? 'gameover'
      : state.screen === 'settings'
        ? 'title'
        : 'playing';
  }, [state.screen, state.gameOver]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const declareVictory = useCallback(
    (winnerName: string, winReason: string, moveWinnerTo20: boolean, winnerId?: number) => {
      clearTimers();
      playSound('victory', stateRef.current.soundOn);
      setState((prev) => ({
        ...prev,
        players:
          moveWinnerTo20 && winnerId !== undefined
            ? prev.players.map((p) => (p.id === winnerId ? { ...p, position: MAX_SQUARE } : p))
            : prev.players,
        gameOver: true,
        busy: false,
        awaitingMove: false,
        diceSpinning: false,
        openSquare: null,
        winnerName,
        winReason,
        statusMessage: `${winnerName} wins! ${winReason}`,
        liveAnnouncement: `Victory! ${winnerName} ${winReason}`,
      }));
    },
    [clearTimers],
  );

  const executeMove = useCallback(
    (playerId: number, roll: number) => {
      const current = stateRef.current;
      const player = current.players.find((p) => p.id === playerId);
      if (!player || current.gameOver) return;

      const runId = runIdRef.current;
      const plan = computeMovePlan(player.position, roll);

      if (plan.blocked) {
        const msg = `${player.name} needs an exact roll. The token stays put.`;
        playSound('blocked', current.soundOn);
        setState((prev) => ({
          ...prev,
          busy: true,
          awaitingMove: false,
          rolledValue: null,
          statusMessage: msg,
          liveAnnouncement: msg,
        }));
        schedule(
          () => {
            setState((prev) => {
              const nextIdx = getNextPlayerIndex(prev.activeIndex, prev.players.length);
              const nextPlayer = prev.players[nextIdx];
              return {
                ...prev,
                busy: false,
                activeIndex: nextIdx,
                statusMessage: nextPlayer?.isCpu
                  ? `${nextPlayer.name} is getting ready to roll...`
                  : 'Click the dice to roll.',
                liveAnnouncement: `${nextPlayer?.name ?? 'Next player'} turn.`,
              };
            });
          },
          1050,
          runId,
        );
        return;
      }

      setState((prev) => ({
        ...prev,
        busy: true,
        awaitingMove: false,
        rolledValue: null,
        statusMessage: `${player.name} moves ${roll} ${roll === 1 ? 'space' : 'spaces'}...`,
        liveAnnouncement: `${player.name} rolls ${roll} and moves.`,
      }));

      const stepDelay = 360;
      plan.steps.forEach((sq, idx) => {
        schedule(
          () => {
            playSound('step', stateRef.current.soundOn);
            setHoppingPlayerId(playerId);
            setState((prev) => ({
              ...prev,
              players: prev.players.map((p) => (p.id === playerId ? { ...p, position: sq } : p)),
            }));
            schedule(() => setHoppingPlayerId(null), 250, runId);
          },
          idx * stepDelay,
          runId,
        );
      });

      const afterStepsMs = plan.steps.length * stepDelay + 140;

      schedule(
        () => {
          setHoppingPlayerId(null);

          if (plan.routeType === 'ladder') {
            const msg = `Ladder! ${player.name} climbs to square ${plan.finalSquare}.`;
            playSound('ladder', stateRef.current.soundOn);
            setState((prev) => ({
              ...prev,
              players: prev.players.map((p) =>
                p.id === playerId ? { ...p, position: plan.finalSquare } : p,
              ),
              statusMessage: msg,
              liveAnnouncement: msg,
            }));

            schedule(
              () => {
                if (plan.won) {
                  declareVictory(player.name, 'reached square 20!', false);
                  return;
                }
                setState((prev) => {
                  const nextIdx = getNextPlayerIndex(prev.activeIndex, prev.players.length);
                  const nextPlayer = prev.players[nextIdx];
                  return {
                    ...prev,
                    busy: false,
                    activeIndex: nextIdx,
                    statusMessage: nextPlayer?.isCpu
                      ? `${nextPlayer.name} is getting ready to roll...`
                      : 'Click the dice to roll.',
                  };
                });
              },
              850,
              runId,
            );
            return;
          }

          if (plan.routeType === 'snake') {
            const msg = `Oh no! A snake bites ${player.name} and slides the token down to square ${plan.finalSquare}.`;
            playSound('snake', stateRef.current.soundOn);
            setState((prev) => ({
              ...prev,
              showSnakeCry: true,
              statusMessage: msg,
              liveAnnouncement: msg,
            }));

            schedule(
              () => {
                setState((prev) => ({
                  ...prev,
                  players: prev.players.map((p) =>
                    p.id === playerId ? { ...p, position: plan.finalSquare } : p,
                  ),
                }));
              },
              260,
              runId,
            );

            schedule(
              () => {
                setState((prev) => {
                  const nextIdx = getNextPlayerIndex(prev.activeIndex, prev.players.length);
                  const nextPlayer = prev.players[nextIdx];
                  return {
                    ...prev,
                    showSnakeCry: false,
                    busy: false,
                    activeIndex: nextIdx,
                    statusMessage: nextPlayer?.isCpu
                      ? `${nextPlayer.name} is getting ready to roll...`
                      : 'Click the dice to roll.',
                  };
                });
              },
              1150,
              runId,
            );
            return;
          }

          if (plan.won) {
            declareVictory(player.name, 'reached square 20!', false);
            return;
          }

          setState((prev) => {
            const nextIdx = getNextPlayerIndex(prev.activeIndex, prev.players.length);
            const nextPlayer = prev.players[nextIdx];
            return {
              ...prev,
              busy: false,
              activeIndex: nextIdx,
              statusMessage: nextPlayer?.isCpu
                ? `${nextPlayer.name} is getting ready to roll...`
                : 'Click the dice to roll.',
            };
          });
        },
        afterStepsMs,
        runId,
      );
    },
    [declareVictory, schedule],
  );

  const rollDice = useCallback(
    (isAutoCpu = false) => {
      const current = stateRef.current;
      const active = current.players[current.activeIndex];
      if (!active || current.busy || current.awaitingMove || current.diceSpinning || current.gameOver) {
        return;
      }
      if (active.isCpu && !isAutoCpu) return;

      const value = Math.floor(Math.random() * 6) + 1;
      const base = DICE_FACE_ROTATIONS[value];
      spinTurnRef.current += 1;
      const extraX = spinTurnRef.current * 720;
      const extraY = spinTurnRef.current * 720;
      const runId = runIdRef.current;

      playSound('roll', current.soundOn);
      setState((prev) => ({
        ...prev,
        diceSpinning: true,
        diceValue: value,
        diceRotation: { x: base.x + extraX, y: base.y + extraY },
        statusMessage: `${active.name} is rolling the dice...`,
      }));

      schedule(
        () => {
          if (active.isCpu) {
            setState((prev) => ({
              ...prev,
              diceSpinning: false,
              rolledValue: value,
              statusMessage: `${active.name} rolled a ${value}!`,
              liveAnnouncement: `${active.name} rolled a ${value}.`,
            }));
            schedule(() => executeMove(active.id, value), 650, runId);
          } else {
            setState((prev) => ({
              ...prev,
              diceSpinning: false,
              rolledValue: value,
              awaitingMove: true,
              statusMessage: `${active.name} rolled a ${value}. Click the green button to move.`,
              liveAnnouncement: `${active.name} rolled a ${value}. Ready to move.`,
            }));
          }
        },
        1020,
        runId,
      );
    },
    [executeMove, schedule],
  );

  // Automatic CPU turn orchestration
  useEffect(() => {
    if (state.screen !== 'game' || state.gameOver || state.busy || state.diceSpinning || state.awaitingMove) {
      return;
    }
    const active = state.players[state.activeIndex];
    if (!active?.isCpu) return;

    const runId = runIdRef.current;
    schedule(() => rollDice(true), 700, runId);
  }, [
    state.screen,
    state.activeIndex,
    state.gameOver,
    state.busy,
    state.diceSpinning,
    state.awaitingMove,
    state.players,
    rollDice,
    schedule,
  ]);

  const handleSelectMode = (mode: PlayMode) => {
    setState((prev) => ({ ...prev, mode }));
  };

  const handleSelectPlayerCount = (count: number) => {
    setState((prev) => ({ ...prev, playerCount: count }));
  };

  const handleChangeName = (index: number, value: string) => {
    setState((prev) => {
      const nextDraft = [...prev.draftNames];
      nextDraft[index] = value.slice(0, 22);
      return {
        ...prev,
        draftNames: nextDraft,
        namesDirty: true,
        namesStatus: 'Unsaved changes',
      };
    });
  };

  const handleSaveNames = () => {
    const cleaned = state.draftNames.map((n) => sanitizeName(n));
    try {
      window.localStorage.setItem(STORAGE_KEYS.names, JSON.stringify(cleaned));
    } catch {
      // ignore storage quota errors safely
    }
    const count = getSavedNamesCount(cleaned);
    playSound('save', state.soundOn);
    setState((prev) => ({
      ...prev,
      savedNames: cleaned,
      draftNames: [...cleaned],
      namesDirty: false,
      namesStatus: `✓ ${count} names saved`,
      liveAnnouncement: `${count} names saved.`,
    }));
  };

  const handleUpdateQuestions = (next: QuestionRecord[], message: string) => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.questions, JSON.stringify(next));
    } catch {
      // ignore storage errors safely
    }
    playSound('save', state.soundOn);
    setState((prev) => ({
      ...prev,
      questions: next,
      liveAnnouncement: message,
    }));
  };

  const handleStartGame = () => {
    clearTimers();
    setHoppingPlayerId(null);
    const activeNames = state.namesDirty ? state.draftNames : state.savedNames;
    setState((prev) => ({
      ...prev,
      screen: 'game',
      players: buildPlayers(prev.mode, prev.playerCount, activeNames),
      activeIndex: 0,
      rolledValue: null,
      awaitingMove: false,
      diceSpinning: false,
      busy: false,
      openSquare: null,
      gameOver: false,
      winnerName: '',
      winReason: '',
      showSnakeCry: false,
      statusMessage: 'Click the dice to roll.',
      liveAnnouncement: 'Game started. Click the dice to roll.',
    }));
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleRestartGame = () => {
    clearTimers();
    setHoppingPlayerId(null);
    const activeNames = state.namesDirty ? state.draftNames : state.savedNames;
    setState((prev) => ({
      ...prev,
      players: buildPlayers(prev.mode, prev.playerCount, activeNames),
      activeIndex: 0,
      rolledValue: null,
      awaitingMove: false,
      diceSpinning: false,
      busy: false,
      openSquare: null,
      gameOver: false,
      winnerName: '',
      winReason: '',
      showSnakeCry: false,
      statusMessage: 'Click the dice to roll.',
      liveAnnouncement: 'Game restarted.',
    }));
  };

  const handleBackToSettings = () => {
    clearTimers();
    setHoppingPlayerId(null);
    setState((prev) => ({
      ...prev,
      screen: 'settings',
      openSquare: null,
      busy: false,
      awaitingMove: false,
      diceSpinning: false,
      showSnakeCry: false,
      gameOver: false,
    }));
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleToggleSound = () => {
    setState((prev) => ({
      ...prev,
      soundOn: !prev.soundOn,
    }));
  };

  const handleOpenSquareQuestion = (square: number) => {
    const active = state.players[state.activeIndex];
    if (!active || active.isCpu || state.busy || state.gameOver) return;

    const record = state.questions[square - 1];
    if (!hasSavedQuestion(record)) {
      const msg = `No question is saved for square ${square} yet. Add it in settings.`;
      setState((prev) => ({
        ...prev,
        statusMessage: msg,
        liveAnnouncement: msg,
      }));
      return;
    }

    setModalFeedback({ text: '', type: 'neutral' });
    setState((prev) => ({
      ...prev,
      openSquare: square,
    }));
  };

  const handleSubmitAnswer = (userAnswer: string) => {
    const square = state.openSquare;
    if (square === null) return;
    const active = state.players[state.activeIndex];
    const record = state.questions[square - 1];
    if (!active || !record) return;

    const result = evaluateAnswerSubmission(active, square, userAnswer, record.a);
    if (!result.correct) {
      playSound('wrong', state.soundOn);
      setModalFeedback({ text: result.feedback, type: 'err' });
      setState((prev) => ({ ...prev, liveAnnouncement: result.feedback }));
      return;
    }

    if (result.alreadyEarned) {
      playSound('correct', state.soundOn);
      setModalFeedback({ text: result.feedback, type: 'ok' });
      setState((prev) => ({ ...prev, liveAnnouncement: result.feedback }));
      return;
    }

    playSound('trophy', state.soundOn);
    setModalFeedback({ text: result.feedback, type: 'ok' });

    if (result.wonByTrophies) {
      declareVictory(active.name, 'collected five trophies!', true, active.id);
      return;
    }

    setState((prev) => ({
      ...prev,
      players: prev.players.map((p) => {
        if (p.id !== active.id) return p;
        const nextSet = new Set(p.earnedSquares);
        nextSet.add(square);
        return { ...p, trophies: p.trophies + 1, earnedSquares: nextSet };
      }),
      statusMessage: result.feedback,
      liveAnnouncement: result.feedback,
    }));
  };

  const handleMoveClick = () => {
    const active = state.players[state.activeIndex];
    if (!active || active.isCpu || state.rolledValue === null || state.busy || state.gameOver) return;
    executeMove(active.id, state.rolledValue);
  };

  const activeQuestion = state.openSquare !== null ? state.questions[state.openSquare - 1] : null;

  return (
    <div className="app-shell">
      <header className="game-header">
        <div className="title-lockup">
          <img
            src={titleSrc}
            alt="Snakes and Ladder"
            className="title-img"
            onError={() => {
              if (titleSrc !== RAW_ASSET_URLS.title) setTitleSrc(RAW_ASSET_URLS.title);
            }}
          />
        </div>
        <button
          type="button"
          className="sound-btn"
          aria-pressed={state.soundOn}
          aria-label={state.soundOn ? 'Sound on. Click to mute sound.' : 'Sound off. Click to turn sound on.'}
          onClick={handleToggleSound}
        >
          {state.soundOn ? '🔊 Sound on' : '🔇 Sound off'}
        </button>
      </header>

      <div className="sr-only" role="alert" aria-live="assertive">
        {state.liveAnnouncement}
      </div>

      <main>
        {state.screen === 'settings' ? (
          <SettingsScreen
            mode={state.mode}
            playerCount={state.playerCount}
            draftNames={state.draftNames}
            namesStatus={state.namesStatus}
            namesDirty={state.namesDirty}
            questions={state.questions}
            onSelectMode={handleSelectMode}
            onSelectPlayerCount={handleSelectPlayerCount}
            onChangeName={handleChangeName}
            onSaveNames={handleSaveNames}
            onUpdateQuestions={handleUpdateQuestions}
            onStartGame={handleStartGame}
          />
        ) : (
          <div className="game-layout">
            <GameBoard
              players={state.players}
              activeIndex={state.activeIndex}
              questions={state.questions}
              busy={state.busy}
              gameOver={state.gameOver}
              showSnakeCry={state.showSnakeCry}
              hoppingPlayerId={hoppingPlayerId}
              onBackToSettings={handleBackToSettings}
              onRestartGame={handleRestartGame}
              onOpenSquareQuestion={handleOpenSquareQuestion}
            />

            <ControlPanel
              players={state.players}
              activeIndex={state.activeIndex}
              statusMessage={state.statusMessage}
              diceRotation={state.diceRotation}
              diceSpinning={state.diceSpinning}
              diceValue={state.diceValue}
              rolledValue={state.rolledValue}
              awaitingMove={state.awaitingMove}
              busy={state.busy}
              gameOver={state.gameOver}
              onRollDice={() => rollDice(false)}
              onMoveClick={handleMoveClick}
            />
          </div>
        )}
      </main>

      {state.openSquare !== null && activeQuestion ? (
        <QuestionModal
          square={state.openSquare}
          question={activeQuestion.q}
          feedback={modalFeedback.text}
          feedbackType={modalFeedback.type}
          onSubmit={handleSubmitAnswer}
          onClose={() => setState((prev) => ({ ...prev, openSquare: null }))}
        />
      ) : null}

      {state.gameOver ? (
        <VictoryOverlay
          winnerName={state.winnerName}
          winReason={state.winReason}
          onPlayAgain={handleRestartGame}
        />
      ) : null}
    </div>
  );
}
