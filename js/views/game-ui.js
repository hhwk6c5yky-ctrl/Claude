// Éléments d'interface du jeu : bandeau du héros, carte du boss, célébrations.
import * as G from '../game.js';
import { badgeSVG, bossSVG, heroSVG, itemSVG, svgEl } from '../art.js';
import { h, plural } from '../ui.js';
import { navigate } from '../router.js';
import { formatDuration } from '../srs.js';

const flame = () => svgEl('<svg viewBox="0 0 12 15" width="11" height="14" aria-hidden="true" style="vertical-align:-2px"><path d="M6 0 q6 5 4 10 q-1 4 -4 4 q-6 0 -6 -5 q0 -4 3 -6 q0 3 2 4 q1 -3 1 -7z" fill="currentColor"/></svg>');

/** Bandeau du héros (accueil). */
export function heroBanner(state) {
  const s = state.stats;
  const span = Math.max(1, s.nextLevelXp - s.levelXp);
  const pct = Math.min(100, ((s.xp - s.levelXp) / span) * 100);
  return h(
    'button.hero-banner',
    { type: 'button', onclick: () => navigate('hero'), 'aria-label': `${state.name}, niveau ${s.level}. Voir mon héros` },
    svgEl(heroSVG(state.look, { size: 74, label: state.name })),
    h(
      'span.hero-info',
      h('span.hero-name', h('span.level-badge', String(s.level)), h('strong', state.name), h('span', s.title)),
      h('span.xp-bar', h('span.xp-fill', { style: { width: `${pct}%` } })),
      h(
        'span.xp-text',
        h('span', `${(s.xp - s.levelXp).toLocaleString('fr-FR')} / ${span.toLocaleString('fr-FR')} XP`),
        s.streak ? h('span.streak', flame(), ` ${plural(s.streak, 'jour')}`) : h('span', 'Révise aujourd’hui pour lancer ta série'),
      ),
    ),
  );
}

/** Carte du boss en cours, ou null. */
export function bossCard(state, now = Date.now()) {
  const b = state.profile.boss;
  if (!b || b.endedAt || now >= b.expiresAt) return null;
  const meta = G.bossById(b.id);
  const hp = Math.max(0, b.maxHp - G.bossDamage(b));
  return h(
    'button.boss-card',
    { type: 'button', onclick: () => navigate('hero/bestiaire'), 'aria-label': `${meta.name} : ${hp} points de vie sur ${b.maxHp}` },
    svgEl(bossSVG(b.id, { size: 112, label: meta.name })),
    h(
      'span.boss-info',
      h('span.boss-kicker', `Un ${meta.kind.toLowerCase()} rôde`),
      h('span.boss-name', meta.name),
      h('span.hp-bar', h('span.hp-fill', { style: { width: `${(hp / b.maxHp) * 100}%` } })),
      h('span.boss-meta', h('span', `${hp} / ${b.maxHp} PV`), h('span', `s’enfuit dans ${formatDuration(b.expiresAt - now)}`)),
      h('span.small.muted', 'Chaque carte à revoir bien répondue lui inflige des dégâts.'),
    ),
  );
}

// ---------- Célébrations (une à la fois) ----------

const queue = [];
let showing = false;
let deferred = false;

export function celebrate(events) {
  queue.push(...events);
  if (!showing && !deferred) showNext();
}

/** Pendant une séance, les célébrations attendent la fin pour ne pas couper la concentration. */
export function deferCelebrations(on) {
  deferred = on;
  if (!on && !showing) showNext();
}

/** Regroupe : un seul « niveau supérieur » (le dernier atteint), un seul panneau de succès. */
function takeNext() {
  const order = ['level', 'achievement', 'boss-defeated', 'boss-spawn', 'boss-fled'];
  queue.sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
  const ev = queue.shift();
  if (!ev) return null;
  if (ev.type === 'level') {
    const more = queue.filter((e) => e.type === 'level');
    for (const e of more) queue.splice(queue.indexOf(e), 1);
    const all = [ev, ...more];
    const top = all.reduce((a, b) => (b.level > a.level ? b : a));
    return { ...top, items: [...new Map(all.flatMap((e) => e.items).map((i) => [i.id, i])).values()], from: Math.min(...all.map((e) => e.level)) };
  }
  if (ev.type === 'achievement') {
    const more = queue.filter((e) => e.type === 'achievement');
    for (const e of more) queue.splice(queue.indexOf(e), 1);
    return { type: 'achievements', list: [ev, ...more].map((e) => e.achievement) };
  }
  return ev;
}

function rewards(items) {
  if (!items?.length) return null;
  return h(
    'div.reward-list',
    items.map((i) => h('div.reward', svgEl(itemSVG(i, { size: 64 })), h('span', i.name))),
  );
}

function showNext() {
  const ev = takeNext();
  if (!ev) {
    showing = false;
    return;
  }
  showing = true;
  let content;
  if (ev.type === 'achievements' && ev.list.length === 1) {
    const a = ev.list[0];
    const item = G.ITEMS.find((i) => i.source.type === 'achievement' && i.source.id === a.id);
    content = [
      h('p.celebrate-kicker', 'Succès débloqué'),
      svgEl(badgeSVG(a, { size: 84 })),
      h('h2', a.title),
      h('p', a.desc),
      h('p.small.muted', `+${a.xp} XP`),
      item ? h('p.small', 'Nouvel objet pour ton héros :') : null,
      item ? rewards([item]) : null,
    ];
  } else if (ev.type === 'achievements') {
    const items = G.ITEMS.filter((i) => i.source.type === 'achievement' && ev.list.some((a) => a.id === i.source.id));
    content = [
      h('p.celebrate-kicker', `${ev.list.length} succès débloqués`),
      h(
        'div.ach-list',
        ev.list.map((a) => h('div.ach-mini', svgEl(badgeSVG(a, { size: 40 })), h('div', h('strong', a.title), h('span.small.muted', ` · +${a.xp} XP`), h('div.small', a.desc)))),
      ),
      items.length ? h('p.small', 'Nouvel objet pour ton héros :') : null,
      rewards(items),
    ];
  } else if (ev.type === 'level') {
    content = [
      h('p.celebrate-kicker', 'Niveau supérieur'),
      h('span.level-badge', { style: { width: '64px', height: '64px', fontSize: '1.6rem' } }, String(ev.level)),
      h('h2', ev.title),
      h('p', ev.from < ev.level ? `Tu passes du niveau ${ev.from - 1} au niveau ${ev.level}. Continue à réviser un peu chaque jour : c’est ça qui fixe les souvenirs.` : `Tu passes au niveau ${ev.level}. Continue à réviser un peu chaque jour : c’est ça qui fixe les souvenirs.`),
      ev.items.length ? h('p.small', ev.items.length > 1 ? 'Nouveaux objets :' : 'Nouvel objet :') : null,
      rewards(ev.items),
    ];
  } else if (ev.type === 'boss-spawn') {
    content = [
      h('p.celebrate-kicker', 'Un boss apparaît'),
      svgEl(bossSVG(ev.boss.id, { size: 200, label: ev.boss.name })),
      h('h2', ev.boss.name),
      h('p', h('em', ev.boss.lore)),
      h('p.small', `${ev.state.maxHp} points de vie. Chaque carte à revoir bien répondue lui inflige des dégâts (Correct : 10, Facile : 12, Difficile : 6). Il s’enfuit dans 4 jours.`),
    ];
  } else if (ev.type === 'boss-defeated') {
    content = [
      h('p.celebrate-kicker', 'Victoire'),
      svgEl(bossSVG(ev.boss.id, { size: 180, label: ev.boss.name })),
      h('h2', `${ev.boss.name} est vaincu !`),
      h('p.small.muted', `+${ev.xp} XP`),
      ev.items.length ? h('p.small', 'Butin :') : h('p.small', 'Tu as déjà tout son butin. Bravo pour la régularité !'),
      rewards(ev.items),
    ];
  } else if (ev.type === 'boss-fled') {
    content = [
      h('p.celebrate-kicker', 'Le boss s’est enfui'),
      svgEl(bossSVG(ev.boss.id, { size: 150, label: ev.boss.name })),
      h('h2', `${ev.boss.name} a pris la fuite`),
      h('p', 'Il reviendra. Quelques révisions chaque jour suffisent pour le vaincre la prochaine fois.'),
    ];
  } else {
    showNext();
    return;
  }
  const close = () => {
    overlay.remove();
    document.removeEventListener('keydown', onKey, true);
    showNext();
  };
  const onKey = (e) => {
    if (e.key === 'Escape' || e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };
  const btn = h('button.btn.primary', { type: 'button', onclick: close }, queue.length ? 'Suivant' : 'Continuer');
  const overlay = h('div.celebrate', { role: 'dialog', 'aria-modal': 'true', onclick: (e) => e.target === overlay && close() }, h('div.celebrate-box', content, btn));
  document.addEventListener('keydown', onKey, true);
  document.body.append(overlay);
  btn.focus();
}
