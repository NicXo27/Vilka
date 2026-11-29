-- =====================================================================
-- 02_constraints.sql — Restricciones CHECK (reglas de negocio de un solo registro)
-- Se aplican antes de los datos de prueba: 04_seed.sql debe cumplirlas.
-- =====================================================================

-- RN-01: el correo es único sin distinguir mayúsculas. El login busca así, y con
-- solo uq_usuario_correo se podría registrar ADMIN1@... y bloquear a admin1@...
CREATE UNIQUE INDEX uq_usuario_correo_minusculas ON Usuario (LOWER(Correo));

ALTER TABLE Usuario
	ADD CONSTRAINT chk_fecha_registro CHECK(Fecha_Registro > '2026-10-01');

-- RNF-01: solo se admite un hash BCrypt, nunca la contraseña en texto plano.
-- Las reglas de la contraseña (8+ caracteres, mayúscula y número) las valida el
-- backend antes de calcular el hash.
ALTER TABLE Usuario
	ADD CONSTRAINT chk_contrasenia_hash CHECK(Contrasenia ~ '^[$]2[aby][$][0-9]{2}[$][./A-Za-z0-9]{53}$');

ALTER TABLE Vendedor
	ADD CONSTRAINT chk_reputacion_promedio CHECK(Reputacion_Promedio >= 0);

ALTER TABLE Vendedor
	ADD CONSTRAINT chk_comisiones_acumuladas CHECK(Comisiones_Acumuladas >= 0);

ALTER TABLE Vendedor
	ADD CONSTRAINT chk_vendedor_porcentaje_comision CHECK(Porcentaje_Comision BETWEEN 0 AND 100);

ALTER TABLE Pedido
	ADD CONSTRAINT chk_pedido_porcentaje_comision CHECK(Porcentaje_Comision BETWEEN 0 AND 100);

ALTER TABLE Prenda
	ADD CONSTRAINT chk_precio CHECK(Precio > 0);              -- RN-03

ALTER TABLE Prenda
	ADD CONSTRAINT chk_stock CHECK(Stock >= 0);

ALTER TABLE Oferta
	ADD CONSTRAINT chk_porcentaje_descuento CHECK(Porcentaje_Descuento BETWEEN 1 AND 100);  -- RN-14

ALTER TABLE Oferta
	ADD CONSTRAINT chk_oferta_fechas CHECK(Fecha_Inicio <= Fecha_Fin);                -- RN-15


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

ALTER TABLE Auditoria
	ADD CONSTRAINT chk_auditoria_operacion CHECK(Operacion IN ('INSERT', 'UPDATE', 'DELETE')); -- RNF-05

ALTER TABLE Auditoria
	ADD CONSTRAINT chk_auditoria_fecha CHECK(Fecha_Evento > '2026-10-01');
