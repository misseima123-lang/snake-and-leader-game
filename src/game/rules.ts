import {
  BOARD_ROWS,
  COLUMN_ICON_COLORS,
  LADDERS,
  MAX_NAME_LENGTH,
  MAX_SQUARE,
  MAX_TROPHIES,
  PLAYER_COLORS,
  SNAKES,
} from './constants';
import type { PlayMode, Player, QuestionRecord } from './types';

export function escapeHtml(input: string): string {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, MAX_NAME_LENGTH);
}

export function createEmptyQuestions(): QuestionRecord[] {
  return Array.from({ length: MAX_SQUARE }, () => ({ q: '', a: '' }));
}

export function parseSavedNames(rawJson: string | null): string[] {
  const defaults = ['', '', '', '', ''];
  if (!rawJson) return defaults;
  try {
    const parsed = JSON.parse(rawJson);
    if (!Array.isArray(parsed)) return defaults;
    return defaults.map((_, i) => sanitizeName(parsed[i]));
  } catch {
    return defaults;
  }
}

export function parseSavedQuestions(rawJson: string | null): QuestionRecord[] {
  const empty = createEmptyQuestions();
  if (!rawJson) return empty;
  try {
    const parsed = JSON.parse(rawJson);
    if (!Array.isArray(parsed)) return empty;
    return empty.map((_, i) => {
      const item = parsed[i];
      if (!item || typeof item !== 'object') return { q: '', a: '' };
      const q = typeof (item as { q?: unknown }).q === 'string' ? (item as { q: string }).q.trim() : '';
      const a = typeof (item as { a?: unknown }).a === 'string' ? (item as { a: string }).a.trim() : '';
      return { q, a };
    });
  } catch {
    return empty;
  }
}

export function resolvePlayerName(draftOrSaved: string, index: number): string {
  const cleaned = sanitizeName(draftOrSaved);
  return cleaned || `P${index + 1}`;
}

export function buildPlayers(mode: PlayMode, playerCount: number, names: string[]): Player[] {
  if (mode === 'cpu') {
    return [
      {
        id: 0,
        label: '1',
        name: resolvePlayerName(names[0] ?? '', 0),
        color: PLAYER_COLORS[0],
        isCpu: false,
        position: 0,
        trophies: 0,
        earnedSquares: new Set<number>(),
      },
      {
        id: 1,
        label: 'CPU',
        name: 'CPU',
        color: PLAYER_COLORS[1],
        isCpu: true,
        position: 0,
        trophies: 0,
        earnedSquares: new Set<number>(),
      },
    ];
  }

  const count = Math.min(5, Math.max(2, Math.round(playerCount)));
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    label: String(i + 1),
    name: resolvePlayerName(names[i] ?? '', i),
    color: PLAYER_COLORS[i],
    isCpu: false,
    position: 0,
    trophies: 0,
    earnedSquares: new Set<number>(),
  }));
}

export function parseBulkQuestions(
  questionsText: string,
  answersText: string,
  existing: QuestionRecord[],
): { ok: true; questions: QuestionRecord[]; count: number } | { ok: false; error: string } {
  const qLines = questionsText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  const aLines = answersText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (qLines.length === 0 && aLines.length === 0) {
    return { ok: false, error: 'Please enter at least 1 question and 1 matching answer.' };
  }
  if (qLines.length !== aLines.length) {
    return {
      ok: false,
      error: `Please match line counts: ${qLines.length} question line${qLines.length === 1 ? '' : 's'} and ${aLines.length} answer line${aLines.length === 1 ? '' : 's'}.`,
    };
  }
  if (qLines.length > MAX_SQUARE) {
    return {
      ok: false,
      error: `You can import at most ${MAX_SQUARE} questions (one for each square).`,
    };
  }

  const next = existing.map((item) => ({ q: item.q, a: item.a }));
  for (let i = 0; i < qLines.length; i++) {
    next[i] = { q: qLines[i], a: aLines[i] };
  }
  return { ok: true, questions: next, count: qLines.length };
}

export function normalizeAnswer(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function checkAnswerMatch(userAnswer: string, expectedAnswer: string): boolean {
  const expected = normalizeAnswer(expectedAnswer);
  if (!expected) return false;
  return normalizeAnswer(userAnswer) === expected;
}

export function hasSavedQuestion(record: QuestionRecord | undefined): boolean {
  if (!record) return false;
  return record.q.trim().length > 0 && record.a.trim().length > 0;
}

export function formatMoveButtonLabel(roll: number): string {
  return `Move ${roll} ${roll === 1 ? 'space' : 'spaces'}`;
}

export interface MovePlan {
  blocked: boolean;
  start: number;
  steps: number[];
  landSquare: number;
  routeType: 'none' | 'ladder' | 'snake';
  finalSquare: number;
  won: boolean;
}

export function computeMovePlan(currentPosition: number, roll: number): MovePlan {
  const target = currentPosition + roll;
  if (target > MAX_SQUARE) {
    return {
      blocked: true,
      start: currentPosition,
      steps: [],
      landSquare: currentPosition,
      routeType: 'none',
      finalSquare: currentPosition,
      won: false,
    };
  }

  const steps: number[] = [];
  for (let pos = currentPosition + 1; pos <= target; pos++) {
    steps.push(pos);
  }

  if (Object.prototype.hasOwnProperty.call(LADDERS, target)) {
    const dest = LADDERS[target];
    return {
      blocked: false,
      start: currentPosition,
      steps,
      landSquare: target,
      routeType: 'ladder',
      finalSquare: dest,
      won: dest === MAX_SQUARE,
    };
  }

  if (Object.prototype.hasOwnProperty.call(SNAKES, target)) {
    const dest = SNAKES[target];
    return {
      blocked: false,
      start: currentPosition,
      steps,
      landSquare: target,
      routeType: 'snake',
      finalSquare: dest,
      won: false,
    };
  }

  return {
    blocked: false,
    start: currentPosition,
    steps,
    landSquare: target,
    routeType: 'none',
    finalSquare: target,
    won: target === MAX_SQUARE,
  };
}

export function evaluateAnswerSubmission(
  player: Player,
  square: number,
  userAnswer: string,
  expectedAnswer: string,
): {
  correct: boolean;
  alreadyEarned: boolean;
  earnedNow: boolean;
  wonByTrophies: boolean;
  feedback: string;
} {
  if (!checkAnswerMatch(userAnswer, expectedAnswer)) {
    return {
      correct: false,
      alreadyEarned: false,
      earnedNow: false,
      wonByTrophies: false,
      feedback: 'Not quite—try again. Check spelling and spacing.',
    };
  }

  if (player.earnedSquares.has(square)) {
    return {
      correct: true,
      alreadyEarned: true,
      earnedNow: false,
      wonByTrophies: false,
      feedback: 'Correct! You already earned the trophy for this square.',
    };
  }

  const nextTrophies = player.trophies + 1;
  return {
    correct: true,
    alreadyEarned: false,
    earnedNow: true,
    wonByTrophies: nextTrophies >= MAX_TROPHIES,
    feedback: 'Correct! Trophy earned! ✨🏆',
  };
}

export function getNextPlayerIndex(currentIndex: number, playerCount: number): number {
  if (playerCount <= 0) return 0;
  return (currentIndex + 1) % playerCount;
}

export function getColumnIndexForSquare(square: number): number {
  for (const row of BOARD_ROWS) {
    const col = row.indexOf(square);
    if (col !== -1) return col;
  }
  return 0;
}

export function getDefaultIconColorForSquare(square: number): string {
  const col = getColumnIndexForSquare(square);
  return COLUMN_ICON_COLORS[col % COLUMN_ICON_COLORS.length];
}

export function getClusterOffset(
  groupSize: number,
  indexInGroup: number,
  tokenSize: number,
): { dx: number; dy: number } {
  if (groupSize <= 1) return { dx: 0, dy: 0 };
  const spread = Math.round(tokenSize * 0.54);
  if (groupSize === 2) {
    return indexInGroup === 0 ? { dx: -spread * 0.72, dy: 0 } : { dx: spread * 0.72, dy: 0 };
  }
  if (groupSize === 3) {
    const offsets = [
      { dx: -spread * 0.72, dy: -spread * 0.56 },
      { dx: spread * 0.72, dy: -spread * 0.56 },
      { dx: 0, dy: spread * 0.62 },
    ];
    return offsets[indexInGroup] ?? { dx: 0, dy: 0 };
  }
  if (groupSize === 4) {
    const offsets = [
      { dx: -spread * 0.7, dy: -spread * 0.62 },
      { dx: spread * 0.7, dy: -spread * 0.62 },
      { dx: -spread * 0.7, dy: spread * 0.62 },
      { dx: spread * 0.7, dy: spread * 0.62 },
    ];
    return offsets[indexInGroup] ?? { dx: 0, dy: 0 };
  }
  // 5 players: four corners + middle
  const offsets = [
    { dx: -spread * 0.85, dy: -spread * 0.76 },
    { dx: spread * 0.85, dy: -spread * 0.76 },
    { dx: -spread * 0.85, dy: spread * 0.76 },
    { dx: spread * 0.85, dy: spread * 0.76 },
    { dx: 0, dy: 0 },
  ];
  return offsets[indexInGroup] ?? { dx: 0, dy: 0 };
}

export function getSavedNamesCount(names: string[]): number {
  return names.slice(0, 5).filter((n) => sanitizeName(n).length > 0).length;
}
