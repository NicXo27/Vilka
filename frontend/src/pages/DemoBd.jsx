import { useEffect, useMemo, useState } from 'react';
import { api, USE_MOCK } from '../api.js';
import './DemoBd.css';

export default function DemoBd() {
  const [catalogo, setCatalogo] = useState(null);
  const [error, setError] = useState(null);
  const [categoria, setCategoria] = useState('Todas');
  const [resultados, setResultados] = useState({});
  const [ejecutandoId, setEjecutandoId] = useState(null);
  const [ejecutandoTodas, setEjecutandoTodas] = useState(false);

  useEffect(() => {
    if (USE_MOCK) return;
    api.demoPruebas()
      .then(setCatalogo)
      .catch((e) => setError(e.message));
  }, []);

  const categorias = useMemo(() => {
    if (!catalogo?.pruebas) return ['Todas'];
    return ['Todas', ...new Set(catalogo.pruebas.map((p) => p.categoria))];
  }, [catalogo]);

  const pruebasVisibles = useMemo(() => {
    if (!catalogo?.pruebas) return [];
    return categoria === 'Todas'
      ? catalogo.pruebas
      : catalogo.pruebas.filter((p) => p.categoria === categoria);
  }, [catalogo, categoria]);

  const resumen = useMemo(() => {
    const lista = Object.values(resultados);
    return {
      ejecutadas: lista.length,
      bloqueadas: lista.filter((r) => r.bloqueado).length,
      total: catalogo?.pruebas?.length || 0,
    };
  }, [resultados, catalogo]);

  async function ejecutarUna(id) {
    setEjecutandoId(id);
    setError(null);
    try {
      const res = await api.demoEjecutar(id);
      setResultados((prev) => ({ ...prev, [id]: res }));
    } catch (e) {
      setError(e.message);
    } finally {
      setEjecutandoId(null);
    }
  }

  async function ejecutarTodas() {
    setEjecutandoTodas(true);
    setError(null);
    try {
      const res = await api.demoEjecutarTodas();
      const mapa = {};
      (res.resultados || []).forEach((r) => {
        mapa[r.id] = r;
      });
      setResultados(mapa);
    } catch (e) {
      setError(e.message);
    } finally {
      setEjecutandoTodas(false);
    }
  }

  return (
    <section>
      <header className="page-head">
        <div>
          <p className="eyebrow">PostgreSQL en vivo · Integridad, Triggers, DCL y RLS</p>
          <h1>Demostración de BD</h1>
          <p className="muted">
            Ejecuta sentencias que violan reglas de negocio, llaves foráneas, triggers y permisos DCL/RLS
            directamente en PostgreSQL. Cada prueba corre con <code>ROLLBACK</code> automático para no alterar los datos.
          </p>
        </div>
        {!USE_MOCK && catalogo && (
          <div className="head-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={ejecutandoTodas || ejecutandoId !== null}
              onClick={ejecutandoTodas ? undefined : ejecutarTodas}
            >
              {ejecutandoTodas ? 'Ejecutando pruebas…' : `Ejecutar todas (${catalogo.pruebas.length})`}
            </button>
          </div>
        )}
      </header>

      {USE_MOCK && (
        <div className="alert alert-info">
          Esta página requiere la base de datos real en PostgreSQL (<code>VITE_USE_MOCK=false</code> en{' '}
          <code>frontend/.env</code> y Spring Boot corriendo en el puerto 8080).
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      {!USE_MOCK && !catalogo && !error && <p className="muted">Cargando conexiones y batería de pruebas…</p>}

      {catalogo && (
        <>
          <h2 className="section-title" style={{ marginTop: 0 }}>Pools de conexión activos por rol (sin superusuario)</h2>
          <div className="demo-roles">
            {Object.entries(catalogo.conexiones || {}).map(([k, info]) => (
              <div key={k} className="card demo-rol-card">
                <div className="demo-rol-top">
                  <code style={{ fontWeight: 700 }}>{info.rol}</code>
                  <span className={info.superusuario ? 'pill pill-bad' : 'pill pill-ok'}>
                    {info.superusuario ? 'Superusuario' : 'Mínimo privilegio'}
                  </span>
                </div>
                <span className="muted small">Pool: <code>vilka-{k.replace('vilka_', '')}</code></span>
              </div>
            ))}
          </div>

          {resumen.ejecutadas > 0 && (
            <div className="alert alert-info">
              <strong>Resultado acumulado:</strong> {resumen.bloqueadas} de {resumen.ejecutadas} pruebas ejecutadas fueron
              rechazadas correctamente por PostgreSQL (total disponible: {resumen.total}).
            </div>
          )}

          <div className="tabs" role="tablist">
            {categorias.map((c) => (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={categoria === c}
                className={`tab ${categoria === c ? 'active' : ''}`}
                onClick={() => setCategoria(c)}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="demo-grid">
            {pruebasVisibles.map((p) => {
              const r = resultados[p.id];
              const corriendo = ejecutandoId === p.id || ejecutandoTodas;
              return (
                <article key={p.id} className="card demo-card">
                  <div className="demo-card-head">
                    <div>
                      <div className="demo-meta">
                        <span className="pill pill-muted">{p.regla}</span>
                        <code className="pill pill-muted">{p.rol}</code>
                        <span className="muted small mono">SQLSTATE {p.sqlStateEsperado}</span>
                      </div>
                      <h3 style={{ margin: '0.45rem 0 0.2rem' }}>{p.titulo}</h3>
                    </div>
                  </div>

                  <p className="muted small" style={{ margin: 0 }}>{p.descripcion}</p>

                  <pre className="demo-sql mono">{p.sql}</pre>

                  {r && (
                    <div className={`demo-result ${r.bloqueado ? 'demo-result-ok' : 'demo-result-warn'}`}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <strong>
                          {r.bloqueado ? 'Bloqueado por PostgreSQL' : 'Advertencia: no fue bloqueado'}
                        </strong>
                        {r.sqlState && (
                          <span className="mono">
                            SQLSTATE {r.sqlState}
                            {r.restriccion ? ` · ${r.restriccion}` : ''}
                          </span>
                        )}
                      </div>
                      <p className="demo-result-msg">{r.mensajePostgres}</p>
                      {r.detalle && <p className="demo-result-msg" style={{ opacity: 0.85 }}>{r.detalle}</p>}
                    </div>
                  )}

                  <div className="demo-card-foot">
                    <span className="muted small">{p.categoria}</span>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      disabled={corriendo}
                      onClick={() => ejecutarUna(p.id)}
                    >
                      {corriendo ? 'Probando…' : 'Probar en PostgreSQL'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
