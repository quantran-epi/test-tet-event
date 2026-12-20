import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NOTE_FREQ,
  TET_TRACKS,
  TET_TRACK_SEQUENCES,
  createTetAudioEngine,
} from './audio';

test('TET_TRACKS exposes authentic Vietnamese Tết Nguyên Đán tracks defaulting to Đón Xuân', () => {
  assert.equal(TET_TRACKS.length, 3);
  assert.equal(TET_TRACKS[0].id, 'don-xuan');
  assert.equal(TET_TRACKS[1].id, 'trong-com');
  assert.equal(TET_TRACKS[2].id, 'dem-giao-thua');

  const engine = createTetAudioEngine();
  assert.equal(engine.getTrack(), 'don-xuan');
  assert.equal(engine.isPlaying(), false);
  engine.setTrack('trong-com');
  assert.equal(engine.getTrack(), 'trong-com');
  engine.dispose();
});

test('all notes and steps in Vietnamese Tết track sequences resolve to valid NOTE_FREQ pitches', () => {
  for (const meta of TET_TRACKS) {
    const seq = TET_TRACK_SEQUENCES[meta.id];
    assert.ok(seq, `Missing sequence for ${meta.id}`);
    assert.ok(seq.bpm >= 70 && seq.bpm <= 150, `Invalid BPM for ${meta.id}`);
    assert.ok(seq.flute.length >= 16, `Expected full flute melody for ${meta.id}`);
    assert.ok(seq.zither.length >= 16, `Expected zither accompaniment for ${meta.id}`);

    for (const ev of seq.flute) {
      assert.ok(ev.step >= 0 && ev.step < seq.length, `Flute step out of range in ${meta.id}: ${ev.step}`);
      assert.ok(NOTE_FREQ[ev.note] > 0, `Unknown flute note "${ev.note}" in ${meta.id}`);
    }
    for (const [step, note] of seq.zither) {
      assert.ok(step >= 0 && step < seq.length, `Zither step out of range in ${meta.id}: ${step}`);
      assert.ok(NOTE_FREQ[note] > 0, `Unknown zither note "${note}" in ${meta.id}`);
    }
    for (const [step, note] of seq.bass) {
      assert.ok(step >= 0 && step < seq.length, `Bass step out of range in ${meta.id}: ${step}`);
      assert.ok(NOTE_FREQ[note] > 0, `Unknown bass note "${note}" in ${meta.id}`);
    }
  }
});
