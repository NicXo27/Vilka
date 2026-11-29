package com.vilka.api.controller;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Las 15 preguntas de negocio de la Entrega 1 (sql/07_consultas.sql), con la
 * conexión de vilka_reportes. La pregunta, la nota y el SQL se leen del catálogo
 * de PostgreSQL: lo que se muestra es exactamente lo que se ejecuta.
 */
@RestController
@RequestMapping("/api/consultas")
public class ConsultaController {

    private static final String CATALOGO = """
            SELECT CAST(SUBSTRING(c.relname FROM 4 FOR 2) AS INT)             AS "numero",
                   c.relname::text                                            AS "vista",
                   SPLIT_PART(obj_description(c.oid, 'pg_class'), E'\\n', 1)  AS "pregunta",
                   SPLIT_PART(obj_description(c.oid, 'pg_class'), E'\\n', 2)  AS "nota",
                   pg_get_viewdef(c.oid, true)                                AS "sql"
            FROM pg_class c
            WHERE c.relkind = 'v'
              AND c.relnamespace = 'public'::regnamespace
              AND c.relname ~ '^v_p[0-9]{2}_'
            ORDER BY 1
            """;

    private final JdbcTemplate jdbc;

    public ConsultaController(@Qualifier("reportesJdbc") JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping
    public List<Map<String, Object>> listar() {
        return jdbc.queryForList(CATALOGO);
    }

    /** Resultado de una pregunta: columnas en orden y filas como listas de valores. */
    @GetMapping("/{numero}")
    public Map<String, Object> ejecutar(@PathVariable int numero) {
        // El nombre de la vista sale del catálogo, nunca de la petición
        String vista = listar().stream()
                .filter(c -> ((Number) c.get("numero")).intValue() == numero)
                .map(c -> (String) c.get("vista"))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe la pregunta P" + numero));

        return jdbc.query("SELECT * FROM " + vista, rs -> {
            int n = rs.getMetaData().getColumnCount();
            List<String> columnas = new ArrayList<>();
            for (int i = 1; i <= n; i++) columnas.add(rs.getMetaData().getColumnLabel(i));
            List<List<Object>> filas = new ArrayList<>();
            while (rs.next()) {
                List<Object> fila = new ArrayList<>();
                for (int i = 1; i <= n; i++) fila.add(rs.getObject(i));
                filas.add(fila);
            }
            return Map.of("columnas", columnas, "filas", filas);
        });
    }
}
