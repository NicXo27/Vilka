// =====================================================================
// Descripción de las tablas de la base de datos Vilka.
// Toda la interfaz (listados, formularios, validaciones) se genera a
// partir de este archivo. Si cambias una tabla en el SQL, cámbiala aquí.
//
// Los nombres de campo están en camelCase porque es como Spring Boot
// (Jackson) serializa los atributos de las entidades/DTOs en Java:
//   ID_Usuario  ->  idUsuario      Fecha_Registro -> fechaRegistro
//
// Tipos de campo: text, email, password, textarea, int, decimal, date,
//                 datetime, bool, select, fk
// Propiedades:
//   pk        -> forma parte de la clave primaria
//   auto      -> SERIAL: lo genera la base de datos (no se envía al crear)
//   readonly  -> lo pone la BD (DEFAULT CURRENT_TIMESTAMP), solo lectura
//   ref       -> tabla referenciada (FK)   onDelete -> cascade|restrict|setnull
//   unique    -> restricción UNIQUE
//   hidden    -> no se muestra en el listado (p. ej. contraseñas)
// =====================================================================

const passwordCheck = (v) => {
  // Igual que chk_constraseña: 8..100 caracteres, una mayúscula y un número
  if (!v) return null;
  if (v.length < 8 || v.length > 100) return 'Debe tener entre 8 y 100 caracteres';
  if (!/[A-Z]/.test(v)) return 'Debe contener al menos una letra mayúscula';
  if (!/[0-9]/.test(v)) return 'Debe contener al menos un número';
  return null;
};

const userName = (ctx, id) => {
  const u = (ctx.usuarios || []).find((x) => x.idUsuario === id);
  return u ? `${u.nombre} · ${u.correo}` : `Usuario #${id}`;
};

export const TABLES = {
  // ---------------------------------------------------------- Usuarios
  usuarios: {
    label: 'Usuarios',
    singular: 'usuario',
    endpoint: 'usuarios',
    group: 'Usuarios',
    fields: [
      { name: 'idUsuario', label: 'ID', type: 'int', pk: true, auto: true },
      { name: 'nombre', label: 'Nombre', type: 'text', required: true, maxLength: 100 },
      { name: 'correo', label: 'Correo', type: 'email', required: true, unique: true, maxLength: 100 },
      { name: 'contrasenia', label: 'Contraseña', type: 'password', required: true, hidden: true, validate: passwordCheck },
      { name: 'telefono', label: 'Teléfono', type: 'text', maxLength: 20 },
      { name: 'fechaRegistro', label: 'Fecha de registro', type: 'datetime', readonly: true },
    ],
    display: (r) => `${r.nombre} · ${r.correo}`,
  },

  clientes: {
    label: 'Clientes',
    singular: 'cliente',
    endpoint: 'clientes',
    group: 'Usuarios',
    description: 'Subtipo de Usuario. El ID debe ser el de un usuario existente.',
    fields: [
      { name: 'idCliente', label: 'Usuario', type: 'fk', ref: 'usuarios', pk: true, required: true, onDelete: 'cascade' },
      { name: 'direccionEnvio', label: 'Dirección de envío', type: 'text', required: true, maxLength: 255 },
    ],
    labelDeps: ['usuarios'],
    display: (r, ctx) => userName(ctx, r.idCliente),
  },

  vendedores: {
    label: 'Vendedores',
    singular: 'vendedor',
    endpoint: 'vendedores',
    group: 'Usuarios',
    description: 'Subtipo de Usuario. El ID debe ser el de un usuario existente.',
    fields: [
      { name: 'idVendedor', label: 'Usuario', type: 'fk', ref: 'usuarios', pk: true, required: true, onDelete: 'cascade' },
      { name: 'reputacionPromedio', label: 'Reputación (la calcula la BD)', type: 'decimal', readonly: true, default: 0 },
      { name: 'comisionesAcumuladas', label: 'Comisiones (las calcula la BD)', type: 'decimal', readonly: true, default: 0, money: true },
      { name: 'porcentajeComision', label: '% comisión', type: 'decimal', required: true, min: 0, max: 100, step: 0.01, default: 5 },
      { name: 'activo', label: 'Activo', type: 'bool', default: true },
    ],
    labelDeps: ['usuarios'],
    display: (r, ctx) => userName(ctx, r.idVendedor),
  },

  administradores: {
    label: 'Administradores',
    singular: 'administrador',
    endpoint: 'administradores',
    group: 'Usuarios',
    description: 'Subtipo de Usuario. El ID debe ser el de un usuario existente.',
    fields: [
      { name: 'idAdministrador', label: 'Usuario', type: 'fk', ref: 'usuarios', pk: true, required: true, onDelete: 'cascade' },
      { name: 'nivelPermisos', label: 'Nivel de permisos', type: 'text', required: true, maxLength: 50 },
    ],
    labelDeps: ['usuarios'],
    display: (r, ctx) => userName(ctx, r.idAdministrador),
  },

  notificaciones: {
    label: 'Notificaciones',
    singular: 'notificación',
    endpoint: 'notificaciones',
    group: 'Usuarios',
    fields: [
      { name: 'idNotificacion', label: 'ID', type: 'int', pk: true, auto: true },
      { name: 'idUsuario', label: 'Usuario', type: 'fk', ref: 'usuarios', required: true, onDelete: 'cascade' },
      { name: 'mensaje', label: 'Mensaje', type: 'textarea', required: true },
      { name: 'medioEnvio', label: 'Medio de envío', type: 'select', options: ['Email', 'App', 'SMS'] },
      { name: 'estadoLectura', label: 'Leída', type: 'bool', default: false },
    ],
  },

  // ---------------------------------------------------------- Catálogo
  categorias: {
    label: 'Categorías',
    singular: 'categoría',
    endpoint: 'categorias',
    group: 'Catálogo',
    fields: [
      { name: 'idCategoria', label: 'ID', type: 'int', pk: true, auto: true },
      { name: 'nombreCategoria', label: 'Nombre', type: 'text', required: true, maxLength: 100 },
      { name: 'idAdministrador', label: 'Administrador', type: 'fk', ref: 'administradores', onDelete: 'setnull' },
    ],
    display: (r) => r.nombreCategoria,
  },

  prendas: {
    label: 'Prendas',
    singular: 'prenda',
    endpoint: 'prendas',
    group: 'Catálogo',
    fields: [
      { name: 'idPrenda', label: 'ID', type: 'int', pk: true, auto: true },
      { name: 'idCategoria', label: 'Categoría', type: 'fk', ref: 'categorias', required: true, onDelete: 'setnull' },
      { name: 'nombre', label: 'Nombre', type: 'text', required: true, maxLength: 100 },
      { name: 'talla', label: 'Talla', type: 'text', required: true, maxLength: 10 },
      { name: 'color', label: 'Color', type: 'text', required: true, maxLength: 50 },
      { name: 'precio', label: 'Precio', type: 'decimal', required: true, min: 0.01, step: 0.01, money: true },
      { name: 'stock', label: 'Stock', type: 'int', required: true, min: 0, default: 0 },
      { name: 'urlImagen', label: 'URL imagen', type: 'text', maxLength: 255, hidden: true },
    ],
    display: (r) => `${r.nombre} · ${r.talla} · ${r.color}`,
  },

  ofertas: {
    label: 'Ofertas',
    singular: 'oferta',
    endpoint: 'ofertas',
    group: 'Catálogo',
    fields: [
      { name: 'idOferta', label: 'ID', type: 'int', pk: true, auto: true },
      { name: 'idVendedor', label: 'Vendedor', type: 'fk', ref: 'vendedores', required: true, onDelete: 'cascade' },
      { name: 'fechaInicio', label: 'Inicio', type: 'date', required: true },
      { name: 'fechaFin', label: 'Fin', type: 'date', required: true },
      { name: 'porcentajeDescuento', label: '% Descuento', type: 'decimal', required: true, min: 1, max: 100, step: 0.01 },
    ],
    validateRow: (v) => (v.fechaInicio && v.fechaFin && v.fechaFin < v.fechaInicio ? 'La fecha fin no puede ser anterior a la fecha de inicio' : null),
    display: (r) => `Oferta #${r.idOferta} · ${r.porcentajeDescuento}%`,
  },

  ofertasPrendas: {
    label: 'Prendas en oferta',
    singular: 'asociación oferta–prenda',
    endpoint: 'ofertas-prendas',
    group: 'Catálogo',
    junction: true,
    fields: [
      { name: 'idOferta', label: 'Oferta', type: 'fk', ref: 'ofertas', pk: true, required: true, onDelete: 'cascade' },
      { name: 'idPrenda', label: 'Prenda', type: 'fk', ref: 'prendas', pk: true, required: true, onDelete: 'cascade' },
    ],
  },

  // ---------------------------------------------------------- Compras
  carritos: {
    label: 'Carritos',
    singular: 'carrito',
    endpoint: 'carritos',
    group: 'Carrito y deseos',
    fields: [
      { name: 'idCarrito', label: 'ID', type: 'int', pk: true, auto: true },
      { name: 'idCliente', label: 'Cliente', type: 'fk', ref: 'clientes', required: true, onDelete: 'cascade' },
      { name: 'estadoCarrito', label: 'Estado', type: 'select', required: true, options: ['Activo', 'Inactivo', 'Abandonado'], default: 'Activo' },
    ],
    display: (r) => `Carrito #${r.idCarrito}`,
  },

  itemsCarrito: {
    label: 'Ítems de carrito',
    singular: 'ítem de carrito',
    endpoint: 'items-carrito',
    group: 'Carrito y deseos',
    description: 'Entidad débil: la clave es (carrito, número de ítem).',
    fields: [
      { name: 'idCarrito', label: 'Carrito', type: 'fk', ref: 'carritos', pk: true, required: true, onDelete: 'cascade' },
      { name: 'idItemCarrito', label: 'N.º ítem', type: 'int', pk: true, required: true, min: 1 },
      { name: 'idPrenda', label: 'Prenda', type: 'fk', ref: 'prendas', required: true, onDelete: 'restrict' },
      { name: 'cantidadAgregada', label: 'Cantidad', type: 'int', required: true, min: 1, default: 1 },
    ],
  },

  listasDeseos: {
    label: 'Listas de deseos',
    singular: 'lista de deseos',
    endpoint: 'listas-deseos',
    group: 'Carrito y deseos',
    fields: [
      { name: 'idLista', label: 'ID', type: 'int', pk: true, auto: true },
      { name: 'idCliente', label: 'Cliente', type: 'fk', ref: 'clientes', required: true, onDelete: 'cascade' },
      { name: 'fechaCreacion', label: 'Creada', type: 'datetime', readonly: true },
    ],
    display: (r) => `Lista #${r.idLista}`,
  },

  listasDeseosPrendas: {
    label: 'Prendas en listas',
    singular: 'prenda en lista',
    endpoint: 'listas-deseos-prendas',
    group: 'Carrito y deseos',
    junction: true,
    fields: [
      { name: 'idLista', label: 'Lista', type: 'fk', ref: 'listasDeseos', pk: true, required: true, onDelete: 'cascade' },
      { name: 'idPrenda', label: 'Prenda', type: 'fk', ref: 'prendas', pk: true, required: true, onDelete: 'cascade' },
    ],
  },

  resenias: {
    label: 'Reseñas',
    singular: 'reseña',
    endpoint: 'resenias',
    group: 'Carrito y deseos',
    fields: [
      { name: 'idResenia', label: 'ID', type: 'int', pk: true, auto: true },
      { name: 'idCliente', label: 'Cliente', type: 'fk', ref: 'clientes', required: true, onDelete: 'cascade' },
      { name: 'idPrenda', label: 'Prenda', type: 'fk', ref: 'prendas', required: true, onDelete: 'cascade' },
      { name: 'textoResenia', label: 'Reseña', type: 'textarea', required: true },
      { name: 'puntuacion', label: 'Puntuación', type: 'int', required: true, min: 1, max: 5, stars: true },
    ],
  },

  // ---------------------------------------------------------- Pedidos
  pedidos: {
    label: 'Pedidos',
    singular: 'pedido',
    endpoint: 'pedidos',
    group: 'Pedidos y pagos',
    fields: [
      { name: 'idPedido', label: 'ID', type: 'int', pk: true, auto: true },
      { name: 'idCliente', label: 'Cliente', type: 'fk', ref: 'clientes', required: true, onDelete: 'restrict' },
      { name: 'idVendedor', label: 'Vendedor', type: 'fk', ref: 'vendedores', onDelete: 'setnull' },
      { name: 'fechaPedido', label: 'Fecha', type: 'datetime', readonly: true },
      { name: 'montoTotal', label: 'Monto total (lo calcula la BD)', type: 'decimal', readonly: true, money: true },
      { name: 'porcentajeComision', label: '% comisión (lo fija la BD)', type: 'decimal', readonly: true, default: 0 },
    ],
    display: (r) => `Pedido #${r.idPedido}`,
  },

  detallesPedido: {
    label: 'Detalles de pedido',
    singular: 'detalle de pedido',
    endpoint: 'detalles-pedido',
    group: 'Pedidos y pagos',
    description: 'Entidad débil: la clave es (pedido, número de detalle).',
    fields: [
      { name: 'idPedido', label: 'Pedido', type: 'fk', ref: 'pedidos', pk: true, required: true, onDelete: 'cascade' },
      { name: 'idDetalle', label: 'N.º detalle', type: 'int', pk: true, required: true, min: 1 },
      { name: 'idPrenda', label: 'Prenda', type: 'fk', ref: 'prendas', required: true, onDelete: 'restrict' },
      { name: 'idOferta', label: 'Oferta', type: 'fk', ref: 'ofertas', onDelete: 'setnull' },
      { name: 'cantidadSolicitada', label: 'Cantidad', type: 'int', required: true, min: 1 },
      { name: 'subtotal', label: 'Subtotal (lo calcula la BD)', type: 'decimal', readonly: true, money: true },
    ],
  },

  pagos: {
    label: 'Pagos',
    singular: 'pago',
    endpoint: 'pagos',
    group: 'Pedidos y pagos',
    fields: [
      { name: 'idPago', label: 'ID', type: 'int', pk: true, auto: true },
      { name: 'idPedido', label: 'Pedido', type: 'fk', ref: 'pedidos', required: true, unique: true, onDelete: 'restrict' },
      { name: 'metodoPago', label: 'Método', type: 'select', required: true, options: ['Tarjeta_Credito', 'Tarjeta_Debito', 'PSE', 'Efectivo'] },
      { name: 'estadoTransaccion', label: 'Estado', type: 'select', required: true, options: ['Aprobado', 'Pendiente', 'Rechazado'], badge: true },
    ],
  },

  reembolsos: {
    label: 'Reembolsos',
    singular: 'reembolso',
    endpoint: 'reembolsos',
    group: 'Pedidos y pagos',
    fields: [
      { name: 'idReembolso', label: 'ID', type: 'int', pk: true, auto: true },
      { name: 'idPedido', label: 'Pedido', type: 'fk', ref: 'pedidos', required: true, unique: true, onDelete: 'restrict' },
      { name: 'montoDevuelto', label: 'Monto devuelto', type: 'decimal', required: true, min: 0, step: 0.01, money: true },
      { name: 'fechaSolicitud', label: 'Fecha de solicitud', type: 'datetime', readonly: true },
    ],
  },

  calificaciones: {
    label: 'Calificaciones a vendedores',
    singular: 'calificación',
    endpoint: 'calificaciones-vendedor',
    group: 'Pedidos y pagos',
    fields: [
      { name: 'idCalificacion', label: 'ID', type: 'int', pk: true, auto: true },
      { name: 'idPedido', label: 'Pedido', type: 'fk', ref: 'pedidos', required: true, unique: true, onDelete: 'cascade' },
      { name: 'puntaje', label: 'Puntaje', type: 'int', required: true, min: 1, max: 5, stars: true },
      { name: 'comentarioAsesoria', label: 'Comentario', type: 'textarea' },
    ],
  },
};

// Vistas SQL (solo lectura)
export const VIEWS = {
  ventasCategoria: {
    label: 'Ventas por categoría',
    sqlName: 'v_reporte_ventas_categoria',
    endpoint: 'reportes/ventas-categoria',
    columns: [
      { name: 'categoria', label: 'Categoría' },
      { name: 'totalPrendasCatalogo', label: 'Prendas en catálogo', type: 'int' },
      { name: 'unidadesVendidas', label: 'Unidades vendidas', type: 'int' },
      { name: 'ingresosTotales', label: 'Ingresos', type: 'decimal', money: true },
      { name: 'precioPromedioPrenda', label: 'Precio promedio', type: 'decimal', money: true },
    ],
  },
  detallePedidos: {
    label: 'Detalle de pedidos por cliente',
    sqlName: 'v_detalle_pedidos_cliente',
    endpoint: 'reportes/detalle-pedidos',
    columns: [
      { name: 'idPedido', label: 'Pedido', type: 'int' },
      { name: 'clienteNombre', label: 'Cliente' },
      { name: 'producto', label: 'Producto' },
      { name: 'talla', label: 'Talla' },
      { name: 'color', label: 'Color' },
      { name: 'cantidad', label: 'Cantidad', type: 'int' },
      { name: 'subtotal', label: 'Subtotal', type: 'decimal', money: true },
      { name: 'fechaPedido', label: 'Fecha', type: 'datetime' },
    ],
  },
  prendasDisponibles: {
    label: 'Prendas disponibles',
    sqlName: 'v_prendas_disponibles',
    endpoint: 'reportes/prendas-disponibles',
    columns: [
      { name: 'idPrenda', label: 'ID', type: 'int' },
      { name: 'idCategoria', label: 'Categoría', type: 'int' },
      { name: 'nombre', label: 'Nombre' },
      { name: 'talla', label: 'Talla' },
      { name: 'color', label: 'Color' },
      { name: 'precio', label: 'Precio', type: 'decimal', money: true },
      { name: 'stock', label: 'Stock', type: 'int' },
    ],
  },
  clientesSeguridad: {
    label: 'Clientes (vista segura)',
    sqlName: 'v_cliente_seguridad',
    endpoint: 'reportes/clientes',
    columns: [
      { name: 'idCliente', label: 'ID', type: 'int' },
      { name: 'clienteNombre', label: 'Nombre' },
      { name: 'direccionEnvio', label: 'Dirección de envío' },
    ],
  },
};

// ---------------------------------------------------------- utilidades
export const pkFields = (t) => t.fields.filter((f) => f.pk);
export const pkOf = (t, row) => pkFields(t).map((f) => row[f.name]);
export const sameKey = (t, a, b) => pkFields(t).every((f) => a[f.name] === b[f.name]);

// Tablas que hay que cargar para mostrar los nombres de las FK de una tabla
export function dependenciesOf(tableKey) {
  const out = new Set();
  const visit = (k) => {
    const t = TABLES[k];
    t.fields.filter((f) => f.ref).forEach((f) => {
      if (!out.has(f.ref)) {
        out.add(f.ref);
        (TABLES[f.ref].labelDeps || []).forEach((d) => out.add(d));
      }
    });
  };
  visit(tableKey);
  (TABLES[tableKey].labelDeps || []).forEach((d) => out.add(d));
  out.delete(tableKey);
  return [...out];
}

// Texto que se muestra para una fila referenciada por una FK
export function refLabel(refKey, id, ctx) {
  if (id === null || id === undefined || id === '') return '—';
  const t = TABLES[refKey];
  const pk = pkFields(t)[0].name;
  const row = (ctx[refKey] || []).find((r) => r[pk] === id);
  if (!row) return `#${id}`;
  return t.display ? t.display(row, ctx) : `#${id}`;
}

export const GROUPS = [...new Set(Object.values(TABLES).map((t) => t.group))];
