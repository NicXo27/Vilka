import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatMoney } from '../format.js';
import './Consultas.css';

const ES_DINERO = /^(precio|comision|ticket_promedio|monto_.*)$/;
const ES_CODIGO = /^id_/;

function celda(columna, v) {
  if (v === null || v === undefined) return '—';
  if (ES_DINERO.test(columna)) return formatMoney(v);
  if (columna === 'porcentaje') return `${Number(v).toLocaleString('es-CO')} %`;
  if (typeof v === 'number' && !ES_CODIGO.test(columna)) return v.toLocaleString('es-CO');
  return String(v);
}

const etiqueta = (c) => {
  const t = c.replace(/^id_prenda$/, 'ID').replaceAll('_', ' ');
  return t.charAt(0).toUpperCase() + t.slice(1);
};

function Resultado({ numero }) {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let activo = true;
    api.consulta(numero)
      .then((d) => { if (activo) setDatos(d); })
      .catch((e) => { if (activo) setError(e.message); });
    return () => { activo = false; };
  }, [numero]);

  if (error) return <div className="alert alert-error" role="alert">{error}</div>;
  if (!datos) return <p className="muted">Consultando…</p>;

  const numericas = datos.columnas.map((_, i) => datos.filas.some((f) => typeof f[i] === 'number'));
  return (
    <>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>{datos.columnas.map((c, i) => <th key={c} className={numericas[i] ? 'num' : ''}>{etiqueta(c)}</th>)}</tr>
          </thead>
          <tbody>
            {!datos.filas.length && <tr><td colSpan={datos.columnas.length} className="empty">Ningún registro cumple la condición</td></tr>}
            {datos.filas.map((f, k) => (
              <tr key={k}>
                {f.map((v, i) => (
                  <td key={datos.columnas[i]} className={numericas[i] ? 'num' : datos.columnas[i] === 'resenia' ? 'wrap' : ''}>
                    {celda(datos.columnas[i], v)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted small">{datos.filas.length} {datos.filas.length === 1 ? 'fila' : 'filas'}</p>
    </>
  );
}

export default function Consultas() {
  const [consultas, setConsultas] = useState(null);
  const [numero, setNumero] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    api.consultas().then(setConsultas).catch((e) => setError(e.message));
  }, []);

  const actual = consultas?.find((c) => c.numero === numero);

  return (
    <section>
      <header className="page-head">
        <div>
          <p className="eyebrow">Análisis</p>
          <h1>Preguntas de negocio</h1>
          <p className="muted">Las 15 preguntas de la Entrega 1, respondidas por la base de datos con el rol <code>vilka_reportes</code>.</p>
        </div>
      </header>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {!consultas && !error && <p className="muted">Cargando preguntas…</p>}

      {consultas && (
        <div className="con-numeros" role="group" aria-label="Elegir pregunta">
          {consultas.map((c) => (
            <button key={c.numero} className={`btn btn-sm ${c.numero === numero ? 'btn-primary' : ''}`}
              aria-pressed={c.numero === numero} title={c.pregunta} onClick={() => setNumero(c.numero)}>
              P{c.numero}
            </button>
          ))}
        </div>
      )}

      {actual && (
        <>
          <h2>P{actual.numero}. {actual.pregunta}</h2>
          {actual.nota && <p className="muted small">{actual.nota}</p>}
          <Resultado key={numero} numero={numero} />
          <h3>SQL de la vista <code>{actual.vista}</code></h3>
          <pre className="card con-sql" tabIndex={0} aria-label="Código SQL"><code>{actual.sql}</code></pre>
        </>
      )}
    </section>
  );
}
