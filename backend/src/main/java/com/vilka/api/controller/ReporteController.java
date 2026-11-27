package com.vilka.api.controller;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * Consultas de solo lectura sobre las vistas SQL.
 * Los alias entre comillas devuelven las columnas en camelCase, como espera el frontend.
 */
@RestController
@RequestMapping("/api/reportes")
public class ReporteController {

    private final JdbcTemplate jdbc;

    /** Conexión con el rol vilka_reportes: solo puede leer vistas. */
    public ReporteController(@Qualifier("reportesJdbc") JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/ventas-categoria")
    public List<Map<String, Object>> ventasPorCategoria() {
        return jdbc.queryForList("""
                SELECT categoria              AS "categoria",
                       total_prendas_catalogo AS "totalPrendasCatalogo",
                       unidades_vendidas      AS "unidadesVendidas",
                       ingresos_totales       AS "ingresosTotales",
                       precio_promedio_prenda AS "precioPromedioPrenda"
                FROM v_reporte_ventas_categoria
                """);
    }

    @GetMapping("/detalle-pedidos")
    public List<Map<String, Object>> detallePedidos() {
        return jdbc.queryForList("""
                SELECT id_pedido      AS "idPedido",
                       cliente_nombre AS "clienteNombre",
                       producto       AS "producto",
                       talla          AS "talla",
                       color          AS "color",
                       cantidad       AS "cantidad",
                       subtotal       AS "subtotal",
                       fecha_pedido   AS "fechaPedido"
                FROM v_detalle_pedidos_cliente
                ORDER BY id_pedido
                """);
    }

    @GetMapping("/prendas-disponibles")
    public List<Map<String, Object>> prendasDisponibles() {
        return jdbc.queryForList("""
                SELECT id_prenda    AS "idPrenda",
                       id_categoria AS "idCategoria",
                       nombre       AS "nombre",
                       talla        AS "talla",
                       color        AS "color",
                       precio       AS "precio",
                       stock        AS "stock"
                FROM v_prendas_disponibles
                ORDER BY id_prenda
                """);
    }

    @GetMapping("/clientes")
    public List<Map<String, Object>> clientes() {
        return jdbc.queryForList("""
                SELECT id_cliente      AS "idCliente",
                       cliente_nombre  AS "clienteNombre",
                       direccion_envio AS "direccionEnvio"
                FROM v_cliente_seguridad
                ORDER BY id_cliente
                """);
    }
}
