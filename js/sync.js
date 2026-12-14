// Synchronisation entre appareils via le stockage de claude.ai.
//
// Fonctionne quand Mnémo est ouvert depuis claude.ai (connecté avec le même
// compte sur chaque appareil). Ailleurs (GitHub Pages, Netlify…), l'appli reste
// 100 % locale et ce module ne fait rien.
//
// Principe : IndexedDB reste la copie locale (rapide, hors connexion). Chaque
// paquet, carte et image a son document distant dans l'espace privé de la
// personne (data/users/<id>). À chaque changement, des deux côtés, on compare
// les dates de modification : la plus récente gagne. Les suppressions sont
// propagées grâce à des « pierres tombales » (deleted: true).
import * as db from './db.js';
import { planSync } from './sync-plan.js';
import { syncProfile } from './game-store.js';
import { checkGithubAccess, parseRepo, startGithubSync } from './sync-github.js';
import { cleanRepoInput, cleanToken, looksLikeToken, makeConnectLink, parseConnectCode } from './connect-link.js';

const RECONCILE_DELAY = 1200;
const LOAD_TIMEOUT = 15000;
const IMAGE_GC_AGE = 7 * 24 * 60 * 60 * 1000;

let status = { state: 'idle' };
const statusListeners = new Set();
let col = null;
let assets = null;
let remote = new Map();
let ready = false;
let timer = null;
let running = false;
let again = false;
let stopped = false;
let pending = false; // une synchronisation est programmée
let mode = null; // 'claude' | 'github' | null
let github = null; // synchronisation GitHub en cours

/** Mode de synchronisation actif : 'claude', 'github' ou null (local seulement). */
export function getSyncMode() {
  return mode;
}

/** Infos de la synchronisation GitHub enregistrée sur cet appareil (sans la clé). */
export async function getGithubConfig() {
  const cfg = await db.getMeta('githubSync', null);
  return cfg ? { repo: cfg.repo } : null;
}

/** Active la synchronisation GitHub sur cet appareil après avoir vérifié l'accès. */
export async function connectGithub(repoInput, tokenInput) {
  if (mode === 'claude') return { ok: false, message: 'Dans la version claude.ai, la synchronisation est déjà automatique avec ton compte Claude.' };
  // Le champ de la clé accepte aussi le lien de connexion créé sur un autre appareil.
  const link = parseConnectCode(tokenInput) || parseConnectCode(repoInput);
  const repo = parseRepo(cleanRepoInput(link ? link.repo : repoInput));
  const token = cleanToken(link ? link.token : tokenInput);
  if (!repo) return { ok: false, message: 'Nom de dépôt invalide. Écris-le sous la forme pseudo/nom-du-depot, par exemple hhwk6c5yky-ctrl/mnemo-donnees.' };
  if (!token) return { ok: false, message: 'Colle ta clé d’accès GitHub (ou le lien de connexion).' };
  if (!looksLikeToken(token)) {
    return { ok: false, message: `La clé collée n’a pas le bon format (${token.length} caractères, commence par « ${token.slice(0, 11)} »). Une clé GitHub commence par github_pat_ et fait environ 93 caractères : elle a sûrement été coupée en la copiant.` };
  }
  const check = await checkGithubAccess(repo, token);
  if (!check.ok) return check;
  await db.setMeta('githubSync', { repo, token });
  startGithub({ repo, token });
  return { ok: true, isPrivate: check.isPrivate, repo };
}

/** Lien à ouvrir sur un autre appareil pour le connecter (contient la clé). */
export async function getGithubConnectLink() {
  const cfg = await db.getMeta('githubSync', null);
  return cfg ? makeConnectLink(cfg.repo, cfg.token) : null;
}

export async function disconnectGithub() {
  github?.stop();
  github = null;
  mode = null;
  await db.setMeta('githubSync', null);
  setStatus({ state: 'unsupported' });
}

export function syncNow() {
  if (mode === 'github') github?.syncNow();
  else if (mode === 'claude') schedule(0);
}

function startGithub(cfg) {
  github?.stop();
  mode = 'github';
  github = startGithubSync({ ...cfg, setStatus });
}

export function getSyncStatus() {
  return status;
}

export function onSyncStatus(fn) {
  statusListeners.add(fn);
  return () => statusListeners.delete(fn);
}

function setStatus(next) {
  status = next;
  for (const fn of statusListeners) {
    try {
      fn(status);
    } catch {
      /* ignore */
    }
  }
}

/** Lance la synchronisation si la page tourne dans claude.ai. */
export async function initSync() {
  const claude = globalThis.claude;
  if (!claude?.use) {
    // Version GitHub Pages / Netlify : synchronisation par un dépôt GitHub, si elle a été configurée.
    const cfg = await db.getMeta('githubSync', null).catch(() => null);
    if (cfg?.repo && cfg?.token) startGithub(cfg);
    else setStatus({ state: 'unsupported' });
    return;
  }
  mode = 'claude';
  setStatus({ state: 'connecting' });
  const [store, user, assetStore] = await Promise.all(
    ['db', 'user', 'assets'].map((name) => claude.use(name).catch(() => null)),
  );
  const uid = store && user ? await user.id().catch(() => null) : null;
  if (!store || !uid) {
    setStatus({ state: 'unavailable' });
    return;
  }
  assets = assetStore;
  col = store.collection(`data/users/${uid}`);

  const loadTimer = setTimeout(() => {
    if (!ready) setStatus({ state: 'offline' });
  }, LOAD_TIMEOUT);

  col.onSnapshot(
    (snap) => {
      remote = new Map(snap.docs.map((d) => [d.id, d.data()]));
      if (!snap.metadata.fromCache && !ready) {
        ready = true;
        clearTimeout(loadTimer);
      }
      if (ready) schedule(0);
    },
    (err) => {
      clearTimeout(loadTimer);
      stopped = true;
      setStatus({ state: 'error', message: errorMessage(err) });
    },
  );

  db.onLocalChange(() => {
    if (ready && !stopped) setStatus({ state: 'syncing' });
    schedule(RECONCILE_DELAY);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') schedule(0);
  });
}

function schedule(delay) {
  if (stopped || !ready) return;
  clearTimeout(timer);
  pending = true;
  timer = setTimeout(run, delay);
}

async function run() {
  pending = false;
  if (running) {
    again = true;
    return;
  }
  running = true;
  try {
    await reconcile();
    // « Synchronisé » seulement si aucun autre changement n'attend son tour.
    if (!stopped && !again && !pending) setStatus({ state: 'synced', at: Date.now() });
  } catch (err) {
    setStatus({ state: 'error', message: errorMessage(err) });
    if (err?.code !== 'quota_exceeded') again = true; // nouvel essai un peu plus tard
  } finally {
    running = false;
    if (again) {
      again = false;
      schedule(RECONCILE_DELAY);
    }
  }
}

async function reconcile() {
  const [folders, decks, cards, tombstones, imageKeys] = await Promise.all([db.getFolders(), db.getDecks(), db.getAllCards(), db.getTombstones(), db.getImageKeys()]);
  const plan = planSync({ folders, decks, cards, tombstones, remote });

  // 1. Appliquer localement ce qui vient des autres appareils.
  const changedLocally = plan.pullFolders.length || plan.pullDecks.length || plan.pullCards.length || plan.deleteFolderIds.length || plan.deleteDeckIds.length || plan.deleteCardIds.length;
  if (plan.pullFolders.length || plan.pullDecks.length || plan.pullCards.length) {
    await db.bulkImport({ folders: plan.pullFolders, decks: plan.pullDecks, cards: plan.pullCards }, { silent: true });
  }
  await db.applyRemoteDeletes({ folderIds: plan.deleteFolderIds, deckIds: plan.deleteDeckIds, cardIds: plan.deleteCardIds });
  if (plan.clearTombstones.length) await db.clearTombstones(plan.clearTombstones);

  // Progression du héros : fusion sans perte entre appareils.
  const game = await syncProfile(remote.get('p_main')?.data || null);
  if (game.push) plan.push.push(['p_main', game.push]);

  // 2. Envoyer les changements locaux.
  const total = plan.push.length;
  for (let i = 0; i < total; i++) {
    const [docId, body] = plan.push[i];
    if (total > 5) setStatus({ state: 'syncing', done: i, total });
    else if (i === 0) setStatus({ state: 'syncing' });
    await write(docId, body);
    remote.set(docId, body);
  }
  if (plan.pushedTombstones.length) await db.clearTombstones(plan.pushedTombstones);

  // 3. Images : envoyer les nouvelles, récupérer celles qui manquent.
  const localImages = new Set(imageKeys);
  const allCards = changedLocally ? await db.getAllCards() : cards;
  const wanted = new Set(allCards.flatMap(db.imageIds));
  let imagesChanged = false;
  for (const id of wanted) {
    const pointer = remote.get(`i_${id}`);
    if (localImages.has(id) && !pointer && assets) {
      const img = await db.getImage(id);
      if (!img) continue;
      setStatus({ state: 'syncing', label: 'Envoi des images…' });
      const res = await assets.upload(new Blob([img.data], { type: img.type }), { type: img.type });
      const body = { kind: 'image', asset: res.id, type: img.type, width: img.width || 0, height: img.height || 0, createdAt: Date.now() };
      await write(`i_${id}`, body);
      remote.set(`i_${id}`, body);
    } else if (!localImages.has(id) && pointer?.asset) {
      setStatus({ state: 'syncing', label: 'Réception des images…' });
      try {
        const resp = await fetch(`/_blob/${pointer.asset}`);
        if (!resp.ok) continue;
        await db.putImage({ id, data: await resp.arrayBuffer(), type: pointer.type, width: pointer.width, height: pointer.height });
        imagesChanged = true;
      } catch {
        /* réessayé à la prochaine synchronisation */
      }
    }
  }

  // 4. Ménage : images distantes que plus aucune carte n'utilise.
  if (assets) {
    const referenced = new Set(wanted);
    for (const [docId, body] of remote) {
      if (docId.startsWith('c_') && !body.deleted) for (const id of db.imageIds(body.data || {})) referenced.add(id);
    }
    for (const [docId, body] of [...remote]) {
      if (!docId.startsWith('i_') || referenced.has(docId.slice(2))) continue;
      if (Date.now() - (body.createdAt || 0) < IMAGE_GC_AGE) continue;
      try {
        await assets.delete(body.asset);
        await col.doc(docId).delete();
        remote.delete(docId);
      } catch {
        /* sans gravité : réessayé plus tard */
      }
    }
  }

  if (changedLocally || imagesChanged || game.changedLocal) window.dispatchEvent(new CustomEvent('mnemo:remote-change'));
}

async function write(docId, body, attempt = 0) {
  try {
    await col.doc(docId).set(body);
  } catch (err) {
    const code = err?.code;
    if ((code === 'unavailable' || code === 'resource_exhausted') && attempt < 4) {
      await new Promise((r) => setTimeout(r, (attempt + 1) * 1500 + Math.random() * 500));
      return write(docId, body, attempt + 1);
    }
    throw err;
  }
}

function errorMessage(err) {
  switch (err?.code) {
    case 'quota_exceeded':
      return 'L’espace de synchronisation est plein. Supprime des paquets ou des images inutilisés.';
    case 'revoked':
    case 'not_granted':
      return 'La synchronisation n’est plus autorisée sur cette page. Recharge-la.';
    case 'invalid_argument':
      return 'Une carte n’a pas pu être synchronisée (trop volumineuse ?).';
    case 'too_large':
      return 'Une image est trop lourde pour être synchronisée.';
    default:
      return 'La synchronisation a échoué. Elle reprendra automatiquement.';
  }
}
