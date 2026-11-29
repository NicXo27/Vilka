-- =====================================================================
-- 06_dcl.sql — Roles, usuarios y permisos mínimos (laboratorio semana 13)
--
-- Los roles son globales del servidor PostgreSQL (no de la base de datos):
-- se crean solo si no existen, para poder ejecutar el script varias veces.
-- Las contraseñas son de ejemplo: no subir contraseñas reales al repositorio.
-- =====================================================================

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL TABLES	IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC;
 
 
-- ---------------------------------------------------------------------
-- 1. Roles y usuarios (CREATE USER = CREATE ROLE + LOGIN)
-- ---------------------------------------------------------------------
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'rol_lectura') THEN
        CREATE ROLE rol_lectura;                                      -- rol de grupo, sin LOGIN
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'vilka_app') THEN
        CREATE USER vilka_app        PASSWORD 'cambiar_esta_clave';   -- backend de la tienda
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'vilka_reportes') THEN
        CREATE USER vilka_reportes   PASSWORD 'cambiar_esta_clave';   -- analista / reportes
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'vilka_inventario') THEN
        CREATE USER vilka_inventario PASSWORD 'cambiar_esta_clave';   -- gestor de catálogo
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'vilka_admin') THEN
        CREATE USER vilka_admin      PASSWORD 'cambiar_esta_clave';   -- panel de administración
    END IF;
END
$$;

GRANT rol_lectura TO vilka_reportes;

-- Todos necesitan poder "entrar" al esquema public
GRANT USAGE ON SCHEMA public TO vilka_app, rol_lectura, vilka_inventario, vilka_admin;
 
 
-- ---------------------------------------------------------------------
-- 2. Usuario de operación (vilka_app): solo lo que hace la tienda
-- ---------------------------------------------------------------------
 
-- 2.1 Catálogo: el cliente solo navega, no modifica
GRANT SELECT ON Categoria, Prenda, Oferta, Oferta_Prenda TO vilka_app;
-- Al confirmar un pedido la app descuenta inventario (solo la columna Stock)
GRANT UPDATE (Stock) ON Prenda TO vilka_app;
 
-- 2.2 Registro, inicio de sesión y perfil del cliente
GRANT SELECT, INSERT ON Usuario TO vilka_app;
GRANT UPDATE (Nombre, Telefono, Contrasenia) ON Usuario TO vilka_app;
GRANT SELECT, INSERT ON Cliente TO vilka_app;
GRANT UPDATE (Direccion_Envio) ON Cliente TO vilka_app;
 
-- 2.3 Carrito y lista de deseos (el cliente sí puede quitar artículos)
GRANT SELECT, INSERT ON Carrito TO vilka_app;
GRANT UPDATE (Estado_Carrito) ON Carrito TO vilka_app;
GRANT SELECT, INSERT, DELETE ON Item_Carrito TO vilka_app;
GRANT UPDATE (Cantidad_Agregada) ON Item_Carrito TO vilka_app;
GRANT SELECT, INSERT ON Lista_Deseos TO vilka_app;
GRANT SELECT, INSERT, DELETE ON Lista_Deseos_Prenda TO vilka_app;
 
-- 2.4 Compra: pedido, detalle, pago, reembolso, calificación y reseña
-- 	(sin DELETE: un pedido o un pago nunca se borra desde la app)
GRANT SELECT, INSERT ON Pedido, Detalle_Pedido, Pago, Reembolso,
                    	Calificacion_Vendedor, Resenia TO vilka_app;
GRANT UPDATE (Estado_Transaccion) ON Pago TO vilka_app;
 
-- 2.5 Notificaciones
GRANT SELECT, INSERT ON Notificacion TO vilka_app;
GRANT UPDATE (Estado_Lectura) ON Notificacion TO vilka_app;
 
-- 2.6 Secuencias de las columnas SERIAL donde la app inserta
-- 	(sin USAGE en la secuencia, el INSERT falla)
GRANT USAGE ON SEQUENCE
    usuario_id_usuario_seq,
    notificacion_id_notificacion_seq,
    carrito_id_carrito_seq,
    lista_deseos_id_lista_seq,
    resenia_id_resenia_seq,
    pedido_id_pedido_seq,
    pago_id_pago_seq,
    reembolso_id_reembolso_seq,
    calificacion_vendedor_id_calificacion_seq
TO vilka_app;
 
-- 2.7 Vistas que usa la app
--     v_vendedor_publico: la tienda muestra la reputación del vendedor (RF-05)
--     sin acceso a la tabla Vendedor, que guarda las comisiones.
GRANT SELECT ON v_detalle_pedidos_cliente, v_prendas_disponibles, v_vendedor_publico TO vilka_app;

-- 2.8 Compra completa en una transacción (RN-05, RN-09, RN-16)
GRANT EXECUTE ON FUNCTION realizar_pedido(INT, VARCHAR, INT) TO vilka_app;

-- Lo que vilka_app NO tiene, a propósito:
--   * Administrador y Vendedor (Nivel_Permisos, Comisiones_Acumuladas)
--   * DELETE en Usuario, Pedido, Pago, Prenda, Resenia...
--   * INSERT/UPDATE en Categoria, Oferta, Precio de Prenda
 
 
-- ---------------------------------------------------------------------
-- 3. Solo lectura (rol_lectura → vilka_reportes): solo vistas
--    Ninguna tabla base: Usuario guarda Contrasenia, Correo y Telefono.
-- ---------------------------------------------------------------------
--    v_prendas_disponibles y v_vendedor_publico no tienen datos sensibles:
--    el analista las necesita para los reportes de inventario y de vendedores.
GRANT SELECT ON v_reporte_ventas_categoria,
            	v_detalle_pedidos_cliente,
            	v_cliente_seguridad,
            	v_prendas_disponibles,
            	v_vendedor_publico,
            	v_comision_pedido,
            	v_auditoria
TO rol_lectura;
 
 
-- ---------------------------------------------------------------------
-- 4. (Opcional) Gestor de catálogo (vilka_inventario)
--    Administra prendas, categorías y ofertas; no ve clientes ni pagos.
-- ---------------------------------------------------------------------
GRANT SELECT, INSERT ON Categoria, Prenda, Oferta TO vilka_inventario;
GRANT UPDATE (Nombre_Categoria)                	ON Categoria TO vilka_inventario;
GRANT UPDATE (Nombre, Precio, Stock, URL_Imagen)   ON Prenda	TO vilka_inventario;
GRANT UPDATE (Fecha_Fin, Porcentaje_Descuento) 	ON Oferta	TO vilka_inventario;
GRANT SELECT, INSERT, DELETE ON Oferta_Prenda TO vilka_inventario;
GRANT USAGE ON SEQUENCE categoria_id_categoria_seq,
                    	prenda_id_prenda_seq,
                    	oferta_id_oferta_seq
TO vilka_inventario;
GRANT SELECT ON v_reporte_ventas_categoria, v_prendas_disponibles TO vilka_inventario;


-- ---------------------------------------------------------------------
-- 5. Panel de administración (vilka_admin)
--    Lo usa el panel que gestiona las 19 tablas: lee y modifica datos,
--    pero NO es superusuario ni dueño de las tablas. No puede crear,
--    alterar ni borrar tablas, desactivar triggers ni cambiar permisos,
--    así que las reglas de negocio (CHECK, FK y triggers) se le aplican
--    igual que a la tienda.
-- ---------------------------------------------------------------------
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO vilka_admin;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO vilka_admin;

-- RNF-05: la auditoría es inmutable y solo la alimentan los triggers del sistema;
-- ni siquiera vilka_admin puede insertar a mano, editar ni eliminar su historial.
REVOKE INSERT, UPDATE, DELETE ON Auditoria FROM vilka_admin;




