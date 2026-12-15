// Progressi · «Metti da parte» (tela omonima): dove (cuscinetto o obiettivo, a riquadri) e quanto.
// Versamento in più già fatto oggi: il libero accumulato scende, il fondo sale. Oltre il libero: permesso, con avviso.

import { esc, formatMoney, parseMoney } from '../components/dom.js';
import { openSheet } from '../components/sheet.js';
import { showToast } from '../components/toast.js';
import { cushionProgress } from '../../logic/goalMath.js';
import { MONTHS_LONG } from '../../logic/planMath.js';
import { loadFree, setAside, removeDue } from '../../logic/dues.js';

function fundSub(f, real, stages) {
  if (f.kind === 'cushion') {
    const pr = cushionProgress(real.get(f.id) || 0, stages);
    return pr.done ? 'tappe completate' : `tappa ${pr.stage} di ${pr.of}`;
  }
  if (!f.targetDate) return 'senza scadenza';
  const [y, m] = f.targetDate.split('-').map(Number);
  return `${MONTHS_LONG[m - 1]} ${y}`;
}

// funds: attivi (cuscinetto per primo); real: Map fundId → da parte reale; onDone() ridisegna.
export async function openSetAside({ funds, real, stages, onDone }) {
  const free = await loadFree();
  let chosen = funds[0]?.id;
  const sheet = openSheet({
    title: 'Metti da parte',
    content: `
      <p class="muted">Libero accumulato · <strong>${formatMoney(free)}</strong></p>
      <div class="field"><span class="list-label" id="aside-where">Dove</span>
        <div class="choice-list" role="radiogroup" aria-labelledby="aside-where">${funds.map((f) => `
          <button type="button" class="choice" role="radio" data-fund="${esc(f.id)}" aria-checked="${f.id === chosen}" aria-pressed="${f.id === chosen}">
            <span class="choice-body"><span class="choice-title">${esc(f.name)}</span></span>
            <span class="choice-sub">${esc(fundSub(f, real, stages))}</span>
          </button>`).join('')}</div></div>
      <div class="field"><label for="aside-amount">Quanto</label>
        <label class="amount-in"><input id="aside-amount" inputmode="decimal" placeholder="0"><span aria-hidden="true">€</span></label>
        <p class="small" data-after></p>
        <p class="field-error" role="alert" hidden></p></div>
      <button type="button" class="btn btn--primary btn--block" data-save>Metti da parte</button>`,
  });
  const b = sheet.body;
  const input = b.querySelector('#aside-amount');
  const after = b.querySelector('[data-after]');
  const err = b.querySelector('.field-error');
  const fund = () => funds.find((f) => f.id === chosen);
  const update = () => {
    const c = parseMoney(input.value);
    const v = c && c > 0 ? c : 0;
    const left = free - v;
    after.className = left < 0 ? 'small bad' : 'small muted';
    after.textContent = `Libero accumulato dopo: ${formatMoney(left)} · ${fund()?.name}: ${formatMoney((real.get(chosen) || 0) + v)}`
      + (left < 0 ? ' · più del libero accumulato' : '');
  };
  b.querySelectorAll('[data-fund]').forEach((btn) => btn.addEventListener('click', () => {
    chosen = btn.dataset.fund;
    b.querySelectorAll('[data-fund]').forEach((x) => { const on = String(x === btn); x.setAttribute('aria-checked', on); x.setAttribute('aria-pressed', on); });
    update();
  }));
  input.addEventListener('input', () => { err.hidden = true; update(); });
  update();
  b.querySelector('[data-save]').addEventListener('click', async () => {
    const c = parseMoney(input.value);
    if (!c || c <= 0) {
      err.hidden = false;
      err.textContent = 'Quanto: scrivi una cifra, ad esempio 200';
      input.focus();
      return;
    }
    const f = fund();
    sheet.close({ restoreFocus: false });
    const due = await setAside(f.id, c);
    showToast({ text: f.kind === 'cushion' ? `${formatMoney(c)} nel Cuscinetto` : `${formatMoney(c)} in ${f.name}`, onAction: async () => { await removeDue(due); await onDone(); } });
    await onDone();
  });
  input.focus();
}
