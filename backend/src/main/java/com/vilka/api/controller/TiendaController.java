package com.vilka.api.controller;

import com.vilka.api.config.AccesoInterceptor;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import javax.sql.DataSource;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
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

    public record ItemRequest(Integer idPrenda, Integer cantidad) { }

    /**
     * Agrega una prenda al carrito activo del cliente, en una transacción:
     * si no tiene carrito activo se crea; si la prenda ya está en el carrito
     * se suma la cantidad. No deja pedir más de lo que hay en stock
     * (la BD lo vuelve a validar al comprar, RN-05).
     */
    @PostMapping("/carrito/items")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> agregarAlCarrito(@RequestAttribute(AccesoInterceptor.ID_USUARIO) Integer idCliente, @RequestBody ItemRequest req) {
        if (req.idPrenda() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Falta idPrenda");
        }
        int cantidad = req.cantidad() == null ? 1 : req.cantidad();
        if (cantidad < 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La cantidad debe ser mayor que cero");
        }
        return tx.execute(status -> {
            List<Integer> clientes = jdbc.queryForList(
                    "SELECT id_cliente FROM cliente WHERE id_cliente = ?", Integer.class, idCliente);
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
                    """, Integer.class, idCliente);
            Integer idCarrito = carritos.isEmpty()
                    ? jdbc.queryForObject(
                        "INSERT INTO carrito (id_cliente, estado_carrito) VALUES (?, 'Activo') RETURNING id_carrito",
                        Integer.class, idCliente)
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

    /**
     * Contenido del carrito activo con el precio que cobraría la BD hoy: la
     * misma oferta que elige realizar_pedido y el mismo redondeo del subtotal
     * (trg_detalle_10_subtotal). Es una vista previa: al pagar lo recalcula la BD.
     */
    @GetMapping("/carrito/{idCliente}/detalle")
    public Map<String, Object> detalleCarrito(@PathVariable Integer idCliente) {
        List<String> direccion = jdbc.queryForList(
                "SELECT direccion_envio FROM cliente WHERE id_cliente = ?", String.class, idCliente);
        if (direccion.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Solo los clientes tienen carrito");
        }
        List<Map<String, Object>> items = itemsDelCarrito(idCliente);
        BigDecimal total = items.stream()
                .map(i -> (BigDecimal) i.get("subtotal"))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("direccionEnvio", direccion.get(0));
        r.put("items", items);
        r.put("total", total);
        return r;
    }

    private List<Map<String, Object>> itemsDelCarrito(Integer idCliente) {
        Integer idCarrito = carritoActivo(idCliente, false);
        if (idCarrito == null) {
            return List.of();
        }
        return jdbc.queryForList("""
                SELECT ic.id_item_carrito     AS "idItem",
                       p.id_prenda            AS "idPrenda",
                       p.nombre               AS "nombre",
                       p.talla                AS "talla",
                       p.color                AS "color",
                       p.url_imagen           AS "urlImagen",
                       p.stock                AS "stock",
                       p.precio               AS "precio",
                       ic.cantidad_agregada   AS "cantidad",
                       o.porcentaje_descuento AS "descuento",
                       ROUND(p.precio * ic.cantidad_agregada
                             * (1 - COALESCE(o.porcentaje_descuento, 0) / 100), 2) AS "subtotal"
                FROM item_carrito ic
                JOIN prenda p ON p.id_prenda = ic.id_prenda
                LEFT JOIN LATERAL (
                    SELECT o.porcentaje_descuento
                    FROM oferta o
                    JOIN oferta_prenda op ON op.id_oferta = o.id_oferta
                    WHERE op.id_prenda = p.id_prenda
                      AND CURRENT_DATE BETWEEN o.fecha_inicio AND o.fecha_fin
                    ORDER BY o.porcentaje_descuento DESC
                    LIMIT 1
                ) o ON TRUE
                WHERE ic.id_carrito = ?
                ORDER BY ic.id_item_carrito
                """, idCarrito);
    }

    /**
     * Carrito activo del cliente, o null. Prefiere el que tiene productos,
     * igual que realizar_pedido. Con bloqueo, dos operaciones simultáneas
     * sobre el mismo carrito (p. ej. doble clic en pagar) van una tras otra.
     */
    private Integer carritoActivo(Integer idCliente, boolean bloquear) {
        List<Integer> ids = jdbc.queryForList("""
                SELECT c.id_carrito FROM carrito c
                WHERE c.id_cliente = ? AND c.estado_carrito = 'Activo'
                ORDER BY EXISTS (SELECT 1 FROM item_carrito ic WHERE ic.id_carrito = c.id_carrito) DESC,
                         c.id_carrito DESC
                LIMIT 1
                """ + (bloquear ? "FOR UPDATE OF c" : ""), Integer.class, idCliente);
        return ids.isEmpty() ? null : ids.get(0);
    }

    public record CantidadRequest(Integer cantidad) { }

    /** Cambia la cantidad de un ítem, sin pasar del stock. Devuelve el carrito actualizado. */
    @PutMapping("/carrito/{idCliente}/items/{idItem}")
    public Map<String, Object> cambiarCantidad(@PathVariable Integer idCliente, @PathVariable Integer idItem,
                                               @RequestBody CantidadRequest req) {
        if (req.cantidad() == null || req.cantidad() < 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La cantidad debe ser mayor que cero");
        }
        return tx.execute(status -> {
            Integer idCarrito = carritoActivo(idCliente, true);
            List<Integer> stock = jdbc.queryForList("""
                    SELECT p.stock FROM item_carrito ic
                    JOIN prenda p ON p.id_prenda = ic.id_prenda
                    WHERE ic.id_carrito = ? AND ic.id_item_carrito = ?
                    """, Integer.class, idCarrito, idItem);
            if (stock.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Ese producto ya no está en el carrito");
            }
            if (req.cantidad() > stock.get(0)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, stock.get(0) == 0
                        ? "La prenda está agotada"
                        : "Solo hay " + stock.get(0) + " unidades en stock");
            }
            jdbc.update("UPDATE item_carrito SET cantidad_agregada = ? WHERE id_carrito = ? AND id_item_carrito = ?",
                    req.cantidad(), idCarrito, idItem);
            return detalleCarrito(idCliente);
        });
    }

    /** Quita un ítem (vilka_app sí puede borrar en Item_Carrito). Devuelve el carrito actualizado. */
    @DeleteMapping("/carrito/{idCliente}/items/{idItem}")
    public Map<String, Object> quitarDelCarrito(@PathVariable Integer idCliente, @PathVariable Integer idItem) {
        return tx.execute(status -> {
            Integer idCarrito = carritoActivo(idCliente, true);
            jdbc.update("DELETE FROM item_carrito WHERE id_carrito = ? AND id_item_carrito = ?", idCarrito, idItem);
            return detalleCarrito(idCliente);
        });
    }

    /** Reputación pública de los vendedores activos (RF-05), sin comisiones. */
    @GetMapping("/vendedores")
    public List<Map<String, Object>> vendedores() {
        return jdbc.queryForList("""
                SELECT id_vendedor          AS "idVendedor",
                       vendedor_nombre      AS "nombre",
                       reputacion_promedio  AS "reputacion",
                       total_calificaciones AS "totalCalificaciones"
                FROM v_vendedor_publico
                WHERE activo
                ORDER BY reputacion_promedio DESC, id_vendedor
                """);
    }

    public record PedidoRequest(String metodoPago, Integer idVendedor,
                                BigDecimal totalEsperado) { }

    /**
     * Compra el carrito activo del cliente en una sola transacción
     * (función realizar_pedido: RN-05, RN-09 y RN-16 en la BD).
     * idVendedor es opcional: null = compra autónoma.
     * totalEsperado es opcional: si el precio u oferta cambió desde que el
     * cliente vio el carrito, se deshace todo en vez de cobrar otro valor.
     */
    @PostMapping("/pedidos")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> realizarPedido(@RequestAttribute(AccesoInterceptor.ID_USUARIO) Integer idCliente, @RequestBody PedidoRequest req) {
        if (req.metodoPago() == null || !METODOS_PAGO.contains(req.metodoPago())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "metodoPago debe ser Tarjeta_Credito o Tarjeta_Debito");
        }
        return tx.execute(status -> {
            carritoActivo(idCliente, true);
            Integer idPedido = jdbc.queryForObject(
                    "SELECT realizar_pedido(?, ?, ?)", Integer.class,
                    idCliente, req.metodoPago(), req.idVendedor());

            Map<String, Object> pedido = new LinkedHashMap<>(jdbc.queryForMap("""
                    SELECT p.id_pedido    AS "idPedido",
                           p.id_cliente   AS "idCliente",
                           p.id_vendedor  AS "idVendedor",
                           p.fecha_pedido AS "fechaPedido",
                           p.monto_total  AS "montoTotal",
                           pg.metodo_pago AS "metodoPago",
                           pg.estado_transaccion AS "estadoPago"
                    FROM pedido p
                    JOIN pago pg ON pg.id_pedido = p.id_pedido
                    WHERE p.id_pedido = ?
                    """, idPedido));
            BigDecimal total = (BigDecimal) pedido.get("montoTotal");
            if (req.totalEsperado() != null && total.compareTo(req.totalEsperado()) != 0) {
                // La excepción deshace la transacción: no queda pedido ni pago
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "El total cambió mientras comprabas. Revisa el carrito y vuelve a confirmar");
            }
            pedido.put("lineas", jdbc.queryForList("""
                    SELECT dp.id_detalle          AS "idDetalle",
                           pr.nombre              AS "nombre",
                           pr.talla               AS "talla",
                           pr.color               AS "color",
                           dp.cantidad_solicitada AS "cantidad",
                           dp.subtotal            AS "subtotal"
                    FROM detalle_pedido dp
                    JOIN prenda pr ON pr.id_prenda = dp.id_prenda
                    WHERE dp.id_pedido = ?
                    ORDER BY dp.id_detalle
                    """, idPedido));
            return pedido;
        });
    }

    /** Pedidos del cliente, del más reciente al más antiguo, con sus productos. */
    @GetMapping("/clientes/{idCliente}/pedidos")
    public List<Map<String, Object>> misPedidos(@PathVariable Integer idCliente) {
        // El nombre del asesor sale de la vista pública: vilka_app no lee la tabla Vendedor
        List<Map<String, Object>> pedidos = jdbc.queryForList("""
                SELECT p.id_pedido           AS "idPedido",
                       p.fecha_pedido        AS "fechaPedido",
                       p.monto_total         AS "montoTotal",
                       pg.metodo_pago        AS "metodoPago",
                       pg.estado_transaccion AS "estadoPago",
                       p.id_vendedor         AS "idVendedor",
                       v.vendedor_nombre     AS "vendedor",
                       c.puntaje             AS "puntaje",
                       c.comentario_asesoria AS "comentario",
                       r.monto_devuelto      AS "montoDevuelto",
                       r.fecha_solicitud     AS "fechaReembolso"
                FROM pedido p
                LEFT JOIN pago pg ON pg.id_pedido = p.id_pedido
                LEFT JOIN v_vendedor_publico v ON v.id_vendedor = p.id_vendedor
                LEFT JOIN calificacion_vendedor c ON c.id_pedido = p.id_pedido
                LEFT JOIN reembolso r ON r.id_pedido = p.id_pedido
                WHERE p.id_cliente = ?
                ORDER BY p.fecha_pedido DESC, p.id_pedido DESC
                """, idCliente);

        // Una sola consulta para las líneas de todos los pedidos
        Map<Object, List<Map<String, Object>>> lineas = new LinkedHashMap<>();
        for (Map<String, Object> l : jdbc.queryForList("""
                SELECT dp.id_pedido           AS "idPedido",
                       dp.id_detalle          AS "idDetalle",
                       pr.id_prenda           AS "idPrenda",
                       pr.nombre              AS "nombre",
                       pr.talla               AS "talla",
                       pr.color               AS "color",
                       dp.cantidad_solicitada AS "cantidad",
                       dp.subtotal            AS "subtotal"
                FROM detalle_pedido dp
                JOIN pedido p ON p.id_pedido = dp.id_pedido
                JOIN prenda pr ON pr.id_prenda = dp.id_prenda
                WHERE p.id_cliente = ?
                ORDER BY dp.id_pedido, dp.id_detalle
                """, idCliente)) {
            lineas.computeIfAbsent(l.get("idPedido"), k -> new ArrayList<>()).add(l);
        }
        pedidos.forEach(p -> p.put("lineas", lineas.getOrDefault(p.get("idPedido"), List.of())));
        return pedidos;
    }

    /** Un cliente solo opera sobre sus pedidos; los ajenos responden igual que los inexistentes. */
    private void exigirPedidoPropio(Integer idPedido, Integer idCliente) {
        if (jdbc.queryForList("SELECT 1 FROM pedido WHERE id_pedido = ? AND id_cliente = ?",
                idPedido, idCliente).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró el pedido");
        }
    }

    public record ReembolsoRequest(BigDecimal monto) { }

    /** Reembolso total o parcial. RN-11 y RN-12 las valida la BD (trg_reembolso_validar). */
    @PostMapping("/pedidos/{idPedido}/reembolso")
    @ResponseStatus(HttpStatus.CREATED)
    public void pedirReembolso(@PathVariable Integer idPedido, @RequestAttribute(AccesoInterceptor.ID_USUARIO) Integer idCliente, @RequestBody ReembolsoRequest req) {
        exigirPedidoPropio(idPedido, idCliente);
        if (req.monto() == null || req.monto().signum() <= 0 || req.monto().stripTrailingZeros().scale() > 2) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "El monto debe ser mayor que cero y tener máximo dos decimales");
        }
        try {
            jdbc.update("INSERT INTO reembolso (id_pedido, monto_devuelto) VALUES (?, ?)", idPedido, req.monto());
        } catch (DuplicateKeyException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Este pedido ya tiene un reembolso");
        }
    }

    public record CalificacionRequest(Integer puntaje, String comentario) { }

    /** Califica la asesoría. RN-10 y trg_calificacion_validar la revisan; la BD recalcula la reputación. */
    @PostMapping("/pedidos/{idPedido}/calificacion")
    @ResponseStatus(HttpStatus.CREATED)
    public void calificar(@PathVariable Integer idPedido, @RequestAttribute(AccesoInterceptor.ID_USUARIO) Integer idCliente, @RequestBody CalificacionRequest req) {
        exigirPedidoPropio(idPedido, idCliente);
        String comentario = req.comentario() == null || req.comentario().isBlank() ? null : req.comentario().trim();
        try {
            jdbc.update("INSERT INTO calificacion_vendedor (id_pedido, puntaje, comentario_asesoria) VALUES (?, ?, ?)",
                    idPedido, req.puntaje(), comentario);
        } catch (DuplicateKeyException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya calificaste la asesoría de este pedido");
        }
    }

    /** Datos públicos de la ficha de producto: catálogo, ofertas, vendedores y reseñas. */
    @GetMapping("/ficha")
    public Map<String, Object> ficha() {
        return Map.of(
                "prendas", jdbc.queryForList("""
                        SELECT id_prenda AS "idPrenda", id_categoria AS "idCategoria", nombre AS "nombre", talla AS "talla",
                               color AS "color", precio AS "precio", stock AS "stock", url_imagen AS "urlImagen"
                        FROM prenda ORDER BY id_prenda
                        """),
                "categorias", jdbc.queryForList("""
                        SELECT id_categoria AS "idCategoria", nombre_categoria AS "nombreCategoria" FROM categoria
                        """),
                "ofertas", jdbc.queryForList("""
                        SELECT id_oferta AS "idOferta", id_vendedor AS "idVendedor", fecha_inicio::text AS "fechaInicio",
                               fecha_fin::text AS "fechaFin", porcentaje_descuento AS "porcentajeDescuento"
                        FROM oferta
                        """),
                "ofertasPrendas", jdbc.queryForList("""
                        SELECT id_oferta AS "idOferta", id_prenda AS "idPrenda" FROM oferta_prenda
                        """),
                "vendedores", jdbc.queryForList("""
                        SELECT id_vendedor AS "idVendedor", vendedor_nombre AS "nombre",
                               reputacion_promedio AS "reputacionPromedio"
                        FROM v_vendedor_publico
                        """),
                "resenias", jdbc.queryForList(RESENIAS + "ORDER BY r.id_resenia"));
    }

    private static final String RESENIAS = """
            SELECT r.id_resenia AS "idResenia", r.id_prenda AS "idPrenda", u.nombre AS "nombreCliente",
                   r.texto_resenia AS "textoResenia", r.puntuacion AS "puntuacion"
            FROM resenia r
            JOIN usuario u ON u.id_usuario = r.id_cliente
            """;

    public record ReseniaRequest(Integer idPrenda, String textoResenia, Integer puntuacion) { }

    @PostMapping("/resenias")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> publicarResenia(@RequestAttribute(AccesoInterceptor.ID_USUARIO) Integer idCliente,
                                               @RequestBody ReseniaRequest req) {
        if (req.textoResenia() == null || req.textoResenia().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escribe un comentario");
        }
        Integer id = jdbc.queryForObject("""
                INSERT INTO resenia (id_cliente, id_prenda, texto_resenia, puntuacion)
                VALUES (?, ?, ?, ?) RETURNING id_resenia
                """, Integer.class, idCliente, req.idPrenda(), req.textoResenia().trim(), req.puntuacion());
        return jdbc.queryForMap(RESENIAS + "WHERE r.id_resenia = ?", id);
    }

    /** IDs de las prendas en la lista de deseos del cliente. */
    @GetMapping("/deseos/{idCliente}")
    public List<Integer> deseos(@PathVariable Integer idCliente) {
        return jdbc.queryForList("""
                SELECT DISTINCT lp.id_prenda FROM lista_deseos_prenda lp
                JOIN lista_deseos l ON l.id_lista = lp.id_lista
                WHERE l.id_cliente = ?
                """, Integer.class, idCliente);
    }

    @PutMapping("/deseos/{idCliente}/{idPrenda}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void agregarDeseo(@PathVariable Integer idCliente, @PathVariable Integer idPrenda) {
        tx.executeWithoutResult(status -> {
            List<Integer> listas = jdbc.queryForList(
                    "SELECT id_lista FROM lista_deseos WHERE id_cliente = ? ORDER BY id_lista LIMIT 1", Integer.class, idCliente);
            Integer lista = listas.isEmpty()
                    ? jdbc.queryForObject("INSERT INTO lista_deseos (id_cliente) VALUES (?) RETURNING id_lista", Integer.class, idCliente)
                    : listas.get(0);
            // RN-13: la prenda aparece una sola vez por lista
            jdbc.update("INSERT INTO lista_deseos_prenda (id_lista, id_prenda) VALUES (?, ?) ON CONFLICT DO NOTHING", lista, idPrenda);
        });
    }

    @DeleteMapping("/deseos/{idCliente}/{idPrenda}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void quitarDeseo(@PathVariable Integer idCliente, @PathVariable Integer idPrenda) {
        jdbc.update("""
                DELETE FROM lista_deseos_prenda
                WHERE id_prenda = ? AND id_lista IN (SELECT id_lista FROM lista_deseos WHERE id_cliente = ?)
                """, idPrenda, idCliente);
    }
}
