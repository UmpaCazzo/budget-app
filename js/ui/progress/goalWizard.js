// Progressi · modulo «+ Obiettivo» (tela B4, ObPasso1–5) e Modifica (stessi passi, si apre sul riepilogo
// con «cambia», in fondo Archivia). Logica dei passi in logic/goalWizard.js.

import { esc, formatMoney, centsToInput, parseMoney } from '../components/dom.js';
import { openWizard } from '../components/wizard.js';
import { openSheet } from '../components/sheet.js';
import { createSeg, createYearSwitch } from '../components/controls.js';
import { showToast } from '../components/toast.js';
import { loadPlan } from '../../logic/plan.js';
import { planOverview } from '../../logic/planOverview.js';
import { listFunds, plansOf, createGoal, updateGoal, archiveFund, today } from '../../logic/goals.js';
import { fromIndex, handEdited } from '../../logic/goalMath.js';
import {
  STEP_NUMBER, STEP_TOTAL, GOAL_SUGGESTIONS, GOAL_TYPES, prevGoalStep, nextGoalStep, emptyGoalDraft, draftFromGoal,
  goalTarget, goalDeadline, quotaKey, freeForGoal, goalStepError, deadlineRange, firstShownYear, monthCells, startNote,
  deadlineNote, neededBox, quotaInfo, quotaChoices, prepareQuota, summaryHero, summaryRows, planNote, editNote, archiveNote,
} from '../../logic/goalWizard.js';

const node = (html) => { const d = document.createElement('div'); d.className = 'wizard-step'; d.innerHTML = html; return d; };
const plain = (cents) => (cents ? centsToInput(cents).replace(/,00$/, '') : '');

// Libero mensile per un obiettivo: prima del risparmio, tolte le quote degli altri.
async function goalFree(excludeId, now) {
  const p = await loadPlan(now.year);
  const others = await Promise.all((await listFunds()).filter((f) => f.id !== excludeId).map((f) => plansOf(f.id)));
  return freeForGoal(planOverview(p.calc).freeBeforeMonth, others, now);
}

// fund: obiettivo da modificare (o niente per uno nuovo). onDone({ archived }) dopo il salvataggio.
export async function openGoalWizard({ fund = null, onDone } = {}) {
  const now = today();
  const free = await goalFree(fund?.id, now);
  const plans = fund ? await plansOf(fund.id) : [];
  const existing = !!fund;
  let draft = existing ? draftFromGoal(fund, plans, now) : emptyGoalDraft();
  let step = existing ? 'summary' : 'what';
  let fromSummary = false;
  let keyAtChange = null;
  let error = '';
  let shownYear = firstShownYear(draft, now);
  let busy = false;

  const go = (s) => {
    if (s === 'quota') draft = prepareQuota(draft, now, free);
    if (s === 'when') shownYear = firstShownYear(draft, now);
    step = s; error = ''; draw();
  };
  const back = () => {
    if (fromSummary && step !== 'summary') { fromSummary = false; return go('summary'); }
    const prev = existing && step === 'summary' ? null : prevGoalStep(draft, step);
    if (!prev) return wiz.close();
    go(prev);
  };
  const forward = () => {
    const err = goalStepError(step, draft, now);
    if (err) { error = err; return draw(); }
    if (fromSummary) {
      // Cifra, già da parte o scadenza cambiati: prima si rivede la quota, poi il riepilogo.
      if (step !== 'quota' && quotaKey(draft) !== keyAtChange) {
        if (step === 'amount' && !draft.noTarget && goalDeadline(draft) == null && !draft.noDeadline) return go('when');
        return go('quota');
      }
      fromSummary = false;
      return go('summary');
    }
    go(nextGoalStep(draft, step));
  };
  const wiz = openWizard({ onBack: back });

  const kicker = existing ? fund.name : 'Nuovo obiettivo';
  const head = (q) => `<div class="wizard-head"><span class="wizard-kicker">${esc(kicker)}</span><h1 class="wizard-q">${esc(q)}</h1></div>`;
  const errHtml = () => `<p class="field-error" role="alert"${error ? '' : ' hidden'}>${esc(error)}</p>`;
  const nextBtn = () => `<div class="wizard-foot">${errHtml()}<button type="button" class="btn btn--primary btn--block" data-next>Avanti</button></div>`;
  const hideError = (el) => { const e = el.querySelector('.field-error'); if (e) e.hidden = true; };

  const views = {
    what() {
      const el = node(head('Per cosa metti da parte?') + `
        <div data-type></div>
        <div class="field"><label for="gw-name">Nome</label><input id="gw-name" value="${esc(draft.name)}" maxlength="40" autocomplete="off" data-autofocus></div>
        <div class="chips" role="group" aria-label="Suggerimenti">${GOAL_SUGGESTIONS.map((s) =>
          `<button type="button" class="chip" data-sugg="${esc(s)}" aria-pressed="${draft.name === s}">${esc(s)}</button>`).join('')}</div>` + nextBtn());
      el.querySelector('[data-type]').replaceWith(createSeg({
        options: GOAL_TYPES, value: draft.goalType, full: true, label: 'Tipo', onChange: (v) => { draft.goalType = v; },
      }));
      const input = el.querySelector('#gw-name');
      const mark = () => el.querySelectorAll('[data-sugg]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sugg === draft.name.trim())));
      input.addEventListener('input', () => { draft.name = input.value; hideError(el); mark(); });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') forward(); });
      el.querySelectorAll('[data-sugg]').forEach((b) => b.addEventListener('click', () => { draft.name = b.dataset.sugg; input.value = draft.name; hideError(el); mark(); }));
      el.querySelector('[data-next]').addEventListener('click', forward);
      return el;
    },

    amount() {
      const name = draft.name.trim();
      const el = node(head(`Quanto ti serve per ${name}?`) + `
        <label class="amount-in"><input id="gw-target" inputmode="decimal" value="${esc(draft.noTarget ? '' : plain(draft.target))}" placeholder="0" aria-label="Cifra da raggiungere in euro" data-autofocus><span aria-hidden="true">€</span></label>
        <label class="wizard-label" for="gw-start">Ne hai già una parte? <span class="muted">(facoltativo)</span></label>
        <label class="amount-in amount-in--small"><input id="gw-start" inputmode="decimal" value="${esc(plain(draft.startAmount))}" placeholder="0"><span aria-hidden="true">€</span></label>
        <button type="button" class="choice" data-none aria-pressed="${draft.noTarget}">
          <span class="choice-body"><span class="choice-title">Nessuna cifra: metto da parte e basta</span>
          <span class="choice-sub">Salti la scadenza e scegli solo quanto al mese</span></span></button>` + nextBtn());
      const target = el.querySelector('#gw-target');
      const start = el.querySelector('#gw-start');
      const readStart = () => { const c = parseMoney(start.value); draft.startAmount = start.value.trim() === '' ? 0 : c === null ? -1 : c; };
      const readTarget = () => {
        if (target.value.trim() === '' && draft.noTarget) return;
        const c = parseMoney(target.value);
        draft.noTarget = false;
        draft.target = c === null ? -1 : c;
      };
      target.addEventListener('input', () => { draft.noTarget = false; el.querySelector('[data-none]').setAttribute('aria-pressed', 'false'); hideError(el); });
      start.addEventListener('input', () => hideError(el));
      [target, start].forEach((i) => i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { readTarget(); readStart(); forward(); } }));
      el.querySelector('[data-none]').addEventListener('click', () => { readStart(); draft.noTarget = true; draft.target = null; forward(); });
      el.querySelector('[data-next]').addEventListener('click', () => { readTarget(); readStart(); forward(); });
      return el;
    },

    when() {
      const { first, last } = deadlineRange(now);
      const cells = monthCells(shownYear, draft, now);
      const note = draft.deadline != null && !draft.noDeadline ? deadlineNote(draft.deadline, now) : '';
      const el = node(head('Entro quando?') + `
        <div class="when-year" data-year></div>
        <div class="month-pick" role="group" aria-label="Mese della scadenza, ${shownYear}">${cells.map((c) =>
          `<button type="button" data-i="${c.i}" class="${c.on ? 'on' : ''}" aria-pressed="${c.on}"${c.disabled ? ' disabled' : ''}>${c.label}</button>`).join('')}</div>
        ${note ? `<p class="wizard-hint">${esc(note)}</p>` : ''}
        <p class="wizard-note">${esc(startNote(now))}</p>
        <button type="button" class="choice" data-nodl aria-pressed="${draft.noDeadline}">
          <span class="choice-body"><span class="choice-title">Nessuna scadenza</span>
          <span class="choice-sub">Metti da parte ogni mese e vedi quando ci arrivi</span></span></button>` + nextBtn());
      el.querySelector('[data-year]').replaceWith(createYearSwitch(shownYear, (y) => { shownYear = y; draw(); },
        { min: fromIndex(first).year, max: fromIndex(last).year }));
      el.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { draft.deadline = Number(b.dataset.i); draft.noDeadline = false; error = ''; draw(); }));
      el.querySelector('[data-nodl]').addEventListener('click', () => { draft.noDeadline = true; draft.deadline = null; forward(); });
      el.querySelector('[data-next]').addEventListener('click', forward);
      return el;
    },

    quota() {
      const box = neededBox(draft, now, free);
      const alts = quotaChoices(draft, now, free);
      const custom = draft.custom || (draft.quota > 0 && !(box && box.quota === draft.quota) && !alts.some((a) => a.quota === draft.quota));
      const pick = (q) => !custom && draft.quota === q;
      const infoHtml = (i) => `<span class="quota-col"><strong>${esc(i.q)}</strong></span>
        <span class="quota-col">${esc(i.when)}${i.delta ? `<span class="choice-sub${i.late ? ' bad' : ''}">${esc(i.delta)}</span>` : ''}</span>
        <span class="quota-col"><span class="${i.bad ? 'bad' : ''}">${esc(i.lib)}</span></span>`;
      const mine = custom && draft.quota > 0 ? quotaInfo(draft, now, free, draft.quota) : null;
      const el = node(head('Quanto metti da parte al mese?') + `
        ${box ? `<button type="button" class="hero wizard-hero quota-need" data-q="${box.quota}" aria-pressed="${pick(box.quota)}">
          <span class="hero-label">${esc(box.title)}</span><span class="hero-value">${esc(box.value)}</span>
          <span class="hero-sub">${esc(box.sub)}</span>${box.over ? `<span class="hero-sub quota-over">${esc(box.over)}</span>` : ''}</button>` : ''}
        ${alts.length ? `<span class="wizard-label">${box ? 'Più o meno al mese?' : 'Quanto al mese?'}</span>
          <div class="quota-cols muted small" aria-hidden="true"><span>Al mese</span><span>${draft.noTarget ? 'In un anno' : 'Ci arrivi'}</span><span>Libero mensile</span></div>
          <div class="choice-list">${alts.map((a) => `<button type="button" class="choice quota-choice" data-q="${a.quota}" aria-pressed="${pick(a.quota)}">${infoHtml(a)}</button>`).join('')}</div>` : ''}
        <button type="button" class="choice" data-custom aria-pressed="${custom}"><span class="choice-body"><span class="choice-title">Un'altra cifra</span></span></button>
        ${custom ? `<label class="amount-in amount-in--small"><input id="gw-quota" inputmode="decimal" value="${esc(plain(draft.quota))}" placeholder="0" aria-label="Euro al mese" data-autofocus><span aria-hidden="true">€</span></label>
          <div class="panel panel--pad quota-mine" aria-live="polite">${mine ? `<div class="quota-cols">${infoHtml(mine)}</div>${mine.over ? `<span class="bad small">${esc(mine.over)}</span>` : ''}` : ''}</div>` : ''}
        <p class="wizard-note">Oggi il libero mensile è ${esc(formatMoney(free))}. ${esc(startNote(now))}.</p>` + nextBtn());
      el.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => { draft.quota = Number(b.dataset.q); draft.custom = false; error = ''; draw(); }));
      el.querySelector('[data-custom]').addEventListener('click', () => { draft.custom = true; error = ''; draw(); });
      const input = el.querySelector('#gw-quota');
      if (input) {
        const paint = () => {
          const m = draft.quota > 0 ? quotaInfo(draft, now, free, draft.quota) : null;
          el.querySelector('.quota-mine').innerHTML = m ? `<div class="quota-cols">${infoHtml(m)}</div>${m.over ? `<span class="bad small">${esc(m.over)}</span>` : ''}` : '';
        };
        input.addEventListener('input', () => { const c = parseMoney(input.value); draft.quota = c === null ? -1 : c; draft.custom = true; hideError(el); paint(); });
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') forward(); });
      }
      el.querySelector('[data-next]').addEventListener('click', forward);
      return el;
    },

    summary() {
      const h = summaryHero(draft);
      const note = existing ? editNote(draft, now, handEdited(plans, now)) : planNote(draft, now);
      const el = node(`${existing ? `<h1 class="wizard-q wizard-q--title">${esc(fund.name)}</h1>` : head('Tutto giusto?')}
        <div class="hero wizard-hero"><span class="hero-label">${esc(h.label)}</span><span class="hero-value">${esc(h.value)}</span><span class="hero-sub">${esc(h.sub)}</span></div>
        <div class="panel">${summaryRows(draft, now).map(([s, l, v]) => `
          <button type="button" class="item summary-row" data-change="${s}">
            <span class="item-body"><span class="item-sub">${esc(l)}</span><span class="item-title">${esc(v)}</span></span>
            <span class="summary-change">cambia</span>
          </button>`).join('')}</div>
        <p class="wizard-note">${esc(note)}</p>
        <div class="wizard-foot">${errHtml()}
          <div class="wizard-actions">
            <button type="button" class="btn btn--primary" data-save>${existing ? 'Salva' : "Crea l'obiettivo"}</button>
            ${existing ? '<button type="button" class="btn btn--ghost" data-archive>Archivia</button>' : ''}
          </div>
        </div>`);
      el.querySelectorAll('[data-change]').forEach((b) => b.addEventListener('click', () => { fromSummary = true; keyAtChange = quotaKey(draft); go(b.dataset.change); }));
      el.querySelector('[data-save]').addEventListener('click', async () => {
        if (busy) return;
        busy = true;
        const data = { name: draft.name, goalType: draft.goalType, target: goalTarget(draft), startAmount: draft.startAmount, deadline: goalDeadline(draft), quota: draft.quota, now };
        try {
          if (existing) await updateGoal(fund, data); else await createGoal(data);
        } catch (e) { busy = false; error = e.message; return draw(); }
        wiz.close();
        showToast({ text: existing ? 'Obiettivo salvato' : 'Obiettivo creato', sub: 'Le quote sono nella riga Risparmio del Piano', action: '' });
        onDone?.({ archived: false });
      });
      el.querySelector('[data-archive]')?.addEventListener('click', () => {
        const sheet = openSheet({
          title: `Archiviare ${fund.name}?`,
          content: `<p class="muted">${esc(archiveNote(fund.name, now))}</p>
            <div class="wizard-actions"><button type="button" class="btn btn--primary" data-yes>Archivia</button>
            <button type="button" class="btn btn--ghost" data-no>Annulla</button></div>`,
        });
        sheet.body.querySelector('[data-no]').addEventListener('click', () => sheet.close());
        sheet.body.querySelector('[data-yes]').addEventListener('click', async () => {
          await archiveFund(fund, now);
          sheet.close({ restoreFocus: false });
          wiz.close();
          showToast({ text: `${fund.name} archiviato`, sub: 'Lo ritrovi in fondo a Progressi', action: '' });
          onDone?.({ archived: true });
        });
      });
      return el;
    },
  };

  function draw() {
    const atStart = !existing && step === 'what';
    const backLabel = atStart || (existing && step === 'summary') ? 'Annulla' : 'Indietro';
    wiz.render({ backLabel, step: existing ? 0 : STEP_NUMBER[step], total: existing ? 0 : STEP_TOTAL, content: views[step]() });
  }
  draw();
}
