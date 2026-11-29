-- =====================================================================
-- 02_constraints.sql — Restricciones CHECK (reglas de negocio de un solo registro)
-- Se aplican antes de los datos de prueba: 04_seed.sql debe cumplirlas.
-- =====================================================================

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
