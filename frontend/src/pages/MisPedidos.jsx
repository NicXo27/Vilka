import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { formatMoney, formatValue } from '../format.js';
import './MisPedidos.css';

const METODOS = { Tarjeta_Credito: 'Tarjeta de crédito', Tarjeta_Debito: 'Tarjeta de débito' };
const PILL = { Aprobado: 'pill-ok', Pendiente: 'pill-warn', Rechazado: 'pill-bad' };
const fecha = (v) => formatValue({ type: 'datetime' }, v);

function FormReembolso({ pedido, ocupado, onEnviar, onCancelar }) {
  const [monto, setMonto] = useState(String(pedido.montoTotal));
  return (
    <form className="ped-form" onSubmit={(e) => { e.preventDefault(); onEnviar({ monto }); }}>
      <label>
        <span className="ped-label">Monto a devolver (máximo {formatMoney(pedido.montoTotal)})</span>
        <input type="number" min="0.01" max={pedido.montoTotal} step="0.01" required autoFocus
          value={monto} onChange={(e) => setMonto(e.target.value)} disabled={ocupado} />
      </label>
      <p className="muted small">Solo se permite un reembolso por pedido y no se puede deshacer.</p>
      <div className="ped-acciones">
        <button className="btn btn-primary btn-sm" disabled={ocupado}>Confirmar reembolso</button>
        <button type="button" className="btn btn-sm" onClick={onCancelar} disabled={ocupado}>Cancelar</button>
      </div>
    </form>
  );
}

function FormCalificacion({ pedido, ocupado, onEnviar, onCancelar }) {
  const [puntaje, setPuntaje] = useState(null);
  const [comentario, setComentario] = useState('');
  return (
    <form className="ped-form" onSubmit={(e) => { e.preventDefault(); onEnviar({ puntaje, comentario }); }}>
      <fieldset disabled={ocupado}>
        <legend className="ped-label">¿Cómo fue la asesoría de {pedido.vendedor}?</legend>
        <div className="ped-puntajes">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n}>
              <input type="radio" name={`puntaje-${pedido.idPedido}`} required checked={puntaje === n}
                onChange={() => setPuntaje(n)} /> {n} <span className="stars" aria-hidden="true">★</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label>
        <span className="ped-label">Comentario (opcional)</span>
        <textarea rows={2} value={comentario} onChange={(e) => setComentario(e.target.value)} disabled={ocupado} />
      </label>
      <div className="ped-acciones">
        <button className="btn btn-primary btn-sm" disabled={ocupado}>Enviar calificación</button>
        <button type="button" className="btn btn-sm" onClick={onCancelar} disabled={ocupado}>Cancelar</button>
      </div>
    </form>
  );
}

function Pedido({ p, abierto, ocupado, error, onAbrir, onReembolso, onCalificar }) {
  const aprobado = p.estadoPago === 'Aprobado';
  const reembolsado = p.montoDevuelto != null;
  const puedeReembolso = aprobado && !reembolsado && Number(p.montoTotal) > 0;
  const puedeCalificar = aprobado && p.idVendedor != null && p.puntaje == null;

  return (
    <article className="card pad" aria-labelledby={`pedido-${p.idPedido}`}>
      <div className="ped-cabeza">
        <div>
          <h2 id={`pedido-${p.idPedido}`}>Pedido #{p.idPedido}</h2>
          <p className="muted small">
            {fecha(p.fechaPedido)} · {METODOS[p.metodoPago] || p.metodoPago || 'Sin pago'} ·{' '}
            {p.idVendedor != null ? `Asesor: ${p.vendedor}` : 'Compra autónoma'}
          </p>
        </div>
        <span className={`pill ${PILL[p.estadoPago] || 'pill-muted'}`}>Pago {(p.estadoPago || 'sin registrar').toLowerCase()}</span>
      </div>

      <div className="table-wrap">
        <table>
          <thead><tr><th>Prenda</th><th className="num">Cantidad</th><th className="num">Subtotal</th></tr></thead>
          <tbody>
            {p.lineas.map((l) => (
              <tr key={l.idDetalle}>
                <td><Link to={`/producto/${l.idPrenda}`}>{l.nombre}</Link> ({l.color}, {l.talla})</td>
                <td className="num">{l.cantidad}</td>
                <td className="num">{formatMoney(l.subtotal)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><th colSpan={2}>Total</th><th className="num">{formatMoney(p.montoTotal)}</th></tr></tfoot>
        </table>
      </div>

      {reembolsado && (
        <p className="small">
          <span className="pill pill-muted">Reembolso {Number(p.montoDevuelto) === Number(p.montoTotal) ? 'total' : 'parcial'}</span>{' '}
          {formatMoney(p.montoDevuelto)} · {fecha(p.fechaReembolso)}
        </p>
      )}
      {p.puntaje != null && (
        <p className="small">
          <span className="stars" role="img" aria-label={`Calificaste la asesoría con ${p.puntaje} de 5`}>
            {'★'.repeat(p.puntaje)}<span className="muted">{'★'.repeat(5 - p.puntaje)}</span>
          </span>{' '}
          {p.comentario}
        </p>
      )}

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {abierto === 'reembolso' && puedeReembolso && (
        <FormReembolso pedido={p} ocupado={ocupado} onEnviar={onReembolso} onCancelar={() => onAbrir(null)} />
      )}
      {abierto === 'calificacion' && puedeCalificar && (
        <FormCalificacion pedido={p} ocupado={ocupado} onEnviar={onCalificar} onCancelar={() => onAbrir(null)} />
      )}
      {!abierto && (puedeReembolso || puedeCalificar) && (
        <div className="ped-acciones">
          {puedeCalificar && <button className="btn btn-sm" disabled={ocupado} onClick={() => onAbrir('calificacion')}>Calificar al vendedor</button>}
          {puedeReembolso && <button className="btn btn-sm" disabled={ocupado} onClick={() => onAbrir('reembolso')}>Pedir reembolso</button>}
        </div>
      )}
    </article>
  );
}

export default function MisPedidos({ usuario }) {
  const id = usuario.idUsuario;
  const [pedidos, setPedidos] = useState(null);
  const [error, setError] = useState('');
  const [abierto, setAbierto] = useState(null);        // { idPedido, form }
  const [errorPedido, setErrorPedido] = useState(null); // { idPedido, texto }
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState('');

  function cargar() {
    setError('');
    return api.misPedidos(id).then(setPedidos).catch((e) => setError(e.message));
  }
  useEffect(() => { cargar(); }, [id]);

  async function enviar(idPedido, accion, mensaje) {
    if (ocupado) return;
    setOcupado(true);
    setAviso('');
    setErrorPedido(null);
    try {
      await accion();
      setAbierto(null);
      setAviso(mensaje);
    } catch (e) {
      setErrorPedido({ idPedido, texto: e.message });
    }
    await cargar();
    setOcupado(false);
  }

  return (
    <section>
      <header className="page-head">
        <div>
          <p className="eyebrow">Tienda</p>
          <h1>Mis pedidos</h1>
          <p className="muted">Consulta tus compras, pide un reembolso o califica la asesoría que recibiste.</p>
        </div>
      </header>

      <div role="status">{aviso && <div className="alert ped-ok">{aviso}</div>}</div>
      {error && (
        <div className="alert alert-error" role="alert">
          {error} <button className="btn btn-sm" onClick={cargar}>Reintentar</button>
        </div>
      )}
      {!pedidos && !error && <p className="muted">Cargando pedidos…</p>}
      {pedidos?.length === 0 && (
        <div className="card empty">
          <p>Todavía no has hecho compras.</p>
          <Link to="/" className="btn btn-primary ped-enlace">Ver productos</Link>
        </div>
      )}

      {(pedidos || []).map((p) => (
        <Pedido key={p.idPedido} p={p} ocupado={ocupado}
          abierto={abierto?.idPedido === p.idPedido ? abierto.form : null}
          error={errorPedido?.idPedido === p.idPedido ? errorPedido.texto : null}
          onAbrir={(form) => { setErrorPedido(null); setAbierto(form && { idPedido: p.idPedido, form }); }}
          onReembolso={({ monto }) => enviar(p.idPedido,
            () => api.pedirReembolso(p.idPedido, { idCliente: id, monto: Number(monto) }),
            `Reembolso del pedido #${p.idPedido} registrado.`)}
          onCalificar={(datos) => enviar(p.idPedido,
            () => api.calificarVendedor(p.idPedido, { idCliente: id, ...datos }),
            `Gracias: tu calificación del pedido #${p.idPedido} ya cuenta en la reputación de ${p.vendedor}.`)} />
      ))}
    </section>
  );
}
