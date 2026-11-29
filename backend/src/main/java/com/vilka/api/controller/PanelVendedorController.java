package com.vilka.api.controller;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import javax.sql.DataSource;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;

/**
 * Panel del vendedor, con la conexión de vilka_vendedor. Las consultas no
 * filtran por vendedor: lo hace PostgreSQL con las vistas v_mi(s)_* y las
 * políticas RLS de sql/08_panel_vendedor.sql.
 */
@RestController
@RequestMapping("/api/panel-vendedor/{idVendedor}")
public class PanelVendedorController {

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;

    public PanelVendedorController(@Qualifier("vendedorJdbc") JdbcTemplate jdbc,
                                   @Qualifier("vendedorDataSource") DataSource ds) {
        this.jdbc = jdbc;
        this.tx = new TransactionTemplate(new DataSourceTransactionManager(ds));
    }

    /**
     * Ejecuta la operación en una transacción en nombre del vendedor. El valor
     * es local a la transacción: no queda en la conexión al devolverla al pool.
     */
    private <T> T como(Integer idVendedor, Supplier<T> operacion) {
        return tx.execute(status -> {
            jdbc.queryForObject("SELECT set_config('vilka.id_vendedor', ?, true)", String.class, idVendedor.toString());
            if (jdbc.queryForList("SELECT 1 FROM v_mi_resumen").isEmpty()) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Solo los vendedores tienen este panel");
            }
            return operacion.get();
        });
    }

    @GetMapping("/resumen")
    public Map<String, Object> resumen(@PathVariable Integer idVendedor) {
        return como(idVendedor, () -> jdbc.queryForMap("""
                SELECT nombre                AS "nombre",
                       activo                AS "activo",
                       porcentaje_comision   AS "porcentajeComision",
                       reputacion_promedio   AS "reputacion",
                       total_calificaciones  AS "totalCalificaciones",
                       ventas                AS "ventas",
                       comisiones_acumuladas AS "comisiones",
                       comision_trimestre    AS "comisionTrimestre"
                FROM v_mi_resumen
                """));
    }

    @GetMapping("/ventas")
    public List<Map<String, Object>> ventas(@PathVariable Integer idVendedor) {
        return como(idVendedor, () -> jdbc.queryForList("""
                SELECT id_pedido           AS "idPedido",
                       fecha_pedido        AS "fechaPedido",
                       cliente             AS "cliente",
                       prendas             AS "prendas",
                       monto_total         AS "montoTotal",
                       monto_devuelto      AS "montoDevuelto",
                       estado_pago         AS "estadoPago",
                       porcentaje_comision AS "porcentajeComision",
                       comision            AS "comision"
                FROM v_mis_ventas
                ORDER BY fecha_pedido DESC, id_pedido DESC
                """));
    }

    @GetMapping("/calificaciones")
    public List<Map<String, Object>> calificaciones(@PathVariable Integer idVendedor) {
        return como(idVendedor, () -> jdbc.queryForList("""
                SELECT id_calificacion     AS "idCalificacion",
                       id_pedido           AS "idPedido",
                       fecha_pedido        AS "fechaPedido",
                       cliente             AS "cliente",
                       puntaje             AS "puntaje",
                       comentario_asesoria AS "comentario"
                FROM v_mis_calificaciones
                ORDER BY fecha_pedido DESC, id_pedido DESC
                """));
    }

    /** Prendas que se pueden poner en oferta. */
    @GetMapping("/prendas")
    public List<Map<String, Object>> prendas(@PathVariable Integer idVendedor) {
        return como(idVendedor, () -> jdbc.queryForList("""
                SELECT id_prenda AS "idPrenda", nombre AS "nombre", talla AS "talla",
                       color AS "color", precio AS "precio"
                FROM prenda
                ORDER BY nombre, id_prenda
                """));
    }

    @GetMapping("/ofertas")
    public List<Map<String, Object>> ofertas(@PathVariable Integer idVendedor) {
        return como(idVendedor, () -> {
            List<Map<String, Object>> ofertas = jdbc.queryForList("""
                    SELECT id_oferta                  AS "idOferta",
                           fecha_inicio::text         AS "fechaInicio",
                           fecha_fin::text            AS "fechaFin",
                           porcentaje_descuento       AS "descuento",
                           fn_oferta_usada(id_oferta) AS "usada",
                           CASE WHEN CURRENT_DATE < fecha_inicio THEN 'Programada'
                                WHEN CURRENT_DATE > fecha_fin THEN 'Terminada'
                                ELSE 'Vigente' END    AS "estado"
                    FROM oferta
                    ORDER BY fecha_fin DESC, id_oferta DESC
                    """);
            Map<Object, List<Object>> prendas = new LinkedHashMap<>();
            jdbc.queryForList("SELECT id_oferta, id_prenda FROM oferta_prenda ORDER BY id_prenda")
                    .forEach(f -> prendas.computeIfAbsent(f.get("id_oferta"), k -> new ArrayList<>()).add(f.get("id_prenda")));
            ofertas.forEach(o -> o.put("prendas", prendas.getOrDefault(o.get("idOferta"), List.of())));
            return ofertas;
        });
    }

    public record OfertaRequest(LocalDate fechaInicio, LocalDate fechaFin, BigDecimal descuento, List<Integer> prendas) { }

    @PostMapping("/ofertas")
    @ResponseStatus(HttpStatus.CREATED)
    public void crear(@PathVariable Integer idVendedor, @RequestBody OfertaRequest req) {
        validar(req);
        como(idVendedor, () -> {
            Integer id = jdbc.queryForObject("""
                    INSERT INTO oferta (id_vendedor, fecha_inicio, fecha_fin, porcentaje_descuento)
                    VALUES (?, ?, ?, ?) RETURNING id_oferta
                    """, Integer.class, idVendedor, req.fechaInicio(), req.fechaFin(), req.descuento());
            agregarPrendas(id, req.prendas());
            return null;
        });
    }

    @PutMapping("/ofertas/{idOferta}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cambiar(@PathVariable Integer idVendedor, @PathVariable Integer idOferta, @RequestBody OfertaRequest req) {
        validar(req);
        como(idVendedor, () -> {
            int n = jdbc.update("""
                    UPDATE oferta SET fecha_inicio = ?, fecha_fin = ?, porcentaje_descuento = ?
                    WHERE id_oferta = ?
                    """, req.fechaInicio(), req.fechaFin(), req.descuento(), idOferta);
            if (n == 0) {
                throw rechazo(idOferta, "Tu cuenta de vendedor está inactiva: no puedes cambiar ofertas");
            }
            jdbc.update("DELETE FROM oferta_prenda WHERE id_oferta = ?", idOferta);
            agregarPrendas(idOferta, req.prendas());
            return null;
        });
    }

    @DeleteMapping("/ofertas/{idOferta}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Integer idVendedor, @PathVariable Integer idOferta) {
        como(idVendedor, () -> {
            if (jdbc.update("DELETE FROM oferta WHERE id_oferta = ?", idOferta) == 0) {
                throw rechazo(idOferta, "No se puede eliminar: la oferta ya se usó en una venta o tu cuenta está inactiva");
            }
            return null;
        });
    }

    /** RLS no da error al cambiar o borrar una fila prohibida: simplemente no la toca. */
    private ResponseStatusException rechazo(Integer idOferta, String siEsPropia) {
        return jdbc.queryForList("SELECT 1 FROM oferta WHERE id_oferta = ?", idOferta).isEmpty()
                ? new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró la oferta")
                : new ResponseStatusException(HttpStatus.CONFLICT, siEsPropia);
    }

    private void agregarPrendas(Integer idOferta, List<Integer> prendas) {
        for (Integer p : new LinkedHashSet<>(prendas)) {
            jdbc.update("INSERT INTO oferta_prenda (id_oferta, id_prenda) VALUES (?, ?)", idOferta, p);
        }
    }

    private static void validar(OfertaRequest r) {
        if (r.fechaInicio() == null || r.fechaFin() == null || r.descuento() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Faltan las fechas o el descuento");
        }
        if (r.prendas() == null || r.prendas().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Elige al menos una prenda");
        }
    }
}
