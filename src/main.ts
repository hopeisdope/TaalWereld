import './fonts.css';
import './style.css';
import './game.css';
import { startApp } from './presentation/app';
import { playSound, unlockAudio } from './presentation/sound';
import { setupPwa } from './pwa';
import { createLocalStorage } from './storage/storage';

const ui = document.querySelector<HTMLDivElement>('#ui')!;

// iOS staat geluid pas toe na een aanraking.
window.addEventListener('pointerdown', unlockAudio, { capture: true });

startApp(ui, createLocalStorage(), Math.random, playSound);
setupPwa();
