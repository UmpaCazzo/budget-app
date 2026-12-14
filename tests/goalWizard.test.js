// Test del modulo «+ Obiettivo» (B4c). Avvio: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monthIndex } from '../js/logic/goalMath.js';
import {
  goalSteps, nextGoalStep, prevGoalStep, emptyGoalDraft, goalStepError, deadlineNote, startNote, monthCells,
  neededBox, quotaChoices, quotaInfo, defaultQuota, prepareQuota, summaryHero, summaryRows, planNote, editNote,
  draftFromGoal, freeForGoal, firstShownYear, GOAL_SUGGESTIONS,
} from '../js/logic/goalWizard.js';

const E = 100;
const dec14 = { year: 2026, month: 12, day: 14 };   // prima quota: dicembre 2026
const dec20 = { year: 2026, month: 12, day: 20 };   // prima quota: gennaio 2027
const auto = () => ({ ...emptyGoalDraft(), name: 'Auto nuova', target: 8000 * E, startAmount: 2000 * E, deadline: monthIndex(2029, 12) });

test('passi: 5, «Nessuna cifra» salta il passo 3', () => {
  assert.deepEqual(goalSteps(auto()), ['what', 'amount', 'when', 'quota', 'summary']);
  const none = { ...auto(), noTarget: true };
  assert.deepEqual(goalSteps(none), ['what', 'amount', 'quota', 'summary']);
  assert.equal(nextGoalStep(none, 'amount'), 'quota');
  assert.equal(prevGoalStep(none, 'quota'), 'amount');
  assert.equal(prevGoalStep(auto(), 'what'), null);
  assert.ok(!GOAL_SUGGESTIONS.includes('Cuscinetto'));
});

test('errori dei passi', () => {
  const d = emptyGoalDraft();
  assert.match(goalStepError('what', d, dec14), /nome/);
  assert.match(goalStepError('amount', d, dec14), /quanto ti serve/);
  assert.equal(goalStepError('amount', { ...d, noTarget: true }, dec14), '');
  assert.match(goalStepError('amount', { ...auto(), startAmount: 8000 * E }, dec14), /tutta la cifra/);
  assert.match(goalStepError('when', { ...auto(), deadline: null }, dec14), /Nessuna scadenza/);
  assert.equal(goalStepError('when', { ...auto(), deadline: null, noDeadline: true }, dec14), '');
  assert.match(goalStepError('when', { ...auto(), deadline: monthIndex(2026, 12) }, dec20), /da gennaio 2027/);
  assert.match(goalStepError('quota', { ...auto(), quota: 0 }, dec14), /maggiore di zero/);
});

test('passo 3: regola del 15, mesi non scegliibili, nota', () => {
  assert.equal(startNote(dec14), 'Prima quota: dicembre 2026 (fino al 15 si parte da questo mese, dal 16 dal mese dopo)');
  assert.equal(deadlineNote(monthIndex(2029, 12), dec14), 'Dicembre 2029: mancano 37 mesi, da dicembre 2026.');
  assert.equal(deadlineNote(monthIndex(2029, 12), dec20), 'Dicembre 2029: mancano 36 mesi, da gennaio 2027.');
  assert.equal(monthCells(2026, emptyGoalDraft(), dec14)[11].disabled, false);
  assert.equal(monthCells(2026, emptyGoalDraft(), dec20)[11].disabled, true);
  assert.equal(monthCells(2056, emptyGoalDraft(), dec14)[11].disabled, false);
  assert.equal(monthCells(2057, emptyGoalDraft(), dec14)[0].disabled, true);
  assert.equal(firstShownYear(emptyGoalDraft(), dec14), 2027);
  assert.equal(monthCells(2029, auto(), dec14)[11].on, true);
});

test('passo 4: quota che serve, alternative, cifra a mano oltre il libero', () => {
  const box = neededBox(auto(), dec20, 420 * E);
  assert.equal(box.value, '167 al mese'.replace('167', '167 €'));
  assert.equal(box.sub, '6.000 € mancanti ÷ 36 mesi, da gennaio 2027');
  assert.equal(box.over, '');
  const alts = quotaChoices(auto(), dec20, 420 * E);
  assert.deepEqual(alts.map((a) => a.quota), [250 * E, 150 * E, 100 * E]);
  assert.equal(alts[0].delta, '12 mesi prima');
  assert.equal(alts[1].late, true);
  const mine = quotaInfo(auto(), dec20, 420 * E, 500 * E);
  assert.equal(mine.over, 'Supera il tuo libero mensile di 80 €');
  assert.equal(mine.lib, '−80 €/mese');
  assert.equal(defaultQuota(auto(), dec20, 420 * E), 167 * E);
});

test('passo 4: senza scadenza o senza cifra, proposta al 50% del libero', () => {
  const open = { ...auto(), noDeadline: true };
  assert.equal(defaultQuota(open, dec14, 420 * E), 200 * E);
  assert.equal(neededBox(open, dec14, 420 * E), null);
  const none = { ...emptyGoalDraft(), name: 'Regali', noTarget: true };
  const c = quotaChoices(none, dec14, 420 * E);
  assert.equal(c.find((x) => x.quota === 200 * E).when, '2.400 € in un anno');
});

test('prepareQuota: la quota scelta resta finché non cambiano cifra o scadenza', () => {
  let d = prepareQuota(auto(), dec20, 420 * E);
  d = { ...d, quota: 250 * E };
  assert.equal(prepareQuota(d, dec20, 420 * E).quota, 250 * E);
  assert.equal(prepareQuota({ ...d, target: 9000 * E }, dec20, 420 * E).quota, 195 * E);
});

test('riepilogo e note', () => {
  const d = { ...auto(), quota: 182 * E };
  assert.deepEqual(summaryHero(d), { label: 'Auto nuova · risparmio', value: '8.000 €', sub: '2.000 € già da parte · entro dicembre 2029' });
  assert.deepEqual(summaryRows(d, dec20).map((r) => r[2]), ['Auto nuova · risparmio', '8.000 € · già 2.000 €', 'Dicembre 2029', '182 € da gennaio 2027']);
  assert.equal(summaryRows({ ...d, noTarget: true }, dec20).length, 3);
  assert.equal(planNote(d, dec14), 'Nel Piano compare la voce «Auto nuova» nella riga Risparmio: 182 € al mese nel 2026 (da dicembre), nel 2027, nel 2028 e nel 2029.');
  assert.equal(planNote({ ...d, deadline: monthIndex(2027, 7) }, dec20), 'Nel Piano compare la voce «Auto nuova» nella riga Risparmio: 182 € al mese nel 2027 (fino a luglio).');
  assert.match(planNote({ ...d, noDeadline: true }, dec20), /nel 2027; ogni anno nuovo prosegue/);
  assert.equal(editNote({ ...d, quota: 100 * E }, dec14, true), 'Le quote da dicembre 2026 diventano 100 € al mese; le modifiche fatte a mano sui singoli mesi si perdono.');
  assert.equal(editNote({ ...d, quota: 100 * E }, dec20, false), 'Le quote da gennaio 2027 diventano 100 € al mese.');
});

test('Modifica: bozza dall\'obiettivo salvato e libero tolti gli altri', () => {
  const fund = { name: 'Vacanze', goalType: 'saving', targetAmount: 1500 * E, targetDate: '2027-07', startAmount: 300 * E };
  const plans = [{ year: 2027, months: [120, 120, 120, 120, 120, 120, 120, 0, 0, 0, 0, 0].map((v) => v * E) }];
  const d = draftFromGoal(fund, plans, dec20);
  assert.equal(d.deadline, monthIndex(2027, 7));
  assert.equal(d.quota, 120 * E);
  assert.equal(prepareQuota(d, dec20, 420 * E).quota, 120 * E);
  const cushion = [{ year: 2027, months: new Array(12).fill(210 * E) }];
  assert.equal(freeForGoal(420 * E, [cushion], dec20), 210 * E);
  assert.equal(freeForGoal(420 * E, [cushion], dec14), 420 * E); // a dicembre 2026 il cuscinetto non ha quota
});

test('Dettaglio: righe sotto la barra', async () => {
  const { goalDetailText } = await import('../js/logic/goalText.js');
  const now = { year: 2027, month: 3, day: 1 };
  const on = goalDetailText({ kind: 'onTrack', missing: 600 * E, quota: 120 * E, needed: 120 * E }, { deadline: monthIndex(2027, 7), from: monthIndex(2027, 3), now });
  assert.equal(on.missing, 'Mancano 600 € · 5 mesi');
  assert.equal(on.line, 'Con 120 € al mese ci arrivi a luglio 2027.');
  const be = goalDetailText({ kind: 'behind', missing: 600 * E, quota: 100 * E, needed: 120 * E }, { deadline: monthIndex(2027, 7), from: monthIndex(2027, 3), now });
  assert.equal(be.line, 'Con 100 € al mese arrivi ad agosto 2027: per la scadenza servono 120 € al mese.');
});
