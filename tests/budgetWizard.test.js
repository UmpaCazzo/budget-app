// Test del budget a passi delle spese variabili (U1e).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  budgetSteps, nextBudgetStep, prevBudgetStep, usualAmount, initialBudgetDraft, setBase, setSame, setMonth,
  resetMonths, budgetStepError, draftMonths, budgetRow, budgetHero, differentText, budgetBars,
} from '../js/logic/budgetWizard.js';

const ali = [35000, 35000, 35000, 35000, 35000, 35000, 35000, 25000, 35000, 35000, 35000, 45000];

test('passi: «Sì» salta i mesi, «No» li aggiunge', () => {
  assert.deepEqual(budgetSteps({ same: null }), ['amount', 'same', 'summary']);
  assert.deepEqual(budgetSteps({ same: false }), ['amount', 'same', 'months', 'summary']);
  assert.equal(nextBudgetStep({ same: true }, 'same'), 'summary');
  assert.equal(nextBudgetStep({ same: false }, 'same'), 'months');
  assert.equal(prevBudgetStep({ same: true }, 'summary'), 'same');
  assert.equal(prevBudgetStep({ same: false }, 'amount'), null);
});

test('importo di solito e bozza iniziale', () => {
  assert.equal(usualAmount(ali), 35000);
  assert.equal(usualAmount([1, 2, 2, 1]), 1);
  assert.deepEqual(initialBudgetDraft(null), { base: 0, months: new Array(12).fill(0), same: null });
  const d = initialBudgetDraft({ months: ali });
  assert.equal(d.base, 35000);
  assert.equal(d.same, false);
  assert.equal(initialBudgetDraft({ months: new Array(12).fill(6000) }).same, true);
});

test('cambiare l\'importo di solito lascia i mesi diversi', () => {
  const d = setBase(initialBudgetDraft({ months: ali }), 40000);
  assert.equal(d.months[0], 40000);
  assert.equal(d.months[7], 25000);
  assert.equal(d.months[11], 45000);
  const fresh = setSame(setBase(initialBudgetDraft(null), 35000), false);
  assert.deepEqual(fresh.months, new Array(12).fill(35000));
});

test('«Sì» rende tutti i mesi uguali; mese e ripristino', () => {
  const d = initialBudgetDraft({ months: ali });
  assert.deepEqual(draftMonths(setSame(d, true)), new Array(12).fill(35000));
  const m = setMonth(setSame(d, false), 0, 10000);
  assert.equal(m.months[0], 10000);
  assert.deepEqual(resetMonths(m).months, new Array(12).fill(35000));
});

test('errori dei passi', () => {
  assert.match(budgetStepError('amount', { base: 0 }), /maggiore di zero/);
  assert.equal(budgetStepError('amount', { base: 100 }), '');
  assert.match(budgetStepError('months', { months: [-1, ...new Array(11).fill(0)] }), /non valido/);
});

test('riga dell\'elenco', () => {
  assert.deepEqual(budgetRow(undefined), { amount: '–', unit: '', sub: 'Nessun budget · tocca per impostarlo', empty: true });
  assert.deepEqual(budgetRow(new Array(12).fill(6000)), { amount: '60 €', unit: 'al mese', sub: 'Uguale ogni mese', empty: false });
  assert.deepEqual(budgetRow(ali), { amount: '350 €', unit: 'in media', sub: 'Diverso in 2 mesi', empty: false });
});

test('riepilogo, testo dei mesi diversi e barrette', () => {
  assert.deepEqual(budgetHero(ali), { label: 'In media', value: '350 € al mese', sub: "4.200 € nell'anno · 2 mesi diversi" });
  assert.deepEqual(budgetHero(new Array(12).fill(4000)), { label: 'Al mese', value: '40 € al mese', sub: "480 € nell'anno" });
  assert.equal(differentText(ali, 35000), 'Agosto 250 € · dicembre 450 €');
  const bars = budgetBars(ali, 35000);
  assert.equal(bars[11].height, 100);
  assert.equal(bars[0].height, 78);
  assert.equal(bars[7].diff, true);
  assert.equal(bars[0].diff, false);
});
