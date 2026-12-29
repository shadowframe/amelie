import { test } from 'node:test';
import assert from 'node:assert/strict';
import { restoreAudioSettings } from '../src/audio.js';

test('audio settings recover defaults and clamp persisted levels', () => {
  assert.deepEqual(restoreAudioSettings(null), { master: .7, music: .35, effects: .55, muted: false });
  assert.deepEqual(restoreAudioSettings({ master: 4, music: -.5, effects: .2, muted: true }), { master: 1, music: 0, effects: .2, muted: true });
});

test('invalid persisted audio values do not silence or corrupt settings', () => {
  assert.deepEqual(restoreAudioSettings({ master: null, music: NaN, effects: '0.5', muted: 'true' }), { master: .7, music: .35, effects: .55, muted: false });
});
