// Pelli: token completi, solo tavolozza nel livello di significato, contrasto.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parseCssVars, resolveVar, hexToRgb, contrastRatio } from '../js/logic/color.js';
import {
  COLOR_TOKENS, SHAPE_TOKENS, TEXT_PAIRS, GRAPHIC_PAIRS, TEXT_MIN, GRAPHIC_MIN,
} from '../js/themes/tokens.js';

const LIGHT = ':root';
const DARK = ':root[data-mode="dark"]';
const dir = new URL('../css/skins/', import.meta.url);
const read = (file) => parseCssVars(readFileSync(new URL(file, dir), 'utf8'));
const base = read('base.css');

// Variabili attive in una modalità: base chiara, poi base scura, poi il mondo (chiaro, scuro).
function modeVars(skin, dark) {
  return Object.assign({}, base[LIGHT], dark ? base[DARK] : {}, skin[LIGHT], dark ? skin[DARK] : {});
}

const skins = readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => [f, read(f)]);

test('funzioni dei colori', () => {
  assert.deepEqual(hexToRgb('#fff'), [255, 255, 255]);
  assert.equal(hexToRgb('rgba(0,0,0,1)'), null);
  assert.equal(Math.round(contrastRatio('#000000', '#FFFFFF')), 21);
  const vars = { '--a': 'var(--b)', '--b': '#123456', '--c': 'var(--c)' };
  assert.equal(resolveVar(vars, '--a'), '#123456');
  assert.equal(resolveVar(vars, '--c'), null);
  assert.equal(resolveVar(vars, '--x'), null);
});

test('la base definisce carattere e raggi', () => {
  for (const name of SHAPE_TOKENS) assert.ok(base[LIGHT][name], `manca ${name}`);
});

for (const [file, skin] of skins) {
  for (const dark of [false, true]) {
    const mode = `${file} ${dark ? 'scura' : 'chiara'}`;
    const vars = modeVars(skin, dark);

    test(`${mode}: token completi e risolti`, () => {
      for (const name of COLOR_TOKENS) assert.ok(resolveVar(vars, name), `manca o non si risolve ${name}`);
    });

    test(`${mode}: il significato punta solo alla tavolozza`, () => {
      const own = Object.assign({}, skin[LIGHT], dark ? skin[DARK] : {});
      for (const name of COLOR_TOKENS.filter((n) => n in own)) {
        assert.match(own[name], /^var\(--p-[\w-]+\)$/, `${name} = ${own[name]}`);
      }
    });

    test(`${mode}: contrasto`, () => {
      const fails = [];
      const check = (pairs, min) => {
        for (const [fg, bg] of pairs) {
          const ratio = contrastRatio(resolveVar(vars, fg), resolveVar(vars, bg));
          if (ratio < min) fails.push(`${fg} su ${bg}: ${ratio.toFixed(2)} < ${min}`);
        }
      };
      check(TEXT_PAIRS, TEXT_MIN);
      check(GRAPHIC_PAIRS, GRAPHIC_MIN);
      assert.deepEqual(fails, []);
    });
  }
}
