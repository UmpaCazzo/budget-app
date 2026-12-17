// Schermate figlie del Piano: Entrate, Spese fisse, Spese variabili (parent 'piano' in screens.js).
// Ognuna carica il piano dell'anno attivo e si ridisegna dopo ogni modifica.

import { setPageTitle, setPageBack } from '../components/pageHead.js';
import { getActiveYear, loadPlan } from '../../logic/plan.js';
import { renderFixedSection } from './fixedSection.js';
import { renderVariableSection } from './variableSection.js';

function planPart(title, draw) {
  // arg 'mese': aperta dal Mese → «‹ Mese» invece di «‹ Anno».
  const render = async (el, arg = '') => {
    const year = await getActiveYear();
    const p = await loadPlan(year);
    setPageTitle(`${title} ${year}`);
    if (arg === 'mese') setPageBack({ href: '#/mese', label: 'Mese' });
    const refresh = async () => { const y = window.scrollY; await render(el, arg); window.scrollTo(0, y); };
    await draw(el, p, refresh);
  };
  return render;
}

export const renderIncome = planPart('Entrate', (el, p, r) => renderFixedSection(el, p, r, 'income'));
export const renderFixed = planPart('Spese fisse', (el, p, r) => renderFixedSection(el, p, r, 'fixed'));
export const renderVariable = planPart('Spese variabili', (el, p, r) => renderVariableSection(el, p, r));
