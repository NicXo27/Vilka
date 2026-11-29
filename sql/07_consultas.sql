-- =====================================================================
-- 07_consultas.sql — Las 15 preguntas de negocio de la Entrega 1 (P1–P15)
--
-- Una vista por pregunta. El COMMENT guarda la pregunta (primera línea) y
-- cómo se interpreta (segunda línea). GET /api/consultas lee de aquí la
-- pregunta, la nota y el SQL, así la web muestra siempre lo que ejecuta la BD.
--
-- "Venta" = pedido con pago aprobado (v_venta): un pago pendiente o
-- rechazado no es una venta.

-- =====================================================================
-- VISTA BASE: v_venta
-- Combina Pedido y Pago filtrando únicamente pedidos con Estado_Transaccion = 'Aprobado'.
-- Centraliza la definición de "venta efectiva" usada por las consultas analíticas P1–P15.
CREATE OR REPLACE VIEW v_venta AS
SELECT p.ID_Pedido, p.ID_Cliente, p.ID_Vendedor, p.Fecha_Pedido, p.Monto_Total
FROM Pedido p
JOIN Pago pg ON pg.ID_Pedido = p.ID_Pedido
WHERE pg.Estado_Transaccion = 'Aprobado';

CREATE OR REPLACE VIEW v_p01_asesoradas_vs_autonomas AS
SELECT t.tipo_venta,
       COUNT(v.ID_Pedido) AS ventas,
       ROUND(100.0 * COUNT(v.ID_Pedido) / NULLIF(SUM(COUNT(v.ID_Pedido)) OVER (), 0), 2) AS porcentaje
FROM (VALUES ('Asesorada'), ('Autónoma')) AS t(tipo_venta)
LEFT JOIN v_venta v
       ON t.tipo_venta = CASE WHEN v.ID_Vendedor IS NULL THEN 'Autónoma' ELSE 'Asesorada' END
      AND v.Fecha_Pedido >= DATE_TRUNC('month', CURRENT_DATE)
      AND v.Fecha_Pedido <  DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month'
GROUP BY t.tipo_venta
ORDER BY t.tipo_venta;
COMMENT ON VIEW v_p01_asesoradas_vs_autonomas IS
'¿Qué porcentaje de las ventas totales del mes fueron cerradas gracias a la intervención de un vendedor vs. de forma autónoma?
Mes calendario actual. Una venta es autónoma cuando el pedido no tiene vendedor.';

CREATE OR REPLACE VIEW v_p02_talla_m_disponible AS
SELECT ID_Prenda, Nombre, Color, Precio, Stock
FROM Prenda
WHERE Talla = 'M' AND Stock > 0
ORDER BY Nombre, ID_Prenda;
COMMENT ON VIEW v_p02_talla_m_disponible IS
'¿Cuáles son las prendas con talla M que actualmente tienen disponibilidad real (stock > 0)?';

CREATE OR REPLACE VIEW v_p03_mas_vendidas AS
SELECT pr.ID_Prenda, pr.Nombre, pr.Talla, pr.Color,
       SUM(dp.Cantidad_Solicitada) AS unidades_vendidas
FROM v_venta v
JOIN Detalle_Pedido dp ON dp.ID_Pedido = v.ID_Pedido
JOIN Prenda pr ON pr.ID_Prenda = dp.ID_Prenda
GROUP BY pr.ID_Prenda, pr.Nombre, pr.Talla, pr.Color
ORDER BY unidades_vendidas DESC, pr.ID_Prenda
LIMIT 10;
COMMENT ON VIEW v_p03_mas_vendidas IS
'¿Cuáles son las 10 prendas más vendidas históricamente, ordenadas por cantidad total vendida?
Cada talla y color es una prenda distinta.';

CREATE OR REPLACE VIEW v_p04_vendedor_mas_solicitado AS
SELECT RANK() OVER (ORDER BY COUNT(*) DESC) AS puesto,
       u.Nombre AS vendedor,
       COUNT(*) AS ventas_asesoradas
FROM v_venta v
JOIN Usuario u ON u.ID_Usuario = v.ID_Vendedor
GROUP BY u.ID_Usuario, u.Nombre
ORDER BY puesto, vendedor;
COMMENT ON VIEW v_p04_vendedor_mas_solicitado IS
'¿Cuál es el vendedor más solicitado, medido por la cantidad de ventas en las que ha participado como asesor?
Se muestra la clasificación completa: los vendedores con el mismo número de ventas comparten puesto.';

CREATE OR REPLACE VIEW v_p05_reputacion_activos AS
SELECT u.Nombre AS vendedor,
       COUNT(c.ID_Calificacion) AS calificaciones,
       ROUND(AVG(c.Puntaje), 2) AS reputacion_promedio
FROM Vendedor ve
JOIN Usuario u ON u.ID_Usuario = ve.ID_Vendedor
LEFT JOIN Pedido p ON p.ID_Vendedor = ve.ID_Vendedor
LEFT JOIN Calificacion_Vendedor c ON c.ID_Pedido = p.ID_Pedido
WHERE ve.Activo
GROUP BY u.ID_Usuario, u.Nombre
ORDER BY reputacion_promedio DESC NULLS LAST, vendedor;
COMMENT ON VIEW v_p05_reputacion_activos IS
'¿Cuál es la calificación promedio de reputación para cada uno de los vendedores activos?
Un vendedor activo sin calificaciones aparece sin promedio.';

CREATE OR REPLACE VIEW v_p06_comisiones_trimestre AS
SELECT u.Nombre AS vendedor,
       COUNT(c.ID_Pedido) AS ventas_asesoradas,
       COALESCE(SUM(c.comision), 0) AS comision
FROM Vendedor ve
JOIN Usuario u ON u.ID_Usuario = ve.ID_Vendedor
LEFT JOIN v_comision_pedido c
       ON c.ID_Vendedor = ve.ID_Vendedor
      AND c.Fecha_Pedido >= DATE_TRUNC('quarter', CURRENT_DATE)
      AND c.Fecha_Pedido <  DATE_TRUNC('quarter', CURRENT_DATE) + INTERVAL '3 months'
GROUP BY u.ID_Usuario, u.Nombre
ORDER BY comision DESC, vendedor;
COMMENT ON VIEW v_p06_comisiones_trimestre IS
'¿Cuánto dinero en comisiones ha acumulado cada vendedor en el trimestre actual?
Trimestre calendario, según la fecha de la venta. Lo reembolsado no genera comisión.';

CREATE OR REPLACE VIEW v_p07_mejores_clientes AS
SELECT u.Nombre AS cliente,
       COUNT(*) AS compras,
       SUM(v.Monto_Total - COALESCE(r.Monto_Devuelto, 0)) AS monto_gastado
FROM v_venta v
JOIN Usuario u ON u.ID_Usuario = v.ID_Cliente
LEFT JOIN Reembolso r ON r.ID_Pedido = v.ID_Pedido
GROUP BY u.ID_Usuario, u.Nombre
ORDER BY monto_gastado DESC, cliente;
COMMENT ON VIEW v_p07_mejores_clientes IS
'¿Qué clientes han gastado más dinero en la plataforma (mejores clientes)?
Se descuenta lo reembolsado.';

CREATE OR REPLACE VIEW v_p08_stock_categoria_color AS
SELECT c.Nombre_Categoria AS categoria, p.Color, SUM(p.Stock) AS unidades_en_stock
FROM Categoria c
JOIN Prenda p ON p.ID_Categoria = c.ID_Categoria
GROUP BY c.ID_Categoria, c.Nombre_Categoria, p.Color
ORDER BY categoria, p.Color;
COMMENT ON VIEW v_p08_stock_categoria_color IS
'¿Cuántas prendas hay disponibles en stock agrupadas por categoría y por color?';

-- VISTA CON SUBCONSULTA (WHERE NOT EXISTS): v_p09_deseadas_nunca_compradas
-- Combina Prenda y Lista_Deseos_Prenda y usa una subconsulta correlacionada
-- con NOT EXISTS sobre Detalle_Pedido y v_venta para descartar cualquier prenda
-- que ya haya tenido al menos una venta aprobada.
-- Usada en el endpoint GET /api/consultas/9.
CREATE OR REPLACE VIEW v_p09_deseadas_nunca_compradas AS
SELECT p.ID_Prenda, p.Nombre, p.Talla, p.Color, COUNT(*) AS listas_de_deseos
FROM Prenda p
JOIN Lista_Deseos_Prenda l ON l.ID_Prenda = p.ID_Prenda
WHERE NOT EXISTS (
    SELECT 1
    FROM Detalle_Pedido dp
    JOIN v_venta v ON v.ID_Pedido = dp.ID_Pedido
    WHERE dp.ID_Prenda = p.ID_Prenda)
GROUP BY p.ID_Prenda, p.Nombre, p.Talla, p.Color
ORDER BY listas_de_deseos DESC, p.ID_Prenda;
COMMENT ON VIEW v_p09_deseadas_nunca_compradas IS
'¿Qué prendas se encuentran actualmente en la lista de deseos de los clientes pero nunca han sido compradas?';

CREATE OR REPLACE VIEW v_p10_reembolsos_ultimo_mes AS
SELECT COUNT(*) AS reembolsos, COALESCE(SUM(Monto_Devuelto), 0) AS monto_devuelto
FROM Reembolso
WHERE Fecha_Solicitud >= CURRENT_DATE - INTERVAL '1 month';
COMMENT ON VIEW v_p10_reembolsos_ultimo_mes IS
'¿Cuántos reembolsos se han solicitado en el último mes y a cuánto asciende el monto total devuelto?
Último mes hacia atrás desde hoy, no el mes calendario.';

-- VISTA CON SUBCONSULTA (WHERE NOT EXISTS): v_p11_baja_rotacion
-- Identifica prendas sin movimiento reciente usando una subconsulta correlacionada
-- con NOT EXISTS que verifica la ausencia de ventas aprobadas en los últimos 6 meses.
-- Usada en el endpoint GET /api/consultas/11.
CREATE OR REPLACE VIEW v_p11_baja_rotacion AS
SELECT p.ID_Prenda, p.Nombre, p.Talla, p.Color, p.Stock
FROM Prenda p
WHERE NOT EXISTS (
    SELECT 1
    FROM Detalle_Pedido dp
    JOIN v_venta v ON v.ID_Pedido = dp.ID_Pedido
    WHERE dp.ID_Prenda = p.ID_Prenda
      AND v.Fecha_Pedido >= CURRENT_DATE - INTERVAL '6 months')
ORDER BY p.ID_Prenda;
COMMENT ON VIEW v_p11_baja_rotacion IS
'¿Qué prendas del catálogo no tienen ventas registradas en los últimos 6 meses (baja rotación)?
Incluye las que nunca se han vendido.';

CREATE OR REPLACE VIEW v_p12_ticket_promedio AS
SELECT COUNT(*) AS ventas,
       COALESCE(SUM(Monto_Total), 0) AS monto_vendido,
       ROUND(AVG(Monto_Total), 2) AS ticket_promedio
FROM v_venta;
COMMENT ON VIEW v_p12_ticket_promedio IS
'¿Cuál es el valor promedio (ticket promedio) de las compras realizadas en la plataforma?
Valor al momento de comprar, sin descontar reembolsos posteriores.';

-- VISTA CON SUBCONSULTAS (FROM + EXISTS): v_p13_ventas_con_oferta
-- Usa una tabla derivada en el FROM con una subconsulta EXISTS sobre Detalle_Pedido
-- para marcar cada venta aprobada que aplicó al menos una oferta (ID_Oferta IS NOT NULL),
-- evitando contar dos veces un pedido con múltiples ítems en promoción.
-- Usada en el endpoint GET /api/consultas/13.
CREATE OR REPLACE VIEW v_p13_ventas_con_oferta AS
SELECT COUNT(*) FILTER (WHERE con_oferta) AS ventas_con_oferta,
       COUNT(*) AS ventas,
       ROUND(100.0 * COUNT(*) FILTER (WHERE con_oferta) / NULLIF(COUNT(*), 0), 2) AS porcentaje
FROM (
    SELECT EXISTS (SELECT 1 FROM Detalle_Pedido dp
                   WHERE dp.ID_Pedido = v.ID_Pedido AND dp.ID_Oferta IS NOT NULL) AS con_oferta
    FROM v_venta v) AS s;
COMMENT ON VIEW v_p13_ventas_con_oferta IS
'¿Cuántas ventas aprovecharon al menos una oferta definida por los vendedores?
Una venta con varias ofertas cuenta una sola vez.';

CREATE OR REPLACE VIEW v_p14_agotadas AS
SELECT ID_Prenda, Nombre, Talla, Color
FROM Prenda
WHERE Stock = 0
ORDER BY Nombre, ID_Prenda;
COMMENT ON VIEW v_p14_agotadas IS
'¿Qué prendas específicas (con talla y color) presentan agotamiento total (stock igual a 0)?';

-- VISTA CON SUBCONSULTA (WHERE IN): v_p15_resenias_clientes_autonomos
-- Combina Resenia, Usuario y Prenda y filtra mediante una subconsulta IN sobre v_venta
-- para incluir únicamente clientes que hayan realizado al menos una compra autónoma
-- (ID_Vendedor IS NULL).
-- Usada en el endpoint GET /api/consultas/15.
CREATE OR REPLACE VIEW v_p15_resenias_clientes_autonomos AS
SELECT u.Nombre AS cliente, p.Nombre AS prenda, r.Puntuacion, r.Texto_Resenia AS resenia
FROM Resenia r
JOIN Usuario u ON u.ID_Usuario = r.ID_Cliente
JOIN Prenda p ON p.ID_Prenda = r.ID_Prenda
WHERE r.ID_Cliente IN (SELECT v.ID_Cliente FROM v_venta v WHERE v.ID_Vendedor IS NULL)
ORDER BY cliente, r.ID_Resenia;
COMMENT ON VIEW v_p15_resenias_clientes_autonomos IS
'¿Cuáles son las reseñas de productos que han dejado los clientes que hicieron compras autónomas (sin asesor)?
Todas las reseñas de quienes tienen al menos una compra autónoma, aunque la prenda la hayan comprado con asesor.';

-- P-04: el analista responde las 15 preguntas leyendo solo vistas, sin tablas base
GRANT SELECT ON v_p01_asesoradas_vs_autonomas, v_p02_talla_m_disponible,
                v_p03_mas_vendidas, v_p04_vendedor_mas_solicitado,
                v_p05_reputacion_activos, v_p06_comisiones_trimestre,
                v_p07_mejores_clientes, v_p08_stock_categoria_color,
                v_p09_deseadas_nunca_compradas, v_p10_reembolsos_ultimo_mes,
                v_p11_baja_rotacion, v_p12_ticket_promedio,
                v_p13_ventas_con_oferta, v_p14_agotadas,
                v_p15_resenias_clientes_autonomos
TO rol_lectura;
