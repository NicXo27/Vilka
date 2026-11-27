package com.vilka.api.controller;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import javax.sql.DataSource;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Operaciones de la tienda (cliente). Usa la conexión del rol vilka_app,
 * que solo tiene los permisos mínimos de sql/06_dcl.sql: si algo aquí
 * intentara más de lo permitido, PostgreSQL lo rechazaría.
 */
@RestController
@RequestMapping("/api/tienda")
public class TiendaController {

    /** El alcance solo incluye pago con tarjeta (PSE está excluido). */
    private static final Set<String> METODOS_PAGO = Set.of("Tarjeta_Credito", "Tarjeta_Debito");

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;

    public TiendaController(@Qualifier("appJdbc") JdbcTemplate jdbc,
                            @Qualifier("appDataSource") DataSource appDataSource) {
        this.jdbc = jdbc;
        // Transacciones sobre la misma conexión de vilka_app
        this.tx = new TransactionTemplate(new DataSourceTransactionManager(appDataSource));
    }

    /** Catálogo con stock (vista v_prendas_disponibles). */
    @GetMapping("/catalogo")
    public List<Map<String, Object>> catalogo() {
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

    /**
     * Vitrina de productos: todas las prendas registradas, también las
     * agotadas (disponible = false), con su categoría, la mejor oferta vigente
     * y el resumen de reseñas. La oferta se elige igual que en realizar_pedido
     * (vigente hoy y con el mayor descuento), así el precio que se muestra
     * coincide con el que cobra la BD (RN-09).
     * Solo lee tablas que vilka_app ya puede leer en 06_dcl.sql.
     */
    @GetMapping("/productos")
    public List<Map<String, Object>> productos() {
        return jdbc.queryForList("""
                SELECT p.id_prenda           AS "idPrenda",
                       p.nombre              AS "nombre",
                       p.talla               AS "talla",
                       p.color               AS "color",
                       p.precio              AS "precio",
                       p.stock               AS "stock",
                       p.stock > 0           AS "disponible",
                       p.url_imagen          AS "urlImagen",
                       c.id_categoria        AS "idCategoria",
                       c.nombre_categoria    AS "categoria",
                       o.id_oferta           AS "idOferta",
                       o.porcentaje_descuento AS "descuento",
                       o.fecha_fin           AS "ofertaHasta",
                       ROUND(p.precio * (1 - COALESCE(o.porcentaje_descuento, 0) / 100), 2)
                                             AS "precioFinal",
                       r.promedio            AS "calificacion",
                       COALESCE(r.total, 0)  AS "totalResenias"
                FROM prenda p
                JOIN categoria c ON c.id_categoria = p.id_categoria
                LEFT JOIN LATERAL (
                    SELECT o.id_oferta, o.porcentaje_descuento, o.fecha_fin
                    FROM oferta o
                    JOIN oferta_prenda op ON op.id_oferta = o.id_oferta
                    WHERE op.id_prenda = p.id_prenda
                      AND CURRENT_DATE BETWEEN o.fecha_inicio AND o.fecha_fin
                    ORDER BY o.porcentaje_descuento DESC
                    LIMIT 1
                ) o ON TRUE
                LEFT JOIN (
                    SELECT id_prenda, ROUND(AVG(puntuacion), 1) AS promedio, COUNT(*) AS total
                    FROM resenia
                    GROUP BY id_prenda
                ) r ON r.id_prenda = p.id_prenda
                ORDER BY p.id_prenda
                """);
    }

    public record ItemRequest(Integer idCliente, Integer idPrenda, Integer cantidad) { }

    /**
     * Agrega una prenda al carrito activo del cliente, en una transacción:
     * si no tiene carrito activo se crea; si la prenda ya está en el carrito
     * se suma la cantidad. No deja pedir más de lo que hay en stock
     * (la BD lo vuelve a validar al comprar, RN-05).
     */
    @PostMapping("/carrito/items")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> agregarAlCarrito(@RequestBody ItemRequest req) {
        if (req.idCliente() == null || req.idPrenda() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Faltan idCliente o idPrenda");
        }
        int cantidad = req.cantidad() == null ? 1 : req.cantidad();
        if (cantidad < 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La cantidad debe ser mayor que cero");
        }
        return tx.execute(status -> {
            List<Integer> clientes = jdbc.queryForList(
                    "SELECT id_cliente FROM cliente WHERE id_cliente = ?", Integer.class, req.idCliente());
            if (clientes.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Solo los clientes pueden comprar");
            }
            List<Map<String, Object>> prenda = jdbc.queryForList(
                    "SELECT stock FROM prenda WHERE id_prenda = ?", req.idPrenda());
            if (prenda.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "La prenda no existe");
            }
            int stock = ((Number) prenda.get(0).get("stock")).intValue();

            List<Integer> carritos = jdbc.queryForList("""
                    SELECT id_carrito FROM carrito
                    WHERE id_cliente = ? AND estado_carrito = 'Activo'
                    ORDER BY id_carrito DESC LIMIT 1
                    FOR UPDATE
                    """, Integer.class, req.idCliente());
            Integer idCarrito = carritos.isEmpty()
                    ? jdbc.queryForObject(
                        "INSERT INTO carrito (id_cliente, estado_carrito) VALUES (?, 'Activo') RETURNING id_carrito",
                        Integer.class, req.idCliente())
                    : carritos.get(0);

            List<Map<String, Object>> item = jdbc.queryForList("""
                    SELECT id_item_carrito, cantidad_agregada FROM item_carrito
                    WHERE id_carrito = ? AND id_prenda = ?
                    """, idCarrito, req.idPrenda());
            int yaEnCarrito = item.isEmpty() ? 0 : ((Number) item.get(0).get("cantidad_agregada")).intValue();
            if (yaEnCarrito + cantidad > stock) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, stock == 0
                        ? "La prenda está agotada"
                        : "Solo hay " + stock + " unidades en stock y ya tienes " + yaEnCarrito + " en el carrito");
            }
            if (item.isEmpty()) {
                jdbc.update("""
                        INSERT INTO item_carrito (id_carrito, id_item_carrito, id_prenda, cantidad_agregada)
                        VALUES (?, (SELECT COALESCE(MAX(id_item_carrito), 0) + 1 FROM item_carrito WHERE id_carrito = ?), ?, ?)
                        """, idCarrito, idCarrito, req.idPrenda(), cantidad);
            } else {
                jdbc.update("UPDATE item_carrito SET cantidad_agregada = ? WHERE id_carrito = ? AND id_item_carrito = ?",
                        yaEnCarrito + cantidad, idCarrito, item.get(0).get("id_item_carrito"));
            }
            return resumenCarrito(idCarrito);
        });
    }

    /** Cuántas unidades tiene el carrito activo del cliente (para el contador). */
    @GetMapping("/carrito/{idCliente}")
    public Map<String, Object> carrito(@PathVariable Integer idCliente) {
        List<Integer> carritos = jdbc.queryForList("""
                SELECT id_carrito FROM carrito
                WHERE id_cliente = ? AND estado_carrito = 'Activo'
                ORDER BY id_carrito DESC LIMIT 1
                """, Integer.class, idCliente);
        return carritos.isEmpty()
                ? Map.of("idCarrito", 0, "unidades", 0)
                : resumenCarrito(carritos.get(0));
    }

    private Map<String, Object> resumenCarrito(Integer idCarrito) {
        return jdbc.queryForMap("""
                SELECT CAST(? AS INT) AS "idCarrito", COALESCE(SUM(cantidad_agregada), 0) AS "unidades"
                FROM item_carrito WHERE id_carrito = ?
                """, idCarrito, idCarrito);
    }

    /** Reputación pública de los vendedores (RF-05), sin comisiones. */
    @GetMapping("/vendedores")
    public List<Map<String, Object>> vendedores() {
        return jdbc.queryForList("""
                SELECT id_vendedor          AS "idVendedor",
                       vendedor_nombre      AS "nombre",
                       reputacion_promedio  AS "reputacion",
                       total_calificaciones AS "totalCalificaciones"
                FROM v_vendedor_publico
                ORDER BY reputacion_promedio DESC, id_vendedor
                """);
    }

    public record PedidoRequest(Integer idCliente, String metodoPago, Integer idVendedor) { }

    /**
     * Compra el carrito activo del cliente en una sola transacción
     * (función realizar_pedido: RN-05, RN-09 y RN-16 en la BD).
     * idVendedor es opcional: null = compra autónoma.
     */
    @PostMapping("/pedidos")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> realizarPedido(@RequestBody PedidoRequest req) {
        if (req.idCliente() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Falta idCliente");
        }
        if (!METODOS_PAGO.contains(req.metodoPago())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "metodoPago debe ser Tarjeta_Credito o Tarjeta_Debito");
        }
        Integer idPedido = jdbc.queryForObject(
                "SELECT realizar_pedido(?, ?, ?)", Integer.class,
                req.idCliente(), req.metodoPago(), req.idVendedor());

        return jdbc.queryForMap("""
                SELECT p.id_pedido   AS "idPedido",
                       p.id_cliente  AS "idCliente",
                       p.id_vendedor AS "idVendedor",
                       p.fecha_pedido AS "fechaPedido",
                       p.monto_total AS "montoTotal"
                FROM pedido p
                WHERE p.id_pedido = ?
                """, idPedido);
    }
}
