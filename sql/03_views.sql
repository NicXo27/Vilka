-- VISTA: v_detalle_pedidos_cliente
-- Combina Pedido, Cliente, Usuario, Detalle_Pedido y Prenda.
-- Expone cada línea comprada con datos del cliente, prenda, talla, color,
-- cantidad, subtotal y fecha del pedido.
-- Usada en el endpoint GET /api/reportes/detalle-pedidos.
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
    -- El promedio va en una subconsulta: después del JOIN con Detalle_Pedido cada
    -- prenda se repite una vez por venta y el AVG saldría inflado.
    (SELECT ROUND(COALESCE(AVG(p2.Precio), 0), 2)
       FROM Prenda p2
      WHERE p2.ID_Categoria = c.ID_Categoria) AS precio_promedio_prenda
FROM Categoria c
LEFT JOIN Prenda pr ON c.ID_Categoria = pr.ID_Categoria
LEFT JOIN Detalle_Pedido dp ON pr.ID_Prenda = dp.ID_Prenda
GROUP BY c.ID_Categoria, c.Nombre_Categoria
ORDER BY ingresos_totales DESC;

-- VISTA: v_prendas_disponibles
-- Filtra únicamente las prendas con Stock > 0 para el catálogo activo de la tienda.
-- Incluye WITH CHECK OPTION para impedir modificaciones a través de la vista
-- que dejen el stock en cero o negativo.
-- Usada en el endpoint GET /api/reportes/prendas-disponibles.
CREATE OR REPLACE VIEW v_prendas_disponibles AS
SELECT ID_Prenda, ID_Categoria, Nombre, Talla, Color, Precio, Stock
FROM Prenda
WHERE Stock > 0
WITH CHECK OPTION;

-- VISTA: v_cliente_seguridad
-- Combina Cliente y Usuario exponiendo solo datos no sensibles (sin Correo,
-- Teléfono ni Contrasenia) para consultas de reportes y analítica.
-- Usada por el rol de solo lectura (rol_lectura).
-- Usada en el endpoint GET /api/reportes/clientes.
CREATE OR REPLACE VIEW v_cliente_seguridad AS
SELECT
    c.ID_Cliente,
    u.Nombre AS cliente_nombre,
    c.Direccion_Envio
FROM Cliente c
JOIN Usuario u ON c.ID_Cliente = u.ID_Usuario;

-- VISTA: v_vendedor_publico (seguridad)
-- Lo que la tienda puede mostrar de cada vendedor (RF-05): nombre,
-- reputación y cuántas calificaciones la respaldan. Oculta las comisiones
-- y los datos de contacto, así que vilka_app no necesita acceso a la tabla
-- Vendedor ni a Usuario.
-- Usada en el endpoint GET /api/tienda/vendedores.
CREATE OR REPLACE VIEW v_vendedor_publico AS
SELECT
    v.ID_Vendedor,
    u.Nombre AS vendedor_nombre,
    v.Reputacion_Promedio,
    COUNT(c.ID_Calificacion) AS total_calificaciones,
    v.Activo
FROM Vendedor v
JOIN Usuario u ON u.ID_Usuario = v.ID_Vendedor
LEFT JOIN Pedido p ON p.ID_Vendedor = v.ID_Vendedor
LEFT JOIN Calificacion_Vendedor c ON c.ID_Pedido = p.ID_Pedido
GROUP BY v.ID_Vendedor, u.Nombre, v.Reputacion_Promedio, v.Activo;

-- VISTA: v_comision_pedido (reporte)
-- Comisión que gana el vendedor por cada venta asesorada con pago aprobado.
-- Lo reembolsado no genera comisión. Es la única definición del cálculo: de aquí
-- salen Vendedor.Comisiones_Acumuladas y las comisiones por trimestre (P6).
CREATE OR REPLACE VIEW v_comision_pedido AS
SELECT
    p.ID_Pedido,
    p.ID_Vendedor,
    u.Nombre AS vendedor_nombre,
    p.Fecha_Pedido,
    p.Monto_Total,
    COALESCE(r.Monto_Devuelto, 0) AS monto_devuelto,
    p.Porcentaje_Comision,
    ROUND((p.Monto_Total - COALESCE(r.Monto_Devuelto, 0)) * p.Porcentaje_Comision / 100, 2) AS comision
FROM Pedido p
JOIN Usuario u ON u.ID_Usuario = p.ID_Vendedor
JOIN Pago pg ON pg.ID_Pedido = p.ID_Pedido AND pg.Estado_Transaccion = 'Aprobado'
LEFT JOIN Reembolso r ON r.ID_Pedido = p.ID_Pedido;

-- VISTA: v_auditoria
-- Expone el historial inmutable de cambios sobre tablas críticas (RNF-05)
-- para consulta desde el panel de gerencia y el rol de solo lectura (rol_lectura).
-- Usada en el endpoint GET /api/auditoria.
CREATE OR REPLACE VIEW v_auditoria AS
SELECT
    ID_Auditoria,
    Tabla_Afectada,
    Operacion,
    ID_Registro,
    Rol_BD,
    Fecha_Evento,
    Datos_Anteriores,
    Datos_Nuevos
FROM Auditoria
ORDER BY Fecha_Evento DESC, ID_Auditoria DESC;
