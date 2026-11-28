package com.vilka.api.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Consulta del registro de auditoría del sistema (RNF-05).
 *
 * - La lectura usa la conexión de solo lectura (vilka_reportes) sobre la vista v_auditoria.
 * - El intento de borrado usa vilka_admin para demostrar en vivo que ni siquiera el rol
 *   administrador puede alterar ni eliminar registros de auditoría (DCL + trigger inmutable).
 */
@RestController
@RequestMapping("/api/auditoria")
public class AuditoriaController {

    private static final TypeReference<Map<String, Object>> MAP_TYPE = new TypeReference<>() { };

    private final JdbcTemplate reportesJdbc;
    private final JdbcTemplate adminJdbc;
    private final ObjectMapper mapper;

    public AuditoriaController(@Qualifier("reportesJdbc") JdbcTemplate reportesJdbc,
                               JdbcTemplate adminJdbc,
                               ObjectMapper mapper) {
        this.reportesJdbc = reportesJdbc;
        this.adminJdbc = adminJdbc;
        this.mapper = mapper;
    }

    @GetMapping
    public List<Map<String, Object>> listar(
            @RequestParam(required = false) String tabla,
            @RequestParam(required = false) String operacion,
            @RequestParam(required = false) String rol) {

        StringBuilder sql = new StringBuilder("""
                SELECT id_auditoria            AS id_auditoria,
                       tabla_afectada          AS tabla_afectada,
                       operacion               AS operacion,
                       id_registro             AS id_registro,
                       rol_bd                  AS rol_bd,
                       fecha_evento            AS fecha_evento,
                       datos_anteriores::text  AS datos_anteriores,
                       datos_nuevos::text      AS datos_nuevos
                FROM v_auditoria
                WHERE 1 = 1
                """);
        List<Object> params = new ArrayList<>();

        if (tabla != null && !tabla.isBlank()) {
            sql.append(" AND tabla_afectada = ?");
            params.add(tabla.trim());
        }
        if (operacion != null && !operacion.isBlank()) {
            sql.append(" AND operacion = ?");
            params.add(operacion.trim().toUpperCase());
        }
        if (rol != null && !rol.isBlank()) {
            sql.append(" AND rol_bd = ?");
            params.add(rol.trim());
        }

        sql.append(" ORDER BY fecha_evento DESC, id_auditoria DESC LIMIT 200");

        return reportesJdbc.query(sql.toString(), (rs, i) -> {
            Map<String, Object> fila = new LinkedHashMap<>();
            fila.put("idAuditoria", rs.getInt("id_auditoria"));
            fila.put("tablaAfectada", rs.getString("tabla_afectada"));
            fila.put("operacion", rs.getString("operacion"));
            fila.put("idRegistro", rs.getInt("id_registro"));
            fila.put("rolBd", rs.getString("rol_bd"));
            Timestamp ts = rs.getTimestamp("fecha_evento");
            fila.put("fechaEvento", ts != null ? ts.toLocalDateTime() : null);
            fila.put("datosAnteriores", parsearJson(rs.getString("datos_anteriores")));
            fila.put("datosNuevos", parsearJson(rs.getString("datos_nuevos")));
            return fila;
        }, params.toArray());
    }

    /**
     * Endpoint de demostración de integridad e inmutabilidad (RNF-05):
     * intenta eliminar un evento con vilka_admin; PostgreSQL lo rechaza por DCL (42501)
     * y, aun con permisos superiores, el trigger trg_auditoria_inmutable impide borrarlo.
     */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void intentarEliminar(@PathVariable Integer id) {
        adminJdbc.update("DELETE FROM auditoria WHERE id_auditoria = ?", id);
    }

    private Map<String, Object> parsearJson(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            return mapper.readValue(raw, MAP_TYPE);
        } catch (Exception e) {
            return Map.of("valor", raw);
        }
    }
}
