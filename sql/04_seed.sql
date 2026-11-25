INSERT INTO Usuario (ID_Usuario, Nombre, Correo, Contrasenia, Telefono) VALUES
(1, 'Nicolas',   'admin1@tienda.com',    '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573001111111'),
(2, 'Sergio',    'admin2@tienda.com',    '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573001111112'),
(3, 'Sebastian', 'admin3@tienda.com',    '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573001111113'),
(4, 'Julian',    'admin4@tienda.com',    '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573001111114'),
(5, 'Angela',    'admin5@tienda.com',    '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573001111115'),
(6, 'Nicolas',   'vendedor1@tienda.com', '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573002222221'),
(7, 'Sergio',    'vendedor2@tienda.com', '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573002222222'),
(8, 'Sebastian', 'vendedor3@tienda.com', '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573002222223'),
(9, 'Julian',    'vendedor4@tienda.com', '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573002222224'),
(10, 'Angela',   'vendedor5@tienda.com', '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573002222225'),
(11, 'Nicolas',  'cliente1@gmail.com',   '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573003333331'),
(12, 'Sergio',   'cliente2@gmail.com',   '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573003333332'),
(13, 'Sebastian','cliente3@gmail.com',   '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573003333333'),
(14, 'Julian',   'cliente4@gmail.com',   '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573003333334'),
(15, 'Angela',   'cliente5@gmail.com',   '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573003333335');

SELECT setval('usuario_id_usuario_seq', (SELECT MAX(ID_Usuario) FROM Usuario));

-- 2. Administrador
INSERT INTO Administrador (ID_Administrador, Nivel_Permisos) VALUES
(1, 'SuperAdmin'),
(2, 'Soporte'),
(3, 'Inventario'),
(4, 'Finanzas'),
(5, 'Moderador');

-- 3. Vendedor
INSERT INTO Vendedor (ID_Vendedor, Reputacion_Promedio, Comisiones_Acumuladas) VALUES
(6,  4.80, 150000.00),
(7,  4.50,  85000.00),
(8,  4.90, 210000.00),
(9,  4.20,  45000.00),
(10, 5.00, 310000.00);

-- 4. Cliente
INSERT INTO Cliente (ID_Cliente, Direccion_Envio) VALUES
(11, 'Calle 100 # 15-20, Bogotá'),
(12, 'Carrera 7 # 45-10, Bogotá'),
(13, 'Calle 26 # 68-90, Bogotá'),
(14, 'Carrera 15 # 85-30, Bogotá'),
(15, 'Calle 170 # 20-12, Bogotá');

-- 5. Notificacion
INSERT INTO Notificacion (ID_Notificacion, ID_Usuario, Mensaje, Medio_Envio, Estado_Lectura) VALUES
(1, 11, 'Su pedido #1 ha sido enviado.', 'Email', TRUE),
(2, 12, 'Su pago del pedido #2 fue aprobado.', 'App', TRUE),
(3, 13, 'Nueva oferta disponible en camisetas.', 'SMS', FALSE),
(4, 14, 'Su reembolso #1 está en proceso.', 'Email', FALSE),
(5, 15, 'Bienvenido a la plataforma.', 'App', TRUE);

SELECT setval('notificacion_id_notificacion_seq', (SELECT MAX(ID_Notificacion) FROM Notificacion));

-- 6. Categoria
INSERT INTO Categoria (ID_Categoria, Nombre_Categoria, ID_Administrador) VALUES
(1, 'Camisetas',  1),
(2, 'Pantalones', 2),
(3, 'Chaquetas',  3),
(4, 'Calzado',    4),
(5, 'Accesorios', 5);

SELECT setval('categoria_id_categoria_seq', (SELECT MAX(ID_Categoria) FROM Categoria));

-- 7. Prenda
INSERT INTO Prenda (ID_Prenda, ID_Categoria, Nombre, Talla, Color, Precio, Stock, URL_Imagen) VALUES
(1, 1, 'Pantalon',   'M',     'Negro',  45000.00, 20, 'https://tienda.com/img/camisa-negra.jpg'),
(2, 2, 'Chaqueta',   '32',    'Azul',  120000.00, 15, 'https://tienda.com/img/jean-azul.jpg'),
(3, 3, 'Buso',       'L',     'Verde', 250000.00,  8, 'https://tienda.com/img/chaqueta-verde.jpg'),
(4, 4, 'Zapatillas', '41',    'Blanco',180000.00, 10, 'https://tienda.com/img/tenis-blancos.jpg'),
(5, 5, 'Camiseta',   'Única', 'Café',   35000.00, 30, 'https://tienda.com/img/cinturon-cafe.jpg'),
(6, 1, 'Medias',     'S',     'Rojo',   50000.00, 15, 'https://tienda.com/img/camisa-roja.jpg');

SELECT setval('prenda_id_prenda_seq', (SELECT MAX(ID_Prenda) FROM Prenda));

-- 8. Oferta (fechas ajustadas para tener ofertas vigentes en noviembre-diciembre 2026)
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

-- 11. Item_Carrito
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

-- 13. Lista_Deseos_Prenda (incluye prenda 6 que aún no tiene ventas para probar la subconsulta P9)
INSERT INTO Lista_Deseos_Prenda (ID_Lista, ID_Prenda) VALUES
(1, 1),
(2, 2),
(3, 3),
(4, 4),
(5, 5),
(1, 6);

-- 14. Resenia
INSERT INTO Resenia (ID_Cliente, ID_Prenda, Texto_Resenia, Puntuacion) VALUES
(11, 1, 'Excelente calidad de tela y ajuste perfecto.', 5),
(12, 2, 'El color azul es un poco más oscuro que en la foto.', 4),
(13, 3, 'Súper abrigadora y de muy buena costura.', 5),
(14, 4, 'Los tenis son cómodos pero la talla viene reducida.', 3),
(15, 5, 'Cinturón de cuero genuino, muy recomendado.', 5);

SELECT setval('resenia_id_resenia_seq', (SELECT MAX(ID_Resenia) FROM Resenia));

-- 15. Pedido
INSERT INTO Pedido (ID_Pedido, ID_Cliente, ID_Vendedor, Monto_Total) VALUES
(1, 11,  6,  38250.00),   -- RN-09: suma de sus líneas (antes 140250.00)
(2, 12,  7, 108000.00),
(3, 13,  8, 200000.00),
(4, 14,  9, 171000.00),
(5, 15, 10,  26250.00);

SELECT setval('pedido_id_pedido_seq', (SELECT MAX(ID_Pedido) FROM Pedido));

-- 16. Detalle_Pedido
INSERT INTO Detalle_Pedido (ID_Pedido, ID_Detalle, ID_Prenda, ID_Oferta, Cantidad_Solicitada, Subtotal) VALUES
(1, 1, 1, 1, 1,  38250.00),
(2, 1, 2, 2, 1, 108000.00),
(3, 1, 3, 3, 1, 200000.00),
(4, 1, 4, 4, 1, 171000.00),
(5, 1, 5, 5, 1,  26250.00);

-- 17. Calificacion_Vendedor
INSERT INTO Calificacion_Vendedor (ID_Calificacion, ID_Pedido, Puntaje, Comentario_Asesoria) VALUES
(1, 1, 5, 'El vendedor respondió rápido todas mis dudas sobre la talla.'),
(2, 2, 4, 'Atención correcta y entrega a tiempo.'),
(3, 3, 5, 'Excelente servicio y amabilidad.'),
(4, 4, 3, 'Demoró un poco en responder las preguntas.'),
(5, 5, 5, 'Atención impecable y empaque de regalo perfecto.');

SELECT setval('calificacion_vendedor_id_calificacion_seq', (SELECT MAX(ID_Calificacion) FROM Calificacion_Vendedor));

-- 18. Pago
INSERT INTO Pago (ID_Pago, ID_Pedido, Metodo_Pago, Estado_Transaccion) VALUES
(1, 1, 'Tarjeta_Credito', 'Aprobado'),
(2, 2, 'PSE',             'Aprobado'),
(3, 3, 'Efectivo',        'Pendiente'),
(4, 4, 'Tarjeta_Debito',  'Rechazado'),
(5, 5, 'PSE',             'Aprobado');

SELECT setval('pago_id_pago_seq', (SELECT MAX(ID_Pago) FROM Pago));

-- 19. Reembolso
INSERT INTO Reembolso (ID_Reembolso, ID_Pedido, Monto_Devuelto, Fecha_Solicitud) VALUES
(1, 4, 171000.00, '2026-10-18 14:30:00'),
(2, 1,  38250.00, '2026-10-19 09:15:00'),
(3, 2, 108000.00, '2026-10-20 11:00:00'),
(4, 3, 200000.00, '2026-10-21 16:45:00'),
(5, 5,  26250.00, '2026-10-22 10:20:00');

SELECT setval('reembolso_id_reembolso_seq', (SELECT MAX(ID_Reembolso) FROM Reembolso));

SELECT setval('reembolso_id_reembolso_seq', (SELECT MAX(ID_Reembolso) FROM Reembolso));