// Datos iniciales del modo simulado: basados en una versión anterior de sql/04_seed.sql (el modo simulado no se usa en la demo)
const H = '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p';
const REG = '2026-10-02T08:00:00';
const nombres = ['Nicolas', 'Sergio', 'Sebastian', 'Julian', 'Angela'];

const usuarios = [];
nombres.forEach((n, i) => usuarios.push({ idUsuario: i + 1, nombre: n, correo: `admin${i + 1}@tienda.com`, contrasenia: H, telefono: `+57300111111${i + 1}`, fechaRegistro: REG }));
nombres.forEach((n, i) => usuarios.push({ idUsuario: i + 6, nombre: n, correo: `vendedor${i + 1}@tienda.com`, contrasenia: H, telefono: `+57300222222${i + 1}`, fechaRegistro: REG }));
nombres.forEach((n, i) => usuarios.push({ idUsuario: i + 11, nombre: n, correo: `cliente${i + 1}@gmail.com`, contrasenia: H, telefono: `+57300333333${i + 1}`, fechaRegistro: REG }));

const PEDIDO_FECHA = '2026-10-17T12:00:00';

export const SEED = {
  usuarios,
  administradores: [
    { idAdministrador: 1, nivelPermisos: 'SuperAdmin' },
    { idAdministrador: 2, nivelPermisos: 'Soporte' },
    { idAdministrador: 3, nivelPermisos: 'Inventario' },
    { idAdministrador: 4, nivelPermisos: 'Finanzas' },
    { idAdministrador: 5, nivelPermisos: 'Moderador' },
  ],
  vendedores: [
    { idVendedor: 6, reputacionPromedio: 4.8, comisionesAcumuladas: 150000, porcentajeComision: 5, activo: true },
    { idVendedor: 7, reputacionPromedio: 4.5, comisionesAcumuladas: 85000, porcentajeComision: 5, activo: true },
    { idVendedor: 8, reputacionPromedio: 4.9, comisionesAcumuladas: 210000, porcentajeComision: 5, activo: true },
    { idVendedor: 9, reputacionPromedio: 4.2, comisionesAcumuladas: 45000, porcentajeComision: 5, activo: true },
    { idVendedor: 10, reputacionPromedio: 5.0, comisionesAcumuladas: 310000, porcentajeComision: 5, activo: true },
  ],
  clientes: [
    { idCliente: 11, direccionEnvio: 'Calle 100 # 15-20, Bogotá' },
    { idCliente: 12, direccionEnvio: 'Carrera 7 # 45-10, Bogotá' },
    { idCliente: 13, direccionEnvio: 'Calle 26 # 68-90, Bogotá' },
    { idCliente: 14, direccionEnvio: 'Carrera 15 # 85-30, Bogotá' },
    { idCliente: 15, direccionEnvio: 'Calle 170 # 20-12, Bogotá' },
  ],
  notificaciones: [
    { idNotificacion: 1, idUsuario: 11, mensaje: 'Su pedido #1 ha sido enviado.', medioEnvio: 'Email', estadoLectura: true },
    { idNotificacion: 2, idUsuario: 12, mensaje: 'Su pago del pedido #2 fue aprobado.', medioEnvio: 'App', estadoLectura: true },
    { idNotificacion: 3, idUsuario: 13, mensaje: 'Nueva oferta disponible en camisetas.', medioEnvio: 'SMS', estadoLectura: false },
    { idNotificacion: 4, idUsuario: 14, mensaje: 'Su reembolso #4 está en proceso.', medioEnvio: 'Email', estadoLectura: false },
    { idNotificacion: 5, idUsuario: 15, mensaje: 'Bienvenido a la plataforma.', medioEnvio: 'App', estadoLectura: true },
  ],
  categorias: [
    { idCategoria: 1, nombreCategoria: 'Camisetas', idAdministrador: 1 },
    { idCategoria: 2, nombreCategoria: 'Pantalones', idAdministrador: 2 },
    { idCategoria: 3, nombreCategoria: 'Chaquetas', idAdministrador: 3 },
    { idCategoria: 4, nombreCategoria: 'Calzado', idAdministrador: 4 },
    { idCategoria: 5, nombreCategoria: 'Accesorios', idAdministrador: 5 },
  ],
  prendas: [
    { idPrenda: 1, idCategoria: 1, nombre: 'Pantalon', talla: 'M', color: 'Negro', precio: 45000, stock: 20, urlImagen: 'https://tienda.com/img/camisa-negra.jpg' },
    { idPrenda: 2, idCategoria: 2, nombre: 'Chaqueta', talla: '32', color: 'Azul', precio: 120000, stock: 15, urlImagen: 'https://tienda.com/img/jean-azul.jpg' },
    { idPrenda: 3, idCategoria: 3, nombre: 'Buso', talla: 'L', color: 'Verde', precio: 250000, stock: 8, urlImagen: 'https://tienda.com/img/chaqueta-verde.jpg' },
    { idPrenda: 4, idCategoria: 4, nombre: 'Zapatillas', talla: '41', color: 'Blanco', precio: 180000, stock: 10, urlImagen: 'https://tienda.com/img/tenis-blancos.jpg' },
    { idPrenda: 5, idCategoria: 5, nombre: 'Camiseta', talla: 'Única', color: 'Café', precio: 35000, stock: 30, urlImagen: 'https://tienda.com/img/cinturon-cafe.jpg' },
    { idPrenda: 6, idCategoria: 1, nombre: 'Medias', talla: 'S', color: 'Rojo', precio: 50000, stock: 15, urlImagen: 'https://tienda.com/img/camisa-roja.jpg' },
  ],
  ofertas: [
    { idOferta: 1, idVendedor: 6, fechaInicio: '2026-10-01', fechaFin: '2026-10-31', porcentajeDescuento: 15 },
    { idOferta: 2, idVendedor: 7, fechaInicio: '2026-10-05', fechaFin: '2026-10-25', porcentajeDescuento: 10 },
    { idOferta: 3, idVendedor: 8, fechaInicio: '2026-10-10', fechaFin: '2026-11-10', porcentajeDescuento: 20 },
    { idOferta: 4, idVendedor: 9, fechaInicio: '2026-10-15', fechaFin: '2026-10-20', porcentajeDescuento: 5 },
    { idOferta: 5, idVendedor: 10, fechaInicio: '2026-10-01', fechaFin: '2026-12-31', porcentajeDescuento: 25 },
  ],
  ofertasPrendas: [1, 2, 3, 4, 5].map((i) => ({ idOferta: i, idPrenda: i })),
  carritos: [
    { idCarrito: 1, idCliente: 11, estadoCarrito: 'Activo' },
    { idCarrito: 2, idCliente: 12, estadoCarrito: 'Inactivo' },
    { idCarrito: 3, idCliente: 13, estadoCarrito: 'Activo' },
    { idCarrito: 4, idCliente: 14, estadoCarrito: 'Abandonado' },
    { idCarrito: 5, idCliente: 15, estadoCarrito: 'Inactivo' },
  ],
  itemsCarrito: [
    { idCarrito: 1, idItemCarrito: 1, idPrenda: 1, cantidadAgregada: 2 },
    { idCarrito: 2, idItemCarrito: 1, idPrenda: 2, cantidadAgregada: 1 },
    { idCarrito: 3, idItemCarrito: 1, idPrenda: 3, cantidadAgregada: 1 },
    { idCarrito: 4, idItemCarrito: 1, idPrenda: 4, cantidadAgregada: 3 },
    { idCarrito: 5, idItemCarrito: 1, idPrenda: 5, cantidadAgregada: 2 },
  ],
  listasDeseos: [11, 12, 13, 14, 15].map((c, i) => ({ idLista: i + 1, idCliente: c, fechaCreacion: '2026-10-05T10:00:00' })),
  listasDeseosPrendas: [1, 2, 3, 4, 5].map((i) => ({ idLista: i, idPrenda: i })),
  resenias: [
    { idResenia: 1, idCliente: 11, idPrenda: 1, textoResenia: 'Excelente calidad de tela y ajuste perfecto.', puntuacion: 5 },
    { idResenia: 2, idCliente: 12, idPrenda: 2, textoResenia: 'El color azul es un poco más oscuro que en la foto.', puntuacion: 4 },
    { idResenia: 3, idCliente: 13, idPrenda: 3, textoResenia: 'Súper abrigadora y de muy buena costura.', puntuacion: 5 },
    { idResenia: 4, idCliente: 14, idPrenda: 4, textoResenia: 'Los tenis son cómodos pero la talla viene reducida.', puntuacion: 3 },
    { idResenia: 5, idCliente: 15, idPrenda: 5, textoResenia: 'Cinturón de cuero genuino, muy recomendado.', puntuacion: 5 },
  ],
  pedidos: [
    { idPedido: 1, idCliente: 11, idVendedor: 6, fechaPedido: PEDIDO_FECHA, montoTotal: 140250 },
    { idPedido: 2, idCliente: 12, idVendedor: 7, fechaPedido: PEDIDO_FECHA, montoTotal: 108000 },
    { idPedido: 3, idCliente: 13, idVendedor: 8, fechaPedido: PEDIDO_FECHA, montoTotal: 200000 },
    { idPedido: 4, idCliente: 14, idVendedor: 9, fechaPedido: PEDIDO_FECHA, montoTotal: 171000 },
    { idPedido: 5, idCliente: 15, idVendedor: 10, fechaPedido: PEDIDO_FECHA, montoTotal: 26250 },
  ],
  detallesPedido: [
    { idPedido: 1, idDetalle: 1, idPrenda: 1, idOferta: 1, cantidadSolicitada: 1, subtotal: 38250 },
    { idPedido: 2, idDetalle: 1, idPrenda: 2, idOferta: 2, cantidadSolicitada: 1, subtotal: 108000 },
    { idPedido: 3, idDetalle: 1, idPrenda: 3, idOferta: 3, cantidadSolicitada: 1, subtotal: 200000 },
    { idPedido: 4, idDetalle: 1, idPrenda: 4, idOferta: 4, cantidadSolicitada: 1, subtotal: 171000 },
    { idPedido: 5, idDetalle: 1, idPrenda: 5, idOferta: 5, cantidadSolicitada: 1, subtotal: 26250 },
  ],
  calificaciones: [
    { idCalificacion: 1, idPedido: 1, puntaje: 5, comentarioAsesoria: 'El vendedor respondió rápido todas mis dudas sobre la talla.' },
    { idCalificacion: 2, idPedido: 2, puntaje: 4, comentarioAsesoria: 'Atención correcta y entrega a tiempo.' },
    { idCalificacion: 3, idPedido: 3, puntaje: 5, comentarioAsesoria: 'Excelente servicio y amabilidad.' },
    { idCalificacion: 4, idPedido: 4, puntaje: 3, comentarioAsesoria: 'Demoró un poco en responder las preguntas.' },
    { idCalificacion: 5, idPedido: 5, puntaje: 5, comentarioAsesoria: 'Atención impecable y empaque de regalo perfecto.' },
  ],
  pagos: [
    { idPago: 1, idPedido: 1, metodoPago: 'Tarjeta_Credito', estadoTransaccion: 'Aprobado' },
    { idPago: 2, idPedido: 2, metodoPago: 'PSE', estadoTransaccion: 'Aprobado' },
    { idPago: 3, idPedido: 3, metodoPago: 'Efectivo', estadoTransaccion: 'Pendiente' },
    { idPago: 4, idPedido: 4, metodoPago: 'Tarjeta_Debito', estadoTransaccion: 'Rechazado' },
    { idPago: 5, idPedido: 5, metodoPago: 'PSE', estadoTransaccion: 'Aprobado' },
  ],
  reembolsos: [
    { idReembolso: 1, idPedido: 4, montoDevuelto: 171000, fechaSolicitud: '2026-10-18T14:30:00' },
    { idReembolso: 2, idPedido: 1, montoDevuelto: 38250, fechaSolicitud: '2026-10-19T09:15:00' },
    { idReembolso: 3, idPedido: 2, montoDevuelto: 108000, fechaSolicitud: '2026-10-20T11:00:00' },
    { idReembolso: 4, idPedido: 3, montoDevuelto: 200000, fechaSolicitud: '2026-10-21T16:45:00' },
    { idReembolso: 5, idPedido: 5, montoDevuelto: 26250, fechaSolicitud: '2026-10-22T10:20:00' },
  ],
  auditoria: [
    {
      idAuditoria: 1,
      tablaAfectada: 'Usuario',
      operacion: 'INSERT',
      idRegistro: 18,
      rolBd: 'vilka_app',
      fechaEvento: '2026-11-01T12:00:00',
      datosAnteriores: null,
      datosNuevos: { id_usuario: 18, nombre: 'Camila', correo: 'cliente8@gmail.com', telefono: '+573003333338', fecha_registro: '2026-11-01T12:00:00' },
    },
    {
      idAuditoria: 2,
      tablaAfectada: 'Oferta',
      operacion: 'UPDATE',
      idRegistro: 3,
      rolBd: 'vilka_inventario',
      fechaEvento: '2026-11-05T09:30:00',
      datosAnteriores: { id_oferta: 3, id_vendedor: 8, fecha_inicio: '2026-10-10', fecha_fin: '2026-11-30', porcentaje_descuento: 20 },
      datosNuevos: { id_oferta: 3, id_vendedor: 8, fecha_inicio: '2026-10-10', fecha_fin: '2026-12-20', porcentaje_descuento: 20 },
    },
    {
      idAuditoria: 3,
      tablaAfectada: 'Prenda',
      operacion: 'UPDATE',
      idRegistro: 11,
      rolBd: 'vilka_inventario',
      fechaEvento: '2026-11-10T14:15:00',
      datosAnteriores: { id_prenda: 11, id_categoria: 3, nombre: 'Chaqueta denim', talla: 'M', color: 'Azul', precio: 165000, stock: 7 },
      datosNuevos: { id_prenda: 11, id_categoria: 3, nombre: 'Chaqueta denim', talla: 'M', color: 'Azul', precio: 160000, stock: 7 },
    },
    {
      idAuditoria: 4,
      tablaAfectada: 'Reembolso',
      operacion: 'INSERT',
      idRegistro: 4,
      rolBd: 'vilka_app',
      fechaEvento: '2026-11-16T16:45:00',
      datosAnteriores: null,
      datosNuevos: { id_reembolso: 4, id_pedido: 10, monto_devuelto: 128000, fecha_solicitud: '2026-11-16T16:45:00' },
    },
    {
      idAuditoria: 5,
      tablaAfectada: 'Prenda',
      operacion: 'UPDATE',
      idRegistro: 2,
      rolBd: 'vilka_app',
      fechaEvento: '2026-11-23T18:25:00',
      datosAnteriores: { id_prenda: 2, id_categoria: 2, nombre: 'Jean slim', talla: '32', color: 'Azul', precio: 120000, stock: 16 },
      datosNuevos: { id_prenda: 2, id_categoria: 2, nombre: 'Jean slim', talla: '32', color: 'Azul', precio: 120000, stock: 15 },
    },
  ],
};
