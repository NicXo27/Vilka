import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatMoney, formatValue } from '../format.js';
import './PanelVendedor.css';

const fecha = (v) => formatValue({ type: 'datetime' }, v);
const dia = (v) => formatValue({ type: 'date' }, v);
const PILL = {
  Aprobado: 'pill-ok', Pendiente: 'pill-warn', Rechazado: 'pill-bad',
  Vigente: 'pill-ok', Programada: 'pill-warn', Terminada: 'pill-muted',
};

function Ventas({ ventas }) {
  if (!ventas.length) return <div className="card empty">Todavía no has asesorado ventas.</div>;
  return (
    <div className="card table-wrap">
      <table>
        <thead>
          <tr>
            <th>Pedido</th><th>Fecha</th><th>Cliente</th><th>Prendas</th><th>Pago</th>
            <th className="num">Total</th><th className="num">Devuelto</th><th className="num">%</th><th className="num">Comisión</th>
          </tr>
        </thead>
        <tbody>
          {ventas.map((v) => (
            <tr key={v.idPedido}>
              <td>#{v.idPedido}</td>
              <td>{fecha(v.fechaPedido)}</td>
              <td>{v.cliente}</td>
              <td className="wrap">{v.prendas}</td>
              <td><span className={`pill ${PILL[v.estadoPago] || 'pill-muted'}`}>{v.estadoPago}</span></td>
              <td className="num">{formatMoney(v.montoTotal)}</td>
              <td className="num">{formatMoney(v.montoDevuelto)}</td>
              <td className="num">{Number(v.porcentajeComision)}</td>
              <td className="num">{formatMoney(v.comision)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Calificaciones({ calificaciones }) {
  if (!calificaciones.length) return <div className="card empty">Todavía no tienes calificaciones.</div>;
  return calificaciones.map((c) => (
    <article key={c.idCalificacion} className="card pad">
      <span className="stars" role="img" aria-label={`${c.puntaje} de 5`}>
        {'★'.repeat(c.puntaje)}<span className="muted">{'★'.repeat(5 - c.puntaje)}</span>
      </span>{' '}
      <strong>{c.cliente}</strong>
      <span className="muted small"> · Pedido #{c.idPedido} · {fecha(c.fechaPedido)}</span>
      <p className="pv-comentario">{c.comentario || <span className="muted">Sin comentario</span>}</p>
    </article>
  ));
}

function FormOferta({ oferta, prendas, ocupado, onGuardar, onCancelar }) {
  const [v, setV] = useState({
    fechaInicio: oferta?.fechaInicio ?? '',
    fechaFin: oferta?.fechaFin ?? '',
    descuento: oferta ? String(Number(oferta.descuento)) : '',
    prendas: oferta?.prendas ?? [],
  });
  const set = (k) => (e) => setV((p) => ({ ...p, [k]: e.target.value }));
  const alternar = (id) => setV((p) => ({
    ...p, prendas: p.prendas.includes(id) ? p.prendas.filter((x) => x !== id) : [...p.prendas, id],
  }));

  return (
    <form className="card pad" onSubmit={(e) => { e.preventDefault(); onGuardar({ ...v, descuento: Number(v.descuento) }); }}>
      <h2>{oferta ? `Editar oferta #${oferta.idOferta}` : 'Nueva oferta'}</h2>
      <fieldset className="pv-campos" disabled={ocupado}>
        <label>Inicio<input type="date" required value={v.fechaInicio} onChange={set('fechaInicio')} /></label>
        <label>Fin<input type="date" required value={v.fechaFin} onChange={set('fechaFin')} /></label>
        <label>Descuento (%)<input type="number" required min="1" max="100" step="0.01" value={v.descuento} onChange={set('descuento')} /></label>
      </fieldset>
      <fieldset className="pv-prendas" disabled={ocupado}>
        <legend>Prendas en oferta</legend>
        {prendas.map((p) => (
          <label key={p.idPrenda}>
            <input type="checkbox" checked={v.prendas.includes(p.idPrenda)} onChange={() => alternar(p.idPrenda)} />{' '}
            {p.nombre} ({p.color}, {p.talla}) · {formatMoney(p.precio)}
          </label>
        ))}
      </fieldset>
      <p className="muted small">Los cambios no alteran las ventas ya hechas. Para terminar una oferta, adelanta su fecha de fin.</p>
      <div className="head-actions">
        <button className="btn btn-primary" disabled={ocupado || !v.prendas.length}>Guardar oferta</button>
        <button type="button" className="btn" disabled={ocupado} onClick={onCancelar}>Cancelar</button>
      </div>
    </form>
  );
}

function Ofertas({ ofertas, prendas, activo, ocupado, editando, onEditar, onGuardar, onEliminar }) {
  const nombre = (id) => {
    const p = prendas.find((x) => x.idPrenda === id);
    return p ? `${p.nombre} (${p.color}, ${p.talla})` : `#${id}`;
  };
  if (editando) {
    return (
      <FormOferta oferta={editando === 'nueva' ? null : editando} prendas={prendas} ocupado={ocupado}
        onGuardar={onGuardar} onCancelar={() => onEditar(null)} />
    );
  }
  return (
    <>
      {activo && <button className="btn btn-primary pv-nueva" onClick={() => onEditar('nueva')}>+ Nueva oferta</button>}
      {!ofertas.length && <div className="card empty">No tienes ofertas.</div>}
      {ofertas.map((o) => (
        <article key={o.idOferta} className="card pad">
          <div className="pv-oferta">
            <div>
              <strong>Oferta #{o.idOferta}: −{Number(o.descuento)} %</strong>{' '}
              <span className={`pill ${PILL[o.estado]}`}>{o.estado}</span>
              <p className="muted small">{dia(o.fechaInicio)} a {dia(o.fechaFin)}{o.usada ? ' · Ya usada en ventas' : ''}</p>
            </div>
            {activo && (
              <div className="head-actions">
                <button className="btn btn-sm" disabled={ocupado} onClick={() => onEditar(o)}>Editar</button>
                {!o.usada && <button className="btn btn-sm btn-danger" disabled={ocupado} onClick={() => onEliminar(o)}>Eliminar</button>}
              </div>
            )}
          </div>
          <p className="small pv-comentario">{o.prendas.map(nombre).join(', ') || 'Sin prendas'}</p>
        </article>
      ))}
    </>
  );
}

const TABS = { ventas: 'Ventas y comisiones', ofertas: 'Mis ofertas', calificaciones: 'Calificaciones' };

export default function PanelVendedor({ usuario }) {
  const id = usuario.idUsuario;
  const [d, setD] = useState(null);
  const [tab, setTab] = useState('ventas');
  const [editando, setEditando] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  async function cargar() {
    const [resumen, ventas, calificaciones, ofertas, prendas] = await Promise.all(
      ['resumen', 'ventas', 'calificaciones', 'ofertas', 'prendas'].map((r) => api.panelVendedor(id, r)),
    );
    setD({ resumen, ventas, calificaciones, ofertas, prendas });
  }
  const reintentar = () => { setError(''); cargar().catch((e) => setError(e.message)); };
  useEffect(reintentar, [id]);

  async function ejecutar(accion, mensaje) {
    setOcupado(true);
    setError('');
    setAviso('');
    try {
      await accion();
      setEditando(null);
      setAviso(mensaje);
      await cargar();
    } catch (e) {
      setError(e.message);
    } finally {
      setOcupado(false);
    }
  }

  const guardar = (datos) => ejecutar(
    () => (editando === 'nueva' ? api.crearOferta(id, datos) : api.cambiarOferta(id, editando.idOferta, datos)),
    'Oferta guardada.',
  );
  const eliminar = (o) => {
    if (confirm(`¿Eliminar la oferta #${o.idOferta}?`)) {
      ejecutar(() => api.eliminarOferta(id, o.idOferta), `Oferta #${o.idOferta} eliminada.`);
    }
  };

  return (
    <section>
      <header className="page-head">
        <div>
          <p className="eyebrow">Vendedor</p>
          <h1>Mi panel</h1>
          <p className="muted">Tus ventas asesoradas, comisiones, ofertas y calificaciones.</p>
        </div>
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          {error} {!d && <button className="btn btn-sm" onClick={reintentar}>Reintentar</button>}
        </div>
      )}
      <div role="status">{aviso && <div className="alert pv-ok">{aviso}</div>}</div>
      {!d && !error && <p className="muted">Cargando panel…</p>}

      {d && (
        <>
          {!d.resumen.activo && (
            <div className="alert alert-info">Tu cuenta está inactiva: puedes consultar tu historial, pero no asesorar ventas ni cambiar ofertas.</div>
          )}
          <dl className="pv-kpis">
            <div className="card"><dt>Comisión del trimestre</dt><dd>{formatMoney(d.resumen.comisionTrimestre)}</dd></div>
            <div className="card"><dt>Comisión acumulada</dt><dd>{formatMoney(d.resumen.comisiones)}</dd></div>
            <div className="card"><dt>Ventas pagadas</dt><dd>{d.resumen.ventas}</dd></div>
            <div className="card">
              <dt>Reputación ({d.resumen.totalCalificaciones})</dt>
              <dd>{Number(d.resumen.totalCalificaciones) ? `${Number(d.resumen.reputacion).toFixed(2)} ★` : '—'}</dd>
            </div>
            <div className="card"><dt>Comisión por venta</dt><dd>{Number(d.resumen.porcentajeComision)} %</dd></div>
          </dl>

          <div className="tabs" role="group" aria-label="Secciones del panel">
            {Object.entries(TABS).map(([k, t]) => (
              <button key={k} className={`tab ${tab === k ? 'active' : ''}`} aria-pressed={tab === k}
                disabled={ocupado} onClick={() => { setTab(k); setEditando(null); setError(''); setAviso(''); }}>{t}</button>
            ))}
          </div>
          {tab === 'ventas' && <Ventas ventas={d.ventas} />}
          {tab === 'calificaciones' && <Calificaciones calificaciones={d.calificaciones} />}
          {tab === 'ofertas' && (
            <Ofertas ofertas={d.ofertas} prendas={d.prendas} activo={d.resumen.activo} ocupado={ocupado}
              editando={editando} onEditar={(o) => { setError(''); setAviso(''); setEditando(o); }}
              onGuardar={guardar} onEliminar={eliminar} />
          )}
        </>
      )}
    </section>
  );
}
