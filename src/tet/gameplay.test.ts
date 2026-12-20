import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GRAND_CHEST_BONUS_VND,
  GRAND_CHEST_REWARD_XP,
  LANTERN_COST_XP,
  LESSON_REWARD_TURNS,
  LESSON_REWARD_XP,
  TET_STALL_QUESTS,
  applyAnswerStallQuiz,
  applyClaimGrandChest,
  applyDrawDinhFortune,
  applyLessonCompletion,
  applyOpenLixi,
  applyReleaseLantern,
  createInitialGameplayState,
  getNextGuidedTarget,
} from './gameplay';

test('lesson completion awards XP and extra Lì Xì turns, respecting active boost', () => {
  let state = createInitialGameplayState();
  const base = applyLessonCompletion(state);
  assert.equal(base.gainedXp, LESSON_REWARD_XP);
  assert.equal(base.gainedTurns, LESSON_REWARD_TURNS);
  assert.equal(base.next.lessonsCompleted, 1);

  const fort = applyDrawDinhFortune(base.next, 0);
  assert.equal(fort.alreadyDrawn, false);
  assert.equal(fort.next.xpBoostMultiplier, 2);

  const boosted = applyLessonCompletion(fort.next);
  assert.equal(boosted.gainedXp, LESSON_REWARD_XP * 2);
});

test('lixi opening consumes turns, rejects duplicates and zero-turn attempts cleanly', () => {
  let state = createInitialGameplayState();
  state = { ...state, lixiTurns: 1 };

  const first = applyOpenLixi(state, 0);
  assert.equal(first.ok, true);
  assert.equal(first.next.lixiTurns, 0);
  assert.deepEqual(first.next.openedLixiIndices, [0]);

  const dup = applyOpenLixi(first.next, 0);
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'already-opened');

  const noTurns = applyOpenLixi(first.next, 1);
  assert.equal(noTurns.ok, false);
  assert.equal(noTurns.reason, 'no-turns');
});

test('completing all 5 Sắm Tết stall quizzes unlocks the Grand Giao Thừa Chest at Đình Làng', () => {
  let state = createInitialGameplayState();

  // Attempting early claim fails
  const early = applyClaimGrandChest(state);
  assert.equal(early.ok, false);
  assert.equal(early.reason, 'incomplete-quests');

  // Wrong answer gives 0 progress
  const q0 = TET_STALL_QUESTS[0];
  const wrongIdx = (q0.quiz.correctIndex + 1) % 3;
  const wrong = applyAnswerStallQuiz(state, q0.stallIndex, wrongIdx);
  assert.equal(wrong.correct, false);
  assert.equal(wrong.next.completedQuestStalls.length, 0);

  // Answer all 5 stall quizzes correctly
  for (const q of TET_STALL_QUESTS) {
    const res = applyAnswerStallQuiz(state, q.stallIndex, q.quiz.correctIndex);
    assert.equal(res.correct, true);
    state = res.next;
  }
  assert.equal(state.completedQuestStalls.length, TET_STALL_QUESTS.length);

  // Claim Grand Chest
  const chest = applyClaimGrandChest(state);
  assert.equal(chest.ok, true);
  assert.equal(chest.gainedXp, GRAND_CHEST_REWARD_XP);
  assert.equal(chest.gainedVnd, GRAND_CHEST_BONUS_VND);
  assert.equal(chest.next.grandChestClaimed, true);

  // Cannot claim twice
  const second = applyClaimGrandChest(chest.next);
  assert.equal(second.ok, false);
  assert.equal(second.reason, 'already-claimed');
});

test('Ao Sen flower lantern release spends XP cleanly', () => {
  let state = createInitialGameplayState();
  state = { ...state, xp: LANTERN_COST_XP - 1 };
  const fail = applyReleaseLantern(state, 'Chúc Tết an khang');
  assert.equal(fail.ok, false);
  assert.equal(fail.reason, 'not-enough-xp');

  state = { ...state, xp: LANTERN_COST_XP + 10 };
  const ok = applyReleaseLantern(state, 'Học tập bứt phá');
  assert.equal(ok.ok, true);
  assert.equal(ok.next.xp, 10);
  assert.equal(ok.next.lanterns.length, 1);
  assert.equal(ok.next.lanterns[0].wish, 'Học tập bứt phá');
});

test('getNextGuidedTarget prioritizes unfinished stalls, then Đình chest, then unopened Lì Xì', () => {
  let state = createInitialGameplayState();
  const t1 = getNextGuidedTarget(state);
  assert.equal(t1.kind, 'stall');
  assert.equal(t1.stallIndex, TET_STALL_QUESTS[0].stallIndex);

  for (const q of TET_STALL_QUESTS) {
    state = applyAnswerStallQuiz(state, q.stallIndex, q.quiz.correctIndex).next;
  }
  const t2 = getNextGuidedTarget(state);
  assert.equal(t2.kind, 'dinh-chest');

  state = applyClaimGrandChest(state).next;
  const t3 = getNextGuidedTarget(state);
  assert.equal(t3.kind, 'lixi');
  assert.equal(t3.lixiIndex, 0);

  state = { ...state, lixiTurns: 0 };
  const t4 = getNextGuidedTarget(state);
  assert.equal(t4.kind, 'done');
});

