import { useState } from 'react';
import avatarAsset from '../assets/avatar.png';
import { MAX_TROPHIES, RAW_ASSET_URLS } from '../game/constants';
import { formatMoveButtonLabel } from '../game/rules';
import type { Player } from '../game/types';
import { Dice3D } from './Dice3D';

interface ControlPanelProps {
  players: Player[];
  activeIndex: number;
  statusMessage: string;
  diceRotation: { x: number; y: number };
  diceSpinning: boolean;
  diceValue: number;
  rolledValue: number | null;
  awaitingMove: boolean;
  busy: boolean;
  gameOver: boolean;
  onRollDice: () => void;
  onMoveClick: () => void;
}

export function ControlPanel({
  players,
  activeIndex,
  statusMessage,
  diceRotation,
  diceSpinning,
  diceValue,
  rolledValue,
  awaitingMove,
  busy,
  gameOver,
  onRollDice,
  onMoveClick,
}: ControlPanelProps) {
  const [avatarSrc, setAvatarSrc] = useState<string>(avatarAsset);
  const activePlayer = players[activeIndex];
  const disableDice =
    !activePlayer || activePlayer.isCpu || busy || awaitingMove || gameOver || diceSpinning;

  return (
    <div className="panel-column">
      <aside className="control-panel" aria-label="Game controls and scores">
        <div className="turn-banner">
          <div className="turn-kicker">CURRENT TURN</div>
          <div className="turn-player-name" data-testid="current-turn-name">
            {activePlayer ? activePlayer.name : '—'}
          </div>
        </div>

        <div className="status-box" role="status" aria-live="polite" data-testid="status-message">
          {statusMessage}
        </div>

        <div className="dice-stage">
          <div className="avatar-wrap">
            <div className="avatar-q-marks" aria-hidden="true">
              <span className="floating-q">?</span>
              <span className="floating-q">?</span>
              <span className="floating-q">?</span>
            </div>
            <div className="avatar-box">
              <img
                src={avatarSrc}
                alt="Friendly snake mascot beside the dice"
                className="avatar-img"
                onError={() => {
                  if (avatarSrc !== RAW_ASSET_URLS.avatar) setAvatarSrc(RAW_ASSET_URLS.avatar);
                }}
              />
            </div>
          </div>

          <Dice3D
            rotation={diceRotation}
            spinning={diceSpinning}
            disabled={disableDice}
            value={diceValue}
            onRoll={onRollDice}
          />
        </div>

        {awaitingMove && rolledValue !== null && activePlayer && !activePlayer.isCpu && !gameOver ? (
          <button
            type="button"
            className="btn-3d btn-green move-cta"
            onClick={onMoveClick}
            data-testid="move-button"
          >
            {formatMoveButtonLabel(rolledValue)}
          </button>
        ) : null}

        <ul className="player-list" aria-label="Player scores and trophies">
          {players.map((player, idx) => {
            const isActive = idx === activeIndex;
            return (
              <li
                key={player.id}
                className={`player-row${isActive ? ' active' : ''}`}
                style={isActive ? { borderColor: player.color } : undefined}
                aria-current={isActive ? 'true' : undefined}
                data-testid={`player-row-${player.id}`}
              >
                <span className="player-row-left">
                  <span
                    className="color-dot"
                    style={{ backgroundColor: player.color }}
                    aria-hidden="true"
                  />
                  <span className="player-row-name">{player.name}</span>
                </span>
                <span className="player-row-trophy" aria-label={`${player.trophies} of ${MAX_TROPHIES} trophies`}>
                  🏆 {player.trophies}/{MAX_TROPHIES}
                </span>
              </li>
            );
          })}
        </ul>
      </aside>

      <footer className="signature-footer">
        <p className="sig-name">Dr.Abir Wafa</p>
        <p className="sig-title">Head of EdTech at Edulixa</p>
      </footer>
    </div>
  );
}
