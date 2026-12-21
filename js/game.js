// Progression du héros : XP, niveaux, succès, spécialisations, boss et objets.
// Fonctions pures (testées sans navigateur).
//
// Principe : l'appli sert à apprendre vite et durablement, pas à y passer des heures.
//  - L'XP vient des cartes à réviser (répétition espacée) et du fait d'être « à jour ».
//  - Revoir une carte plusieurs fois le même jour ne rapporte presque rien.
//  - L'entraînement libre rapporte peu, et c'est plafonné chaque jour.
//  - Les boss ne prennent des dégâts que via les révisions prévues.
//
// Synchronisation : chaque appareil n'écrit que ses propres compteurs ; tout le reste
// (niveau, objets débloqués…) en est déduit. La fusion de deux profils ne perd rien.

// ---------- Matières (spécialisations) ----------

export const SUBJECTS = [
  { id: 'maths', label: 'Mathématiques', short: 'Maths' },
  { id: 'pc', label: 'Physique-chimie', short: 'Physique-chimie' },
  { id: 'si', label: 'Sciences de l’ingénieur', short: 'SI' },
  { id: 'fr', label: 'Français', short: 'Français' },
  { id: 'en', label: 'Anglais', short: 'Anglais' },
  { id: 'info', label: 'Informatique', short: 'Info' },
];
export const subjectById = (id) => SUBJECTS.find((s) => s.id === id) || null;

export const SUBJECT_RANKS = [
  { id: 'adepte', label: 'Adepte', xp: 300 },
  { id: 'expert', label: 'Expert', xp: 1500 },
  { id: 'maitre', label: 'Maître', xp: 5000 },
];

export function subjectRank(xp) {
  let rank = null;
  for (const r of SUBJECT_RANKS) if (xp >= r.xp) rank = r;
  return rank;
}

// ---------- Récompenses ----------

export const XP = {
  review: { 1: 3, 2: 8, 3: 10, 4: 10 }, // première réponse du jour à une carte
  repeat: 1, // même carte revue le même jour (étapes d'apprentissage)
  practice: 1, // entraînement libre…
  practiceDailyCap: 40, // … plafonné par jour
  upToDate: 50, // toutes les révisions du jour faites
};
export const DAMAGE = { 1: 0, 2: 6, 3: 10, 4: 12 };

// ---------- Niveaux ----------

export const MAX_LEVEL = 99;
/** XP totale nécessaire pour atteindre le niveau `level`. */
export function xpForLevel(level) {
  return level <= 1 ? 0 : Math.round(40 * Math.pow(level - 1, 1.7));
}
export function levelFromXp(xp) {
  let l = 1;
  while (l < MAX_LEVEL && xp >= xpForLevel(l + 1)) l++;
  return l;
}

const TITLES = [
  [1, 'Apprenti'],
  [5, 'Novice'],
  [10, 'Initié'],
  [15, 'Adepte'],
  [20, 'Érudit'],
  [30, 'Mage'],
  [40, 'Archimage'],
  [50, 'Sage légendaire'],
];
export function titleFor(level) {
  let t = TITLES[0][1];
  for (const [l, name] of TITLES) if (level >= l) t = name;
  return t;
}

// ---------- Objets ----------
// source : default | level | achievement | subject | boss
export const SLOTS = [
  { id: 'head', label: 'Tête' },
  { id: 'body', label: 'Tenue' },
  { id: 'cape', label: 'Cape' },
  { id: 'hand', label: 'Main' },
  { id: 'familiar', label: 'Familier' },
  { id: 'aura', label: 'Aura' },
];

export const ITEMS = [
  // Départ
  { id: 'capuche', slot: 'head', name: 'Capuche d’apprenti', source: { type: 'default' } },
  { id: 'tunique', slot: 'body', name: 'Tunique de lin', source: { type: 'default' } },
  { id: 'baton', slot: 'hand', name: 'Bâton de chêne', source: { type: 'default' } },
  // Niveaux
  { id: 'hibou', slot: 'familiar', name: 'Hibou savant', source: { type: 'level', level: 3 } },
  { id: 'chapeau-mage', slot: 'head', name: 'Chapeau de mage', source: { type: 'level', level: 5 } },
  { id: 'cape-pourpre', slot: 'cape', name: 'Cape pourpre', source: { type: 'level', level: 8 } },
  { id: 'cotte-mailles', slot: 'body', name: 'Cotte de mailles', source: { type: 'level', level: 10 } },
  { id: 'epee', slot: 'hand', name: 'Épée d’argent', source: { type: 'level', level: 12 } },
  { id: 'casque-chevalier', slot: 'head', name: 'Heaume de chevalier', source: { type: 'level', level: 15 } },
  { id: 'grimoire', slot: 'hand', name: 'Grimoire ancien', source: { type: 'level', level: 20 } },
  { id: 'aura-arcane', slot: 'aura', name: 'Lueur arcanique', source: { type: 'level', level: 25 } },
  { id: 'corbeau', slot: 'familiar', name: 'Corbeau messager', source: { type: 'level', level: 30 } },
  { id: 'aura-runes', slot: 'aura', name: 'Cercle de runes', source: { type: 'level', level: 40 } },
  { id: 'robe-archimage', slot: 'body', name: 'Robe d’archimage', source: { type: 'level', level: 50 } },
  // Succès
  { id: 'chat-noir', slot: 'familiar', name: 'Chat noir', source: { type: 'achievement', id: 'streak-7' } },
  { id: 'cape-etoilee', slot: 'cape', name: 'Cape étoilée', source: { type: 'achievement', id: 'perfect-10' } },
  { id: 'aura-etoiles', slot: 'aura', name: 'Poussière d’étoiles', source: { type: 'achievement', id: 'streak-30' } },
  { id: 'renard', slot: 'familiar', name: 'Renard de feu', source: { type: 'achievement', id: 'mature-250' } },
  { id: 'cape-royale', slot: 'cape', name: 'Cape d’hermine', source: { type: 'achievement', id: 'reviews-10000' } },
  // Matières : Adepte → tenue, Expert → objet en main, Maître → coiffe
  { id: 'robe-astrale', slot: 'body', name: 'Robe astrale', source: { type: 'subject', subject: 'maths', rank: 'adepte' } },
  { id: 'compas-runique', slot: 'hand', name: 'Compas runique', source: { type: 'subject', subject: 'maths', rank: 'expert' } },
  { id: 'couronne-etoilee', slot: 'head', name: 'Couronne d’Euclide', source: { type: 'subject', subject: 'maths', rank: 'maitre' } },
  { id: 'blouse-alchimiste', slot: 'body', name: 'Blouse d’alchimiste', source: { type: 'subject', subject: 'pc', rank: 'adepte' } },
  { id: 'fiole-arcane', slot: 'hand', name: 'Fiole bouillonnante', source: { type: 'subject', subject: 'pc', rank: 'expert' } },
  { id: 'lunettes-alchimiste', slot: 'head', name: 'Lunettes de Lavoisier', source: { type: 'subject', subject: 'pc', rank: 'maitre' } },
  { id: 'armure-engrenages', slot: 'body', name: 'Armure à engrenages', source: { type: 'subject', subject: 'si', rank: 'adepte' } },
  { id: 'marteau-runique', slot: 'hand', name: 'Marteau de l’ingénieur', source: { type: 'subject', subject: 'si', rank: 'expert' } },
  { id: 'heaume-mecanique', slot: 'head', name: 'Heaume mécanique', source: { type: 'subject', subject: 'si', rank: 'maitre' } },
  { id: 'pourpoint-barde', slot: 'body', name: 'Pourpoint du barde', source: { type: 'subject', subject: 'fr', rank: 'adepte' } },
  { id: 'plume-enchantee', slot: 'hand', name: 'Plume enchantée', source: { type: 'subject', subject: 'fr', rank: 'expert' } },
  { id: 'laurier-poete', slot: 'head', name: 'Laurier du poète', source: { type: 'subject', subject: 'fr', rank: 'maitre' } },
  { id: 'tabard-lion', slot: 'body', name: 'Tabard au lion', source: { type: 'subject', subject: 'en', rank: 'adepte' } },
  { id: 'bouclier-lion', slot: 'hand', name: 'Bouclier d’Albion', source: { type: 'subject', subject: 'en', rank: 'expert' } },
  { id: 'couronne-albion', slot: 'head', name: 'Couronne d’Albion', source: { type: 'subject', subject: 'en', rank: 'maitre' } },
  { id: 'robe-circuits', slot: 'body', name: 'Robe aux circuits', source: { type: 'subject', subject: 'info', rank: 'adepte' } },
  { id: 'baton-cristal', slot: 'hand', name: 'Bâton de silicium', source: { type: 'subject', subject: 'info', rank: 'expert' } },
  { id: 'visiere-runique', slot: 'head', name: 'Visière binaire', source: { type: 'subject', subject: 'info', rank: 'maitre' } },
  // Boss : 1re victoire → premier objet, 2e victoire → second
  { id: 'dague-gobeline', slot: 'hand', name: 'Dague gobeline', source: { type: 'boss', boss: 'gobelin', wins: 1 } },
  { id: 'bonnet-gobelin', slot: 'head', name: 'Bonnet du gobelin', source: { type: 'boss', boss: 'gobelin', wins: 2 } },
  { id: 'golem-mini', slot: 'familiar', name: 'Petit golem', source: { type: 'boss', boss: 'golem', wins: 1 } },
  { id: 'armure-pierre', slot: 'body', name: 'Armure de pierre runique', source: { type: 'boss', boss: 'golem', wins: 2 } },
  { id: 'lanterne-spectrale', slot: 'hand', name: 'Lanterne spectrale', source: { type: 'boss', boss: 'spectre', wins: 1 } },
  { id: 'cape-brume', slot: 'cape', name: 'Cape de brume', source: { type: 'boss', boss: 'spectre', wins: 2 } },
  { id: 'trident', slot: 'hand', name: 'Trident de l’hydre', source: { type: 'boss', boss: 'hydre', wins: 1 } },
  { id: 'casque-hydre', slot: 'head', name: 'Casque à écailles', source: { type: 'boss', boss: 'hydre', wins: 2 } },
  { id: 'aura-necro', slot: 'aura', name: 'Flammes spectrales', source: { type: 'boss', boss: 'liche', wins: 1 } },
  { id: 'couronne-os', slot: 'head', name: 'Couronne de la liche', source: { type: 'boss', boss: 'liche', wins: 2 } },
  { id: 'dragonnet', slot: 'familiar', name: 'Dragonnet', source: { type: 'boss', boss: 'dragon', wins: 1 } },
  { id: 'aura-flammes', slot: 'aura', name: 'Brasier du dragon', source: { type: 'boss', boss: 'dragon', wins: 2 } },
];
export const itemById = (id) => ITEMS.find((i) => i.id === id) || null;

/** Couleurs de base (toujours disponibles). */
export const SKINS = [
  { id: 'peche', label: 'Pêche', color: '#f2c9a4' },
  { id: 'ambre', label: 'Ambre', color: '#d9a070' },
  { id: 'cannelle', label: 'Cannelle', color: '#a86b45' },
  { id: 'ebene', label: 'Ébène', color: '#6e4630' },
];
export const HAIRS = [
  { id: 'chatain', label: 'Châtain', color: '#6b4226' },
  { id: 'noir', label: 'Noir', color: '#2b211c' },
  { id: 'blond', label: 'Blond', color: '#d9a94a' },
  { id: 'roux', label: 'Roux', color: '#b0502a' },
  { id: 'argent', label: 'Argent', color: '#cfd3dc' },
  { id: 'violet', label: 'Violet', color: '#7b4fc0' },
];

export const DEFAULT_LOOK = { head: 'capuche', body: 'tunique', hand: 'baton', cape: null, familiar: null, aura: null, skin: 'peche', hair: 'chatain' };

// ---------- Boss ----------

// days : nombre de journées de révisions habituelles qu'il faut pour le vaincre (sur 4 jours)
export const BOSSES = [
  { id: 'gobelin', name: 'Grignoteur de Brouillons', kind: 'Gobelin', minLevel: 1, hp: 300, xp: 300, days: 1.2, lore: 'Il ronge les notes que tu ne relis jamais.' },
  { id: 'golem', name: 'Golem de l’Oubli', kind: 'Golem', minLevel: 3, hp: 450, xp: 400, days: 1.5, lore: 'Chaque souvenir négligé ajoute une pierre à sa carapace.' },
  { id: 'spectre', name: 'Spectre de la Procrastination', kind: 'Spectre', minLevel: 6, hp: 600, xp: 500, days: 1.8, lore: 'Il murmure « demain » à l’oreille des taupins.' },
  { id: 'hydre', name: 'Hydre des Colles', kind: 'Hydre', minLevel: 10, hp: 800, xp: 650, days: 2.1, lore: 'Coupe une tête, deux colles repoussent.' },
  { id: 'liche', name: 'Liche de l’Amnésie', kind: 'Liche', minLevel: 15, hp: 1000, xp: 800, days: 2.4, lore: 'Elle se nourrit de ce que tu oublies.' },
  { id: 'dragon', name: 'Dragon des Concours', kind: 'Dragon', minLevel: 20, hp: 1300, xp: 1200, days: 2.8, lore: 'Gardien des écrits et des oraux. Seuls les réguliers le terrassent.' },
];
export const bossById = (id) => BOSSES.find((b) => b.id === id) || null;
export const BOSS_DURATION = 4 * 24 * 3600e3; // il s'enfuit au bout de 4 jours

// ---------- Profil ----------

export function emptyProfile() {
  return { v: 1, counters: {}, days: {}, unlocked: {}, look: null, boss: null, defeats: {}, lastSpawn: 0 };
}

function counter() {
  return { xp: 0, reviews: 0, correct: 0, practiceXp: {}, sessions: 0, perfect: 0, imports: 0, early: 0, subjectXp: {}, updatedAt: 0 };
}

/** Jour de révision « AAAA-MM-JJ » (la journée commence à 4 h, comme pour les révisions). */
export function dayKey(ts, startHour = 4) {
  const d = new Date(ts - startHour * 3600e3);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function prevDayKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d - 1, 12);
  return dayKey(dt.getTime(), 0);
}

const clone = (o) => JSON.parse(JSON.stringify(o));

function withCounter(profile, deviceId, now, fn) {
  const p = clone(profile);
  const c = { ...counter(), ...(p.counters[deviceId] || {}) };
  fn(c, p);
  c.updatedAt = now;
  p.counters[deviceId] = c;
  return p;
}

/**
 * Réponse pendant une révision (répétition espacée).
 * @param {{rating:number, repeat:boolean, subject?:string|null}} r
 *   repeat : la carte a déjà été vue aujourd'hui (étapes d'apprentissage)
 * @returns {{profile, delta}} delta permet d'annuler la réponse
 */
export function applyReview(profile, deviceId, now, { rating, repeat = false, subject = null }) {
  const xp = repeat ? XP.repeat : XP.review[rating] || 0;
  const damage = repeat ? 0 : DAMAGE[rating] || 0;
  const day = dayKey(now);
  const early = new Date(now).getHours() < 8 && new Date(now).getHours() >= 4;
  const delta = { xp, subject, correct: rating > 1 ? 1 : 0, early: early ? 1 : 0, damage: 0, day };
  let p = withCounter(profile, deviceId, now, (c, prof) => {
    c.xp += xp;
    c.reviews += 1;
    c.correct += delta.correct;
    c.early += delta.early;
    if (subject) c.subjectXp[subject] = (c.subjectXp[subject] || 0) + xp;
    const d = prof.days[day] || { r: 0, up: 0 };
    prof.days[day] = { ...d, r: d.r + 1 };
    // Dégâts au boss en cours
    const boss = prof.boss;
    if (damage && boss && !boss.endedAt && now < boss.expiresAt) {
      boss.damage = boss.damage || {};
      boss.damage[deviceId] = (boss.damage[deviceId] || 0) + damage;
      delta.damage = damage;
    }
  });
  p = settleBoss(p, now);
  return { profile: p, delta };
}

/** Annule une réponse (bouton « Annuler »). */
export function revertReview(profile, deviceId, now, delta) {
  return withCounter(profile, deviceId, now, (c, prof) => {
    c.xp = Math.max(0, c.xp - delta.xp);
    c.reviews = Math.max(0, c.reviews - 1);
    c.correct = Math.max(0, c.correct - delta.correct);
    c.early = Math.max(0, c.early - delta.early);
    if (delta.subject) c.subjectXp[delta.subject] = Math.max(0, (c.subjectXp[delta.subject] || 0) - delta.xp);
    const d = prof.days[delta.day];
    if (d) prof.days[delta.day] = { ...d, r: Math.max(0, d.r - 1) };
    if (delta.damage && prof.boss && !prof.boss.endedAt && prof.boss.damage?.[deviceId]) {
      prof.boss.damage[deviceId] = Math.max(0, prof.boss.damage[deviceId] - delta.damage);
    }
  });
}

/** Entraînement libre : un peu d'XP, plafonnée par jour. */
export function applyPractice(profile, deviceId, now, ok) {
  const day = dayKey(now);
  let gained = 0;
  const p = withCounter(profile, deviceId, now, (c) => {
    const today = c.practiceXp[day] || 0;
    gained = ok && today < XP.practiceDailyCap ? XP.practice : 0;
    // On ne garde que la dernière semaine.
    c.practiceXp = Object.fromEntries(Object.entries({ ...c.practiceXp, [day]: today + gained }).filter(([k]) => k >= dayKey(now - 7 * 864e5)));
    c.xp += gained;
  });
  return { profile: p, gained };
}

/** Fin d'une séance de révision. */
export function applySessionEnd(profile, deviceId, now, { total, again }) {
  if (!total) return profile;
  const perfect = total >= 20 && (total - again) / total >= 0.9;
  return withCounter(profile, deviceId, now, (c) => {
    c.sessions += 1;
    if (perfect) c.perfect += 1;
  });
}

export function applyImport(profile, deviceId, now) {
  return withCounter(profile, deviceId, now, (c) => {
    c.imports += 1;
  });
}

/** Toutes les révisions du jour sont faites : bonus du jour (une fois). */
export function markUpToDate(profile, now) {
  const day = dayKey(now);
  const d = profile.days[day] || { r: 0, up: 0 };
  if (d.up) return profile;
  const p = clone(profile);
  p.days[day] = { ...d, up: 1 };
  return p;
}

// ---------- Boss : apparition, victoire, fuite ----------

export function bossDamage(boss) {
  return Object.values(boss?.damage || {}).reduce((a, b) => a + b, 0);
}

/** Termine le boss s'il est vaincu ou s'il s'est enfui. */
export function settleBoss(profile, now) {
  const b = profile.boss;
  if (!b || b.endedAt) return profile;
  if (bossDamage(b) >= b.maxHp) {
    const p = clone(profile);
    p.boss = { ...p.boss, endedAt: now, outcome: 'defeated' };
    p.defeats[`${b.id}@${b.spawnedAt}`] = b.id;
    return p;
  }
  if (now >= b.expiresAt) {
    const p = clone(profile);
    p.boss = { ...p.boss, endedAt: b.expiresAt, outcome: 'fled' };
    return p;
  }
  return profile;
}

export const BOSS_MIN_GAP = 7 * 864e5; // au moins une semaine entre deux boss
export const BOSS_MAX_GAP = 14 * 864e5; // au plus deux semaines
export const BOSS_DAILY_CHANCE = 0.25;

/** Tirage du jour : le même à chaque vérification et sur chaque appareil (pas de double apparition). */
function dailyRng(now) {
  let s = [...dayKey(now)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Révisions moyennes par jour travaillé sur les 14 derniers jours. */
function dailyReviews(days, now) {
  const recent = Object.entries(days || {}).filter(([k, d]) => d.r && k > dayKey(now - 14 * 864e5)).map(([, d]) => d.r);
  return recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : 0;
}

/** PV d'un boss : sa base, ou plus s'il faut ça pour qu'il demande `days` journées de ton rythme habituel. */
export function bossHp(b, level, days, now) {
  return Math.max(b.hp + 20 * level, Math.round(b.days * DAMAGE[3] * dailyReviews(days, now)));
}

/**
 * Fait éventuellement apparaître un boss : un seul à la fois, une semaine au moins entre deux,
 * puis une chance sur quatre par jour, et forcément au bout de deux semaines.
 * @param {number} level niveau actuel du héros
 */
export function maybeSpawnBoss(profile, now, level, reviews, rng = dailyRng(now)) {
  let p = settleBoss(profile, now);
  if (p.boss && !p.boss.endedAt) return p;
  if (reviews < 30) return p; // d'abord quelques jours de révisions
  const since = now - (p.lastSpawn || 0);
  if (since < BOSS_MIN_GAP) return p;
  const guaranteed = !p.lastSpawn || since >= BOSS_MAX_GAP;
  if (!guaranteed && rng() >= BOSS_DAILY_CHANCE) return p;
  const eligible = BOSSES.filter((b) => b.minLevel <= level);
  const wins = defeatCounts(p);
  // Les boss jamais vaincus apparaissent plus souvent, les plus puissants un peu plus aussi.
  const weights = eligible.map((b, i) => (wins[b.id] ? 1 : 3) * (1 + i * 0.3));
  let x = rng() * weights.reduce((a, b) => a + b, 0);
  let chosen = eligible[0];
  for (let i = 0; i < eligible.length; i++) {
    x -= weights[i];
    if (x <= 0) {
      chosen = eligible[i];
      break;
    }
  }
  p = clone(p);
  p.boss = { id: chosen.id, maxHp: bossHp(chosen, level, p.days, now), spawnedAt: now, expiresAt: now + BOSS_DURATION, damage: {} };
  p.lastSpawn = now;
  return p;
}

export function defeatCounts(profile) {
  const out = {};
  for (const id of Object.values(profile.defeats || {})) out[id] = (out[id] || 0) + 1;
  return out;
}

// ---------- Fusion de deux profils (synchronisation) ----------

export function mergeProfiles(a, b) {
  if (!a) return b ? clone(b) : emptyProfile();
  if (!b) return clone(a);
  const out = emptyProfile();
  for (const id of new Set([...Object.keys(a.counters || {}), ...Object.keys(b.counters || {})])) {
    const x = a.counters?.[id];
    const y = b.counters?.[id];
    out.counters[id] = clone(!x ? y : !y ? x : (y.updatedAt || 0) > (x.updatedAt || 0) ? y : x);
  }
  for (const day of new Set([...Object.keys(a.days || {}), ...Object.keys(b.days || {})])) {
    const x = a.days?.[day] || { r: 0, up: 0 };
    const y = b.days?.[day] || { r: 0, up: 0 };
    out.days[day] = { r: Math.max(x.r, y.r), up: Math.max(x.up, y.up) };
  }
  for (const id of new Set([...Object.keys(a.unlocked || {}), ...Object.keys(b.unlocked || {})])) {
    const x = a.unlocked?.[id];
    const y = b.unlocked?.[id];
    out.unlocked[id] = x && y ? Math.min(x, y) : x || y;
  }
  out.look = !a.look ? clone(b.look) : !b.look ? clone(a.look) : (b.look.at || 0) > (a.look.at || 0) ? clone(b.look) : clone(a.look);
  out.defeats = { ...(a.defeats || {}), ...(b.defeats || {}) };
  out.lastSpawn = Math.max(a.lastSpawn || 0, b.lastSpawn || 0);
  out.boss = mergeBoss(a.boss, b.boss);
  return out;
}

function mergeBoss(x, y) {
  if (!x) return y ? clone(y) : null;
  if (!y) return clone(x);
  if (x.spawnedAt !== y.spawnedAt || x.id !== y.id) return clone(y.spawnedAt > x.spawnedAt ? y : x);
  const damage = {};
  for (const id of new Set([...Object.keys(x.damage || {}), ...Object.keys(y.damage || {})])) damage[id] = Math.max(x.damage?.[id] || 0, y.damage?.[id] || 0);
  const ended = [x, y].filter((z) => z.endedAt).sort((p, q) => p.endedAt - q.endedAt)[0];
  return { ...clone(x), damage, ...(ended ? { endedAt: ended.endedAt, outcome: ended.outcome } : {}) };
}

/** Écriture JSON stable (clés triées), pour comparer deux profils. */
export function canonical(o) {
  if (Array.isArray(o)) return `[${o.map(canonical).join(',')}]`;
  if (o && typeof o === 'object') return `{${Object.keys(o).sort().filter((k) => o[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`).join(',')}}`;
  return JSON.stringify(o ?? null);
}

// ---------- Totaux, série, succès ----------

/** Nombre de jours d'affilée avec au moins une révision (aujourd'hui compte s'il est commencé). */
export function streakOf(days, now) {
  let key = dayKey(now);
  if (!days[key]?.r) key = prevDayKey(key); // la série tient tant que la journée n'est pas finie
  let n = 0;
  while (days[key]?.r) {
    n++;
    key = prevDayKey(key);
  }
  return n;
}

export function bestStreakOf(days) {
  const keys = Object.keys(days).filter((k) => days[k].r).sort();
  let best = 0;
  let run = 0;
  let prev = null;
  for (const k of keys) {
    run = prev && prevDayKey(k) === prev ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }
  return best;
}

/**
 * Statistiques complètes du héros.
 * @param {object} extra données de l'appareil : decks, folders, cards, imageCards,
 *   formulaCards, mature, subjectsAssigned, bestFolderMemory
 */
export function stats(profile, now, extra = {}) {
  const sum = { xp: 0, reviews: 0, correct: 0, sessions: 0, perfect: 0, imports: 0, early: 0 };
  const subjectXp = {};
  for (const c of Object.values(profile.counters || {})) {
    for (const k of Object.keys(sum)) sum[k] += c[k] || 0;
    for (const [s, v] of Object.entries(c.subjectXp || {})) subjectXp[s] = (subjectXp[s] || 0) + v;
  }
  const upToDateDays = Object.values(profile.days || {}).filter((d) => d.up).length;
  const wins = defeatCounts(profile);
  const bossXp = Object.values(profile.defeats || {}).reduce((n, id) => n + (bossById(id)?.xp || 0), 0);
  const achXp = Object.keys(profile.unlocked || {}).reduce((n, id) => n + (achievementById(id)?.xp || 0), 0);
  const xp = sum.xp + upToDateDays * XP.upToDate + bossXp + achXp;
  const level = levelFromXp(xp);
  return {
    ...extra,
    ...sum,
    xp,
    level,
    nextLevelXp: xpForLevel(level + 1),
    levelXp: xpForLevel(level),
    title: titleFor(level),
    subjectXp,
    upToDateDays,
    streak: streakOf(profile.days || {}, now),
    bestStreak: bestStreakOf(profile.days || {}),
    wins,
    bossesDefeated: Object.keys(profile.defeats || {}).length,
    distinctBosses: Object.keys(wins).length,
  };
}

const TIER_XP = { bronze: 50, argent: 150, or: 400, legendaire: 1000 };
const ach = (id, category, tier, title, desc, value, goal) => ({ id, category, tier, title, desc, xp: TIER_XP[tier], value, goal });
const ranksIn = (s, rank) => Object.values(s.subjectXp || {}).filter((x) => x >= SUBJECT_RANKS.find((r) => r.id === rank).xp).length;

export const ACHIEVEMENTS = [
  // Régularité
  ach('first-day', 'Régularité', 'bronze', 'Première flamme', 'Réviser pour la première fois.', (s) => s.reviews, 1),
  ach('streak-3', 'Régularité', 'bronze', 'Trois soleils', 'Réviser 3 jours d’affilée.', (s) => s.bestStreak, 3),
  ach('streak-7', 'Régularité', 'argent', 'Semaine de l’apprenti', 'Réviser 7 jours d’affilée.', (s) => s.bestStreak, 7),
  ach('streak-30', 'Régularité', 'or', 'Lune du chevalier', 'Réviser 30 jours d’affilée.', (s) => s.bestStreak, 30),
  ach('streak-100', 'Régularité', 'legendaire', 'Centurion du savoir', 'Réviser 100 jours d’affilée.', (s) => s.bestStreak, 100),
  ach('uptodate-1', 'Régularité', 'bronze', 'Table rase', 'Finir toutes les révisions du jour.', (s) => s.upToDateDays, 1),
  ach('uptodate-7', 'Régularité', 'argent', 'Discipline', 'Être à jour 7 jours (pas forcément d’affilée).', (s) => s.upToDateDays, 7),
  ach('uptodate-30', 'Régularité', 'or', 'Ordre impeccable', 'Être à jour 30 jours.', (s) => s.upToDateDays, 30),
  ach('early', 'Régularité', 'bronze', 'Lève-tôt', 'Réviser avant 8 h du matin.', (s) => s.early, 1),
  // Volume
  ach('reviews-50', 'Savoir', 'bronze', 'Premières pages', 'Faire 50 révisions.', (s) => s.reviews, 50),
  ach('reviews-500', 'Savoir', 'argent', 'Rat de bibliothèque', 'Faire 500 révisions.', (s) => s.reviews, 500),
  ach('reviews-2500', 'Savoir', 'or', 'Érudit', 'Faire 2 500 révisions.', (s) => s.reviews, 2500),
  ach('reviews-10000', 'Savoir', 'legendaire', 'Archiviste légendaire', 'Faire 10 000 révisions.', (s) => s.reviews, 10000),
  // Maîtrise
  ach('mature-1', 'Maîtrise', 'bronze', 'Souvenir gravé', 'Avoir une carte acquise (revient dans 21 jours ou plus).', (s) => s.mature || 0, 1),
  ach('mature-50', 'Maîtrise', 'argent', 'Mémoire de pierre', 'Avoir 50 cartes acquises.', (s) => s.mature || 0, 50),
  ach('mature-250', 'Maîtrise', 'or', 'Palais de la mémoire', 'Avoir 250 cartes acquises.', (s) => s.mature || 0, 250),
  ach('mature-1000', 'Maîtrise', 'legendaire', 'Bibliothèque vivante', 'Avoir 1 000 cartes acquises.', (s) => s.mature || 0, 1000),
  ach('perfect-1', 'Maîtrise', 'argent', 'Coup d’œil d’aigle', 'Une séance d’au moins 20 cartes avec 90 % de réussite.', (s) => s.perfect, 1),
  ach('perfect-10', 'Maîtrise', 'or', 'Esprit affûté', '10 séances d’au moins 20 cartes avec 90 % de réussite.', (s) => s.perfect, 10),
  ach('retention', 'Maîtrise', 'or', 'Mémoire d’éléphant', 'Un dossier d’au moins 50 cartes étudiées retenu à 90 %.', (s) => (s.bestFolderMemory || 0) >= 0.9 ? 1 : 0, 1),
  // Création
  ach('deck-1', 'Création', 'bronze', 'Scribe', 'Créer un premier paquet.', (s) => s.decks || 0, 1),
  ach('cards-100', 'Création', 'bronze', 'Copiste', 'Avoir 100 cartes.', (s) => s.cards || 0, 100),
  ach('cards-500', 'Création', 'or', 'Grand bibliothécaire', 'Avoir 500 cartes.', (s) => s.cards || 0, 500),
  ach('images-10', 'Création', 'argent', 'Enlumineur', 'Avoir 10 cartes avec une image.', (s) => s.imageCards || 0, 10),
  ach('formulas-10', 'Création', 'argent', 'Alchimiste des symboles', 'Avoir 10 cartes avec une formule.', (s) => s.formulaCards || 0, 10),
  ach('folders-3', 'Création', 'bronze', 'Bibliothécaire', 'Ranger tes paquets dans 3 dossiers.', (s) => s.folders || 0, 3),
  ach('import', 'Création', 'bronze', 'Portail de Quizlet', 'Importer un set.', (s) => s.imports, 1),
  // Spécialisation
  ach('subject-1', 'Spécialisation', 'bronze', 'Vocation', 'Donner une matière à un dossier.', (s) => s.subjectsAssigned || 0, 1),
  ach('rank-adepte', 'Spécialisation', 'argent', 'Adepte', 'Atteindre le rang Adepte dans une matière.', (s) => ranksIn(s, 'adepte'), 1),
  ach('polymathe', 'Spécialisation', 'or', 'Polymathe', 'Être Adepte dans 3 matières.', (s) => ranksIn(s, 'adepte'), 3),
  ach('rank-maitre', 'Spécialisation', 'legendaire', 'Maître d’une discipline', 'Atteindre le rang Maître dans une matière.', (s) => ranksIn(s, 'maitre'), 1),
  // Combat
  ach('boss-1', 'Combat', 'argent', 'Premier triomphe', 'Vaincre un boss.', (s) => s.bossesDefeated, 1),
  ach('boss-5', 'Combat', 'or', 'Chasseur de monstres', 'Vaincre 5 boss.', (s) => s.bossesDefeated, 5),
  ach('dragon', 'Combat', 'legendaire', 'Tueur de dragon', 'Vaincre le Dragon des Concours.', (s) => s.wins?.dragon || 0, 1),
  ach('bestiaire', 'Combat', 'legendaire', 'Bestiaire complet', 'Vaincre chacun des 6 boss.', (s) => s.distinctBosses, BOSSES.length),
  // Niveaux
  ach('level-10', 'Niveaux', 'argent', 'Initié', 'Atteindre le niveau 10.', (s) => s.level, 10),
  ach('level-25', 'Niveaux', 'or', 'Mage confirmé', 'Atteindre le niveau 25.', (s) => s.level, 25),
  ach('level-50', 'Niveaux', 'legendaire', 'Sage légendaire', 'Atteindre le niveau 50.', (s) => s.level, 50),
];
export function achievementById(id) {
  return ACHIEVEMENTS.find((a) => a.id === id) || null;
}

/**
 * Débloque les succès atteints (définitifs) et renvoie les nouveaux.
 * Répète tant que l'XP des nouveaux succès en débloque d'autres (niveaux).
 */
export function unlockAchievements(profile, now, extra = {}) {
  let p = profile;
  const fresh = [];
  for (let round = 0; round < 4; round++) {
    const s = stats(p, now, extra);
    const add = ACHIEVEMENTS.filter((a) => !p.unlocked?.[a.id] && a.value(s) >= a.goal);
    if (!add.length) break;
    p = clone(p);
    for (const a of add) {
      p.unlocked[a.id] = now;
      fresh.push(a);
    }
  }
  return { profile: p, fresh };
}

/** Objets débloqués et pourquoi les autres ne le sont pas encore. */
export function itemStatus(s, profile) {
  const out = new Map();
  for (const item of ITEMS) {
    const src = item.source;
    let ok = false;
    let hint = '';
    if (src.type === 'default') ok = true;
    else if (src.type === 'level') {
      ok = s.level >= src.level;
      hint = `Niveau ${src.level}`;
    } else if (src.type === 'achievement') {
      ok = Boolean(profile.unlocked?.[src.id]);
      hint = `Succès « ${achievementById(src.id)?.title} »`;
    } else if (src.type === 'subject') {
      const rank = SUBJECT_RANKS.find((r) => r.id === src.rank);
      ok = (s.subjectXp[src.subject] || 0) >= rank.xp;
      hint = `${subjectById(src.subject).label} : rang ${rank.label}`;
    } else if (src.type === 'boss') {
      ok = (s.wins[src.boss] || 0) >= src.wins;
      hint = `${src.wins === 1 ? 'Vaincre' : 'Vaincre une 2e fois'} : ${bossById(src.boss).name}`;
    }
    out.set(item.id, { ok, hint });
  }
  return out;
}

/** Apparence affichée : objets choisis s'ils sont débloqués, sinon ceux de départ. */
export function effectiveLook(profile, status) {
  const look = { ...DEFAULT_LOOK, ...(profile.look || {}) };
  for (const slot of SLOTS) {
    const id = look[slot.id];
    if (id && !status.get(id)?.ok) look[slot.id] = DEFAULT_LOOK[slot.id];
  }
  return look;
}
