import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewHeistRun } from '../src/heist/runGenerator.ts';
import { heistModeLabel } from '../src/heist/types.ts';

test('Heist runs carry the House Rules mode chosen at creation', () => {
  for (const mode of ['advantage', 'fair', 'unfair', 'rigged']) {
    const run = createNewHeistRun(4242, mode);
    assert.equal(run.houseRulesMode, mode);
    assert.equal(heistModeLabel(run.houseRulesMode), mode[0].toUpperCase() + mode.slice(1));
  }
});

test('Heist runs default to Fair rules and label legacy saved runs as Fair', () => {
  assert.equal(createNewHeistRun(7).houseRulesMode, 'fair');
  assert.equal(heistModeLabel(undefined), 'Fair');
});

import { getDailyHeistSeed, getDailyHeistLabel } from '../src/heist/config.ts';
import { loadAppSettings, suitTextClass } from '../src/lib/appSettings.js';

test('daily heist seed is stable within a day and changes across days', () => {
  const a = getDailyHeistSeed(new Date(2026, 11, 3, 1, 0));
  const b = getDailyHeistSeed(new Date(2026, 11, 3, 23, 59));
  const c = getDailyHeistSeed(new Date(2026, 11, 4, 0, 1));
  assert.equal(a, b);
  assert.notEqual(a, c);
  assert.match(getDailyHeistLabel(new Date(2026, 11, 3)), /Dec 3, 2026/);
});

test('accessibility defaults are off and colourblind deck separates all four suits', () => {
  assert.equal(loadAppSettings().largeText, false);
  assert.equal(loadAppSettings().highContrast, false);
  assert.equal(loadAppSettings().colorblindDeck, false);
  assert.equal(loadAppSettings().reduceMotion, false);
  const classes = ['h', 'd', 'c', 's'].map((s) => suitTextClass(s, '2', true));
  assert.equal(new Set(classes).size, 4);
  // 2-colour default unchanged for red/black suits.
  assert.equal(suitTextClass('h', '2'), suitTextClass('d', '2'));
});

import { getDailyHeistMode, PERK_VALUES } from '../src/heist/config.ts';

test('daily heist mode is deterministic per date and weighted fair-heavy', () => {
  const a = new Date(2026, 11, 3, 1, 0);
  const b = new Date(2026, 11, 3, 23, 59);
  assert.equal(getDailyHeistMode(a), getDailyHeistMode(b));
  const counts = { fair: 0, unfair: 0, rigged: 0, advantage: 0 };
  for (let d = 0; d < 3650; d += 1) {
    const date = new Date(2026, 0, 1 + d);
    counts[getDailyHeistMode(date)] += 1;
  }
  const pct = (m) => counts[m] / 3650;
  assert.ok(pct('fair') > 0.48 && pct('fair') < 0.62, `fair share ${pct('fair')}`);
  assert.ok(pct('unfair') > 0.24 && pct('unfair') < 0.36, `unfair share ${pct('unfair')}`);
  assert.ok(pct('rigged') > 0.07 && pct('rigged') < 0.17, `rigged share ${pct('rigged')}`);
  assert.ok(pct('advantage') > 0.005 && pct('advantage') < 0.07, `advantage share ${pct('advantage')}`);
});

test('push protection fires every 10th loss', () => {
  assert.equal(PERK_VALUES.push_protection_interval, 10);
});
