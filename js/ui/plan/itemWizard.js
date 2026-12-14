// Piano · modulo a passi di una voce fissa (tela U1d): spesa, ogni quanto, quando, importo, riepilogo.
// Voce nuova: dal passo 1. Voce esistente: dal riepilogo; "cambia" porta al passo e poi torna lì.

import { esc, formatMoney, centsToInput, parseMoney } from '../components/dom.js';
import { openWizard } from '../components/wizard.js';
import { createTilePicker } from '../components/tilePicker.js';
import { createSwitch } from '../components/controls.js';
import { openSheet } from '../components/sheet.js';
import { categoryLabel } from '../../themes/themes.js';
import { saveFixedItem, setFixedItemArchived } from '../../logic/plan.js';
import { MONTHS, MONTHS_LONG } from '../../logic/planMath.js';
import { planProposalFor } from '../../logic/defaultCategories.js';
import { itemWeight, frequencyShort, dueMonths } from '../../logic/itemText.js';
import {
  wizardSteps, prevStep, nextStep, frequencyChoices, frequencyQuestion, whenQuestion, monthsSentence,
  amountQuestion, estimateHint, stepError, initialDraft, changeCategory, draftToItem,
} from '../../logic/itemWizard.js';

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);
const TEXT = {
  fixed: { kicker: 'Nuova spesa fissa', list: 'Spese fisse', save: 'Salva la spesa', first: 'Che spesa vuoi aggiungere?', what: 'Spesa' },
  income: { kicker: 'Nuova entrata', list: 'Entrate', save: "Salva l'entrata", first: 'Che entrata vuoi aggiungere?', what: 'Entrata' },
};
const hideError = (el) => { const e = el.querySelector('.field-error'); if (e) e.hidden = true; };
const node = (html) => { const d = document.createElement('div'); d.className = 'wizard-step'; d.innerHTML = html; return d; };

// p: piano dell'anno (loadPlan); item: voce esistente o null; onDone(): ridisegna l'elenco.
export function openItemWizard({ kind, p, accounts, item = null, onDone }) {
  const { year, categories } = p;
  const T = TEXT[kind];
  const catById = (id) => categories.find((c) => c.id === id);
  const groups = categories.filter((c) => !c.parentId && !c.archived).sort(byOrder);
  const type = kind === 'income' ? 'income' : 'fixed';
  const tileGroups = groups.map((g, k) => ({
    title: categoryLabel(g), cat: (k % 8) + 1,
    tiles: categories.filter((c) => c.parentId === g.id && !c.archived && c.type === type).sort(byOrder)
      .map((c) => ({ value: c.id, label: categoryLabel(c) })),
  })).filter((g) => g.tiles.length);
  const groupCat = (cat) => (groups.findIndex((g) => g.id === cat?.parentId) % 8 + 8) % 8 + 1;

  let draft = item ? initialDraft({ item }) : null;
  let step = item ? 'summary' : 'category';
  let fromSummary = false; // passo aperto da "cambia": Avanti e Indietro tornano al riepilogo
  let error = '';

  const category = () => catById(draft?.categoryId);
  const proposal = () => planProposalFor(category());
  const steps = () => wizardSteps({ locked: !!proposal()?.locked });
  const signed = () => ({ ...draft, amount: kind === 'income' ? draft.amount : -draft.amount });

  const go = (s) => { step = s; error = ''; draw(); };
  const finish = () => { wiz.close(); onDone?.(); };
  const back = () => {
    if (fromSummary && step !== 'summary') { fromSummary = false; return go('summary'); }
    const prev = item && step === 'summary' ? null : prevStep(steps(), step);
    if (!prev) return wiz.close();
    go(prev);
  };
  const forward = () => {
    const err = stepError(step, draft);
    if (err) { error = err; return draw(); }
    if (fromSummary) { fromSummary = false; return go('summary'); }
    go(nextStep(steps(), step));
  };
  const wiz = openWizard({ onBack: back });

  // Promemoria sopra la domanda: "Luce · ogni 2 mesi".
  const chosen = (extra) => {
    const c = category();
    return `<div class="wizard-chosen"><span class="item-icon cat${groupCat(c)}" aria-hidden="true">${esc((categoryLabel(c || {}).trim()[0] || '?').toUpperCase())}</span>
      <span><strong>${esc(c ? categoryLabel(c) : '')}</strong>${extra ? ` · ${esc(extra)}` : ''}</span></div>`;
  };
  const head = (q) => `<div class="wizard-head"><span class="wizard-kicker">${esc(item ? draft.name : T.kicker)}</span><h1 class="wizard-q">${esc(q)}</h1></div>`;
  const errHtml = () => `<p class="field-error" role="alert"${error ? '' : ' hidden'}>${esc(error)}</p>`;
  const nextBtn = (label = 'Avanti') => `<div class="wizard-foot">${errHtml()}<button type="button" class="btn btn--primary btn--block" data-next>${esc(label)}</button></div>`;

  const views = {
    category() {
      const el = node(head(T.first));
      const footer = kind === 'fixed'
        ? '<p class="tile-foot">Una spesa che cambia ogni mese, come la spesa al supermercato? <a href="#/piano-variabili" data-variable>Budget spese variabili</a></p>'
        : '';
      if (!tileGroups.length) {
        el.insertAdjacentHTML('beforeend', '<p class="muted">Nessuna categoria di questo tipo: creane una in Altro → Categorie.</p>');
        return el;
      }
      el.append(createTilePicker({
        groups: tileGroups, selected: draft?.categoryId, footer,
        onPick: (id) => {
          const newCategory = catById(id);
          const prop = planProposalFor(newCategory);
          draft = draft
            ? changeCategory(draft, { oldCategory: category(), newCategory, proposal: prop })
            : initialDraft({ category: newCategory, proposal: prop, accountId: accounts[0]?.id || '' });
          fromSummary = false; // cambiando spesa si ricontrollano i passi
          go(nextStep(steps(), 'category'));
        },
      }));
      el.querySelector('[data-variable]')?.addEventListener('click', () => wiz.close());
      return el;
    },

    frequency() {
      const el = node(chosen('') + head(frequencyQuestion(kind)) + `<div class="choice-list">${frequencyChoices(kind).map((c) => `
        <button type="button" class="choice" data-freq="${c.value}" aria-pressed="${c.value === draft.frequency}">
          <span class="choice-body"><span class="choice-title">${esc(c.label)}</span>${c.hint ? `<span class="choice-sub">${esc(c.hint)}</span>` : ''}</span>
        </button>`).join('')}</div>`);
      el.querySelectorAll('[data-freq]').forEach((b) => b.addEventListener('click', () => {
        if (b.dataset.freq !== draft.frequency) {
          draft.frequency = b.dataset.freq;
          if (draft.frequency === 'custom' && !draft.months.length) draft.months = [Number(draft.startMonth) || 1];
        }
        forward();
      }));
      return el;
    },

    when() {
      const w = whenQuestion(kind, draft.frequency, year);
      const months = w.pickMonths === 'none' ? '' : `
        <div class="month-pick" role="group" aria-label="Mesi">${MONTHS.map((m, k) => `
          <button type="button" data-month="${k + 1}">${m.toLowerCase()}</button>`).join('')}</div>
        <p class="wizard-note" data-sentence></p>`;
      const dayLabel = w.dayLabel ? `<label class="wizard-label" for="wz-day">${esc(w.dayLabel)}</label>` : '';
      const el = node(chosen(frequencyShort(draft.frequency)) + head(w.question) + months + `
        <div class="wizard-day">${dayLabel}
          <span class="stepper">
            <button type="button" class="stepper-btn" data-day="-1" aria-label="Un giorno prima">−</button>
            <input id="wz-day" class="stepper-in" inputmode="numeric" value="${esc(draft.dueDay)}" aria-label="Giorno"${w.dayLabel ? '' : ' data-autofocus'}>
            <button type="button" class="stepper-btn" data-day="1" aria-label="Un giorno dopo">+</button>
          </span>
          <span class="wizard-note">Se non lo sai, va bene anche una data indicativa.</span>
        </div>` + nextBtn());
      const paint = () => {
        // mese scelto (pieno) e mesi che seguono (chiari); con "mesi a scelta" tutti pieni
        const custom = draft.frequency === 'custom';
        const start = Number(draft.startMonth) || 1;
        const due = new Set(dueMonths(draft).map((k) => k + 1));
        el.querySelectorAll('[data-month]').forEach((b) => {
          const m = Number(b.dataset.month);
          const on = custom ? due.has(m) : m === start;
          b.className = on ? 'on' : due.has(m) ? 'next' : '';
          b.setAttribute('aria-pressed', String(on));
        });
        const s = el.querySelector('[data-sentence]');
        if (s) s.textContent = draft.frequency === 'once' || draft.frequency === 'annual' ? '' : monthsSentence(kind, draft);
      };
      el.querySelectorAll('[data-month]').forEach((b) => b.addEventListener('click', () => {
        const m = Number(b.dataset.month);
        if (draft.frequency === 'custom') {
          draft.months = draft.months.includes(m) ? draft.months.filter((x) => x !== m) : [...draft.months, m];
        } else draft.startMonth = m;
        paint();
      }));
      const day = el.querySelector('#wz-day');
      day.addEventListener('input', () => { draft.dueDay = day.value; hideError(el); });
      el.querySelectorAll('[data-day]').forEach((b) => b.addEventListener('click', () => {
        const d = Math.min(31, Math.max(1, (Number(day.value) || 1) + Number(b.dataset.day)));
        day.value = d; draft.dueDay = d;
      }));
      el.querySelector('[data-next]').addEventListener('click', forward);
      if (months) paint();
      return el;
    },

    amount() {
      const el = node(chosen(frequencyShort(draft.frequency)) + head(amountQuestion(kind, draft.frequency)) + `
        <label class="amount-in"><input id="wz-amount" inputmode="decimal" value="${draft.amount ? esc(centsToInput(draft.amount).replace(/,00$/, '')) : ''}" placeholder="0" aria-label="Importo in euro" data-autofocus><span aria-hidden="true">€</span></label>
        <div class="panel" data-switch></div>
        <p class="wizard-hint" data-hint${draft.estimated ? '' : ' hidden'}>${esc(estimateHint(kind))}</p>` + nextBtn());
      const sw = createSwitch({
        label: 'Non so la cifra esatta', on: draft.estimated,
        onChange: (on) => { draft.estimated = on; el.querySelector('[data-hint]').hidden = !on; },
      });
      el.querySelector('[data-switch]').append(sw);
      const input = el.querySelector('#wz-amount');
      const read = () => { const c = parseMoney(input.value); draft.amount = c === null ? -1 : c; hideError(el); };
      input.addEventListener('input', read);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { read(); forward(); } });
      el.querySelector('[data-next]').addEventListener('click', () => { read(); forward(); });
      return el;
    },

    summary() {
      const w = itemWeight(signed());
      const archived = !!item?.archived;
      const locked = !!proposal()?.locked;
      const rows = [
        ['category', T.what, category() ? categoryLabel(category()) : 'Categoria mancante'],
        ...(locked ? [] : [['frequency', 'Ogni quanto', frequencyShort(draft.frequency).replace(/^./, (c) => c.toUpperCase())]]),
        ['when', 'Quando', whenText()],
        ['amount', 'Importo', draft.estimated ? `≈ ${formatMoney(draft.amount)} (stima)` : formatMoney(draft.amount)],
      ];
      const accountField = accounts.length > 1 ? `
        <div class="field"><label for="wz-account">${kind === 'income' ? 'Su quale conto ti arriva?' : 'Da quale conto la paghi?'}</label>
          <select id="wz-account">${accounts.map((a) => `<option value="${esc(a.id)}"${a.id === draft.accountId ? ' selected' : ''}>${esc(a.name)}</option>`).join('')}</select></div>` : '';
      const el = node(`
        ${item ? `<h1 class="wizard-q wizard-q--title">${esc(item.name)}</h1>` : head('Tutto giusto?')}
        <div class="hero wizard-hero"><span class="hero-label">${esc(w.label)}</span><span class="hero-value">${esc(w.value)}</span><span class="hero-sub">${esc(w.line)}</span></div>
        <div class="panel">${rows.map(([s, label, value]) => `
          <button type="button" class="item summary-row" data-change="${s}">
            <span class="item-body"><span class="item-sub">${esc(label)}</span><span class="item-title">${esc(value)}</span></span>
            <span class="summary-change">cambia</span>
          </button>`).join('')}</div>
        <div class="field"><label for="wz-name">Nome nell'elenco</label><input id="wz-name" value="${esc(draft.name)}"></div>
        ${accountField}
        <div class="wizard-foot">${errHtml()}
          <div class="wizard-actions">
            <button type="button" class="btn btn--primary" data-save>${esc(item ? 'Salva' : T.save)}</button>
            ${item ? `<button type="button" class="btn btn--ghost" data-archive>${archived ? 'Ripristina' : 'Archivia'}</button>` : ''}
          </div>
        </div>`);
      el.querySelectorAll('[data-change]').forEach((b) => b.addEventListener('click', () => { fromSummary = true; go(b.dataset.change); }));
      const name = el.querySelector('#wz-name');
      name.addEventListener('input', () => { draft.name = name.value; hideError(el); });
      el.querySelector('#wz-account')?.addEventListener('change', (e) => { draft.accountId = e.target.value; });
      el.querySelector('[data-save]').addEventListener('click', async () => {
        const err = stepError('summary', draft);
        if (err) { error = err; return draw(); }
        try {
          await saveFixedItem({ ...(item || {}), ...draftToItem(draft), year }, category());
          finish();
        } catch (e) { error = e.message; draw(); }
      });
      el.querySelector('[data-archive]')?.addEventListener('click', async () => {
        if (archived) { await setFixedItemArchived(item, false); finish(); return; }
        const sheet = openSheet({
          title: `Archiviare ${item.name}?`,
          content: `<p class="muted">Resta tra le Archiviate e puoi ripristinarla quando vuoi.</p>
            <div class="wizard-actions"><button type="button" class="btn btn--primary" data-yes>Archivia</button>
            <button type="button" class="btn btn--ghost" data-no>Annulla</button></div>`,
        });
        sheet.body.querySelector('[data-no]').addEventListener('click', sheet.close);
        sheet.body.querySelector('[data-yes]').addEventListener('click', async () => {
          await setFixedItemArchived(item, true);
          sheet.close();
          finish();
        });
      });
      return el;
    },
  };

  // "Da febbraio, il giorno 20" · "Ogni mese, il giorno 1" · "Gen, apr…, il giorno 5"
  function whenText() {
    const d = `il giorno ${draft.dueDay}`;
    if (draft.frequency === 'monthly') return `Ogni mese, ${d}`;
    if (draft.frequency === 'custom') return `${draft.months.slice().sort((a, b) => a - b).map((m) => MONTHS[m - 1]).join(', ')}, ${d}`;
    const m = MONTHS_LONG[(Number(draft.startMonth) || 1) - 1];
    if (draft.frequency === 'annual' || draft.frequency === 'once') return `${m.replace(/^./, (c) => c.toUpperCase())}, ${d}`;
    return `Da ${m}, ${d}`;
  }

  function draw() {
    const list = steps();
    const atStart = !item && step === 'category';
    const backLabel = atStart ? 'Annulla' : (item && step === 'summary') ? T.list : 'Indietro';
    const k = list.indexOf(step) + 1;
    wiz.render({ backLabel, step: item ? 0 : k, total: item ? 0 : list.length, content: views[step]() });
  }
  draw();
}
