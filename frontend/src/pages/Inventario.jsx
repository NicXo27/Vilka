import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatMoney } from '../format.js';
import './Inventario.css';

const BAJO = 5;
const FILTROS = {
  todas: { label: 'Todas', fn: () => true },
  bajas: { label: `Pocas (1 a ${BAJO})`, fn: (p) => p.stock > 0 && p.stock <= BAJO },
  agotadas: { label: 'Agotadas', fn: (p) => p.stock === 0 },
};

function FormPrenda({ prenda, categorias, ocupado, onGuardar, onCancelar }) {
  const [v, setV] = useState({
    idCategoria: '', talla: '', color: '', stock: '0',
    nombre: prenda?.nombre ?? '', precio: prenda ? String(Number(prenda.precio)) : '', urlImagen: prenda?.urlImagen ?? '',
  });
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  const enviar = (e) => {
    e.preventDefault();
    const datos = { nombre: v.nombre, precio: Number(v.precio), urlImagen: v.urlImagen };
    onGuardar(prenda ? datos : {
      ...datos, idCategoria: Number(v.idCategoria), talla: v.talla, color: v.color, stock: Number(v.stock),
    });
  };
  return (
    <form className="card pad" onSubmit={enviar}>
      <h2>{prenda ? `Editar #${prenda.idPrenda}: ${prenda.color}, talla ${prenda.talla}` : 'Nueva prenda'}</h2>
      <fieldset className="inv-campos" disabled={ocupado}>
        <label>Nombre<input required maxLength={100} value={v.nombre} onChange={set('nombre')} /></label>
        {!prenda && (
          <>
            <label>Categoría
              <select required value={v.idCategoria} onChange={set('idCategoria')}>
                <option value="">Elige…</option>
                {categorias.map((c) => <option key={c.idCategoria} value={c.idCategoria}>{c.nombre}</option>)}
              </select>
            </label>
            <label>Talla<input required maxLength={10} value={v.talla} onChange={set('talla')} /></label>
            <label>Color<input required maxLength={50} value={v.color} onChange={set('color')} /></label>
            <label>Stock inicial<input type="number" required min="0" step="1" value={v.stock} onChange={set('stock')} /></label>
          </>
        )}
        <label>Precio<input type="number" required min="0.01" step="0.01" value={v.precio} onChange={set('precio')} /></label>
        <label className="inv-ancho">URL de la imagen (opcional)<input type="url" maxLength={255} value={v.urlImagen} onChange={set('urlImagen')} /></label>
      </fieldset>
      {prenda && <p className="muted small">La talla, el color y la categoría no se cambian: son otra prenda. El stock se mueve con un ajuste.</p>}
      <div className="head-actions">
        <button className="btn btn-primary" disabled={ocupado}>Guardar prenda</button>
        <button type="button" className="btn" disabled={ocupado} onClick={onCancelar}>Cancelar</button>
      </div>
    </form>
  );
}

function FormCategoria({ ocupado, onGuardar, onCancelar }) {
  const [nombre, setNombre] = useState('');
  return (
    <form className="card pad" onSubmit={(e) => { e.preventDefault(); onGuardar({ nombre }); }}>
      <h2>Nueva categoría</h2>
      <fieldset className="inv-campos" disabled={ocupado}>
        <label>Nombre<input required maxLength={100} value={nombre} onChange={(e) => setNombre(e.target.value)} /></label>
      </fieldset>
      <div className="head-actions">
        <button className="btn btn-primary" disabled={ocupado}>Guardar categoría</button>
        <button type="button" className="btn" disabled={ocupado} onClick={onCancelar}>Cancelar</button>
      </div>
    </form>
  );
}

function Fila({ p, ocupado, onAjustar, onEditar }) {
  const [cantidad, setCantidad] = useState('');
  const ajustar = async (e) => {
    e.preventDefault();
    if (await onAjustar(p, Number(cantidad))) setCantidad('');
  };
  return (
    <tr>
      <td>#{p.idPrenda}</td>
      <td>{p.nombre}<br /><span className="muted small">{p.color} · Talla {p.talla}</span></td>
      <td>{p.categoria}</td>
      <td className="num">{formatMoney(p.precio)}</td>
      <td className="num">
        <span className={`pill ${p.stock === 0 ? 'pill-bad' : p.stock <= BAJO ? 'pill-warn' : 'pill-ok'}`}>{p.stock}</span>
      </td>
      <td>
        <form className="inv-ajuste" onSubmit={ajustar}>
          <input type="number" step="1" required placeholder="±" value={cantidad} disabled={ocupado}
            aria-label={`Unidades que entran o salen de ${p.nombre} ${p.color} talla ${p.talla}`}
            onChange={(e) => setCantidad(e.target.value)} />
          <button className="btn btn-sm" disabled={ocupado}>Ajustar</button>
        </form>
      </td>
      <td><button className="btn btn-sm" disabled={ocupado} onClick={() => onEditar(p)}>Editar</button></td>
    </tr>
  );
}

export default function Inventario() {
  const [prendas, setPrendas] = useState(null);
  const [categorias, setCategorias] = useState([]);
  const [filtro, setFiltro] = useState('todas');
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);   // null | 'prenda' | 'categoria' | prenda a editar
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  async function cargar() {
    const [p, c] = await Promise.all([api.inventario('prendas'), api.inventario('categorias')]);
    setPrendas(p);
    setCategorias(c);
  }
  const reintentar = () => { setError(''); cargar().catch((e) => setError(e.message)); };
  useEffect(reintentar, []);

  async function ejecutar(accion, mensaje) {
    setOcupado(true);
    setError('');
    setAviso('');
    try {
      const r = await accion();
      setAviso(typeof mensaje === 'function' ? mensaje(r) : mensaje);
      await cargar();
      return true;
    } catch (e) {
      setError(e.message);
      await cargar().catch(() => {});   // muestra el stock real tras un rechazo
      return false;
    } finally {
      setOcupado(false);
    }
  }

  const ajustar = (p, n) => ejecutar(() => api.ajustarStock(p.idPrenda, n),
    (r) => `${p.nombre} (${p.color}, ${p.talla}): stock ${r.stock}.`);
  const guardar = async (accion, mensaje) => { if (await ejecutar(accion, mensaje)) setForm(null); };
  const abrir = (f) => { setError(''); setAviso(''); setForm(f); };

  const texto = q.trim().toLowerCase();
  const visibles = (prendas || []).filter(FILTROS[filtro].fn)
    .filter((p) => !texto || `${p.nombre} ${p.color} ${p.categoria} ${p.talla}`.toLowerCase().includes(texto));

  return (
    <section>
      <header className="page-head">
        <div>
          <p className="eyebrow">Gerencia</p>
          <h1>Inventario</h1>
          <p className="muted">Trabaja con el rol <code>vilka_inventario</code>: no ve clientes, pedidos ni pagos. Cada cambio queda en la auditoría.</p>
        </div>
        {prendas && !form && (
          <div className="head-actions">
            <button className="btn" onClick={() => abrir('categoria')}>+ Categoría</button>
            <button className="btn btn-primary" onClick={() => abrir('prenda')}>+ Prenda</button>
          </div>
        )}
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          {error} {!prendas && <button className="btn btn-sm" onClick={reintentar}>Reintentar</button>}
        </div>
      )}
      <div role="status">{aviso && <div className="alert inv-ok">{aviso}</div>}</div>
      {!prendas && !error && <p className="muted">Cargando inventario…</p>}

      {form === 'categoria' && (
        <FormCategoria ocupado={ocupado} onCancelar={() => abrir(null)}
          onGuardar={(d) => guardar(() => api.crearCategoria(d), 'Categoría creada.')} />
      )}
      {form && form !== 'categoria' && (
        <FormPrenda prenda={form === 'prenda' ? null : form} categorias={categorias} ocupado={ocupado} onCancelar={() => abrir(null)}
          onGuardar={(d) => guardar(
            () => (form === 'prenda' ? api.crearPrenda(d) : api.cambiarPrenda(form.idPrenda, d)), 'Prenda guardada.')} />
      )}

      {prendas && !form && (
        <>
          <div className="inv-filtros">
            <label className="sr-only" htmlFor="inv-q">Buscar prenda</label>
            <input id="inv-q" type="search" className="search" placeholder="Buscar prenda…" value={q} onChange={(e) => setQ(e.target.value)} />
            {Object.entries(FILTROS).map(([k, f]) => (
              <button key={k} className={`btn btn-sm ${filtro === k ? 'btn-primary' : ''}`} aria-pressed={filtro === k} onClick={() => setFiltro(k)}>
                {f.label} ({prendas.filter(f.fn).length})
              </button>
            ))}
          </div>
          <div className="card table-wrap">
            <table>
              <thead>
                <tr><th>ID</th><th>Prenda</th><th>Categoría</th><th className="num">Precio</th><th className="num">Stock</th><th>Entrada / salida</th><th><span className="sr-only">Acciones</span></th></tr>
              </thead>
              <tbody>
                {!visibles.length && <tr><td colSpan={7} className="empty">Ninguna prenda coincide.</td></tr>}
                {visibles.map((p) => <Fila key={p.idPrenda} p={p} ocupado={ocupado} onAjustar={ajustar} onEditar={abrir} />)}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
