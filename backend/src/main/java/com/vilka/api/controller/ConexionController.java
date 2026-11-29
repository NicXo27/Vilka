package com.vilka.api.controller;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Muestra con qué rol de PostgreSQL trabaja cada parte de la API.
 * Sirve para la demostración: ninguna conexión usa el superusuario.
 */
@RestController
@RequestMapping("/api/conexiones")
public class ConexionController {

    private final JdbcTemplate admin;
    private final JdbcTemplate app;
    private final JdbcTemplate reportes;
    private final JdbcTemplate vendedor;
    private final JdbcTemplate inventario;

    public ConexionController(JdbcTemplate admin,
                              @Qualifier("appJdbc") JdbcTemplate app,
                              @Qualifier("reportesJdbc") JdbcTemplate reportes,
                              @Qualifier("vendedorJdbc") JdbcTemplate vendedor,
                              @Qualifier("inventarioJdbc") JdbcTemplate inventario) {
        this.admin = admin;
        this.app = app;
        this.reportes = reportes;
        this.vendedor = vendedor;
        this.inventario = inventario;
    }

    @GetMapping
    public Map<String, Object> conexiones() {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("administracion", rol(admin));
        r.put("tienda", rol(app));
        r.put("reportes", rol(reportes));
        r.put("vendedor", rol(vendedor));
        r.put("inventario", rol(inventario));
        return r;
    }

    private static Map<String, Object> rol(JdbcTemplate jdbc) {
        return jdbc.queryForMap("""
                SELECT current_user AS "rol",
                       r.rolsuper   AS "superusuario"
                FROM pg_roles r
                WHERE r.rolname = current_user
                """);
    }
}
