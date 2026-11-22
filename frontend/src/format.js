const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
const dt = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
const d = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeZone: 'UTC' });

export function formatValue(f, v) {
  if (v === null || v === undefined || v === '') return '—';
  if (f.money) return money.format(Number(v));
  if (f.type === 'bool') return v ? 'Sí' : 'No';
  if (f.type === 'datetime') {
    const date = new Date(v);
    return isNaN(date) ? String(v) : dt.format(date);
  }
  if (f.type === 'date') {
    const date = new Date(`${String(v).slice(0, 10)}T00:00:00Z`);
    return isNaN(date) ? String(v) : d.format(date);
  }
  if (f.type === 'decimal') return Number(v).toLocaleString('es-CO', { maximumFractionDigits: 2 });
  return String(v);
}

export const formatMoney = (v) => money.format(Number(v || 0));
