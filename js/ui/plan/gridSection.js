// Piano · Griglia: categorie × periodi (mesi, trimestri o anno), totali, libero e saldi previsti.
// Le voci non mensili contano per la loro quota; il saldo segue le uscite reali alla scadenza.

import { esc, formatMoney } from '../components/dom.js';
import { categoryLabel } from '../../themes/themes.js';
import { periodLabels, sumBy, endBy, sum } from '../../logic/planMath.js';

const KINDS = [
  { kind: 'income', label: 'Entrate' },
  { kind: 'fixed', label: 'Spese fisse' },
  { kind: 'variable', label: 'Spese variabili' },
];

export function renderGridSection(el, p, view) {
  const { calc, categories } = p;
  const byId = new Map(categories.map((c) => [c.id, c]));
  const labels = periodLabels(view);
  const showTotal = view !== 'year';
  const money = (v, cls = '') => `<td class="amount ${cls}">${v ? formatMoney(v) : '<span class="muted">–</span>'}</td>`;
  const signCls = (v) => (v < 0 ? 'bad' : '');

  // Ordine: gruppo, poi categoria.
  const orderKey = (c) => {
    const g = c.parentId ? byId.get(c.parentId) : c;
    return [(g?.order ?? 0), c.parentId ? (c.order ?? 0) : -1];
  };
  const sorted = [...calc.rows].sort((a, b) => {
    const [ga, ca] = orderKey(a.category); const [gb, cb] = orderKey(b.category);
    return ga - gb || ca - cb;
  });

  const flowRow = (label, arr, { cls = '', abs = false, signed = false } = {}) => {
    const per = sumBy(arr, view).map((v) => (abs ? Math.abs(v) : v));
    const tot = abs ? Math.abs(sum(arr)) : sum(arr);
    return `<tr class="${cls}"><th scope="row">${label}</th>${per.map((v) => money(v, signed ? signCls(v) : '')).join('')}${showTotal ? money(tot, signed ? signCls(tot) : '') : ''}</tr>`;
  };
  const endRow = (label, arr, cls = '') => {
    const per = endBy(arr, view);
    return `<tr class="${cls}"><th scope="row">${label}</th>${per.map((v) => money(v, signCls(v))).join('')}${showTotal ? money(arr[11], signCls(arr[11])) : ''}</tr>`;
  };

  let body = '';
  for (const { kind, label } of KINDS) {
    const rows = sorted.filter((r) => calc.kindOf(r) === kind);
    if (!rows.length) continue;
    body += `<tr class="section"><th scope="rowgroup" colspan="${labels.length + 1 + (showTotal ? 1 : 0)}">${label}</th></tr>`;
    body += rows.map((r) => flowRow(esc(categoryLabel(r.category)), r.cost, { abs: true })).join('');
    body += flowRow(`Totale ${label.toLowerCase()}`, calc.totals[kind], { cls: 'subtotal', abs: true });
  }
  body += flowRow('Netto dopo le fisse', calc.net, { cls: 'subtotal', signed: true });
  body += flowRow('Libero mensile', calc.free, { cls: 'total', signed: true });
  body += endRow('Saldo conti previsto', calc.balance, 'total');
  body += endRow('di cui impegnato', calc.committed);

  el.innerHTML = `
    <div class="card">
      <h2>Griglia ${p.year}</h2>
      ${calc.rows.length ? `
        <div class="table-wrap">
          <table class="grid view-${view}">
            <thead><tr><th></th>${labels.map((l) => `<th scope="col">${l}</th>`).join('')}${showTotal ? '<th scope="col">Anno</th>' : ''}</tr></thead>
            <tbody>${body}</tbody>
          </table>
        </div>
        <p class="muted small">Voci non mensili contate in quote. Saldi a fine periodo: il saldo segue le uscite e le entrate reali alla scadenza.</p>`
        : '<p class="muted">Aggiungi entrate, spese fisse o budget variabili per vedere la griglia.</p>'}
    </div>`;
}
