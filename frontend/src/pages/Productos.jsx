import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, USE_MOCK } from '../api.js';
import { formatMoney } from '../format.js';
import { CREDITOS_IMAGENES, creditoDe } from '../data/creditosImagenes.js';
import './Productos.css';

// Colores de la BD (Prenda.Color) -> tono del recuadro de la tarjeta.
// La foto sale de Prenda.URL_Imagen; si no hay URL o no carga (sin internet),
// la tarjeta muestra la silueta de la categoría sobre el color de la prenda.
const COLORES = {
  negro: '#2b2a28', blanco: '#f4f2ee', azul: '#3a5a8c', rojo: '#b23a32', verde: '#4f6b45',
  gris: '#8d8b87', 'café': '#7a5236', cafe: '#7a5236', beige: '#d8c7a8', rosado: '#d99aa5',
  amarillo: '#d9b23a', morado: '#6b4f8c', naranja: '#d77a35',
};
const colorDe = (c) => COLORES[String(c || '').trim().toLowerCase()] || '#b9b3a9';
const esClaro = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 160;
};

// Siluetas sencillas por categoría (viewBox 0 0 64 64)
const SILUETAS = {
  camisetas: 'M22 8l-12 6-6 12 9 4 3-5v31h32V25l3 5 9-4-6-12-12-6c-1 4-5 7-10 7s-9-3-10-7z',
  pantalones: 'M18 6h28l4 52H38l-6-34-6 34H14z',
  chaquetas: 'M23 6l-11 5-6 14v31h16V30l3 26h14l3-26v26h16V25l-6-14-11-5-9 14z',
  calzado: 'M6 40c0-6 2-14 4-18h12c2 6 8 8 16 10l14 4c4 1 6 4 6 8v4H6z',
  accesorios: 'M14 26c0-10 8-16 18-16s18 6 18 16v2H14zM6 30h52v6H6z',
};
const silueta = (cat) => SILUETAS[String(cat || '').trim().toLowerCase()] || SILUETAS.accesorios;

const ORDENES = {
  relevancia: { label: 'Destacados', fn: (a, b) => (b.disponible - a.disponible) || ((b.descuento || 0) - (a.descuento || 0)) || a.idPrenda - b.idPrenda },
  precioAsc: { label: 'Precio: menor a mayor', fn: (a, b) => a.precioFinal - b.precioFinal },
  precioDesc: { label: 'Precio: mayor a menor', fn: (a, b) => b.precioFinal - a.precioFinal },
  calificacion: { label: 'Mejor calificados', fn: (a, b) => (b.calificacion ?? -1) - (a.calificacion ?? -1) || b.totalResenias - a.totalResenias },
  descuento: { label: 'Mayor descuento', fn: (a, b) => (b.descuento || 0) - (a.descuento || 0) },
  nombre: { label: 'Nombre (A–Z)', fn: (a, b) => a.nombre.localeCompare(b.nombre, 'es') },
};

const fechaCorta = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function Estrellas({ valor, total }) {
  if (!total) return <span className="pc-sin-resenas">Sin reseñas</span>;
  const llenas = Math.round(valor);
  return (
    <span className="pc-rating" aria-label={`${valor} de 5 estrellas, ${total} reseña${total === 1 ? '' : 's'}`}>
      <span className="stars" aria-hidden="true">
        {'★'.repeat(llenas)}<span className="muted">{'★'.repeat(5 - llenas)}</span>
      </span>
      <span className="pc-rating-num">{Number(valor).toFixed(1)}</span>
      <span className="muted">({total})</span>
    </span>
  );
}

function TarjetaProducto({ p, usuario, onAgregar, agregando }) {
  const fondo = colorDe(p.color);
  const tinta = esClaro(fondo) ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.85)';
  const pocas = p.disponible && p.stock <= 5;
  const [fotoOk, setFotoOk] = useState(Boolean(p.urlImagen));
  const credito = creditoDe(p.urlImagen);
  const esCliente = usuario?.rol === 'CLIENTE';

  let boton;
  if (!p.disponible) {
    boton = <button className="btn btn-sm pc-btn" disabled>Agotado</button>;
  } else if (!usuario) {
    boton = <Link to="/login" state={{ from: '/' }} className="btn btn-sm pc-btn">Inicia sesión para comprar</Link>;
  } else if (esCliente) {
    boton = (
      <button className="btn btn-sm btn-primary pc-btn" disabled={agregando} onClick={() => onAgregar(p)}>
        {agregando ? 'Agregando…' : 'Agregar al carrito'}
      </button>
    );
  } else {
    boton = <button className="btn btn-sm pc-btn" disabled title="Solo las cuentas de cliente pueden comprar">Solo clientes</button>;
  }

  return (
    <article className={`pc card ${p.disponible ? '' : 'pc-agotado'}`}>
      <div className="pc-media" style={{ background: `linear-gradient(150deg, ${fondo}, ${fondo}dd)` }}>
        <Link to={`/producto/${p.idPrenda}`} className="pc-media-link" tabIndex={-1} aria-hidden="true" />
        {fotoOk ? (
          <img className="pc-foto" src={p.urlImagen} alt={`${p.nombre} ${p.color.toLowerCase()}`} loading="lazy"
            onError={() => setFotoOk(false)} />
        ) : (
          <svg viewBox="0 0 64 64" className="pc-silueta" aria-hidden="true">
            <path d={silueta(p.categoria)} fill={tinta} />
          </svg>
        )}
        {fotoOk && credito && (
          <a className="pc-credito" href={credito.fuente} target="_blank" rel="noreferrer">
            Foto: {credito.autor} / Unsplash
          </a>
        )}
        <div className="pc-badges">
          {p.descuento ? <span className="pc-badge pc-badge-oferta">−{Number(p.descuento)}%</span> : null}
          {!p.disponible && <span className="pc-badge pc-badge-agotado">Agotado</span>}
        </div>
        <span className="pc-id">#{p.idPrenda}</span>
      </div>

      <div className="pc-body">
        <p className="pc-cat">{p.categoria}</p>
        <h3 className="pc-nombre">
          <Link to={`/producto/${p.idPrenda}`} className="pc-link">{p.nombre}</Link>
        </h3>
        <p className="pc-variante">
          <span className="pc-dot" style={{ background: fondo }} aria-hidden="true" />
          {p.color} · Talla {p.talla}
        </p>
        <Estrellas valor={p.calificacion} total={Number(p.totalResenias)} />

        <div className="pc-foot">
          <div className="pc-precios">
            <strong className="pc-precio">{formatMoney(p.precioFinal)}</strong>
            {p.descuento ? <s className="pc-precio-antes">{formatMoney(p.precio)}</s> : null}
          </div>
          <span className={`pc-stock ${!p.disponible ? 'bad' : pocas ? 'warn' : ''}`}>
            {!p.disponible ? 'Sin stock' : pocas ? `¡Quedan ${p.stock}!` : `${p.stock} disponibles`}
          </span>
        </div>
        {p.descuento && p.ofertaHasta ? (
          <p className="pc-oferta-hasta">Oferta hasta el {fechaCorta.format(new Date(`${String(p.ofertaHasta).slice(0, 10)}T00:00:00Z`))}</p>
        ) : null}
        {boton}
      </div>
    </article>
  );
}

const FILTROS_INICIALES = { q: '', categoria: 'todas', talla: 'todas', soloDisponibles: false, soloOferta: false, orden: 'relevancia' };

export default function Productos({ usuario }) {
  const [productos, setProductos] = useState(null);
  const [error, setError] = useState(null);
  const [carrito, setCarrito] = useState(null);       // { idCarrito, unidades }
  const [agregando, setAgregando] = useState(null);   // idPrenda en curso
  const [aviso, setAviso] = useState(null);           // { tipo, texto }
  const navigate = useNavigate();
  const esCliente = usuario?.rol === 'CLIENTE';

  useEffect(() => {
    if (!esCliente) { setCarrito(null); return; }
    api.carrito(usuario.idUsuario).then(setCarrito).catch(() => setCarrito(null));
  }, [esCliente, usuario?.idUsuario]);

  useEffect(() => {
    if (!aviso) return undefined;
    const t = setTimeout(() => setAviso(null), 3500);
    return () => clearTimeout(t);
  }, [aviso]);

  async function agregar(p) {
    if (!usuario) { navigate('/login', { state: { from: '/' } }); return; }
    setAgregando(p.idPrenda);
    try {
      const r = await api.agregarAlCarrito(usuario.idUsuario, p.idPrenda, 1);
      setCarrito(r);
      setAviso({ tipo: 'ok', texto: `${p.nombre} (${p.color}, ${p.talla}) se agregó al carrito.` });
    } catch (e) {
      setAviso({ tipo: 'error', texto: e.message });
    } finally {
      setAgregando(null);
    }
  }
  const [f, setF] = useState(FILTROS_INICIALES);
  const set = (k) => (e) => setF((prev) => ({ ...prev, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e }));

  const cargar = () => {
    setError(null);
    setProductos(null);
    api.productos()
      .then((rows) => setProductos((rows || []).map((r) => ({
        ...r,
        precio: Number(r.precio),
        precioFinal: Number(r.precioFinal),
        stock: Number(r.stock),
        calificacion: r.calificacion == null ? null : Number(r.calificacion),
        totalResenias: Number(r.totalResenias || 0),
        descuento: r.descuento == null ? null : Number(r.descuento),
      }))))
      .catch((e) => setError(e.message));
  };
  useEffect(cargar, []);

  const categorias = useMemo(() => {
    const m = new Map();
    (productos || []).forEach((p) => m.set(p.categoria, (m.get(p.categoria) || 0) + 1));
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], 'es'));
  }, [productos]);

  const tallas = useMemo(() => {
    const orden = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
    const peso = (t) => (orden.includes(t) ? orden.indexOf(t) : isNaN(t) ? 100 : 10 + Number(t));
    return [...new Set((productos || []).map((p) => p.talla))].sort((a, b) => peso(a) - peso(b));
  }, [productos]);

  const visibles = useMemo(() => {
    if (!productos) return [];
    const q = f.q.trim().toLowerCase();
    return productos
      .filter((p) => f.categoria === 'todas' || p.categoria === f.categoria)
      .filter((p) => f.talla === 'todas' || p.talla === f.talla)
      .filter((p) => !f.soloDisponibles || p.disponible)
      .filter((p) => !f.soloOferta || p.descuento)
      .filter((p) => !q || `${p.nombre} ${p.color} ${p.categoria}`.toLowerCase().includes(q))
      .sort(ORDENES[f.orden].fn);
  }, [productos, f]);

  const resumen = useMemo(() => {
    const ps = productos || [];
    return {
      total: ps.length,
      disponibles: ps.filter((p) => p.disponible).length,
      ofertas: ps.filter((p) => p.descuento).length,
    };
  }, [productos]);

  const hayFiltros = JSON.stringify(f) !== JSON.stringify({ ...FILTROS_INICIALES, orden: f.orden });

  return (
    <section className="productos">
      <header className="page-head">
        <div>
          <p className="eyebrow">Tienda</p>
          <h1>Productos</h1>
          <p className="muted">
            Todas las prendas registradas. El precio ya incluye la mejor oferta vigente, la misma que aplica la BD al comprar.
          </p>
        </div>
        {productos && (
          <dl className="prod-resumen">
            <div><dt>Prendas</dt><dd>{resumen.total}</dd></div>
            <div><dt>Con stock</dt><dd>{resumen.disponibles}</dd></div>
            <div><dt>En oferta</dt><dd>{resumen.ofertas}</dd></div>
          </dl>
        )}
      </header>

      {!usuario ? (
        <div className="prod-acceso card">
          <div>
            <strong>¿Quieres comprar?</strong>
            <p className="muted small">Inicia sesión con tu cuenta de cliente o regístrate para agregar prendas al carrito.</p>
          </div>
          <div className="prod-acceso-btns">
            <Link to="/login" state={{ from: '/' }} className="btn btn-primary">Iniciar sesión</Link>
            <Link to="/login" state={{ from: '/', modo: 'registro' }} className="btn">Crear cuenta</Link>
          </div>
        </div>
      ) : (
        <div className="prod-acceso card">
          <div>
            <strong>Hola, {usuario.nombre}</strong>
            <p className="muted small">
              {esCliente
                ? 'Agrega prendas a tu carrito; el stock y los descuentos los valida la base de datos.'
                : `Entraste como ${usuario.rol.toLowerCase()}: puedes ver el catálogo, pero solo los clientes compran.`}
            </p>
          </div>
          {esCliente && (
            <Link to="/carrito" className="prod-carrito" aria-live="polite">
              🛒 <strong>{carrito?.unidades ?? 0}</strong> {Number(carrito?.unidades) === 1 ? 'unidad' : 'unidades'} en el carrito
            </Link>
          )}
        </div>
      )}

      {aviso && (
        <div className={`prod-aviso ${aviso.tipo === 'error' ? 'toast-error' : ''}`} role="status">{aviso.texto}</div>
      )}

      {error && (
        <div className="alert alert-error">
          <strong>No se pudo cargar el catálogo.</strong> {error}
          <button className="btn btn-sm" onClick={cargar}>Reintentar</button>
        </div>
      )}

      <div className="prod-toolbar card">
        <label className="sr-only" htmlFor="prod-q">Buscar</label>
        <input id="prod-q" type="search" className="search prod-search" placeholder="Buscar por nombre, color o categoría…"
          value={f.q} onChange={set('q')} />
        <div className="prod-selects">
          <label>
            <span>Talla</span>
            <select value={f.talla} onChange={set('talla')}>
              <option value="todas">Todas</option>
              {tallas.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <label>
            <span>Ordenar</span>
            <select value={f.orden} onChange={set('orden')}>
              {Object.entries(ORDENES).map(([k, o]) => <option key={k} value={k}>{o.label}</option>)}
            </select>
          </label>
        </div>
        <div className="prod-toggles">
          <label className="prod-check"><input type="checkbox" checked={f.soloDisponibles} onChange={set('soloDisponibles')} /> Solo con stock</label>
          <label className="prod-check"><input type="checkbox" checked={f.soloOferta} onChange={set('soloOferta')} /> Solo en oferta</label>
        </div>
      </div>

      <div className="prod-chips" role="group" aria-label="Filtrar por categoría">
        <button className={`chip ${f.categoria === 'todas' ? 'active' : ''}`} aria-pressed={f.categoria === 'todas'} onClick={() => set('categoria')('todas')}>
          Todas <span>{resumen.total}</span>
        </button>
        {categorias.map(([c, n]) => (
          <button key={c} className={`chip ${f.categoria === c ? 'active' : ''}`} aria-pressed={f.categoria === c} onClick={() => set('categoria')(c)}>
            {c} <span>{n}</span>
          </button>
        ))}
      </div>

      {!productos && !error && (
        <div className="prod-grid" aria-busy="true">
          {Array.from({ length: 8 }).map((_, i) => <div key={i} className="pc card pc-skeleton" />)}
        </div>
      )}

      {productos && (
        <>
          <p className="prod-count muted small" aria-live="polite">
            {visibles.length === productos.length
              ? `Mostrando las ${productos.length} prendas`
              : `${visibles.length} de ${productos.length} prendas`}
            {hayFiltros && <button className="link-btn" onClick={() => setF({ ...FILTROS_INICIALES, orden: f.orden })}>Quitar filtros</button>}
          </p>
          {visibles.length ? (
            <div className="prod-grid">
              {visibles.map((p) => (
                <TarjetaProducto key={p.idPrenda} p={p} usuario={usuario}
                  onAgregar={agregar} agregando={agregando === p.idPrenda} />
              ))}
            </div>
          ) : (
            <div className="card empty">
              Ninguna prenda coincide con estos filtros.{' '}
              <button className="link-btn" onClick={() => setF(FILTROS_INICIALES)}>Quitar filtros</button>
            </div>
          )}
        </>
      )}

      <p className="prod-fuente muted small">
        Datos: {USE_MOCK ? 'simulados en el navegador' : <><code>GET /api/tienda/productos</code> con el rol <code>vilka_app</code></>}.
      </p>
      <details className="prod-creditos small muted">
        <summary>Créditos de las fotos</summary>
        <p>
          Fotos de <a href="https://unsplash.com" target="_blank" rel="noreferrer">Unsplash</a>, bajo
          la <a href="https://unsplash.com/license" target="_blank" rel="noreferrer">licencia de Unsplash</a> (uso libre).
        </p>
        <ul>
          {(productos || []).filter((p) => creditoDe(p.urlImagen)).map((p) => {
            const c = creditoDe(p.urlImagen);
            return (
              <li key={p.idPrenda}>
                #{p.idPrenda} {p.nombre} ({p.color}): <a href={c.fuente} target="_blank" rel="noreferrer">foto</a> de{' '}
                <a href={c.perfil} target="_blank" rel="noreferrer">{c.autor}</a>
              </li>
            );
          })}
        </ul>
        {Object.keys(CREDITOS_IMAGENES).length === 0 && <p>Sin créditos registrados.</p>}
      </details>
    </section>
  );
}
