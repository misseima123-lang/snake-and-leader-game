import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import boardAsset from '../assets/board.png';
import { BOARD_ROWS, RAW_ASSET_URLS } from '../game/constants';
import {
  getClusterOffset,
  getDefaultIconColorForSquare,
  hasSavedQuestion,
} from '../game/rules';
import type { Player, QuestionRecord } from '../game/types';

interface GameBoardProps {
  players: Player[];
  activeIndex: number;
  questions: QuestionRecord[];
  busy: boolean;
  gameOver: boolean;
  showSnakeCry: boolean;
  hoppingPlayerId: number | null;
  onBackToSettings: () => void;
  onRestartGame: () => void;
  onOpenSquareQuestion: (square: number) => void;
}

interface TokenCoord {
  x: number;
  y: number;
}

export function GameBoard({
  players,
  activeIndex,
  questions,
  busy,
  gameOver,
  showSnakeCry,
  hoppingPlayerId,
  onBackToSettings,
  onRestartGame,
  onOpenSquareQuestion,
}: GameBoardProps) {
  const playZoneRef = useRef<HTMLDivElement | null>(null);
  const cellRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const dockSlotRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const [boardSrc, setBoardSrc] = useState<string>(boardAsset);
  const [tokenCoords, setTokenCoords] = useState<Record<number, TokenCoord>>({});
  const [tokenSize, setTokenSize] = useState<number>(38);

  const activePlayer = players[activeIndex];
  const canOpenQuestions = Boolean(activePlayer && !activePlayer.isCpu && !busy && !gameOver);

  const recalculatePositions = useCallback(() => {
    const zone = playZoneRef.current;
    if (!zone) return;
    const zoneRect = zone.getBoundingClientRect();
    const measuredToken = Math.max(24, Math.min(42, window.innerWidth * 0.04));
    setTokenSize(measuredToken);

    const groups = new Map<number, Player[]>();
    for (const p of players) {
      const list = groups.get(p.position) ?? [];
      list.push(p);
      groups.set(p.position, list);
    }

    const nextCoords: Record<number, TokenCoord> = {};
    for (const player of players) {
      if (player.position === 0) {
        const slot = dockSlotRefs.current[player.id];
        if (slot) {
          const r = slot.getBoundingClientRect();
          nextCoords[player.id] = {
            x: r.left - zoneRect.left + r.width / 2,
            y: r.top - zoneRect.top + r.height / 2,
          };
        }
      } else {
        const cell = cellRefs.current[player.position];
        if (cell) {
          const r = cell.getBoundingClientRect();
          const group = groups.get(player.position) ?? [player];
          const idxInGroup = group.findIndex((p) => p.id === player.id);
          const { dx, dy } = getClusterOffset(group.length, idxInGroup, measuredToken);
          nextCoords[player.id] = {
            x: r.left - zoneRect.left + r.width / 2 + dx,
            y: r.top - zoneRect.top + r.height / 2 + dy,
          };
        }
      }
    }
    setTokenCoords(nextCoords);
  }, [players]);

  useLayoutEffect(() => {
    recalculatePositions();
  }, [recalculatePositions]);

  useEffect(() => {
    const onResize = () => recalculatePositions();
    window.addEventListener('resize', onResize);
    const zone = playZoneRef.current;
    let ro: ResizeObserver | null = null;
    if (zone && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => recalculatePositions());
      ro.observe(zone);
    }
    const raf = window.requestAnimationFrame(() => recalculatePositions());
    return () => {
      window.removeEventListener('resize', onResize);
      window.cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [recalculatePositions]);

  return (
    <div className="board-column">
      <div className="board-toolbar">
        <button type="button" className="btn-3d btn-blue" onClick={onBackToSettings}>
          ← Back to settings
        </button>
        <button type="button" className="btn-3d btn-slate" onClick={onRestartGame}>
          ↻ Restart game
        </button>
      </div>

      <div ref={playZoneRef} className="board-play-zone">
        <div className="board-frame-outer">
          <div
            className="board-stage"
            role="region"
            aria-label="Snakes and Ladder game board, 5 by 4 serpentine grid from square 1 to square 20"
            data-testid="game-board"
          >
            <img
              src={boardSrc}
              alt=""
              className="board-art-img"
              onError={() => {
                if (boardSrc !== RAW_ASSET_URLS.board) setBoardSrc(RAW_ASSET_URLS.board);
              }}
            />

            <div className="board-grid">
              {BOARD_ROWS.flat().map((sq) => {
                const saved = hasSavedQuestion(questions[sq - 1]);
                const bg = getDefaultIconColorForSquare(sq);
                return (
                  <div
                    key={sq}
                    ref={(el) => {
                      cellRefs.current[sq] = el;
                    }}
                    className="board-cell"
                    data-square={sq}
                    aria-label={`Square ${sq}`}
                  >
                    <button
                      type="button"
                      className={`q-btn${sq === 10 ? ' square-10' : ''}${saved ? ' has-question' : ''}`}
                      style={{ backgroundColor: bg }}
                      aria-label={`Open question for square ${sq}`}
                      onClick={() => onOpenSquareQuestion(sq)}
                      disabled={!canOpenQuestions}
                      data-testid={`q-btn-${sq}`}
                    >
                      <span aria-hidden="true">?</span>
                    </button>
                  </div>
                );
              })}
            </div>

            {showSnakeCry ? (
              <div className="snake-cry-overlay" aria-hidden="true">
                😭
              </div>
            ) : null}
          </div>
        </div>

        <div className="starting-dock" aria-label="Starting dock for player tokens">
          <span className="dock-label">Starting Dock</span>
          <div className="dock-slots">
            {players.map((player) => (
              <div
                key={player.id}
                ref={(el) => {
                  dockSlotRefs.current[player.id] = el;
                }}
                className="dock-slot"
                aria-hidden="true"
              />
            ))}
          </div>
        </div>

        <div className="tokens-layer" aria-hidden="true">
          {players.map((player) => {
            const coord = tokenCoords[player.id];
            const isActive = player.id === activePlayer?.id;
            const isHopping = hoppingPlayerId === player.id;
            const half = tokenSize / 2;
            const x = coord ? coord.x - half : -999;
            const y = coord ? coord.y - half : -999;
            return (
              <div
                key={player.id}
                className={`player-token${player.isCpu ? ' cpu-token' : ''}${isActive ? ' active-token' : ''}${isHopping ? ' hopping' : ''}`}
                style={{
                  width: `${tokenSize}px`,
                  height: `${tokenSize}px`,
                  background: `radial-gradient(circle at 30% 25%, rgba(255,255,255,0.45) 0%, ${player.color} 46%, rgba(0,0,0,0.35) 100%)`,
                  transform: `translate3d(${x}px, ${y}px, 0)`,
                }}
                data-testid={`token-${player.id}`}
                data-square={player.position}
              >
                {player.label}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
