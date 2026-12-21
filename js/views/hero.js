// Page du héros : apparence, spécialisations, succès, bestiaire, et règles du jeu.
import * as G from '../game.js';
import { heroState, saveLook } from '../game-store.js';
import { badgeSVG, bossSVG, heroSVG, itemSVG, subjectSVG, svgEl } from '../art.js';
import { h, plural, toast } from '../ui.js';
import { screen } from './common.js';
import { bossCard } from './game-ui.js';

const TABS = [
  { id: 'apparence', label: 'Apparence' },
  { id: 'matieres', label: 'Spécialisations' },
  { id: 'succes', label: 'Succès' },
  { id: 'bestiaire', label: 'Bestiaire' },
  { id: 'regles', label: 'Règles' },
];

export async function heroView({ tab = 'apparence' } = {}) {
  let state = await heroState();
  if (!TABS.some((t) => t.id === tab)) tab = 'apparence';
  const portrait = h('div.hero-portrait');
  const paintPortrait = () => portrait.replaceChildren(svgEl(heroSVG(state.look, { size: 260, label: state.name })));
  paintPortrait();

  const s = state.stats;
  const span = Math.max(1, s.nextLevelXp - s.levelXp);
  const unlockedCount = Object.keys(state.profile.unlocked || {}).length;

  const nameInput = h('input.input', { id: 'hero-name', type: 'text', value: state.name, maxlength: 24, autocomplete: 'off', 'aria-label': 'Nom de ton héros', style: { maxWidth: '220px', textAlign: 'center' } });
  nameInput.addEventListener('change', async () => {
    const name = nameInput.value.trim().slice(0, 24) || 'Héros';
    await saveLook({ name });
    state = await heroState();
    toast('Nom enregistré.');
  });

  const top = h(
    'section.hero-top',
    portrait,
    nameInput,
    h('div.hero-title-line', h('span.level-badge', String(s.level)), h('h2', s.title)),
    h(
      'div.hero-progress',
      h('div.xp-bar', h('span.xp-fill', { style: { width: `${Math.min(100, ((s.xp - s.levelXp) / span) * 100)}%` } })),
      h('div.xp-text', h('span', `${(s.xp - s.levelXp).toLocaleString('fr-FR')} / ${span.toLocaleString('fr-FR')} XP vers le niveau ${s.level + 1}`), h('span', `${s.xp.toLocaleString('fr-FR')} XP au total`)),
    ),
    h(
      'div.stat-row',
      stat(s.streak, 'jours d’affilée'),
      stat(s.bestStreak, 'meilleure série'),
      stat(s.reviews.toLocaleString('fr-FR'), 'révisions'),
      stat(s.mature || 0, 'cartes acquises'),
      stat(`${unlockedCount}/${G.ACHIEVEMENTS.length}`, 'succès'),
      stat(s.bossesDefeated, 'boss vaincus'),
    ),
  );

  const panel = h('div.hero-panel');
  const tabsEl = h('div.tabs', { role: 'tablist', 'aria-label': 'Sections du héros' });
  const showTab = (id) => {
    tab = id;
    for (const b of tabsEl.children) b.setAttribute('aria-selected', String(b.dataset.id === id));
    panel.replaceChildren(...renderTab(id));
  };
  for (const t of TABS) tabsEl.append(h('button.tab', { type: 'button', role: 'tab', dataset: { id: t.id }, onclick: () => showTab(t.id) }, t.label));

  const renderTab = (id) => {
    if (id === 'apparence') return wardrobe();
    if (id === 'matieres') return subjects();
    if (id === 'succes') return achievements();
    if (id === 'bestiaire') return bestiary();
    return rules();
  };

  // ----- Apparence -----
  const wardrobe = () => {
    const out = [];
    const equip = async (slot, id) => {
      await saveLook({ [slot]: id });
      state = await heroState();
      paintPortrait();
      showTab('apparence');
    };
    for (const slot of G.SLOTS) {
      const items = G.ITEMS.filter((i) => i.slot === slot.id);
      const optional = ['cape', 'familiar', 'aura', 'head'].includes(slot.id);
      const grid = h('div.item-grid');
      if (optional) {
        grid.append(h('button.item-btn', { type: 'button', 'aria-pressed': String(!state.look[slot.id]), onclick: () => equip(slot.id, null) }, h('span', { style: { height: '64px', display: 'grid', placeItems: 'center', fontSize: '1.6rem', color: 'var(--muted)' } }, '∅'), 'Aucun'));
      }
      for (const item of items) {
        const st = state.status.get(item.id);
        grid.append(
          h(
            'button.item-btn',
            {
              type: 'button',
              disabled: !st.ok,
              'aria-pressed': String(state.look[slot.id] === item.id),
              title: st.ok ? item.name : `Pour débloquer : ${st.hint}`,
              onclick: () => equip(slot.id, item.id),
            },
            svgEl(itemSVG(item, { size: 64 })),
            h('span', item.name),
            st.ok ? null : h('span.lock', st.hint),
          ),
        );
      }
      out.push(h('h3.slot-title', slot.label), grid);
    }
    const swatches = (list, key, label) =>
      h(
        'div.field',
        h('span.label', label),
        h(
          'div.swatches',
          list.map((c) => h('button.swatch', { type: 'button', title: c.label, 'aria-label': c.label, 'aria-pressed': String(state.look[key] === c.id), style: { background: c.color }, onclick: () => equip(key, c.id) })),
        ),
      );
    out.unshift(h('div.form', swatches(G.SKINS, 'skin', 'Teint'), swatches(G.HAIRS, 'hair', 'Cheveux')));
    return out;
  };

  // ----- Spécialisations -----
  const subjects = () => [
    h('p.small.muted', 'Donne une matière à tes dossiers (sur la page d’un dossier, champ « Matière »). Les révisions de ce dossier font progresser ta spécialisation et débloquent ses objets : une tenue au rang Adepte, un objet en main au rang Expert, une coiffe au rang Maître.'),
    ...G.SUBJECTS.map((sub) => {
      const xp = s.subjectXp[sub.id] || 0;
      const rank = G.subjectRank(xp);
      const next = G.SUBJECT_RANKS.find((r) => xp < r.xp);
      const from = rank ? rank.xp : 0;
      const pct = next ? ((xp - from) / (next.xp - from)) * 100 : 100;
      const items = G.ITEMS.filter((i) => i.source.subject === sub.id);
      return h(
        'div.subject-card',
        h('div.subject-head', svgEl(subjectSVG(sub.id, { size: 30 })), h('strong', sub.label), h('span.small.muted', rank ? rank.label : 'Pas encore de rang')),
        h('div.xp-bar', h('span.xp-fill', { style: { width: `${pct}%` } })),
        h('div.xp-text', h('span', `${xp.toLocaleString('fr-FR')} XP`), h('span', next ? `${next.label} à ${next.xp.toLocaleString('fr-FR')} XP` : 'Rang maximal')),
        h('div.rank-items', items.map((i) => {
          const el = svgEl(itemSVG(i, { size: 44 }));
          if (!state.status.get(i.id).ok) el.classList.add('off');
          el.setAttribute('role', 'img');
          el.setAttribute('aria-label', `${i.name} (${G.SUBJECT_RANKS.find((r) => r.id === i.source.rank).label})`);
          return el;
        })),
      );
    }),
  ];

  // ----- Succès -----
  const achievements = () => {
    const cats = [...new Set(G.ACHIEVEMENTS.map((a) => a.category))];
    return cats.flatMap((cat) => [
      h('h3.slot-title', cat),
      h(
        'div.ach-grid',
        G.ACHIEVEMENTS.filter((a) => a.category === cat).map((a) => {
          const done = Boolean(state.profile.unlocked?.[a.id]);
          const value = Math.min(a.goal, a.value(s));
          return h(
            'div',
            { class: `ach${done ? '' : ' locked'}` },
            svgEl(badgeSVG(a, { unlocked: done, size: 44 })),
            h(
              'div',
              h('div.ach-title', a.title),
              h('div.ach-desc', a.desc, ` · ${a.xp} XP`),
              done ? h('div.ach-desc', `Obtenu le ${new Date(state.profile.unlocked[a.id]).toLocaleDateString('fr-FR')}`) : h('div.ach-progress', { title: `${value} / ${a.goal}` }, h('span', { style: { width: `${(value / a.goal) * 100}%` } })),
            ),
          );
        }),
      ),
    ]);
  };

  // ----- Bestiaire -----
  const bestiary = () => {
    const current = bossCard(state);
    return [
      current ? h('div', h('h3.slot-title', 'Boss en cours'), current) : h('p.small.muted', 'Aucun boss en ce moment. Un boss est un événement : une semaine au moins entre deux, deux semaines au plus, choisi selon ton niveau.'),
      h('h3.slot-title', 'Bestiaire'),
      h(
        'div.bestiary',
        G.BOSSES.map((b) => {
          const wins = s.wins[b.id] || 0;
          const known = wins > 0 || state.profile.boss?.id === b.id;
          const drops = G.ITEMS.filter((i) => i.source.boss === b.id);
          return h(
            'div',
            { class: `beast${known ? '' : ' unknown'}` },
            svgEl(bossSVG(b.id, { size: 200, label: known ? b.name : 'Boss inconnu' })),
            h('strong', known ? b.name : '???'),
            h('span.small.muted', s.level >= b.minLevel ? (wins ? `Vaincu ${plural(wins, 'fois', 'fois')}` : 'Jamais vaincu') : `Apparaît à partir du niveau ${b.minLevel}`),
            known ? h('span.small', h('em', b.lore)) : null,
            h('div.rank-items', drops.map((i) => {
              const el = svgEl(itemSVG(i, { size: 44 }));
              if (!state.status.get(i.id).ok) el.classList.add('off');
              return el;
            })),
          );
        }),
      ),
    ];
  };

  // ----- Règles -----
  const rules = () => [
    h(
      'div.panel',
      h('h2', 'Comment progresser'),
      h('p', 'Mnémo est fait pour apprendre vite et durablement, pas pour y passer des heures. Tout est pensé pour récompenser la régularité, pas le temps passé.'),
      h(
        'ul',
        h('li', h('strong', 'Cartes à revoir : '), `${G.XP.review[3]} XP par bonne réponse (${G.XP.review[1]} XP même si tu te trompes : l’effort compte).`),
        h('li', h('strong', 'Même carte revue le même jour : '), `${G.XP.repeat} XP seulement (inutile de tourner en boucle).`),
        h('li', h('strong', 'Être à jour : '), `+${G.XP.upToDate} XP le jour où tu finis toutes tes révisions.`),
        h('li', h('strong', 'Entraînement libre : '), `${G.XP.practice} XP par carte sue, au plus ${G.XP.practiceDailyCap} XP par jour.`),
        h('li', h('strong', 'Boss : '), 'un par semaine ou deux, pas plus. Ils ne prennent des dégâts que via les cartes à revoir (pas les erreurs) et leurs PV sont calés sur ton rythme : il faut 1 à 3 jours de révisions complètes, sur les 4 avant leur fuite.'),
        h('li', h('strong', 'Spécialisations : '), 'les révisions d’un dossier avec une matière comptent pour cette matière.'),
      ),
      h('p.small.muted', 'Quand tout est à jour, la meilleure chose à faire est de revenir demain : c’est l’espacement qui fixe les souvenirs.'),
    ),
  ];

  showTab(tab);

  const body = h('div.hero-page', top, tabsEl, panel);
  return { el: screen({ title: 'Mon héros', back: '', body, className: 'hero-screen' }) };
}

function stat(value, label) {
  return h('div.stat', h('strong', String(value)), h('span', label));
}

export function heroTabView({ tab }) {
  return heroView({ tab });
}

