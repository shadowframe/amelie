const STORAGE_KEY = 'amelie-audio-v1';
const defaults = Object.freeze({ master: .7, music: .35, effects: .55, voice: .32, muted: false });

export function restoreAudioSettings(value) {
  const settings = { ...defaults };
  if (!value || typeof value !== 'object') return settings;
  for (const key of ['master', 'music', 'effects', 'voice']) {
    if (typeof value[key] === 'number' && Number.isFinite(value[key])) settings[key] = Math.max(0, Math.min(1, value[key]));
  }
  if (typeof value.muted === 'boolean') settings.muted = value.muted;
  return settings;
}

// Four deliberately different original, generative grooves. Notes are selected from
// each chord rather than reproducing a fixed melody; one bar has 16 subdivisions.
const scenes = {
  bedroom: { bpm: 82, root: 55, mode: [0, 3, 7, 10], chords: [0, 5, 3, 7], lead: 'sine', swing: .08, kick: [0, 10], snare: [8], hat: [2, 6, 10, 14] },
  bus: { bpm: 100, root: 58.27, mode: [0, 3, 7, 10], chords: [0, 3, 5, 3], lead: 'sine', swing: .14, kick: [0, 7, 10], snare: [4, 12], hat: [6, 14], hatType: 'bandpass', hatCutoff: 1600, hatVolume: .006 },
  forest: { bpm: 94, root: 49, mode: [0, 4, 7, 11], chords: [0, 5, 9, 7], lead: 'triangle', swing: .1, kick: [0, 6, 10], snare: [4, 12], hat: [2, 6, 10, 14] },
  room: { bpm: 88, root: 55, mode: [0, 4, 7, 11], chords: [0, 7, 5, 2], lead: 'sine', swing: .12, kick: [0, 8, 11], snare: [4, 12], hat: [2, 6, 10, 14] },
};

export function makeAudio() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { saved = null; }
  const settings = restoreAudioSettings(saved);
  let context, master, music, effects, voice, sceneGain, noiseBuffer, timer;
  let scene = 'bedroom', nextTime = 0, step = 0, unlocked = false, ducked = false;
  const voiceNodes = new Set();
  let pendingVoice = null;

  function ramp(param, value, time = .08) {
    param.cancelScheduledValues(context.currentTime);
    param.setTargetAtTime(value, context.currentTime, time);
  }
  function sync() {
    if (!context) return;
    ramp(master.gain, settings.muted ? 0 : settings.master * .45);
    ramp(music.gain, settings.music * (ducked ? .55 : 1));
    ramp(effects.gain, settings.effects);
    ramp(voice.gain, settings.voice);
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch { /* Audio remains usable without storage. */ }
  }
  function frequency(root, semitone) { return root * 2 ** (semitone / 12); }
  function note(hz, start, duration, destination, type, volume, attack = .015) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(hz, start);
    envelope.gain.setValueAtTime(.0001, start);
    envelope.gain.exponentialRampToValueAtTime(volume, start + Math.min(attack, duration / 3));
    envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
    oscillator.connect(envelope).connect(destination);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
    oscillator.start(start);
    oscillator.stop(start + duration + .02);
  }
  function kick(start, destination, volume) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(115, start);
    oscillator.frequency.exponentialRampToValueAtTime(48, start + .16);
    envelope.gain.setValueAtTime(.0001, start);
    envelope.gain.exponentialRampToValueAtTime(volume, start + .008);
    envelope.gain.exponentialRampToValueAtTime(.0001, start + .22);
    oscillator.connect(envelope).connect(destination);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
    oscillator.start(start);
    oscillator.stop(start + .24);
  }
  function noise(start, duration, destination, type, cutoff, volume) {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    source.buffer = noiseBuffer;
    filter.type = type;
    filter.frequency.value = cutoff;
    envelope.gain.setValueAtTime(.0001, start);
    envelope.gain.exponentialRampToValueAtTime(volume, start + .008);
    envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
    source.connect(filter).connect(envelope).connect(destination);
    source.onended = () => { source.disconnect(); filter.disconnect(); envelope.disconnect(); };
    source.start(start);
    source.stop(start + duration + .01);
  }
  function scheduleStep(start) {
    const profile = scenes[scene];
    const beat = step % 16;
    const bar = Math.floor(step / 16);
    const root = frequency(profile.root, profile.chords[bar % profile.chords.length]);
    const beatLength = 60 / profile.bpm;
    if (beat === 0) {
      for (const interval of profile.mode.slice(0, 3)) {
        note(frequency(root * 2, interval), start, beatLength * 3.8, sceneGain, 'sine', .016, .35);
      }
    }
    if (beat === 0 || beat === 6 || beat === 10) {
      note(root * (beat === 10 ? 1.5 : 1), start, beatLength * .65, sceneGain, 'triangle', .075);
    }
    if (beat === 2 || beat === 5 || beat === 9 || beat === 14) {
      const interval = profile.mode[(bar * 3 + beat + Math.floor(Math.random() * 2)) % profile.mode.length];
      const octave = scene === 'bedroom' ? 8 : 4;
      note(frequency(root * octave, interval), start, beatLength * .48, sceneGain, profile.lead, scene === 'bedroom' ? .036 : scene === 'bus' ? .03 : .045, .008);
    }
    if (profile.kick.includes(beat)) kick(start, sceneGain, scene === 'bedroom' ? .035 : .09);
    if (profile.snare.includes(beat)) noise(start, .11, sceneGain, 'bandpass', scene === 'bedroom' ? 950 : 1600, scene === 'bedroom' ? .012 : .035);
    if (profile.hat.includes(beat)) noise(start, .045, sceneGain, profile.hatType ?? 'highpass', profile.hatCutoff ?? 4800, profile.hatVolume ?? (scene === 'bedroom' ? .007 : .014));
  }
  function schedule() {
    if (!context || context.state !== 'running' || document.hidden) return;
    if (nextTime < context.currentTime) nextTime = context.currentTime + .06;
    while (nextTime < context.currentTime + .25) {
      scheduleStep(nextTime);
      const profile = scenes[scene];
      const subdivision = 60 / profile.bpm / 4;
      nextTime += subdivision * (step % 2 === 0 ? 1 + profile.swing : 1 - profile.swing);
      step += 1;
    }
  }
  function startScheduler() {
    if (timer || !context || context.state !== 'running' || document.hidden) return;
    nextTime = context.currentTime + .04;
    schedule();
    timer = setInterval(schedule, 100);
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
      voice = context.createGain();
      sceneGain = context.createGain();
      sceneGain.connect(music).connect(master).connect(context.destination);
      effects.connect(master);
      voice.connect(master);
      noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const samples = noiseBuffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      sync();
    }
    if (context.state !== 'running') {
      try { await context.resume(); } catch { return false; }
    }
    unlocked = context.state === 'running';
    if (unlocked) {
      startScheduler();
      if (pendingVoice) {
        const line = pendingVoice;
        pendingVoice = null;
        playVoice(line);
      }
    }
    return unlocked;
  }
  function setScene(name) {
    if (!scenes[name] || name === scene) return;
    scene = name;
    step = 0;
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
      note(name === 'bell' ? 660 : 523.25, now, .55, effects, 'sine', .13);
      note(name === 'bell' ? 990 : 783.99, now + .06, .4, effects, 'sine', .06);
    } else if (name === 'door' || name === 'wind') {
      noise(now, name === 'wind' ? 1.2 : .65, effects, 'lowpass', name === 'wind' ? 420 : 1700, .055);
    } else if (name === 'projector') {
      noise(now, .045, effects, 'bandpass', 1300, .12);
      note(145, now, .11, effects, 'square', .045, .003);
      noise(now + .14, .035, effects, 'bandpass', 1800, .085);
    } else if (name === 'static') {
      noise(now, .28, effects, 'bandpass', 3200, .09);
    } else if (name === 'lock') {
      for (const offset of [0, .13]) {
        noise(now + offset, .035, effects, 'highpass', 2600, .09);
        note(1250, now + offset, .12, effects, 'triangle', .06, .002);
        note(1870, now + offset, .08, effects, 'sine', .035, .002);
      }
    }
  }
  function stopVoice() {
    pendingVoice = null;
    for (const item of voiceNodes) {
      item.source.onended = null;
      try { item.source.stop(); } catch { /* An already-ended source needs no stop. */ }
      item.source.disconnect();
      item.filter.disconnect();
      item.envelope.disconnect();
    }
    voiceNodes.clear();
  }
  function playVoice(line) {
    stopVoice();
    if (document.hidden || settings.muted || !settings.voice ||
        !line || (line.kind !== 'narration' && line.kind !== 'speech')) return;
    if (!context || context.state !== 'running') {
      pendingVoice = line;
      return;
    }
    const count = Math.min(12, Math.max(3, Math.ceil(line.text.length / 14)));
    const isHeimscheisser = line.voice === 'heimscheisser';
    const isTonie = line.speaker?.includes('Toniebox');
    const basePitch = isHeimscheisser ? 105 : isTonie ? 190 : line.kind === 'speech' ? 240 : 165;
    for (let i = 0; i < count; i++) {
      const start = context.currentTime + .03 + i * .12;
      const source = context.createOscillator();
      const filter = context.createBiquadFilter();
      const envelope = context.createGain();
      source.type = isHeimscheisser ? 'sawtooth' : 'triangle';
      source.frequency.setValueAtTime(basePitch * (1 + ((i % 4) - 1.5) * .075), start);
      source.frequency.linearRampToValueAtTime(basePitch * (1 + ((i % 3) - 1) * .06), start + .085);
      filter.type = 'bandpass';
      filter.frequency.value = (isHeimscheisser ? 520 : isTonie ? 700 : 950) + (i % 3) * (isHeimscheisser ? 80 : 170);
      filter.Q.value = isHeimscheisser ? 2 : 1.3;
      envelope.gain.setValueAtTime(.0001, start);
      envelope.gain.exponentialRampToValueAtTime(isHeimscheisser ? .045 : .065, start + .018);
      envelope.gain.exponentialRampToValueAtTime(.0001, start + .1);
      source.connect(filter).connect(envelope).connect(voice);
      const item = { source, filter, envelope };
      voiceNodes.add(item);
      source.onended = () => { voiceNodes.delete(item); source.disconnect(); filter.disconnect(); envelope.disconnect(); };
      source.start(start);
      source.stop(start + .11);
    }
  }
  function update(key, value) {
    if (!Object.hasOwn(defaults, key)) return;
    Object.assign(settings, restoreAudioSettings({ ...settings, [key]: value }));
    if ((key === 'voice' && settings.voice === 0) || settings.muted) stopVoice();
    sync();
    save();
  }
  function setDucked(value) {
    ducked = value;
    if (context) ramp(music.gain, settings.music * (ducked ? .55 : 1), .2);
  }
  document.addEventListener('visibilitychange', () => {
    if (!context || !unlocked) return;
    if (document.hidden) { stopVoice(); stopScheduler(); context.suspend().catch(() => {}); }
    else context.resume().then(startScheduler).catch(() => {});
  });
  return { settings, unlock, setScene, playCue, playVoice, stopVoice, update, setDucked };
}
