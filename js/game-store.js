// Progression du héros : lecture/écriture sur l'appareil, et lien avec les révisions.
// Les règles elles-mêmes sont dans game.js (fonctions pures).
import * as db from './db.js';
import * as G from './game.js';
import { deckSummary, estimatedMemory, getPrefs, getSettings, todayActivity } from './store.js';
import { isMature } from './srs.js';
import { hasMath } from './math.js';

let deviceIdPromise = null;
export function deviceId() {
  if (!deviceIdPromise) {
    deviceIdPromise = db.getMeta('deviceId', null).then(async (id) => {
      if (id) return id;
      const fresh = db.uid();
      await db.setMeta('deviceId', fresh);
      return fresh;
    });
  }
  return deviceIdPromise;
}

export async function loadProfile() {
  return { ...G.emptyProfile(), ...(await db.getMeta('game', null)) };
}

/** Enregistre la progression ; `silent` quand elle vient d'un autre appareil. */
export async function saveProfile(profile, { silent = false } = {}) {
  await db.setMeta('game', profile);
  if (!silent) db.notifyLocalChange();
}

export async function gameEnabled() {
  return (await getPrefs()).game !== false;
}

/** Données de l'appareil utiles aux succès (cartes, paquets, dossiers…). */
export async function deviceStats(now = Date.now()) {
  const [decks, folders, cards] = await Promise.all([db.getDecks(), db.getFolders(), db.getAllCards()]);
  let imageCards = 0;
  let formulaCards = 0;
  let mature = 0;
  for (const c of cards) {
    if (c.front.imageId || c.back.imageId) imageCards++;
    if (hasMath(c.front.text) || hasMath(c.back.text)) formulaCards++;
    if (isMature(c.srs)) mature++;
  }
  let bestFolderMemory = 0;
  for (const f of folders) {
    const ids = new Set(decks.filter((d) => d.folderId === f.id).map((d) => d.id));
    const studied = cards.filter((c) => ids.has(c.deckId) && c.srs.state !== 'new');
    if (studied.length >= 50) bestFolderMemory = Math.max(bestFolderMemory, estimatedMemory(studied, now) || 0);
  }
  return {
    decks: decks.length,
    folders: folders.length,
    cards: cards.length,
    imageCards,
    formulaCards,
    mature,
    subjectsAssigned: folders.filter((f) => f.subject).length,
    bestFolderMemory,
  };
}

/** Matière du dossier qui contient la carte (ou null). */
async function subjectOf(card) {
  const deck = await db.getDeck(card.deckId);
  if (!deck?.folderId) return null;
  return (await db.getFolder(deck.folderId))?.subject || null;
}

/**
 * Compare l'avant et l'après pour annoncer ce qui vient d'arriver.
 * @returns {Array<{type:'level'|'achievement'|'boss-spawn'|'boss-defeated'|'boss-fled', …}>}
 */
function eventsBetween(before, after, beforeStats, afterStats, fresh) {
  const events = [];
  for (const a of fresh) events.push({ type: 'achievement', achievement: a });
  if (afterStats.level > beforeStats.level) {
    const status = G.itemStatus(afterStats, after);
    const oldStatus = G.itemStatus(beforeStats, before);
    const items = G.ITEMS.filter((i) => status.get(i.id).ok && !oldStatus.get(i.id).ok);
    events.unshift({ type: 'level', level: afterStats.level, title: afterStats.title, items });
  }
  const b0 = before.boss;
  const b1 = after.boss;
  if (b1 && !b1.endedAt && (!b0 || b0.spawnedAt !== b1.spawnedAt)) events.push({ type: 'boss-spawn', boss: G.bossById(b1.id), state: b1 });
  if (b1?.outcome === 'defeated' && !(b0?.spawnedAt === b1.spawnedAt && b0.outcome)) {
    const wins = afterStats.wins[b1.id] || 0;
    const items = G.ITEMS.filter((i) => i.source.type === 'boss' && i.source.boss === b1.id && i.source.wins === wins);
    events.push({ type: 'boss-defeated', boss: G.bossById(b1.id), items, xp: G.bossById(b1.id).xp });
  }
  if (b1?.outcome === 'fled' && !(b0?.spawnedAt === b1.spawnedAt && b0.outcome)) events.push({ type: 'boss-fled', boss: G.bossById(b1.id) });
  return events;
}

// Les mises à jour du profil passent une par une (réponses rapides, synchronisation…),
// sinon deux écritures simultanées pourraient perdre de l'XP.
let queue = Promise.resolve();
function serial(task) {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
}

/** Applique une modification au profil, débloque ce qui doit l'être et annonce les nouveautés. */
function update(fn, opts) {
  return serial(() => doUpdate(fn, opts));
}

async function doUpdate(fn, { spawn = false, now = Date.now() } = {}) {
  const before = await loadProfile();
  const extra = await deviceStats(now);
  const beforeStats = G.stats(before, now, extra);
  let p = await fn(before);
  p = G.settleBoss(p, now);
  let { profile, fresh } = G.unlockAchievements(p, now, extra);
  if (spawn) {
    const s = G.stats(profile, now, extra);
    profile = G.maybeSpawnBoss(profile, now, s.level, s.reviews);
  }
  const afterStats = G.stats(profile, now, extra);
  await saveProfile(profile);
  const events = eventsBetween(before, profile, beforeStats, afterStats, fresh);
  if (events.length && (await gameEnabled())) window.dispatchEvent(new CustomEvent('mnemo:game', { detail: { events } }));
  return { profile, stats: afterStats, events };
}

/**
 * Une réponse pendant une révision (répétition espacée).
 * @returns {Promise<object>} delta, pour pouvoir annuler
 */
export async function onReview(cardBefore, rating, now = Date.now()) {
  const id = await deviceId();
  const repeat = Boolean(cardBefore.srs.lastReview) && G.dayKey(cardBefore.srs.lastReview) === G.dayKey(now);
  const subject = await subjectOf(cardBefore);
  let delta = null;
  await update(async (p) => {
    const r = G.applyReview(p, id, now, { rating, repeat, subject });
    delta = r.delta;
    return r.profile;
  }, { now });
  return delta;
}

export async function onUndo(delta, now = Date.now()) {
  if (!delta) return;
  const id = await deviceId();
  await serial(async () => saveProfile(G.revertReview(await loadProfile(), id, now, delta)));
}

/** Entraînement libre. @returns {Promise<number>} XP gagnée */
export async function onPractice(ok, now = Date.now()) {
  const id = await deviceId();
  let gained = 0;
  await update(async (p) => {
    const r = G.applyPractice(p, id, now, ok);
    gained = r.gained;
    return r.profile;
  }, { now });
  return gained;
}

/** Fin d'une séance : séance parfaite, « à jour », apparition éventuelle d'un boss. */
export async function onSessionEnd({ total, again }, now = Date.now()) {
  const id = await deviceId();
  const upToDate = await allReviewsDone(now);
  return update(async (p) => {
    let q = G.applySessionEnd(p, id, now, { total, again });
    if (upToDate) q = G.markUpToDate(q, now);
    return q;
  }, { spawn: true, now });
}

export async function onImport(now = Date.now()) {
  const id = await deviceId();
  return update(async (p) => G.applyImport(p, id, now), { now });
}

/** À appeler après une création (paquet, dossier, carte…) : vérifie les succès. */
export async function checkAchievements(now = Date.now()) {
  return update(async (p) => p, { now });
}

/** À l'ouverture de l'appli : journée « à jour », boss enfui ou nouveau boss. */
export async function onAppOpen(now = Date.now()) {
  const upToDate = await allReviewsDone(now);
  return update(async (p) => (upToDate ? G.markUpToDate(p, now) : p), { spawn: true, now });
}

/** Plus aucune carte à réviser aujourd'hui (et au moins une révision faite). */
export async function allReviewsDone(now = Date.now()) {
  const settings = await getSettings();
  const [decks, cards, activity] = await Promise.all([db.getDecks(), db.getAllCards(), todayActivity(settings)]);
  if (!activity.total) return false;
  const byDeck = new Map(decks.map((d) => [d.id, []]));
  for (const c of cards) byDeck.get(c.deckId)?.push(c);
  return decks.every((d) => deckSummary(d, byDeck.get(d.id), activity.byDeck.get(d.id), settings, now).dueTotal === 0);
}

/** Tout ce qu'il faut pour afficher le héros. */
export async function heroState(now = Date.now()) {
  const profile = G.settleBoss(await loadProfile(), now);
  const extra = await deviceStats(now);
  const s = G.stats(profile, now, extra);
  const status = G.itemStatus(s, profile);
  return { profile, stats: s, status, look: G.effectiveLook(profile, status), name: profile.look?.name || 'Héros' };
}

export function saveLook(patch) {
  return serial(async () => {
    const p = await loadProfile();
    p.look = { ...G.DEFAULT_LOOK, ...(p.look || {}), ...patch, at: Date.now() };
    await saveProfile(p);
  });
}

/**
 * Synchronisation : fusionne la progression locale avec celle reçue d'un autre appareil.
 * @returns {Promise<{push: object|null, changedLocal: boolean}>} push = document à envoyer
 */
export function syncProfile(remoteData, now = Date.now()) {
  return serial(() => doSyncProfile(remoteData, now));
}

async function doSyncProfile(remoteData, now) {
  const local = await db.getMeta('game', null);
  if (!local && !remoteData) return { push: null, changedLocal: false };
  const merged = G.mergeProfiles(local, remoteData);
  const m = G.canonical(merged);
  let changedLocal = false;
  if (m !== G.canonical(G.mergeProfiles(local, null))) {
    await saveProfile(merged, { silent: true });
    changedLocal = true;
  }
  const push = !remoteData || m !== G.canonical(G.mergeProfiles(remoteData, null)) ? { kind: 'profile', data: merged, updatedAt: now } : null;
  return { push, changedLocal };
}
