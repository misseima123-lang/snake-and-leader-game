import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPlayers,
  computeMovePlan,
  createEmptyQuestions,
  escapeHtml,
  evaluateAnswerSubmission,
  formatMoveButtonLabel,
  getClusterOffset,
  getDefaultIconColorForSquare,
  getNextPlayerIndex,
  normalizeAnswer,
  parseBulkQuestions,
  parseSavedNames,
  parseSavedQuestions,
} from './rules';
import { BOARD_ROWS, LADDERS, SNAKES } from './constants';

test('board serpentine rows match exact layout', () => {
  assert.deepEqual(BOARD_ROWS, [
    [20, 19, 18, 17, 16],
    [11, 12, 13, 14, 15],
    [10, 9, 8, 7, 6],
    [1, 2, 3, 4, 5],
  ]);
});

test('ladders and snakes match exact artwork routes and never return to dock', () => {
  assert.deepEqual(LADDERS, { 2: 9, 7: 14, 12: 19 });
  assert.deepEqual(SNAKES, { 11: 10, 13: 8, 15: 6 });
  for (const dest of Object.values(SNAKES)) {
    assert.ok(dest >= 1, 'snake destination must be >= 1');
  }
});

test('blank names become P1..P5 and CPU mode names CPU', () => {
  const cpuPlayers = buildPlayers('cpu', 2, ['', 'Ignored']);
  assert.equal(cpuPlayers.length, 2);
  assert.equal(cpuPlayers[0].name, 'P1');
  assert.equal(cpuPlayers[1].name, 'CPU');
  assert.equal(cpuPlayers[1].isCpu, true);

  const localPlayers = buildPlayers('local', 5, ['Alice', '', 'Charlie', ' ', 'Eve']);
  assert.deepEqual(
    localPlayers.map((p) => p.name),
    ['Alice', 'P2', 'Charlie', 'P4', 'Eve'],
  );
  assert.equal(buildPlayers('local', 1, []).length, 2);
  assert.equal(buildPlayers('local', 9, []).length, 5);
});

test('parseSavedNames and parseSavedQuestions handle corrupt localStorage safely', () => {
  assert.deepEqual(parseSavedNames('{bad json'), ['', '', '', '', '']);
  assert.deepEqual(parseSavedNames('null'), ['', '', '', '', '']);
  const qs = parseSavedQuestions('{bad json');
  assert.equal(qs.length, 20);
  assert.deepEqual(qs[0], { q: '', a: '' });
  const parsed = parseSavedNames(JSON.stringify(['  A  ', 'x'.repeat(30)]));
  assert.equal(parsed[0], 'A');
  assert.equal(parsed[1].length, 22);
});

test('bulk question import trims, strips blanks, rejects mismatch, and maps lines to squares', () => {
  const base = createEmptyQuestions();
  const mismatch = parseBulkQuestions('Q1\nQ2', 'A1', base);
  assert.equal(mismatch.ok, false);

  const ok = parseBulkQuestions('  Q1  \n\n Q2 ', '\nA1\n  A2  \n', base);
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.count, 2);
    assert.deepEqual(ok.questions[0], { q: 'Q1', a: 'A1' });
    assert.deepEqual(ok.questions[1], { q: 'Q2', a: 'A2' });
    assert.deepEqual(ok.questions[2], { q: '', a: '' });
  }

  const tooMany = parseBulkQuestions(
    Array.from({ length: 21 }, (_, i) => `Q${i}`).join('\n'),
    Array.from({ length: 21 }, (_, i) => `A${i}`).join('\n'),
    base,
  );
  assert.equal(tooMany.ok, false);
});

test('answer normalization and trophy deduplication work accurately', () => {
  assert.equal(normalizeAnswer('  Hello   WORLD  '), 'hello world');
  const [player] = buildPlayers('cpu', 2, ['Sam']);

  const wrong = evaluateAnswerSubmission(player, 1, 'nope', 'Hello World');
  assert.equal(wrong.correct, false);
  assert.equal(wrong.feedback, 'Not quite—try again. Check spelling and spacing.');

  const right = evaluateAnswerSubmission(player, 1, '  hello   world ', 'Hello World');
  assert.equal(right.correct, true);
  assert.equal(right.earnedNow, true);
  assert.equal(right.wonByTrophies, false);
  assert.equal(right.feedback, 'Correct! Trophy earned! ✨🏆');

  player.earnedSquares.add(1);
  player.trophies = 1;
  const dup = evaluateAnswerSubmission(player, 1, 'hello world', 'Hello World');
  assert.equal(dup.correct, true);
  assert.equal(dup.alreadyEarned, true);
  assert.equal(dup.earnedNow, false);
  assert.equal(dup.feedback, 'Correct! You already earned the trophy for this square.');

  player.trophies = 4;
  const fifth = evaluateAnswerSubmission(player, 2, 'ok', 'OK');
  assert.equal(fifth.earnedNow, true);
  assert.equal(fifth.wonByTrophies, true);
});

test('movement plan handles overshoot, exact win, ladders, and snakes', () => {
  const over = computeMovePlan(18, 4);
  assert.equal(over.blocked, true);
  assert.equal(over.finalSquare, 18);

  const exactWin = computeMovePlan(17, 3);
  assert.equal(exactWin.blocked, false);
  assert.equal(exactWin.won, true);
  assert.deepEqual(exactWin.steps, [18, 19, 20]);

  const ladder = computeMovePlan(0, 2);
  assert.equal(ladder.routeType, 'ladder');
  assert.equal(ladder.landSquare, 2);
  assert.equal(ladder.finalSquare, 9);

  const snake = computeMovePlan(10, 1);
  assert.equal(snake.routeType, 'snake');
  assert.equal(snake.landSquare, 11);
  assert.equal(snake.finalSquare, 10);

  assert.equal(formatMoveButtonLabel(1), 'Move 1 space');
  assert.equal(formatMoveButtonLabel(4), 'Move 4 spaces');
  assert.equal(getNextPlayerIndex(1, 2), 0);
});

test('lone token centers at exact (0,0) and clusters are centered', () => {
  assert.deepEqual(getClusterOffset(1, 0, 36), { dx: 0, dy: 0 });
  const pair0 = getClusterOffset(2, 0, 36);
  const pair1 = getClusterOffset(2, 1, 36);
  assert.equal(Math.round(pair0.dx + pair1.dx), 0);
  assert.equal(pair0.dy, 0);

  const fifth = getClusterOffset(5, 4, 36);
  assert.deepEqual(fifth, { dx: 0, dy: 0 });
});

test('escapeHtml protects player names', () => {
  assert.equal(escapeHtml('<script>"x"</script>'), '&lt;script&gt;&quot;x&quot;&lt;/script&gt;');
  assert.equal(getDefaultIconColorForSquare(20), '#18a75b');
  assert.equal(getDefaultIconColorForSquare(19), '#1878ee');
  assert.equal(getDefaultIconColorForSquare(18), '#8a4de1');
  assert.equal(getDefaultIconColorForSquare(17), '#ff5d66');
  assert.equal(getDefaultIconColorForSquare(16), '#ef8b20');
});
