import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { formatMoney } from '../format.js';
import './ProductoDetalle.css';

export default function ProductoDetalle({ usuario }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [rolReal, setRolReal] = useState(null);
  const esCliente = rolReal === 'CLIENTE';
  const clienteActivoId = esCliente && usuario?.idUsuario ? Number(usuario.idUsuario) : null;

  // Estados de datos
  const [prendas, setPrendas] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [ofertas, setOfertas] = useState([]);
  const [ofertasPrendas, setOfertasPrendas] = useState([]);
  const [vendedores, setVendedores] = useState([]);
  const [resenias, setResenias] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [listasDeseos, setListasDeseos] = useState([]);
  const [listasDeseosPrendas, setListasDeseosPrendas] = useState([]);

  // Estados de interfaz
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [cantidad, setCantidad] = useState(1);
  const [aviso, setAviso] = useState(null);
  const [imgError, setImgError] = useState(false);

  // Estados del formulario de reseña
  const [puntuacion, setPuntuacion] = useState(5);
  const [hoverEstrella, setHoverEstrella] = useState(0);
  const [textoResenia, setTextoResenia] = useState('');
  const [enviandoResenia, setEnviandoResenia] = useState(false);

  // Verificar rol real del usuario contra la BD
  useEffect(() => {
    let activo = true;
    if (!usuario) {
      setRolReal(null);
      return;
    }
    api.verificarRolReal(usuario).then((rol) => {
      if (activo) setRolReal(rol);
    });
    return () => {
      activo = false;
    };
  }, [usuario?.idUsuario, usuario?.rol]);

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
        dataListas,
        dataListasPrendas,
      ] = await Promise.all([
        api.list('prendas'),
        api.list('categorias'),
        api.list('ofertas'),
        api.list('ofertasPrendas'),
        api.list('vendedores').catch(() => []),
        api.list('resenias'),
        api.list('usuarios').catch(() => []),
        api.list('listasDeseos').catch(() => []),
        api.list('listasDeseosPrendas').catch(() => []),
      ]);

      setPrendas(dataPrendas || []);
      setCategorias(dataCategorias || []);
      setOfertas(dataOfertas || []);
      setOfertasPrendas(dataOfertasPrendas || []);
      setVendedores(dataVendedores || []);
      setResenias(dataResenias || []);
      setUsuarios(dataUsuarios || []);
      setListasDeseos(dataListas || []);
      setListasDeseosPrendas(dataListasPrendas || []);
    } catch (err) {
      setErrorCarga(err.message || 'No se pudo cargar la información del producto.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarTodo();
  }, []);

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

  const variantes = useMemo(() => {
    if (!prendaActual) return [];
    return prendas.filter((p) => p.nombre === prendaActual.nombre);
  }, [prendas, prendaActual]);

  const categoriaActual = useMemo(() => {
    if (!prendaActual) return null;
    return categorias.find((c) => c.idCategoria === prendaActual.idCategoria);
  }, [categorias, prendaActual]);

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

  const listaCliente = useMemo(() => {
    if (!clienteActivoId) return null;
    return listasDeseos.find((l) => l.idCliente === clienteActivoId) || null;
  }, [listasDeseos, clienteActivoId]);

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

  const irALogin = () => {
    navigate('/login', {
      state: { from: location.pathname || `/producto/${prendaActual?.idPrenda || 1}` },
    });
  };

  const handleAgregarCarrito = async () => {
    if (!usuario) {
      irALogin();
      return;
    }
    if (!esCliente) {
      notificar('error', 'Solo las cuentas con rol Cliente pueden agregar prendas al carrito.');
      return;
    }
    if (!prendaActual || prendaActual.stock <= 0) return;

    try {
      const resumen = await api.agregarAlCarrito(
        clienteActivoId,
        prendaActual.idPrenda,
        cantidad
      );
      notificar(
        'ok',
        `Se agregó "${prendaActual.nombre}" (${cantidad} und.) a tu carrito (${resumen.unidades} und. en total).`
      );
    } catch (err) {
      notificar('error', err.message);
    }
  };

  const handleToggleDeseos = async () => {
    if (!usuario) {
      irALogin();
      return;
    }
    if (!esCliente) {
      notificar('error', 'Solo las cuentas con rol Cliente tienen lista de deseos.');
      return;
    }
    if (!prendaActual) return;

    try {
      let lista = listaCliente;
      if (!lista) {
        lista = await api.create('listasDeseos', {
          idCliente: clienteActivoId,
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

  const handlePublicarResenia = async (e) => {
    e.preventDefault();
    if (!usuario) {
      irALogin();
      return;
    }
    if (!esCliente) {
      notificar('error', 'Solo las cuentas con rol Cliente pueden publicar reseñas.');
      return;
    }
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
        idCliente: clienteActivoId,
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

          {usuario ? (
            <div className="pd-control-item small">
              <span>Cuenta:</span>
              <strong>
                {usuario.nombre} ({rolReal || 'Verificando...'})
              </strong>
            </div>
          ) : (
            <button type="button" className="btn btn-sm btn-primary" onClick={irALogin}>
              Iniciar sesión
            </button>
          )}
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

      {/* BLOQUE 1: DETALLE DEL PRODUCTO */}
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

          {!usuario ? (
            <div className="pd-auth-gate">
              <p className="small" style={{ margin: 0 }}>
                Inicia sesión con una cuenta de <strong>Cliente</strong> para agregar prendas al carrito o guardarlas en deseos.
              </p>
              <button type="button" className="btn btn-primary" onClick={irALogin}>
                Iniciar sesión para comprar
              </button>
            </div>
          ) : !esCliente ? (
            <div className="pd-auth-gate">
              <p className="small muted" style={{ margin: 0 }}>
                Las compras y la lista de deseos solo están habilitadas para cuentas con rol <strong>Cliente</strong>.
              </p>
            </div>
          ) : (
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
          )}
        </div>
      </section>

      {/* BLOQUE 2: RESEÑAS Y CALIFICACIONES */}
      <section className="pd-resenias-section">
        <h2 className="section-title">Reseñas y calificaciones</h2>

        <div className="pd-resenias-grid">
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

            {!usuario ? (
              <div className="pd-auth-gate-col">
                <h3>Deja tu opinión</h3>
                <p className="muted small" style={{ margin: 0 }}>
                  Debes iniciar sesión como cliente para calificar esta prenda y publicar una reseña.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  onClick={irALogin}
                >
                  Iniciar sesión para opinar
                </button>
              </div>
            ) : !esCliente ? (
              <div className="pd-auth-gate-col">
                <h3>Deja tu opinión</h3>
                <p className="muted small" style={{ margin: 0 }}>
                  Solo las cuentas con rol <strong>Cliente</strong> pueden publicar reseñas.
                </p>
              </div>
            ) : (
              <form onSubmit={handlePublicarResenia} className="pd-form">
                <h3>Deja tu opinión</h3>
                <p className="muted small" style={{ marginTop: 0 }}>
                  Publicando como <strong>{usuario.nombre}</strong>
                </p>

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
            )}
          </div>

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