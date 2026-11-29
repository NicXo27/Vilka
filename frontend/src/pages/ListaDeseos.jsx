import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { formatMoney } from '../format.js';
import './Cuenta.css';

function Foto({ p }) {
  const [ok, setOk] = useState(Boolean(p.urlImagen));
  return ok
    ? <img className="cta-foto" src={p.urlImagen} alt="" onError={() => setOk(false)} />
    : <span className="cta-foto cta-foto-vacia" aria-hidden="true">{p.nombre.charAt(0)}</span>;
}

export default function ListaDeseos({ usuario }) {
  const id = usuario.idUsuario;
  const [prendas, setPrendas] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  async function cargar() {
    // Mismos precios y ofertas que la vitrina
    const [deseos, productos] = await Promise.all([api.deseos(id), api.productos()]);
    setPrendas(productos.filter((p) => deseos.includes(p.idPrenda)));
  }
  const reintentar = () => { setError(''); cargar().catch((e) => setError(e.message)); };
  useEffect(reintentar, [id]);

  async function ejecutar(accion, mensaje) {
    setOcupado(true);
    setError('');
    setAviso('');
    try {
      await accion();
      setAviso(mensaje);
    } catch (e) {
      setError(e.message);
    }
    await cargar().catch(() => {});
    setOcupado(false);
  }

  return (
    <section>
      <header className="page-head">
        <div>
          <p className="eyebrow">Tienda</p>
          <h1>Lista de deseos</h1>
          <p className="muted">Las prendas que guardaste. Puedes agregar más desde la ficha de cada producto.</p>
        </div>
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          {error} {!prendas && <button className="btn btn-sm" onClick={reintentar}>Reintentar</button>}
        </div>
      )}
      <div role="status">{aviso && <div className="alert cta-ok">{aviso}</div>}</div>
      {!prendas && !error && <p className="muted">Cargando lista…</p>}
      {prendas?.length === 0 && (
        <div className="card empty">
          <p>Tu lista de deseos está vacía.</p>
          <Link to="/" className="btn btn-primary cta-enlace">Ver productos</Link>
        </div>
      )}

      {prendas?.length > 0 && (
        <ul className="card cta-lista">
          {prendas.map((p) => {
            const nombre = `${p.nombre} (${p.color}, ${p.talla})`;
            return (
              <li key={p.idPrenda}>
                <Foto p={p} />
                <div className="cta-texto">
                  <Link to={`/producto/${p.idPrenda}`}>{p.nombre}</Link>
                  <p className="muted small">{p.color} · Talla {p.talla}</p>
                  <p>
                    <strong>{formatMoney(p.precioFinal)}</strong>{' '}
                    {p.descuento ? <><s className="muted small">{formatMoney(p.precio)}</s> <span className="pill pill-warn">−{Number(p.descuento)} %</span></> : null}
                    {!p.disponible && <span className="pill pill-bad">Agotada</span>}
                  </p>
                </div>
                <div className="head-actions">
                  <button className="btn btn-sm btn-primary" disabled={ocupado || !p.disponible} aria-label={`Agregar ${nombre} al carrito`}
                    onClick={() => ejecutar(() => api.agregarAlCarrito(id, p.idPrenda, 1), `${nombre} se agregó al carrito.`)}>
                    Agregar al carrito
                  </button>
                  <button className="btn btn-sm btn-danger" disabled={ocupado} aria-label={`Quitar ${nombre} de la lista`}
                    onClick={() => ejecutar(() => api.quitarDeseo(id, p.idPrenda), `${nombre} se quitó de la lista.`)}>
                    Quitar
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
