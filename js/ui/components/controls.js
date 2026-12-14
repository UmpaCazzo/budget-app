// Comportamenti dei componenti con stato: gruppo apribile (6), segmentato (7), interruttore (8).
// Il markup usa le classi di components.css; qui si collegano i tocchi.

import { esc } from './dom.js';
import { ICONS } from './icons.js';

// Gruppo apribile: testata .group-head[aria-expanded] + .group-body.
export function groupHtml({ title, amount = '', open = false, body = '' }) {
  return `<div class="group">
    <button type="button" class="item group-head" aria-expanded="${open}">
      <span class="item-body">${esc(title)}</span><span class="item-amount">${esc(amount)}</span>
      <span class="chev">${ICONS.chevron}</span>
    </button>
    <div class="group-body"${open ? '' : ' hidden'}>${body}</div>
  </div>`;
}

export function bindGroups(root) {
  root.querySelectorAll('.group-head').forEach((head) => head.addEventListener('click', () => {
    const open = head.getAttribute('aria-expanded') !== 'true';
    head.setAttribute('aria-expanded', String(open));
    head.nextElementSibling.hidden = !open;
  }));
}

// Segmentato: options [{ value, label }], onChange(value).
export function createSeg({ options, value, onChange, label, full = false }) {
  const box = document.createElement('div');
  box.className = `seg${full ? ' seg--full' : ''}`;
  box.setAttribute('role', 'group');
  if (label) box.setAttribute('aria-label', label);
  box.innerHTML = options.map((o) =>
    `<button type="button" data-value="${esc(o.value)}" aria-pressed="${o.value === value}">${esc(o.label)}</button>`).join('');
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    box.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    onChange?.(b.dataset.value);
  });
  return box;
}

// Interruttore: riga con etichetta e levetta; onChange(on).
export function createSwitch({ label, on = false, onChange }) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'switch';
  b.setAttribute('aria-pressed', String(on));
  b.innerHTML = `${esc(label)}<span class="switch-track" aria-hidden="true"></span>`;
  b.addEventListener('click', () => {
    const next = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(next));
    onChange?.(next);
  });
  return b;
}

// «‹ 2027 ›»: anno con frecce (Piano, Dettaglio obiettivo). min/max facoltativi: la freccia si spegne al limite.
export function createYearSwitch(year, onChange, { min = -Infinity, max = Infinity } = {}) {
  const box = document.createElement('div');
  box.className = 'year-switch';
  box.innerHTML = `
    <button type="button" class="icon-btn" data-step="-1" aria-label="Anno precedente"${year <= min ? ' disabled' : ''}><span class="flip">${ICONS.chevron}</span></button>
    <strong aria-live="polite">${year}</strong>
    <button type="button" class="icon-btn" data-step="1" aria-label="Anno successivo"${year >= max ? ' disabled' : ''}>${ICONS.chevron}</button>`;
  box.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => onChange(year + Number(b.dataset.step))));
  return box;
}
