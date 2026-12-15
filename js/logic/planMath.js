// Calcoli puri del piano annuale (nessun accesso al database: testabili da soli).
// Mesi: indice 0 = gennaio … 11 = dicembre. Importi in centesimi con segno.

export const FREQUENCIES = [
  { value: 'monthly', label: 'Mensile', step: 1 },
  { value: 'bimonthly', label: 'Bimestrale', step: 2 },
  { value: 'quarterly', label: 'Trimestrale', step: 3 },
  { value: 'semiannual', label: 'Semestrale', step: 6 },
  { value: 'annual', label: 'Annuale', step: 12 },
  { value: 'once', label: 'Una tantum', step: 0 },
  { value: 'custom', label: 'Mesi a scelta', step: null },
];

// Mesi scelti (1–12) di una voce "Mesi a scelta", puliti e in ordine.
export const customMonths = (item) => [...new Set((item.months || []).map(Number))]
  .filter((m) => m >= 1 && m <= 12).sort((a, b) => a - b);

export const frequencyLabel = (f) => FREQUENCIES.find((x) => x.value === f)?.label || f;

export const MONTHS = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
export const MONTHS_LONG = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno',
  'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

// Uscite/entrate di cassa della voce nei 12 mesi (quando il denaro si muove).
export function occurrences(item) {
  const out = new Array(12).fill(0);
  const freq = FREQUENCIES.find((f) => f.value === item.frequency);
  const start = Math.min(Math.max((item.startMonth || 1) - 1, 0), 11);
  if (!freq) return out;
  if (freq.value === 'custom') { for (const m of customMonths(item)) out[m - 1] = item.amount; return out; }
  if (freq.step === 0) { out[start] = item.amount; return out; }
  for (let m = start; m < 12; m += freq.step) out[m] = item.amount;
  return out;
}

// Divide un totale in n quote intere sui primi n mesi (gli altri a 0);
// i centesimi che avanzano vanno ai primi mesi.
export function splitOver(total, n) {
  const sign = total < 0 ? -1 : 1;
  const abs = Math.abs(total);
  const base = Math.floor(abs / n);
  const rest = abs - base * n;
  return Array.from({ length: 12 }, (_, m) => (m < n ? sign * (base + (m < rest ? 1 : 0)) : 0));
}

export const spreadEvenly = (total) => splitOver(total, 12);

export const sum = (arr) => arr.reduce((s, v) => s + v, 0);

// Peso della voce sul budget, mese per mese (regole decise in B3, uguali per tutti):
// - mensile: nel mese
// - ricorrente non mensile (bimestrale … annuale, mesi a scelta), entrata o uscita: totale dell'anno in 12 quote
// - uscita una tantum: quote dai mesi prima della spesa fino al mese della scadenza compreso
// - entrata una tantum: nel mese in cui arriva (incerta: non si conta prima)
export function itemCost(item) {
  const cash = occurrences(item);
  if (item.frequency === 'monthly') return cash;
  if (item.frequency !== 'once') return spreadEvenly(sum(cash));
  if (item.amount > 0) return cash;
  const due = cash.findIndex((v) => v !== 0);
  if (due < 0) return cash;
  return splitOver(item.amount, due + 1);
}

// La voce viene ripartita (il peso sul budget è diverso dalle uscite/entrate di cassa)?
export const isSpread = (item) => item.frequency !== 'monthly' && !(item.frequency === 'once' && item.amount > 0);

// Calcolo completo. items: voci fisse attive; budgets: [{categoryId, months}] (importi positivi = spesa);
// categories: tutte; startBalance: saldo dei conti a inizio anno.
// savings: quote di cuscinetto e obiettivi mese per mese (positive); setAsideStart: già da parte al 1° gennaio;
// asideSavings: quote che contano come «da parte» (solo fondi attivi: gli archiviati restano in savings); default savings.
// I soldi messi da parte restano sul conto: non cambiano il saldo, ma non sono disponibili.
// Righe per categoria: cost = peso sul budget, cash = movimento reale.
export function computePlan({ items, budgets, categories, startBalance, savings = new Array(12).fill(0), setAsideStart = 0, asideSavings = savings }) {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const rows = new Map();
  const row = (categoryId) => {
    if (!rows.has(categoryId)) {
      rows.set(categoryId, { category: byId.get(categoryId), cost: new Array(12).fill(0), cash: new Array(12).fill(0) });
    }
    return rows.get(categoryId);
  };

  // Impegnato a fine mese, voce per voce: quote già contate nel budget e non ancora uscite
  // (o entrate ricevute e non ancora contate). Mai sotto zero: se una scadenza arriva prima
  // delle quote, la differenza la copre il saldo.
  const committed = new Array(12).fill(0);
  for (const item of items) {
    const cash = occurrences(item);
    const cost = itemCost(item);
    const r = row(item.categoryId);
    let res = 0;
    for (let m = 0; m < 12; m++) {
      r.cash[m] += cash[m];
      r.cost[m] += cost[m];
      res = Math.max(0, res + cash[m] - cost[m]);
      committed[m] += res;
    }
  }
  for (const b of budgets) {
    const r = row(b.categoryId);
    for (let m = 0; m < 12; m++) { r.cash[m] -= b.months[m] || 0; r.cost[m] -= b.months[m] || 0; }
  }

  const kindOf = (r) => (r.category?.type === 'income' ? 'income' : r.category?.type === 'variable' ? 'variable' : 'fixed');
  const zero = () => new Array(12).fill(0);
  const totals = { income: zero(), fixed: zero(), variable: zero() };
  const cashNet = zero();
  for (const r of rows.values()) {
    const k = kindOf(r);
    for (let m = 0; m < 12; m++) { totals[k][m] += r.cost[m]; cashNet[m] += r.cash[m]; }
  }
  const net = totals.income.map((v, m) => v + totals.fixed[m]);       // netto dopo le fisse
  const freeBefore = net.map((v, m) => v + totals.variable[m]);      // libero prima del risparmio
  const save = Array.from({ length: 12 }, (_, m) => savings[m] || 0);
  const free = freeBefore.map((v, m) => v - save[m]);                 // libero mensile

  const balance = [];
  let bal = startBalance;
  for (let m = 0; m < 12; m++) { bal += cashNet[m]; balance.push(bal); }

  // Da parte a fine mese: già da parte + quote messe da parte finora.
  const setAside = [];
  let aside = setAsideStart;
  for (let m = 0; m < 12; m++) { aside += asideSavings[m] || 0; setAside.push(aside); }

  // Sentinella: mesi in cui il saldo previsto meno i soldi da parte va sotto zero.
  const alerts = balance.map((v, m) => ({ month: m, balance: v - setAside[m] })).filter((a) => a.balance < 0);

  return {
    rows: [...rows.values()].filter((r) => r.category), kindOf, totals, net, freeBefore, savings: save, free,
    cashNet, balance, committed, setAside, alerts,
  };
}

// Raggruppa per periodi. view: 'month' (12) | 'quarter' (4) | 'year' (1).
export const PERIODS = { month: 1, quarter: 3, year: 12 };

export function periodLabels(view) {
  if (view === 'quarter') return ['T1', 'T2', 'T3', 'T4'];
  if (view === 'year') return ['Anno'];
  return MONTHS;
}

// Flussi: somma nel periodo.
export function sumBy(arr, view) {
  const size = PERIODS[view];
  const out = [];
  for (let i = 0; i < 12; i += size) out.push(sum(arr.slice(i, i + size)));
  return out;
}

// Saldi: valore a fine periodo.
export function endBy(arr, view) {
  const size = PERIODS[view];
  const out = [];
  for (let i = size - 1; i < 12; i += size) out.push(arr[i]);
  return out;
}
