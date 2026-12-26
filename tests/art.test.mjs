import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { heroSVG, itemSVG } from '../js/art.js';
import { ITEMS, DEFAULT_LOOK, SKINS, HAIRS } from '../js/game.js';

test('Chaque équipement a une vignette et une couche disponible hors connexion', () => {
  const worker = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const item of ITEMS) {
    const icon = itemSVG(item);
    const hero = heroSVG({ ...DEFAULT_LOOK, [item.slot]: item.id });
    const file = icon.match(/href="(art\/[^"]+)"/)?.[1];
    assert.ok(file && hero.includes(file), item.id);
    assert.ok(existsSync(new URL('../' + file, import.meta.url)), file);
    assert.ok(worker.includes("'" + file + "'"), file);
    assert.doesNotMatch(icon + hero, /NaN|undefined/);
  }
});

test('Les couleurs de peau et de cheveux se combinent indépendamment sans coiffe', () => {
  const styles = new Set();
  for (const skin of SKINS) for (const hair of HAIRS) {
    const svg = heroSVG({ ...DEFAULT_LOOK, head: null, skin: skin.id, hair: hair.id });
    assert.ok(!svg.includes('coiffes.webp'));
    styles.add(svg.match(/<filter [^>]+color-interpolation-filters[^>]*>(.*?)<\/filter>/s)[1]);
  }
  assert.equal(styles.size, SKINS.length * HAIRS.length);
});
