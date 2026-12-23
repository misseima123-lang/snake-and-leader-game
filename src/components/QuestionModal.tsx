import { useEffect, useRef, useState } from 'react';

interface QuestionModalProps {
  square: number;
  question: string;
  feedback: string;
  feedbackType: 'neutral' | 'ok' | 'err';
  onSubmit: (answer: string) => void;
  onClose: () => void;
}

export function QuestionModal({
  square,
  question,
  feedback,
  feedbackType,
  onSubmit,
  onClose,
}: QuestionModalProps) {
  const [answer, setAnswer] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setAnswer('');
    inputRef.current?.focus();
  }, [square]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(answer);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="q-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <h2 id="q-modal-title" className="modal-title">
          Square {square} question
        </h2>
        <p className="modal-question">{question}</p>

        <form onSubmit={handleSubmit}>
          <div className="name-field">
            <label htmlFor="modal-answer-input">Your answer</label>
            <input
              ref={inputRef}
              id="modal-answer-input"
              type="text"
              className="text-input"
              placeholder="Type your answer"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              autoComplete="off"
            />
          </div>

          <div
            className={`modal-feedback${feedbackType === 'ok' ? ' ok' : feedbackType === 'err' ? ' err' : ''}`}
            role="status"
            aria-live="polite"
            data-testid="modal-feedback"
          >
            {feedback}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-3d btn-slate" onClick={onClose}>
              Close
            </button>
            <button type="submit" className="btn-3d btn-green">
              Check my answer
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
