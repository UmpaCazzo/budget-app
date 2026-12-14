// Test del modulo a passi delle voci fisse (U1d).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  wizardSteps, prevStep, nextStep, whenQuestion, monthsSentence, amountQuestion, stepError,
  initialDraft, changeCategory, draftToItem, frequencyChoices,
} from '../js/logic/itemWizard.js';

test('passi: la frequenza bloccata salta "Ogni quanto"', () => {
  assert.deepEqual(wizardSteps(), ['category', 'frequency', 'when', 'amount', 'summary']);
  const s = wizardSteps({ locked: true });
  assert.deepEqual(s, ['category', 'when', 'amount', 'summary']);
  assert.equal(nextStep(s, 'category'), 'when');
  assert.equal(prevStep(s, 'category'), null);
  assert.equal(nextStep(s, 'summary'), null);
});

test('domande del passo "Quando"', () => {
  assert.deepEqual(whenQuestion('fixed', 'monthly', 2027), { question: 'Che giorno del mese la paghi?', pickMonths: 'none', dayLabel: null });
  assert.equal(whenQuestion('fixed', 'bimonthly', 2027).question, 'In che mese la paghi la prima volta nel 2027?');
  assert.equal(whenQuestion('income', 'annual', 2027).question, 'In che mese ti arriva?');
  assert.equal(whenQuestion('fixed', 'custom', 2027).pickMonths, 'many');
});

test('frase dei mesi', () => {
  assert.equal(monthsSentence('fixed', { frequency: 'bimonthly', startMonth: 8 }), 'La pagherai ad agosto, ottobre e dicembre.');
  assert.equal(monthsSentence('income', { frequency: 'custom', months: [6, 12] }), 'Ti arriverà a giugno e dicembre.');
  assert.equal(monthsSentence('fixed', { frequency: 'custom', months: [] }), '');
});

test('domanda dell\'importo', () => {
  assert.equal(amountQuestion('fixed', 'bimonthly'), 'Quanto paghi ogni 2 mesi?');
  assert.equal(amountQuestion('fixed', 'once'), 'Quanto costa?');
  assert.equal(amountQuestion('income', 'monthly'), 'Quanto ti arriva ogni mese?');
  assert.equal(amountQuestion('fixed', 'custom'), 'Quanto paghi ogni volta?');
});

test('errori dei passi', () => {
  assert.equal(stepError('when', { frequency: 'custom', months: [], dueDay: 1 }), 'Tocca almeno un mese.');
  assert.equal(stepError('when', { frequency: 'monthly', dueDay: 32 }), 'Il giorno va da 1 a 31.');
  assert.equal(stepError('amount', { amount: 0 }), 'Scrivi un importo più grande di zero.');
  assert.equal(stepError('summary', { name: ' ' }), 'Scrivi un nome.');
  assert.equal(stepError('amount', { amount: 100 }), null);
});

test('bozza nuova con la proposta della categoria; bozza da voce esistente', () => {
  const luce = { id: 'l', name: 'Luce' };
  const d = initialDraft({ category: luce, proposal: { frequency: 'bimonthly', month: 2 }, accountId: 'c1' });
  assert.equal(d.frequency, 'bimonthly');
  assert.equal(d.startMonth, 2);
  assert.equal(d.name, 'Luce');
  assert.equal(d.accountId, 'c1');
  const e = initialDraft({ item: { name: 'Affitto', amount: -75000, frequency: 'monthly', startMonth: 1, dueDay: 5, categoryId: 'a' } });
  assert.equal(e.amount, 75000);
  assert.equal(e.dueDay, 5);
});

test('cambio di categoria: resta quanto scritto, frequenza dalla proposta', () => {
  const gas = { id: 'g', name: 'Gas' }; const luce = { id: 'l', name: 'Luce' };
  const draft = { name: 'Gas', amount: 7000, estimated: true, frequency: 'monthly', startMonth: 1, months: [], dueDay: 20, accountId: 'c1', categoryId: 'g' };
  const d = changeCategory(draft, { oldCategory: gas, newCategory: luce, proposal: { frequency: 'bimonthly' } });
  assert.equal(d.name, 'Luce');
  assert.equal(d.amount, 7000);
  assert.equal(d.dueDay, 20);
  assert.equal(d.frequency, 'bimonthly');
  assert.equal(d.categoryId, 'l');
});

test('dati da salvare: mesi solo per "mesi a scelta"', () => {
  const c = draftToItem({ name: ' Rate ', amount: 100, frequency: 'custom', months: [9, 3, 3], startMonth: 1, dueDay: '5', accountId: '', categoryId: 'x' });
  assert.deepEqual(c.months, [3, 9]);
  assert.equal(c.startMonth, 3);
  assert.equal(c.name, 'Rate');
  assert.equal(draftToItem({ name: 'A', amount: 1, frequency: 'monthly', months: [2], startMonth: 1, dueDay: 1 }).months, undefined);
});

test('scelte della frequenza con esempi per tipo', () => {
  assert.equal(frequencyChoices('fixed').length, 7);
  assert.equal(frequencyChoices('income')[0].hint, 'stipendio, pensione');
});
