import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { TABLES, dependenciesOf, refLabel, pkOf } from '../schema.js';
import { api } from '../api.js';
import { formatValue } from '../format.js';
import Modal from '../components/Modal.jsx';
import RecordForm from '../components/RecordForm.jsx';
import { useToast } from '../components/Toast.jsx';

function Cell({ f, row, ctx }) {
  const v = row[f.name];
  if (f.type === 'fk') return v == null ? <span className="muted">—</span> : <span><span className="muted">#{v}</span> {refLabel(f.ref, v, ctx)}</span>;
  if (f.type === 'bool') return <span className={`pill ${v ? 'pill-ok' : 'pill-muted'}`}>{v ? 'Sí' : 'No'}</span>;
  if (f.stars) return <span className="stars" aria-label={`${v} de 5`}>{'★'.repeat(v || 0)}<span className="muted">{'★'.repeat(Math.max(0, 5 - (v || 0)))}</span></span>;
  if (f.badge) {
    const cls = { Aprobado: 'pill-ok', Pendiente: 'pill-warn', Rechazado: 'pill-bad' }[v] || 'pill-muted';
    return <span className={`pill ${cls}`}>{v}</span>;
  }
  if (f.name === 'stock') return <span className={v <= 5 ? 'low-stock' : ''}>{v}</span>;
  return formatValue(f, v);
}

export default function TablePage() {
  const { key } = useParams();
  const t = TABLES[key];
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [ctx, setCtx] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState(null);
  const [editing, setEditing] = useState(null); // null | 'new' | row
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async () => {
    if (!t) return;
    setLoading(true);
    setLoadError(null);
    try {
      const deps = dependenciesOf(key);
      const [main, ...rest] = await Promise.all([api.list(key), ...deps.map((d) => api.list(d))]);
      const c = { [key]: main };
      deps.forEach((d, i) => { c[d] = rest[i]; });
      setRows(main || []);
      setCtx(c);
    } catch (e) {
      setLoadError(e.message);
    } finally {
      setLoading(false);
    }
  }, [key, t]);

  useEffect(() => { setQuery(''); setSort(null); setEditing(null); load(); }, [load]);

  const columns = t ? t.fields.filter((f) => !f.hidden) : [];

  const shown = useMemo(() => {
    if (!t) return [];
    const q = query.trim().toLowerCase();
    let out = rows;
    if (q) {
      out = rows.filter((r) => columns.some((f) => {
        const txt = f.type === 'fk' ? `${r[f.name]} ${refLabel(f.ref, r[f.name], ctx)}` : formatValue(f, r[f.name]);
        return String(txt).toLowerCase().includes(q);
      }));
    }
    if (sort) {
      const { name, dir } = sort;
      out = [...out].sort((a, b) => {
        const x = a[name], y = b[name];
        if (x == null) return 1;
        if (y == null) return -1;
        return (x > y ? 1 : x < y ? -1 : 0) * dir;
      });
    }
    return out;
  }, [rows, query, sort, ctx, t]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!t) return <Navigate to="/" replace />;

  async function handleSave(data) {
    if (editing === 'new') {
      await api.create(key, data);
      toast(`Se creó ${t.singular} correctamente`);
    } else {
      await api.update(key, editing, data);
      toast('Cambios guardados');
    }
    setEditing(null);
    load();
  }

  async function handleDelete() {
    try {
      await api.remove(key, deleting);
      toast(`Se eliminó ${t.singular}`);
      setDeleting(null);
      load();
    } catch (e) {
      toast(e.message, 'error');
      setDeleting(null);
    }
  }

  const toggleSort = (name) =>
    setSort((s) => (s?.name === name ? (s.dir === 1 ? { name, dir: -1 } : null) : { name, dir: 1 }));

  return (
    <section>
      <header className="page-head">
        <div>
          <p className="eyebrow">{t.group}</p>
          <h1>{t.label}</h1>
          {t.description && <p className="muted">{t.description}</p>}
        </div>
        <div className="head-actions">
          <input className="search" type="search" placeholder="Buscar…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label={`Buscar en ${t.label}`} />
          <button className="btn" onClick={load} title="Recargar">↻</button>
          <button className="btn btn-primary" onClick={() => setEditing('new')}>+ Nuevo</button>
        </div>
      </header>

      {loadError && (
        <div className="alert alert-error">
          <strong>No se pudieron cargar los datos.</strong> {loadError}
          <button className="btn btn-sm" onClick={load}>Reintentar</button>
        </div>
      )}

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              {columns.map((f) => (
                <th key={f.name} className={f.type === 'int' || f.type === 'decimal' ? 'num' : ''}>
                  <button className="th-btn" onClick={() => toggleSort(f.name)}>
                    {f.label}
                    <span className="sort">{sort?.name === f.name ? (sort.dir === 1 ? '▲' : '▼') : ''}</span>
                  </button>
                </th>
              ))}
              <th className="actions-col"><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={columns.length + 1} className="empty">Cargando…</td></tr>
            )}
            {!loading && !shown.length && (
              <tr><td colSpan={columns.length + 1} className="empty">{query ? 'Sin resultados para la búsqueda' : 'No hay registros todavía'}</td></tr>
            )}
            {!loading && shown.map((r) => (
              <tr key={pkOf(t, r).join('-')}>
                {columns.map((f) => (
                  <td key={f.name} className={`${f.type === 'int' || f.type === 'decimal' ? 'num' : ''} ${f.type === 'textarea' ? 'wrap' : ''}`}>
                    <Cell f={f} row={r} ctx={ctx} />
                  </td>
                ))}
                <td className="actions-col">
                  {!t.junction && <button className="btn btn-sm" onClick={() => setEditing(r)}>Editar</button>}
                  <button className="btn btn-sm btn-danger" onClick={() => setDeleting(r)}>Eliminar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted small">{shown.length} de {rows.length} registros</p>

      {editing && (
        <Modal title={editing === 'new' ? `Agregar ${t.singular}` : `Editar ${t.singular}`} onClose={() => setEditing(null)}>
          <RecordForm
            tableKey={key}
            row={editing === 'new' ? null : editing}
            ctx={ctx}
            onSubmit={handleSave}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}

      {deleting && (
        <Modal title={`Eliminar ${t.singular}`} onClose={() => setDeleting(null)} width={440}>
          <p>
            ¿Seguro que quieres eliminar {t.singular} con clave <strong>{pkOf(t, deleting).join(' / ')}</strong>?
          </p>
          <p className="muted small">
            Según las llaves foráneas, se pueden borrar en cascada registros relacionados, o la base de datos puede impedirlo (RESTRICT).
          </p>
          <div className="form-actions">
            <button className="btn" onClick={() => setDeleting(null)}>Cancelar</button>
            <button className="btn btn-danger-solid" onClick={handleDelete}>Eliminar</button>
          </div>
        </Modal>
      )}
    </section>
  );
}
