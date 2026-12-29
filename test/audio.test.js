import { test } from 'node:test';
import assert from 'node:assert/strict';
import { restoreAudioSettings } from '../src/audio.js';

test('audio settings recover defaults and clamp persisted levels', () => {
  assert.deepEqual(restoreAudioSettings(null), { master: .7, music: .35, effects: .55, voice: .32, muted: false });
  assert.deepEqual(restoreAudioSettings({ master: 4, music: -.5, effects: .2, voice: .4, muted: true }), { master: 1, music: 0, effects: .2, voice: .4, muted: true });
});

test('invalid persisted audio values do not silence or corrupt settings', () => {
  assert.deepEqual(restoreAudioSettings({ master: null, music: NaN, effects: '0.5', muted: 'true' }), { master: .7, music: .35, effects: .55, voice: .32, muted: false });
});

test('old saved settings gain a separate optional voice level without changing other levels', () => {
  assert.deepEqual(restoreAudioSettings({ master: .4, music: .2, effects: .8, muted: true }), {
    master: .4, music: .2, effects: .8, voice: .32, muted: true,
  });
  assert.equal(restoreAudioSettings({ voice: 0 }).voice, 0);
});
