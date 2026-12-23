import { DICE_PIP_POSITIONS } from '../game/constants';

interface Dice3DProps {
  rotation: { x: number; y: number };
  spinning: boolean;
  disabled: boolean;
  value: number;
  onRoll: () => void;
}

export function Dice3D({ rotation, spinning, disabled, value, onRoll }: Dice3DProps) {
  const faces = [1, 2, 3, 4, 5, 6] as const;

  return (
    <button
      type="button"
      className="dice-btn"
      onClick={onRoll}
      disabled={disabled}
      aria-label={`Roll the 3D dice. Currently showing ${value}.`}
      data-testid="dice-button"
      data-dice-value={value}
    >
      <span
        className={`dice-cube${spinning ? '' : ''}`}
        style={{
          transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
        }}
        aria-hidden="true"
      >
        {faces.map((face) => {
          const pips = DICE_PIP_POSITIONS[face];
          return (
            <span key={face} className={`dice-face face-${face}`}>
              {Array.from({ length: 9 }, (_, cellIdx) => (
                <span key={cellIdx} className="dice-pip-slot">
                  {pips.includes(cellIdx) ? <span className="dice-pip" /> : null}
                </span>
              ))}
            </span>
          );
        })}
      </span>
    </button>
  );
}
