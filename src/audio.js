const STORAGE_KEY = 'amelie-audio-v1';
const defaults = Object.freeze({ master: .7, music: .35, effects: .55, muted: false });

export function restoreAudioSettings(value) {
  const settings = { ...defaults };
  if (!value || typeof value !== 'object') return settings;
  for (const key of ['master', 'music', 'effects']) {
    if (typeof value[key] === 'number' && Number.isFinite(value[key])) settings[key] = Math.max(0, Math.min(1, value[key]));
  }
  if (typeof value.muted === 'boolean') settings.muted = value.muted;
  return settings;
}

const scenes = {
  bedroom: { notes: [196, 246.94, 293.66, 369.99], interval: 3.8, duration: 5.2, tone: 'sine' },
  bus: { notes: [174.61, 220, 261.63, 329.63], interval: 3.1, duration: 4.1, tone: 'triangle' },
  forest: { notes: [196, 246.94, 293.66, 329.63, 392], interval: 3.3, duration: 4.5, tone: 'triangle' },
  room: { notes: [164.81, 220, 261.63, 329.63], interval: 4, duration: 4.8, tone: 'sine' },
};

export function makeAudio() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { saved = null; }
  const settings = restoreAudioSettings(saved);
  let context, master, music, effects, sceneGain, timer, scene = 'bedroom', nextTime = 0, index = 0;
  let unlocked = false;
  let ducked = false;

  function ramp(param, value, time = .08) {
    param.cancelScheduledValues(context.currentTime);
    param.setTargetAtTime(value, context.currentTime, time);
  }
  function sync() {
    if (!context) return;
    ramp(master.gain, settings.muted ? 0 : settings.master * .45);
    ramp(music.gain, settings.music * (ducked ? .55 : 1));
    ramp(effects.gain, settings.effects);
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch { /* Audio remains usable without storage. */ }
  }
  function tone(frequency, start, duration, destination, type = 'sine', volume = .1) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    envelope.gain.setValueAtTime(.0001, start);
    envelope.gain.exponentialRampToValueAtTime(volume, start + Math.min(.55, duration / 3));
    envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
    oscillator.connect(envelope).connect(destination);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
    oscillator.start(start);
    oscillator.stop(start + duration + .02);
  }
  function schedule() {
    if (!context || context.state !== 'running' || document.hidden) return;
    const profile = scenes[scene];
    if (nextTime < context.currentTime) nextTime = context.currentTime + .06;
    while (nextTime < context.currentTime + .25) {
      const pitch = profile.notes[index % profile.notes.length];
      tone(pitch / 2, nextTime, profile.duration, sceneGain, 'sine', .09);
      tone(profile.notes[(index * 3 + 1) % profile.notes.length], nextTime + .35, profile.duration * .8, sceneGain, profile.tone, .045);
      index += 1;
      nextTime += profile.interval;
    }
  }
  function startScheduler() {
    if (timer || !context || context.state !== 'running' || document.hidden) return;
    nextTime = context.currentTime + .04;
    schedule();
    timer = setInterval(schedule, 150);
  }
  function stopScheduler() {
    clearInterval(timer);
    timer = undefined;
  }
  async function unlock() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      music = context.createGain();
      effects = context.createGain();
      sceneGain = context.createGain();
      sceneGain.connect(music).connect(master).connect(context.destination);
      effects.connect(master);
      sync();
    }
    if (context.state !== 'running') {
      try { await context.resume(); } catch { return false; }
    }
    unlocked = context.state === 'running';
    if (unlocked) startScheduler();
    return unlocked;
  }
  function setScene(name) {
    if (!scenes[name] || name === scene) return;
    scene = name;
    index = 0;
    if (!context) return;
    const old = sceneGain;
    ramp(old.gain, 0, .45);
    sceneGain = context.createGain();
    sceneGain.gain.setValueAtTime(0, context.currentTime);
    sceneGain.gain.setTargetAtTime(1, context.currentTime, .45);
    sceneGain.connect(music);
    setTimeout(() => old.disconnect(), 3500);
    nextTime = context.currentTime + .1;
  }
  function playCue(name) {
    if (!context || context.state !== 'running' || document.hidden || settings.muted) return;
    const now = context.currentTime + .01;
    if (name === 'bell' || name === 'pickup') {
      tone(name === 'bell' ? 660 : 523.25, now, .55, effects, 'sine', .13);
      tone(name === 'bell' ? 990 : 783.99, now + .06, .4, effects, 'sine', .06);
    } else if (name === 'door' || name === 'wind') {
      const length = Math.floor(context.sampleRate * (name === 'wind' ? 1.2 : .65));
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) samples[i] = Math.random() * 2 - 1;
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const envelope = context.createGain();
      source.buffer = buffer;
      filter.type = 'lowpass';
      filter.frequency.value = name === 'wind' ? 420 : 1700;
      envelope.gain.setValueAtTime(.0001, now);
      envelope.gain.exponentialRampToValueAtTime(.055, now + .08);
      envelope.gain.exponentialRampToValueAtTime(.0001, now + length / context.sampleRate);
      source.connect(filter).connect(envelope).connect(effects);
      source.onended = () => { source.disconnect(); filter.disconnect(); envelope.disconnect(); };
      source.start(now);
    }
  }
  function update(key, value) {
    if (!(key in defaults)) return;
    const next = restoreAudioSettings({ ...settings, [key]: value });
    Object.assign(settings, next);
    sync();
    save();
  }
  function setDucked(value) {
    ducked = value;
    if (context) ramp(music.gain, settings.music * (ducked ? .55 : 1), .2);
  }
  document.addEventListener('visibilitychange', () => {
    if (!context || !unlocked) return;
    if (document.hidden) { stopScheduler(); context.suspend().catch(() => {}); }
    else context.resume().then(startScheduler).catch(() => {});
  });
  return { settings, unlock, setScene, playCue, update, setDucked };
}
