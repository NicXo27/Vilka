package com.vilka.api.config;

import org.postgresql.util.PSQLException;
import org.postgresql.util.ServerErrorMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.util.Map;

/**
 * Convierte los errores en JSON { "message": "..." } que el frontend muestra al usuario.
 * Los errores de PostgreSQL (FK, UNIQUE, CHECK, NOT NULL) se traducen al español.
 */
@RestControllerAdvice
public class ApiExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    /** Mensajes legibles para los CHECK definidos en sql/02_constraints.sql */
    private static final Map<String, String> CHECKS = Map.ofEntries(
            Map.entry("chk_contrasenia_hash", "RNF-01: la contraseña debe guardarse como hash BCrypt"),
            Map.entry("chk_fecha_registro", "La fecha de registro debe ser posterior al 2026-10-01"),
            Map.entry("chk_reputacion_promedio", "La reputación no puede ser negativa"),
            Map.entry("chk_comisiones_acumuladas", "Las comisiones no pueden ser negativas"),
            Map.entry("chk_vendedor_porcentaje_comision", "El porcentaje de comisión debe estar entre 0 y 100"),
            Map.entry("chk_pedido_porcentaje_comision", "El porcentaje de comisión debe estar entre 0 y 100"),
            Map.entry("chk_precio", "RN-03: el precio debe ser mayor que 0"),
            Map.entry("chk_stock", "El stock no puede ser negativo"),
            Map.entry("chk_porcentaje_descuento", "RN-14: el porcentaje de descuento debe estar entre 1 y 100"),
            Map.entry("chk_oferta_fechas", "RN-15: la fecha de inicio de la oferta no puede ser posterior a la fecha de fin"),
            Map.entry("chk_cantidad_agregada", "La cantidad agregada debe ser mayor que 0"),
            Map.entry("chk_puntuacion", "RN-10: la puntuación debe estar entre 1 y 5"),
            Map.entry("chk_monto_total", "El monto total no puede ser negativo"),
            Map.entry("chk_cantidad_solicitada", "La cantidad solicitada debe ser mayor que 0"),
            Map.entry("chk_subtotal", "El subtotal no puede ser negativo"),
            Map.entry("chk_puntaje", "RN-10: el puntaje debe estar entre 1 y 5"),
            Map.entry("chk_monto_devuelto", "El monto devuelto no puede ser negativo"),
            Map.entry("chk_auditoria_operacion", "RNF-05: la operación de auditoría debe ser INSERT, UPDATE o DELETE"),
            Map.entry("chk_auditoria_fecha", "La fecha del evento de auditoría debe ser posterior al 2026-10-01"));

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> estado(ResponseStatusException e) {
        return cuerpo(HttpStatus.valueOf(e.getStatusCode().value()), e.getReason());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, Object>> jsonInvalido(HttpMessageNotReadableException e) {
        return cuerpo(HttpStatus.BAD_REQUEST, "El cuerpo de la petición no es un JSON válido o tiene tipos incorrectos");
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, Object>> parametroInvalido(MethodArgumentTypeMismatchException e) {
        return cuerpo(HttpStatus.BAD_REQUEST, "El valor de \"" + e.getName() + "\" no es válido");
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<Map<String, Object>> rutaInexistente(NoResourceFoundException e) {
        return cuerpo(HttpStatus.NOT_FOUND, "No existe la ruta /" + e.getResourcePath());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> general(Exception e) {
        PSQLException pg = buscarCausa(e);
        if (pg != null && pg.getServerErrorMessage() != null) {
            // 42501: el rol de la conexión no tiene ese permiso (sql/06_dcl.sql)
            HttpStatus status = "42501".equals(pg.getSQLState()) ? HttpStatus.FORBIDDEN : HttpStatus.CONFLICT;
            return cuerpo(status, traducir(pg));
        }
        log.error("Error no controlado", e);
        return cuerpo(HttpStatus.INTERNAL_SERVER_ERROR, "Error interno: " + e.getMessage());
    }

    private String traducir(PSQLException pg) {
        ServerErrorMessage m = pg.getServerErrorMessage();
        String detalle = m.getDetail() != null ? " (" + m.getDetail() + ")" : "";
        String estado = pg.getSQLState() == null ? "" : pg.getSQLState();
        return switch (estado) {
            case "23503" -> m.getMessage() != null && m.getMessage().contains("update or delete")
                    ? "No se puede eliminar: hay registros en la tabla \"" + tablaReferenciante(m) + "\" que dependen de este" + detalle
                    : "El registro relacionado no existe (llave foránea)" + detalle;
            // ON DELETE RESTRICT usa su propio código (restrict_violation), no 23503
            case "23001" -> "No se puede eliminar: hay registros en la tabla \"" + tablaReferenciante(m) + "\" que dependen de este" + detalle;
            case "23505" -> "Ya existe un registro con ese valor único" + detalle;
            case "23514" -> CHECKS.getOrDefault(m.getConstraint(), "No cumple la restricción " + m.getConstraint());
            case "23502" -> "El campo \"" + m.getColumn() + "\" es obligatorio";
            case "22001" -> "Uno de los textos es demasiado largo para la columna";
            case "22003" -> "Uno de los números está fuera del rango permitido";
            case "42501" -> "Permiso denegado por PostgreSQL (DCL): " + m.getMessage();
            default -> m.getMessage();
        };
    }

    private String tablaReferenciante(ServerErrorMessage m) {
        // "update or delete on table "pedido" violates foreign key constraint "..." on table "pago""
        String msg = m.getMessage();
        int i = msg.lastIndexOf("on table \"");
        if (i < 0) return "?";
        int start = i + "on table \"".length();
        int end = msg.indexOf('"', start);
        return end > start ? msg.substring(start, end) : "?";
    }

    private PSQLException buscarCausa(Throwable t) {
        while (t != null) {
            if (t instanceof PSQLException p) return p;
            t = t.getCause();
        }
        return null;
    }

    private ResponseEntity<Map<String, Object>> cuerpo(HttpStatus status, String mensaje) {
        return ResponseEntity.status(status).body(Map.of(
                "status", status.value(),
                "message", mensaje == null ? status.getReasonPhrase() : mensaje));
    }
}
