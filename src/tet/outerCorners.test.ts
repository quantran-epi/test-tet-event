import test from 'node:test';
import assert from 'node:assert/strict';
import { OUTER_CORNER_ZONES, getOuterCornerSchedule } from './outerCorners';
import { isPointInsideStall } from './layout';

test('OUTER_CORNER_ZONES covers diverse village activities outside central market stalls with unique ids', () => {
  assert.ok(OUTER_CORNER_ZONES.length >= 18);
  const ids = new Set<string>();
  const kinds = new Set<string>();

  for (const z of OUTER_CORNER_ZONES) {
    assert.ok(!ids.has(z.id), `Duplicate zone id: ${z.id}`);
    ids.add(z.id);
    kinds.add(z.kind);
    assert.equal(isPointInsideStall(z.x, z.z, 2.0), null, `Zone ${z.id} overlaps a market stall`);
    // Every zone should sit outside the inner market core (|x| > 10 or |z| > 14)
    assert.ok(
      Math.hypot(z.x, z.z) >= 16,
      `Zone ${z.id} is too close to center (${z.x}, ${z.z})`
    );
  }

  for (const req of ['chess', 'shuttlecock', 'kite', 'family', 'youth-greet', 'taichi', 'snack-cart', 'bench-chat', 'dike-farmers', 'far-kids']) {
    assert.ok(kinds.has(req), `Missing activity kind: ${req}`);
  }
});

test('outer corner schedule keeps Tai Chi to early mornings, hides kites at night, and shows elder tea on Đêm 30', () => {
  const eveNight = getOuterCornerSchedule('30-tet', 22);
  assert.equal(eveNight.showTaiChi, false);
  assert.equal(eveNight.showElderTeaChat, true);
  assert.equal(eveNight.showKites, false);
  assert.equal(eveNight.showLanternKids, true);

  const mung1Morning = getOuterCornerSchedule('mung-1', 6.5);
  assert.equal(mung1Morning.showTaiChi, true);
  assert.equal(mung1Morning.showElderTeaChat, false);

  const day28Afternoon = getOuterCornerSchedule('28-tet', 14);
  assert.equal(day28Afternoon.showTaiChi, false);
  assert.equal(day28Afternoon.showElderTeaChat, true);
  assert.equal(day28Afternoon.showKites, true);
  assert.equal(day28Afternoon.showLanternKids, false);
  assert.equal(day28Afternoon.showDaytimeSocial, true);
  assert.equal(day28Afternoon.showDayFarmers, true);

  const lateNight = getOuterCornerSchedule('28-tet', 22);
  assert.equal(lateNight.showDaytimeSocial, false);
  assert.equal(lateNight.showDayFarmers, false);
  assert.equal(lateNight.showElderTeaChat, false);
  assert.equal(lateNight.showYouthGreet, false);

  const lunch28 = getOuterCornerSchedule('28-tet', 12);
  assert.equal(lunch28.showDayFarmers, false);
  assert.equal(lunch28.showDaytimeSocial, false);
  assert.equal(lunch28.showKites, false);

  const mung1Day = getOuterCornerSchedule('mung-1', 9);
  assert.equal(mung1Day.showYouthGreet, true);
  assert.equal(mung1Day.showDayFarmers, false);
});


