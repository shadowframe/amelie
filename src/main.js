import './style.css';
import { icon } from './art.js';
import { makeGame } from './game.js';
import { makeHandheld } from './handheld.js';
import { makeInventoryView } from './inventory-view.js';
import { connectGamepadDialogs } from './gamepad-dialogs.js';
import { makeDialogue } from './dialogue.js';
import { makeAudio } from './audio.js';
import { dropsByWorld, items } from './items.js';
import { collectItem, discoverMagic, restoreProgress, saveProgress, toggleEquipment } from './progress.js';
import { readSaveSlot, restoreSaveSlots, saveToSlot } from './save-slots.js';
import { DEFAULT_VARIANT_ID, variants } from './variants.js';

for (const node of document.querySelectorAll('[data-icon]')) node.innerHTML = icon(node.dataset.icon);
const get = (id) => document.getElementById(id);
const storageKey = 'amelie-funkenwald-v1';
let stored;
try { stored = JSON.parse(localStorage.getItem(storageKey)); } catch { stored = null; }
const saveSlots = restoreSaveSlots(stored);
const saved = readSaveSlot(saveSlots, saveSlots.activeSlot);
let selected = variants.find((variant) => variant.id === saved?.variant) ?? variants.find((variant) => variant.id === DEFAULT_VARIANT_ID);
const levelNames = Object.freeze({ intro: 'Amelies Kinderzimmer', room: "Jan's Wohnzimmer", forest: 'Funkenwald', flurstrasse: 'Flurstraße' });
const normalizeLevel = (value) => Object.hasOwn(levelNames, value) ? value : 'forest';
let level = saved ? normalizeLevel(saved.level) : 'intro';
const progress = restoreProgress(saved);
let nearAction = null;
let notice = null;
let noticeTimer;
let game;
let storyCutsceneActive = false;
let storyFinalPending = false;
const stage = get('stage');
const spell = get('spell');
const inventory = get('inventory');
const gameMenu = get('game-menu');
const introDialogue = get('intro-dialogue');
const audio = makeAudio();
const audioToggle = get('audio-toggle');
function updateAudioControls() {
  const muted = audio.settings.muted;
  audioToggle.setAttribute('aria-pressed', String(muted));
  audioToggle.setAttribute('aria-label', muted ? 'Ton einschalten' : 'Ton stummschalten');
  audioToggle.title = muted ? 'Ton einschalten' : 'Ton stummschalten';
  audioToggle.querySelector('[data-icon]').innerHTML = icon(muted ? 'muted' : 'sound');
  for (const key of ['master', 'music', 'effects', 'voice']) {
    const input = get(`audio-${key}`);
    input.value = Math.round(audio.settings[key] * 100);
    input.nextElementSibling.textContent = `${input.value} %`;
  }
}
updateAudioControls();
for (const key of ['master', 'music', 'effects', 'voice']) {
  get(`audio-${key}`).addEventListener('input', (event) => {
    audio.update(key, Number(event.target.value) / 100);
    updateAudioControls();
  });
}
audioToggle.addEventListener('click', () => {
  audio.update('muted', !audio.settings.muted);
  updateAudioControls();
});
for (const type of ['pointerdown', 'keydown']) {
  document.addEventListener(type, () => { audio.unlock(); }, { capture: true });
}
const saveSlotsView = get('save-slots');
const saveStatus = get('save-status');
const handheld = get('handheld');
const minigame = makeHandheld(handheld);
const levelButtons = document.querySelectorAll('.level-option');
const levelDescription = get('level-description');
const forestDescription = levelDescription.textContent;
const roomDescription = "Erkunde Jan's Wohnzimmer, beobachte die Fische und entdecke, was zwischen Sofa und Aquarium funkelt.";
const flurstrasseDescription = 'Jan ist verschwunden. Untersuche seine Adresse Flurstraße 11 und öffne die zweite, hellorange Garage.';
const introDescription = 'Amelie hört ein Märchen und macht sich im Traum auf den Weg zu Jan.';
const bedroomStory = [
  { kind: 'sound', speaker: 'Toniebox · Geräusch', text: '♪ Eine sanfte Schlafliedmelodie klingt aus der Toniebox. ♪' },
  { kind: 'narration', speaker: 'Toniebox · Märchenerzählerin', text: 'Es war einmal eine Prinzessin, die in einem kleinen Schloss am Waldrand wohnte.' },
  { kind: 'sound', speaker: 'Märchen · Geräusch', text: 'Draußen rauschten die Bäume. Ein Käuzchen rief: „Huhu!“' },
  { kind: 'narration', speaker: 'Toniebox · Märchenerzählerin', text: 'Als es dunkel wurde, kuschelte sich die Prinzessin ins Bett. Sie dachte an ihren Freund.', camera: 'bedroom-approach' },
  { kind: 'speech', speaker: 'Prinzessin · leise', text: 'Morgen besuche ich ihn. Das wird ein schönes Abenteuer.' },
  { kind: 'sound', speaker: 'Toniebox · leiser werdend', text: '♪ Die Musik wird leiser. Ein sanftes Knacken, dann nur noch das Summen der Toniebox. ♪' },
  { kind: 'narration', speaker: 'Toniebox · Märchenerzählerin', text: 'Die kleine Amelie lag in ihrem Bett. Die Märchenstimme klang weit weg ...', camera: 'bedroom-close' },
  { kind: 'thought', speaker: 'Amelie · Gedanke', text: 'Ich könnte Jan ja mal besuchen ...' },
];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const trainStory = [
  { kind: 'narration', speaker: 'Erzählerin', text: 'Amelie wartet am Bahnsteig auf ihren Zug.', camera: 'platform', holdMs: reduceMotion ? 0 : 1600, autoAfter: 2000 },
  { kind: 'sound', speaker: 'Amelie · hört etwas', text: '♪ Ein leises Rattern wird lauter. Der Zug fährt ins Gleis ein. ♪', camera: 'trainArrival', beat: 'train-arriving', holdMs: reduceMotion ? 0 : 4300, autoAfter: 4500 },
];
const trainCarStory = [
  { kind: 'sound', speaker: 'Im Zug · Geräusch', text: '♪ Der Zug rattert leise. Amelie schaut aus dem Fenster, während die Landschaft vorbeizieht. ♪', camera: 'carWindow', holdMs: reduceMotion ? 0 : 5500, autoAfter: 5700 },
];
const trainDestinationStory = [
  { kind: 'sound', speaker: 'Amelie · hört etwas', text: '♪ Der Zug wird langsamer und fährt am Bahnsteig ein. ♪', camera: 'destinationArrival', beat: 'train-arriving', holdMs: reduceMotion ? 0 : 4300, autoAfter: 4500 },
  { kind: 'narration', speaker: 'Erzählerin', text: 'Zirndorf Kneippallee. Der Zug hält, und die Türen öffnen sich.', beat: 'train-doors-open', holdMs: reduceMotion ? 0 : 1300, autoAfter: 1500 },
  { kind: 'narration', speaker: 'Erzählerin', text: 'Amelie steigt aus und steht auf dem Bahnsteig.', beat: 'train-exit', holdMs: reduceMotion ? 0 : 2900, autoAfter: 3100 },
];
const busStopStory = [
  { kind: 'narration', speaker: 'Erzählerin', text: 'Amelie überquerte die Straße und ging in die Tankstelle.', camera: 'stationwalk', beat: 'station-entry', holdMs: reduceMotion ? 0 : 5900 },
  { kind: 'sound', speaker: 'Tankstelle · Geräusch', text: '♪ Die Türglocke klang. Papier raschelte. ♪', camera: 'storefront', beat: 'chocolate', holdMs: reduceMotion ? 0 : 1100 },
  { kind: 'narration', speaker: 'Erzählerin', text: 'Mit einem Schokoriegel kam Amelie wieder heraus.', camera: 'stationwalk', beat: 'station-exit', holdMs: reduceMotion ? 0 : 5900 },
  { kind: 'narration', speaker: 'Erzählerin', text: 'An der Haltestelle wartete Amelie auf den Bus.', camera: 'wide' },
  { kind: 'sound', speaker: 'Bushaltestelle · Geräusch', text: '♪ Der Abendwind strich leise über die Haltestelle. ♪', camera: 'shelter', holdMs: reduceMotion ? 0 : 2200 },
  { kind: 'sound', speaker: 'Amelie · hört etwas', text: '♪ In der Ferne brummte ein Bus. Das Motorengeräusch kam näher. ♪', camera: 'busarrival', beat: 'bus-arriving', holdMs: reduceMotion ? 0 : 3300 },
  { kind: 'narration', speaker: 'Erzählerin', text: 'Der Bus hielt. Zischend öffneten sich die Türen.', camera: 'bus', beat: 'doors-open', holdMs: reduceMotion ? 0 : 1300 },
  { kind: 'narration', speaker: 'Erzählerin', text: 'Amelie stieg ein.', camera: 'boarding', beat: 'boarding', holdMs: reduceMotion ? 0 : 1600 },
  { kind: 'sound', speaker: 'Bus · Türen', text: '♪ Pschh — die Türen schlossen sich. Der Bus fuhr los. ♪', camera: 'bus', beat: 'doors-closing', holdMs: reduceMotion ? 0 : 3500 },
];
let introTransitioning = false;
let trainAdvanceTimer;
let introTransitionTimer;
const introFlow = makeDialogue(introDialogue, finishIntro);
const bag = makeInventoryView(inventory, progress, (id) => {
  if (!toggleEquipment(progress, id)) return;
  game?.equip(progress.equipped);
  save();
  notice = null;
  refreshQuest();
});

function refreshSaveSlots() {
  for (const row of gameMenu.querySelectorAll('.save-slot')) {
    const index = Number(row.dataset.saveSlot);
    const entry = saveSlots.slots[index];
    const savedGame = entry?.save;
    row.classList.toggle('active', index === saveSlots.activeSlot);
    row.querySelector('[data-slot-active]').hidden = index !== saveSlots.activeSlot;
    row.querySelector('[data-save-action="load"]').disabled = !savedGame;
    row.querySelector('[data-save-action="save"]').textContent = index === saveSlots.activeSlot ? 'Jetzt speichern' : 'Speichern';
    if (!savedGame) {
      row.querySelector('[data-slot-summary]').textContent = 'Noch kein Spielstand';
      continue;
    }
    const scene = levelNames[savedGame.level] ?? 'Funkenwald';
    const finds = Array.isArray(savedGame.items) ? savedGame.items.length : 0;
    const savedAt = Number.isFinite(entry.savedAt)
      ? new Date(entry.savedAt).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })
      : 'älterer Spielstand';
    row.querySelector('[data-slot-summary]').textContent = `${scene} · ${finds} Fundstücke · ${savedAt}`;
  }
}

function save(slotIndex = saveSlots.activeSlot) {
  const savedGame = { ...saveProgress(progress, selected.id), level };
  if (!saveToSlot(saveSlots, slotIndex, savedGame)) return;
  try { localStorage.setItem(storageKey, JSON.stringify(saveSlots)); } catch { /* Play remains available when storage is disabled. */ }
  refreshSaveSlots();
}
function refreshQuest() {
  const { discovered, equipped } = progress;
  const intro = level === 'intro';
  const indoor = level === 'room';
  const street = level === 'flurstrasse';
  const canCast = equipped.hand === 'firstWand';
  const playingNearby = nearAction === 'handheld';
  const garageNearby = street && nearAction === 'garage';
  const motorcycleNearby = street && (nearAction === 'motorcycle' || nearAction === 'motorcycle-mounted');
  const motorcycleMounted = nearAction === 'motorcycle-mounted';
  const storyActions = { sensor: 'Wand-Sensor untersuchen', laptop: 'Laptop nehmen', dock: 'Laptop anschließen', door: 'Wohnungstür untersuchen' };
  const action = intro ? 'Abendgeschichte anhören' : indoor
    ? playingNearby ? 'Tetris auf dem Game Boy spielen' : nearAction === 'aquarium' ? 'Aquarium beobachten' : storyActions[nearAction] ?? "In Jan's Wohnzimmer interagieren"
    : street ? garageNearby ? 'Garage 2 öffnen oder schließen' : motorcycleNearby ? motorcycleMounted ? 'Vom Motorrad absteigen' : 'Ducati Desert X besteigen' : 'Flurstraße erkunden' : discovered ? 'Einen Funken zaubern' : 'Den Runenstein untersuchen';
  const title = intro ? 'GUTE NACHT, AMELIE' : indoor ? "JAN'S WOHNZIMMER" : street ? garageNearby ? 'GARAGE 2' : motorcycleNearby ? 'DUCATI DESERT X' : 'FLURSTRASSE' : discovered ? 'MAGIE ENTDECKT' : 'DEIN ERSTES ABENTEUER';
  const roomGoal = progress.story.cutsceneCompleted
    ? 'Finde heraus, wo Jan ist.'
    : progress.story.hasLaptop
      ? 'Schließe Jans Laptop auf dem Couchtisch an.'
      : 'Finde Jans Laptop und schließe ihn auf dem Couchtisch an.';
  const goal = get('room-quest-goal');
  goal.hidden = !indoor || storyCutsceneActive;
  goal.textContent = roomGoal;
  const text = intro ? 'Die Toniebox erzählt ein Märchen.' : indoor
    ? (playingNearby ? 'Spiele Tetris am Game Boy mit E.' : nearAction === 'aquarium' ? 'Beobachte die Fische mit E.'
      : storyActions[nearAction] ? `${storyActions[nearAction]} mit E.` : roomGoal)
    : street ? garageNearby ? 'E: die hellorange zweite Garage öffnen oder schließen.' : motorcycleNearby ? motorcycleMounted ? 'E: vom Motorrad absteigen.' : 'E: auf die Ducati Desert X steigen.' : 'Finde Jans Haus, Flurstraße 11, und untersuche die zweite Garage.'
      : !discovered
        ? (nearAction ? 'Untersuche den Stein mit E.' : 'Finde den leuchtenden Stein.')
        : (canCast ? 'Leertaste: einen Funken zaubern.' : 'Lege den Haselstab im Inventar an.');
  get('quest-label').textContent = notice?.title ?? title;
  get('quest-text').textContent = notice?.text ?? text;
  spell.hidden = intro || (street && !garageNearby && !motorcycleNearby);
  spell.title = action;
  spell.setAttribute('aria-label', action);
  spell.dataset.ready = String(!intro && (street ? garageNearby || motorcycleNearby : indoor ? Boolean(nearAction) : discovered ? canCast : Boolean(nearAction)));
  spell.querySelector('kbd').textContent = !indoor && !street && discovered ? '␣' : 'E';
  const actionIcon = spell.querySelector('[data-icon]');
  const iconName = intro ? 'spark' : indoor ? playingNearby ? 'gamepad' : nearAction === 'aquarium' ? 'fish' : 'pointer' : street ? 'pointer' : 'wand';
  if (actionIcon.dataset.icon !== iconName) {
    actionIcon.dataset.icon = iconName;
    actionIcon.innerHTML = icon(iconName);
  }
}
function showNotice(text, title) {
  clearTimeout(noticeTimer);
  notice = { text, title };
  refreshQuest();
  noticeTimer = setTimeout(() => { notice = null; refreshQuest(); }, 2900);
}
function activeDrops() {
  if (level === 'intro' || level === 'flurstrasse') return [];
  return dropsByWorld[level === 'room' ? 'room' : selected.id];
}
function refreshFinds() {
  const drops = activeDrops();
  const found = drops.filter(({ id }) => progress.owned.has(id)).length;
  get('loot-count').textContent = `${found} / ${drops.length} Funde`;
  bag.updateCount();
}
function selectLevel() {
  nearAction = null;
  notice = null;
  const intro = level === 'intro';
  const indoor = level === 'room';
  const street = level === 'flurstrasse';
  audio.setScene(intro ? 'bedroom' : indoor ? 'room' : 'forest');
  audio.setDucked(intro);
  stage.classList.toggle('intro-active', intro);
  get('location-name').textContent = intro ? 'Amelies Kinderzimmer' : indoor ? "Jan's Wohnzimmer" : street ? 'Flurstraße' : selected.location;
  get('caption-name').textContent = intro ? 'Abendgeschichte' : indoor ? 'Bei Jan' : street ? 'Flurstraße' : selected.short;
  get('level-name').textContent = intro ? 'ABENDGESCHICHTE' : indoor ? "JAN'S WOHNZIMMER" : street ? 'FLURSTRASSE' : 'FUNKENWALD';
  get('caption-tip').hidden = intro || street;
  levelDescription.textContent = intro ? introDescription : indoor ? roomDescription : street ? flurstrasseDescription : forestDescription;
  for (const button of levelButtons) button.setAttribute('aria-pressed', String(button.dataset.level === level));
  game?.select(selected, progress.equipped, activeDrops().filter(({ id }) => !progress.owned.has(id)), level);
  if (indoor) game?.setRoomStory(progress.story);
  refreshFinds();
  refreshQuest();
  save();
  if (indoor) queueMicrotask(maybeStartRoomIntro);
}
function finishIntro() {
  audio.stopVoice();
  clearTimeout(trainAdvanceTimer);
  clearTimeout(introTransitionTimer);
  if (level !== 'intro') return;
  introTransitioning = false;
  stage.classList.remove('dream-warping');
  level = 'room';
  selectLevel();
  game?.resume();
}
function fadeToGame() {
  if (level !== 'intro') return;
  audio.stopVoice();
  introTransitioning = true;
  stage.classList.add('intro-fading');
  introTransitionTimer = setTimeout(() => {
    if (level !== 'intro') return;
    finishIntro();
    requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove('intro-fading')));
  }, reduceMotion ? 50 : 750);
}
function showTrainLine(line) {
  clearTimeout(trainAdvanceTimer);
  audio.playVoice(line);
  if (line.camera) game?.setIntroCamera(line.camera);
  if (line.beat) game?.setIntroBeat(line.beat);
  if (line.beat === 'train-arriving') audio.playCue('wind');
  if (line.beat === 'train-doors-open') audio.playCue('door');
  trainAdvanceTimer = setTimeout(() => introFlow.advance(), reduceMotion ? 600 : line.autoAfter);
}
function enterTrainScene({ scene, location, title, description, story, heading, nextLabel, onComplete }) {
  audio.stopVoice();
  if (level !== 'intro') return;
  introTransitioning = true;
  stage.classList.add('intro-fading');
  introTransitionTimer = setTimeout(() => {
    if (level !== 'intro') return;
    game?.setIntroScene(scene);
    get('location-name').textContent = location;
    get('caption-name').textContent = 'Auf dem Weg zu Jan';
    get('level-name').textContent = title;
    levelDescription.textContent = description;
    introTransitioning = false;
    stage.classList.remove('intro-fading');
    introFlow.start(story, { onComplete, onSkip: finishIntro, onLine: showTrainLine, heading, nextLabel, scene });
  }, reduceMotion ? 50 : 750);
}
function enterTrainStation() {
  enterTrainScene({
    scene: 'train-station', location: 'Am Bahnsteig', title: 'BAHNSTEIG',
    description: 'Amelie wartet am Gleis. Gleich fährt ihr Zug ein.',
    story: trainStory, heading: 'AM BAHNSTEIG', nextLabel: 'In den Zug', onComplete: enterTrainCar,
  });
}
function enterTrainCar() {
  enterTrainScene({
    scene: 'train-car', location: 'Im Zug', title: 'ZUGFAHRT',
    description: 'Amelie fährt durch die Landschaft und schaut aus dem Fenster.',
    story: trainCarStory, heading: 'UNTERWEGS IM ZUG', nextLabel: 'Zur Ankunft', onComplete: enterTrainDestination,
  });
}
function enterTrainDestination() {
  enterTrainScene({
    scene: 'train-destination', location: 'Zirndorf Kneippallee', title: 'ANKUNFT',
    description: 'Amelie kommt in Zirndorf Kneippallee an und steigt aus.',
    story: trainDestinationStory, heading: 'ZIRNDORF KNEIPPALLEE', nextLabel: 'Abenteuer beginnen', onComplete: fadeToGame,
  });
}
function showRoomDialogue(text, speaker = 'Amelie', onComplete = () => {}, required = false) {
  const skip = introDialogue.querySelector('[data-dialogue-skip]');
  const hint = introDialogue.querySelector('.dialogue-hint');
  const previousHint = hint.innerHTML;
  hint.innerHTML = required
    ? '<kbd>Enter</kbd> / <kbd>E</kbd> / <kbd>A / ×</kbd> oder Klick zum Bestätigen'
    : '<kbd>Enter</kbd> / <kbd>E</kbd> / <kbd>A / ×</kbd> weiter · <kbd>Esc</kbd> / <kbd>B / ○</kbd> überspringen';
  skip.hidden = required;
  skip.disabled = required;
  const finish = () => {
    skip.hidden = false;
    skip.disabled = false;
    hint.innerHTML = previousHint;
    audio.stopVoice();
    if (!storyCutsceneActive) audio.setDucked(false);
    onComplete();
  };
  audio.setDucked(true);
  introFlow.start([{ kind: 'speech', speaker, text, voice: speaker === 'Heimscheisser' ? 'heimscheisser' : undefined }], {
    onComplete: finish,
    onSkip: finish,
    onLine: (line) => audio.playVoice(line),
    heading: "JAN'S WOHNZIMMER",
    scene: 'room-story',
    nextLabel: 'Weiter',
  });
}
function maybeStartRoomIntro() {
  if (level !== 'room' || progress.story.introduced || introFlow.open || gameMenu.open || inventory.open || storyCutsceneActive) return;
  showRoomDialogue('Onkel Jan? Bist du hier? ... Komisch, die Wohnungstür war nur angelehnt. Alles fühlt sich so schwer an.', 'Amelie', () => {
    progress.story.introduced = true;
    save();
    refreshQuest();
  });
}
function beginRoomCutscene() {
  if (!game || storyCutsceneActive || !progress.story.hasLaptop || progress.story.cutsceneCompleted) return;
  storyCutsceneActive = true;
  stage.classList.add('story-cutscene');
  refreshQuest();
  audio.setDucked(true);
  const subtitles = get('story-subtitles');
  game.startRoomCutscene({
    onCue: (cue) => audio.playCue(cue),
    onLine: (line) => {
      subtitles.hidden = !line;
      if (!line) { audio.stopVoice(); return; }
      subtitles.dataset.voice = line.voice ?? '';
      get('story-speaker').textContent = line.speaker;
      get('story-text').textContent = line.text;
      audio.playVoice(line);
    },
    onFinal: () => {
      subtitles.hidden = true;
      audio.stopVoice();
      storyFinalPending = true;
      showRoomDialogue('Hallo, Amelie. Schön, dass du da bist. Jan hat gesagt, du hilfst gerne beim Aufräumen.', 'Heimscheisser', () => {
        storyFinalPending = false;
        progress.story.cutsceneCompleted = true;
        save();
        game.finishRoomCutscene(() => {
          storyCutsceneActive = false;
          stage.classList.remove('story-cutscene');
          game.setRoomStory(progress.story);
          audio.setDucked(false);
          refreshQuest();
        });
      }, true);
    },
  });
}
function useStoryAction(id) {
  if (level !== 'room' || storyCutsceneActive || introFlow.open) return;
  if (id === 'sensor') {
    game.focusRoomSensor();
    showRoomDialogue('Ein Smart-Home-Hub. Auf dem Aufkleber steht: „Projekt HEIMSCHEISSER v2.4 – Lokale Haussteuerung“.');
  } else if (id === 'laptop' && !progress.story.hasLaptop) {
    if (!collectItem(progress, 'janLaptop')) return;
    game.setRoomStory(progress.story);
    audio.playCue('pickup');
    save();
    bag.updateCount();
    refreshQuest();
    showRoomDialogue('Da ist Jans Laptop! Aber der Akku ist komplett leer. Ich sollte ihn auf dem Couchtisch an das Ladekabel anschließen.');
  } else if (id === 'dock') {
    beginRoomCutscene();
  } else if (id === 'door' && progress.story.cutsceneCompleted) {
    showRoomDialogue('Die Tür ist elektronisch verriegelt. Das rote Licht an der Wand beobachtet mich.');
  }
}
function showBedroomLine(line) {
  audio.playVoice(line);
  if (line.camera) game?.setIntroCamera(line.camera);
}
function showBusStopLine(line) {
  audio.playVoice(line);
  if (line.camera) game?.setIntroCamera(line.camera);
  if (line.beat) game?.setIntroBeat(line.beat);
  if (line.beat === 'chocolate') audio.playCue('bell');
  if (line.beat === 'doors-open' || line.beat === 'doors-closing') audio.playCue('door');
  if (line.camera === 'shelter') audio.playCue('wind');
}
function enterBusStop() {
  audio.stopVoice();
  if (level !== 'intro') return;
  introTransitioning = true;
  stage.classList.add('dream-warping');
  const duration = reduceMotion ? 250 : 1180;
  setTimeout(() => {
    if (level !== 'intro') return;
    game?.setIntroScene('bus-stop');
    audio.setScene('bus');
    audio.setDucked(true);
    get('location-name').textContent = 'Bushaltestelle';
    get('caption-name').textContent = 'Unterwegs zu Jan';
    get('level-name').textContent = 'BUSFAHRT';
    levelDescription.textContent = 'Amelie holt sich einen Schokoriegel in der Tankstelle und wartet dann auf den Bus.';
    stage.classList.remove('dream-warping');
    introTransitioning = false;
    introFlow.start(busStopStory, {
      onComplete: enterTrainStation,
      onSkip: finishIntro,
      onLine: showBusStopLine,
      nextLabel: 'Zum Bahnsteig',
      heading: 'UNTERWEGS ZUM BUS',
      scene: 'bus-stop',
    });
  }, duration);
}
function beginIntro() {
  if (level !== 'intro') return;
  introTransitioning = false;
  stage.classList.remove('dream-warping');
  introFlow.start(bedroomStory, {
    onComplete: enterBusStop,
    onSkip: finishIntro,
    onLine: showBedroomLine,
    nextLabel: 'Zur Bushaltestelle',
    heading: 'ABENDGESCHICHTE AUS DER TONIEBOX',
    scene: 'bedroom',
  });
}
function loadSaveSlot(index) {
  const savedGame = readSaveSlot(saveSlots, index);
  if (!savedGame) return false;
  saveSlots.activeSlot = index;
  const restored = restoreProgress(savedGame);
  progress.discovered = restored.discovered;
  progress.owned.clear();
  for (const id of restored.owned) progress.owned.add(id);
  Object.assign(progress.equipped, restored.equipped);
  Object.assign(progress.story, restored.story);
  selected = variants.find((variant) => variant.id === savedGame.variant) ?? variants.find((variant) => variant.id === DEFAULT_VARIANT_ID);
  level = normalizeLevel(savedGame.level);
  selectLevel();
  if (level === 'intro') {
    if (gameMenu.open) gameMenu.close();
    beginIntro();
  }
  return true;
}
for (const button of levelButtons) button.addEventListener('click', () => {
  if (level === button.dataset.level) return;
  level = button.dataset.level;
  selectLevel();
});
try {
  game = makeGame(get('viewport'), get('loot-labels'), {
    handheldButton: get('tabletop-game-boy'),
    cameraToggleButton: get('camera-toggle'),
    onNearbyAction: (near) => { nearAction = near; refreshQuest(); },
    onHandheld: openHandheld,
    onStoryAction: useStoryAction,
    onPickup: (id) => {
      if (!collectItem(progress, id)) return;
      audio.playCue('pickup');
      save();
      refreshFinds();
      showNotice(`${items[id].name} eingesammelt.`, 'NEU IM RUCKSACK');
    },
  });
} catch (error) {
  if (!String(error.message).includes('WebGL')) throw error;
  get('render-error').hidden = false;
  spell.disabled = true;
}
selectLevel();
if (level === 'intro') beginIntro();

function openHandheld() {
  if (storyCutsceneActive || introFlow.open) return;
  game.pause();
  notice = null;
  refreshQuest();
  minigame.open();
}
handheld.addEventListener('close', () => game?.resume());
function useWorldAction() {
  if (!game || storyCutsceneActive || introFlow.open) return;
  if (level === 'flurstrasse') {
    if (nearAction === 'motorcycle' || nearAction === 'motorcycle-mounted') {
      const mounted = game.toggleFlurstrasseMotorcycle();
      showNotice(mounted ? 'Amelie sitzt auf der Ducati Desert X.' : 'Amelie steigt von der Ducati Desert X ab.', 'DUCATI DESERT X');
      return;
    }
    if (nearAction !== 'garage') {
      showNotice('Geh zur Garage oder zur Ducati Desert X.', 'FLURSTRASSE 11');
      return;
    }
    const opened = game.toggleFlurstrasseGarage();
    showNotice(opened ? 'Das hellorange Rolltor fährt nach oben.' : 'Das Rolltor schließt sich.', opened ? 'GARAGE 2 · OFFEN' : 'GARAGE 2');
    return;
  }
  if (level === 'room') {
    if (['sensor', 'laptop', 'dock', 'door'].includes(nearAction)) { useStoryAction(nearAction); return; }
    if (nearAction === 'handheld') { openHandheld(); return; }
    if (nearAction !== 'aquarium') { showNotice('Geh zum Game Boy oder zum Aquarium.'); return; }
    game.inspectAquarium();
    showNotice('Die Fische ziehen einen Kreis.', 'AM AQUARIUM');
    return;
  }
  if (!progress.discovered) {
    if (!nearAction) { showNotice('Geh näher an den leuchtenden Stein.'); return; }
    discoverMagic(progress);
    save();
    bag.updateCount();
    game.cast(true);
    showNotice('Ein Funke! Der Haselstab liegt im Inventar.');
    return;
  }
  castSpell();
}
function castSpell() {
  if (level === 'flurstrasse') return;
  if (progress.equipped.hand !== 'firstWand') { showNotice('Lege zuerst den Haselstab an.'); return; }
  game?.cast(false);
}
spell.addEventListener('click', useWorldAction);
function openInventory() {
  if (introFlow.open || introTransitioning || storyCutsceneActive) return;
  game?.pause();
  bag.open(selected.outfit);
}
function openMenu() {
  if (handheld.open || inventory.open || introFlow.open || introTransitioning || storyCutsceneActive) return;
  if (gameMenu.open) { gameMenu.close(); return; }
  game?.pause();
  gameMenu.showModal();
  gameMenu.querySelector('.level-option[aria-pressed="true"]')?.focus({ preventScroll: true });
}
get('inventory-open').addEventListener('click', openInventory);
get('menu-open').addEventListener('click', openMenu);
saveSlotsView.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-save-action]');
  if (!button) return;
  const index = Number(button.dataset.slotIndex);
  if (button.dataset.saveAction === 'load') {
    if (loadSaveSlot(index)) saveStatus.textContent = `Speicherplatz ${index + 1} geladen.`;
    return;
  }
  save(index);
  saveStatus.textContent = `Speicherplatz ${index + 1} gespeichert und aktiv.`;
});
const restartButton = get('restart-game');
const restartConfirmation = get('restart-confirmation');
const restartCancel = get('restart-cancel');
const restartConfirm = get('restart-confirm');
function hideRestartConfirmation() {
  restartConfirmation.hidden = true;
  restartButton.hidden = false;
}
restartButton.addEventListener('click', () => {
  restartButton.hidden = true;
  restartConfirmation.hidden = false;
  restartCancel.focus({ preventScroll: true });
});
restartCancel.addEventListener('click', () => {
  hideRestartConfirmation();
  restartButton.focus({ preventScroll: true });
});
restartConfirm.addEventListener('click', () => {
  progress.discovered = false;
  progress.owned.clear();
  for (const slot of Object.keys(progress.equipped)) progress.equipped[slot] = null;
  Object.assign(progress.story, { introduced: false, hasLaptop: false, cutsceneCompleted: false });
  selected = variants.find((variant) => variant.id === DEFAULT_VARIANT_ID);
  level = 'intro';
  selectLevel();
  saveStatus.textContent = `Neues Spiel gestartet in Speicherplatz ${saveSlots.activeSlot + 1}.`;
  gameMenu.close();
  beginIntro();
});
inventory.addEventListener('close', () => game?.resume());
gameMenu.addEventListener('close', () => {
  hideRestartConfirmation();
  game?.resume();
  queueMicrotask(maybeStartRoomIntro);
});
connectGamepadDialogs({
  inventory,
  menu: gameMenu,
  intro: introDialogue,
  hint: get('inventory-gamepad-hint'),
  onMenu: openMenu,
  isBlocked: () => handheld.open || (storyCutsceneActive && !introFlow.open),
  onInteract: () => { audio.unlock(); },
});
document.addEventListener('keydown', (event) => {
  if (handheld.open || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
  if (introTransitioning) {
    if (event.code === 'Escape') {
      event.preventDefault();
      stage.classList.remove('intro-fading');
      finishIntro();
    }
    return;
  }
  if (introFlow.open) {
    if (event.code === 'KeyE' && introDialogue.dataset.scene === 'room-story') { event.preventDefault(); introFlow.advance(); }
    if (event.code === 'Escape' && !storyFinalPending) { event.preventDefault(); introFlow.skip(); }
    return;
  }
  if (storyCutsceneActive) return;
  const target = event.target;
  if (target.isContentEditable || target.matches?.('input, textarea, select')) return;
  if (event.code === 'KeyM') {
    event.preventDefault();
    if (!inventory.open) openMenu();
    return;
  }
  if (event.code === 'KeyI') {
    event.preventDefault();
    if (!gameMenu.open) {
      if (inventory.open) inventory.close();
      else openInventory();
    }
    return;
  }
  if (inventory.open || gameMenu.open) return;
  if (event.code === 'KeyE' && (level === 'room' || level === 'flurstrasse' || !progress.discovered)) {
    event.preventDefault();
    useWorldAction();
  } else if (event.code === 'Space' && progress.discovered && !target.matches?.('button, a')) {
    event.preventDefault();
    castSpell();
  }
});

const fullscreen = get('fullscreen');
function refreshFullscreen() {
  const full = document.fullscreenElement === stage || stage.classList.contains('expanded');
  fullscreen.innerHTML = `<span data-icon="${full ? 'collapse' : 'expand'}">${icon(full ? 'collapse' : 'expand')}</span>`;
  fullscreen.title = full ? 'Vollbild verlassen' : 'Vollbild';
  fullscreen.setAttribute('aria-label', fullscreen.title);
}
fullscreen.addEventListener('click', async () => {
  if (stage.classList.contains('expanded')) stage.classList.remove('expanded');
  else if (document.fullscreenElement === stage) await document.exitFullscreen();
  else {
    try { await stage.requestFullscreen(); } catch { stage.classList.add('expanded'); }
  }
  refreshFullscreen();
});
document.addEventListener('fullscreenchange', refreshFullscreen);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !inventory.open && !gameMenu.open && !handheld.open && stage.classList.contains('expanded')) {
    stage.classList.remove('expanded');
    refreshFullscreen();
  }
});
