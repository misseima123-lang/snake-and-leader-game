import { useMemo } from 'react';

interface VictoryOverlayProps {
  winnerName: string;
  winReason: string;
  onPlayAgain: () => void;
}

const CONFETTI_COLORS = ['#ffe175', '#ff5d66', '#40e8ff', '#18a75b', '#a855f7', '#fb923c'];

export function VictoryOverlay({ winnerName, winReason, onPlayAgain }: VictoryOverlayProps) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 90 }, (_, i) => ({
        id: i,
        left: (i * 11.3) % 100,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        delay: (i * 0.17) % 3.2,
        duration: 2.6 + (i % 5) * 0.45,
        width: 8 + (i % 4) * 3,
        height: 12 + (i % 3) * 5,
      })),
    [],
  );

  return (
    <div
      className="victory-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-heading"
      data-testid="victory-overlay"
    >
      <div className="confetti-layer" aria-hidden="true">
        {pieces.map((p) => (
          <span
            key={p.id}
            className="confetti-piece"
            style={{
              left: `${p.left}%`,
              backgroundColor: p.color,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
              width: `${p.width}px`,
              height: `${p.height}px`,
            }}
          />
        ))}
      </div>

      <div className="victory-card">
        <div className="victory-trophy" aria-hidden="true">
          🏆
        </div>
        <h2 id="victory-heading" className="victory-heading">
          Victory!
        </h2>
        <p className="victory-detail">
          {winnerName} {winReason}
        </p>
        <button
          type="button"
          className="btn-3d btn-green btn-start"
          onClick={onPlayAgain}
          data-start="true"
        >
          Play again
        </button>
      </div>
    </div>
  );
}
