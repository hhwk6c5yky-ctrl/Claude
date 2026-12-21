import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';

const T0 = new Date(2026, 2, 10, 18, 0, 0).getTime();
const DAY = 864e5;

test('niveaux : courbe croissante, titres', () => {
  assert.equal(G.levelFromXp(0), 1);
  assert.equal(G.levelFromXp(G.xpForLevel(10)), 10);
  assert.equal(G.levelFromXp(G.xpForLevel(10) - 1), 9);
  for (let l = 2; l < 60; l++) assert.ok(G.xpForLevel(l + 1) - G.xpForLevel(l) >= G.xpForLevel(l) - G.xpForLevel(l - 1));
  assert.equal(G.titleFor(1), 'Apprenti');
  assert.equal(G.titleFor(22), 'Érudit');
});

test('XP : la révision prévue rapporte, la répétition du jour presque rien', () => {
  let p = G.emptyProfile();
  ({ profile: p } = G.applyReview(p, 'tel', T0, { rating: 3, subject: 'maths' }));
  ({ profile: p } = G.applyReview(p, 'tel', T0 + 60e3, { rating: 1, repeat: true, subject: 'maths' }));
  const s = G.stats(p, T0);
  assert.equal(s.xp, 10 + 1);
  assert.equal(s.reviews, 2);
  assert.equal(s.subjectXp.maths, 11);
});

test('entraînement libre plafonné à 40 XP par jour', () => {
  let p = G.emptyProfile();
  let total = 0;
  for (let i = 0; i < 100; i++) {
    const r = G.applyPractice(p, 'pc', T0 + i, true);
    p = r.profile;
    total += r.gained;
  }
  assert.equal(total, 40);
  const next = G.applyPractice(p, 'pc', T0 + DAY, true);
  assert.equal(next.gained, 1, 'le lendemain, ça repart');
});

test('annuler une réponse retire exactement ce qu’elle a donné', () => {
  let p = G.emptyProfile();
  const before = G.canonical(G.stats(p, T0));
  const { profile, delta } = G.applyReview(p, 'tel', T0, { rating: 4, subject: 'fr' });
  p = G.revertReview(profile, 'tel', T0, delta);
  const after = G.stats(p, T0);
  assert.equal(after.xp, 0);
  assert.equal(after.reviews, 0);
  assert.equal(after.subjectXp.fr, 0);
  assert.notEqual(before, null);
});

test('bonus « à jour » une fois par jour', () => {
  let p = G.emptyProfile();
  p = G.markUpToDate(p, T0);
  p = G.markUpToDate(p, T0 + 3600e3);
  assert.equal(G.stats(p, T0).xp, 50);
});

test('série de jours', () => {
  let p = G.emptyProfile();
  for (let d = 0; d < 5; d++) ({ profile: p } = G.applyReview(p, 'x', T0 + d * DAY, { rating: 3 }));
  assert.equal(G.streakOf(p.days, T0 + 4 * DAY), 5);
  assert.equal(G.streakOf(p.days, T0 + 5 * DAY), 5, 'la journée en cours ne casse pas la série');
  assert.equal(G.streakOf(p.days, T0 + 6 * DAY), 0, 'un jour sauté la casse');
  assert.equal(G.bestStreakOf(p.days), 5);
});

test('boss : apparition, dégâts seulement sur les révisions prévues, victoire', () => {
  let p = G.emptyProfile();
  p = G.maybeSpawnBoss(p, T0, 1, 20, () => 0);
  assert.equal(p.boss, null, 'pas de boss avant 30 révisions');
  p = G.maybeSpawnBoss(p, T0, 1, 30, () => 0);
  assert.equal(p.boss.id, 'gobelin');
  assert.equal(p.boss.maxHp, 300 + 20);
  const again = G.maybeSpawnBoss(p, T0 + 3600e3, 1, 30, () => 0);
  assert.equal(again.boss.spawnedAt, p.boss.spawnedAt, 'un seul boss à la fois');
  ({ profile: p } = G.applyReview(p, 'tel', T0, { rating: 3, repeat: true }));
  assert.equal(G.bossDamage(p.boss), 0, 'répétition du jour : pas de dégâts');
  for (let i = 0; i < 32; i++) ({ profile: p } = G.applyReview(p, 'tel', T0 + i, { rating: 3 }));
  assert.equal(p.boss.outcome, 'defeated');
  const s = G.stats(p, T0);
  assert.equal(s.wins.gobelin, 1);
  const items = G.itemStatus(s, p);
  assert.ok(items.get('dague-gobeline').ok);
  assert.ok(!items.get('bonnet-gobelin').ok, 'le 2e objet demande une 2e victoire');
});

test('boss : il s’enfuit au bout de 4 jours, un nouveau peut venir', () => {
  let p = G.maybeSpawnBoss(G.emptyProfile(), T0, 30, 50, () => 0.99);
  assert.ok(p.boss);
  p = G.settleBoss(p, T0 + G.BOSS_DURATION + 1);
  assert.equal(p.boss.outcome, 'fled');
  const t = T0 + G.BOSS_DURATION + 2;
  assert.ok(G.maybeSpawnBoss(p, t, 30, 50, () => 0).boss.endedAt, 'pas de nouveau boss avant une semaine');
  assert.ok(G.maybeSpawnBoss(p, T0 + G.BOSS_MIN_GAP, 30, 50, () => 0.5).boss.endedAt, 'une chance sur quatre par jour ensuite');
  assert.ok(!G.maybeSpawnBoss(p, T0 + G.BOSS_MIN_GAP, 30, 50, () => 0.1).boss.endedAt, 'nouveau boss');
  assert.ok(!G.maybeSpawnBoss(p, T0 + G.BOSS_MAX_GAP, 30, 50, () => 0.99).boss.endedAt, 'forcément au bout de deux semaines');
});

test('boss : rare (environ un tous les 10 jours) et même tirage sur tous les appareils', () => {
  let p = G.emptyProfile();
  let spawns = 0;
  // 200 jours, 3 vérifications par jour (ouverture + fins de séance), le boss fuit à chaque fois
  for (let d = 0; d < 200; d++) {
    for (const h of [8, 13, 20]) {
      const now = T0 + d * DAY + h * 3600e3;
      const q = G.maybeSpawnBoss(G.settleBoss(p, now), now, 30, 100);
      if (q.lastSpawn !== p.lastSpawn) spawns++;
      p = q;
    }
  }
  assert.ok(spawns >= 12 && spawns <= 25, `${spawns} boss en 200 jours`);
});

test('boss : PV calés sur ton rythme habituel', () => {
  let p = G.emptyProfile();
  for (let d = 0; d < 7; d++) p.days[G.dayKey(T0 - d * DAY)] = { r: 200, up: 1 };
  p = G.maybeSpawnBoss(p, T0, 25, 1000, () => 0.99);
  const b = G.bossById(p.boss.id);
  assert.equal(p.boss.maxHp, Math.round(b.days * 10 * 200), '200 cartes par jour → plusieurs jours de travail');
});

test('fusion de deux appareils : rien n’est perdu, et c’est symétrique', () => {
  let tel = G.emptyProfile();
  let pc = G.emptyProfile();
  tel = G.maybeSpawnBoss(tel, T0, 5, 50, () => 0);
  pc = G.mergeProfiles(pc, tel);
  for (let i = 0; i < 5; i++) ({ profile: tel } = G.applyReview(tel, 'tel', T0 + i, { rating: 3, subject: 'maths' }));
  for (let i = 0; i < 3; i++) ({ profile: pc } = G.applyReview(pc, 'pc', T0 + 10 + i, { rating: 4, subject: 'en' }));
  tel.look = { ...G.DEFAULT_LOOK, hair: 'roux', at: T0 + 100 };
  pc.look = { ...G.DEFAULT_LOOK, hair: 'noir', at: T0 + 50 };
  const m1 = G.mergeProfiles(tel, pc);
  const m2 = G.mergeProfiles(pc, tel);
  assert.equal(G.canonical(m1), G.canonical(m2));
  const s = G.stats(m1, T0);
  assert.equal(s.reviews, 8);
  assert.equal(s.xp, 5 * 10 + 3 * 10);
  assert.equal(G.bossDamage(m1.boss), 5 * 10 + 3 * 12, 'dégâts des deux appareils cumulés');
  assert.equal(m1.look.hair, 'roux', 'apparence : le choix le plus récent');
  assert.equal(G.canonical(G.mergeProfiles(m1, m1)), G.canonical(m1), 'fusionner deux fois ne change rien');
});

test('succès : débloqués une seule fois, l’XP des succès compte', () => {
  let p = G.emptyProfile();
  ({ profile: p } = G.applyReview(p, 'x', T0, { rating: 3 }));
  const r = G.unlockAchievements(p, T0, { decks: 1 });
  const ids = r.fresh.map((a) => a.id);
  assert.ok(ids.includes('first-day') && ids.includes('deck-1'));
  assert.equal(G.stats(r.profile, T0).xp, 10 + 50 + 50);
  assert.equal(G.unlockAchievements(r.profile, T0, { decks: 1 }).fresh.length, 0);
  assert.ok(G.ACHIEVEMENTS.length >= 35);
  assert.equal(new Set(G.ACHIEVEMENTS.map((a) => a.id)).size, G.ACHIEVEMENTS.length);
});

test('spécialisation : rangs par matière et objets associés', () => {
  let p = G.emptyProfile();
  for (let i = 0; i < 30; i++) ({ profile: p } = G.applyReview(p, 'x', T0 + i * DAY, { rating: 3, subject: 'pc' }));
  const s = G.stats(p, T0 + 30 * DAY);
  assert.equal(G.subjectRank(s.subjectXp.pc).label, 'Adepte');
  const items = G.itemStatus(s, p);
  assert.ok(items.get('blouse-alchimiste').ok);
  assert.ok(!items.get('fiole-arcane').ok);
  assert.ok(!items.get('robe-astrale').ok, 'pas les objets des autres matières');
});

test('apparence : un objet non débloqué est remplacé par celui de départ', () => {
  const p = { ...G.emptyProfile(), look: { ...G.DEFAULT_LOOK, head: 'couronne-os', hand: 'epee' } };
  const s = G.stats(p, T0);
  const look = G.effectiveLook(p, G.itemStatus(s, p));
  assert.equal(look.head, 'capuche');
  assert.equal(look.hand, 'baton');
});

test('catalogue : chaque objet a un emplacement connu et une source valide', () => {
  const slots = new Set(G.SLOTS.map((s) => s.id));
  for (const item of G.ITEMS) {
    assert.ok(slots.has(item.slot), item.id);
    if (item.source.type === 'boss') assert.ok(G.bossById(item.source.boss), item.id);
    if (item.source.type === 'achievement') assert.ok(G.achievementById(item.source.id), item.id);
  }
  for (const b of G.BOSSES) assert.equal(G.ITEMS.filter((i) => i.source.boss === b.id).length, 2, b.id);
  for (const sub of G.SUBJECTS) assert.equal(G.ITEMS.filter((i) => i.source.subject === sub.id).length, 3, sub.id);
});
