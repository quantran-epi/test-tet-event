import test from 'node:test';
import assert from 'node:assert/strict';
import { OPEN_HOUSE_THEMES, getOpenHouseTheme } from './openHouses';

test('all 6 open-door house interiors use distinct themes, scrolls, palettes, lamps, and side props', () => {
  const seeds = [1, 2, 3, 5, 6, 8];
  const themes = seeds.map((s) => getOpenHouseTheme(s));

  assert.equal(Object.keys(OPEN_HOUSE_THEMES).length, 6);
  assert.equal(new Set(themes.map((t) => t.id)).size, 6);
  assert.equal(new Set(themes.map((t) => t.scrollChar)).size, 6);
  assert.equal(new Set(themes.map((t) => t.wallColor)).size, 6);
  assert.equal(new Set(themes.map((t) => t.rugColor)).size, 6);
  assert.equal(new Set(themes.map((t) => t.lampStyle)).size, 6);
  assert.equal(new Set(themes.map((t) => t.sideProp)).size, 6);
  assert.ok(new Set(themes.map((t) => t.blossomKind)).size >= 3);
  assert.ok(new Set(themes.map((t) => t.rugShape)).size >= 3);
  assert.ok(new Set(themes.map((t) => t.tableShape)).size >= 3);
});
