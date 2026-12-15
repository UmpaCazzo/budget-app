// Progressi (tela B4): prima volta → proposta del cuscinetto; poi cuscinetto a tappe e obiettivi secondari.
// «Da parte» reale: già da parte + versamenti fatti in E ora? − usi. #/progressi/metti apre «Metti da parte».

import { esc, formatMoney, parseMoney, centsToInput } from '../components/dom.js';
import { ICONS } from '../components/icons.js';
import { showToast } from '../components/toast.js';
import { openSheet } from '../components/sheet.js';
import { setPageAction } from '../components/pageHead.js';
import { loadPlan } from '../../logic/plan.js';
import { planOverview } from '../../logic/planOverview.js';
import { today, createCushion, plansOf, deadlineIndex, listFunds, restoreFund, changeQuota } from '../../logic/goals.js';
import { monthlySpending, cushionStages, cushionProgress, cushionQuota, goalStatus, nextQuotaMonth, quotaAt } from '../../logic/goalMath.js';
import { STAGE_NAMES, proposalSub, statusText } from '../../logic/goalText.js';
import { startNote } from '../../logic/goalWizard.js';
import { openGoalWizard } from './goalWizard.js';
import { openBasis, openMoreCushion } from './cushionViews.js';
import { openSetAside } from './setAsideSheet.js';
import { loadRealSaved, loadFree } from '../../logic/dues.js';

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
        <strong>Oggi il Piano non ti lascia soldi liberi</strong>
        <span class="muted">Il cuscinetto si riempie con una parte del libero mensile: prima sistema il Piano.</span>
        <a class="btn btn--primary btn--block" href="#/piano">Vai al Piano</a>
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
    showToast({ text: 'Cuscinetto creato', sub: 'La quota è nella riga Risparmio del Piano' });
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

// Con il cuscinetto: tappa, barra, quota; sotto gli obiettivi secondari.
async function renderWithCushion(el, ctx, refresh) {
  const { cushion, stages, now, p } = ctx;
  const plans = await plansOf(cushion.id);
  const [real, free] = await Promise.all([loadRealSaved(p.funds), loadFree()]);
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
    </section>
    <button type="button" class="btn btn--ghost btn--block" data-aside${free > 0 ? '' : ' disabled'}>Metti da parte</button>
    ${free > 0 ? '' : '<p class="muted small">Disponibile quando ti avanza qualcosa a fine mese.</p>'}
    <h2 class="section-title">Obiettivi secondari</h2>`);
  const aside = () => openSetAside({ funds: p.funds, real, free, stages: ctx.stages, onDone: refresh });
  el.querySelector('[data-aside]').addEventListener('click', aside);
  if (ctx.arg === 'metti') { history.replaceState(null, '', '#/progressi'); if (free > 0) aside(); }
  el.querySelector('[data-basis]').addEventListener('click', () => openBasis({ monthSpend: ctx.monthSpend, pct: cushion.quotaPct, freeMonth: ctx.freeMonth }));
  el.querySelector('[data-cushion]').addEventListener('click', () => openMoreCushion({
    freeMonth: ctx.freeMonth, pct: cushion.quotaPct || 50, note: startNote(now), saveLabel: 'Salva',
    onCreate: async (pct) => {
      await changeQuota(cushion, cushionQuota(ctx.freeMonth, pct), { pct, now });
      showToast({ text: 'Cuscinetto aggiornato', sub: `${formatMoney(cushionQuota(ctx.freeMonth, pct))} al mese nella riga Risparmio` });
      await refresh();
    },
  }));
  setPageAction({ label: '+ Obiettivo', onClick: () => openGoalWizard({ onDone: refresh }) });

  const goals = p.funds.filter((f) => f.kind === 'goal');
  if (!goals.length) {
    el.insertAdjacentHTML('beforeend', '<div class="panel panel--pad"><p class="muted">Nessun obiettivo per ora: vacanze, auto, regali… Tocca «+ Obiettivo» in alto.</p></div>');
    await renderArchived(el, refresh);
    return;
  }
  const rows = [];
  for (const g of goals) {
    const gp = await plansOf(g.id);
    const gSaved = real.get(g.id);
    const st = statusText(goalStatus({ target: g.targetAmount, deadline: deadlineIndex(g), saved: gSaved, plans: gp, now }));
    const pct = g.targetAmount ? Math.min(100, Math.floor((gSaved / g.targetAmount) * 100)) : 0;
    rows.push(`
      <a class="item goal-row" href="#/obiettivo/${encodeURIComponent(g.id)}">
        <span class="item-body"><span class="item-title">${esc(g.name)}</span>
          <span class="item-sub goal-${st.tone}">${esc(st.text)}</span>
          ${g.targetAmount ? `<span class="progress progress--fund"><span class="progress-bar"><span style="width:${pct}%"></span></span></span>` : ''}</span>
        <span class="item-amount">${formatMoney(gSaved)}${g.targetAmount ? `<span class="muted small">di ${formatMoney(g.targetAmount)}</span>` : ''}</span>
      </a>`);
  }
  el.insertAdjacentHTML('beforeend', `<div class="panel">${rows.join('')}</div>`);
  await renderArchived(el, refresh);
}

// «Archiviati (N)» in fondo, solo se ce ne sono: pannello con Ripristina (senza quote future).
async function renderArchived(el, refresh) {
  const archived = (await listFunds({ includeArchived: true })).filter((f) => f.archived && f.kind === 'goal');
  if (!archived.length) return;
  el.insertAdjacentHTML('beforeend', `<button type="button" class="btn btn--text archived-link" data-archived>Archiviati (${archived.length})</button>`);
  el.querySelector('[data-archived]').addEventListener('click', () => {
    const sheet = openSheet({
      title: 'Obiettivi archiviati',
      content: `<div class="panel">${archived.map((f) => `
        <div class="item"><span class="item-body"><span class="item-title">${esc(f.name)}</span>
          <span class="item-sub">Torna senza quote future: le rimetti con Modifica</span></span>
          <button type="button" class="btn btn--text" data-restore="${esc(f.id)}">Ripristina</button></div>`).join('')}</div>`,
    });
    sheet.body.querySelectorAll('[data-restore]').forEach((b) => b.addEventListener('click', async () => {
      const f = archived.find((x) => x.id === b.dataset.restore);
      await restoreFund(f);
      sheet.close({ restoreFocus: false });
      showToast({ text: `${f.name} ripristinato`, sub: 'Nessuna quota nel Piano: rimettila con Modifica' });
      await refresh();
    }));
  });
}

export async function renderProgress(el, arg = '') {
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
  const refresh = async () => { el.innerHTML = ''; await renderProgress(el); };
  if (ctx.cushion) await renderWithCushion(el, ctx, refresh);
  else renderOffer(el, ctx, refresh);
}
