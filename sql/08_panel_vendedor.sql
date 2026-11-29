-- =====================================================================
-- 08_panel_vendedor.sql — Rol vilka_vendedor y seguridad a nivel de fila (P-03)
--
-- Todos los vendedores comparten el rol vilka_vendedor. El backend indica
-- cuál es en cada transacción:
--     SELECT set_config('vilka.id_vendedor', '8', true);
-- y PostgreSQL solo le deja ver y cambiar lo suyo. Sin ese valor no ve nada.
-- =====================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'vilka_vendedor') THEN
        CREATE USER vilka_vendedor PASSWORD 'cambiar_esta_clave';   -- panel del vendedor
    END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO vilka_vendedor;

-- ---------------------------------------------------------------------
-- 1. Funciones de apoyo
-- ---------------------------------------------------------------------
-- Vendedor de la transacción actual (NULL si no se indicó)
CREATE OR REPLACE FUNCTION fn_vendedor_actual()
RETURNS INT
LANGUAGE sql
STABLE
AS $$
    SELECT NULLIF(current_setting('vilka.id_vendedor', true), '')::INT;
$$;

-- SECURITY DEFINER: vilka_vendedor no puede leer las tablas Vendedor ni Detalle_Pedido
CREATE OR REPLACE FUNCTION fn_vendedor_actual_activo()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (SELECT 1 FROM Vendedor WHERE ID_Vendedor = fn_vendedor_actual() AND Activo);
$$;

CREATE OR REPLACE FUNCTION fn_oferta_usada(p_id_oferta INT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (SELECT 1 FROM Detalle_Pedido WHERE ID_Oferta = p_id_oferta);
$$;

REVOKE EXECUTE ON FUNCTION fn_vendedor_actual_activo(), fn_oferta_usada(INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION fn_vendedor_actual_activo(), fn_oferta_usada(INT) TO vilka_vendedor;

-- ---------------------------------------------------------------------
-- 2. Vistas propias: sin acceso a las tablas de clientes, pedidos o pagos.
--    security_barrier: el filtro por vendedor se aplica antes que cualquier
--    otra condición de la consulta.
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW v_mi_resumen WITH (security_barrier) AS
SELECT v.ID_Vendedor,
       u.Nombre,
       v.Activo,
       v.Porcentaje_Comision,
       v.Reputacion_Promedio,
       (SELECT COUNT(*) FROM Calificacion_Vendedor c JOIN Pedido p ON p.ID_Pedido = c.ID_Pedido
         WHERE p.ID_Vendedor = v.ID_Vendedor) AS total_calificaciones,
       (SELECT COUNT(*) FROM v_venta x WHERE x.ID_Vendedor = v.ID_Vendedor) AS ventas,
       v.Comisiones_Acumuladas,
       (SELECT COALESCE(SUM(c.comision), 0) FROM v_comision_pedido c
         WHERE c.ID_Vendedor = v.ID_Vendedor
           AND c.Fecha_Pedido >= DATE_TRUNC('quarter', CURRENT_DATE)
           AND c.Fecha_Pedido <  DATE_TRUNC('quarter', CURRENT_DATE) + INTERVAL '3 months') AS comision_trimestre
FROM Vendedor v
JOIN Usuario u ON u.ID_Usuario = v.ID_Vendedor
WHERE v.ID_Vendedor = fn_vendedor_actual();

-- Pedidos en los que asesoró. Un pago no aprobado todavía no genera comisión.
CREATE OR REPLACE VIEW v_mis_ventas WITH (security_barrier) AS
SELECT p.ID_Pedido,
       p.Fecha_Pedido,
       u.Nombre AS cliente,
       (SELECT STRING_AGG(dp.Cantidad_Solicitada || ' × ' || pr.Nombre, ', ' ORDER BY dp.ID_Detalle)
          FROM Detalle_Pedido dp JOIN Prenda pr ON pr.ID_Prenda = dp.ID_Prenda
         WHERE dp.ID_Pedido = p.ID_Pedido) AS prendas,
       p.Monto_Total,
       COALESCE(r.Monto_Devuelto, 0) AS monto_devuelto,
       COALESCE(pg.Estado_Transaccion, 'Sin pago') AS estado_pago,
       p.Porcentaje_Comision,
       COALESCE(c.comision, 0) AS comision
FROM Pedido p
JOIN Usuario u ON u.ID_Usuario = p.ID_Cliente
LEFT JOIN Pago pg ON pg.ID_Pedido = p.ID_Pedido
LEFT JOIN Reembolso r ON r.ID_Pedido = p.ID_Pedido
LEFT JOIN v_comision_pedido c ON c.ID_Pedido = p.ID_Pedido
WHERE p.ID_Vendedor = fn_vendedor_actual();

CREATE OR REPLACE VIEW v_mis_calificaciones WITH (security_barrier) AS
SELECT c.ID_Calificacion, p.ID_Pedido, p.Fecha_Pedido, u.Nombre AS cliente, c.Puntaje, c.Comentario_Asesoria
FROM Calificacion_Vendedor c
JOIN Pedido p ON p.ID_Pedido = c.ID_Pedido
JOIN Usuario u ON u.ID_Usuario = p.ID_Cliente
WHERE p.ID_Vendedor = fn_vendedor_actual();

-- ---------------------------------------------------------------------
-- 3. Permisos mínimos
-- ---------------------------------------------------------------------
GRANT SELECT ON v_mi_resumen, v_mis_ventas, v_mis_calificaciones TO vilka_vendedor;
GRANT SELECT ON Prenda TO vilka_vendedor;   -- para elegir qué poner en oferta
GRANT SELECT, DELETE ON Oferta TO vilka_vendedor;
GRANT INSERT (ID_Vendedor, Fecha_Inicio, Fecha_Fin, Porcentaje_Descuento) ON Oferta TO vilka_vendedor;
GRANT UPDATE (Fecha_Inicio, Fecha_Fin, Porcentaje_Descuento) ON Oferta TO vilka_vendedor;
GRANT SELECT, INSERT, DELETE ON Oferta_Prenda TO vilka_vendedor;
GRANT USAGE ON SEQUENCE oferta_id_oferta_seq TO vilka_vendedor;

-- ---------------------------------------------------------------------
-- 4. Seguridad a nivel de fila (RLS) en las ofertas
--    Al activarla, un rol sin política no ve ninguna fila: por eso los demás
--    roles tienen una política abierta (sus GRANT los siguen limitando).
-- ---------------------------------------------------------------------
ALTER TABLE Oferta ENABLE ROW LEVEL SECURITY;
ALTER TABLE Oferta_Prenda ENABLE ROW LEVEL SECURITY;

CREATE POLICY pol_oferta_otros_roles ON Oferta
    TO vilka_app, vilka_inventario, vilka_admin USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY pol_oferta_prenda_otros_roles ON Oferta_Prenda
    TO vilka_app, vilka_inventario, vilka_admin USING (TRUE) WITH CHECK (TRUE);

-- El vendedor solo ve sus ofertas, y solo las cambia si está activo
CREATE POLICY pol_oferta_vendedor_ver ON Oferta FOR SELECT TO vilka_vendedor
    USING (ID_Vendedor = fn_vendedor_actual());
CREATE POLICY pol_oferta_vendedor_crear ON Oferta FOR INSERT TO vilka_vendedor
    WITH CHECK (ID_Vendedor = fn_vendedor_actual() AND fn_vendedor_actual_activo());
CREATE POLICY pol_oferta_vendedor_cambiar ON Oferta FOR UPDATE TO vilka_vendedor
    USING (ID_Vendedor = fn_vendedor_actual() AND fn_vendedor_actual_activo());
-- Una oferta que ya se usó en una venta no se borra: se perdería el historial
CREATE POLICY pol_oferta_vendedor_borrar ON Oferta FOR DELETE TO vilka_vendedor
    USING (ID_Vendedor = fn_vendedor_actual() AND fn_vendedor_actual_activo()
           AND NOT fn_oferta_usada(ID_Oferta));

-- La subconsulta sobre Oferta ya viene filtrada por pol_oferta_vendedor_ver
CREATE POLICY pol_oferta_prenda_vendedor_ver ON Oferta_Prenda FOR SELECT TO vilka_vendedor
    USING (EXISTS (SELECT 1 FROM Oferta o WHERE o.ID_Oferta = Oferta_Prenda.ID_Oferta));
CREATE POLICY pol_oferta_prenda_vendedor_crear ON Oferta_Prenda FOR INSERT TO vilka_vendedor
    WITH CHECK (fn_vendedor_actual_activo()
                AND EXISTS (SELECT 1 FROM Oferta o WHERE o.ID_Oferta = Oferta_Prenda.ID_Oferta));
CREATE POLICY pol_oferta_prenda_vendedor_borrar ON Oferta_Prenda FOR DELETE TO vilka_vendedor
    USING (fn_vendedor_actual_activo()
           AND EXISTS (SELECT 1 FROM Oferta o WHERE o.ID_Oferta = Oferta_Prenda.ID_Oferta));
