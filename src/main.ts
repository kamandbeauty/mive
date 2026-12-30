import '@fontsource/vazirmatn';
import './style.css';
import { Game } from './core/Game';

const app = document.getElementById('app')!;
app.innerHTML = '<div id="loading">One Million Cans — loading…</div>';
const game = new Game(app);
game.run();
setTimeout(() => document.getElementById('loading')?.remove(), 500);

// QA hooks (dev builds only): used by scripts/screenshot.mjs and manual testing.
if (import.meta.env.DEV) (window as unknown as { __omc: Game }).__omc = game;

// Offline PWA service worker (registered only in production builds)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => { /* offline still works via cache-first after first load */ });
  });
}
