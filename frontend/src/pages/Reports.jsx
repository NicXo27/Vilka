import { useEffect, useState } from 'react';
import { VIEWS } from '../schema.js';
import { api } from '../api.js';
import { formatValue, formatMoney } from '../format.js';

function ViewTable({ vKey }) {
  const v = VIEWS[vKey];
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setRows(null);
    setError(null);
    api.view(vKey).then(setRows).catch((e) => setError(e.message));
  }, [vKey]);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!rows) return <p className="muted">Cargando…</p>;

  const isVentas = vKey === 'ventasCategoria';
  const max = isVentas ? Math.max(1, ...rows.map((r) => Number(r.ingresosTotales))) : 0;

  return (
    <>
      {isVentas && (
        <div className="card bars" aria-label="Ingresos por categoría">
          {rows.map((r) => (
            <div className="bar-row" key={r.categoria}>
              <span className="bar-label">{r.categoria}</span>
              <div className="bar-track">
                <div className="bar" style={{ width: `${(Number(r.ingresosTotales) / max) * 100}%` }} />
              </div>
              <span className="bar-val">{formatMoney(r.ingresosTotales)}</span>
            </div>
          ))}
        </div>
      )}
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>{v.columns.map((c) => <th key={c.name} className={c.type === 'int' || c.type === 'decimal' ? 'num' : ''}>{c.label}</th>)}</tr>
          </thead>
          <tbody>
            {!rows.length && <tr><td colSpan={v.columns.length} className="empty">Sin datos</td></tr>}
            {rows.map((r, i) => (
              <tr key={i}>
                {v.columns.map((c) => (
                  <td key={c.name} className={c.type === 'int' || c.type === 'decimal' ? 'num' : ''}>{formatValue(c, r[c.name])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function Reports() {
  const [tab, setTab] = useState('ventasCategoria');
  return (
    <section>
      <header className="page-head">
        <div>
          <p className="eyebrow">Vistas SQL</p>
          <h1>Reportes</h1>
          <p className="muted">Consultas de solo lectura sobre las vistas definidas en la base de datos.</p>
        </div>
      </header>
      <div className="tabs" role="tablist">
        {Object.entries(VIEWS).map(([k, v]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>
            {v.label}
          </button>
        ))}
      </div>
      <p className="muted small mono">{VIEWS[tab].sqlName}</p>
      <ViewTable vKey={tab} />
    </section>
  );
}
