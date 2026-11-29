-- =====================================================================
-- 04_seed.sql — Datos de prueba
--
-- Se cargan ANTES de 05_triggers.sql, así que deben ser coherentes por sí
-- mismos con las reglas de negocio:
--   * RN-09: Subtotal = Precio x Cantidad - descuento de una oferta que
--            cubre esa prenda y estaba vigente en la fecha del pedido;
--            Monto_Total = suma de los subtotales.
--   * RN-11/12: reembolsos solo de pedidos con pago Aprobado, por un monto
--            no mayor al total y con fecha posterior al pedido.
--   * El Stock es el inventario actual, ya descontadas las ventas.
--   * Las calificaciones son de pedidos con vendedor asesor, y la
--            reputación de cada vendedor es el promedio de las suyas.
--   * Comisiones_Acumuladas = suma de v_comision_pedido (5 % de lo pagado
--            y no reembolsado).
--
-- Casos "sin relación" a propósito, para las consultas de ausencia:
--   * Pedidos 6, 7, 8 y 9 sin vendedor (compras autónomas: P1, P15).
--   * Prendas 7, 10 y 14 con stock 0 (P14).
--   * Prendas 6 y 14 en listas de deseos, nunca vendidas (P9).
--   * Prenda 16 sin ventas ni deseos (baja rotación: P11).
--   * Cliente 18 sin compras; vendedor 9 sin calificaciones.
--   * Vendedor 7 inactivo (P5 solo cuenta los activos).
--   * Pago 3 Pendiente y pago 4 Rechazado (no admiten reembolso).
--
-- Fechas: la plataforma abre el 2026-10-01 (chk_fecha_registro), así que
-- los pedidos van del 2026-10-12 al 2026-11-23.
-- =====================================================================

-- 1. Usuario: admins 1-5, vendedores 6-10, clientes 11-18
-- Todos usan la misma contraseña de prueba (la primera que recibe crypt); cada hash
-- es distinto porque lleva su propia sal.
INSERT INTO Usuario (ID_Usuario, Nombre, Correo, Contrasenia, Telefono, Fecha_Registro) VALUES
(1,  'Nicolas',   'admin1@tienda.com',    crypt('VilkaDemo2026', gen_salt('bf', 10)), '+573001111111', '2026-10-02 08:00:00'),
(2,  'Sergio',    'admin2@tienda.com',    crypt('VilkaDemo2026', gen_salt('bf', 10)), '+573001111112', '2026-10-02 08:00:00'),
(3,  'Sebastian', 'admin3@tienda.com',    crypt('VilkaDemo2026', gen_salt('bf', 10)), '+573001111113', '2026-10-02 08:00:00'),
(4,  'Julian',    'admin4@tienda.com',    crypt('VilkaDemo2026', gen_salt('bf', 10)), '+573001111114', '2026-10-02 08:00:00'),
(5,  'Angela',    'admin5@tienda.com',    crypt('VilkaDemo2026', gen_salt('bf', 10)), '+573001111115', '2026-10-02 08:00:00'),
(6,  'Nicolas',   'vendedor1@tienda.com', crypt('VilkaDemo2026', gen_salt('bf', 10)), '+573002222221', '2026-10-03 09:00:00'),
(7,  'Sergio',    'vendedor2@tienda.com', crypt('VilkaDemo2026', gen_salt('bf', 10)), '+573002222222', '2026-10-03 09:00:00'),
(8,  'Sebastian', 'vendedor3@tienda.com', crypt('VilkaDemo2026', gen_salt('bf', 10)), '+573002222223', '2026-10-03 09:00:00'),
(9,  'Julian',    'vendedor4@tienda.com', crypt('VilkaDemo2026', gen_salt('bf', 10)), '+573002222224', '2026-10-03 09:00:00'),
(10, 'Angela',    'vendedor5@tienda.com', crypt('VilkaDemo2026', gen_salt('bf', 10)), '+573002222225', '2026-10-03 09:00:00'),
(11, 'Nicolas',   'cliente1@gmail.com',   crypt('VilkaDemo2026', gen_salt('bf', 10)), '+573003333331', '2026-10-05 10:00:00'),
(12, 'Sergio',    'cliente2@gmail.com',   crypt('VilkaDemo2026', gen_salt('bf', 10)), '+573003333332', '2026-10-05 10:00:00'),
(13, 'Sebastian', 'cliente3@gmail.com',   crypt('VilkaDemo2026', gen_salt('bf', 10)), '+573003333333', '2026-10-05 10:00:00'),
(14, 'Julian',    'cliente4@gmail.com',   crypt('VilkaDemo2026', gen_salt('bf', 10)), '+573003333334', '2026-10-05 10:00:00'),
(15, 'Angela',    'cliente5@gmail.com',   crypt('VilkaDemo2026', gen_salt('bf', 10)), '+573003333335', '2026-10-05 10:00:00'),
(16, 'Valentina', 'cliente6@gmail.com',   crypt('VilkaDemo2026', gen_salt('bf', 10)), '+573003333336', '2026-11-01 12:00:00'),
(17, 'Andres',    'cliente7@gmail.com',   crypt('VilkaDemo2026', gen_salt('bf', 10)), '+573003333337', '2026-11-01 12:00:00'),
(18, 'Camila',    'cliente8@gmail.com',   crypt('VilkaDemo2026', gen_salt('bf', 10)), '+573003333338', '2026-11-01 12:00:00');

SELECT setval('usuario_id_usuario_seq', (SELECT MAX(ID_Usuario) FROM Usuario));

-- 2. Administrador
INSERT INTO Administrador (ID_Administrador, Nivel_Permisos) VALUES
(1, 'SuperAdmin'),
(2, 'Soporte'),
(3, 'Inventario'),
(4, 'Finanzas'),
(5, 'Moderador');

-- 3. Vendedor (reputación = promedio de sus calificaciones; el 9 aún no tiene)
INSERT INTO Vendedor (ID_Vendedor, Reputacion_Promedio, Comisiones_Acumuladas, Porcentaje_Comision, Activo) VALUES
(6,  4.00, 10000.00, 5.00, TRUE),
(7,  4.00,     0.00, 5.00, FALSE),
(8,  4.50, 23500.00, 5.00, TRUE),
(9,  0.00,     0.00, 5.00, TRUE),
(10, 4.50,  7312.50, 5.00, TRUE);

-- 4. Cliente (el 18 todavía no ha comprado)
INSERT INTO Cliente (ID_Cliente, Direccion_Envio) VALUES
(11, 'Calle 100 # 15-20, Bogotá'),
(12, 'Carrera 7 # 45-10, Bogotá'),
(13, 'Calle 26 # 68-90, Bogotá'),
(14, 'Carrera 15 # 85-30, Bogotá'),
(15, 'Calle 170 # 20-12, Bogotá'),
(16, 'Calle 53 # 22-14, Bogotá'),
(17, 'Carrera 11 # 93-40, Bogotá'),
(18, 'Calle 140 # 9-30, Bogotá');

-- 5. Notificacion
INSERT INTO Notificacion (ID_Notificacion, ID_Usuario, Mensaje, Medio_Envio, Estado_Lectura) VALUES
(1, 11, 'Su pedido #1 ha sido enviado.', 'Email', TRUE),
(2, 12, 'Su pago del pedido #2 fue aprobado.', 'App', TRUE),
(3, 13, 'Nueva oferta disponible en chaquetas.', 'Email', FALSE),
(4, 14, 'Su reembolso #4 está en proceso.', 'Email', FALSE),
(5, 18, 'Bienvenida a la plataforma.', 'App', TRUE);

SELECT setval('notificacion_id_notificacion_seq', (SELECT MAX(ID_Notificacion) FROM Notificacion));

-- 6. Categoria
INSERT INTO Categoria (ID_Categoria, Nombre_Categoria, ID_Administrador) VALUES
(1, 'Camisetas',  1),
(2, 'Pantalones', 2),
(3, 'Chaquetas',  3),
(4, 'Calzado',    4),
(5, 'Accesorios', 5);

SELECT setval('categoria_id_categoria_seq', (SELECT MAX(ID_Categoria) FROM Categoria));

-- 7. Prenda (cada fila es una variante de talla y color; Stock = inventario actual)
--    Fotos: Unsplash (licencia Unsplash, uso libre). Autor y enlace de cada foto en
--    CREDITOS_IMAGENES.md y frontend/src/data/creditosImagenes.js
INSERT INTO Prenda (ID_Prenda, ID_Categoria, Nombre, Talla, Color, Precio, Stock, URL_Imagen) VALUES
(1,  1, 'Camiseta básica',      'M',     'Negro',   45000.00, 20, 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=600&q=70&auto=format&fit=crop'),
(2,  2, 'Jean slim',            '32',    'Azul',   120000.00, 15, 'https://images.unsplash.com/photo-1714143136372-ddaf8b606da7?w=600&q=70&auto=format&fit=crop'),
(3,  3, 'Chaqueta impermeable', 'L',     'Verde',  250000.00,  8, 'https://images.unsplash.com/photo-1629353689974-af4d5c70440f?w=600&q=70&auto=format&fit=crop'),
(4,  4, 'Tenis urbanos',        '41',    'Blanco', 180000.00, 10, 'https://images.unsplash.com/photo-1544441892-794166f1e3be?w=600&q=70&auto=format&fit=crop'),
(5,  5, 'Cinturón de cuero',    'Única', 'Café',    35000.00, 30, 'https://images.unsplash.com/photo-1624222247344-550fb60583dc?w=600&q=70&auto=format&fit=crop'),
(6,  1, 'Camiseta estampada',   'S',     'Rojo',    50000.00, 15, 'https://images.unsplash.com/photo-1551799517-eb8f03cb5e6a?w=600&q=70&auto=format&fit=crop'),
(7,  1, 'Camiseta básica',      'L',     'Blanco',  45000.00,  0, 'https://images.unsplash.com/photo-1581655353564-df123a1eb820?w=600&q=70&auto=format&fit=crop'),
(8,  1, 'Polo clásico',         'M',     'Azul',    65000.00, 12, 'https://images.unsplash.com/photo-1604006852748-903fccbc4019?w=600&q=70&auto=format&fit=crop'),
(9,  2, 'Jogger',               'M',     'Gris',    85000.00, 18, 'https://images.unsplash.com/photo-1588117260148-b47818741c74?w=600&q=70&auto=format&fit=crop'),
(10, 2, 'Jean slim',            '34',    'Negro',  120000.00,  0, 'https://images.unsplash.com/photo-1718252540617-6ecda2b56b57?w=600&q=70&auto=format&fit=crop'),
(11, 3, 'Chaqueta denim',       'M',     'Azul',   160000.00,  6, 'https://images.unsplash.com/photo-1611312449408-fcece27cdbb7?w=600&q=70&auto=format&fit=crop'),
(12, 3, 'Buzo con capucha',     'M',     'Negro',   95000.00, 14, 'https://images.unsplash.com/photo-1513789181297-6f2ec112c0bc?w=600&q=70&auto=format&fit=crop'),
(13, 4, 'Botas de cuero',       '40',    'Negro',  230000.00,  5, 'https://images.unsplash.com/photo-1534233812932-59b8fa1b780c?w=600&q=70&auto=format&fit=crop'),
(14, 4, 'Sandalias',            '38',    'Café',    70000.00,  0, 'https://images.unsplash.com/photo-1585120824848-8a5cd41493d2?w=600&q=70&auto=format&fit=crop'),
(15, 5, 'Gorra',                'Única', 'Negro',   30000.00, 25, 'https://images.unsplash.com/photo-1523380744952-b7e00e6e2ffa?w=600&q=70&auto=format&fit=crop'),
(16, 5, 'Bufanda de lana',      'Única', 'Gris',    40000.00,  9, 'https://images.unsplash.com/photo-1457545195570-67f207084966?w=600&q=70&auto=format&fit=crop');

SELECT setval('prenda_id_prenda_seq', (SELECT MAX(ID_Prenda) FROM Prenda));

-- 8. Oferta (la 1, 3 y 5 siguen vigentes en noviembre-diciembre de 2026)
INSERT INTO Oferta (ID_Oferta, ID_Vendedor, Fecha_Inicio, Fecha_Fin, Porcentaje_Descuento) VALUES
(1,  6, '2026-10-01', '2026-12-15', 15.00),
(2,  7, '2026-10-05', '2026-10-25', 10.00),
(3,  8, '2026-10-10', '2026-12-20', 20.00),
(4,  9, '2026-10-15', '2026-10-20',  5.00),
(5, 10, '2026-10-01', '2026-12-31', 25.00);

SELECT setval('oferta_id_oferta_seq', (SELECT MAX(ID_Oferta) FROM Oferta));

-- 9. Oferta_Prenda
INSERT INTO Oferta_Prenda (ID_Oferta, ID_Prenda) VALUES
(1, 1),
(2, 2),
(3, 3),
(3, 11),
(4, 4),
(5, 5);

-- 10. Carrito
INSERT INTO Carrito (ID_Carrito, ID_Cliente, Estado_Carrito) VALUES
(1, 11, 'Activo'),
(2, 12, 'Inactivo'),
(3, 13, 'Activo'),
(4, 14, 'Abandonado'),
(5, 15, 'Inactivo');

SELECT setval('carrito_id_carrito_seq', (SELECT MAX(ID_Carrito) FROM Carrito));

-- 11. Item_Carrito (los carritos activos sirven para probar realizar_pedido)
INSERT INTO Item_Carrito (ID_Carrito, ID_Item_Carrito, ID_Prenda, Cantidad_Agregada) VALUES
(1, 1, 1, 2),
(2, 1, 2, 1),
(3, 1, 3, 1),
(4, 1, 4, 3),
(5, 1, 5, 2);

-- 12. Lista_Deseos
INSERT INTO Lista_Deseos (ID_Lista, ID_Cliente) VALUES
(1, 11),
(2, 12),
(3, 13),
(4, 14),
(5, 15);

SELECT setval('lista_deseos_id_lista_seq', (SELECT MAX(ID_Lista) FROM Lista_Deseos));

-- 13. Lista_Deseos_Prenda (las prendas 6 y 14 están deseadas pero nunca se han vendido: P9)
INSERT INTO Lista_Deseos_Prenda (ID_Lista, ID_Prenda) VALUES
(1, 1),
(1, 6),
(2, 2),
(2, 14),
(3, 3),
(4, 4),
(5, 5);

-- 14. Resenia
INSERT INTO Resenia (ID_Cliente, ID_Prenda, Texto_Resenia, Puntuacion) VALUES
(11, 1,  'Excelente calidad de tela y ajuste perfecto.', 5),
(12, 2,  'El color azul es un poco más oscuro que en la foto.', 4),
(13, 3,  'Súper abrigadora y de muy buena costura.', 5),
(14, 4,  'Los tenis son cómodos pero la talla viene reducida.', 3),
(15, 5,  'Cinturón de cuero genuino, muy recomendado.', 5),
(12, 9,  'El jogger es muy cómodo para el día a día.', 4),
(13, 12, 'El buzo abriga bien y la capucha es amplia.', 5);

SELECT setval('resenia_id_resenia_seq', (SELECT MAX(ID_Resenia) FROM Resenia));

-- 15. Pedido (ID_Vendedor NULL = compra autónoma; Monto_Total = suma de sus líneas)
INSERT INTO Pedido (ID_Pedido, ID_Cliente, ID_Vendedor, Fecha_Pedido, Monto_Total, Porcentaje_Comision) VALUES
(1,  11, 6,    '2026-10-12 10:15:00',  38250.00, 5.00),
(2,  12, 7,    '2026-10-20 16:40:00', 108000.00, 5.00),
(3,  13, 8,    '2026-10-25 11:05:00', 200000.00, 5.00),
(4,  14, 9,    '2026-10-18 09:30:00', 171000.00, 5.00),
(5,  15, 10,   '2026-11-02 14:20:00',  26250.00, 5.00),
(6,  11, NULL, '2026-10-28 19:45:00', 160000.00, 0.00),
(7,  12, NULL, '2026-11-05 12:10:00', 137500.00, 0.00),
(8,  13, NULL, '2026-11-10 20:30:00',  95000.00, 0.00),
(9,  16, NULL, '2026-11-15 08:50:00', 161500.00, 0.00),
(10, 14, 8,    '2026-11-12 17:00:00', 358000.00, 5.00),
(11, 15, 6,    '2026-11-18 15:35:00', 200000.00, 5.00),
(12, 17, 8,    '2026-11-21 10:00:00', 240000.00, 5.00),
(13, 11, 10,   '2026-11-23 18:25:00', 120000.00, 5.00);

SELECT setval('pedido_id_pedido_seq', (SELECT MAX(ID_Pedido) FROM Pedido));

-- 16. Detalle_Pedido (Subtotal = Precio x Cantidad x (1 - descuento/100))
INSERT INTO Detalle_Pedido (ID_Pedido, ID_Detalle, ID_Prenda, ID_Oferta, Cantidad_Solicitada, Subtotal) VALUES
(1,  1, 1,  1,    1,  38250.00),   --  45000 - 15 %
(2,  1, 2,  2,    1, 108000.00),   -- 120000 - 10 %
(3,  1, 3,  3,    1, 200000.00),   -- 250000 - 20 %
(4,  1, 4,  4,    1, 171000.00),   -- 180000 -  5 %
(5,  1, 5,  5,    1,  26250.00),   --  35000 - 25 %
(6,  1, 8,  NULL, 2, 130000.00),
(6,  2, 15, NULL, 1,  30000.00),
(7,  1, 9,  NULL, 1,  85000.00),
(7,  2, 5,  5,    2,  52500.00),   -- 2 x 35000 - 25 %
(8,  1, 12, NULL, 1,  95000.00),
(9,  1, 1,  1,    2,  76500.00),   -- 2 x 45000 - 15 %
(9,  2, 9,  NULL, 1,  85000.00),
(10, 1, 11, 3,    1, 128000.00),   -- 160000 - 20 %
(10, 2, 13, NULL, 1, 230000.00),
(11, 1, 3,  3,    1, 200000.00),   -- 250000 - 20 %
(12, 1, 4,  NULL, 1, 180000.00),   -- la oferta 4 ya había vencido
(12, 2, 15, NULL, 2,  60000.00),
(13, 1, 2,  NULL, 1, 120000.00);   -- la oferta 2 ya había vencido

-- 17. Calificacion_Vendedor (solo pedidos con vendedor y pago aprobado)
INSERT INTO Calificacion_Vendedor (ID_Calificacion, ID_Pedido, Puntaje, Comentario_Asesoria) VALUES
(1, 1,  5, 'El vendedor respondió rápido todas mis dudas sobre la talla.'),
(2, 2,  4, 'Atención correcta y entrega a tiempo.'),
(3, 5,  5, 'Atención impecable y empaque de regalo perfecto.'),
(4, 10, 4, 'Buena asesoría para combinar la chaqueta con las botas.'),
(5, 11, 3, 'Demoró un poco en responder las preguntas.'),
(6, 12, 5, 'Excelente servicio y amabilidad.'),
(7, 13, 4, 'Me ayudó a elegir la talla correcta del jean.');

SELECT setval('calificacion_vendedor_id_calificacion_seq', (SELECT MAX(ID_Calificacion) FROM Calificacion_Vendedor));

-- 18. Pago (solo con tarjeta, según el alcance)
INSERT INTO Pago (ID_Pago, ID_Pedido, Metodo_Pago, Estado_Transaccion) VALUES
(1,  1,  'Tarjeta_Credito', 'Aprobado'),
(2,  2,  'Tarjeta_Debito',  'Aprobado'),
(3,  3,  'Tarjeta_Credito', 'Pendiente'),
(4,  4,  'Tarjeta_Debito',  'Rechazado'),
(5,  5,  'Tarjeta_Credito', 'Aprobado'),
(6,  6,  'Tarjeta_Debito',  'Aprobado'),
(7,  7,  'Tarjeta_Credito', 'Aprobado'),
(8,  8,  'Tarjeta_Credito', 'Aprobado'),
(9,  9,  'Tarjeta_Debito',  'Aprobado'),
(10, 10, 'Tarjeta_Credito', 'Aprobado'),
(11, 11, 'Tarjeta_Credito', 'Aprobado'),
(12, 12, 'Tarjeta_Debito',  'Aprobado'),
(13, 13, 'Tarjeta_Credito', 'Aprobado');

SELECT setval('pago_id_pago_seq', (SELECT MAX(ID_Pago) FROM Pago));

-- 19. Reembolso (pedidos con pago aprobado, monto <= total, después del pedido)
INSERT INTO Reembolso (ID_Reembolso, ID_Pedido, Monto_Devuelto, Fecha_Solicitud) VALUES
(1, 1,   38250.00, '2026-10-15 14:30:00'),   -- devolución total
(2, 2,  108000.00, '2026-10-24 09:15:00'),   -- devolución total
(3, 6,   30000.00, '2026-11-01 11:00:00'),   -- devolvió la gorra
(4, 10, 128000.00, '2026-11-16 16:45:00'),   -- devolvió la chaqueta denim
(5, 7,   52500.00, '2026-11-08 10:20:00');   -- devolvió los 2 cinturones

SELECT setval('reembolso_id_reembolso_seq', (SELECT MAX(ID_Reembolso) FROM Reembolso));

-- 20. Auditoria (eventos históricos iniciales sobre tablas críticas; sin exponer contraseñas)
INSERT INTO Auditoria (ID_Auditoria, Tabla_Afectada, Operacion, ID_Registro, Rol_BD, Fecha_Evento, Datos_Anteriores, Datos_Nuevos) VALUES
(1, 'Usuario',   'INSERT', 18, 'vilka_app',        '2026-11-01 12:00:00', NULL,
    '{"id_usuario": 18, "nombre": "Camila", "correo": "cliente8@gmail.com", "telefono": "+573003333338", "fecha_registro": "2026-11-01T12:00:00"}'::jsonb),
(2, 'Oferta',    'UPDATE',  3, 'vilka_inventario', '2026-11-05 09:30:00',
    '{"id_oferta": 3, "id_vendedor": 8, "fecha_inicio": "2026-10-10", "fecha_fin": "2026-11-30", "porcentaje_descuento": 20.00}'::jsonb,
    '{"id_oferta": 3, "id_vendedor": 8, "fecha_inicio": "2026-10-10", "fecha_fin": "2026-12-20", "porcentaje_descuento": 20.00}'::jsonb),
(3, 'Prenda',    'UPDATE', 11, 'vilka_inventario', '2026-11-10 14:15:00',
    '{"id_prenda": 11, "id_categoria": 3, "nombre": "Chaqueta denim", "talla": "M", "color": "Azul", "precio": 165000.00, "stock": 7}'::jsonb,
    '{"id_prenda": 11, "id_categoria": 3, "nombre": "Chaqueta denim", "talla": "M", "color": "Azul", "precio": 160000.00, "stock": 7}'::jsonb),
(4, 'Reembolso', 'INSERT',  4, 'vilka_app',        '2026-11-16 16:45:00', NULL,
    '{"id_reembolso": 4, "id_pedido": 10, "monto_devuelto": 128000.00, "fecha_solicitud": "2026-11-16T16:45:00"}'::jsonb),
(5, 'Prenda',    'UPDATE',  2, 'vilka_app',        '2026-11-23 18:25:00',
    '{"id_prenda": 2, "id_categoria": 2, "nombre": "Jean slim", "talla": "32", "color": "Azul", "precio": 120000.00, "stock": 16}'::jsonb,
    '{"id_prenda": 2, "id_categoria": 2, "nombre": "Jean slim", "talla": "32", "color": "Azul", "precio": 120000.00, "stock": 15}'::jsonb);

SELECT setval('auditoria_id_auditoria_seq', (SELECT MAX(ID_Auditoria) FROM Auditoria));
