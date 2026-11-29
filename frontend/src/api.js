// =====================================================================
// Cliente de la API REST de Spring Boot.
// Convención de rutas (ver README.md para el detalle):
//   GET    /api/{recurso}             -> lista
//   POST   /api/{recurso}             -> crea   (body JSON)
//   PUT    /api/{recurso}/{id}        -> actualiza
//   DELETE /api/{recurso}/{id}        -> elimina
//   Claves compuestas: /api/{recurso}/{id1}/{id2}
// =====================================================================
import { TABLES, VIEWS, pkOf } from './schema.js';
import { mock } from './data/mockDb.js';

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

async function http(method, path, body) {
  let res;
  try {
    res = await fetch(`${BASE}/${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. ¿Está corriendo Spring Boot en el puerto 8080?');
  }
  if (!res.ok) {
    let msg = `Error ${res.status}`;
    try {
      const text = await res.text();
      try {
        const j = JSON.parse(text);
        msg = j.message || j.error || j.detail || msg;
      } catch {
        if (text) msg = text;
      }
    } catch { /* sin cuerpo */ }
    throw new Error(msg);
  }
  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

const keyPath = (t, row) => pkOf(t, row).map(encodeURIComponent).join('/');
const run = (fn) => { try { return Promise.resolve(fn()); } catch (e) { return Promise.reject(e); } };

async function mockProductos() {
  const [prendas, categorias, ofertas, ofertasPrendas, resenias] = await Promise.all(
    ['prendas', 'categorias', 'ofertas', 'ofertasPrendas', 'resenias'].map((k) => mock.list(k)),
  );
  const hoy = new Date().toISOString().slice(0, 10);
  return prendas.map((p) => {
    const cat = categorias.find((c) => c.idCategoria === p.idCategoria);
    const oferta = ofertas
      .filter((o) => o.fechaInicio <= hoy && hoy <= o.fechaFin
        && ofertasPrendas.some((op) => op.idOferta === o.idOferta && op.idPrenda === p.idPrenda))
      .sort((a, b) => b.porcentajeDescuento - a.porcentajeDescuento)[0];
    const rs = resenias.filter((r) => r.idPrenda === p.idPrenda);
    const descuento = oferta ? Number(oferta.porcentajeDescuento) : null;
    return {
      ...p,
      disponible: p.stock > 0,
      categoria: cat?.nombreCategoria ?? '—',
      idOferta: oferta?.idOferta ?? null,
      descuento,
      ofertaHasta: oferta?.fechaFin ?? null,
      precioFinal: Math.round(p.precio * (1 - (descuento || 0) / 100) * 100) / 100,
      calificacion: rs.length ? Math.round((rs.reduce((s, r) => s + r.puntuacion, 0) / rs.length) * 10) / 10 : null,
      totalResenias: rs.length,
    };
  });
}

async function mockCarritoActivo(idCliente, crear) {
  const carritos = await mock.list('carritos');
  const activo = carritos.filter((c) => c.idCliente === idCliente && c.estadoCarrito === 'Activo')
    .sort((a, b) => b.idCarrito - a.idCarrito)[0];
  if (activo || !crear) return activo || null;
  return mock.create('carritos', { idCliente, estadoCarrito: 'Activo' });
}

async function mockResumen(idCarrito) {
  const items = (await mock.list('itemsCarrito')).filter((i) => i.idCarrito === idCarrito);
  return { idCarrito, unidades: items.reduce((s, i) => s + i.cantidadAgregada, 0) };
}

async function mockCarrito(idCliente) {
  const c = await mockCarritoActivo(idCliente, false);
  return c ? mockResumen(c.idCarrito) : { idCarrito: 0, unidades: 0 };
}

async function mockAgregarAlCarrito(idCliente, idPrenda, cantidad) {
  const clientes = await mock.list('clientes');
  if (!clientes.some((c) => c.idCliente === idCliente)) throw new Error('Solo los clientes pueden comprar');
  const prenda = (await mock.list('prendas')).find((p) => p.idPrenda === idPrenda);
  if (!prenda) throw new Error('La prenda no existe');
  const carrito = await mockCarritoActivo(idCliente, true);
  const items = (await mock.list('itemsCarrito')).filter((i) => i.idCarrito === carrito.idCarrito);
  const item = items.find((i) => i.idPrenda === idPrenda);
  const ya = item ? item.cantidadAgregada : 0;
  if (ya + cantidad > prenda.stock) {
    throw new Error(prenda.stock === 0
      ? 'La prenda está agotada'
      : `Solo hay ${prenda.stock} unidades en stock y ya tienes ${ya} en el carrito`);
  }
  if (item) {
    await mock.update('itemsCarrito', item, { ...item, cantidadAgregada: ya + cantidad });
  } else {
    await mock.create('itemsCarrito', {
      idCarrito: carrito.idCarrito,
      idItemCarrito: items.reduce((m, i) => Math.max(m, i.idItemCarrito), 0) + 1,
      idPrenda,
      cantidadAgregada: cantidad,
    });
  }
  return mockResumen(carrito.idCarrito);
}

const soloBd = (fn) => (USE_MOCK
  ? Promise.reject(new Error('Esta función necesita la base de datos real (VITE_USE_MOCK=false).'))
  : fn());

export const api = {
  list: (tKey) =>
    USE_MOCK ? run(() => mock.list(tKey)) : http('GET', TABLES[tKey].endpoint),

  create: (tKey, data) =>
    USE_MOCK ? run(() => mock.create(tKey, data)) : http('POST', TABLES[tKey].endpoint, data),

  update: (tKey, row, data) =>
    USE_MOCK
      ? run(() => mock.update(tKey, row, data))
      : http('PUT', `${TABLES[tKey].endpoint}/${keyPath(TABLES[tKey], row)}`, data),

  remove: (tKey, row) =>
    USE_MOCK
      ? run(() => mock.remove(tKey, row))
      : http('DELETE', `${TABLES[tKey].endpoint}/${keyPath(TABLES[tKey], row)}`),

  view: (vKey) =>
    USE_MOCK ? run(() => mock.view(vKey)) : http('GET', VIEWS[vKey].endpoint),

  auditoria: (filtros = {}) => {
    if (USE_MOCK) return run(() => mock.auditoria(filtros));
    const qs = new URLSearchParams();
    if (filtros.tabla) qs.set('tabla', filtros.tabla);
    if (filtros.operacion) qs.set('operacion', filtros.operacion);
    if (filtros.rol) qs.set('rol', filtros.rol);
    const s = qs.toString();
    return http('GET', s ? `auditoria?${s}` : 'auditoria');
  },

  intentarEliminarAuditoria: (idAuditoria) =>
    USE_MOCK
      ? run(() => mock.eliminarAuditoria(idAuditoria))
      : http('DELETE', `auditoria/${encodeURIComponent(idAuditoria)}`),

  demoPruebas: () => http('GET', 'demo/pruebas'),
  demoEjecutar: (id) => http('POST', `demo/ejecutar/${encodeURIComponent(id)}`),
  demoEjecutarTodas: () => http('POST', 'demo/ejecutar-todas'),

  productos: () =>
    USE_MOCK ? mockProductos() : http('GET', 'tienda/productos'),

  agregarAlCarrito: (idCliente, idPrenda, cantidad = 1) =>
    USE_MOCK
      ? mockAgregarAlCarrito(idCliente, idPrenda, cantidad)
      : http('POST', 'tienda/carrito/items', { idCliente, idPrenda, cantidad }),

  carrito: (idCliente) =>
    USE_MOCK ? mockCarrito(idCliente) : http('GET', `tienda/carrito/${idCliente}`),

  // El carrito, el pago, los pedidos y las consultas dependen de realizar_pedido y de los triggers:
  // solo funcionan con la base de datos real.
  carritoDetalle: (idCliente) =>
    soloBd(() => http('GET', `tienda/carrito/${idCliente}/detalle`)),

  cambiarCantidad: (idCliente, idItem, cantidad) =>
    soloBd(() => http('PUT', `tienda/carrito/${idCliente}/items/${idItem}`, { cantidad })),

  quitarDelCarrito: (idCliente, idItem) =>
    soloBd(() => http('DELETE', `tienda/carrito/${idCliente}/items/${idItem}`)),

  vendedoresPublicos: () => soloBd(() => http('GET', 'tienda/vendedores')),

  realizarPedido: (pedido) => soloBd(() => http('POST', 'tienda/pedidos', pedido)),

  misPedidos: (idCliente) => soloBd(() => http('GET', `tienda/clientes/${idCliente}/pedidos`)),

  pedirReembolso: (idPedido, datos) =>
    soloBd(() => http('POST', `tienda/pedidos/${idPedido}/reembolso`, datos)),

  calificarVendedor: (idPedido, datos) =>
    soloBd(() => http('POST', `tienda/pedidos/${idPedido}/calificacion`, datos)),

  consultas: () => soloBd(() => http('GET', 'consultas')),

  consulta: (numero) => soloBd(() => http('GET', `consultas/${numero}`)),

  // recurso: resumen | ventas | calificaciones | ofertas | prendas
  panelVendedor: (idVendedor, recurso) => soloBd(() => http('GET', `panel-vendedor/${idVendedor}/${recurso}`)),

  crearOferta: (idVendedor, datos) =>
    soloBd(() => http('POST', `panel-vendedor/${idVendedor}/ofertas`, datos)),

  cambiarOferta: (idVendedor, idOferta, datos) =>
    soloBd(() => http('PUT', `panel-vendedor/${idVendedor}/ofertas/${idOferta}`, datos)),

  eliminarOferta: (idVendedor, idOferta) =>
    soloBd(() => http('DELETE', `panel-vendedor/${idVendedor}/ofertas/${idOferta}`)),

  // recurso: prendas | categorias
  inventario: (recurso) => soloBd(() => http('GET', `inventario/${recurso}`)),

  ajustarStock: (idPrenda, cantidad) =>
    soloBd(() => http('POST', `inventario/prendas/${idPrenda}/ajuste`, { cantidad })),

  crearPrenda: (datos) => soloBd(() => http('POST', 'inventario/prendas', datos)),

  cambiarPrenda: (idPrenda, datos) => soloBd(() => http('PUT', `inventario/prendas/${idPrenda}`, datos)),

  crearCategoria: (datos) => soloBd(() => http('POST', 'inventario/categorias', datos)),

  perfil: () => soloBd(() => http('GET', 'tienda/perfil')),

  cambiarPerfil: (datos) => soloBd(() => http('PUT', 'tienda/perfil', datos)),

  cambiarContrasenia: (datos) => soloBd(() => http('PUT', 'tienda/perfil/contrasenia', datos)),

  notificaciones: () => soloBd(() => http('GET', 'tienda/notificaciones')),

  marcarNotificacion: (id, leida) => soloBd(() => http('PUT', `tienda/notificaciones/${id}`, { leida })),

  leerNotificaciones: () => soloBd(() => http('PUT', 'tienda/notificaciones')),

  fichaTienda: async () => {
    if (!USE_MOCK) return http('GET', 'tienda/ficha');
    const claves = ['prendas', 'categorias', 'ofertas', 'ofertasPrendas', 'vendedores', 'resenias', 'usuarios'];
    const { usuarios, ...d } = Object.fromEntries(await Promise.all(claves.map(async (k) => [k, await mock.list(k)])));
    const nombre = (id) => usuarios.find((u) => u.idUsuario === id)?.nombre;
    d.vendedores = d.vendedores.map((v) => ({ ...v, nombre: nombre(v.idVendedor) }));
    d.resenias = d.resenias.map((r) => ({ ...r, nombreCliente: nombre(r.idCliente) }));
    return d;
  },

  publicarResenia: (datos) => soloBd(() => http('POST', 'tienda/resenias', datos)),

  deseos: (idCliente) => soloBd(() => http('GET', `tienda/deseos/${idCliente}`)),

  agregarDeseo: (idCliente, idPrenda) => soloBd(() => http('PUT', `tienda/deseos/${idCliente}/${idPrenda}`)),

  quitarDeseo: (idCliente, idPrenda) => soloBd(() => http('DELETE', `tienda/deseos/${idCliente}/${idPrenda}`)),

  logout: () => (USE_MOCK ? Promise.resolve() : http('POST', 'auth/logout')),

  login: (credenciales) =>
    USE_MOCK
      ? run(() => {
          const users = mock.list('usuario');
          const u = users.find((x) => x.correo?.toLowerCase() === credenciales.correo?.trim().toLowerCase());
          if (!u) throw new Error('No existe una cuenta registrada con ese correo');
          if (u.contrasenia !== credenciales.contrasenia) throw new Error('Contraseña incorrecta');
          const esAdmin = mock.list('administrador').some((a) => a.id_administrador === u.id_usuario);
          const esVend = mock.list('vendedor').some((v) => v.id_vendedor === u.id_usuario);
          const rol = esAdmin ? 'ADMINISTRADOR' : esVend ? 'VENDEDOR' : 'CLIENTE';
          const carrito = rol === 'CLIENTE'
            ? mock.list('carrito').find((c) => c.id_cliente === u.id_usuario && c.estado_carrito === 'Activo')
            : null;
          return {
            idUsuario: u.id_usuario,
            nombre: u.nombre,
            correo: u.correo,
            rol,
            idCarritoActivo: carrito ? carrito.id_carrito : null,
            mensaje: 'Inicio de sesión exitoso (simulado)',
          };
        })
      : http('POST', 'auth/login', credenciales),

  // Registro público: siempre crea un usuario normal (CLIENTE).
  // Se ignora cualquier intento de enviar otro rol desde el navegador.
  registro: (datos) => {
    const payloadSeguro = {
      nombre: datos.nombre,
      correo: datos.correo,
      telefono: datos.telefono || null,
      contrasenia: datos.contrasenia,
      rol: 'CLIENTE',
      direccionEnvio: datos.direccionEnvio,
    };

    if (USE_MOCK) {
      return run(() => {
        const creado = mock.create('usuario', {
          nombre: payloadSeguro.nombre,
          correo: payloadSeguro.correo,
          contrasenia: payloadSeguro.contrasenia,
          telefono: payloadSeguro.telefono,
        });
        mock.create('cliente', {
          id_cliente: creado.id_usuario,
          direccion_envio: payloadSeguro.direccionEnvio,
        });
        const car = mock.create('carrito', {
          id_cliente: creado.id_usuario,
          estado_carrito: 'Activo',
        });
        mock.create('lista_deseos', { id_cliente: creado.id_usuario });
        return {
          idUsuario: creado.id_usuario,
          nombre: creado.nombre,
          correo: creado.correo,
          rol: 'CLIENTE',
          idCarritoActivo: car.id_carrito,
          mensaje: 'Cuenta creada correctamente (simulado)',
        };
      });
    }

    return http('POST', 'auth/registro', payloadSeguro);
  },

  // Verifica contra la base de datos cuál es el rol real del usuario
  // para evitar manipulación manual en localStorage.
verificarRolReal: async (usuario) => {
    if (!usuario?.idUsuario) return null;
    const id = Number(usuario.idUsuario);
    if (!USE_MOCK) {
      // El servidor responde quién es según la cookie de sesión, no según localStorage
      const sesion = await http('GET', 'auth/sesion').catch(() => null);
      return sesion && sesion.idUsuario === id ? sesion.rol : null;
    }
    try {
      const [admins, vendedores, clientes] = await Promise.all([
        api.list('administradores').catch(() => []),
        api.list('vendedores').catch(() => []),
        api.list('clientes').catch(() => []),
      ]);

      if ((admins || []).some((a) => Number(a.idAdministrador ?? a.id_administrador) === id)) {
        return 'ADMINISTRADOR';
      }
      if ((vendedores || []).some((v) => Number(v.idVendedor ?? v.id_vendedor) === id)) {
        return 'VENDEDOR';
      }
      if ((clientes || []).some((c) => Number(c.idCliente ?? c.id_cliente) === id)) {
        return 'CLIENTE';
      }
      return null;
    } catch {
      return null;
    }
  },
};