-- =====================================================================
-- 05_triggers.sql — Reglas de negocio con triggers y funciones
-- Las reglas que un CHECK no puede expresar porque involucran varias
-- tablas (RN-05, RN-09, RN-11, RN-12, RN-16).
--
-- Se crean después de 04_seed.sql: los datos de prueba registran ventas
-- ya hechas (el stock cargado ya las descuenta), así que no deben volver a
-- pasar por estos triggers. El seed ya cumple las mismas reglas.
-- Las funciones de trigger son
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

-- ---------------------------------------------------------------------
-- Datos calculados del vendedor: reputación (promedio de sus
-- calificaciones) y comisiones acumuladas (suma de v_comision_pedido).
-- Los calcula siempre la BD: lo que se escriba a mano se reemplaza.
-- Es VOLATILE a propósito: si dos ventas del mismo vendedor coinciden, la
-- segunda espera el bloqueo de la fila y calcula viendo ya la primera.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_vendedor_calculados()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    SELECT COALESCE(ROUND(AVG(c.Puntaje), 2), 0) INTO NEW.Reputacion_Promedio
    FROM Calificacion_Vendedor c
    JOIN Pedido p ON p.ID_Pedido = c.ID_Pedido
    WHERE p.ID_Vendedor = NEW.ID_Vendedor;

    SELECT COALESCE(SUM(comision), 0) INTO NEW.Comisiones_Acumuladas
    FROM v_comision_pedido
    WHERE ID_Vendedor = NEW.ID_Vendedor;

    RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------
-- Al asignar un vendedor a un pedido: debe estar activo, y el pedido
-- guarda su porcentaje de comisión de ese momento. Cambiar después el
-- porcentaje del vendedor no altera las ventas ya hechas.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_pedido_vendedor()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_activo     Vendedor.Activo%TYPE;
    v_porcentaje Vendedor.Porcentaje_Comision%TYPE;
BEGIN
    IF NEW.ID_Vendedor IS NULL THEN
        NEW.Porcentaje_Comision := 0;   -- compra autónoma
        RETURN NEW;
    END IF;

    IF TG_OP = 'UPDATE' THEN
        -- Mismo vendedor, o su ID cambió por ON UPDATE CASCADE (el anterior ya no
        -- existe): se conserva el porcentaje de la venta
        IF NEW.ID_Vendedor = OLD.ID_Vendedor
           OR (OLD.ID_Vendedor IS NOT NULL
               AND NOT EXISTS (SELECT 1 FROM Vendedor WHERE ID_Vendedor = OLD.ID_Vendedor)) THEN
            NEW.Porcentaje_Comision := OLD.Porcentaje_Comision;
            RETURN NEW;
        END IF;
    END IF;

    SELECT Activo, Porcentaje_Comision INTO v_activo, v_porcentaje
    FROM Vendedor WHERE ID_Vendedor = NEW.ID_Vendedor;
    IF NOT FOUND THEN
        RETURN NEW;   -- la FK fk_pedido_vendedor rechaza el registro
    END IF;
    IF NOT v_activo THEN
        RAISE EXCEPTION 'El vendedor % no está activo y no puede asesorar ventas', NEW.ID_Vendedor;
    END IF;
    NEW.Porcentaje_Comision := v_porcentaje;
    RETURN NEW;
END;
$$;

-- Vuelve a calcular el vendedor afectado cuando cambia un pedido, su pago,
-- su reembolso o su calificación.
CREATE OR REPLACE FUNCTION fn_refrescar_vendedor()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_vendedores INT[];
BEGIN
    IF TG_TABLE_NAME = 'pedido' THEN
        v_vendedores := ARRAY[OLD.ID_Vendedor, NEW.ID_Vendedor];
    ELSE
        v_vendedores := ARRAY(SELECT ID_Vendedor FROM Pedido
                              WHERE ID_Pedido IN (OLD.ID_Pedido, NEW.ID_Pedido));
    END IF;

    -- trg_vendedor_calculados pone los valores correctos
    UPDATE Vendedor SET Reputacion_Promedio = Reputacion_Promedio
    WHERE ID_Vendedor = ANY (v_vendedores);
    RETURN NULL;
END;
$$;

-- ---------------------------------------------------------------------
-- Solo se califica la asesoría de una compra pagada que tuvo vendedor: en
-- una compra autónoma la calificación quedaría sin nadie a quien aplicarla.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_validar_calificacion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_vendedor Pedido.ID_Vendedor%TYPE;
    v_estado   Pago.Estado_Transaccion%TYPE;
BEGIN
    SELECT ID_Vendedor INTO v_vendedor FROM Pedido WHERE ID_Pedido = NEW.ID_Pedido;
    IF NOT FOUND THEN
        RETURN NEW;   -- la FK fk_calificacion_vendedor_pedido rechaza el registro
    END IF;
    IF v_vendedor IS NULL THEN
        RAISE EXCEPTION 'El pedido % fue una compra autónoma: no tiene vendedor que calificar', NEW.ID_Pedido;
    END IF;

    SELECT Estado_Transaccion INTO v_estado FROM Pago WHERE ID_Pedido = NEW.ID_Pedido;
    IF v_estado IS DISTINCT FROM 'Aprobado' THEN
        RAISE EXCEPTION 'El pedido % no tiene un pago aprobado (estado: %): no se puede calificar',
            NEW.ID_Pedido, COALESCE(v_estado, 'sin pago');
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_calificacion_validar
    BEFORE INSERT OR UPDATE OF ID_Pedido ON Calificacion_Vendedor
    FOR EACH ROW EXECUTE FUNCTION fn_validar_calificacion();

CREATE TRIGGER trg_vendedor_calculados
    BEFORE INSERT OR UPDATE OF Reputacion_Promedio, Comisiones_Acumuladas ON Vendedor
    FOR EACH ROW EXECUTE FUNCTION fn_vendedor_calculados();

CREATE TRIGGER trg_pedido_vendedor
    BEFORE INSERT OR UPDATE OF ID_Vendedor, Porcentaje_Comision ON Pedido
    FOR EACH ROW EXECUTE FUNCTION fn_pedido_vendedor();

CREATE TRIGGER trg_pedido_refrescar_vendedor
    AFTER DELETE OR UPDATE OF ID_Vendedor, Monto_Total ON Pedido
    FOR EACH ROW EXECUTE FUNCTION fn_refrescar_vendedor();

CREATE TRIGGER trg_pago_refrescar_vendedor
    AFTER INSERT OR UPDATE OR DELETE ON Pago
    FOR EACH ROW EXECUTE FUNCTION fn_refrescar_vendedor();

CREATE TRIGGER trg_reembolso_refrescar_vendedor
    AFTER INSERT OR UPDATE OR DELETE ON Reembolso
    FOR EACH ROW EXECUTE FUNCTION fn_refrescar_vendedor();

CREATE TRIGGER trg_calificacion_refrescar_vendedor
    AFTER INSERT OR UPDATE OR DELETE ON Calificacion_Vendedor
    FOR EACH ROW EXECUTE FUNCTION fn_refrescar_vendedor();


-- Las funciones son ejecutables por PUBLIC por defecto: se restringen
REVOKE EXECUTE ON FUNCTION realizar_pedido(INT, VARCHAR, INT) FROM PUBLIC;


-- ---------------------------------------------------------------------
-- RNF-05: Registro automático e inmutable de auditoría sobre tablas
-- críticas (Usuario, Prenda, Oferta y Reembolso).
--   * SECURITY DEFINER permite registrar el cambio aunque el rol que
--     opera (vilka_app, vilka_inventario, vilka_admin) no tenga permiso
--     de INSERT sobre la tabla Auditoria.
--   * En Usuario se omite la columna 'contrasenia' del JSONB para no
--     exponer credenciales ni hashes en texto claro.
--   * trg_auditoria_inmutable impide modificar o borrar el historial.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_registrar_auditoria()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_tabla      VARCHAR(50) := TG_ARGV[0];
    v_pk_columna TEXT        := TG_ARGV[1];
    v_anterior   JSONB       := NULL;
    v_nuevo      JSONB       := NULL;
    v_id_reg     INT;
BEGIN
    IF TG_OP = 'INSERT' THEN
        v_nuevo  := to_jsonb(NEW) - 'contrasenia';
        v_id_reg := (v_nuevo ->> v_pk_columna)::INT;
    ELSIF TG_OP = 'UPDATE' THEN
        IF to_jsonb(OLD) = to_jsonb(NEW) THEN
            RETURN NEW;
        END IF;
        v_anterior := to_jsonb(OLD) - 'contrasenia';
        v_nuevo    := to_jsonb(NEW) - 'contrasenia';
        IF (to_jsonb(OLD) ? 'contrasenia')
           AND (to_jsonb(OLD) ->> 'contrasenia') IS DISTINCT FROM (to_jsonb(NEW) ->> 'contrasenia') THEN
            v_nuevo := v_nuevo || jsonb_build_object('contrasenia_actualizada', true);
        END IF;
        v_id_reg := (v_nuevo ->> v_pk_columna)::INT;
    ELSIF TG_OP = 'DELETE' THEN
        v_anterior := to_jsonb(OLD) - 'contrasenia';
        v_id_reg   := (v_anterior ->> v_pk_columna)::INT;
    END IF;

    INSERT INTO Auditoria (
        Tabla_Afectada,
        Operacion,
        ID_Registro,
        Rol_BD,
        Datos_Anteriores,
        Datos_Nuevos
    ) VALUES (
        v_tabla,
        TG_OP,
        v_id_reg,
        SESSION_USER,
        v_anterior,
        v_nuevo
    );

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION fn_proteger_auditoria()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION 'RNF-05: los registros de auditoría son inmutables (operación % rechazada)', TG_OP;
END;
$$;

CREATE TRIGGER trg_auditoria_usuario
    AFTER INSERT OR UPDATE OR DELETE ON Usuario
    FOR EACH ROW EXECUTE FUNCTION fn_registrar_auditoria('Usuario', 'id_usuario');

CREATE TRIGGER trg_auditoria_prenda
    AFTER INSERT OR UPDATE OR DELETE ON Prenda
    FOR EACH ROW EXECUTE FUNCTION fn_registrar_auditoria('Prenda', 'id_prenda');

CREATE TRIGGER trg_auditoria_oferta
    AFTER INSERT OR UPDATE OR DELETE ON Oferta
    FOR EACH ROW EXECUTE FUNCTION fn_registrar_auditoria('Oferta', 'id_oferta');

CREATE TRIGGER trg_auditoria_reembolso
    AFTER INSERT OR UPDATE OR DELETE ON Reembolso
    FOR EACH ROW EXECUTE FUNCTION fn_registrar_auditoria('Reembolso', 'id_reembolso');

CREATE TRIGGER trg_auditoria_inmutable
    BEFORE UPDATE OR DELETE ON Auditoria
    FOR EACH ROW EXECUTE FUNCTION fn_proteger_auditoria();

