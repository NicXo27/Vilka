CREATE OR REPLACE VIEW v_detalle_pedidos_cliente AS
SELECT
    p.ID_Pedido,
    u.Nombre AS cliente_nombre,
    pr.Nombre AS producto,
    pr.Talla,
    pr.Color,
    dp.Cantidad_Solicitada AS cantidad,
    dp.Subtotal,
    p.Fecha_Pedido
FROM Pedido p
JOIN Cliente c ON p.ID_Cliente = c.ID_Cliente
JOIN Usuario u ON c.ID_Cliente = u.ID_Usuario
JOIN Detalle_Pedido dp ON p.ID_Pedido = dp.ID_Pedido
JOIN Prenda pr ON dp.ID_Prenda = pr.ID_Prenda;

-- VISTA: v_reporte_ventas_categoria
-- Combina las tablas Categoria, Prenda y Detalle_Pedido usando LEFT JOIN
-- para incluir categorías incluso si aún no tienen ventas.
-- Calcula total de prendas en catálogo, unidades vendidas, ingresos totales
-- y precio promedio por categoría, ordenado de mayor a menor ingreso.
-- Usada en el endpoint GET /api/reportes/ventas-categoria.
CREATE OR REPLACE VIEW v_reporte_ventas_categoria AS
SELECT
    c.Nombre_Categoria AS categoria,
    COUNT(DISTINCT pr.ID_Prenda) AS total_prendas_catalogo,
    COALESCE(SUM(dp.Cantidad_Solicitada), 0) AS unidades_vendidas,
    COALESCE(SUM(dp.Subtotal), 0) AS ingresos_totales,
    ROUND(COALESCE(AVG(pr.Precio), 0), 2) AS precio_promedio_prenda
FROM Categoria c
LEFT JOIN Prenda pr ON c.ID_Categoria = pr.ID_Categoria
LEFT JOIN Detalle_Pedido dp ON pr.ID_Prenda = dp.ID_Prenda
GROUP BY c.ID_Categoria, c.Nombre_Categoria
ORDER BY ingresos_totales DESC;

-- VISTA: v_prendas_disponibles
-- Filtra únicamente las prendas con Stock > 0 para el catálogo activo de la tienda.
-- Incluye WITH CHECK OPTION para impedir modificaciones a través de la vista
-- que dejen el stock en cero o negativo.
-- Usada en el endpoint GET /api/prendas/disponibles.
CREATE OR REPLACE VIEW v_prendas_disponibles AS
SELECT ID_Prenda, ID_Categoria, Nombre, Talla, Color, Precio, Stock
FROM Prenda
WHERE Stock > 0
WITH CHECK OPTION;

-- VISTA: v_cliente_seguridad
-- Combina Cliente y Usuario exponiendo solo datos no sensibles (sin Correo,
-- Teléfono ni Contrasenia) para consultas de reportes y analítica.
-- Usada por el rol de solo lectura (rol_lectura).
CREATE OR REPLACE VIEW v_cliente_seguridad AS
SELECT
    c.ID_Cliente,
    u.Nombre AS cliente_nombre,
    c.Direccion_Envio
FROM Cliente c
JOIN Usuario u ON c.ID_Cliente = u.ID_Usuario;