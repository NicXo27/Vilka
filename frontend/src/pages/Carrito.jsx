import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { formatMoney, formatValue } from '../format.js';
import './Carrito.css';

const METODOS = { Tarjeta_Credito: 'Tarjeta de crédito', Tarjeta_Debito: 'Tarjeta de débito' };

function Foto({ item }) {
  const [ok, setOk] = useState(Boolean(item.urlImagen));
  return ok
    ? <img className="car-foto" src={item.urlImagen} alt="" onError={() => setOk(false)} />
    : <span className="car-foto car-foto-vacia" aria-hidden="true">{item.nombre.charAt(0)}</span>;
}

function Item({ item, ocupado, onCantidad, onQuitar }) {
  const nombre = `${item.nombre} ${item.color}, talla ${item.talla}`;
  const excede = item.cantidad > item.stock;
  return (
    <li className="car-item">
      <Foto item={item} />
      <div className="car-info">
        <Link to={`/producto/${item.idPrenda}`} className="car-nombre">{item.nombre}</Link>
        <span className="muted small">{item.color} · Talla {item.talla}</span>
        <span className="small">
          {formatMoney(item.precio)} c/u
          {item.descuento ? <span className="car-oferta"> −{Number(item.descuento)}%</span> : null}
        </span>
        {excede && (
          <span className="small low-stock">
            {item.stock === 0 ? 'Agotada: quítala para poder pagar' : `Solo quedan ${item.stock}: baja la cantidad`}
          </span>
        )}
      </div>
      <div className="car-cantidad" role="group" aria-label={`Cantidad de ${nombre}`}>
        <button className="btn btn-sm" aria-label={`Quitar una unidad de ${nombre}`}
          disabled={ocupado || item.cantidad <= 1 || item.stock === 0}
          onClick={() => onCantidad(item, Math.min(item.cantidad - 1, item.stock))}>−</button>
        <span aria-live="polite">{item.cantidad}</span>
        <button className="btn btn-sm" aria-label={`Agregar una unidad de ${nombre}`}
          disabled={ocupado || item.cantidad >= item.stock}
          onClick={() => onCantidad(item, item.cantidad + 1)}>+</button>
      </div>
      <strong className="car-subtotal">{formatMoney(item.subtotal)}</strong>
      <button className="btn btn-sm btn-danger" disabled={ocupado}
        aria-label={`Quitar ${nombre} del carrito`} onClick={() => onQuitar(item)}>Quitar</button>
    </li>
  );
}

function Confirmacion({ pedido, asesor }) {
  const titulo = useRef(null);
  useEffect(() => { titulo.current?.focus(); }, []);
  return (
    <section className="card pad car-confirmacion">
      <p className="eyebrow">Compra realizada</p>
      <h1 ref={titulo} tabIndex={-1}>Pedido #{pedido.idPedido}</h1>
      <p className="muted">
        {formatValue({ type: 'datetime' }, pedido.fechaPedido)} · {METODOS[pedido.metodoPago]} ·{' '}
        {asesor ? `Con la asesoría de ${asesor}` : 'Compra autónoma'}
      </p>
      <p>Pago: <span className="pill pill-ok">{pedido.estadoPago}</span></p>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Prenda</th><th className="num">Cantidad</th><th className="num">Subtotal</th></tr></thead>
          <tbody>
            {pedido.lineas.map((l) => (
              <tr key={l.idDetalle}>
                <td>{l.nombre} ({l.color}, {l.talla})</td>
                <td className="num">{l.cantidad}</td>
                <td className="num">{formatMoney(l.subtotal)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><th colSpan={2}>Total</th><th className="num">{formatMoney(pedido.montoTotal)}</th></tr></tfoot>
        </table>
      </div>
      <p className="muted small">
        La base de datos calculó el total (RN-09), descontó el stock (RN-05) y vació tu carrito (RN-16) en una sola transacción.
      </p>
      <Link to="/" className="btn btn-primary car-enlace">Seguir comprando</Link>{' '}
      <Link to="/pedidos" className="btn car-enlace">Ver mis pedidos</Link>
    </section>
  );
}

export default function Carrito({ usuario }) {
  const id = usuario.idUsuario;
  const [carrito, setCarrito] = useState(null);       // { direccionEnvio, items, total }
  const [vendedores, setVendedores] = useState([]);
  const [asesorFallo, setAsesorFallo] = useState(false);
  const [metodo, setMetodo] = useState('Tarjeta_Credito');
  const [idVendedor, setIdVendedor] = useState('');   // '' = compra autónoma
  const [ocupado, setOcupado] = useState(false);
  const [pagando, setPagando] = useState(false);
  const [error, setError] = useState('');
  const [pedido, setPedido] = useState(null);

  function cargar() {
    setError('');
    return api.carritoDetalle(id).then(setCarrito).catch((e) => setError(e.message));
  }

  useEffect(() => {
    cargar();
    api.vendedoresPublicos().then(setVendedores).catch(() => setAsesorFallo(true));
  }, [id]);

  async function cambiar(accion) {
    setOcupado(true);
    setError('');
    try {
      setCarrito(await accion());
    } catch (e) {
      // El stock o el carrito pudieron cambiar: se muestra el estado real
      await cargar();
      setError(e.message);
    } finally {
      setOcupado(false);
    }
  }

  async function pagar(e) {
    e.preventDefault();
    if (ocupado) return;
    setOcupado(true);
    setPagando(true);
    setError('');
    try {
      setPedido(await api.realizarPedido({
        idCliente: id,
        metodoPago: metodo,
        idVendedor: idVendedor ? Number(idVendedor) : null,
        totalEsperado: carrito.total,
      }));
    } catch (err) {
      await cargar();
      setError(err.message);
    } finally {
      setOcupado(false);
      setPagando(false);
    }
  }

  if (pedido) {
    const asesor = vendedores.find((v) => v.idVendedor === pedido.idVendedor)?.nombre;
    return <Confirmacion pedido={pedido} asesor={asesor} />;
  }

  const items = carrito?.items || [];
  const unidades = items.reduce((s, i) => s + i.cantidad, 0);
  const sinStock = items.some((i) => i.cantidad > i.stock);

  return (
    <section>
      <header className="page-head">
        <div>
          <p className="eyebrow">Tienda</p>
          <h1>Carrito y pago</h1>
          <p className="muted">El total ya incluye la mejor oferta vigente de cada prenda.</p>
        </div>
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
          {!carrito && <button className="btn btn-sm" onClick={cargar}>Reintentar</button>}
        </div>
      )}
      {!carrito && !error && <p className="muted">Cargando carrito…</p>}

      {carrito && items.length === 0 && (
        <div className="card empty">
          <p>Tu carrito está vacío.</p>
          <Link to="/" className="btn btn-primary car-enlace">Ver productos</Link>
        </div>
      )}

      {items.length > 0 && (
        <div className="car-grid">
          <ul className="card car-lista">
            {items.map((i) => (
              <Item key={i.idItem} item={i} ocupado={ocupado}
                onCantidad={(it, n) => cambiar(() => api.cambiarCantidad(id, it.idItem, n))}
                onQuitar={(it) => cambiar(() => api.quitarDelCarrito(id, it.idItem))} />
            ))}
          </ul>

          <form className="card pad car-pago" onSubmit={pagar}>
            <h2>Pago</h2>
            <div>
              <span className="car-label">Envío a</span>
              <span>{carrito.direccionEnvio}</span>
            </div>

            <fieldset>
              <legend className="car-label">Método de pago</legend>
              {Object.entries(METODOS).map(([k, label]) => (
                <label key={k} className="car-radio">
                  <input type="radio" name="metodo" value={k} checked={metodo === k}
                    onChange={() => setMetodo(k)} disabled={ocupado} /> {label}
                </label>
              ))}
            </fieldset>

            <label>
              <span className="car-label">Asesor</span>
              <select value={idVendedor} onChange={(e) => setIdVendedor(e.target.value)} disabled={ocupado}>
                <option value="">Sin asesor (compra autónoma)</option>
                {vendedores.map((v) => (
                  <option key={v.idVendedor} value={v.idVendedor}>
                    {v.nombre} · {Number(v.totalCalificaciones) ? `${Number(v.reputacion).toFixed(1)} ★` : 'sin calificaciones'}
                  </option>
                ))}
              </select>
              {asesorFallo && <span className="small low-stock">No se pudieron cargar los asesores.</span>}
            </label>

            <div className="car-total">
              <span>Total ({unidades} {unidades === 1 ? 'unidad' : 'unidades'})</span>
              <strong>{formatMoney(carrito.total)}</strong>
            </div>
            <button type="submit" className="btn btn-primary" disabled={ocupado || sinStock}>
              {pagando ? 'Procesando…' : 'Confirmar y pagar'}
            </button>
            {sinStock && <p className="small low-stock">Ajusta las prendas sin stock suficiente antes de pagar.</p>}
            <p className="muted small">Pago simulado: no se piden ni se guardan datos de la tarjeta.</p>
          </form>
        </div>
      )}
    </section>
  );
}
