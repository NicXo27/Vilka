package com.vilka.api.controller;

import com.vilka.api.config.AccesoInterceptor;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * Inventario del panel de gerencia, con la conexión de vilka_inventario: administra
 * prendas y categorías, pero PostgreSQL no le deja ver clientes, pedidos ni pagos,
 * borrar prendas, ni cambiar su talla, color o categoría (sql/06_dcl.sql).
 */
@RestController
@RequestMapping("/api/inventario")
public class InventarioController {

    private final JdbcTemplate jdbc;

    public InventarioController(@Qualifier("inventarioJdbc") JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/prendas")
    public List<Map<String, Object>> prendas() {
        return jdbc.queryForList("""
                SELECT p.id_prenda AS "idPrenda", p.nombre AS "nombre", c.nombre_categoria AS "categoria",
                       p.talla AS "talla", p.color AS "color", p.precio AS "precio", p.stock AS "stock",
                       p.url_imagen AS "urlImagen"
                FROM prenda p
                JOIN categoria c ON c.id_categoria = p.id_categoria
                ORDER BY c.nombre_categoria, p.nombre, p.id_prenda
                """);
    }

    @GetMapping("/categorias")
    public List<Map<String, Object>> categorias() {
        return jdbc.queryForList("""
                SELECT id_categoria AS "idCategoria", nombre_categoria AS "nombre"
                FROM categoria ORDER BY nombre_categoria
                """);
    }

    public record AjusteRequest(BigDecimal cantidad) { }

    /**
     * Suma o resta unidades al stock. Es un ajuste relativo y no un valor nuevo: si
     * mientras tanto se vende una unidad, esa venta no se pierde. chk_stock impide
     * que quede negativo.
     */
    @PostMapping("/prendas/{idPrenda}/ajuste")
    public Map<String, Object> ajustarStock(@PathVariable Integer idPrenda, @RequestBody AjusteRequest req) {
        // BigDecimal: con un Integer, Jackson convertiría 1.5 en 1 sin avisar
        if (req.cantidad() == null || req.cantidad().signum() == 0 || req.cantidad().stripTrailingZeros().scale() > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Indica cuántas unidades enteras entran (+) o salen (−)");
        }
        List<Integer> stock = jdbc.queryForList(
                "UPDATE prenda SET stock = stock + ? WHERE id_prenda = ? RETURNING stock",
                Integer.class, req.cantidad(), idPrenda);
        if (stock.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró la prenda");
        }
        return Map.of("idPrenda", idPrenda, "stock", stock.get(0));
    }

    public record PrendaRequest(Integer idCategoria, String nombre, String talla, String color,
                                BigDecimal precio, Integer stock, String urlImagen) { }

    @PostMapping("/prendas")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> crearPrenda(@RequestBody PrendaRequest r) {
        Integer id = jdbc.queryForObject("""
                INSERT INTO prenda (id_categoria, nombre, talla, color, precio, stock, url_imagen)
                VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id_prenda
                """, Integer.class, r.idCategoria(), texto(r.nombre(), "el nombre"), texto(r.talla(), "la talla"),
                texto(r.color(), "el color"), r.precio(), r.stock() == null ? 0 : r.stock(), opcional(r.urlImagen()));
        return Map.of("idPrenda", id);
    }

    /** Solo las columnas que el rol puede cambiar; el stock se mueve con un ajuste. */
    @PutMapping("/prendas/{idPrenda}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cambiarPrenda(@PathVariable Integer idPrenda, @RequestBody PrendaRequest r) {
        int n = jdbc.update("UPDATE prenda SET nombre = ?, precio = ?, url_imagen = ? WHERE id_prenda = ?",
                texto(r.nombre(), "el nombre"), r.precio(), opcional(r.urlImagen()), idPrenda);
        if (n == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró la prenda");
        }
    }

    public record CategoriaRequest(String nombre) { }

    /** Queda registrada a nombre del administrador de la sesión. */
    @PostMapping("/categorias")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> crearCategoria(@RequestAttribute(AccesoInterceptor.ID_USUARIO) Integer idAdministrador,
                                              @RequestBody CategoriaRequest r) {
        Integer id = jdbc.queryForObject(
                "INSERT INTO categoria (nombre_categoria, id_administrador) VALUES (?, ?) RETURNING id_categoria",
                Integer.class, texto(r.nombre(), "el nombre"), idAdministrador);
        return Map.of("idCategoria", id);
    }

    private static String texto(String v, String campo) {
        if (v == null || v.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Falta " + campo);
        }
        return v.trim();
    }

    private static String opcional(String v) {
        return v == null || v.isBlank() ? null : v.trim();
    }
}
