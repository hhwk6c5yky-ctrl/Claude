// Illustrations du héros, de ses objets, des boss et des emblèmes (SVG dessiné à la main).
// Style « dessin numérique » : contours sombres et chauds, ombrage en deux tons,
// reflets clairs, lueurs pour la magie.
import { HAIRS, SKINS } from './game.js';

const INK = '#2b1b12';
const line = (w = 2.4) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
let uidCounter = 0;
const uid = () => `a${(++uidCounter).toString(36)}`;

/** Assombrit (amt < 0) ou éclaircit (amt > 0) une couleur #rrggbb. */
export function tint(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c) => Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt);
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

const star = (cx, cy, r, fill) => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}" ${line(1.2)}/>`;
};
const sparkle = (cx, cy, r, fill = '#fff7d6', o = 0.9) =>
  `<path d="M${cx} ${cy - r} Q${cx + r * 0.18} ${cy - r * 0.18} ${cx + r} ${cy} Q${cx + r * 0.18} ${cy + r * 0.18} ${cx} ${cy + r} Q${cx - r * 0.18} ${cy + r * 0.18} ${cx - r} ${cy} Q${cx - r * 0.18} ${cy - r * 0.18} ${cx} ${cy - r}Z" fill="${fill}" opacity="${o}"/>`;

// ---------- Tenues (même coupe, matières et emblèmes différents) ----------

const ROBES = {
  tunique: { main: '#c9a978', trim: '#8a6a43', belt: '#6b4226' },
  'cotte-mailles': { main: '#9aa3ad', trim: '#5f6873', belt: '#5a3a22', pattern: 'mail' },
  'robe-archimage': { main: '#4b2a7a', trim: '#e0b43c', belt: '#2d1850', emblem: 'runes', glow: '#b48cf0' },
  'robe-astrale': { main: '#23305e', trim: '#e0b43c', belt: '#151d3d', emblem: 'sigma', pattern: 'stars' },
  'blouse-alchimiste': { main: '#ece3cf', trim: '#3f7a4a', belt: '#5a3a22', emblem: 'flask' },
  'armure-engrenages': { main: '#b8743a', trim: '#6e3f1c', belt: '#3c2a1d', emblem: 'gear', pattern: 'plates' },
  'pourpoint-barde': { main: '#7a2232', trim: '#e0b43c', belt: '#3d1018', emblem: 'quill' },
  'tabard-lion': { main: '#a8262b', trim: '#e0b43c', belt: '#2b1b12', emblem: 'lion' },
  'robe-circuits': { main: '#163b46', trim: '#3fd6e0', belt: '#0d2229', emblem: 'code', pattern: 'circuits' },
  'armure-pierre': { main: '#7d7a76', trim: '#4f4b48', belt: '#3a3633', emblem: 'runes', glow: '#a77bf0', pattern: 'stone' },
};

function emblem(kind, x, y, color) {
  switch (kind) {
    case 'sigma':
      return `<text x="${x}" y="${y + 7}" font-family="Georgia, serif" font-size="20" font-weight="700" text-anchor="middle" fill="${color}" stroke="${INK}" stroke-width="0.8">Σ</text>`;
    case 'flask':
      return `<path d="M${x - 3} ${y - 9} h6 v6 l6 10 q2 5 -3 5 h-12 q-5 0 -3 -5 l6 -10 z" fill="#7ad38a" ${line(1.4)}/><path d="M${x - 6} ${y + 6} h12" stroke="#fff" stroke-width="1.2" opacity=".6"/>`;
    case 'gear':
      return `<g transform="translate(${x} ${y})"><circle r="8" fill="${color}" ${line(1.4)}/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<rect x="-2" y="-11" width="4" height="5" fill="${color}" ${line(1)} transform="rotate(${a})"/>`).join('')}<circle r="3" fill="#3c2a1d"/></g>`;
    case 'quill':
      return `<path d="M${x - 6} ${y + 9} Q${x} ${y - 4} ${x + 8} ${y - 11} Q${x + 4} ${y + 1} ${x - 6} ${y + 9}Z" fill="#f4ead3" ${line(1.2)}/><path d="M${x - 6} ${y + 9} L${x + 5} ${y - 6}" stroke="${INK}" stroke-width="1"/>`;
    case 'lion':
      return `<g transform="translate(${x} ${y})"><circle r="9" fill="#e0b43c" ${line(1.3)}/><circle r="5.5" fill="#f3d27a"/><circle cx="-2" cy="-1" r="0.9" fill="${INK}"/><circle cx="2" cy="-1" r="0.9" fill="${INK}"/><path d="M-2 2.5 Q0 4 2 2.5" stroke="${INK}" stroke-width="0.9" fill="none"/></g>`;
    case 'code':
      return `<text x="${x}" y="${y + 5}" font-family="ui-monospace, monospace" font-size="12" font-weight="700" text-anchor="middle" fill="${color}">&lt;/&gt;</text>`;
    case 'runes':
      return `<g fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round"><path d="M${x - 8} ${y - 6} l4 12 l4 -12 M${x + 3} ${y - 6} v12 l5 -6"/></g>`;
    default:
      return '';
  }
}

function robe(id, skin) {
  const r = ROBES[id] || ROBES.tunique;
  const shade = tint(r.main, -0.28);
  const light = tint(r.main, 0.25);
  let pattern = '';
  if (r.pattern === 'mail') {
    for (let y = 140; y < 220; y += 7) for (let x = 74; x < 128; x += 7) pattern += `<circle cx="${x + ((y / 7) % 2) * 3.5}" cy="${y}" r="2.4" fill="none" stroke="${shade}" stroke-width="1.1"/>`;
  } else if (r.pattern === 'stars') {
    [[78, 200], [122, 206], [86, 146], [118, 140], [110, 214]].forEach(([x, y]) => (pattern += sparkle(x, y, 3.5, '#f3e3a3', 0.8)));
  } else if (r.pattern === 'plates') {
    pattern += `<path d="M72 196 Q100 204 132 196 M70 212 Q100 220 134 212" stroke="${shade}" stroke-width="2" fill="none"/>`;
    [76, 124].forEach((x) => [138, 158].forEach((y) => (pattern += `<circle cx="${x}" cy="${y}" r="1.8" fill="#f0c98a" ${line(0.8)}/>`)));
  } else if (r.pattern === 'circuits') {
    pattern += `<path d="M76 196 h10 l6 -8 h8 M124 206 h-12 l-5 6 h-9 M82 146 v10 h8" stroke="${r.trim}" stroke-width="1.6" fill="none" opacity=".9"/>`;
    [[100, 188], [86, 206], [90, 156]].forEach(([x, y]) => (pattern += `<circle cx="${x}" cy="${y}" r="2" fill="${r.trim}"/>`));
  } else if (r.pattern === 'stone') {
    pattern += `<path d="M72 150 l14 4 l-2 14 M118 140 l10 8 M80 200 l16 -4 l10 8 M112 186 l14 6" stroke="${shade}" stroke-width="1.4" fill="none"/>`;
  }
  const glow = r.glow ? `<path d="M100 134 L100 228" stroke="${r.glow}" stroke-width="5" opacity=".25"/>` : '';
  return `
  <g class="robe">
    <path d="M84 120 L116 120 L131 131 L137 228 Q100 238 63 228 L69 131 Z" fill="${r.main}" ${line()}/>
    <path d="M116 121 L130 131 L136 227 Q122 232 110 233 L113 133 Z" fill="${shade}" opacity=".55"/>
    <path d="M76 134 Q74 180 72 224" stroke="${light}" stroke-width="3" opacity=".45" fill="none"/>
    ${pattern}${glow}
    <path d="M63 228 Q100 238 137 228 L136 219 Q100 229 64 219 Z" fill="${r.trim}" ${line(1.6)}/>
    <path d="M89 120 L100 136 L111 120" fill="${skin}" ${line(1.8)}/>
    <path d="M88 120 L100 137 L112 120" fill="none" stroke="${r.trim}" stroke-width="3"/>
    <path d="M68 170 Q100 177 132 170 L133 181 Q100 188 67 181 Z" fill="${r.belt}" ${line(1.8)}/>
    <rect x="95" y="172" width="10" height="10" rx="2" fill="#e0b43c" ${line(1.4)}/>
    ${r.emblem ? emblem(r.emblem, 100, 154, r.trim) : ''}
  </g>`;
}

// ---------- Coiffes ----------

const HEADS = {
  capuche: (u) => `
    <path d="M59 94 C54 52 77 30 100 30 C125 30 147 52 141 96 C140 110 134 120 128 123 L125 96 C125 72 114 60 100 60 C86 60 75 72 75 96 L72 123 C65 118 60 106 59 94 Z" fill="#55684a" ${line()}/>
    <path d="M100 32 C122 34 140 54 138 92 L130 110 L126 92 C125 70 114 58 100 58 Z" fill="#3e4f36" opacity=".7"/>
    <path d="M75 96 C75 72 86 60 100 60 C114 60 125 72 125 96" fill="none" stroke="#c9b48a" stroke-width="3"/>
    <path d="M72 52 C78 42 88 36 98 35" stroke="#8ea37a" stroke-width="3" fill="none" opacity=".8"/>`,
  'chapeau-mage': (u) => `
    <ellipse cx="100" cy="57" rx="55" ry="12" fill="#3b2163" ${line()}/>
    <path d="M66 55 Q84 46 98 6 Q112 20 136 26 Q118 30 113 40 Q118 48 134 55 Q100 62 66 55 Z" fill="#4b2a7a" ${line()}/>
    <path d="M99 10 Q112 22 134 27 Q117 31 112 41 Q110 30 99 10 Z" fill="#2d1850" opacity=".6"/>
    <path d="M68 53 Q100 61 132 53 L131 46 Q100 53 69 46 Z" fill="#e0b43c" ${line(1.6)}/>
    ${star(88, 32, 5, '#f3d27a')}${sparkle(112, 34, 4)}${sparkle(82, 44, 2.5)}`,
  'casque-chevalier': (u) => `
    <defs><linearGradient id="${u}s" x1="0" x2="1"><stop offset="0" stop-color="#e3e8ee"/><stop offset=".55" stop-color="#a9b2bd"/><stop offset="1" stop-color="#6d7681"/></linearGradient></defs>
    <path d="M62 88 C60 46 82 30 100 30 C120 30 140 46 138 88 L129 88 L127 66 L73 66 L71 88 Z" fill="url(#${u}s)" ${line()}/>
    <path d="M100 30 L100 66" stroke="#6d7681" stroke-width="3"/>
    <path d="M71 66 H129" stroke="${INK}" stroke-width="2.2"/>
    <path d="M100 30 C104 18 116 10 126 12 C118 18 112 24 108 32 Z" fill="#b8262f" ${line(1.8)}/>
    <path d="M100 30 C98 16 104 6 116 4 C108 12 104 20 103 30 Z" fill="#d8434a" ${line(1.6)}/>
    <path d="M72 50 C78 40 86 36 94 35" stroke="#fff" stroke-width="3" opacity=".55" fill="none"/>`,
  'couronne-etoilee': (u) => `
    <path d="M68 66 Q100 58 132 66 L130 56 Q100 48 70 56 Z" fill="#e0b43c" ${line(1.8)}/>
    ${[74, 87, 100, 113, 126].map((x, i) => `<path d="M${x - 5} ${55 - (i === 2 ? 2 : 0)} L${x} ${38 - (i === 2 ? 8 : i % 2 ? 0 : 4)} L${x + 5} ${55 - (i === 2 ? 2 : 0)} Z" fill="#f0c94e" ${line(1.4)}/>`).join('')}
    ${star(100, 28, 6, '#fff3b0')}${star(74, 33, 3.5, '#fff3b0')}${star(126, 33, 3.5, '#fff3b0')}
    <circle cx="100" cy="58" r="3.2" fill="#3a7bd5" ${line(1)}/>`,
  'lunettes-alchimiste': (u) => `
    <path d="M66 62 Q100 54 134 62 L134 70 Q100 62 66 70 Z" fill="#5a3a22" ${line(1.6)}/>
    ${[84, 116].map((x) => `<circle cx="${x}" cy="62" r="11" fill="#b8743a" ${line(1.8)}/><circle cx="${x}" cy="62" r="7.5" fill="#8fe0c8" opacity=".85" ${line(1.2)}/><path d="M${x - 4} ${59} q3 -3 6 -2" stroke="#fff" stroke-width="1.6" fill="none"/>`).join('')}
    <rect x="96" y="58" width="8" height="6" rx="2" fill="#b8743a" ${line(1.2)}/>`,
  'heaume-mecanique': (u) => `
    <path d="M62 90 C60 46 82 30 100 30 C120 30 140 46 138 90 L128 90 L127 66 L73 66 L72 90 Z" fill="#b8743a" ${line()}/>
    <path d="M100 30 C120 30 140 46 138 90 L128 90 L127 66 L100 66 Z" fill="#8a5428" opacity=".6"/>
    <path d="M73 66 H127" stroke="${INK}" stroke-width="2"/>
    ${[78, 90, 110, 122].map((x) => `<circle cx="${x}" cy="60" r="1.8" fill="#f0c98a" ${line(0.8)}/>`).join('')}
    <g transform="translate(134 56)"><circle r="9" fill="#d8a45e" ${line(1.4)}/>${[0, 60, 120, 180, 240, 300].map((a) => `<rect x="-2" y="-12" width="4" height="5" fill="#d8a45e" ${line(1)} transform="rotate(${a})"/>`).join('')}<circle r="3" fill="#5a3a22"/></g>
    <path d="M84 40 Q92 34 100 33" stroke="#f0c98a" stroke-width="2.5" fill="none" opacity=".7"/>`,
  'laurier-poete': (u) => {
    let leaves = '';
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const ax = 66 + t * 18;
      const ay = 66 - Math.sin(t * Math.PI * 0.5) * 18;
      leaves += `<ellipse cx="${ax}" cy="${ay}" rx="7" ry="3.2" fill="#5f8f3a" ${line(1.1)} transform="rotate(${-40 + t * 40} ${ax} ${ay})"/>`;
      leaves += `<ellipse cx="${200 - ax}" cy="${ay}" rx="7" ry="3.2" fill="#6fa346" ${line(1.1)} transform="rotate(${40 - t * 40} ${200 - ax} ${ay})"/>`;
    }
    return `<path d="M66 68 Q100 40 134 68" stroke="#7a5a2a" stroke-width="2" fill="none"/>${leaves}<circle cx="100" cy="47" r="3" fill="#e0b43c" ${line(1)}/>`;
  },
  'couronne-albion': (u) => `
    <path d="M70 66 L68 40 L82 52 L91 32 L100 48 L109 32 L118 52 L132 40 L130 66 Z" fill="#e0b43c" ${line()}/>
    <path d="M72 64 Q100 56 128 64 L128 70 Q100 62 72 70 Z" fill="#8a1f2a" ${line(1.4)}/>
    ${[[91, 34], [109, 34], [68, 42], [132, 42]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff3b0" ${line(1)}/>`).join('')}
    <circle cx="100" cy="56" r="4.5" fill="#2f6fc9" ${line(1.2)}/><circle cx="84" cy="58" r="3" fill="#c22b3a" ${line(1)}/><circle cx="116" cy="58" r="3" fill="#2e9a5a" ${line(1)}/>
    <path d="M78 52 L86 42" stroke="#fff6c8" stroke-width="2" opacity=".7"/>`,
  'visiere-runique': (u) => `
    <path d="M64 80 Q100 70 136 80 L134 98 Q100 90 66 98 Z" fill="#163b46" ${line()}/>
    <path d="M70 82 Q100 74 130 82 L129 94 Q100 87 71 94 Z" fill="#3fd6e0" opacity=".55"/>
    <text x="100" y="91" font-family="ui-monospace, monospace" font-size="8" text-anchor="middle" fill="#e9feff">0110 1001</text>
    <path d="M72 84 Q86 79 98 78" stroke="#fff" stroke-width="1.6" opacity=".7" fill="none"/>`,
  'bonnet-gobelin': (u) => `
    <path d="M64 70 Q66 38 100 36 Q132 36 138 64 Q160 70 172 96 Q150 84 134 76 Q100 62 64 70 Z" fill="#5f8f3a" ${line()}/>
    <path d="M100 38 Q132 38 138 64 Q154 70 166 88 Q146 78 132 72 Q118 54 100 38 Z" fill="#456b29" opacity=".7"/>
    <rect x="80" y="48" width="14" height="10" rx="2" fill="#a57a4a" ${line(1.2)} transform="rotate(-12 87 53)"/>
    <circle cx="170" cy="96" r="5" fill="#d8b45a" ${line(1.2)}/>`,
  'casque-hydre': (u) => `
    <path d="M62 90 C60 46 82 30 100 30 C120 30 140 46 138 90 L128 90 L127 66 L73 66 L72 90 Z" fill="#2e8a7d" ${line()}/>
    ${[[80, 44], [94, 38], [108, 38], [122, 46], [86, 56], [102, 52], [118, 56]].map(([x, y]) => `<path d="M${x - 6} ${y} Q${x} ${y + 8} ${x + 6} ${y}" fill="#3fb3a2" ${line(1)}/>`).join('')}
    <path d="M100 30 C96 16 102 6 110 2 C108 12 112 20 118 26 Z" fill="#7fd6c4" ${line(1.6)}/>
    <path d="M73 66 H127" stroke="${INK}" stroke-width="2"/>`,
  'couronne-os': (u) => `
    <path d="M70 66 L66 38 L80 50 L88 26 L100 44 L112 26 L120 50 L134 38 L130 66 Z" fill="#e9e0cc" ${line()}/>
    <path d="M100 44 L112 26 L120 50 L134 38 L130 66 L100 66 Z" fill="#c9bea6" opacity=".7"/>
    <path d="M72 64 Q100 56 128 64" stroke="#8a7c62" stroke-width="2" fill="none"/>
    <circle cx="100" cy="56" r="5" fill="#9a5cf0" ${line(1.3)}/><circle cx="100" cy="56" r="9" fill="#9a5cf0" opacity=".25"/>
    <circle cx="80" cy="58" r="2.4" fill="${INK}"/><circle cx="120" cy="58" r="2.4" fill="${INK}"/>`,
};

// ---------- Objets en main (prise : 145, 170) ----------

const HANDS = {
  baton: () => `
    <path d="M151 84 Q147 160 140 244" stroke="${INK}" stroke-width="9" stroke-linecap="round" fill="none"/>
    <path d="M151 84 Q147 160 140 244" stroke="#8a5a34" stroke-width="5.5" stroke-linecap="round" fill="none"/>
    <path d="M150 96 Q148 130 146 150" stroke="#b07a4a" stroke-width="2" fill="none" opacity=".8"/>
    <circle cx="152" cy="82" r="8" fill="#6e4426" ${line(2)}/><path d="M147 78 q4 -3 8 0" stroke="#b07a4a" stroke-width="1.6" fill="none"/>`,
  epee: (u) => `
    <defs><linearGradient id="${u}b" x1="0" x2="1"><stop offset="0" stop-color="#f4f7fb"/><stop offset="1" stop-color="#9aa6b4"/></linearGradient></defs>
    <path d="M141 160 L144 70 L148 62 L152 70 L155 160 Z" fill="url(#${u}b)" ${line(2)}/>
    <path d="M148 66 L148 158" stroke="#fff" stroke-width="1.4" opacity=".8"/>
    <path d="M132 160 Q148 154 164 160 L163 166 Q148 162 133 166 Z" fill="#e0b43c" ${line(1.8)}/>
    <rect x="144.5" y="166" width="7" height="18" rx="2" fill="#5a3a22" ${line(1.6)}/>
    <circle cx="148" cy="188" r="4.5" fill="#e0b43c" ${line(1.6)}/>`,
  grimoire: () => `
    <g transform="rotate(-12 150 176)">
      <rect x="132" y="150" width="38" height="48" rx="4" fill="#4b2a7a" ${line()}/>
      <rect x="168" y="152" width="6" height="44" rx="2" fill="#efe3c8" ${line(1.4)}/>
      <path d="M136 154 h8 M136 194 h8 M162 154 h4 M162 194 h4" stroke="#e0b43c" stroke-width="3"/>
      ${star(151, 174, 7, '#e0b43c')}
      <path d="M150 196 v14 l4 -4 l4 4 v-14" fill="#b8262f" ${line(1.2)}/>
    </g>`,
  'compas-runique': () => `
    <path d="M147 84 L132 186" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M147 84 L132 186" stroke="#c7ccd4" stroke-width="4" stroke-linecap="round"/>
    <path d="M149 84 L166 186" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M149 84 L166 186" stroke="#c7ccd4" stroke-width="4" stroke-linecap="round"/>
    <circle cx="148" cy="82" r="7" fill="#e0b43c" ${line(1.8)}/>
    <path d="M132 186 l-2 8 M166 186 l1 8" stroke="${INK}" stroke-width="2"/>
    <path d="M118 210 Q148 236 178 206" stroke="#8fd0ff" stroke-width="2.5" fill="none" opacity=".8" stroke-dasharray="2 5"/>
    ${sparkle(176, 200, 5, '#bfe6ff')}`,
  'fiole-arcane': () => `
    <path d="M142 128 h12 v14 q16 10 14 30 q-2 20 -20 20 q-18 0 -20 -20 q-2 -20 14 -30 z" fill="#e9f4f0" opacity=".9" ${line(2)}/>
    <path d="M131 168 q1 20 17 20 q16 0 17 -20 q-8 6 -17 2 q-9 -4 -17 -2 z" fill="#58c46a"/>
    <circle cx="142" cy="176" r="3" fill="#b6f2c0"/><circle cx="152" cy="168" r="2" fill="#b6f2c0"/><circle cx="147" cy="156" r="2.4" fill="#b6f2c0" opacity=".8"/>
    <rect x="140" y="122" width="16" height="8" rx="2" fill="#8a5a34" ${line(1.6)}/>
    <path d="M136 160 q-2 10 2 18" stroke="#fff" stroke-width="2" opacity=".7" fill="none"/>
    <path d="M148 120 q-6 -10 2 -16 q-4 8 4 12" fill="#9ff0b0" opacity=".7"/>`,
  'marteau-runique': () => `
    <path d="M148 98 L146 238" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M148 98 L146 238" stroke="#8a5a34" stroke-width="4.5" stroke-linecap="round"/>
    <rect x="124" y="78" width="48" height="26" rx="4" fill="#8f949c" ${line()}/>
    <rect x="124" y="78" width="48" height="8" rx="3" fill="#c5cad1"/>
    <path d="M140 88 l4 12 l4 -12 M152 88 v12 l5 -6" stroke="#6fd3ff" stroke-width="2" fill="none" stroke-linecap="round"/>
    <rect x="120" y="82" width="6" height="18" rx="2" fill="#6d727a" ${line(1.4)}/><rect x="170" y="82" width="6" height="18" rx="2" fill="#6d727a" ${line(1.4)}/>`,
  'plume-enchantee': () => `
    <path d="M140 190 Q150 120 178 70 Q184 112 160 150 Q152 168 140 190 Z" fill="#f4ead3" ${line(2)}/>
    <path d="M140 190 Q156 132 176 76" stroke="${INK}" stroke-width="1.6" fill="none"/>
    ${[[160, 110], [166, 100], [154, 128], [150, 140]].map(([x, y]) => `<path d="M${x} ${y} l10 -4" stroke="#c9b48a" stroke-width="1.4"/>`).join('')}
    <path d="M140 190 l-4 10" stroke="${INK}" stroke-width="2.4"/>
    ${sparkle(182, 70, 6, '#d9c2ff')}${sparkle(172, 92, 3, '#d9c2ff')}`,
  'bouclier-lion': () => `
    <path d="M126 140 H170 V170 Q170 196 148 208 Q126 196 126 170 Z" fill="#2f5fb8" ${line()}/>
    <path d="M148 140 H170 V170 Q170 196 148 208 Z" fill="#244a93"/>
    <path d="M126 140 H170" stroke="#e0b43c" stroke-width="4"/>
    ${emblem('lion', 148, 170, '#e0b43c')}
    <path d="M131 146 Q130 170 136 186" stroke="#7fa6ff" stroke-width="2.4" opacity=".6" fill="none"/>`,
  'baton-cristal': () => `
    <path d="M150 104 Q147 170 141 244" stroke="${INK}" stroke-width="8" stroke-linecap="round" fill="none"/>
    <path d="M150 104 Q147 170 141 244" stroke="#3a4a55" stroke-width="4.5" stroke-linecap="round" fill="none"/>
    <circle cx="151" cy="80" r="20" fill="#3fd6e0" opacity=".25"/>
    <path d="M151 56 L162 78 L151 104 L140 78 Z" fill="#7fe8f0" ${line(2)}/>
    <path d="M151 56 L162 78 L151 104 Z" fill="#3fb7c4"/>
    <path d="M145 74 l4 -10" stroke="#fff" stroke-width="2" opacity=".8"/>
    ${sparkle(170, 64, 4, '#d0fbff')}`,
  'dague-gobeline': () => `
    <path d="M144 160 Q140 128 152 104 Q156 132 152 160 Z" fill="#a9b0a2" ${line(2)}/>
    <path d="M136 160 h22 v5 h-22 z" fill="#6b4a2a" ${line(1.6)}/>
    <rect x="144" y="165" width="7" height="16" rx="2" fill="#3f5a2a" ${line(1.4)}/>
    <path d="M147 110 q-2 20 0 40" stroke="#fff" stroke-width="1.2" opacity=".6"/>`,
  'lanterne-spectrale': () => `
    <path d="M146 170 L146 182" stroke="${INK}" stroke-width="2.4"/>
    <path d="M136 182 h22 l-3 6 h-16 z" fill="#4a4f57" ${line(1.6)}/>
    <rect x="137" y="188" width="20" height="28" rx="3" fill="#8cf0b8" opacity=".35" ${line(1.8)}/>
    <path d="M147 210 q-8 -8 0 -18 q2 8 6 10 q2 6 -6 8 z" fill="#9dffc8"/>
    <circle cx="147" cy="202" r="16" fill="#9dffc8" opacity=".2"/>
    <path d="M135 216 h24 l-3 5 h-18 z" fill="#4a4f57" ${line(1.6)}/>`,
  trident: () => `
    <path d="M148 70 L144 244" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M148 70 L144 244" stroke="#2e8a7d" stroke-width="4" stroke-linecap="round"/>
    <path d="M132 50 Q134 76 148 80 Q162 76 164 50 M148 40 L148 80" stroke="${INK}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M132 50 Q134 76 148 80 Q162 76 164 50 M148 40 L148 80" stroke="#7fd6c4" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M128 52 l4 -10 l4 10 M144 42 l4 -10 l4 10 M160 52 l4 -10 l4 10" fill="#7fd6c4" ${line(1.4)}/>`,
};

// ---------- Capes (derrière le corps) ----------

const CAPES = {
  'cape-pourpre': { main: '#9b2335', lining: '#5e1220' },
  'cape-etoilee': { main: '#1f2a5c', lining: '#3b2163', stars: true },
  'cape-royale': { main: '#a8262b', lining: '#f4efe6', ermine: true },
  'cape-brume': { main: '#b9c6d8', lining: '#7d8fa8', mist: true },
};

function cape(id) {
  const c = CAPES[id];
  if (!c) return '';
  let extra = '';
  if (c.stars) [[62, 190], [140, 200], [70, 150], [134, 160], [58, 226], [146, 228]].forEach(([x, y]) => (extra += sparkle(x, y, 4, '#f3e3a3')));
  if (c.ermine) for (let x = 54; x <= 146; x += 13) extra += `<path d="M${x} 236 q2 -6 4 0" fill="${INK}"/>`;
  const op = c.mist ? ' opacity=".8"' : '';
  return `
  <g class="cape"${op}>
    <path d="M74 124 Q52 170 46 238 Q100 250 154 238 Q148 170 126 124 Z" fill="${c.main}" ${line()}/>
    <path d="M126 124 Q148 170 154 238 Q136 243 124 244 Q130 180 116 126 Z" fill="${c.lining}" opacity=".7"/>
    ${c.ermine ? `<path d="M46 238 Q100 250 154 238 L152 228 Q100 240 48 228 Z" fill="${c.lining}" ${line(1.4)}/>` : ''}
    ${extra}
  </g>`;
}

// ---------- Auras (tout derrière) ----------

function aura(id, u) {
  switch (id) {
    case 'aura-arcane':
      return `<defs><radialGradient id="${u}a"><stop offset="0" stop-color="#b48cf0" stop-opacity=".7"/><stop offset="1" stop-color="#b48cf0" stop-opacity="0"/></radialGradient></defs>
        <ellipse cx="100" cy="140" rx="98" ry="118" fill="url(#${u}a)"/>${sparkle(30, 90, 6, '#e6d6ff')}${sparkle(172, 120, 5, '#e6d6ff')}${sparkle(40, 200, 4, '#e6d6ff')}${sparkle(168, 60, 3, '#e6d6ff')}`;
    case 'aura-runes':
      return `<ellipse cx="100" cy="240" rx="82" ry="16" fill="none" stroke="#9a6cf0" stroke-width="3" opacity=".8"/>
        <ellipse cx="100" cy="240" rx="66" ry="11" fill="none" stroke="#c7a8ff" stroke-width="1.5" stroke-dasharray="4 6"/>
        ${[30, 60, 140, 170].map((x, i) => `<path d="M${x} ${236 + (i % 2) * 6} l3 -8 l3 8 m-3 -8 v-4" stroke="#e1d0ff" stroke-width="1.8" fill="none"/>`).join('')}
        <ellipse cx="100" cy="140" rx="90" ry="110" fill="#9a6cf0" opacity=".12"/>`;
    case 'aura-etoiles':
      return `<ellipse cx="100" cy="140" rx="94" ry="112" fill="#6fa8ff" opacity=".14"/>
        ${[[24, 70, 5], [176, 84, 6], [36, 150, 4], [168, 170, 4.5], [56, 40, 3], [150, 30, 3.5], [20, 220, 3], [182, 230, 4]].map(([x, y, r]) => star(x, y, r, '#fff1a8')).join('')}`;
    case 'aura-necro':
      return `<defs><radialGradient id="${u}n"><stop offset="0" stop-color="#7cffb0" stop-opacity=".5"/><stop offset=".6" stop-color="#8a4fe0" stop-opacity=".35"/><stop offset="1" stop-color="#8a4fe0" stop-opacity="0"/></radialGradient></defs>
        <ellipse cx="100" cy="150" rx="98" ry="112" fill="url(#${u}n)"/>
        ${[[34, 210], [166, 206], [52, 120], [150, 116]].map(([x, y]) => `<path d="M${x} ${y} q-10 -14 0 -30 q2 12 8 14 q4 10 -8 16 z" fill="#9dffc8" opacity=".75"/>`).join('')}`;
    case 'aura-flammes':
      return `<defs><radialGradient id="${u}f"><stop offset="0" stop-color="#ffb347" stop-opacity=".6"/><stop offset="1" stop-color="#ff5a2a" stop-opacity="0"/></radialGradient></defs>
        <ellipse cx="100" cy="150" rx="98" ry="112" fill="url(#${u}f)"/>
        ${[[30, 232, 1], [60, 238, 1.3], [140, 238, 1.3], [170, 232, 1]].map(([x, y, s]) => `<path d="M${x} ${y} q-14 -24 ${4 * s} -${44 * s} q2 ${16 * s} ${12 * s} ${20 * s} q8 ${14 * s} -${16 * s} ${24 * s} z" fill="#ff8a3a" opacity=".85"/><path d="M${x + 2} ${y - 4} q-6 -12 2 -${22 * s} q2 10 6 12 q2 8 -8 10 z" fill="#ffd36a"/>`).join('')}`;
    default:
      return '';
  }
}

// ---------- Familiers (en bas à gauche) ----------

const FAMILIARS = {
  hibou: () => `
    <ellipse cx="36" cy="214" rx="20" ry="24" fill="#8a6a43" ${line()}/>
    <ellipse cx="36" cy="222" rx="12" ry="14" fill="#d9c29a"/>
    <path d="M18 194 l6 -14 l8 10 M54 194 l-6 -14 l-8 10" fill="#8a6a43" ${line(1.8)}/>
    <circle cx="28" cy="204" r="7.5" fill="#f6e7b8" ${line(1.6)}/><circle cx="44" cy="204" r="7.5" fill="#f6e7b8" ${line(1.6)}/>
    <circle cx="29" cy="205" r="3.4" fill="${INK}"/><circle cx="45" cy="205" r="3.4" fill="${INK}"/><circle cx="30" cy="204" r="1" fill="#fff"/><circle cx="46" cy="204" r="1" fill="#fff"/>
    <path d="M33 212 l3 5 l3 -5 z" fill="#e0b43c" ${line(1.2)}/>
    <path d="M28 236 v4 M44 236 v4" stroke="#e0b43c" stroke-width="2.4"/>`,
  'chat-noir': () => `
    <path d="M16 240 Q12 214 24 200 L22 184 L32 194 Q40 190 48 194 L56 184 L54 202 Q64 218 58 240 Z" fill="#2b2533" ${line()}/>
    <path d="M58 236 Q76 230 72 210 Q70 200 78 196" stroke="${INK}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M58 236 Q76 230 72 210 Q70 200 78 196" stroke="#2b2533" stroke-width="4" fill="none" stroke-linecap="round"/>
    <ellipse cx="31" cy="206" rx="3.6" ry="4.4" fill="#f0d24a"/><ellipse cx="45" cy="206" rx="3.6" ry="4.4" fill="#f0d24a"/>
    <path d="M31 203.5 v5 M45 203.5 v5" stroke="${INK}" stroke-width="1.6"/>
    <path d="M36 212 l2 2 l2 -2" stroke="#e98f9a" stroke-width="1.4" fill="none"/>`,
  corbeau: () => `
    <path d="M14 228 Q18 200 40 196 Q58 194 62 214 Q60 232 40 236 Z" fill="#26242e" ${line()}/>
    <circle cx="50" cy="196" r="12" fill="#26242e" ${line()}/>
    <path d="M60 194 L74 198 L60 202 Z" fill="#4a4652" ${line(1.4)}/>
    <circle cx="53" cy="193" r="2.6" fill="#e0b43c"/><circle cx="53.6" cy="192.4" r=".8" fill="#fff"/>
    <path d="M22 214 Q34 206 46 214" stroke="#5c5868" stroke-width="2" fill="none"/>
    <path d="M14 228 l-8 6 l10 -2" fill="#26242e" ${line(1.2)}/>
    <path d="M36 236 v6 M44 236 v6" stroke="#6b6460" stroke-width="2.4"/>`,
  renard: () => `
    <path d="M60 232 Q86 226 84 200 Q82 186 92 178 Q94 196 100 204 Q102 226 66 240 Z" fill="#ff8a3a" ${line(1.8)}/>
    <path d="M90 184 Q94 198 98 204" stroke="#ffd36a" stroke-width="3" fill="none"/>
    <path d="M86 182 q4 -10 10 -8 q-4 6 -2 12 z" fill="#ffd36a"/>
    <path d="M14 240 Q12 214 26 204 L22 186 L34 196 Q40 194 46 196 L58 186 L54 204 Q66 216 62 240 Z" fill="#d9662a" ${line()}/>
    <path d="M26 214 Q38 232 50 214 Q46 226 38 228 Q30 226 26 214 Z" fill="#fff3e0"/>
    <circle cx="31" cy="208" r="2.6" fill="${INK}"/><circle cx="45" cy="208" r="2.6" fill="${INK}"/><circle cx="38" cy="216" r="2" fill="${INK}"/>`,
  'golem-mini': () => `
    <rect x="16" y="200" width="42" height="36" rx="8" fill="#8d8a86" ${line()}/>
    <rect x="22" y="184" width="30" height="22" rx="6" fill="#a3a09b" ${line()}/>
    <rect x="8" y="206" width="12" height="20" rx="5" fill="#7d7a76" ${line(1.8)}/><rect x="54" y="206" width="12" height="20" rx="5" fill="#7d7a76" ${line(1.8)}/>
    <circle cx="31" cy="195" r="2.6" fill="#b48cf0"/><circle cx="43" cy="195" r="2.6" fill="#b48cf0"/>
    <path d="M31 214 l6 10 l6 -10" stroke="#b48cf0" stroke-width="2.2" fill="none"/>
    <path d="M20 232 l8 -6 M50 204 l4 8" stroke="#6b6865" stroke-width="1.4"/>`,
  dragonnet: () => `
    <path d="M30 202 Q4 180 2 160 Q18 172 30 172 Q26 186 36 196 Z" fill="#7b3fb5" ${line(1.8)}/>
    <path d="M52 202 Q76 180 80 160 Q64 172 52 172 Q56 186 46 196 Z" fill="#6a33a0" ${line(1.8)}/>
    <ellipse cx="41" cy="220" rx="18" ry="18" fill="#9a5cd9" ${line()}/>
    <ellipse cx="41" cy="226" rx="10" ry="11" fill="#e9c98a"/>
    <path d="M56 230 Q72 236 74 224 l6 4 l-4 -10" fill="#9a5cd9" ${line(1.6)}/>
    <circle cx="41" cy="196" r="13" fill="#9a5cd9" ${line()}/>
    <path d="M32 186 l-4 -10 l8 6 M50 186 l4 -10 l-8 6" fill="#e9c98a" ${line(1.4)}/>
    <circle cx="36" cy="195" r="3" fill="#ffd36a"/><circle cx="46" cy="195" r="3" fill="#ffd36a"/>
    <path d="M36 193 v4 M46 193 v4" stroke="${INK}" stroke-width="1.4"/>
    <path d="M38 203 q3 2 6 0" stroke="${INK}" stroke-width="1.4" fill="none"/>`,
};

// ---------- Le héros ----------

/** SVG complet du personnage. */
export function heroSVG(look, { size = 200, label = 'Ton héros' } = {}) {
  const u = uid();
  const skin = (SKINS.find((s) => s.id === look.skin) || SKINS[0]).color;
  const hair = (HAIRS.find((h) => h.id === look.hair) || HAIRS[0]).color;
  const skinShade = tint(skin, -0.18);
  const hairShade = tint(hair, -0.3);
  const sleeve = (ROBES[look.body] || ROBES.tunique).main;
  const sleeveShade = tint(sleeve, -0.25);
  const hides = ['capuche', 'casque-chevalier', 'heaume-mecanique', 'casque-hydre'].includes(look.head);
  return `<svg class="hero-svg" viewBox="0 0 200 260" width="${size}" height="${Math.round(size * 1.3)}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">
  ${look.aura ? aura(look.aura, u) : ''}
  <ellipse cx="100" cy="246" rx="58" ry="8" fill="${INK}" opacity=".18"/>
  ${look.cape ? cape(look.cape) : ''}
  <path d="M79 226 h15 v12 q0 4 -4 4 h-15 q-4 0 -2 -5 z" fill="#5a3a22" ${line(1.8)}/>
  <path d="M106 226 h15 l2 11 q1 5 -3 5 h-14 q-4 0 -4 -4 z" fill="#5a3a22" ${line(1.8)}/>
  ${robe(look.body, skin)}
  <path d="M71 131 Q56 152 58 184 L71 186 Q71 160 81 141 Z" fill="${sleeve}" ${line()}/>
  <path d="M60 176 L71 178" stroke="${sleeveShade}" stroke-width="3"/>
  <circle cx="65" cy="190" r="7.5" fill="${skin}" ${line(1.8)}/>
  ${hides ? '' : `<path d="M63 86 C58 50 80 37 100 37 C122 37 142 50 137 88 C139 106 132 120 124 124 L76 124 C67 118 61 104 63 86 Z" fill="${hair}" ${line()}/>`}
  <rect x="92" y="110" width="16" height="14" fill="${skinShade}" ${line(1.6)}/>
  <ellipse cx="67" cy="90" rx="6" ry="8" fill="${skin}" ${line(1.8)}/><ellipse cx="133" cy="90" rx="6" ry="8" fill="${skin}" ${line(1.8)}/>
  <ellipse cx="100" cy="84" rx="33" ry="35" fill="${skin}" ${line()}/>
  <path d="M118 58 Q133 76 130 104 Q124 114 112 118 Q126 100 118 58 Z" fill="${skinShade}" opacity=".45"/>
  <ellipse cx="81" cy="101" rx="5.5" ry="3.2" fill="#e98f80" opacity=".45"/><ellipse cx="119" cy="101" rx="5.5" ry="3.2" fill="#e98f80" opacity=".45"/>
  <ellipse cx="88" cy="90" rx="5" ry="6.6" fill="${INK}"/><ellipse cx="112" cy="90" rx="5" ry="6.6" fill="${INK}"/>
  <circle cx="89.8" cy="87.4" r="2" fill="#fff"/><circle cx="113.8" cy="87.4" r="2" fill="#fff"/>
  <circle cx="86.5" cy="92.5" r=".9" fill="#fff" opacity=".8"/><circle cx="110.5" cy="92.5" r=".9" fill="#fff" opacity=".8"/>
  <path d="M82 79 q6 -3 11 0 M107 79 q5 -3 11 0" stroke="${hairShade}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <path d="M99 96 q1 2 2 0" stroke="${skinShade}" stroke-width="1.6" fill="none"/>
  <path d="M94 105 Q100 110 106 105" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>
  ${hides ? '' : `<path d="M66 80 C68 52 88 44 102 46 C120 46 134 56 135 80 C125 68 114 63 104 67 C97 59 85 62 77 71 C72 74 68 77 66 80 Z" fill="${hair}" ${line(2)}/>
  <path d="M84 56 Q96 50 110 52" stroke="${tint(hair, 0.3)}" stroke-width="2.4" fill="none" opacity=".7"/>`}
  ${look.head && HEADS[look.head] ? HEADS[look.head](u) : ''}
  <path d="M129 131 Q148 141 150 164 L139 170 Q135 151 123 143 Z" fill="${sleeve}" ${line()}/>
  ${look.hand && HANDS[look.hand] ? HANDS[look.hand](u) : ''}
  <circle cx="145" cy="171" r="7.5" fill="${skin}" ${line(1.8)}/>
  ${look.familiar && FAMILIARS[look.familiar] ? FAMILIARS[look.familiar](u) : ''}
</svg>`;
}

/** Vignette d'un objet seul, pour la garde-robe. */
export function itemSVG(item, { size = 64 } = {}) {
  const u = uid();
  const boxes = { head: '50 0 100 110', hand: '100 30 100 210', familiar: '0 160 100 90', body: '50 105 100 140', cape: '30 110 140 145', aura: '0 20 200 240' };
  // Cadrage serré des objets tenus en main (sinon ils paraissent minuscules).
  const handBoxes = {
    baton: '112 72 76 176', epee: '112 56 72 140', grimoire: '120 136 70 86', 'compas-runique': '108 70 84 150',
    'fiole-arcane': '116 100 66 100', 'marteau-runique': '108 70 84 176', 'plume-enchantee': '120 60 76 150',
    'bouclier-lion': '116 128 64 88', 'baton-cristal': '112 44 76 204', 'dague-gobeline': '118 96 60 96',
    'lanterne-spectrale': '118 160 58 70', trident: '112 26 76 222',
  };
  let body = '';
  if (item.slot === 'head') body = HEADS[item.id]?.(u) || '';
  else if (item.slot === 'hand') body = HANDS[item.id]?.(u) || '';
  else if (item.slot === 'familiar') body = FAMILIARS[item.id]?.(u) || '';
  else if (item.slot === 'body') body = robe(item.id, '#f2c9a4');
  else if (item.slot === 'cape') body = cape(item.id);
  else if (item.slot === 'aura') body = `${aura(item.id, u)}<circle cx="100" cy="140" r="18" fill="#efe3c8" opacity=".5"/>`;
  const box = (item.slot === 'hand' && handBoxes[item.id]) || boxes[item.slot];
  return `<svg class="item-svg" viewBox="${box}" width="${size}" height="${size}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}

// ---------- Boss (240 × 200) ----------

const BOSS_ART = {
  gobelin: (u) => `
    <ellipse cx="120" cy="188" rx="70" ry="9" fill="${INK}" opacity=".25"/>
    <path d="M78 186 Q74 140 92 120 L148 120 Q166 140 162 186 Z" fill="#6b4a2a" ${line()}/>
    <path d="M86 150 Q120 160 154 150" stroke="#4a3018" stroke-width="3" fill="none"/>
    <path d="M70 70 L34 52 L60 84 Z M170 70 L206 52 L180 84 Z" fill="#7fae4a" ${line()}/>
    <ellipse cx="120" cy="84" rx="52" ry="44" fill="#8fbd55" ${line()}/>
    <path d="M150 50 Q172 80 160 112 Q140 124 120 126 Q156 100 150 50 Z" fill="#6e9a3c" opacity=".6"/>
    <ellipse cx="100" cy="80" rx="11" ry="12" fill="#fff6c8" ${line(1.8)}/><ellipse cx="140" cy="80" rx="11" ry="12" fill="#fff6c8" ${line(1.8)}/>
    <circle cx="102" cy="82" r="5" fill="#c22b3a"/><circle cx="138" cy="82" r="5" fill="#c22b3a"/>
    <path d="M86 64 l22 8 M154 64 l-22 8" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M96 106 Q120 122 144 106 Q132 116 120 116 Q108 116 96 106 Z" fill="#3a1a1a" ${line(1.8)}/>
    <path d="M104 108 l4 7 l4 -6 M128 109 l4 6 l4 -7" fill="#fff6c8" ${line(1)}/>
    <g transform="rotate(-18 186 140)"><path d="M168 118 L208 112 L214 156 L174 162 Z" fill="#f4ead3" ${line()}/><path d="M176 128 l28 -4 M178 138 l24 -3 M180 148 l18 -2" stroke="#9a8a6a" stroke-width="1.6"/><path d="M178 124 l26 26 M204 122 l-24 30" stroke="#c22b3a" stroke-width="2.4"/></g>
    <path d="M40 150 Q56 138 64 152 Q50 160 40 150 Z" fill="#f4ead3" ${line(1.6)}/>`,
  golem: (u) => `
    <ellipse cx="120" cy="190" rx="84" ry="9" fill="${INK}" opacity=".25"/>
    <path d="M70 190 L78 140 L162 140 L170 190 Z" fill="#6f6b67" ${line()}/>
    <path d="M60 64 L180 64 L190 150 L50 150 Z" fill="#8d8a86" ${line()}/>
    <path d="M120 64 L180 64 L190 150 L130 150 Z" fill="#6f6b67" opacity=".6"/>
    <path d="M30 76 L62 70 L68 150 L36 156 Z M210 76 L178 70 L172 150 L204 156 Z" fill="#7d7a76" ${line()}/>
    <rect x="86" y="18" width="68" height="52" rx="10" fill="#a3a09b" ${line()}/>
    <circle cx="106" cy="44" r="6" fill="#b48cf0"/><circle cx="134" cy="44" r="6" fill="#b48cf0"/>
    <circle cx="106" cy="44" r="12" fill="#b48cf0" opacity=".3"/><circle cx="134" cy="44" r="12" fill="#b48cf0" opacity=".3"/>
    <path d="M96 100 l12 30 l12 -30 l12 30 l12 -30" stroke="#b48cf0" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M70 84 l20 8 l-4 14 M150 76 l16 10 M84 130 l22 -6" stroke="#5c5955" stroke-width="2" fill="none"/>
    <path d="M100 20 l6 12 M140 30 l-8 10" stroke="#6f6b67" stroke-width="2"/>
    <path d="M44 150 q-6 16 10 18 M196 150 q6 16 -10 18" stroke="${INK}" stroke-width="2" fill="#7d7a76"/>`,
  spectre: (u) => `
    <defs><radialGradient id="${u}g"><stop offset="0" stop-color="#d9e7ff" stop-opacity=".95"/><stop offset="1" stop-color="#8fa6d8" stop-opacity=".6"/></radialGradient></defs>
    <ellipse cx="120" cy="100" rx="100" ry="90" fill="#9db4ff" opacity=".15"/>
    <path d="M70 180 Q60 120 72 80 Q86 30 120 28 Q156 30 168 80 Q180 120 170 180 Q160 168 150 182 Q138 166 126 182 Q114 166 102 182 Q90 166 80 182 Z" fill="url(#${u}g)" ${line()}/>
    <path d="M72 90 Q54 110 40 104 Q52 96 58 80 M168 90 Q186 110 200 104 Q188 96 182 80" fill="url(#${u}g)" ${line(2)}/>
    <ellipse cx="104" cy="82" rx="9" ry="13" fill="${INK}"/><ellipse cx="136" cy="82" rx="9" ry="13" fill="${INK}"/>
    <circle cx="104" cy="84" r="3" fill="#9dffc8"/><circle cx="136" cy="84" r="3" fill="#9dffc8"/>
    <ellipse cx="120" cy="118" rx="10" ry="14" fill="${INK}" opacity=".85"/>
    <g transform="translate(176 46)"><circle r="20" fill="#f4ead3" ${line(2)}/><path d="M0 -13 V0 L9 6" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/><text x="0" y="-4" font-size="0" fill="none">.</text></g>
    <text x="40" y="60" font-family="Georgia, serif" font-style="italic" font-size="14" fill="#6f7fa8" opacity=".9">demain…</text>
    <path d="M86 50 Q100 40 112 42" stroke="#fff" stroke-width="3" opacity=".6" fill="none"/>`,
  hydre: (u) => `
    <ellipse cx="120" cy="190" rx="90" ry="9" fill="${INK}" opacity=".25"/>
    <path d="M60 190 Q56 140 90 128 L150 128 Q184 140 180 190 Z" fill="#2e8a7d" ${line()}/>
    <path d="M80 150 Q120 162 160 150 M76 172 Q120 184 164 172" stroke="#1f6158" stroke-width="2.4" fill="none"/>
    ${[[70, 54, -20], [120, 36, 0], [170, 54, 20]].map(([x, y, r]) => `
      <path d="M${120 + (x - 120) * 0.3} 132 Q${x - 6} ${y + 60} ${x} ${y + 18}" stroke="${INK}" stroke-width="22" fill="none" stroke-linecap="round"/>
      <path d="M${120 + (x - 120) * 0.3} 132 Q${x - 6} ${y + 60} ${x} ${y + 18}" stroke="#3fb3a2" stroke-width="17" fill="none" stroke-linecap="round"/>
      <g transform="rotate(${r} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="20" ry="16" fill="#3fb3a2" ${line()}/>
      <path d="M${x - 16} ${y + 6} Q${x} ${y + 22} ${x + 16} ${y + 6}" fill="#7a1a2a" ${line(1.6)}/>
      <path d="M${x - 10} ${y + 8} l3 6 l3 -5 M${x + 4} ${y + 9} l3 5 l3 -6" fill="#fff6c8"/>
      <circle cx="${x - 7}" cy="${y - 5}" r="3.4" fill="#ffd36a"/><circle cx="${x + 7}" cy="${y - 5}" r="3.4" fill="#ffd36a"/>
      <path d="M${x - 12} ${y - 14} l-4 -8 l8 4 M${x + 12} ${y - 14} l4 -8 l-8 4" fill="#7fd6c4" ${line(1.2)}/></g>`).join('')}
    <text x="30" y="186" font-family="Georgia, serif" font-size="12" fill="#1f6158">Ex. 1, 2, 3…</text>`,
  liche: (u) => `
    <defs><radialGradient id="${u}l"><stop offset="0" stop-color="#9a5cf0" stop-opacity=".6"/><stop offset="1" stop-color="#9a5cf0" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="120" cy="96" rx="110" ry="96" fill="url(#${u}l)"/>
    <path d="M66 192 Q72 120 96 100 L144 100 Q168 120 174 192 Z" fill="#2d1850" ${line()}/>
    <path d="M120 100 L144 100 Q168 120 174 192 L128 192 Z" fill="#1d0f36"/>
    <path d="M96 100 L120 150 L144 100" fill="none" stroke="#e0b43c" stroke-width="3"/>
    <path d="M84 50 Q86 16 120 14 Q154 16 156 50 Q156 76 140 84 L140 96 L100 96 L100 84 Q84 76 84 50 Z" fill="#e9e0cc" ${line()}/>
    <ellipse cx="106" cy="54" rx="9" ry="10" fill="${INK}"/><ellipse cx="134" cy="54" rx="9" ry="10" fill="${INK}"/>
    <circle cx="106" cy="55" r="3.5" fill="#9dffc8"/><circle cx="134" cy="55" r="3.5" fill="#9dffc8"/>
    <path d="M116 68 l4 6 l4 -6" fill="${INK}"/>
    <path d="M104 84 v8 M112 84 v9 M120 84 v9 M128 84 v9 M136 84 v8" stroke="${INK}" stroke-width="1.8"/>
    <path d="M84 30 L80 6 L94 22 L104 0 L114 22 L120 4 L126 22 L136 0 L146 22 L160 6 L156 30" fill="#c9bea6" ${line(1.8)}/>
    <path d="M186 50 L182 190" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M186 50 L182 190" stroke="#5a3a22" stroke-width="4" stroke-linecap="round"/>
    <circle cx="186" cy="42" r="12" fill="#9a5cf0" ${line(1.8)}/><circle cx="186" cy="42" r="22" fill="#9a5cf0" opacity=".3"/>
    <path d="M40 120 q-10 -14 0 -30 q2 12 8 14 q4 10 -8 16 z M60 160 q-8 -10 0 -22 q2 8 6 10 q2 8 -6 12 z" fill="#9dffc8" opacity=".8"/>`,
  dragon: (u) => `
    <defs><radialGradient id="${u}d"><stop offset="0" stop-color="#ffb347" stop-opacity=".55"/><stop offset="1" stop-color="#ff5a2a" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="120" cy="110" rx="118" ry="90" fill="url(#${u}d)"/>
    <path d="M100 96 Q40 30 6 40 Q30 60 26 92 Q50 84 64 110 Z" fill="#7a1f24" ${line()}/>
    <path d="M140 96 Q200 30 234 40 Q210 60 214 92 Q190 84 176 110 Z" fill="#6a1a1f" ${line()}/>
    <path d="M20 48 L64 104 M222 48 L176 104" stroke="#4a1014" stroke-width="2"/>
    <path d="M70 192 Q64 128 120 112 Q176 128 170 192 Z" fill="#b8262f" ${line()}/>
    <path d="M96 140 Q120 150 144 140 L144 192 L96 192 Z" fill="#e9c98a" ${line(1.6)}/>
    <path d="M96 156 h48 M96 172 h48" stroke="#c9a86a" stroke-width="2"/>
    <path d="M120 112 Q100 80 120 56 Q140 80 120 112 Z" fill="#b8262f" ${line()}/>
    <path d="M84 52 Q82 22 120 18 Q158 22 156 52 Q156 70 140 78 L100 78 Q84 70 84 52 Z" fill="#c9343c" ${line()}/>
    <path d="M90 26 L78 2 L102 20 M150 26 L162 2 L138 20" fill="#e9c98a" ${line(1.6)}/>
    <ellipse cx="104" cy="46" rx="6" ry="7" fill="#ffd36a"/><ellipse cx="136" cy="46" rx="6" ry="7" fill="#ffd36a"/>
    <path d="M104 41 v10 M136 41 v10" stroke="${INK}" stroke-width="2.4"/>
    <path d="M100 66 Q120 74 140 66" stroke="${INK}" stroke-width="2.2" fill="none"/>
    <circle cx="112" cy="60" r="1.8" fill="${INK}"/><circle cx="128" cy="60" r="1.8" fill="${INK}"/>
    <path d="M136 72 q30 6 44 -6 q-10 14 -2 22 q-18 -4 -40 -8 z" fill="#ffb347" opacity=".9"/><path d="M140 72 q20 4 30 -2 q-6 8 0 12 q-14 -2 -30 -6 z" fill="#ffe08a"/>
    <path d="M60 180 l-14 8 l20 2 M180 180 l14 8 l-20 2" stroke="${INK}" stroke-width="2" fill="#b8262f"/>
    <text x="120" y="188" font-family="Georgia, serif" font-weight="700" font-size="9" text-anchor="middle" textLength="44" lengthAdjust="spacingAndGlyphs" fill="#7a1f24">CONCOURS</text>`,
};

export function bossSVG(id, { size = 200, label = '' } = {}) {
  const u = uid();
  return `<svg class="boss-svg" viewBox="0 0 240 200" width="${size}" height="${Math.round(size * 0.83)}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${BOSS_ART[id]?.(u) || ''}</svg>`;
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
  return `<svg class="subject-svg" viewBox="-13 -14 26 28" width="${size}" height="${Math.round(size * 1.08)}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M0 -13 L12 -8 L12 3 Q12 11 0 14 Q-12 11 -12 3 L-12 -8 Z" fill="${s.color}" ${line(1.4)}/>${s.glyph}</svg>`;
}

/** Transforme une chaîne SVG en élément DOM. */
export function svgEl(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild;
}
