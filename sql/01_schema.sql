-- pgcrypto: hashes BCrypt de las contraseñas (RNF-01). Viene incluida con PostgreSQL.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE Usuario (
    ID_Usuario SERIAL CONSTRAINT pk_usuario PRIMARY KEY,
    Nombre VARCHAR(100) NOT NULL,
    Correo VARCHAR(100) NOT NULL CONSTRAINT uq_usuario_correo UNIQUE,
    Contrasenia VARCHAR(255) NOT NULL,
    Telefono VARCHAR(20),
    Fecha_Registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE Notificacion (
    ID_Notificacion SERIAL CONSTRAINT pk_notificacion PRIMARY KEY,
    ID_Usuario INT NOT NULL,
    Mensaje TEXT NOT NULL,
    Medio_Envio VARCHAR(50),
    Estado_Lectura BOOLEAN DEFAULT FALSE,
    CONSTRAINT fk_notificacion_usuario
        FOREIGN KEY (ID_Usuario) REFERENCES Usuario(ID_Usuario)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE Cliente (
    ID_Cliente INT CONSTRAINT pk_cliente PRIMARY KEY,
    Direccion_Envio VARCHAR(255) NOT NULL,
    CONSTRAINT fk_cliente_usuario
        FOREIGN KEY (ID_Cliente) REFERENCES Usuario(ID_Usuario)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE Administrador (
    ID_Administrador INT CONSTRAINT pk_administrador PRIMARY KEY,
    Nivel_Permisos VARCHAR(50) NOT NULL,
    CONSTRAINT fk_administrador_usuario
        FOREIGN KEY (ID_Administrador) REFERENCES Usuario(ID_Usuario)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE Vendedor (
    ID_Vendedor INT CONSTRAINT pk_vendedor PRIMARY KEY,
    Reputacion_Promedio DECIMAL(3, 2) DEFAULT 0.00,
    Comisiones_Acumuladas DECIMAL(10, 2) DEFAULT 0.00,
    Porcentaje_Comision DECIMAL(5, 2) NOT NULL DEFAULT 5.00,   -- el que gana en sus próximas ventas
    Activo BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT fk_vendedor_usuario
        FOREIGN KEY (ID_Vendedor) REFERENCES Usuario(ID_Usuario)
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- ---------------------------------------------------------------------
-- 2. Catálogo, categorías y ofertas
-- ---------------------------------------------------------------------
CREATE TABLE Categoria (
    ID_Categoria SERIAL CONSTRAINT pk_categoria PRIMARY KEY,
    Nombre_Categoria VARCHAR(100) NOT NULL,
    ID_Administrador INT,
    CONSTRAINT fk_categoria_administrador
        FOREIGN KEY (ID_Administrador) REFERENCES Administrador(ID_Administrador)
        ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE Prenda (
    ID_Prenda SERIAL CONSTRAINT pk_prenda PRIMARY KEY,
    ID_Categoria INT NOT NULL,
    Nombre VARCHAR(100) NOT NULL,
    Talla VARCHAR(10) NOT NULL,
    Color VARCHAR(50) NOT NULL,
    Precio DECIMAL(10, 2) NOT NULL,
    Stock INT NOT NULL DEFAULT 0,
    URL_Imagen VARCHAR(255),
    CONSTRAINT fk_prenda_categoria
        FOREIGN KEY (ID_Categoria) REFERENCES Categoria(ID_Categoria)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE Oferta (
    ID_Oferta SERIAL CONSTRAINT pk_oferta PRIMARY KEY,
    ID_Vendedor INT NOT NULL,
    Fecha_Inicio DATE NOT NULL,
    Fecha_Fin DATE NOT NULL,
    Porcentaje_Descuento DECIMAL(5, 2) NOT NULL,
    CONSTRAINT fk_oferta_vendedor
        FOREIGN KEY (ID_Vendedor) REFERENCES Vendedor(ID_Vendedor)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE Oferta_Prenda (
    ID_Oferta INT NOT NULL,
    ID_Prenda INT NOT NULL,
    CONSTRAINT pk_oferta_prenda PRIMARY KEY (ID_Oferta, ID_Prenda),
    CONSTRAINT fk_oferta_prenda_oferta
        FOREIGN KEY (ID_Oferta) REFERENCES Oferta(ID_Oferta)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_oferta_prenda_prenda
        FOREIGN KEY (ID_Prenda) REFERENCES Prenda(ID_Prenda)
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- ---------------------------------------------------------------------
-- 3. Carrito, lista de deseos y reseñas
-- ---------------------------------------------------------------------
CREATE TABLE Carrito (
    ID_Carrito SERIAL CONSTRAINT pk_carrito PRIMARY KEY,
    ID_Cliente INT NOT NULL,
    Estado_Carrito VARCHAR(50) NOT NULL DEFAULT 'Activo',
    CONSTRAINT fk_carrito_cliente
        FOREIGN KEY (ID_Cliente) REFERENCES Cliente(ID_Cliente)
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- Entidad débil dependiente de Carrito
CREATE TABLE Item_Carrito (
    ID_Carrito INT NOT NULL,
    ID_Item_Carrito INT NOT NULL,
    ID_Prenda INT NOT NULL,
    Cantidad_Agregada INT NOT NULL DEFAULT 1,
    CONSTRAINT pk_item_carrito PRIMARY KEY (ID_Carrito, ID_Item_Carrito),
    CONSTRAINT fk_item_carrito_carrito
        FOREIGN KEY (ID_Carrito) REFERENCES Carrito(ID_Carrito)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_item_carrito_prenda
        FOREIGN KEY (ID_Prenda) REFERENCES Prenda(ID_Prenda)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE Lista_Deseos (
    ID_Lista SERIAL CONSTRAINT pk_lista_deseos PRIMARY KEY,
    ID_Cliente INT NOT NULL,
    Fecha_Creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_lista_deseos_cliente
        FOREIGN KEY (ID_Cliente) REFERENCES Cliente(ID_Cliente)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE Lista_Deseos_Prenda (
    ID_Lista INT NOT NULL,
    ID_Prenda INT NOT NULL,
    CONSTRAINT pk_lista_deseos_prenda PRIMARY KEY (ID_Lista, ID_Prenda),
    CONSTRAINT fk_lista_deseos_prenda_lista_deseos
        FOREIGN KEY (ID_Lista) REFERENCES Lista_Deseos(ID_Lista)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_lista_deseos_prenda_prenda
        FOREIGN KEY (ID_Prenda) REFERENCES Prenda(ID_Prenda)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE Resenia (
    ID_Resenia SERIAL CONSTRAINT pk_resenia PRIMARY KEY,
    ID_Cliente INT NOT NULL,
    ID_Prenda INT NOT NULL,
    Texto_Resenia TEXT NOT NULL,
    Puntuacion INT NOT NULL,
    CONSTRAINT fk_resenia_cliente
        FOREIGN KEY (ID_Cliente) REFERENCES Cliente(ID_Cliente)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_resenia_prenda
        FOREIGN KEY (ID_Prenda) REFERENCES Prenda(ID_Prenda)
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- ---------------------------------------------------------------------
-- 4. Pedidos, detalles, pagos, calificaciones y reembolsos
-- ---------------------------------------------------------------------
CREATE TABLE Pedido (
    ID_Pedido SERIAL CONSTRAINT pk_pedido PRIMARY KEY,
    ID_Cliente INT NOT NULL,
    ID_Vendedor INT NULL,
    Fecha_Pedido TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Monto_Total DECIMAL(10, 2) NOT NULL,
    Porcentaje_Comision DECIMAL(5, 2) NOT NULL DEFAULT 0.00,   -- el del vendedor al momento de la venta
    CONSTRAINT fk_pedido_cliente
        FOREIGN KEY (ID_Cliente) REFERENCES Cliente(ID_Cliente)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_pedido_vendedor
        FOREIGN KEY (ID_Vendedor) REFERENCES Vendedor(ID_Vendedor)
        ON DELETE SET NULL ON UPDATE CASCADE
);

-- Entidad débil dependiente de Pedido
CREATE TABLE Detalle_Pedido (
    ID_Pedido INT NOT NULL,
    ID_Detalle INT NOT NULL,
    ID_Prenda INT NOT NULL,
    ID_Oferta INT NULL,
    Cantidad_Solicitada INT NOT NULL,
    Subtotal DECIMAL(10, 2) NOT NULL,
    CONSTRAINT pk_detalle_pedido PRIMARY KEY (ID_Pedido, ID_Detalle),
    CONSTRAINT fk_detalle_pedido_pedido
        FOREIGN KEY (ID_Pedido) REFERENCES Pedido(ID_Pedido)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_detalle_pedido_prenda
        FOREIGN KEY (ID_Prenda) REFERENCES Prenda(ID_Prenda)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_detalle_pedido_oferta
        FOREIGN KEY (ID_Oferta) REFERENCES Oferta(ID_Oferta)
        ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE Calificacion_Vendedor (
    ID_Calificacion SERIAL CONSTRAINT pk_calificacion_vendedor PRIMARY KEY,
    ID_Pedido INT NOT NULL CONSTRAINT uq_calificacion_vendedor_pedido UNIQUE,
    Puntaje INT NOT NULL,
    Comentario_Asesoria TEXT,
    CONSTRAINT fk_calificacion_vendedor_pedido
        FOREIGN KEY (ID_Pedido) REFERENCES Pedido(ID_Pedido)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE Pago (
    ID_Pago SERIAL CONSTRAINT pk_pago PRIMARY KEY,
    ID_Pedido INT NOT NULL CONSTRAINT uq_pago_pedido UNIQUE,
    Metodo_Pago VARCHAR(50) NOT NULL,
    Estado_Transaccion VARCHAR(50) NOT NULL,
    CONSTRAINT fk_pago_pedido
        FOREIGN KEY (ID_Pedido) REFERENCES Pedido(ID_Pedido)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE Reembolso (
    ID_Reembolso SERIAL CONSTRAINT pk_reembolso PRIMARY KEY,
    ID_Pedido INT NOT NULL CONSTRAINT uq_reembolso_pedido UNIQUE,
    Monto_Devuelto DECIMAL(10, 2) NOT NULL,
    Fecha_Solicitud TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_reembolso_pedido
        FOREIGN KEY (ID_Pedido) REFERENCES Pedido(ID_Pedido)
        ON DELETE RESTRICT ON UPDATE CASCADE
);

-- ---------------------------------------------------------------------
-- 5. Registro de auditoría (RNF-05)
-- ---------------------------------------------------------------------
CREATE TABLE Auditoria (
    ID_Auditoria SERIAL CONSTRAINT pk_auditoria PRIMARY KEY,
    Tabla_Afectada VARCHAR(50) NOT NULL,
    Operacion VARCHAR(10) NOT NULL,
    ID_Registro INT NOT NULL,
    Rol_BD VARCHAR(63) NOT NULL DEFAULT SESSION_USER,
    Fecha_Evento TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    Datos_Anteriores JSONB NULL,
    Datos_Nuevos JSONB NULL
);