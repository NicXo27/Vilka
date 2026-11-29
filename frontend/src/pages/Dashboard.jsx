import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { TABLES, GROUPS } from '../schema.js';
import { api, USE_MOCK } from '../api.js';
import { formatMoney } from '../format.js';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const keys = ['pedidos', 'prendas', 'clientes', 'pagos', 'reembolsos'];
    Promise.all(keys.map((k) => api.list(k)))
      .then((res) => setData(Object.fromEntries(keys.map((k, i) => [k, res[i] || []]))))
      .catch((e) => setError(e.message));
  }, []);

  const ventas = data ? data.pedidos.reduce((s, p) => s + Number(p.montoTotal), 0) : 0;
  const reembolsado = data ? data.reembolsos.reduce((s, r) => s + Number(r.montoDevuelto), 0) : 0;
  const pendientes = data ? data.pagos.filter((p) => p.estadoTransaccion === 'Pendiente').length : 0;
  const bajoStock = data ? data.prendas.filter((p) => p.stock <= 10) : [];

  return (
    <section>
      <header className="page-head">
        <div>
          <p className="eyebrow">Tienda de ropa</p>
          <h1>Panel de Vilka</h1>
          <p className="muted">Administra la base de datos: usuarios, catálogo, carritos, pedidos y pagos.</p>
        </div>
      </header>

      {USE_MOCK && (
        <div className="alert alert-info">
          Estás en <strong>modo simulado</strong>: los datos se guardan en este navegador. Para usar Spring Boot cambia
          <code> VITE_USE_MOCK=false</code> en el archivo <code>.env</code> y reinicia <code>npm run dev</code>.
        </div>
      )}
      {error && <div className="alert alert-error"><strong>No se pudo conectar.</strong> {error}</div>}

      <div className="kpis">
        <div className="card kpi"><span className="kpi-label">Ventas totales</span><span className="kpi-val">{data ? formatMoney(ventas) : '…'}</span></div>
        <div className="card kpi"><span className="kpi-label">Pedidos</span><span className="kpi-val">{data ? data.pedidos.length : '…'}</span></div>
        <div className="card kpi"><span className="kpi-label">Clientes</span><span className="kpi-val">{data ? data.clientes.length : '…'}</span></div>
        <div className="card kpi"><span className="kpi-label">Pagos pendientes</span><span className="kpi-val">{data ? pendientes : '…'}</span></div>
        <div className="card kpi"><span className="kpi-label">Reembolsado</span><span className="kpi-val">{data ? formatMoney(reembolsado) : '…'}</span></div>
      </div>

      {data && bajoStock.length > 0 && (
        <div className="card pad">
          <h2>Prendas con poco stock (≤ 10)</h2>
          <ul className="plain">
            {bajoStock.map((p) => (
              <li key={p.idPrenda}><span>{p.nombre} · {p.talla} · {p.color}</span><span className="low-stock">{p.stock} uds.</span></li>
            ))}
          </ul>
        </div>
      )}

      <h2 className="section-title">Tablas</h2>
      <div className="groups">
        {GROUPS.map((g) => (
          <div key={g} className="card pad">
            <h3>{g}</h3>
            <ul className="links">
              {Object.entries(TABLES).filter(([, t]) => t.group === g).map(([k, t]) => (
                <li key={k}><Link to={`/t/${k}`}>{t.label} →</Link></li>
              ))}
            </ul>
          </div>
        ))}
        <div className="card pad">
          <h3>Reportes y control</h3>
          <ul className="links">
            <li><Link to="/consultas">Preguntas P1–P15 →</Link></li>
            <li><Link to="/reportes">Vistas SQL →</Link></li>
            <li><Link to="/auditoria">Registro de auditoría →</Link></li>
            <li><Link to="/demo-bd">Demostración BD (CHECK, FK, DCL, RLS) →</Link></li>
          </ul>
        </div>
      </div>
    </section>
  );
}
