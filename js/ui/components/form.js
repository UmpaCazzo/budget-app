// Modulo generico: crea un <form> dai campi descritti e restituisce i valori al salvataggio.
// field: { name, label, type: 'text'|'money'|'date'|'number'|'checkbox'|'select', options?: [{value, label}],
//          required?, min?, max?, hint? }

import { esc, centsToInput, parseMoney } from './dom.js';

function inputHtml(f, value) {
  const id = `f-${f.name}`;
  if (f.type === 'select') {
    const opts = f.options.map((o) =>
      `<option value="${esc(o.value)}"${String(o.value) === String(value ?? '') ? ' selected' : ''}>${esc(o.label)}</option>`
    ).join('');
    return `<select id="${id}" name="${f.name}">${opts}</select>`;
  }
  if (f.type === 'checkbox') {
    return `<input id="${id}" name="${f.name}" type="checkbox"${value ? ' checked' : ''}>`;
  }
  if (f.type === 'number') {
    const lim = `${f.min != null ? ` min="${f.min}"` : ''}${f.max != null ? ` max="${f.max}"` : ''}`;
    return `<input id="${id}" name="${f.name}" type="number" inputmode="numeric" value="${esc(value ?? '')}"${lim}>`;
  }
  const type = f.type === 'date' ? 'date' : 'text';
  const val = f.type === 'money' ? centsToInput(value) : (value ?? '');
  const mode = f.type === 'money' ? ' inputmode="decimal"' : '';
  return `<input id="${id}" name="${f.name}" type="${type}" value="${esc(val)}"${mode}${f.required ? ' required' : ''}>`;
}

// Restituisce l'elemento form. onSubmit(values) può lanciare un errore da mostrare.
export function createForm({ fields, values = {}, submitLabel = 'Salva', onSubmit, onCancel }) {
  const form = document.createElement('form');
  form.className = 'form card';
  form.innerHTML = fields.map((f) => {
    const hint = f.hint ? `<span class="muted small">${esc(f.hint)}</span>` : '';
    if (f.type === 'checkbox') {
      return `<label class="check" for="f-${f.name}">${inputHtml(f, values[f.name])} ${esc(f.label)}</label>${hint}`;
    }
    return `<label for="f-${f.name}">${esc(f.label)}</label>${inputHtml(f, values[f.name])}${hint}`;
  }).join('') + `
    <p class="error" hidden></p>
    <div class="actions">
      <button type="submit" class="primary">${esc(submitLabel)}</button>
      ${onCancel ? '<button type="button" data-cancel>Annulla</button>' : ''}
    </div>`;

  const errorEl = form.querySelector('.error');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.hidden = true;
    try {
      const out = {};
      for (const f of fields) {
        const input = form.elements[f.name];
        const raw = input.value;
        if (f.type === 'checkbox') {
          out[f.name] = input.checked;
          continue;
        } else if (f.type === 'number') {
          out[f.name] = raw === '' ? null : Number(raw);
        } else if (f.type === 'money') {
          const cents = parseMoney(raw);
          if (cents === null) throw new Error(`${f.label}: importo non valido`);
          out[f.name] = cents;
        } else {
          out[f.name] = f.type === 'text' ? raw.trim() : raw;
        }
        if (f.required && out[f.name] === '') throw new Error(`${f.label}: campo obbligatorio`);
      }
      await onSubmit(out);
    } catch (err) {
      errorEl.textContent = err.message;
      errorEl.hidden = false;
    }
  });
  form.querySelector('[data-cancel]')?.addEventListener('click', onCancel);
  return form;
}
