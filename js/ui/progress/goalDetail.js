// Progressi · Dettaglio obiettivo (tela B4, DettaglioObiettivo): da parte e barra, stato, quote dell'anno
// in griglia 6×2 con anno a scelta (pieno = versamento segnato in quel mese, bordo = questo mese); tocco su un mese →
// cambia la quota di quel mese. In alto «Modifica» apre il modulo sul riepilogo.

import { esc, formatMoney, centsToInput, parseMoney } from '../components/dom.js';
import { openSheet } from '../components/sheet.js';
import { createYearSwitch } from '../components/controls.js';
import { setPageTitle, setPageAction } from '../components/pageHead.js';
import { showToast } from '../components/toast.js';
import { listFunds, plansOf, deadlineIndex, setMonthQuota, today } from '../../logic/goals.js';
import {
  monthIndex, fromIndex, monthLabel, firstQuotaMonth, goalStatus, nextQuotaMonth, quotaAt,
} from '../../logic/goalMath.js';
import { statusText, goalDetailText, CURRENT_MONTH_LOCKED } from '../../logic/goalText.js';
import { typeLabel } from '../../logic/goalWizard.js';
import { MONTHS } from '../../logic/planMath.js';
import { openGoalWizard } from './goalWizard.js';
import { loadRealSaved, loadPaidByMonth } from '../../logic/dues.js';
import { periodOf } from '../../logic/dueMath.js';

let shownYear = null;   // anno della griglia, finché si resta sullo stesso obiettivo
let shownId = null;

// Il modulo, chiudendosi, torna indietro nella cronologia: si cambia schermata solo dopo.
function leaveAfterWizard() {
  let done = false;
  const go = () => { if (done) return; done = true; location.hash = '#/progressi'; };
  window.addEventListener('popstate', go, { once: true });
  setTimeout(go, 400);
}

const cap = (s) => s.replace(/^./, (c) => c.toUpperCase());

export async function renderGoalDetail(el, id) {
  const fund = (await listFunds({ includeArchived: true })).find((f) => f.id === id && f.kind === 'goal');
  if (!fund) {
    el.innerHTML = '<div class="panel panel--pad"><p class="muted">Obiettivo non trovato.</p><a class="btn btn--text" href="#/progressi">Torna a Progressi</a></div>';
    return;
  }
  const now = today();
  const cur = monthIndex(now.year, now.month);
  const first = firstQuotaMonth(now);
  const plans = await plansOf(fund.id);
  const deadline = deadlineIndex(fund);
  const saved = (await loadRealSaved([fund])).get(fund.id);
  const paid = await loadPaidByMonth(fund.id);
  const status = goalStatus({ target: fund.targetAmount, deadline, saved, plans, now });
  const st = statusText(status);
  const from = nextQuotaMonth(plans, now);
  const txt = goalDetailText({ ...status, quota: status.quota ?? (from != null ? quotaAt(plans, from) : 0) }, { deadline, from, now });
  const target = fund.targetAmount;
  const pct = target ? Math.min(100, Math.floor((saved / target) * 100)) : 0;
  const rerender = async () => { const y = window.scrollY; el.innerHTML = ''; await renderGoalDetail(el, id); window.scrollTo(0, y); };

  if (shownId !== id) { shownId = id; shownYear = now.year; }
  const years = [...plans.map((p) => p.year), now.year];
  const minY = Math.min(...years);
  const maxY = Math.max(...years, deadline != null ? fromIndex(deadline).year : now.year);
  shownYear = Math.min(maxY, Math.max(minY, shownYear));

  setPageTitle(fund.name);
  if (!fund.archived) {
    setPageAction({
      label: 'Modifica',
      onClick: () => openGoalWizard({ fund, onDone: ({ archived }) => { if (archived) leaveAfterWizard(); else rerender(); } }),
    });
  }

  const when = target == null ? 'senza cifra' : deadline != null ? `entro ${monthLabel(deadline)}` : 'senza scadenza';
  const cells = MONTHS.map((label, m) => {
    const i = monthIndex(shownYear, m + 1);
    const v = quotaAt(plans, i);
    const editable = !fund.archived && i >= first && (deadline == null || i <= deadline);
    const locked = !fund.archived && i === cur && i < first;
    const cls = `q-cell${paid.get(periodOf(shownYear, m + 1)) > 0 ? ' q-cell--full' : ''}${i === cur ? ' q-cell--now' : ''}${!editable ? ' q-cell--off' : ''}`;
    const inner = `<span class="q-cell-m">${label}</span><span class="q-cell-v">${v ? Math.round(v / 100) : '–'}</span>`;
    const aria = `${cap(monthLabel(i))}: ${v ? formatMoney(v) : 'nessuna quota'}`;
    return editable || locked
      ? `<button type="button" class="${cls}" data-i="${i}" aria-label="${esc(aria)}${editable ? ', cambia' : ''}">${inner}</button>`
      : `<span class="${cls}" role="img" aria-label="${esc(aria)}">${inner}</span>`;
  });

  el.insertAdjacentHTML('beforeend', `
    <p class="muted goal-kind">${esc(typeLabel(fund.goalType))} · ${esc(when)}${fund.archived ? ' · archiviato' : ''}</p>
    <section class="panel panel--pad goal-hero">
      <span class="offer-label">Da parte</span>
      <span class="goal-hero-value"><strong>${formatMoney(saved)}</strong>${target ? `<span class="muted"> di ${formatMoney(target)}</span>` : ''}</span>
      ${target ? `<span class="progress progress--fund"><span class="progress-bar"><span style="width:${pct}%"></span></span></span>` : ''}
      ${txt.missing ? `<span class="muted small">${esc(txt.missing)}</span>` : ''}
      <span><span class="tag goal-${st.tone}">${esc(st.text)}</span></span>
      ${txt.line ? `<span class="small">${esc(txt.line)}</span>` : ''}
    </section>
    <div class="section-row"><h2 class="section-title">Quote nel Piano</h2><span data-year></span></div>
    <div class="panel panel--pad">
      <div class="q-grid">${cells.join('')}</div>
      <p class="muted small q-legend">Pieno = versamento segnato · bordo = questo mese${fund.archived ? '' : ' · tocca un mese per cambiarne la quota'}</p>
    </div>`);
  el.querySelector('[data-year]').replaceWith(createYearSwitch(shownYear, (y) => { shownYear = y; rerender(); }, { min: minY, max: maxY }));

  el.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => {
    const i = Number(b.dataset.i);
    if (i < first) {
      const sheet = openSheet({
        title: cap(monthLabel(i)),
        content: `<p class="muted">${esc(CURRENT_MONTH_LOCKED)}</p><button type="button" class="btn btn--primary btn--block" data-ok>Ho capito</button>`,
      });
      sheet.body.querySelector('[data-ok]').addEventListener('click', () => sheet.close());
      return;
    }
    const v = quotaAt(plans, i);
    const sheet = openSheet({
      title: `${cap(monthLabel(i))} · ${fund.name}`,
      content: `<label class="amount-in amount-in--small"><input id="q-month" inputmode="decimal" value="${esc(v ? centsToInput(v).replace(/,00$/, '') : '0')}" aria-label="Quota del mese in euro"><span aria-hidden="true">€</span></label>
        <p class="muted small">Cambia solo questo mese; gli altri restano come sono.</p>
        <p class="field-error" role="alert" hidden></p>
        <button type="button" class="btn btn--primary btn--block" data-save>Salva</button>`,
    });
    const input = sheet.body.querySelector('#q-month');
    const err = sheet.body.querySelector('.field-error');
    input.focus();
    input.select();
    const save = async () => {
      const c = input.value.trim() === '' ? 0 : parseMoney(input.value);
      if (c === null || c < 0) { err.hidden = false; err.textContent = 'Scrivi una cifra, anche 0.'; return; }
      await setMonthQuota(fund, i, c);
      sheet.close({ restoreFocus: false });
      showToast({ text: `${cap(monthLabel(i))}: ${formatMoney(c)}`, sub: 'Quota cambiata nel Piano' });
      await rerender();
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
    sheet.body.querySelector('[data-save]').addEventListener('click', save);
  }));
}
