-- =====================================================================
-- 00_drop.sql — Deja la base de datos vacía para volver a crearla
-- Orden: vistas → tablas (hijas antes que padres) → funciones.
-- Los roles NO se borran aquí: son globales del servidor y 06_dcl.sql
-- los crea solo si no existen.
-- =====================================================================

DROP VIEW IF EXISTS v_auditoria,
                    v_comision_pedido,
                    v_vendedor_publico,
                    v_cliente_seguridad,
                    v_prendas_disponibles,
                    v_reporte_ventas_categoria,
                    v_detalle_pedidos_cliente;

DROP TABLE IF EXISTS Auditoria,
                     Reembolso,
                     Pago,
                     Calificacion_Vendedor,
                     Detalle_Pedido,
                     Pedido,
                     Resenia,
                     Lista_Deseos_Prenda,
                     Lista_Deseos,
                     Item_Carrito,
                     Carrito,
                     Oferta_Prenda,
                     Oferta,
                     Prenda,
                     Categoria,
                     Vendedor,
                     Administrador,
                     Cliente,
                     Notificacion,
                     Usuario;

DROP FUNCTION IF EXISTS realizar_pedido(INT, VARCHAR, INT),
                        fn_rn09_calcular_subtotal(),
                        fn_rn05_controlar_stock(),
                        fn_total_pedido(INT),
                        fn_rn09_validar_monto_pedido(),
                        fn_rn09_actualizar_monto_pedido(),
                        fn_rn11_rn12_validar_reembolso(),
                        fn_rn16_vaciar_carrito(),
                        fn_vendedor_calculados(),
                        fn_pedido_vendedor(),
                        fn_refrescar_vendedor(),
                        fn_validar_calificacion(),
                        fn_registrar_auditoria(),
                        fn_proteger_auditoria();
