import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GRAND_CHEST_BONUS_VND,
  GRAND_CHEST_REWARD_XP,
  LANTERN_COST_XP,
  LESSON_REWARD_TURNS,
  LESSON_REWARD_XP,
  TET_CALENDAR_DAYS,
  TET_STALL_QUESTS,
  applyAnswerStallQuiz,
  applyClaimCalendarDay,
  applyClaimGrandChest,
  applyDrawDinhFortune,
  applyLessonCompletion,
  applyOpenLixi,
  applyReleaseLantern,
  applySelectSimulatedDay,
  applySelectSimulatedHour,
  createInitialGameplayState,
  getActiveVillageActivities,
  getCalendarDayStatus,
  getNextGuidedTarget,
  getSuggestedMoodForDayAndHour,
  isFireworksActiveWindow,
  resolveRealTetSchedule,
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

test('8-day Tết calendar (27 Tết -> Mùng 4) fits Đêm 30 chest-only, Mùng 1 Lì Xì, Mùng 2 Xin Chữ & catch-up', () => {
  assert.equal(TET_CALENDAR_DAYS.length, 8);
  assert.equal(TET_CALENDAR_DAYS[0].id, '27-tet');
  assert.equal(TET_CALENDAR_DAYS[3].id, '30-tet');
  assert.equal(TET_CALENDAR_DAYS[4].id, 'mung-1');
  assert.equal(TET_CALENDAR_DAYS[5].id, 'mung-2');
  assert.equal(TET_CALENDAR_DAYS[7].id, 'mung-4');

  let state = createInitialGameplayState();
  // On 27 Tết, future day 30-tet is locked
  const locked = applyClaimCalendarDay(state, '30-tet');
  assert.equal(locked.ok, false);
  assert.equal(locked.reason, 'locked');

  // On Đêm 30 (dayIndex = 3), player does NOT need any lesson or stall quiz to open Rương Giao Thừa
  state = applySelectSimulatedDay(state, 3);
  assert.equal(getNextGuidedTarget(state).kind, 'dinh-chest');
  const eveChest = applyClaimGrandChest(state);
  assert.equal(eveChest.ok, true);
  state = eveChest.next;
  const day30Claim = applyClaimCalendarDay(state, '30-tet');
  assert.equal(day30Claim.ok, true);
  assert.equal(day30Claim.next.lessonsCompleted, 0);
  state = day30Claim.next;

  // On Mùng 1 (dayIndex = 4), player opens 2 Lì Xì with existing turns (still 0 lessons required!)
  state = applySelectSimulatedDay(state, 4);
  state = applyOpenLixi(state, 0).next;
  state = applyOpenLixi(state, 1).next;
  const mung1Claim = applyClaimCalendarDay(state, 'mung-1');
  assert.equal(mung1Claim.ok, true);
  assert.equal(mung1Claim.next.lessonsCompleted, 0);
  state = mung1Claim.next;

  // On Mùng 2 (dayIndex = 5), Xin Chữ Đình Làng completes Mùng 2
  state = applySelectSimulatedDay(state, 5);
  state = applyDrawDinhFortune(state, 0).next;
  const mung2Claim = applyClaimCalendarDay(state, 'mung-2');
  assert.equal(mung2Claim.ok, true);
  state = mung2Claim.next;

  // Jump to Mùng 4 (dayIndex = 7), catch up 27-tet & 28-tet, complete Mùng 4 grace
  state = applySelectSimulatedDay(state, 7);
  for (let i = 0; i < 2; i++) {
    state = applyLessonCompletion(state).next;
  }
  for (const q of TET_STALL_QUESTS) {
    state = applyAnswerStallQuiz(state, q.stallIndex, q.quiz.correctIndex).next;
  }
  const status27 = getCalendarDayStatus(state, 0);
  assert.equal(status27?.completed, true);
  assert.equal(status27?.isCatchUp, true);

  for (const dayId of ['27-tet', '28-tet'] as const) {
    const res = applyClaimCalendarDay(state, dayId);
    assert.equal(res.ok, true);
    state = res.next;
  }

  // Already claimed 30-tet, mung-1, mung-2, 27-tet, 28-tet = 5 prior days -> Mùng 4 unlocks!
  const mung4 = applyClaimCalendarDay(state, 'mung-4');
  assert.equal(mung4.ok, true);
  assert.equal(mung4.gainedVnd, 50000);
});

test('fireworks window is strictly 19:00 Đêm 30 Tết through 03:59 Mùng 1 Tết (off at 04:00)', () => {
  // Never active on 27-29 Tết or Mùng 2-4 regardless of hour
  for (const dayId of ['27-tet', '28-tet', '29-tet', 'mung-2', 'mung-3', 'mung-4'] as const) {
    for (const h of [0, 2, 9, 18, 19, 21, 23]) {
      assert.equal(isFireworksActiveWindow(dayId, h), false, `expected no fireworks on ${dayId} at ${h}h`);
    }
  }

  // On 30 Tết: off before 19:00, on 19..23
  for (let h = 0; h < 19; h++) {
    assert.equal(isFireworksActiveWindow('30-tet', h), false, `expected no fireworks on 30-tet at ${h}h`);
  }
  for (let h = 19; h <= 23; h++) {
    assert.equal(isFireworksActiveWindow('30-tet', h), true, `expected fireworks on 30-tet at ${h}h`);
  }

  // On Mùng 1: on 00..03, off from 04:00 onward
  for (let h = 0; h < 4; h++) {
    assert.equal(isFireworksActiveWindow('mung-1', h), true, `expected fireworks on mung-1 at ${h}h`);
  }
  for (let h = 4; h <= 23; h++) {
    assert.equal(isFireworksActiveWindow('mung-1', h), false, `expected no fireworks on mung-1 at ${h}h`);
  }
});

test('getActiveVillageActivities switches NPC village scenes across 28-29 Tết, Đêm 30, and Mùng 1-4', () => {
  // 28 & 29 Tết: gói bánh chưng + luộc bánh chưng, no giao thừa / pháo hoa
  const d28 = getActiveVillageActivities('28-tet', 16);
  assert.equal(d28.wrappingBanhChung, true);
  assert.equal(d28.boilingBanhChung, true);
  assert.equal(d28.giaoThuaOffering, false);
  assert.equal(d28.watchingFireworks, false);
  assert.equal(d28.fireworksAllowed, false);

  const d29 = getActiveVillageActivities('29-tet', 21);
  assert.equal(d29.wrappingBanhChung, true);
  assert.equal(d29.boilingBanhChung, true);
  assert.equal(d29.fireworksAllowed, false);

  // 30 Tết daytime (15h): still boiling bánh chưng, not yet Giao Thừa offering or fireworks
  const d30Day = getActiveVillageActivities('30-tet', 15);
  assert.equal(d30Day.boilingBanhChung, true);
  assert.equal(d30Day.giaoThuaOffering, false);
  assert.equal(d30Day.fireworksAllowed, false);

  // 30 Tết 21h: Giao Thừa incense offering + firework crowd + fireworks allowed!
  const d30Night = getActiveVillageActivities('30-tet', 21);
  assert.equal(d30Night.wrappingBanhChung, false);
  assert.equal(d30Night.boilingBanhChung, false);
  assert.equal(d30Night.giaoThuaOffering, true);
  assert.equal(d30Night.watchingFireworks, true);
  assert.equal(d30Night.fireworksAllowed, true);

  // Mùng 1 at 01h: still Giao Thừa + fireworks
  const m1Late = getActiveVillageActivities('mung-1', 1);
  assert.equal(m1Late.giaoThuaOffering, true);
  assert.equal(m1Late.watchingFireworks, true);
  assert.equal(m1Late.fireworksAllowed, true);

  // Mùng 1 at 04h: fireworks & watching stop cleanly
  const m1Four = getActiveVillageActivities('mung-1', 4);
  assert.equal(m1Four.fireworksAllowed, false);
  assert.equal(m1Four.watchingFireworks, false);

  // State hour helper & suggested lighting mood
  let s = createInitialGameplayState();
  s = applySelectSimulatedDay(s, 3); // 30 Tết -> default 21h
  assert.equal(s.simulatedHour, 21);
  assert.equal(getSuggestedMoodForDayAndHour('30-tet', s.simulatedHour), 'night');
  s = applySelectSimulatedHour(s, 9);
  assert.equal(s.simulatedHour, 9);
  assert.equal(getSuggestedMoodForDayAndHour('30-tet', s.simulatedHour), 'morning');
});

test('resolveRealTetSchedule maps real Vietnam date/time automatically across before, active, and rollover', () => {
  // Dec 20, 2026 17:59 VN (10:59 UTC): 44 days before 27 Tết 2027 (02/02/2027)
  const before = resolveRealTetSchedule(new Date('2026-12-20T10:59:00Z'));
  assert.equal(before.year, 2027);
  assert.equal(before.zodiacName, 'Đinh Mùi');
  assert.equal(before.phase, 'before');
  assert.equal(before.isEventActive, false);
  assert.equal(before.currentDayIndex, -1);
  assert.equal(before.daysUntilStart, 44);
  assert.equal(before.hour, 17);
  assert.equal(before.minute, 59);
  assert.equal(before.dayDates[0].fullDateLabel, '02/02/2027');
  assert.equal(before.dayDates[4].fullDateLabel, '06/02/2027'); // Mùng 1 Tết 2027
  assert.equal(before.dayDates[7].fullDateLabel, '09/02/2027'); // Mùng 4 Tết 2027

  // Before event starts, all calendar milestones remain locked
  const preState = createInitialGameplayState(new Date('2026-12-20T10:59:00Z'));
  assert.equal(getCalendarDayStatus(preState, 0)?.unlocked, false);
  assert.equal(applyClaimCalendarDay(preState, '27-tet').ok, false);

  // Đêm 30 Tết 2027 at 21:15 VN (14:15 UTC on Feb 5, 2027) -> active dayIndex 3, fireworks allowed
  const eve30 = resolveRealTetSchedule(new Date('2027-02-05T14:15:00Z'));
  assert.equal(eve30.phase, 'active');
  assert.equal(eve30.isEventActive, true);
  assert.equal(eve30.currentDayIndex, 3);
  assert.equal(eve30.hour, 21);
  assert.equal(isFireworksActiveWindow('30-tet', eve30.hour), true);

  // Mùng 4 Tết 2027 ends after 09/02/2027 -> Feb 10, 2027 rolls over to Tết 2028 countdown
  const nextYear = resolveRealTetSchedule(new Date('2027-02-10T03:00:00Z'));
  assert.equal(nextYear.year, 2028);
  assert.equal(nextYear.zodiacName, 'Mậu Thân');
  assert.equal(nextYear.phase, 'before');
  assert.equal(nextYear.dayDates[4].fullDateLabel, '26/01/2028');
});

test('real-time lighting mood follows Vietnam day/dusk/night hours cleanly', () => {
  assert.equal(getSuggestedMoodForDayAndHour('27-tet', 5), 'night');
  assert.equal(getSuggestedMoodForDayAndHour('27-tet', 6), 'morning');
  assert.equal(getSuggestedMoodForDayAndHour('28-tet', 12), 'morning');
  assert.equal(getSuggestedMoodForDayAndHour('28-tet', 15), 'morning');
  assert.equal(getSuggestedMoodForDayAndHour('28-tet', 16), 'dusk');
  assert.equal(getSuggestedMoodForDayAndHour('28-tet', 17), 'dusk');
  assert.equal(getSuggestedMoodForDayAndHour('28-tet', 18), 'night');
  assert.equal(getSuggestedMoodForDayAndHour('29-tet', 23), 'night');
  assert.equal(getSuggestedMoodForDayAndHour('mung-1', 0), 'night');
});

test('market crowd density and NPC activities follow real-life village rhythm across Tết days and hours', () => {
  // 29 Tết daily cycle
  const dawn29 = getActiveVillageActivities('29-tet', 6);
  const morning29 = getActiveVillageActivities('29-tet', 9);
  const lunch29 = getActiveVillageActivities('29-tet', 12);
  const afternoon29 = getActiveVillageActivities('29-tet', 15);
  const night29 = getActiveVillageActivities('29-tet', 22);

  // Early morning: mostly in the fields, lighter market than morning/afternoon
  assert.equal(dawn29.showFieldWorkers, true);
  assert.ok(dawn29.marketCrowdRatio < morning29.marketCrowdRatio);
  assert.ok(dawn29.villageRoadRatio > dawn29.marketCrowdRatio);

  // Midday lunch: very few people at market, farmers & kids rest at home, indoor families gathered
  assert.ok(lunch29.marketCrowdRatio < dawn29.marketCrowdRatio);
  assert.equal(lunch29.showFieldWorkers, false);
  assert.equal(lunch29.showPlayingKids, false);
  assert.equal(lunch29.showIndoorFamily, true);
  assert.equal(lunch29.crowdLevelLabel, 'Chợ rất vắng');

  // Afternoon: busiest market of the day!
  assert.equal(afternoon29.marketCrowdRatio, 1.0);
  assert.equal(afternoon29.marketShopperRatio, 1.0);
  assert.ok(afternoon29.marketCrowdRatio > morning29.marketCrowdRatio);
  assert.equal(afternoon29.showFieldWorkers, true);
  assert.equal(afternoon29.showPlayingKids, true);
  assert.equal(afternoon29.showMarketVendors, true);
  assert.equal(afternoon29.crowdLevelLabel, 'Chợ chiều đông đúc');

  // Late night from 22:00: market completely empty, vendors asleep, roads very quiet, families asleep
  assert.equal(night29.marketCrowdRatio, 0);
  assert.equal(night29.marketShopperRatio, 0);
  assert.ok(night29.villageRoadRatio <= 0.1);
  assert.equal(night29.showMarketVendors, false);
  assert.equal(night29.showIndoorFamily, false);
  assert.equal(night29.showSweepers, false);
  assert.equal(night29.showFieldWorkers, false);
  assert.equal(night29.showPlayingKids, false);
  assert.equal(night29.showTeaElders, false);
  assert.equal(night29.crowdLevelLabel, 'Chợ nghỉ đêm');

  // 21:00 is still evening (not yet 22:00 night cutoff)
  const ev21 = getActiveVillageActivities('29-tet', 21);
  assert.ok(ev21.marketCrowdRatio > 0);
  assert.equal(ev21.showMarketVendors, true);

  // Mùng 1 taboo: no sweeping & no field work; quieter market than 29 Tết afternoon
  const mung1Morning = getActiveVillageActivities('mung-1', 6);
  assert.equal(mung1Morning.showSweepers, false);
  assert.equal(mung1Morning.showFieldWorkers, false);
  const mung1Afternoon = getActiveVillageActivities('mung-1', 15);
  assert.ok(mung1Afternoon.marketShopperRatio < afternoon29.marketShopperRatio);

  // Riêng Đêm 30 (22h-23h & Mùng 1 00-01h): nhộn nhịp nhất!
  const eve30Peak = getActiveVillageActivities('30-tet', 22);
  assert.equal(eve30Peak.marketCrowdRatio, 1.0);
  assert.equal(eve30Peak.villageRoadRatio, 1.0);
  assert.equal(eve30Peak.showMarketVendors, true);
  assert.equal(eve30Peak.showIndoorFamily, true);
  assert.equal(eve30Peak.giaoThuaOffering, true);
  assert.equal(eve30Peak.watchingFireworks, true);
  assert.equal(eve30Peak.showTeaElders, true);
  assert.equal(eve30Peak.showPlayingKids, true);
  assert.equal(eve30Peak.showFieldWorkers, false);
  assert.equal(eve30Peak.crowdLevelLabel, 'Đêm 30 nhộn nhịp nhất');

  // Mùng 1 01:00 still bustling for Giao Thừa, Mùng 1 02:00 market closes for sleep
  assert.equal(getActiveVillageActivities('mung-1', 1).marketCrowdRatio, 1.0);
  assert.equal(getActiveVillageActivities('mung-1', 2).marketCrowdRatio, 0);
  assert.equal(getActiveVillageActivities('mung-1', 2).showPlayingKids, false);
});

