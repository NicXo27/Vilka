import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { formatValue } from '../format.js';

const TABLAS = ['Usuario', 'Prenda', 'Oferta', 'Reembolso'];
const OPERACIONES = ['INSERT', 'UPDATE', 'DELETE'];

const OP_PILL = {
  INSERT: 'pill pill-ok',
  UPDATE: 'pill pill-warn',
  DELETE: 'pill pill-bad',
};

function formatearDato(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

function ResumenCambios({ fila }) {
  const ant = fila.datosAnteriores || {};
  const nue = fila.datosNuevos || {};

  if (fila.operacion === 'UPDATE') {
    const claves = [...new Set([...Object.keys(ant), ...Object.keys(nue)])];
    const cambiados = claves.filter((k) => JSON.stringify(ant[k]) !== JSON.stringify(nue[k]));
    return (
      <div>
        {cambiados.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.3rem' }}>
            {cambiados.map((k) => (
              <span key={k} className="pill pill-muted" style={{ fontWeight: 500 }}>
                <strong>{k}:</strong> {formatearDato(ant[k])} → <strong>{formatearDato(nue[k])}</strong>
              </span>
            ))}
          </div>
        ) : (
          <span className="muted small">Actualización registrada</span>
        )}
        <details className="small muted">
          <summary style={{ cursor: 'pointer' }}>Ver JSONB completo</summary>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.5rem', marginTop: '0.35rem' }}>
            <pre className="mono" style={{ margin: 0, padding: '0.45rem', background: '#faf9f7', borderRadius: 6, overflowX: 'auto' }}>
              <strong>OLD:</strong> {JSON.stringify(ant, null, 2)}
            </pre>
            <pre className="mono" style={{ margin: 0, padding: '0.45rem', background: '#faf9f7', borderRadius: 6, overflowX: 'auto' }}>
              <strong>NEW:</strong> {JSON.stringify(nue, null, 2)}
            </pre>
          </div>
        </details>
      </div>
    );
  }

  const obj = fila.operacion === 'INSERT' ? nue : ant;
  const pares = Object.entries(obj).slice(0, 4);

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.3rem' }}>
        {pares.map(([k, v]) => (
          <span key={k} className="pill pill-muted" style={{ fontWeight: 500 }}>
            <strong>{k}:</strong> {formatearDato(v)}
          </span>
        ))}
      </div>
      <details className="small muted">
        <summary style={{ cursor: 'pointer' }}>Ver JSONB ({fila.operacion === 'INSERT' ? 'NEW' : 'OLD'})</summary>
        <pre className="mono" style={{ margin: '0.35rem 0 0', padding: '0.45rem', background: '#faf9f7', borderRadius: 6, overflowX: 'auto' }}>
          {JSON.stringify(obj, null, 2)}
        </pre>
      </details>
    </div>
  );
}

export default function Auditoria() {
  const [filas, setFilas] = useState(null);
  const [error, setError] = useState(null);
  const [tabla, setTabla] = useState('');
  const [operacion, setOperacion] = useState('');
  const [rol, setRol] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [pruebaDcl, setPruebaDcl] = useState(null);

  const cargar = useCallback(() => {
    setError(null);
    api.auditoria({ tabla, operacion, rol })
      .then(setFilas)
      .catch((e) => setError(e.message));
  }, [tabla, operacion, rol]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const rolesDisponibles = useMemo(() => {
    const base = new Set(['vilka_app', 'vilka_inventario', 'vilka_admin']);
    (filas || []).forEach((f) => {
      if (f.rolBd) base.add(f.rolBd);
    });
    return [...base];
  }, [filas]);

  const filtradas = useMemo(() => {
    if (!filas) return [];
    const q = busqueda.trim().toLowerCase();
    if (!q) return filas;
    return filas.filter((f) =>
      String(f.idRegistro).includes(q)
      || f.tablaAfectada?.toLowerCase().includes(q)
      || f.rolBd?.toLowerCase().includes(q)
      || JSON.stringify(f.datosAnteriores || {}).toLowerCase().includes(q)
      || JSON.stringify(f.datosNuevos || {}).toLowerCase().includes(q),
    );
  }, [filas, busqueda]);

  const conteo = useMemo(() => {
    const lista = filas || [];
    return {
      total: lista.length,
      inserts: lista.filter((x) => x.operacion === 'INSERT').length,
      updates: lista.filter((x) => x.operacion === 'UPDATE').length,
      deletes: lista.filter((x) => x.operacion === 'DELETE').length,
    };
  }, [filas]);

  async function probarInmutabilidad(idAuditoria) {
    setPruebaDcl(null);
    try {
      await api.intentarEliminarAuditoria(idAuditoria);
      setPruebaDcl({ ok: false, texto: 'Advertencia: el registro se eliminó (verifica 06_dcl.sql).' });
    } catch (e) {
      setPruebaDcl({
        ok: true,
        texto: `Integridad verificada sobre el evento #${idAuditoria}: ${e.message}`,
      });
    }
  }

  return (
    <section>
      <header className="page-head">
        <div>
          <p className="eyebrow">RNF-05 · Triggers + JSONB + DCL</p>
          <h1>Registro de auditoría</h1>
          <p className="muted">
            Historial automático e inmutable sobre tablas críticas (<code>Usuario</code>, <code>Prenda</code>,{' '}
            <code>Oferta</code> y <code>Reembolso</code>), consultado mediante la vista <code>v_auditoria</code> con el rol{' '}
            <code>vilka_reportes</code>.
          </p>
        </div>
        <div className="head-actions">
          <button type="button" className="btn" onClick={cargar}>
            Actualizar
          </button>
        </div>
      </header>

      <div className="alert alert-info">
        <strong>Protección en PostgreSQL:</strong> los triggers <code>trg_auditoria_*</code> (<code>SECURITY DEFINER</code>)
        registran el estado anterior y nuevo en <code>JSONB</code> omitiendo la columna <code>contrasenia</code>. Ni siquiera{' '}
        <code>vilka_admin</code> tiene permisos <code>INSERT/UPDATE/DELETE</code> sobre <code>Auditoria</code>, y{' '}
        <code>trg_auditoria_inmutable</code> bloquea cualquier alteración directa.
      </div>

      {pruebaDcl && (
        <div className={`alert ${pruebaDcl.ok ? 'alert-info' : 'alert-error'}`} style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span><strong>Prueba DCL / Trigger:</strong> {pruebaDcl.texto}</span>
          <button type="button" className="btn btn-sm" onClick={() => setPruebaDcl(null)}>Cerrar</button>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      <div className="kpis">
        <div className="card kpi">
          <span className="kpi-label">Eventos listados</span>
          <span className="kpi-val">{filas ? conteo.total : '…'}</span>
        </div>
        <div className="card kpi">
          <span className="kpi-label">Inserciones (INSERT)</span>
          <span className="kpi-val">{filas ? conteo.inserts : '…'}</span>
        </div>
        <div className="card kpi">
          <span className="kpi-label">Actualizaciones (UPDATE)</span>
          <span className="kpi-val">{filas ? conteo.updates : '…'}</span>
        </div>
        <div className="card kpi">
          <span className="kpi-label">Eliminaciones (DELETE)</span>
          <span className="kpi-val">{filas ? conteo.deletes : '…'}</span>
        </div>
      </div>

      <div className="card pad" style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div className="field" style={{ minWidth: 150 }}>
          <label htmlFor="aud-tabla">Tabla crítica</label>
          <select id="aud-tabla" value={tabla} onChange={(e) => setTabla(e.target.value)}>
            <option value="">Todas</option>
            {TABLAS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        <div className="field" style={{ minWidth: 150 }}>
          <label htmlFor="aud-op">Operación</label>
          <select id="aud-op" value={operacion} onChange={(e) => setOperacion(e.target.value)}>
            <option value="">Todas</option>
            {OPERACIONES.map((op) => <option key={op} value={op}>{op}</option>)}
          </select>
        </div>

        <div className="field" style={{ minWidth: 170 }}>
          <label htmlFor="aud-rol">Rol de PostgreSQL</label>
          <select id="aud-rol" value={rol} onChange={(e) => setRol(e.target.value)}>
            <option value="">Todos</option>
            {rolesDisponibles.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>

        <div className="field" style={{ flex: 1, minWidth: 200 }}>
          <label htmlFor="aud-q">Buscar en registro / JSONB</label>
          <input
            id="aud-q"
            type="search"
            placeholder="Ej.: Chaqueta, stock, #11, Camila…"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>

        {(tabla || operacion || rol || busqueda) && (
          <button
            type="button"
            className="btn"
            onClick={() => { setTabla(''); setOperacion(''); setRol(''); setBusqueda(''); }}
          >
            Limpiar filtros
          </button>
        )}
      </div>

      {!filas ? (
        <p className="muted">Cargando historial de auditoría…</p>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th className="num">ID</th>
                <th>Fecha</th>
                <th>Tabla / Registro</th>
                <th>Operación</th>
                <th>Rol BD</th>
                <th>Cambios registrados (JSONB)</th>
                <th className="actions-col">Inmutabilidad</th>
              </tr>
            </thead>
            <tbody>
              {!filtradas.length && (
                <tr>
                  <td colSpan={7} className="empty">No hay eventos que coincidan con los filtros seleccionados.</td>
                </tr>
              )}
              {filtradas.map((f) => (
                <tr key={f.idAuditoria}>
                  <td className="num mono">#{f.idAuditoria}</td>
                  <td>{formatValue({ type: 'datetime' }, f.fechaEvento)}</td>
                  <td>
                    <strong>{f.tablaAfectada}</strong>{' '}
                    <span className="muted mono">#{f.idRegistro}</span>
                  </td>
                  <td>
                    <span className={OP_PILL[f.operacion] || 'pill pill-muted'}>{f.operacion}</span>
                  </td>
                  <td>
                    <code>{f.rolBd}</code>
                  </td>
                  <td className="wrap">
                    <ResumenCambios fila={f} />
                  </td>
                  <td className="actions-col">
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      title="Intenta ejecutar DELETE con vilka_admin para demostrar el bloqueo DCL en PostgreSQL"
                      onClick={() => probarInmutabilidad(f.idAuditoria)}
                    >
                      Probar DELETE
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
