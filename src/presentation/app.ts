import { type Storage } from '../storage/storage';
import { goToPortal } from './portal';
import { mapScreen } from './screens/map';
import { parentScreen } from './screens/parent';
import { openParentGate } from './screens/parentGate';
import { startScreen } from './screens/start';
import type { Screen } from './screens/types';
import { setSoundEnabled, type SoundName } from './sound';
import { setSpeechEnabled } from './speech';

interface Settings {
  sound: boolean;
}

function parseSettings(raw: unknown): Settings {
  const d = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return { sound: d.sound !== false };
}

/** Schermnavigatie: start → kaart; ouders via de start. */
export function startApp(ui: HTMLElement, storage: Storage, rng: () => number = Math.random, _sound?: (kind: SoundName) => void): void {
  const saved = storage.load();
  let settings = parseSettings(saved?.settings);
  let current: Screen | null = null;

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
    storage.save({ progress: {}, settings: { ...settings }, updatedAt: new Date().toISOString() });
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

  const goStart = () => show(startScreen(settings.sound, goMap, toggleSound, () => openParentGate(ui, rng, goParents), leaveToPortal));
  const goMap = () => show(mapScreen(goStart, leaveToPortal));
  const goParents = () =>
    show(
      parentScreen(storage.status(), {
        reset: () => {
          storage.clear();
          settings = { sound: settings.sound };
          save();
          goStart();
        },
        close: goStart,
      }),
    );

  goStart();
}
