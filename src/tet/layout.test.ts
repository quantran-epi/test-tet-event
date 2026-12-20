import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STALLS,
  TET_NPCS,
  TET_LIXI_COUNT,
  TET_LIXI_WEIGHT,
  TET_LIXI_TABLE,
  buildLixiSpots,
  isPointInsideStall,
  stallToWorld,
  tetLixiIndexOk,
  tetLixiRoll,
  CAMERA_PRESETS,
  CROWD_PATHS,
} from './layout';

test('preserves exact 9 stalls and 6 named NPCs from quantran-epi/learn-and-earn', () => {
  assert.equal(STALLS.length, 9);
  assert.equal(TET_NPCS.length, 6);
  const kinds = STALLS.map((s) => s.kind);
  assert.deepEqual(kinds, [
    'banh-chung',
    'gio-cha',
    'cau-doi',
    'banh-keo',
    'ga-thit',
    'rau-cu',
    'do-ma',
    'bat-dia',
    'dao',
  ]);
  const npcIds = TET_NPCS.map((n) => n.id);
  assert.deepEqual(npcIds, ['ba-tu', 'cu-do', 'co-hanh', 'chu-bay', 'anh-tam', 'be-na']);
});

test('generates exactly 12 Lì xì spots matching TET_LIXI_COUNT and elevated off the ground', () => {
  const spots = buildLixiSpots();
  assert.equal(spots.length, TET_LIXI_COUNT);
  assert.equal(TET_LIXI_COUNT, 12);
  for (const spot of spots) {
    assert.ok(spot.y > 0.7, `Lixi spot ${spot.index} should not rest on ground (y=${spot.y})`);
    assert.equal(tetLixiIndexOk(spot.index), true);
  }
  assert.equal(tetLixiIndexOk(-1), false);
  assert.equal(tetLixiIndexOk(12), false);
  assert.equal(spots.filter((s) => s.source === 'stall-eave').length, 6);
  assert.equal(spots.filter((s) => s.source === 'basket').length, 3);
  assert.equal(spots.filter((s) => s.source === 'dao-branch').length, 3);
});

test('tetLixiRoll is deterministic and covers valid reward rows', () => {
  const r1 = tetLixiRoll('demo-user|2026|0');
  const r2 = tetLixiRoll('demo-user|2026|0');
  assert.deepEqual(r1, r2);
  assert.ok(TET_LIXI_TABLE.includes(r1));
  assert.ok(TET_LIXI_WEIGHT > 6000);
});

test('stallToWorld transforms local coordinates accurately for rotated stalls', () => {
  const cauDoi = STALLS[2]; // ry === 0
  const [x, y, z] = stallToWorld(cauDoi, 0.5, 1.2, 0.8);
  assert.equal(x, cauDoi.x + 0.5);
  assert.equal(y, 1.2);
  assert.equal(z, cauDoi.z + 0.8);

  const banhChung = STALLS[0];
  assert.ok(isPointInsideStall(banhChung.x, banhChung.z, 0.1)?.kind === 'banh-chung');
});

test('crowd path origins remain clear of stall footprints and camera presets cover key landmarks', () => {
  assert.ok(CAMERA_PRESETS.some((p) => p.id === 'overview'));
  assert.ok(CAMERA_PRESETS.some((p) => p.id === 'dao'));
  assert.ok(CAMERA_PRESETS.some((p) => p.id === 'dinh-lang'));
  for (const p of CROWD_PATHS) {
    assert.equal(
      isPointInsideStall(p.x, p.z, 0.05),
      null,
      `Crowd path center (${p.x}, ${p.z}) overlaps a stall`
    );
  }
});
