// Cuscinetto (#/cuscinetto, figlia di Anno; prima Progressi, tela B4): prima volta → proposta; poi tappe, barra, quota.
// «Da parte» reale: già da parte + versamenti fatti nel Mese − usi. Obiettivi: in Anno, Da parte (U3b).

import { esc, formatMoney, parseMoney, centsToInput, redraw } from '../components/dom.js';
import { ICONS } from '../components/icons.js';
import { showToast } from '../components/toast.js';
import { openSheet } from '../components/sheet.js';
import { loadPlan } from '../../logic/plan.js';
import { planOverview } from '../../logic/planOverview.js';
import { today, createCushion, plansOf, changeQuota } from '../../logic/goals.js';
import { monthlySpending, cushionStages, cushionProgress, cushionQuota, nextQuotaMonth, quotaAt } from '../../logic/goalMath.js';
import { STAGE_NAMES, proposalSub } from '../../logic/goalText.js';
import { startNote } from '../../logic/goalWizard.js';
import { openBasis, openMoreCushion } from './cushionViews.js';
import { loadRealSaved } from '../../logic/dues.js';

const PROPOSAL_PCT = 50;

function stagesHtml(stages, saved) {
  return `<ol class="stages" aria-label="Tappe del cuscinetto">${stages.map((s, k) => `
    <li class="stage${saved >= s ? ' stage--done' : ''}"><span class="stage-dot" aria-hidden="true"></span>
      <strong>${formatMoney(s)}</strong><span class="muted">${STAGE_NAMES[k]}</span>${saved >= s ? '<span class="sr-only"> · raggiunta</span>' : ''}</li>`).join('')}</ol>`;
}

const intro = `
  <div class="hero">
    <span class="hero-title">${ICONS.savings}Prima di tutto, un cuscinetto</span>
    <span class="hero-label">Soldi solo per gli imprevisti: un guasto, una visita, un mese difficile.</span>
  </div>`;

// Prima volta: proposta, tappe, già da parte, Va bene / Voglio mettere di più.
function renderOffer(el, ctx, refresh) {
  const { freeMonth, stages } = ctx;
  if (freeMonth <= 0) {
    el.insertAdjacentHTML('beforeend', `${intro}
      <div class="panel panel--pad offer">
        <strong>Oggi il piano non ti lascia soldi liberi</strong>
        <span class="muted">Il cuscinetto si riempie con una parte del libero mensile: prima sistema il piano in Anno.</span>
        <a class="btn btn--primary btn--block" href="#/anno">Vai ad Anno</a>
      </div>`);
    return;
  }
  el.insertAdjacentHTML('beforeend', `${intro}
    <div class="panel panel--pad offer">
      <span class="offer-label">Ti proponiamo</span>
      <span class="offer-value">${formatMoney(cushionQuota(freeMonth, PROPOSAL_PCT))} al mese</span>
      <span class="offer-sub">${esc(proposalSub(PROPOSAL_PCT, freeMonth))}</span>
      <hr>
      <span class="offer-label">Si riempie a tappe</span>
      ${stagesHtml(stages, 0)}
      <button type="button" class="btn btn--text offer-link" data-basis>Su cosa si basa?</button>
      <hr>
      <label class="offer-label" for="cushion-start">Ne hai già da parte? <span class="muted">(facoltativo)</span></label>
      <span class="muted small">Soldi che tieni già per gli imprevisti: il cuscinetto parte da lì.</span>
      <label class="amount-in amount-in--small"><input id="cushion-start" inputmode="decimal" placeholder="0"><span aria-hidden="true">€</span></label>
      <p class="field-error" role="alert" hidden></p>
    </div>
    <div class="offer-actions">
      <button type="button" class="btn btn--primary btn--block" data-ok>Va bene</button>
      <button type="button" class="btn btn--ghost btn--block" data-more>Voglio mettere di più</button>
      <p class="muted small">${esc(startNote(ctx.now))}</p>
    </div>`);

  const input = el.querySelector('#cushion-start');
  const err = el.querySelector('.field-error');
  const startAmount = () => {
    const c = parseMoney(input.value);
    const bad = c === null || c < 0;
    err.hidden = !bad;
    err.textContent = bad ? 'Già da parte: scrivi una cifra, ad esempio 1.500' : '';
    return bad ? null : c;
  };
  const create = async (pct) => {
    const start = startAmount();
    if (start === null) { input.focus(); return false; }
    await createCushion({ pct, quota: cushionQuota(freeMonth, pct), startAmount: start, now: ctx.now });
    showToast({ text: 'Cuscinetto creato', sub: 'La quota è nel Risparmio di Anno' });
    await refresh();
    return true;
  };
  el.querySelector('[data-basis]').addEventListener('click', () => openBasis({ monthSpend: ctx.monthSpend, pct: PROPOSAL_PCT, freeMonth }));
  el.querySelector('[data-ok]').addEventListener('click', () => create(PROPOSAL_PCT));
  el.querySelector('[data-more]').addEventListener('click', () => {
    if (startAmount() === null) { input.focus(); return; }
    openMoreCushion({ freeMonth, pct: PROPOSAL_PCT, onCreate: create, note: startNote(ctx.now) });
  });
  input.addEventListener('blur', () => { const c = startAmount(); if (c) input.value = centsToInput(c).replace(/,00$/, ''); });
}

// Con il cuscinetto: tappa, barra, quota.
async function renderWithCushion(el, ctx, refresh) {
  const { cushion, stages, now, p } = ctx;
  const plans = await plansOf(cushion.id);
  const real = await loadRealSaved(p.funds);
  const saved = real.get(cushion.id);
  const pr = cushionProgress(saved, stages);
  const next = nextQuotaMonth(plans, now);
  const quota = next == null ? 0 : quotaAt(plans, next);
  el.insertAdjacentHTML('beforeend', `
    <section class="panel panel--pad cushion">
      <button type="button" class="cushion-tap" data-cushion>
        <span class="cushion-head"><span class="item-icon cat3">${ICONS.savings}</span><strong>Cuscinetto</strong>
          <span class="tag">${pr.done ? 'tappe completate' : `tappa ${pr.stage} di ${pr.of}`}</span></span>
        <span class="progress progress--fund">
          <span class="progress-head"><span><span class="cushion-saved">${formatMoney(saved)}</span> di ${formatMoney(pr.target)}</span><span>${STAGE_NAMES[pr.stage - 1]}</span></span>
          <span class="progress-bar"><span style="width:${pr.pct}%"></span></span>
        </span>
        <span class="muted small">${quota ? `${formatMoney(quota)} al mese${cushion.quotaPct ? ` (${cushion.quotaPct}% del libero)` : ''} · tocca per cambiare` : 'Nessuna quota · tocca per metterla'}</span>
      </button>
      ${stagesHtml(stages, saved)}
      <button type="button" class="btn btn--text offer-link" data-basis>Su cosa si basa?</button>
    </section>`);
  el.querySelector('[data-basis]').addEventListener('click', () => openBasis({ monthSpend: ctx.monthSpend, pct: cushion.quotaPct, freeMonth: ctx.freeMonth }));
  el.querySelector('[data-cushion]').addEventListener('click', () => openMoreCushion({
    freeMonth: ctx.freeMonth, pct: cushion.quotaPct || 50, note: startNote(now), saveLabel: 'Salva',
    onCreate: async (pct) => {
      await changeQuota(cushion, cushionQuota(ctx.freeMonth, pct), { pct, now });
      showToast({ text: 'Cuscinetto aggiornato', sub: `${formatMoney(cushionQuota(ctx.freeMonth, pct))} al mese nel Risparmio di Anno` });
      await refresh();
    },
  }));
}

export async function renderCushion(el, arg = '') {
  const now = today();
  const p = await loadPlan(now.year);
  const usable = new Set(p.categories.filter((c) => !c.archived).map((c) => c.id));
  const monthSpend = monthlySpending({
    items: p.items.filter((i) => usable.has(i.categoryId)),
    budgets: p.budgets.filter((b) => usable.has(b.categoryId)),
  });
  const ctx = {
    now, p, monthSpend, arg,
    freeMonth: planOverview(p.calc).freeBeforeMonth,
    stages: cushionStages(monthSpend),
    cushion: p.funds.find((f) => f.kind === 'cushion'),
  };
  const refresh = () => redraw(el, renderCushion);
  if (ctx.cushion) await renderWithCushion(el, ctx, refresh);
  else renderOffer(el, ctx, refresh);
}
