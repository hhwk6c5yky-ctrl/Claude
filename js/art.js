// Illustrations peintes sur des planches WebP, assemblées en SVG.
import { HAIRS, SKINS } from './game.js';

const INK = '#2b1b12';
const line = (w = 2.4) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
let uidCounter = 0;
const uid = () => `a${(++uidCounter).toString(36)}`;

const sparkle = (cx, cy, r, fill = '#fff7d6', o = 0.9) =>
  `<path d="M${cx} ${cy - r} Q${cx + r * 0.18} ${cy - r * 0.18} ${cx + r} ${cy} Q${cx + r * 0.18} ${cy + r * 0.18} ${cx} ${cy + r} Q${cx - r * 0.18} ${cy + r * 0.18} ${cx - r} ${cy} Q${cx - r * 0.18} ${cy - r * 0.18} ${cx} ${cy - r}Z" fill="${fill}" opacity="${o}"/>`;

// ---------- Familiers (en bas à gauche) ----------

const FAMILIARS = ['hibou', 'corbeau', 'chat-noir', 'renard', 'golem-mini', 'dragonnet'];
const BEASTS = ['gobelin', 'golem', 'spectre', 'hydre', 'liche', 'dragon'];

// Chaque planche contient deux rangées de trois vignettes carrées.
function miniature(sheet, index, x, y, size) {
  if (index < 0) return '';
  // Atténuer le voile translucide des planches, surtout sur le thème sombre.
  const key = uid();
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${index % 3} ${Math.floor(index / 3)} 1 1" overflow="hidden">
    <defs><filter id="${key}"><feComponentTransfer><feFuncA type="linear" slope="10" intercept="-8.5"/></feComponentTransfer></filter></defs>
    <image filter="url(#${key})" href="art/${sheet}.webp" width="3" height="2"/>
  </svg>`;
}

function attr(text) {
  return String(text).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
}

// Les positions dans les planches restent indépendantes de l’ordre des récompenses.
const outfits = ['tunique', 'cotte-mailles', 'robe-archimage', 'robe-astrale', 'blouse-alchimiste',
  'armure-engrenages', 'pourpoint-barde', 'tabard-lion', 'robe-circuits', 'armure-pierre'];
const cloaks = ['cape-pourpre', 'cape-etoilee', 'cape-royale', 'cape-brume'];
const spells = ['aura-arcane', 'aura-runes', 'aura-etoiles', 'aura-necro', 'aura-flammes'];

// Coiffe : centre vertical, largeur, hauteur, sur le portrait 400 × 520.
const hats = {
  capuche: [110, 228, 213],
  'chapeau-mage': [63, 206, 135],
  'casque-chevalier': [78, 201, 157],
  'couronne-etoilee': [72, 152, 118],
  'lunettes-alchimiste': [73, 136, 116],
  'heaume-mecanique': [98, 159, 151],
  'laurier-poete': [68, 153, 114],
  'couronne-albion': [54, 153, 111],
  'visiere-runique': [90, 146, 111],
  'bonnet-gobelin': [71, 191, 131],
  'casque-hydre': [85, 172, 168],
  'couronne-os': [66, 161, 130],
};

// Objet : hauteur, position de la poignée, abscisse du manche, inclinaison.
const tools = {
  baton: [343, .55, .55, 10],
  epee: [217, .17, .50, -13],
  grimoire: [152, .48, .50, 11],
  'compas-runique': [136, .28, .50, -9],
  'fiole-arcane': [120, .33, .50, -7],
  'marteau-runique': [194, .68, .50, 18],
  'plume-enchantee': [181, .82, .39, 12],
  'bouclier-lion': [245, .36, .50, -9],
  'baton-cristal': [256, .68, .50, 12],
  'dague-gobeline': [138, .19, .5, -12],
  'lanterne-spectrale': [156, .11, .5, -5],
  trident: [335, .56, .5, 9],
};

// Les coordonnées sont exprimées en pixels de la planche originale.
const sheets = {
  body: ['tenues', outfits, 5, 307.2, 512],
  hand: ['objets', Object.keys(tools), 6, 256, 512],
  head: ['coiffes', Object.keys(hats), 4, 362, 362],
  cape: ['sortileges', [...cloaks, ...spells], 3, 418, 418],
};
sheets.aura = sheets.cape;

function layer(slot, id, cx, cy, width, height) {
  const [file, ids, cols, w, h] = sheets[slot];
  const i = ids.indexOf(id);
  if (i < 0) return '';
  const row = Math.floor(i / cols);
  const x = (i % cols) * w;
  const y = file === 'sortileges' ? [0, 410, 811][row] : row * h;
  const cut = file === 'sortileges' ? [410, 401, 403][row] : h;
  const tile = `<svg x="${cx-width/2}" y="${cy-height/2}" width="${width}" height="${height}"
    viewBox="${x} ${y} ${w} ${cut}" preserveAspectRatio="none" overflow="hidden">
    <image href="art/${file}.webp" width="${w*cols}" height="${h*Math.ceil(ids.length/cols)}" preserveAspectRatio="none"/>
  </svg>`;
  if (slot !== 'body' && slot !== 'hand') return tile;
  const key = uid();
  const alpha = slot === 'body' ? 'slope="3" intercept="-1.7"' : 'slope="10" intercept="-8.5"';
  return `<defs><filter id="${key}"><feComponentTransfer><feFuncA type="linear" ${alpha}/></feComponentTransfer></filter></defs>
    <g filter="url(#${key})">${tile}</g>`;
}

function channels(palette, id) {
  const hex = (palette.find(c => c.id === id) || palette[0]).color;
  return hex.slice(1).match(/../g).map(c => parseInt(c, 16) / 255);
}

// Le bleu de la chevelure fournit le masque. Les deux palettes conservent
// les différences de luminosité du dessin, notamment les mèches et les ombres.
function portrait(look, key) {
  const skin = channels(SKINS, look.skin);
  const hair = channels(HAIRS, look.hair);
  const tint = hair.map(c => `0 ${c*1.35} ${c*.55} 0 0`).join(' ');
  return `<defs>
    <filter id="${key}" color-interpolation-filters="sRGB">
      <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -8 0 8 0 -.16" result="mask"/>
      <feColorMatrix in="SourceGraphic" values="${tint} 0 0 0 1 0" result="hair"/>
      <feComposite in="hair" in2="mask" operator="in" result="locks"/>
      <feComponentTransfer in="SourceGraphic">
        <feFuncR type="linear" slope="${skin[0]/.95}"/>
        <feFuncG type="linear" slope="${skin[1]/.79}"/>
        <feFuncB type="linear" slope="${skin[2]/.64}"/>
      </feComponentTransfer>
      <feComposite in="locks" operator="over"/>
    </filter>
    <clipPath id="${key}-eyes">
      <path d="M173 111Q181 102 189 112Q180 115 173 111M209 112Q217 102 225 111Q217 115 209 112"/>
    </clipPath>
  </defs>
  <image x="126" y="33" width="148" height="148" filter="url(#${key})" href="art/visage.webp"/>
  <image x="126" y="33" width="148" height="148" clip-path="url(#${key}-eyes)" href="art/visage.webp"/>`;
}

function heldObject(body, hand, key) {
  const index = outfits.indexOf(body);
  const x = [273,273,268,268,273,272,275,269,266,274][index];
  const y = 309;
  const [height, grip, axis, angle] = tools[hand];
  const width = height * (hand === 'bouclier-lion' ? .61 : .5);
  const object = `<g transform="rotate(${angle} ${x} ${y})">${layer('hand', hand, x + (.5-axis)*width, y + (.5-grip)*height, width, height)}</g>`;
  if (['bouclier-lion','grimoire'].includes(hand)) return object;
  // Repasser les doigts du gant devant le manche.
  return `${object}<clipPath id="${key}"><ellipse cx="${x}" cy="${y}" rx="10" ry="9"/></clipPath>
    <g clip-path="url(#${key})">${layer('body', body, 200, 328, 220, 366)}</g>`;
}

// Axe du col de chaque tenue dans le repère du portrait (400 × 520).
const collarX = {
  tunique: 207, 'cotte-mailles': 216, 'robe-archimage': 203, 'robe-astrale': 195,
  'blouse-alchimiste': 192, 'armure-engrenages': 206, 'pourpoint-barde': 206,
  'tabard-lion': 199, 'robe-circuits': 192, 'armure-pierre': 199,
};

function dressedHead(look) {
  const head = Object.hasOwn(hats, look.head) ? look.head : null;
  const hat = head ? layer('head', head, 200, ...hats[head]) : '';
  const face = `<g transform="translate(1 5)">${portrait(look, uid())}</g>`;
  const clip = uid();
  if (head === 'capuche') {
    // Les mèches restent à l'intérieur de la capuche.
    return `${hat}<clipPath id="${clip}"><path d="M200 67C175 68 160 102 145 110L170 172H230L255 110C240 102 225 68 200 67Z"/></clipPath>
      <g clip-path="url(#${clip})">${face}</g>`;
  }
  if (head === 'chapeau-mage') {
    // L'arrière du bord passe derrière les cheveux, le galon doré devant.
    return `${hat}${face}<clipPath id="${clip}"><path d="M96 0H304V105C270 107 224 87 200 87S130 107 96 105Z"/></clipPath>
      <g clip-path="url(#${clip})">${hat}</g>`;
  }
  return face + hat;
}

export function heroSVG(look, { size = 200, label = 'Ton héros' } = {}) {
  const body = outfits.includes(look.body) ? look.body : 'tunique';
  const hand = Object.hasOwn(tools, look.hand) ? look.hand : 'baton';
  const offset = 200 - collarX[body];
  return `<svg class="hero-svg" viewBox="0 0 400 520" width="${size}" height="${Math.round(size*1.3)}" role="img" aria-label="${attr(label)}" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="200" cy="498" rx="120" ry="10" fill="#341b09" opacity=".16"/>
    ${layer('aura', look.aura, 200, 216, 397, 397)}
    ${layer('cape', look.cape, 200, 322, 380, 348)}
    <g transform="translate(${offset} 0)">${layer('body', body, 200, 328, 220, 366)}</g>
    ${dressedHead(look)}
    <g transform="translate(${offset} 0)">${heldObject(body, hand, uid())}</g>
    ${miniature('familiers', FAMILIARS.indexOf(look.familiar), 0, 350, 155)}
  </svg>`;
}

export function itemSVG(item, { size = 64 } = {}) {
  const { slot, id } = item;
  // Recadrer les objets courts dans leur case sans les déformer.
  const scale = { grimoire: 1.34, 'fiole-arcane': 1.2, 'bouclier-lion': 1.19 }[id] || 1;
  const width = { body: 60, hand: 50 }[slot] || 100;
  const art = slot === 'familiar' ? miniature('familiers', FAMILIARS.indexOf(id), 0, 0, 100)
    : layer(slot, id, 50, 50, width * scale, 100 * scale);
  return `<svg class="item-svg" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${art}</svg>`;
}

export function bossSVG(id, { size = 200, label = '' } = {}) {
  return `<svg class="boss-svg" viewBox="0 0 200 200" width="${size}" height="${size}" role="img" aria-label="${attr(label)}" xmlns="http://www.w3.org/2000/svg">
    ${miniature('bestiaire', BEASTS.indexOf(id), 0, 0, 200)}
  </svg>`;
}

// ---------- Emblèmes de succès ----------

const TIER_COLORS = { bronze: ['#c9874a', '#8a5428'], argent: ['#dfe4ec', '#8e98a6'], or: ['#f0c94e', '#a8781e'], legendaire: ['#b48cf0', '#5b2fa0'] };
const GLYPHS = {
  Régularité: '<path d="M0 -10 q8 8 4 14 q-2 6 -4 6 q-8 0 -8 -8 q0 -6 4 -8 q0 4 2 5 q2 -5 2 -9z" fill="#fff6e0"/>',
  Savoir: '<path d="M-9 -7 h8 q1 0 1 1 v13 q-1 -1 -2 -1 h-7 z M9 -7 h-8 q-1 0 -1 1 v13 q1 -1 2 -1 h7 z" fill="#fff6e0"/>',
  Maîtrise: '<polygon points="0,-10 3,-3 10,-3 4,2 6,10 0,5 -6,10 -4,2 -10,-3 -3,-3" fill="#fff6e0"/>',
  Création: '<path d="M-7 9 Q-1 -3 9 -10 Q5 2 -7 9 Z" fill="#fff6e0"/><path d="M-7 9 L4 -4" stroke="#2b1b12" stroke-width="1"/>',
  Spécialisation: '<circle r="8" fill="none" stroke="#fff6e0" stroke-width="2"/><path d="M0 -8 L3 0 L0 8 L-3 0 Z" fill="#fff6e0"/>',
  Combat: '<path d="M-8 8 L6 -6 M4 -9 L9 -4 M-9 3 L-3 9" stroke="#fff6e0" stroke-width="2.6" stroke-linecap="round"/>',
  Niveaux: '<path d="M-9 6 L-9 -4 L-4 1 L0 -8 L4 1 L9 -4 L9 6 Z" fill="#fff6e0"/>',
};

export function badgeSVG(achievement, { unlocked = true, size = 48 } = {}) {
  const [main, dark] = unlocked ? TIER_COLORS[achievement.tier] : ['#9a958c', '#6b665e'];
  return `<svg class="badge-svg" viewBox="-24 -26 48 52" width="${size}" height="${Math.round(size * 1.08)}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <path d="M0 -24 L21 -14 L21 6 Q21 20 0 26 Q-21 20 -21 6 L-21 -14 Z" fill="${dark}" ${line(1.8)}/>
    <path d="M0 -19 L16 -11 L16 5 Q16 16 0 21 Q-16 16 -16 5 L-16 -11 Z" fill="${main}"/>
    <path d="M0 -21 L18 -12 V6 Q18 17 0 23 Q-18 17 -18 6 V-12Z" stroke="#ffdf91" stroke-dasharray="1 2" fill="none"/>
    ${sparkle(0,-16,3)}${sparkle(0,16,3)}
    <path d="M-14 -9 Q-6 -14 4 -16" stroke="#fff" stroke-width="2" opacity=".45" fill="none"/>
    <g opacity="${unlocked ? 1 : 0.55}">${GLYPHS[achievement.category] || ''}</g>
  </svg>`;
}

// ---------- Blasons des matières ----------

const SUBJECT_ICON = {
  maths: { color: '#2f4f9e', glyph: '<text x="0" y="6" font-family="Georgia, serif" font-weight="700" font-size="17" text-anchor="middle" fill="#fff6e0">Σ</text>' },
  pc: { color: '#2e7d4a', glyph: '<path d="M-3 -9 h6 v6 l6 10 q1 4 -3 4 h-12 q-4 0 -3 -4 l6 -10 z" fill="#fff6e0"/>' },
  si: { color: '#a85a24', glyph: '<circle r="6" fill="none" stroke="#fff6e0" stroke-width="3"/><path d="M0 -10 v4 M0 6 v4 M-10 0 h4 M6 0 h4 M-7 -7 l3 3 M4 4 l3 3 M7 -7 l-3 3 M-4 4 l-3 3" stroke="#fff6e0" stroke-width="2.4"/>' },
  fr: { color: '#7a2232', glyph: '<path d="M-7 9 Q-1 -3 9 -10 Q5 2 -7 9 Z" fill="#fff6e0"/>' },
  en: { color: '#8a1f2a', glyph: '<path d="M-8 -6 L-8 6 L8 6 L8 -6 L4 -1 L0 -8 L-4 -1 Z" fill="#f0c94e"/>' },
  info: { color: '#163b46', glyph: '<text x="0" y="5" font-family="ui-monospace, monospace" font-weight="700" font-size="11" text-anchor="middle" fill="#7fe8f0">&lt;/&gt;</text>' },
};

export function subjectSVG(id, { size = 22 } = {}) {
  const s = SUBJECT_ICON[id];
  if (!s) return '';
  return `<svg class="subject-svg" viewBox="-13 -14 26 28" width="${size}" height="${Math.round(size * 1.08)}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M0 -13 L12 -8 L12 3 Q12 11 0 14 Q-12 11 -12 3 L-12 -8 Z" fill="${s.color}" stroke="#dba54c" stroke-width="1.6"/>${s.glyph}</svg>`;
}

/** Transforme une chaîne SVG en élément DOM. */
export function svgEl(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild;
}
