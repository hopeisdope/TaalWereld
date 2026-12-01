import { known } from '../lang/curriculum';
import { buildRound, counts, maxPlayableStep, STEP_KIND, type BdTask, type Step } from '../lang/generate';
import { KEYWORDS } from '../lang/lexicon';
import { ADAPTIVE_RULES, anchorMode, effectiveStep, localDay, recordFirstAttempt } from '../state/bd';
import { dailyDue, INITIAL_PROGRESS, parseProgress, parseSettings, rememberAnswer, starsFor, type Progress, type Settings } from '../state/settings';
import { deleteRecording, listRecordings } from '../storage/recordings';
import { type Storage } from '../storage/storage';
import { playKlankOrKeyword } from './klank';
import { goToPortal } from './portal';
import { bedRoundScreen } from './screens/bed';
import { mapScreen } from './screens/map';
import { parentScreen } from './screens/parent';
import { openParentGate } from './screens/parentGate';
import { resultScreen } from './screens/result';
import { startScreen } from './screens/start';
import type { Screen } from './screens/types';
import { setSoundEnabled, type SoundName } from './sound';
import { setSpeechEnabled, speak } from './speech';

/** Soort voorbeeld per stap (stap 1 en 2 zijn allebei zoeken, maar met een andere letter). */
function demoKey(step: Step): string {
  return step === 1 ? 'hunt-d' : step === 2 ? 'hunt-b' : STEP_KIND[step];
}

/** Schermnavigatie: start → kaart → ronde in het bed → eindscherm → kaart; ouders via de start. */
export function startApp(ui: HTMLElement, storage: Storage, rng: () => number = Math.random, sound?: (kind: SoundName) => void, now: () => Date = () => new Date()): void {
  const saved = storage.load();
  let settings: Settings = parseSettings(saved?.settings);
  let progress: Progress = parseProgress(saved?.progress);
  let recordings: string[] = [];
  let current: Screen | null = null;
  void listRecordings().then((ids) => (recordings = ids));

  const today = () => localDay(now());
  const knownNow = () => known(settings.curriculum);
  const maxStep = () => maxPlayableStep(knownNow(), settings.approvedPictures);
  const playedStep = () => effectiveStep(progress.bd, maxStep(), today());

  const applySound = () => {
    setSpeechEnabled(settings.sound);
    setSoundEnabled(settings.sound);
  };
  applySound();

  function show(screen: Screen): void {
    current?.destroy?.();
    current = screen;
    ui.replaceChildren(screen.el);
    ui.scrollTo?.(0, 0);
  }

  function save(): void {
    storage.save({ progress: { ...progress }, settings: { ...settings }, updatedAt: now().toISOString() });
  }

  const toggleSound = () => {
    settings = { ...settings, sound: !settings.sound };
    applySound();
    save();
    return settings.sound;
  };

  const leaveToPortal = () => {
    save();
    current?.destroy?.();
    goToPortal();
  };

  /** Klanksignaal: opname van de klank, anders het kernwoord (nooit de letternaam). */
  const signal = (task: BdTask) => {
    if (task.kind === 'hunt') void playKlankOrKeyword(task.target, KEYWORDS[task.target]);
    else if (task.kind === 'hear') speak(task.word);
  };


  /** ▶ op het startscherm: de eerste keer van de dag meteen een rondje in het bed. */
  const play = () => (dailyDue(settings, today()) && playedStep() > 0 ? goBed() : goMap());
  const goStart = () => show(startScreen(settings.sound, play, toggleSound, () => openParentGate(ui, rng, goParents), leaveToPortal));
  const goMap = () => show(mapScreen(progress.bricks, playedStep() > 0, goBed, goStart, leaveToPortal));

  const goBed = () => {
    const step = playedStep();
    if (step === 0) return goMap(); // met de ingestelde letters valt er (nog) niets te spelen
    const key = demoKey(step);
    const demo = !settings.seenDemos.includes(key);
    const tasks = buildRound(step, ADAPTIVE_RULES.roundSize + (demo ? 2 : 0), {
      known: knownNow(),
      rng,
      previousKeys: progress.lastKeys,
      previousSides: progress.lastSides,
      previousWords: progress.lastWords,
      approvedPictures: settings.approvedPictures,
      leadIn: demo ? 2 : 0,
      withTrace: true,
    });
    let stars: 1 | 2 | 3 = 1;
    show(
      bedRoundScreen({
        step,
        tasks,
        demo,
        anchor: () => anchorMode(progress.bd, step),
        signal,
        afterSolved: (task) => {
          if (counts(task)) progress = rememberAnswer(progress, task);
          // Lezen: het woord pas ná het antwoord laten horen, als bevestiging.
          if (task.kind === 'read') speak(task.word);
          save();
        },
        traceDemo: !settings.seenDemos.includes('trace'),
        onTraceDemoSeen: () => {
          if (!settings.seenDemos.includes('trace')) settings = { ...settings, seenDemos: [...settings.seenDemos, 'trace'] };
          save();
        },
        onDemoSeen: () => {
          if (!settings.seenDemos.includes(key)) settings = { ...settings, seenDemos: [...settings.seenDemos, key] };
          save();
        },
        onTaskDone: (_task, ok) => {
          progress = { ...progress, bd: recordFirstAttempt(progress.bd, ok, step, today()) };
          save();
        },
        onRoundDone: (mistakes) => {
          stars = starsFor(mistakes);
          progress = { ...progress, bricks: progress.bricks + 1 };
          // Elke afgemaakte ronde telt als het rondje van vandaag (ook via de kaart).
          settings = { ...settings, lastDaily: today() };
          save();
        },
        onFinish: () => show(resultScreen(stars, progress.bricks, goMap)),
        onQuit: () => {
          save();
          goMap();
        },
        sound: (name) => sound?.(name),
      }),
    );
  };

  const refreshRecordings = async () => {
    recordings = await listRecordings();
    goParents();
  };

  function goParents(): void {
    const step = playedStep();
    show(
      parentScreen(
        {
          status: storage.status(),
          curriculum: settings.curriculum,
          curriculumChosen: settings.curriculumChosen,
          bd: progress.bd,
          playedStep: step,
          maxStep: maxStep(),
          anchor: anchorMode(progress.bd, step || 1),
          approvedPictures: settings.approvedPictures,
          dailyRound: settings.dailyRound,
          recordings,
        },
        {
          setCurriculum: (curriculum) => {
            settings = { ...settings, curriculum, curriculumChosen: true };
            save();
            goParents();
          },
          lockStep: (locked) => {
            const bd = { ...progress.bd };
            delete bd.locked;
            progress = { ...progress, bd: locked ? { ...bd, locked } : bd };
            save();
            goParents();
          },
          setDailyRound: (on) => {
            settings = { ...settings, dailyRound: on };
            save();
          },
          approvePicture: (word, on) => {
            const others = settings.approvedPictures.filter((w) => w !== word);
            settings = { ...settings, approvedPictures: on ? [...others, word] : others };
            save();
          },
          recordingsChanged: () => void refreshRecordings(),
          deleteRecording: (id) => void deleteRecording(id).then(refreshRecordings),
          reset: () => {
            // Voortgang weg; instellingen (editie, thema, geluid, plaatjes) en opnames blijven.
            progress = INITIAL_PROGRESS;
            settings = { ...settings, seenDemos: [] }; // opnieuw beginnen = weer met voorbeelden
            storage.clear();
            save();
            goStart();
          },
          close: goStart,
        },
      ),
    );
  }

  goStart();
}
