import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { formatMoney } from '../format.js';
import './ProductoDetalle.css';

export default function ProductoDetalle() {
  const { id } = useParams();
  const navigate = useNavigate();

  // Estados de datos (cargados vía api.js: funciona en Mock y con Spring Boot)
  const [prendas, setPrendas] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [ofertas, setOfertas] = useState([]);
  const [ofertasPrendas, setOfertasPrendas] = useState([]);
  const [vendedores, setVendedores] = useState([]);
  const [resenias, setResenias] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [carritos, setCarritos] = useState([]);
  const [itemsCarrito, setItemsCarrito] = useState([]);
  const [listasDeseos, setListasDeseos] = useState([]);
  const [listasDeseosPrendas, setListasDeseosPrendas] = useState([]);

  // Estados de interfaz
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [clienteActivoId, setClienteActivoId] = useState(11);
  const [cantidad, setCantidad] = useState(1);
  const [aviso, setAviso] = useState(null);
  const [imgError, setImgError] = useState(false);

  // Estados del formulario de reseña
  const [puntuacion, setPuntuacion] = useState(5);
  const [hoverEstrella, setHoverEstrella] = useState(0);
  const [textoResenia, setTextoResenia] = useState('');
  const [enviandoResenia, setEnviandoResenia] = useState(false);

  const cargarTodo = async () => {
    try {
      setCargando(true);
      setErrorCarga('');
      const [
        dataPrendas,
        dataCategorias,
        dataOfertas,
        dataOfertasPrendas,
        dataVendedores,
        dataResenias,
        dataUsuarios,
        dataClientes,
        dataCarritos,
        dataItemsCarrito,
        dataListas,
        dataListasPrendas,
      ] = await Promise.all([
        api.list('prendas'),
        api.list('categorias'),
        api.list('ofertas'),
        api.list('ofertasPrendas'),
        api.list('vendedores'),
        api.list('resenias'),
        api.list('usuarios'),
        api.list('clientes'),
        api.list('carritos'),
        api.list('itemsCarrito'),
        api.list('listasDeseos'),
        api.list('listasDeseosPrendas'),
      ]);

      setPrendas(dataPrendas || []);
      setCategorias(dataCategorias || []);
      setOfertas(dataOfertas || []);
      setOfertasPrendas(dataOfertasPrendas || []);
      setVendedores(dataVendedores || []);
      setResenias(dataResenias || []);
      setUsuarios(dataUsuarios || []);
      setClientes(dataClientes || []);
      setCarritos(dataCarritos || []);
      setItemsCarrito(dataItemsCarrito || []);
      setListasDeseos(dataListas || []);
      setListasDeseosPrendas(dataListasPrendas || []);

      if (dataClientes?.length && !dataClientes.some((c) => c.idCliente === clienteActivoId)) {
        setClienteActivoId(dataClientes[0].idCliente);
      }
    } catch (err) {
      setErrorCarga(err.message || 'No se pudo cargar la información del producto.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarTodo();
  }, []);

  // Prenda actual según el parámetro :id de la URL
  const prendaActual = useMemo(() => {
    if (!prendas.length) return null;
    const idNum = Number(id);
    return prendas.find((p) => p.idPrenda === idNum) || prendas[0];
  }, [prendas, id]);

  useEffect(() => {
    setCantidad(1);
    setImgError(false);
    setAviso(null);
  }, [prendaActual?.idPrenda]);

  // Variantes del mismo producto (mismo nombre, distintas tallas/colores)
  const variantes = useMemo(() => {
    if (!prendaActual) return [];
    return prendas.filter((p) => p.nombre === prendaActual.nombre);
  }, [prendas, prendaActual]);

  const categoriaActual = useMemo(() => {
    if (!prendaActual) return null;
    return categorias.find((c) => c.idCategoria === prendaActual.idCategoria);
  }, [categorias, prendaActual]);

  // Oferta vigente de mayor descuento para la prenda
  const ofertaVigente = useMemo(() => {
    if (!prendaActual) return null;
    const hoy = new Date().toISOString().slice(0, 10);
    const idsOferta = ofertasPrendas
      .filter((op) => op.idPrenda === prendaActual.idPrenda)
      .map((op) => op.idOferta);

    const activas = ofertas
      .filter(
        (o) =>
          idsOferta.includes(o.idOferta) &&
          o.fechaInicio <= hoy &&
          hoy <= o.fechaFin
      )
      .sort((a, b) => Number(b.porcentajeDescuento) - Number(a.porcentajeDescuento));

    return activas[0] || null;
  }, [prendaActual, ofertas, ofertasPrendas]);

  // Vendedor asociado a la oferta vigente (si aplica) para mostrar reputación (RF-05)
  const vendedorOferta = useMemo(() => {
    if (!ofertaVigente) return null;
    const vend = vendedores.find((v) => v.idVendedor === ofertaVigente.idVendedor);
    const usr = usuarios.find((u) => u.idUsuario === ofertaVigente.idVendedor);
    if (!vend) return null;
    return {
      nombre: usr ? usr.nombre : `Vendedor #${vend.idVendedor}`,
      reputacion: Number(vend.reputacionPromedio || 0).toFixed(2),
    };
  }, [ofertaVigente, vendedores, usuarios]);

  const precioFinal = useMemo(() => {
    if (!prendaActual) return 0;
    const base = Number(prendaActual.precio);
    if (!ofertaVigente) return base;
    return Math.round(base * (1 - Number(ofertaVigente.porcentajeDescuento) / 100));
  }, [prendaActual, ofertaVigente]);

  // Reseñas de la prenda cruzadas con Usuario.nombre
  const reseniasPrenda = useMemo(() => {
    if (!prendaActual) return [];
    return resenias
      .filter((r) => r.idPrenda === prendaActual.idPrenda)
      .map((r) => {
        const user = usuarios.find((u) => u.idUsuario === r.idCliente);
        return {
          ...r,
          nombreCliente: user ? user.nombre : `Cliente #${r.idCliente}`,
        };
      })
      .reverse();
  }, [resenias, usuarios, prendaActual]);

  const statsResenias = useMemo(() => {
    const total = reseniasPrenda.length;
    if (total === 0) {
      return { promedio: 0, total: 0, conteo: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };
    }
    const conteo = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let suma = 0;
    reseniasPrenda.forEach((r) => {
      const pts = Math.min(5, Math.max(1, Number(r.puntuacion)));
      conteo[pts] += 1;
      suma += pts;
    });
    return {
      promedio: (suma / total).toFixed(1),
      total,
      conteo,
    };
  }, [reseniasPrenda]);

  // Lista de deseos del cliente activo
  const listaCliente = useMemo(
    () => listasDeseos.find((l) => l.idCliente === Number(clienteActivoId)),
    [listasDeseos, clienteActivoId]
  );

  const relacionDeseoActual = useMemo(() => {
    if (!listaCliente || !prendaActual) return null;
    return (
      listasDeseosPrendas.find(
        (lp) =>
          lp.idLista === listaCliente.idLista &&
          lp.idPrenda === prendaActual.idPrenda
      ) || null
    );
  }, [listaCliente, listasDeseosPrendas, prendaActual]);

  const notificar = (tipo, texto) => {
    setAviso({ tipo, texto });
    setTimeout(() => setAviso(null), 4000);
  };

  // Agregar al carrito respetando clave compuesta (idCarrito, idItemCarrito)
  const handleAgregarCarrito = async () => {
    if (!prendaActual || prendaActual.stock <= 0) return;

    try {
      let carritoActivo = carritos.find(
        (c) =>
          c.idCliente === Number(clienteActivoId) &&
          c.estadoCarrito === 'Activo'
      );

      if (!carritoActivo) {
        carritoActivo = await api.create('carritos', {
          idCliente: Number(clienteActivoId),
          estadoCarrito: 'Activo',
        });
        setCarritos((prev) => [...prev, carritoActivo]);
      }

      const itemsDelCarrito = itemsCarrito.filter(
        (ic) => ic.idCarrito === carritoActivo.idCarrito
      );
      const itemExistente = itemsDelCarrito.find(
        (ic) => ic.idPrenda === prendaActual.idPrenda
      );

      if (itemExistente) {
        const nuevaCantidad = Math.min(
          prendaActual.stock,
          itemExistente.cantidadAgregada + cantidad
        );
        const actualizado = await api.update('itemsCarrito', itemExistente, {
          idCarrito: carritoActivo.idCarrito,
          idItemCarrito: itemExistente.idItemCarrito,
          idPrenda: prendaActual.idPrenda,
          cantidadAgregada: nuevaCantidad,
        });
        setItemsCarrito((prev) =>
          prev.map((ic) =>
            ic.idCarrito === actualizado.idCarrito &&
            ic.idItemCarrito === actualizado.idItemCarrito
              ? actualizado
              : ic
          )
        );
      } else {
        const siguienteIdItem =
          itemsDelCarrito.reduce(
            (max, ic) => Math.max(max, Number(ic.idItemCarrito)),
            0
          ) + 1;

        const creado = await api.create('itemsCarrito', {
          idCarrito: carritoActivo.idCarrito,
          idItemCarrito: siguienteIdItem,
          idPrenda: prendaActual.idPrenda,
          cantidadAgregada: cantidad,
        });
        setItemsCarrito((prev) => [...prev, creado]);
      }

      notificar(
        'ok',
        `Se agregó "${prendaActual.nombre}" (${cantidad} und.) al carrito.`
      );
    } catch (err) {
      notificar('error', err.message);
    }
  };

  // Guardar o quitar de lista de deseos
  const handleToggleDeseos = async () => {
    if (!prendaActual) return;
    try {
      let lista = listaCliente;
      if (!lista) {
        lista = await api.create('listasDeseos', {
          idCliente: Number(clienteActivoId),
        });
        setListasDeseos((prev) => [...prev, lista]);
      }

      if (relacionDeseoActual) {
        await api.remove('listasDeseosPrendas', relacionDeseoActual);
        setListasDeseosPrendas((prev) =>
          prev.filter(
            (lp) =>
              !(
                lp.idLista === lista.idLista &&
                lp.idPrenda === prendaActual.idPrenda
              )
          )
        );
        notificar('info', 'Prenda quitada de tu lista de deseos.');
      } else {
        const creado = await api.create('listasDeseosPrendas', {
          idLista: lista.idLista,
          idPrenda: prendaActual.idPrenda,
        });
        setListasDeseosPrendas((prev) => [...prev, creado]);
        notificar('ok', 'Prenda guardada en tu lista de deseos.');
      }
    } catch (err) {
      notificar('error', err.message);
    }
  };

  // Publicar reseña (RN-10: puntuación entre 1 y 5)
  const handlePublicarResenia = async (e) => {
    e.preventDefault();
    if (!prendaActual) return;

    const comentarioLimpio = textoResenia.trim();
    if (!comentarioLimpio) {
      notificar('error', 'Escribe un comentario antes de publicar la reseña.');
      return;
    }
    if (puntuacion < 1 || puntuacion > 5) {
      notificar('error', 'La puntuación debe estar entre 1 y 5 estrellas.');
      return;
    }

    try {
      setEnviandoResenia(true);
      const nueva = await api.create('resenias', {
        idCliente: Number(clienteActivoId),
        idPrenda: prendaActual.idPrenda,
        textoResenia: comentarioLimpio,
        puntuacion: Number(puntuacion),
      });
      setResenias((prev) => [...prev, nueva]);
      setTextoResenia('');
      setPuntuacion(5);
      notificar('ok', '¡Reseña publicada correctamente!');
    } catch (err) {
      notificar('error', err.message);
    } finally {
      setEnviandoResenia(false);
    }
  };

  if (cargando) {
    return <p className="muted">Cargando ficha del producto...</p>;
  }

  if (errorCarga) {
    return (
      <div className="alert alert-error">
        <span>{errorCarga}</span>
        <button className="btn btn-sm" onClick={cargarTodo}>
          Reintentar
        </button>
      </div>
    );
  }

  if (!prendaActual) {
    return <p className="muted">No hay prendas registradas en el catálogo.</p>;
  }

  const sinStock = prendaActual.stock <= 0;

  return (
    <div className="pd-wrap">
      {/* Barra superior: ruta, selector rápido de prenda y cliente de prueba */}
      <div className="pd-toolbar">
        <nav className="pd-breadcrumb small">
          <Link to="/">Inicio</Link>
          <span>/</span>
          <span>{categoriaActual?.nombreCategoria || 'Catálogo'}</span>
          <span>/</span>
          <strong>{prendaActual.nombre}</strong>
        </nav>

        <div className="pd-controles-demo">
          <label className="pd-control-item small">
            <span>Prenda:</span>
            <select
              value={prendaActual.idPrenda}
              onChange={(e) => navigate(`/producto/${e.target.value}`)}
            >
              {prendas.map((p) => (
                <option key={p.idPrenda} value={p.idPrenda}>
                  #{p.idPrenda} · {p.nombre} ({p.talla} - {p.color})
                </option>
              ))}
            </select>
          </label>

          <label className="pd-control-item small">
            <span>Cliente:</span>
            <select
              value={clienteActivoId}
              onChange={(e) => setClienteActivoId(Number(e.target.value))}
            >
              {clientes.map((c) => {
                const u = usuarios.find((usr) => usr.idUsuario === c.idCliente);
                return (
                  <option key={c.idCliente} value={c.idCliente}>
                    {u ? u.nombre : `Cliente #${c.idCliente}`}
                  </option>
                );
              })}
            </select>
          </label>
        </div>
      </div>

      {aviso && (
        <div
          className={`alert ${
            aviso.tipo === 'error'
              ? 'alert-error'
              : aviso.tipo === 'ok'
              ? 'pd-alert-ok'
              : 'alert-info'
          }`}
        >
          {aviso.texto}
        </div>
      )}

      {/* BLOQUE 1: DETALLE DEL PRODUCTO INDIVIDUAL */}
      <section className="card pd-producto-grid">
        <div className="pd-galeria">
          {ofertaVigente && (
            <span className="pd-badge-descuento">
              -{Number(ofertaVigente.porcentajeDescuento)}% OFF
            </span>
          )}
          {!imgError && prendaActual.urlImagen ? (
            <img
              src={prendaActual.urlImagen}
              alt={prendaActual.nombre}
              className="pd-imagen"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="pd-placeholder">
              <strong>{prendaActual.nombre}</strong>
              <span className="muted small">
                {prendaActual.color} · Talla {prendaActual.talla}
              </span>
            </div>
          )}
        </div>

        <div className="pd-detalle">
          <p className="eyebrow">
            {categoriaActual?.nombreCategoria || 'Prenda'}
          </p>
          <h1>{prendaActual.nombre}</h1>

          <div className="pd-rating-inline">
            <span className="stars">
              {'★'.repeat(Math.round(statsResenias.promedio))}
              <span className="muted">
                {'★'.repeat(5 - Math.round(statsResenias.promedio))}
              </span>
            </span>
            <span className="muted small">
              {statsResenias.total > 0
                ? `${statsResenias.promedio} (${statsResenias.total} ${
                    statsResenias.total === 1 ? 'reseña' : 'reseñas'
                  })`
                : 'Sin reseñas todavía'}
            </span>
          </div>

          <div className="pd-precios">
            <span className="pd-precio-final">{formatMoney(precioFinal)}</span>
            {ofertaVigente && (
              <span className="pd-precio-anterior">
                {formatMoney(prendaActual.precio)}
              </span>
            )}
          </div>

          <div className="pd-specs">
            <div>
              <span className="muted">Color:</span>{' '}
              <strong>{prendaActual.color}</strong>
            </div>
            <div>
              <span className="muted">Talla:</span>{' '}
              <strong>{prendaActual.talla}</strong>
            </div>
            <div>
              <span className="muted">Disponibilidad:</span>{' '}
              {sinStock ? (
                <span className="pill pill-bad">Agotado (0 uds.)</span>
              ) : (
                <span className="pill pill-ok">
                  {prendaActual.stock} disponibles
                </span>
              )}
            </div>
            {vendedorOferta && (
              <div>
                <span className="muted">Oferta gestionada por:</span>{' '}
                <strong>{vendedorOferta.nombre}</strong>{' '}
                <span className="pill pill-warn">
                  ★ {vendedorOferta.reputacion}
                </span>
              </div>
            )}
          </div>

          {/* Selector de variantes de talla / color */}
          {variantes.length > 1 && (
            <div className="pd-variantes">
              <p className="small muted">Otras combinaciones disponibles:</p>
              <div className="pd-variantes-btns">
                {variantes.map((v) => (
                  <button
                    key={v.idPrenda}
                    type="button"
                    className={`btn btn-sm ${
                      v.idPrenda === prendaActual.idPrenda ? 'btn-primary' : ''
                    }`}
                    onClick={() => navigate(`/producto/${v.idPrenda}`)}
                  >
                    {v.talla} · {v.color}
                    {v.stock === 0 ? ' (Agotado)' : ''}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Controles de compra */}
          <div className="pd-compra-bar">
            <div className="pd-qty">
              <button
                type="button"
                disabled={sinStock || cantidad <= 1}
                onClick={() => setCantidad((c) => Math.max(1, c - 1))}
              >
                −
              </button>
              <span>{sinStock ? 0 : cantidad}</span>
              <button
                type="button"
                disabled={sinStock || cantidad >= prendaActual.stock}
                onClick={() =>
                  setCantidad((c) => Math.min(prendaActual.stock, c + 1))
                }
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              disabled={sinStock}
              onClick={handleAgregarCarrito}
            >
              {sinStock ? 'Sin stock' : 'Agregar al carrito'}
            </button>

            <button
              type="button"
              className={`btn ${relacionDeseoActual ? 'pd-btn-deseo-activo' : ''}`}
              onClick={handleToggleDeseos}
            >
              {relacionDeseoActual ? '♥ En lista de deseos' : '♡ Guardar en deseos'}
            </button>
          </div>
        </div>
      </section>

      {/* BLOQUE 2: SISTEMA DE RESEÑAS INTEGRADO */}
      <section className="pd-resenias-section">
        <h2 className="section-title">Reseñas y calificaciones</h2>

        <div className="pd-resenias-grid">
          {/* Panel izquierdo: resumen + formulario */}
          <div className="card pad">
            <div className="pd-resumen-top">
              <span className="pd-nota-grande">
                {statsResenias.total > 0 ? statsResenias.promedio : '—'}
              </span>
              <div>
                <div className="stars">
                  {'★'.repeat(Math.round(statsResenias.promedio))}
                  <span className="muted">
                    {'★'.repeat(5 - Math.round(statsResenias.promedio))}
                  </span>
                </div>
                <p className="muted small" style={{ margin: 0 }}>
                  {statsResenias.total}{' '}
                  {statsResenias.total === 1 ? 'opinión' : 'opiniones'}
                </p>
              </div>
            </div>

            <div className="pd-desglose">
              {[5, 4, 3, 2, 1].map((estrella) => {
                const count = statsResenias.conteo[estrella];
                const pct =
                  statsResenias.total > 0
                    ? Math.round((count / statsResenias.total) * 100)
                    : 0;
                return (
                  <div key={estrella} className="pd-desglose-row small">
                    <span>{estrella} ★</span>
                    <div className="bar-track">
                      <div className="bar" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="muted">{count}</span>
                  </div>
                );
              })}
            </div>

            <hr className="pd-divider" />

            <form onSubmit={handlePublicarResenia} className="pd-form">
              <h3>Deja tu opinión</h3>
              <div className="pd-stars-input" role="radiogroup" aria-label="Puntuación">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    className={`pd-star-btn ${
                      num <= (hoverEstrella || puntuacion) ? 'on' : ''
                    }`}
                    onMouseEnter={() => setHoverEstrella(num)}
                    onMouseLeave={() => setHoverEstrella(0)}
                    onClick={() => setPuntuacion(num)}
                    aria-label={`${num} estrellas`}
                  >
                    ★
                  </button>
                ))}
                <span className="muted small">{puntuacion} / 5</span>
              </div>

              <div className="field">
                <label htmlFor="texto-resenia">Comentario</label>
                <textarea
                  id="texto-resenia"
                  rows="3"
                  placeholder="Comparte tu experiencia con la talla, calidad o material..."
                  value={textoResenia}
                  onChange={(e) => setTextoResenia(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={enviandoResenia}
                style={{ marginTop: '0.75rem', width: '100%' }}
              >
                {enviandoResenia ? 'Publicando...' : 'Publicar reseña'}
              </button>
            </form>
          </div>

          {/* Panel derecho: listado de reseñas */}
          <div className="pd-comentarios">
            {reseniasPrenda.length === 0 ? (
              <div className="card empty">
                Aún no hay reseñas para esta prenda. ¡Sé el primero en comentar!
              </div>
            ) : (
              reseniasPrenda.map((r) => (
                <article key={r.idResenia} className="card pad pd-comentario-card">
                  <div className="pd-comentario-head">
                    <div className="pd-avatar">
                      {r.nombreCliente.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <strong>{r.nombreCliente}</strong>
                      <div className="stars small">
                        {'★'.repeat(r.puntuacion)}
                        <span className="muted">
                          {'★'.repeat(5 - r.puntuacion)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="pd-comentario-body">{r.textoResenia}</p>
                </article>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}