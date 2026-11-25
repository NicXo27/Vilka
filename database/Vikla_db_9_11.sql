

CREATE TABLE Usuario (
    ID_Usuario SERIAL PRIMARY KEY,
	Nombre VARCHAR(100) NOT NULL,
    Correo VARCHAR(100) NOT NULL UNIQUE,
    Contrasenia VARCHAR(255) NOT NULL,
    Telefono VARCHAR(20),
    Fecha_Registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE Notificacion (
    ID_Notificacion SERIAL PRIMARY KEY,
    ID_Usuario INT NOT NULL,
    Mensaje TEXT NOT NULL,
    Medio_Envio VARCHAR(50),
    Estado_Lectura BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (ID_Usuario) REFERENCES Usuario(ID_Usuario) ON DELETE CASCADE
);  

-- Subtipos de usuarios

CREATE TABLE Cliente (
    ID_Cliente INT PRIMARY KEY,
    Direccion_Envio VARCHAR(255) NOT NULL,
    FOREIGN KEY (ID_Cliente) REFERENCES Usuario(ID_Usuario) ON DELETE CASCADE
);

CREATE TABLE Administrador (
    ID_Administrador INT PRIMARY KEY,
    Nivel_Permisos VARCHAR(50) NOT NULL,
    FOREIGN KEY (ID_Administrador) REFERENCES Usuario(ID_Usuario) ON DELETE CASCADE
);

CREATE TABLE Vendedor (
    ID_Vendedor INT PRIMARY KEY,
    Reputacion_Promedio DECIMAL(3, 2) DEFAULT 0.00,
    Comisiones_Acumuladas DECIMAL(10, 2) DEFAULT 0.00,
    FOREIGN KEY (ID_Vendedor) REFERENCES Usuario(ID_Usuario) ON DELETE CASCADE
);


-- Catalogo, categorias y ofertas


CREATE TABLE Categoria (
    ID_Categoria SERIAL PRIMARY KEY,
    Nombre_Categoria VARCHAR(100) NOT NULL,
    ID_Administrador INT,
    FOREIGN KEY (ID_Administrador) REFERENCES Administrador(ID_Administrador) ON DELETE SET NULL
);

CREATE TABLE Prenda (
    ID_Prenda SERIAL PRIMARY KEY,
    ID_Categoria INT NOT NULL,
	Nombre VARCHAR (100) NOT NULL,
    Talla VARCHAR(10) NOT NULL,
    Color VARCHAR(50) NOT NULL,
    Precio DECIMAL(10, 2) NOT NULL,
    Stock INT NOT NULL DEFAULT 0,
    URL_Imagen VARCHAR(255),
    FOREIGN KEY (ID_Categoria) REFERENCES Categoria(ID_Categoria) ON DELETE RESTRICT
);

CREATE TABLE Oferta (
    ID_Oferta SERIAL PRIMARY KEY,
    ID_Vendedor INT NOT NULL,
    Fecha_Inicio DATE NOT NULL,
    Fecha_Fin DATE NOT NULL,
    Porcentaje_Descuento DECIMAL(5, 2) NOT NULL,
    FOREIGN KEY (ID_Vendedor) REFERENCES Vendedor(ID_Vendedor) ON DELETE CASCADE
);

-- Tabla intermedia entre Oferta y Prenda
CREATE TABLE Oferta_Prenda (
    ID_Oferta INT NOT NULL,
    ID_Prenda INT NOT NULL,
    PRIMARY KEY (ID_Oferta, ID_Prenda),
    FOREIGN KEY (ID_Oferta) REFERENCES Oferta(ID_Oferta) ON DELETE CASCADE,
    FOREIGN KEY (ID_Prenda) REFERENCES Prenda(ID_Prenda) ON DELETE CASCADE
);

-- Carrito, deseos, resenias

CREATE TABLE Carrito (
    ID_Carrito SERIAL PRIMARY KEY,
    ID_Cliente INT NOT NULL,
    Estado_Carrito VARCHAR(50) DEFAULT 'Activo',
    FOREIGN KEY (ID_Cliente) REFERENCES Cliente(ID_Cliente) ON DELETE CASCADE
);

-- Entidad débil dependiente de Carrito
CREATE TABLE Item_Carrito (
    ID_Carrito INT NOT NULL,
    ID_Item_Carrito INT NOT NULL, -- Clave parcial
    ID_Prenda INT NOT NULL,
    Cantidad_Agregada INT NOT NULL DEFAULT 1,
    PRIMARY KEY (ID_Carrito, ID_Item_Carrito),
    FOREIGN KEY (ID_Carrito) REFERENCES Carrito(ID_Carrito) ON DELETE CASCADE,
    FOREIGN KEY (ID_Prenda) REFERENCES Prenda(ID_Prenda) ON DELETE RESTRICT
);

CREATE TABLE Lista_Deseos (
    ID_Lista SERIAL PRIMARY KEY,
    ID_Cliente INT NOT NULL,
    Fecha_Creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ID_Cliente) REFERENCES Cliente(ID_Cliente) ON DELETE CASCADE
);

-- Tabla intermedia entre Lista_Deseos y Prenda
CREATE TABLE Lista_Deseos_Prenda (
    ID_Lista INT NOT NULL,
    ID_Prenda INT NOT NULL,
    PRIMARY KEY (ID_Lista, ID_Prenda),
    FOREIGN KEY (ID_Lista) REFERENCES Lista_Deseos(ID_Lista) ON DELETE CASCADE,
    FOREIGN KEY (ID_Prenda) REFERENCES Prenda(ID_Prenda) ON DELETE CASCADE
);

CREATE TABLE Resenia (
    ID_Resenia SERIAL PRIMARY KEY,
    ID_Cliente INT NOT NULL,
    ID_Prenda INT NOT NULL,
    Texto_Resenia TEXT NOT NULL,
    Puntuacion INT NOT NULL,
    FOREIGN KEY (ID_Cliente) REFERENCES Cliente(ID_Cliente) ON DELETE CASCADE,
    FOREIGN KEY (ID_Prenda) REFERENCES Prenda(ID_Prenda) ON DELETE CASCADE
);


-- Pedidos, detalles, pagos y calificaciones


CREATE TABLE Pedido (
    ID_Pedido SERIAL PRIMARY KEY,
    ID_Cliente INT NOT NULL,
    ID_Vendedor INT NULL, -- (opcional)
    Fecha_Pedido TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Monto_Total DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (ID_Cliente) REFERENCES Cliente(ID_Cliente) ON DELETE RESTRICT,
    FOREIGN KEY (ID_Vendedor) REFERENCES Vendedor(ID_Vendedor) ON DELETE SET NULL
);

-- Entidad débil dependiente de Pedido
CREATE TABLE Detalle_Pedido (
    ID_Pedido INT NOT NULL,
    ID_Detalle INT NOT NULL, -- Clave parcial
    ID_Prenda INT NOT NULL,
    ID_Oferta INT NULL, -- (opcional)
    Cantidad_Solicitada INT NOT NULL,
    Subtotal DECIMAL(10, 2) NOT NULL,
    PRIMARY KEY (ID_Pedido, ID_Detalle),
    FOREIGN KEY (ID_Pedido) REFERENCES Pedido(ID_Pedido) ON DELETE CASCADE,
    FOREIGN KEY (ID_Prenda) REFERENCES Prenda(ID_Prenda) ON DELETE RESTRICT,
    FOREIGN KEY (ID_Oferta) REFERENCES Oferta(ID_Oferta) ON DELETE SET NULL
);

CREATE TABLE Calificacion_Vendedor (
    ID_Calificacion SERIAL PRIMARY KEY,
    ID_Pedido INT NOT NULL UNIQUE, -- Relación "Respalda"
    Puntaje INT NOT NULL,
    Comentario_Asesoria TEXT,
    FOREIGN KEY (ID_Pedido) REFERENCES Pedido(ID_Pedido) ON DELETE CASCADE
);

CREATE TABLE Pago (
    ID_Pago SERIAL PRIMARY KEY,
    ID_Pedido INT NOT NULL UNIQUE, -- Relación "Se salda con"
    Metodo_Pago VARCHAR(50) NOT NULL,
    Estado_Transaccion VARCHAR(50) NOT NULL,
    FOREIGN KEY (ID_Pedido) REFERENCES Pedido(ID_Pedido) ON DELETE CASCADE
);

CREATE TABLE Reembolso (
    ID_Reembolso SERIAL PRIMARY KEY,
    ID_Pedido INT NOT NULL UNIQUE, -- Relación "Origina"
    Monto_Devuelto DECIMAL(10, 2) NOT NULL,
    Fecha_Solicitud TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ID_Pedido) REFERENCES Pedido(ID_Pedido) ON DELETE CASCADE
);


-- 1. Usuario (15 usuarios en total para dar 5 a cada subtipo)
INSERT INTO Usuario (ID_Usuario, Nombre, Correo, Contrasenia, Telefono) VALUES
(1, 'Nicolas','admin1@tienda.com', '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573001111111'),
(2, 'Sergio','admin2@tienda.com', '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573001111112'),
(3, 'Sebastian','admin3@tienda.com', '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573001111113'),
(4, 'Julian','admin4@tienda.com', '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573001111114'),
(5, 'Angela','admin5@tienda.com', '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573001111115'),
(6, 'Nicolas','vendedor1@tienda.com', '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573002222221'),
(7, 'Sergio','vendedor2@tienda.com', '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573002222222'),
(8, 'Sebastian','vendedor3@tienda.com', '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573002222223'),
(9, 'Julian','vendedor4@tienda.com', '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573002222224'),
(10, 'Angela','vendedor5@tienda.com', '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573002222225'),
(11, 'Nicolas','cliente1@gmail.com', '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573003333331'),
(12, 'Sergio','cliente2@gmail.com', '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573003333332'),
(13, 'Sebastian','cliente3@gmail.com', '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573003333333'),
(14, 'Julian','cliente4@gmail.com', '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573003333334'),
(15, 'Angela','cliente5@gmail.com', '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p', '+573003333335');

SELECT setval('usuario_id_usuario_seq', (SELECT MAX(ID_Usuario) FROM Usuario));

-- 2. Administrador (5 registros)
INSERT INTO Administrador (ID_Administrador, Nivel_Permisos) VALUES
(1, 'SuperAdmin'),
(2, 'Soporte'),
(3, 'Inventario'),
(4, 'Finanzas'),
(5, 'Moderador');

-- 3. Vendedor (5 registros)
INSERT INTO Vendedor (ID_Vendedor, Reputacion_Promedio, Comisiones_Acumuladas) VALUES
(6, 4.80, 150000.00),
(7, 4.50, 85000.00),
(8, 4.90, 210000.00),
(9, 4.20, 45000.00),
(10, 5.00, 310000.00);

-- 4. Cliente (5 registros)
INSERT INTO Cliente (ID_Cliente, Direccion_Envio) VALUES
(11, 'Calle 100 # 15-20, Bogotá'),
(12, 'Carrera 7 # 45-10, Bogotá'),
(13, 'Calle 26 # 68-90, Bogotá'),
(14, 'Carrera 15 # 85-30, Bogotá'),
(15, 'Calle 170 # 20-12, Bogotá');

-- 5. Notificacion (5 registros)
INSERT INTO Notificacion (ID_Notificacion, ID_Usuario, Mensaje, Medio_Envio, Estado_Lectura) VALUES
(1, 11, 'Su pedido #1 ha sido enviado.', 'Email', TRUE),
(2, 12, 'Su pago del pedido #2 fue aprobado.', 'App', TRUE),
(3, 13, 'Nueva oferta disponible en camisetas.', 'SMS', FALSE),
(4, 14, 'Su reembolso #4 está en proceso.', 'Email', FALSE),
(5, 15, 'Bienvenido a la plataforma.', 'App', TRUE);

SELECT setval('notificacion_id_notificacion_seq', (SELECT MAX(ID_Notificacion) FROM Notificacion));

-- 6. Categoria (5 registros)
INSERT INTO Categoria (ID_Categoria, Nombre_Categoria, ID_Administrador) VALUES
(1, 'Camisetas', 1),
(2, 'Pantalones', 2),
(3, 'Chaquetas', 3),
(4, 'Calzado', 4),
(5, 'Accesorios', 5);

SELECT setval('categoria_id_categoria_seq', (SELECT MAX(ID_Categoria) FROM Categoria));

-- 7. Prenda (5 registros)
INSERT INTO Prenda (ID_Prenda, ID_Categoria, Nombre, Talla, Color, Precio, Stock, URL_Imagen) VALUES
(1, 1, 'Pantalon','M', 'Negro', 45000.00, 20, 'https://tienda.com/img/camisa-negra.jpg'),
(2, 2, 'Chaqueta','32', 'Azul', 120000.00, 15, 'https://tienda.com/img/jean-azul.jpg'),
(3, 3, 'Buso','L', 'Verde', 250000.00, 8, 'https://tienda.com/img/chaqueta-verde.jpg'),
(4, 4, 'Zapatillas','41', 'Blanco', 180000.00, 10, 'https://tienda.com/img/tenis-blancos.jpg'),
(5, 5, 'Camiseta','Única', 'Café', 35000.00, 30, 'https://tienda.com/img/cinturon-cafe.jpg'),
(6, 1, 'Medias','S', 'Rojo', 50000.00, 15, 'https://tienda.com/img/camisa-roja.jpg');

SELECT setval('prenda_id_prenda_seq', (SELECT MAX(ID_Prenda) FROM Prenda));

-- 8. Oferta (5 registros)
INSERT INTO Oferta (ID_Oferta, ID_Vendedor, Fecha_Inicio, Fecha_Fin, Porcentaje_Descuento) VALUES
(1, 6, '2026-10-01', '2026-10-31', 15.00),
(2, 7, '2026-10-05', '2026-10-25', 10.00),
(3, 8, '2026-10-10', '2026-11-10', 20.00),
(4, 9, '2026-10-15', '2026-10-20', 5.00),
(5, 10, '2026-10-01', '2026-12-31', 25.00);

SELECT setval('oferta_id_oferta_seq', (SELECT MAX(ID_Oferta) FROM Oferta));

-- 9. Oferta_Prenda (5 registros)
INSERT INTO Oferta_Prenda (ID_Oferta, ID_Prenda) VALUES
(1, 1),
(2, 2),
(3, 3),
(4, 4),
(5, 5);

-- 10. Carrito (5 registros)
INSERT INTO Carrito (ID_Carrito, ID_Cliente, Estado_Carrito) VALUES
(1, 11, 'Activo'),
(2, 12, 'Inactivo'),
(3, 13, 'Activo'),
(4, 14, 'Abandonado'),
(5, 15, 'Inactivo');

SELECT setval('carrito_id_carrito_seq', (SELECT MAX(ID_Carrito) FROM Carrito));

-- 11. Item_Carrito (5 registros)
INSERT INTO Item_Carrito (ID_Carrito, ID_Item_Carrito, ID_Prenda, Cantidad_Agregada) VALUES
(1, 1, 1, 2),
(2, 1, 2, 1),
(3, 1, 3, 1),
(4, 1, 4, 3),
(5, 1, 5, 2);

-- 12. Lista_Deseos (5 registros)
INSERT INTO Lista_Deseos (ID_Lista, ID_Cliente) VALUES
(1, 11),
(2, 12),
(3, 13),
(4, 14),
(5, 15);

SELECT setval('lista_deseos_id_lista_seq', (SELECT MAX(ID_Lista) FROM Lista_Deseos));

-- 13. Lista_Deseos_Prenda (5 registros)
INSERT INTO Lista_Deseos_Prenda (ID_Lista, ID_Prenda) VALUES
(1, 1),
(2, 2),
(3, 3),
(4, 4),
(5, 5);

-- 14. Resenia (5 registros)
INSERT INTO Resenia (ID_Cliente, ID_Prenda, Texto_Resenia, Puntuacion) VALUES
(11, 1, 'Excelente calidad de tela y ajuste perfecto.', 5),
(12, 2, 'El color azul es un poco más oscuro que en la foto.', 4),
(13, 3, 'Súper abrigadora y de muy buena costura.', 5),
(14, 4, 'Los tenis son cómodos pero la talla viene reducida.', 3),
(15, 5, 'Cinturón de cuero genuino, muy recomendado.', 5);

SELECT setval('resenia_id_resenia_seq', (SELECT MAX(ID_Resenia) FROM Resenia));

-- 15. Pedido (5 registros)
INSERT INTO Pedido (ID_Pedido, ID_Cliente, ID_Vendedor, Monto_Total) VALUES
(1, 11, 6, 140250.00),
(2, 12, 7, 108000.00),
(3, 13, 8, 200000.00),
(4, 14, 9, 171000.00),
(5, 15, 10, 26250.00);

SELECT setval('pedido_id_pedido_seq', (SELECT MAX(ID_Pedido) FROM Pedido));

-- 16. Detalle_Pedido (5 registros)
INSERT INTO Detalle_Pedido (ID_Pedido, ID_Detalle, ID_Prenda, ID_Oferta, Cantidad_Solicitada, Subtotal) VALUES
(1, 1, 1, 1, 1, 38250.00),
(2, 1, 2, 2, 1, 108000.00),
(3, 1, 3, 3, 1, 200000.00),
(4, 1, 4, 4, 1, 171000.00),
(5, 1, 5, 5, 1, 26250.00);

-- 17. Calificacion_Vendedor (5 registros)
INSERT INTO Calificacion_Vendedor (ID_Calificacion, ID_Pedido, Puntaje, Comentario_Asesoria) VALUES
(1, 1, 5, 'El vendedor respondió rápido todas mis dudas sobre la talla.'),
(2, 2, 4, 'Atención correcta y entrega a tiempo.'),
(3, 3, 5, 'Excelente servicio y amabilidad.'),
(4, 4, 3, 'Demoró un poco en responder las preguntas.'),
(5, 5, 5, 'Atención impecable y empaque de regalo perfecto.');

SELECT setval('calificacion_vendedor_id_calificacion_seq', (SELECT MAX(ID_Calificacion) FROM Calificacion_Vendedor));

-- 18. Pago (5 registros)
INSERT INTO Pago (ID_Pago, ID_Pedido, Metodo_Pago, Estado_Transaccion) VALUES
(1, 1, 'Tarjeta_Credito', 'Aprobado'),
(2, 2, 'PSE', 'Aprobado'),
(3, 3, 'Efectivo', 'Pendiente'),
(4, 4, 'Tarjeta_Debito', 'Rechazado'),
(5, 5, 'PSE', 'Aprobado');

SELECT setval('pago_id_pago_seq', (SELECT MAX(ID_Pago) FROM Pago));

-- 19. Reembolso (5 registros)
INSERT INTO Reembolso (ID_Reembolso, ID_Pedido, Monto_Devuelto, Fecha_Solicitud) VALUES
(1, 4, 171000.00, '2026-10-18 14:30:00'),
(2, 1, 38250.00, '2026-10-19 09:15:00'),
(3, 2, 108000.00, '2026-10-20 11:00:00'),
(4, 3, 200000.00, '2026-10-21 16:45:00'),
(5, 5, 26250.00, '2026-10-22 10:20:00');

SELECT setval('reembolso_id_reembolso_seq', (SELECT MAX(ID_Reembolso) FROM Reembolso));

ALTER TABLE Usuario
	ADD CONSTRAINT chk_fecha_registro CHECK(Fecha_Registro > '2026-10-01');

ALTER TABLE Usuario
	ADD CONSTRAINT chk_constraseña
	CHECK (
		CHAR_LENGTH(contrasenia) BETWEEN 8 AND 100
		AND REGEXP_LIKE(contrasenia, '[A-Z]', 'c')
		AND REGEXP_LIKE(contrasenia, '[0-9]')
	);

ALTER TABLE Vendedor
	ADD CONSTRAINT chk_reputacion_promedio CHECK(Reputacion_Promedio >= 0);

ALTER TABLE Vendedor
	ADD CONSTRAINT chk_comisiones_acumuladas CHECK(Comisiones_Acumuladas >= 0);

ALTER TABLE Prenda
	ADD CONSTRAINT chk_precio CHECK(Precio > 0);              -- RN-03

ALTER TABLE Prenda
	ADD CONSTRAINT chk_stock CHECK(Stock >= 0);

ALTER TABLE Oferta
	ADD CONSTRAINT chk_porcentaje_descuento CHECK(Porcentaje_Descuento BETWEEN 1 AND 100);  -- RN-14

ALTER TABLE Oferta
	ADD CONSTRAINT chk_oferta_fechas CHECK(Fecha_Inicio <= Fecha_Fin);                -- RN-15

ALTER TABLE Carrito
	ALTER COLUMN Estado_Carrito SET NOT NULL;

ALTER TABLE Item_Carrito
	ADD CONSTRAINT chk_cantidad_agregada CHECK(Cantidad_Agregada > 0);

ALTER TABLE Resenia
	ADD CONSTRAINT chk_puntuacion CHECK(Puntuacion BETWEEN 1 AND 5);   -- RN-10

ALTER TABLE Pedido
	ADD CONSTRAINT chk_monto_total CHECK(Monto_Total >= 0);

ALTER TABLE Detalle_Pedido
	ADD CONSTRAINT chk_cantidad_solicitada CHECK(Cantidad_Solicitada > 0);

ALTER TABLE Detalle_Pedido
	ADD CONSTRAINT chk_subtotal CHECK(Subtotal >= 0);

ALTER TABLE Calificacion_Vendedor
	ADD CONSTRAINT chk_puntaje CHECK(Puntaje BETWEEN 1 AND 5);         -- RN-10

ALTER TABLE Reembolso
	ADD CONSTRAINT chk_monto_devuelto CHECK(Monto_Devuelto >= 0);

ALTER TABLE Notificacion
	DROP CONSTRAINT notificacion_id_usuario_fkey;

ALTER TABLE Notificacion
	ADD CONSTRAINT fk_notificacion_usuario
	FOREIGN KEY (ID_Usuario)
	REFERENCES Usuario(ID_Usuario)
	ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Cliente
	DROP CONSTRAINT cliente_id_cliente_fkey;

ALTER TABLE Cliente
	ADD CONSTRAINT fk_cliente_usuario
	FOREIGN KEY (ID_Cliente)
	REFERENCES Usuario(ID_Usuario)
	ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Administrador
	DROP CONSTRAINT administrador_id_administrador_fkey;

ALTER TABLE Administrador
	ADD CONSTRAINT fk_administrador_usuario
	FOREIGN KEY (ID_Administrador)
	REFERENCES Usuario(ID_Usuario)
	ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Vendedor
	DROP CONSTRAINT vendedor_id_vendedor_fkey;

ALTER TABLE Vendedor
	ADD CONSTRAINT fk_vendedor_usuario
	FOREIGN KEY (ID_Vendedor)
	REFERENCES Usuario(ID_Usuario)
	ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Categoria
	DROP CONSTRAINT categoria_id_administrador_fkey;

ALTER TABLE Categoria
	ADD CONSTRAINT fk_categoria_administrador
	FOREIGN KEY (ID_Administrador)
	REFERENCES Administrador(ID_Administrador)
	ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE Prenda
	DROP CONSTRAINT prenda_id_categoria_fkey;

ALTER TABLE Prenda
	ADD CONSTRAINT fk_prenda_categoria
	FOREIGN KEY (ID_Categoria)
	REFERENCES Categoria(ID_Categoria)
	ON DELETE RESTRICT ON UPDATE CASCADE;   -- ID_Categoria es NOT NULL: SET NULL no es posible

ALTER TABLE Oferta
	DROP CONSTRAINT oferta_id_vendedor_fkey;

ALTER TABLE Oferta
	ADD CONSTRAINT fk_oferta_vendedor
	FOREIGN KEY (ID_Vendedor)
	REFERENCES Vendedor(ID_Vendedor)
	ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Oferta_Prenda
	DROP CONSTRAINT oferta_prenda_id_oferta_fkey;

ALTER TABLE Oferta_Prenda
	ADD CONSTRAINT fk_oferta_prenda_oferta
	FOREIGN KEY (ID_Oferta)
	REFERENCES Oferta(ID_Oferta)
	ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Oferta_Prenda
	DROP CONSTRAINT oferta_prenda_id_prenda_fkey;

ALTER TABLE Oferta_Prenda
	ADD CONSTRAINT fk_oferta_prenda_prenda
	FOREIGN KEY (ID_Prenda)
	REFERENCES Prenda(ID_Prenda)
	ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Carrito
	DROP CONSTRAINT carrito_id_cliente_fkey;

ALTER TABLE Carrito
	ADD CONSTRAINT fk_carrito_cliente
	FOREIGN KEY (ID_Cliente)
	REFERENCES Cliente(ID_Cliente)
	ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Item_Carrito
	DROP CONSTRAINT item_carrito_id_carrito_fkey;

ALTER TABLE Item_Carrito
	ADD CONSTRAINT fk_item_carrito_carrito
	FOREIGN KEY (ID_Carrito)
	REFERENCES Carrito(ID_Carrito)
	ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Item_Carrito
	DROP CONSTRAINT item_carrito_id_prenda_fkey;

ALTER TABLE Item_Carrito
	ADD CONSTRAINT fk_item_carrito_prenda
	FOREIGN KEY (ID_Prenda)
	REFERENCES Prenda(ID_Prenda)
	ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE Lista_Deseos
	DROP CONSTRAINT lista_deseos_id_cliente_fkey;

ALTER TABLE Lista_Deseos
	ADD CONSTRAINT fk_lista_deseos_cliente
	FOREIGN KEY (ID_Cliente)
	REFERENCES Cliente(ID_Cliente)
	ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Lista_Deseos_Prenda
	DROP CONSTRAINT lista_deseos_prenda_id_lista_fkey;

ALTER TABLE Lista_Deseos_Prenda
	ADD CONSTRAINT fk_lista_deseos_prenda_lista_deseos
	FOREIGN KEY (ID_Lista)
	REFERENCES Lista_Deseos(ID_Lista)
	ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Lista_Deseos_Prenda
	DROP CONSTRAINT lista_deseos_prenda_id_prenda_fkey;

ALTER TABLE Lista_Deseos_Prenda
	ADD CONSTRAINT fk_lista_deseos_prenda_prenda
	FOREIGN KEY (ID_Prenda)
	REFERENCES Prenda(ID_Prenda)
	ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Resenia
	DROP CONSTRAINT resenia_id_cliente_fkey;

ALTER TABLE Resenia
	ADD CONSTRAINT fk_resenia_cliente
	FOREIGN KEY (ID_Cliente)
	REFERENCES Cliente(ID_Cliente)
	ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Resenia
	DROP CONSTRAINT resenia_id_prenda_fkey;

ALTER TABLE Resenia
	ADD CONSTRAINT fk_resenia_prenda
	FOREIGN KEY (ID_Prenda)
	REFERENCES Prenda(ID_Prenda)
	ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Pedido
	DROP CONSTRAINT pedido_id_cliente_fkey;

ALTER TABLE Pedido
	ADD CONSTRAINT fk_pedido_cliente
	FOREIGN KEY (ID_Cliente)
	REFERENCES Cliente(ID_Cliente)
	ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE Pedido
	DROP CONSTRAINT pedido_id_vendedor_fkey;

ALTER TABLE Pedido
	ADD CONSTRAINT fk_pedido_vendedor
	FOREIGN KEY (ID_Vendedor)
	REFERENCES Vendedor(ID_Vendedor)
	ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE Detalle_Pedido
	DROP CONSTRAINT detalle_pedido_id_pedido_fkey;

ALTER TABLE Detalle_Pedido
	ADD CONSTRAINT fk_detalle_pedido_pedido
	FOREIGN KEY (ID_Pedido)
	REFERENCES Pedido(ID_Pedido)
	ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Detalle_Pedido
	DROP CONSTRAINT detalle_pedido_id_prenda_fkey;

ALTER TABLE Detalle_Pedido
	ADD CONSTRAINT fk_detalle_pedido_prenda
	FOREIGN KEY (ID_Prenda)
	REFERENCES Prenda(ID_Prenda)
	ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE Detalle_Pedido
	DROP CONSTRAINT detalle_pedido_id_oferta_fkey;

ALTER TABLE Detalle_Pedido
	ADD CONSTRAINT fk_detalle_pedido_oferta
	FOREIGN KEY (ID_Oferta)
	REFERENCES Oferta(ID_Oferta)
	ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE Calificacion_Vendedor
	DROP CONSTRAINT calificacion_vendedor_id_pedido_fkey;

ALTER TABLE Calificacion_Vendedor
	ADD CONSTRAINT fk_calificacion_vendedor_pedido
	FOREIGN KEY (ID_Pedido)
	REFERENCES Pedido(ID_Pedido)
	ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Pago
	DROP CONSTRAINT pago_id_pedido_fkey;

ALTER TABLE Pago
	ADD CONSTRAINT fk_pago_pedido
	FOREIGN KEY (ID_Pedido)
	REFERENCES Pedido(ID_Pedido)
	ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE Reembolso
	DROP CONSTRAINT reembolso_id_pedido_fkey;

ALTER TABLE Reembolso
	ADD CONSTRAINT fk_reembolso_pedido
	FOREIGN KEY (ID_Pedido)
	REFERENCES Pedido(ID_Pedido)
	ON DELETE RESTRICT ON UPDATE CASCADE;

--VISTAS
CREATE VIEW v_detalle_pedidos_cliente AS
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


 CREATE VIEW v_reporte_ventas_categoria AS
SELECT c.Nombre_Categoria AS categoria,
    COUNT(DISTINCT pr.ID_Prenda) AS total_prendas_catalogo,
    COALESCE(SUM(dp.Cantidad_Solicitada), 0) AS unidades_vendidas,
    COALESCE(SUM(dp.Subtotal), 0) AS ingresos_totales,
    ROUND(COALESCE(AVG(pr.Precio), 0), 2) AS precio_promedio_prenda
FROM Categoria c
LEFT JOIN Prenda pr ON c.ID_Categoria = pr.ID_Categoria
LEFT JOIN Detalle_Pedido dp ON pr.ID_Prenda = dp.ID_Prenda
GROUP BY c.ID_Categoria, c.Nombre_Categoria
ORDER BY ingresos_totales DESC;


 CREATE VIEW v_prendas_disponibles AS
SELECT ID_Prenda, ID_Categoria, Nombre, Talla, Color, Precio, Stock
FROM Prenda
WHERE Stock > 0
WITH CHECK OPTION;
 


 CREATE VIEW v_cliente_seguridad AS
SELECT 
    c.ID_Cliente,
    u.Nombre AS cliente_nombre,
    c.Direccion_Envio
FROM Cliente c
JOIN Usuario u ON c.ID_Cliente = u.ID_Usuario;


-- =====================================================================
-- REGLAS DE NEGOCIO CON TRIGGERS Y FUNCIONES
-- Las reglas que un CHECK no puede expresar porque involucran varias
-- tablas (RN-05, RN-09, RN-11, RN-12, RN-16).
--
-- Se crean después de los INSERT de prueba. Las funciones de trigger son
-- SECURITY DEFINER: la regla se aplica completa aunque quien hace el
-- cambio (p. ej. vilka_app) no tenga permiso sobre las otras tablas que
-- hay que actualizar (Pedido.Monto_Total, Item_Carrito, Prenda.Stock).
-- =====================================================================

-- ---------------------------------------------------------------------
-- RN-09 (parte 1): el subtotal de cada línea es precio x cantidad menos
-- el descuento de la oferta, y la oferta debe aplicar a esa prenda.
-- El subtotal lo calcula la BD: lo que envíe el usuario se ignora.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_rn09_calcular_subtotal()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_precio    Prenda.Precio%TYPE;
    v_descuento Oferta.Porcentaje_Descuento%TYPE := 0;
BEGIN
    SELECT Precio INTO v_precio FROM Prenda WHERE ID_Prenda = NEW.ID_Prenda;
    IF NOT FOUND THEN
        RETURN NEW;   -- la FK fk_detalle_pedido_prenda rechaza el registro
    END IF;

    IF NEW.ID_Oferta IS NOT NULL
       AND EXISTS (SELECT 1 FROM Oferta WHERE ID_Oferta = NEW.ID_Oferta) THEN
        SELECT o.Porcentaje_Descuento INTO v_descuento
        FROM Oferta o
        JOIN Oferta_Prenda op ON op.ID_Oferta = o.ID_Oferta
        WHERE o.ID_Oferta = NEW.ID_Oferta
          AND op.ID_Prenda = NEW.ID_Prenda;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'RN-09: la oferta % no aplica a la prenda %',
                NEW.ID_Oferta, NEW.ID_Prenda;
        END IF;
    END IF;

    NEW.Subtotal := ROUND(v_precio * NEW.Cantidad_Solicitada * (1 - v_descuento / 100), 2);
    RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------
-- RN-05: no se puede vender más de lo que hay en stock.
-- Al registrar una línea de pedido se descuenta el inventario; si la
-- línea se borra o se cambia, el inventario se devuelve o se ajusta.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_rn05_controlar_stock()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_disponible Prenda.Stock%TYPE;
BEGIN
    -- Devolver al inventario lo que tenía la línea anterior
    IF TG_OP IN ('UPDATE', 'DELETE') THEN
        UPDATE Prenda SET Stock = Stock + OLD.Cantidad_Solicitada
        WHERE ID_Prenda = OLD.ID_Prenda;
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;

    -- Descontar la nueva cantidad solo si alcanza el stock
    UPDATE Prenda SET Stock = Stock - NEW.Cantidad_Solicitada
    WHERE ID_Prenda = NEW.ID_Prenda
      AND Stock >= NEW.Cantidad_Solicitada;

    IF NOT FOUND THEN
        SELECT Stock INTO v_disponible FROM Prenda WHERE ID_Prenda = NEW.ID_Prenda;
        IF FOUND THEN
            RAISE EXCEPTION 'RN-05: stock insuficiente para la prenda % (disponible: %, solicitado: %)',
                NEW.ID_Prenda, v_disponible, NEW.Cantidad_Solicitada;
        END IF;
        -- Si la prenda no existe, la FK rechaza el registro
    END IF;

    RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------
-- RN-09 (parte 2): el monto total del pedido es la suma de sus líneas.
-- Al crear un pedido el monto arranca en la suma actual (0), y cada vez
-- que cambia una línea se recalcula. No se puede editar a mano.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_total_pedido(p_id_pedido INT)
RETURNS NUMERIC
LANGUAGE sql
STABLE
AS $$
    SELECT COALESCE(SUM(Subtotal), 0)
    FROM Detalle_Pedido
    WHERE ID_Pedido = p_id_pedido;
$$;

CREATE OR REPLACE FUNCTION fn_rn09_validar_monto_pedido()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_total Pedido.Monto_Total%TYPE := fn_total_pedido(NEW.ID_Pedido);
BEGIN
    IF TG_OP = 'INSERT' THEN
        NEW.Monto_Total := v_total;   -- un pedido nuevo aún no tiene líneas
    ELSIF NEW.Monto_Total IS DISTINCT FROM v_total THEN
        RAISE EXCEPTION 'RN-09: el monto total del pedido % debe ser la suma de sus líneas (%)',
            NEW.ID_Pedido, v_total;
    END IF;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION fn_rn09_actualizar_monto_pedido()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF TG_OP IN ('INSERT', 'UPDATE') THEN
        UPDATE Pedido SET Monto_Total = fn_total_pedido(NEW.ID_Pedido)
        WHERE ID_Pedido = NEW.ID_Pedido;
    END IF;
    IF TG_OP IN ('UPDATE', 'DELETE') AND OLD.ID_Pedido IS DISTINCT FROM NEW.ID_Pedido THEN
        UPDATE Pedido SET Monto_Total = fn_total_pedido(OLD.ID_Pedido)
        WHERE ID_Pedido = OLD.ID_Pedido;
    END IF;
    RETURN NULL;
END;
$$;

-- ---------------------------------------------------------------------
-- RN-11 y RN-12: un reembolso solo procede sobre un pedido con pago
-- aprobado, y no puede superar el monto total pagado.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_rn11_rn12_validar_reembolso()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_total  Pedido.Monto_Total%TYPE;
    v_estado Pago.Estado_Transaccion%TYPE;
BEGIN
    SELECT Monto_Total INTO v_total FROM Pedido WHERE ID_Pedido = NEW.ID_Pedido;
    IF NOT FOUND THEN
        RETURN NEW;   -- la FK fk_reembolso_pedido rechaza el registro
    END IF;

    SELECT Estado_Transaccion INTO v_estado FROM Pago WHERE ID_Pedido = NEW.ID_Pedido;
    IF v_estado IS DISTINCT FROM 'Aprobado' THEN
        RAISE EXCEPTION 'RN-11: el pedido % no tiene un pago aprobado (estado: %)',
            NEW.ID_Pedido, COALESCE(v_estado, 'sin pago');
    END IF;

    IF NEW.Monto_Devuelto > v_total THEN
        RAISE EXCEPTION 'RN-12: el reembolso (%) supera el monto pagado del pedido % (%)',
            NEW.Monto_Devuelto, NEW.ID_Pedido, v_total;
    END IF;

    RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------
-- RN-16: cuando el pago de un pedido queda aprobado, se vacía el carrito
-- activo del cliente.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_rn16_vaciar_carrito()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    DELETE FROM Item_Carrito ic
    USING Carrito c, Pedido p
    WHERE ic.ID_Carrito   = c.ID_Carrito
      AND c.ID_Cliente     = p.ID_Cliente
      AND c.Estado_Carrito = 'Activo'
      AND p.ID_Pedido      = NEW.ID_Pedido;
    RETURN NULL;
END;
$$;

-- Los triggers BEFORE de una tabla se ejecutan en orden alfabético:
-- primero se calcula el subtotal (10) y después se descuenta el stock (20).
CREATE TRIGGER trg_detalle_10_subtotal
    BEFORE INSERT OR UPDATE OF ID_Prenda, ID_Oferta, Cantidad_Solicitada, Subtotal ON Detalle_Pedido
    FOR EACH ROW EXECUTE FUNCTION fn_rn09_calcular_subtotal();

CREATE TRIGGER trg_detalle_20_stock
    BEFORE INSERT OR DELETE OR UPDATE OF ID_Prenda, Cantidad_Solicitada ON Detalle_Pedido
    FOR EACH ROW EXECUTE FUNCTION fn_rn05_controlar_stock();

CREATE TRIGGER trg_detalle_30_monto_pedido
    AFTER INSERT OR DELETE OR UPDATE ON Detalle_Pedido
    FOR EACH ROW EXECUTE FUNCTION fn_rn09_actualizar_monto_pedido();

CREATE TRIGGER trg_pedido_monto
    BEFORE INSERT OR UPDATE OF Monto_Total ON Pedido
    FOR EACH ROW EXECUTE FUNCTION fn_rn09_validar_monto_pedido();

CREATE TRIGGER trg_reembolso_validar
    BEFORE INSERT OR UPDATE OF ID_Pedido, Monto_Devuelto ON Reembolso
    FOR EACH ROW EXECUTE FUNCTION fn_rn11_rn12_validar_reembolso();

CREATE TRIGGER trg_pago_aprobado_insert
    AFTER INSERT ON Pago
    FOR EACH ROW WHEN (NEW.Estado_Transaccion = 'Aprobado')
    EXECUTE FUNCTION fn_rn16_vaciar_carrito();

CREATE TRIGGER trg_pago_aprobado_update
    AFTER UPDATE OF Estado_Transaccion ON Pago
    FOR EACH ROW WHEN (NEW.Estado_Transaccion = 'Aprobado'
                       AND OLD.Estado_Transaccion IS DISTINCT FROM 'Aprobado')
    EXECUTE FUNCTION fn_rn16_vaciar_carrito();

-- Alinea los montos de los datos de prueba con sus líneas (RN-09).
-- El pedido 1 tenía 140250.00 pero su única línea suma 38250.00.
UPDATE Pedido SET Monto_Total = fn_total_pedido(ID_Pedido);

-- ---------------------------------------------------------------------
-- Compra completa en una sola transacción: convierte el carrito activo
-- del cliente en un pedido pagado con tarjeta.
--   1. crea el pedido (con o sin vendedor asesor, RN-07)
--   2. pasa cada ítem del carrito a una línea, con la mejor oferta vigente
--      (los triggers calculan el subtotal, descuentan el stock y el total)
--   3. registra el pago aprobado (el trigger vacía el carrito, RN-16)
--   4. notifica al cliente (RF-13)
-- Si cualquier paso falla (p. ej. RN-05 sin stock), no queda nada a medias.
-- Es SECURITY INVOKER: se ejecuta con los permisos de quien la llama.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION realizar_pedido(
    p_id_cliente  INT,
    p_metodo_pago VARCHAR,
    p_id_vendedor INT DEFAULT NULL)
RETURNS INT
LANGUAGE plpgsql
AS $$
DECLARE
    v_carrito Carrito.ID_Carrito%TYPE;
    v_pedido  Pedido.ID_Pedido%TYPE;
BEGIN
    SELECT c.ID_Carrito INTO v_carrito
    FROM Carrito c
    WHERE c.ID_Cliente = p_id_cliente
      AND c.Estado_Carrito = 'Activo'
      AND EXISTS (SELECT 1 FROM Item_Carrito ic WHERE ic.ID_Carrito = c.ID_Carrito)
    ORDER BY c.ID_Carrito DESC
    LIMIT 1;

    IF v_carrito IS NULL THEN
        RAISE EXCEPTION 'El cliente % no tiene un carrito activo con productos', p_id_cliente;
    END IF;

    INSERT INTO Pedido (ID_Cliente, ID_Vendedor, Monto_Total)
    VALUES (p_id_cliente, p_id_vendedor, 0)
    RETURNING ID_Pedido INTO v_pedido;

    INSERT INTO Detalle_Pedido (ID_Pedido, ID_Detalle, ID_Prenda, ID_Oferta,
                                Cantidad_Solicitada, Subtotal)
    SELECT v_pedido,
           ROW_NUMBER() OVER (ORDER BY ic.ID_Item_Carrito),
           ic.ID_Prenda,
           (SELECT o.ID_Oferta
              FROM Oferta o
              JOIN Oferta_Prenda op ON op.ID_Oferta = o.ID_Oferta
             WHERE op.ID_Prenda = ic.ID_Prenda
               AND CURRENT_DATE BETWEEN o.Fecha_Inicio AND o.Fecha_Fin
             ORDER BY o.Porcentaje_Descuento DESC
             LIMIT 1),
           ic.Cantidad_Agregada,
           0   -- lo calcula trg_detalle_10_subtotal
    FROM Item_Carrito ic
    WHERE ic.ID_Carrito = v_carrito;

    INSERT INTO Pago (ID_Pedido, Metodo_Pago, Estado_Transaccion)
    VALUES (v_pedido, p_metodo_pago, 'Aprobado');

    INSERT INTO Notificacion (ID_Usuario, Mensaje, Medio_Envio)
    VALUES (p_id_cliente, 'Su pedido #' || v_pedido || ' fue registrado y pagado.', 'App');

    RETURN v_pedido;
END;
$$;

-- Las funciones son ejecutables por PUBLIC por defecto: se restringen
REVOKE EXECUTE ON FUNCTION realizar_pedido(INT, VARCHAR, INT) FROM PUBLIC;


--PERMISOS
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL TABLES	IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC;
 
 
-- ---------------------------------------------------------------------
-- 1. Roles y usuarios (CREATE USER = CREATE ROLE + LOGIN)
-- ---------------------------------------------------------------------
CREATE ROLE rol_lectura;                                  	-- rol de grupo, sin LOGIN
CREATE USER vilka_app    	PASSWORD 'cambiar_esta_clave';   -- backend de la tienda
CREATE USER vilka_reportes   PASSWORD 'cambiar_esta_clave';   -- analista / reportes
CREATE USER vilka_inventario PASSWORD 'cambiar_esta_clave';   -- gestor de catálogo (opcional)
 
GRANT rol_lectura TO vilka_reportes;
 
-- Todos necesitan poder "entrar" al esquema public
GRANT USAGE ON SCHEMA public TO vilka_app, rol_lectura, vilka_inventario;
 
 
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
GRANT SELECT ON v_detalle_pedidos_cliente, v_prendas_disponibles TO vilka_app;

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
GRANT SELECT ON v_reporte_ventas_categoria,
            	v_detalle_pedidos_cliente,
            	v_cliente_seguridad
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




