import { useState } from 'react';
import { MAX_NAME_LENGTH, MAX_SQUARE, PLAYER_COLORS } from '../game/constants';
import { parseBulkQuestions } from '../game/rules';
import type { PlayMode, QuestionRecord } from '../game/types';

interface SettingsScreenProps {
  mode: PlayMode;
  playerCount: number;
  draftNames: string[];
  namesStatus: string;
  namesDirty: boolean;
  questions: QuestionRecord[];
  onSelectMode: (mode: PlayMode) => void;
  onSelectPlayerCount: (count: number) => void;
  onChangeName: (index: number, value: string) => void;
  onSaveNames: () => void;
  onUpdateQuestions: (next: QuestionRecord[], message: string, isError?: boolean) => void;
  onStartGame: () => void;
}

export function SettingsScreen({
  mode,
  playerCount,
  draftNames,
  namesStatus,
  namesDirty,
  questions,
  onSelectMode,
  onSelectPlayerCount,
  onChangeName,
  onSaveNames,
  onUpdateQuestions,
  onStartGame,
}: SettingsScreenProps) {
  const [bulkQ, setBulkQ] = useState('');
  const [bulkA, setBulkA] = useState('');
  const [selectedSquare, setSelectedSquare] = useState(1);
  const [singleQ, setSingleQ] = useState(questions[0]?.q ?? '');
  const [singleA, setSingleA] = useState(questions[0]?.a ?? '');
  const [qStatus, setQStatus] = useState<{ text: string; isError: boolean }>({
    text: '',
    isError: false,
  });

  const visibleNameCount = mode === 'cpu' ? 1 : playerCount;

  const handleSelectSquare = (sq: number) => {
    setSelectedSquare(sq);
    setSingleQ(questions[sq - 1]?.q ?? '');
    setSingleA(questions[sq - 1]?.a ?? '');
  };

  const handleBulkApply = () => {
    const result = parseBulkQuestions(bulkQ, bulkA, questions);
    if (!result.ok) {
      setQStatus({ text: result.error, isError: true });
      return;
    }
    const msg = `✓ Saved ${result.count} question${result.count === 1 ? '' : 's'} (squares 1–${result.count}).`;
    onUpdateQuestions(result.questions, msg, false);
    setQStatus({ text: msg, isError: false });
    setSingleQ(result.questions[selectedSquare - 1]?.q ?? '');
    setSingleA(result.questions[selectedSquare - 1]?.a ?? '');
  };

  const handleSaveSingle = () => {
    const q = singleQ.trim();
    const a = singleA.trim();
    if (!q || !a) {
      setQStatus({
        text: `Please enter both a question and an exact answer for square ${selectedSquare}.`,
        isError: true,
      });
      return;
    }
    const next = questions.map((item, idx) => (idx === selectedSquare - 1 ? { q, a } : item));
    const msg = `✓ Saved question for square ${selectedSquare}.`;
    onUpdateQuestions(next, msg, false);
    setQStatus({ text: msg, isError: false });
  };

  const handleClearSingle = () => {
    const next = questions.map((item, idx) =>
      idx === selectedSquare - 1 ? { q: '', a: '' } : item,
    );
    setSingleQ('');
    setSingleA('');
    const msg = `Cleared question for square ${selectedSquare}.`;
    onUpdateQuestions(next, msg, false);
    setQStatus({ text: msg, isError: false });
  };

  const savedQuestionCount = questions.filter((item) => item.q.trim() && item.a.trim()).length;

  return (
    <section className="settings-card" aria-labelledby="settings-heading">
      <h1 id="settings-heading" className="settings-heading">
        Set up your game
      </h1>
      <p className="settings-subtitle">
        Choose how to play, save the player names, and add your learning questions.
      </p>

      <div className="mode-grid" role="group" aria-label="Play modes">
        <button
          type="button"
          className="mode-card"
          aria-pressed={mode === 'cpu'}
          onClick={() => onSelectMode('cpu')}
        >
          <span className="mode-card-title">🤖 Versus computer</span>
          <span className="mode-card-desc">One human player and one automatic CPU.</span>
        </button>

        <button
          type="button"
          className="mode-card"
          aria-pressed={mode === 'local'}
          onClick={() => onSelectMode('local')}
        >
          <span className="mode-card-title">👥 Various players</span>
          <span className="mode-card-desc">2 to 5 local players sharing one device.</span>
        </button>
      </div>

      {mode === 'local' ? (
        <div className="count-row" role="group" aria-label="Number of local players">
          <span className="count-label">Players:</span>
          {[2, 3, 4, 5].map((num) => (
            <button
              key={num}
              type="button"
              className="count-btn"
              aria-pressed={playerCount === num}
              aria-label={`${num} players`}
              onClick={() => onSelectPlayerCount(num)}
            >
              {num}
            </button>
          ))}
        </div>
      ) : null}

      <div className="names-section">
        <h2 className="section-heading">Player names (optional)</h2>
        <div className="names-grid">
          {Array.from({ length: visibleNameCount }, (_, idx) => (
            <div key={idx} className="name-field">
              <label htmlFor={`player-name-${idx + 1}`}>
                <span
                  className="color-dot"
                  style={{ backgroundColor: PLAYER_COLORS[idx] }}
                  aria-hidden="true"
                />
                {mode === 'cpu' ? 'Player 1 name' : `Player ${idx + 1} name`}
              </label>
              <input
                id={`player-name-${idx + 1}`}
                type="text"
                className="text-input"
                maxLength={MAX_NAME_LENGTH}
                placeholder={`P${idx + 1}`}
                value={draftNames[idx] ?? ''}
                onChange={(e) => onChangeName(idx, e.target.value)}
              />
            </div>
          ))}
          {mode === 'cpu' ? (
            <div className="name-field">
              <label htmlFor="cpu-name-display">
                <span
                  className="color-dot"
                  style={{ backgroundColor: PLAYER_COLORS[1] }}
                  aria-hidden="true"
                />
                Opponent
              </label>
              <input
                id="cpu-name-display"
                type="text"
                className="text-input"
                value="CPU"
                readOnly
                aria-readonly="true"
              />
            </div>
          ) : null}
        </div>

        <div className="names-actions">
          <button type="button" className="btn-3d btn-green" onClick={onSaveNames}>
            Save player names
          </button>
          <span
            className={`save-status${namesDirty ? ' dirty' : ''}`}
            role="status"
            aria-live="polite"
          >
            {namesStatus}
          </span>
        </div>
      </div>

      <details className="editor-details">
        <summary className="editor-summary">
          <span>
            Add or edit my questions ({savedQuestionCount}/{MAX_SQUARE} saved)
          </span>
        </summary>
        <div className="editor-body">
          <div className="bulk-grid">
            <div className="name-field">
              <label htmlFor="bulk-questions">Questions, one per line</label>
              <textarea
                id="bulk-questions"
                className="text-area"
                placeholder="What is 2 + 2?&#10;What is the capital of France?"
                value={bulkQ}
                onChange={(e) => setBulkQ(e.target.value)}
              />
            </div>
            <div className="name-field">
              <label htmlFor="bulk-answers">Answers, one per line</label>
              <textarea
                id="bulk-answers"
                className="text-area"
                placeholder="4&#10;Paris"
                value={bulkA}
                onChange={(e) => setBulkA(e.target.value)}
              />
            </div>
          </div>

          <div className="names-actions">
            <button type="button" className="btn-3d btn-blue" onClick={handleBulkApply}>
              Save bulk questions
            </button>
          </div>

          <div className="single-editor">
            <h3 className="section-heading">Single-square editor (squares 1–20)</h3>
            <div className="single-grid">
              <div className="name-field">
                <label htmlFor="single-square-select">Square</label>
                <select
                  id="single-square-select"
                  className="select-input"
                  value={selectedSquare}
                  onChange={(e) => handleSelectSquare(Number(e.target.value))}
                >
                  {Array.from({ length: MAX_SQUARE }, (_, i) => i + 1).map((sq) => (
                    <option key={sq} value={sq}>
                      Square {sq}
                    </option>
                  ))}
                </select>
              </div>
              <div className="name-field">
                <label htmlFor="single-q-input">Question</label>
                <input
                  id="single-q-input"
                  type="text"
                  className="text-input"
                  placeholder={`Question for square ${selectedSquare}`}
                  value={singleQ}
                  onChange={(e) => setSingleQ(e.target.value)}
                />
              </div>
              <div className="name-field">
                <label htmlFor="single-a-input">Exact answer</label>
                <input
                  id="single-a-input"
                  type="text"
                  className="text-input"
                  placeholder={`Exact answer for square ${selectedSquare}`}
                  value={singleA}
                  onChange={(e) => setSingleA(e.target.value)}
                />
              </div>
            </div>

            <div className="names-actions">
              <button type="button" className="btn-3d btn-green" onClick={handleSaveSingle}>
                Save this square
              </button>
              <button type="button" className="btn-3d btn-slate" onClick={handleClearSingle}>
                Clear this square
              </button>
            </div>
          </div>

          <div
            className={`save-status${qStatus.isError ? ' error' : ''}`}
            role="status"
            aria-live="polite"
          >
            {qStatus.text}
          </div>
        </div>
      </details>

      <button
        type="button"
        className="btn-3d btn-green btn-start"
        onClick={onStartGame}
        data-start="true"
      >
        Start the game ▶
      </button>
    </section>
  );
}
