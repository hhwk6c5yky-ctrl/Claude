// Point d'entrée : routes, thème, service worker.
import { currentPath, isEmbedded, matchRoute, navigate, onRouteChange } from './router.js';
import { applySkin, applyTheme, h, toast } from './ui.js';
import { heroView } from './views/hero.js';
import { celebrate } from './views/game-ui.js';
import { onAppOpen } from './game-store.js';
import { installGreekShortcut, installMathEditing } from './symbols.js';
import { trimImageCache } from './images.js';
import { getPrefs } from './store.js';
import { requestPersistence } from './db.js';
import { initSync } from './sync.js';
import { homeView } from './views/home.js';
import { deckView } from './views/deck.js';
import { folderView } from './views/folder.js';
import { editorView } from './views/editor.js';
import { studyView } from './views/study.js';
import { practiceView } from './views/practice.js';
import { importView } from './views/import.js';
import { settingsView } from './views/settings.js';
import { connectView } from './views/connect.js';

const routes = [
  ['', homeView],
  ['deck/:deckId', deckView],
  ['deck/:deckId/study', studyView],
  ['deck/:deckId/practice', practiceView],
  ['folder/:folderId', folderView],
  ['folder/:folderId/study', studyView],
  ['folder/:folderId/practice', practiceView],
  ['deck/:deckId/card/:cardId', editorView],
  ['import', importView],
  ['import/:deckId', importView],
  ['settings', settingsView],
  ['hero', heroView],
  ['hero/:tab', heroView],
  ['connect/:payload', connectView],
];

const root = document.getElementById('app');
let cleanup = null;
let renderToken = 0;

async function render(path) {
  const token = ++renderToken;
  let view = null;
  for (const [pattern, fn] of routes) {
    const params = matchRoute(pattern, path);
    if (params) {
      view = { fn, params };
      break;
    }
  }
  if (!view) {
    navigate('', { replace: true });
    return;
  }
  try {
    const result = await view.fn(view.params);
    if (token !== renderToken) {
      result?.destroy?.();
      return;
    }
    cleanup?.();
    cleanup = result?.destroy || null;
    trimImageCache();
    root.replaceChildren(result.el);
    window.scrollTo(0, 0);
    result.focus?.();
  } catch (err) {
    console.error(err);
    if (token !== renderToken) return;
    root.replaceChildren(
      h(
        'div.screen',
        h(
          'main.content.error-screen',
          h('h1', 'Quelque chose s’est mal passé'),
          h('p', err?.message || String(err)),
          h('button.btn.primary', { type: 'button', onclick: () => navigate('', { replace: true }) }, 'Retour à l’accueil'),
        ),
      ),
    );
  }
}

let mathShortcuts = true;

async function start() {
  try {
    const prefs = await getPrefs();
    applyTheme(prefs.theme);
    applySkin(prefs.skin);
    mathShortcuts = prefs.mathShortcuts;
  } catch (err) {
    root.replaceChildren(
      h('main.content.error-screen', h('h1', 'Stockage indisponible'), h('p', err?.message || String(err)), h('p', 'Si tu es en navigation privée, ouvre Mnémo dans une fenêtre normale.')),
    );
    return;
  }
  onRouteChange(render);
  installGreekShortcut({ notify: (msg) => toast(msg, { duration: 2500 }) });
  installMathEditing({ enabled: () => mathShortcuts });
  window.addEventListener('mnemo:prefs', (e) => {
    if ('mathShortcuts' in e.detail) mathShortcuts = e.detail.mathShortcuts;
    if ('skin' in e.detail) applySkin(e.detail.skin);
  });
  // Jeu : succès, niveau, boss → petite célébration, puis l'écran se met à jour.
  window.addEventListener('mnemo:game', (e) => {
    celebrate(e.detail.events);
    const path = currentPath();
    if (path === '' || path.startsWith('hero')) render(path);
  });
  render(currentPath());
  onAppOpen().catch(() => {});
  initSync().catch(() => {});
  // Données reçues d'un autre appareil : rafraîchit les écrans de consultation (jamais une révision en cours).
  window.addEventListener('mnemo:remote-change', () => {
    const path = currentPath();
    if (path === '' || /^(deck|folder)\/[^/]+$/.test(path) || path === 'settings' || path.startsWith('hero')) render(path);
  });
  requestPersistence();
  if (!isEmbedded && 'serviceWorker' in navigator && location.protocol === 'https:') {
    registerServiceWorker();
  }
}

/** Hors connexion + mise à jour : prévient quand une nouvelle version est prête. */
function registerServiceWorker() {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let notified = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || notified) return; // première installation : rien à signaler
    notified = true;
    toast('Nouvelle version de Mnémo installée.', { action: 'Recharger', onAction: () => location.reload(), duration: 15000 });
  });
  navigator.serviceWorker
    .register('sw.js', { updateViaCache: 'none' })
    .then((reg) => {
      // Vérifie les mises à jour quand on revient sur l'appli.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {});
      });
    })
    .catch(() => {});
}

start();
