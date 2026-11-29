package com.vilka.api.controller;

import org.postgresql.util.PSQLException;
import org.postgresql.util.ServerErrorMessage;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import javax.sql.DataSource;
import java.util.*;

/**
 * Laboratorio interactivo de demostración de PostgreSQL (Fases 2 y 3 de PLANEACION.md).
 *
 * Permite ejecutar pruebas controladas que intentan violar restricciones CHECK,
 * índices UNIQUE, llaves foráneas, triggers de reglas de negocio, permisos DCL
 * y políticas RLS. Cada prueba corre en una transacción marcada con rollbackOnly
 * sobre el pool del rol correspondiente, así nunca deja cambios en la BD.
 */
@RestController
@RequestMapping("/api/demo")
public class DemoBdController {

    private record PoolRol(String rol, JdbcTemplate jdbc, TransactionTemplate tx) { }

    private record DefinicionPrueba(
            String id,
            String categoria,
            String regla,
            String titulo,
            String descripcion,
            String rol,
            String sqlVisible,
            String sqlStateEsperado,
            Runnable accion
    ) { }

    private final Map<String, PoolRol> pools;
    private final List<DefinicionPrueba> pruebas;
    private final Map<String, DefinicionPrueba> porId;

    public DemoBdController(
            DataSource adminDs,
            JdbcTemplate adminJdbc,
            @Qualifier("appDataSource") DataSource appDs,
            @Qualifier("appJdbc") JdbcTemplate appJdbc,
            @Qualifier("reportesDataSource") DataSource reportesDs,
            @Qualifier("reportesJdbc") JdbcTemplate reportesJdbc,
            @Qualifier("inventarioDataSource") DataSource inventarioDs,
            @Qualifier("inventarioJdbc") JdbcTemplate inventarioJdbc,
            @Qualifier("vendedorDataSource") DataSource vendedorDs,
            @Qualifier("vendedorJdbc") JdbcTemplate vendedorJdbc) {

        Map<String, PoolRol> mapa = new LinkedHashMap<>();
        mapa.put("vilka_admin", pool("vilka_admin", adminJdbc, adminDs));
        mapa.put("vilka_app", pool("vilka_app", appJdbc, appDs));
        mapa.put("vilka_reportes", pool("vilka_reportes", reportesJdbc, reportesDs));
        mapa.put("vilka_inventario", pool("vilka_inventario", inventarioJdbc, inventarioDs));
        mapa.put("vilka_vendedor", pool("vilka_vendedor", vendedorJdbc, vendedorDs));
        this.pools = Collections.unmodifiableMap(mapa);

        this.pruebas = List.of(
                // ---------------- CHECK y UNIQUE ----------------
                new DefinicionPrueba(
                        "chk-precio", "CHECK / UNIQUE", "RN-03",
                        "Precio negativo en Prenda",
                        "Intenta registrar una prenda con precio -15.000; chk_precio exige Precio > 0.",
                        "vilka_admin",
                        "INSERT INTO Prenda (ID_Categoria, Nombre, Talla, Color, Precio, Stock)\nVALUES (1, 'Prenda demo', 'M', 'Negro', -15000, 5);",
                        "23514",
                        () -> adminJdbc.update("""
                                INSERT INTO Prenda (ID_Categoria, Nombre, Talla, Color, Precio, Stock)
                                VALUES (1, 'Prenda demo', 'M', 'Negro', -15000, 5)
                                """)
                ),
                new DefinicionPrueba(
                        "chk-descuento", "CHECK / UNIQUE", "RN-14",
                        "Descuento mayor al 100 % en Oferta",
                        "Intenta crear una oferta con 150 % de descuento; chk_porcentaje_descuento exige BETWEEN 1 AND 100.",
                        "vilka_admin",
                        "INSERT INTO Oferta (ID_Vendedor, Fecha_Inicio, Fecha_Fin, Porcentaje_Descuento)\nVALUES (6, '2026-12-01', '2026-12-10', 150);",
                        "23514",
                        () -> adminJdbc.update("""
                                INSERT INTO Oferta (ID_Vendedor, Fecha_Inicio, Fecha_Fin, Porcentaje_Descuento)
                                VALUES (6, DATE '2026-12-01', DATE '2026-12-10', 150)
                                """)
                ),
                new DefinicionPrueba(
                        "chk-fechas-oferta", "CHECK / UNIQUE", "RN-15",
                        "Fecha de inicio posterior a fecha fin",
                        "Intenta registrar una oferta donde Fecha_Inicio > Fecha_Fin; chk_oferta_fechas lo impide.",
                        "vilka_admin",
                        "INSERT INTO Oferta (ID_Vendedor, Fecha_Inicio, Fecha_Fin, Porcentaje_Descuento)\nVALUES (6, '2026-12-20', '2026-12-01', 15);",
                        "23514",
                        () -> adminJdbc.update("""
                                INSERT INTO Oferta (ID_Vendedor, Fecha_Inicio, Fecha_Fin, Porcentaje_Descuento)
                                VALUES (6, DATE '2026-12-20', DATE '2026-12-01', 15)
                                """)
                ),
                new DefinicionPrueba(
                        "chk-hash-bcrypt", "CHECK / UNIQUE", "RNF-01 / C-16",
                        "Contraseña en texto plano (sin hash BCrypt)",
                        "Intenta guardar un usuario con 'Clave123' sin hashear; chk_contrasenia_hash exige formato BCrypt.",
                        "vilka_admin",
                        "INSERT INTO Usuario (Nombre, Correo, Contrasenia)\nVALUES ('Demo', 'demo.plano@vilka.test', 'Clave123');",
                        "23514",
                        () -> adminJdbc.update("""
                                INSERT INTO Usuario (Nombre, Correo, Contrasenia)
                                VALUES ('Demo', 'demo.plano@vilka.test', 'Clave123')
                                """)
                ),
                new DefinicionPrueba(
                        "uq-correo-ci", "CHECK / UNIQUE", "RN-01",
                        "Correo duplicado en mayúsculas",
                        "Intenta registrar 'ADMIN1@TIENDA.COM' cuando ya existe 'admin1@tienda.com'; uq_usuario_correo_minusculas lo bloquea.",
                        "vilka_admin",
                        "INSERT INTO Usuario (Nombre, Correo, Contrasenia)\nVALUES ('Duplicado', 'ADMIN1@TIENDA.COM', '$2a$10$012345678901234567890u0123456789012345678901234567890');",
                        "23505",
                        () -> adminJdbc.update("""
                                INSERT INTO Usuario (Nombre, Correo, Contrasenia)
                                VALUES ('Duplicado', 'ADMIN1@TIENDA.COM', '$2a$10$012345678901234567890u0123456789012345678901234567890')
                                """)
                ),

                // ---------------- LLAVES FORÁNEAS ----------------
                new DefinicionPrueba(
                        "fk-restrict-categoria", "Llaves foráneas (FK)", "C-01",
                        "Eliminar categoría con prendas (ON DELETE RESTRICT)",
                        "Intenta borrar la categoría #1 que tiene prendas asociadas; fk_prenda_categoria bloquea el borrado.",
                        "vilka_admin",
                        "DELETE FROM Categoria WHERE ID_Categoria = 1;",
                        "23001",
                        () -> adminJdbc.update("DELETE FROM Categoria WHERE ID_Categoria = 1")
                ),
                new DefinicionPrueba(
                        "fk-categoria-inexistente", "Llaves foráneas (FK)", "Integridad FK",
                        "Insertar prenda con categoría inexistente",
                        "Intenta crear una prenda apuntando a ID_Categoria = 9999; fk_prenda_categoria rechaza el registro.",
                        "vilka_admin",
                        "INSERT INTO Prenda (ID_Categoria, Nombre, Talla, Color, Precio, Stock)\nVALUES (9999, 'Prenda huérfana', 'M', 'Azul', 50000, 3);",
                        "23503",
                        () -> adminJdbc.update("""
                                INSERT INTO Prenda (ID_Categoria, Nombre, Talla, Color, Precio, Stock)
                                VALUES (9999, 'Prenda huérfana', 'M', 'Azul', 50000, 3)
                                """)
                ),

                // ---------------- TRIGGERS DE NEGOCIO ----------------
                new DefinicionPrueba(
                        "trg-stock", "Triggers de negocio", "RN-05",
                        "Vender más unidades que el stock disponible",
                        "Intenta agregar 999 unidades de la prenda #1 a un pedido; trg_detalle_20_stock impide dejar stock negativo.",
                        "vilka_admin",
                        "INSERT INTO Detalle_Pedido (ID_Pedido, ID_Detalle, ID_Prenda, Cantidad_Solicitada, Subtotal)\nVALUES (1, 99, 1, 999, 0);",
                        "P0001",
                        () -> adminJdbc.update("""
                                INSERT INTO Detalle_Pedido (ID_Pedido, ID_Detalle, ID_Prenda, Cantidad_Solicitada, Subtotal)
                                VALUES (1, 99, 1, 999, 0)
                                """)
                ),
                new DefinicionPrueba(
                        "trg-monto-manual", "Triggers de negocio", "RN-09",
                        "Alterar Monto_Total del pedido a mano",
                        "Intenta fijar Monto_Total = 1 en el pedido #1; trg_pedido_monto garantiza que siempre sea la suma de sus detalles.",
                        "vilka_admin",
                        "UPDATE Pedido SET Monto_Total = 1 WHERE ID_Pedido = 1;",
                        "P0001",
                        () -> adminJdbc.update("UPDATE Pedido SET Monto_Total = 1 WHERE ID_Pedido = 1")
                ),
                new DefinicionPrueba(
                        "trg-reembolso-pendiente", "Triggers de negocio", "RN-11",
                        "Reembolsar pedido con pago pendiente",
                        "Intenta reembolsar el pedido #3 cuyo pago está en estado 'Pendiente'; trg_reembolso_validar lo rechaza.",
                        "vilka_admin",
                        "INSERT INTO Reembolso (ID_Pedido, Monto_Devuelto)\nVALUES (3, 50000);",
                        "P0001",
                        () -> adminJdbc.update("INSERT INTO Reembolso (ID_Pedido, Monto_Devuelto) VALUES (3, 50000)")
                ),
                new DefinicionPrueba(
                        "trg-calificacion-autonoma", "Triggers de negocio", "C-18",
                        "Calificar vendedor en compra autónoma",
                        "Intenta calificar el pedido #6 que no tuvo vendedor asesor (ID_Vendedor IS NULL); trg_calificacion_validar lo impide.",
                        "vilka_admin",
                        "INSERT INTO Calificacion_Vendedor (ID_Pedido, Puntaje, Comentario_Asesoria)\nVALUES (6, 5, 'Prueba sobre pedido autónomo');",
                        "P0001",
                        () -> adminJdbc.update("""
                                INSERT INTO Calificacion_Vendedor (ID_Pedido, Puntaje, Comentario_Asesoria)
                                VALUES (6, 5, 'Prueba sobre pedido autónomo')
                                """)
                ),

                // ---------------- PERMISOS DCL Y RLS ----------------
                new DefinicionPrueba(
                        "dcl-reportes-usuario", "Permisos DCL y RLS", "P-01 / DCL",
                        "vilka_reportes intenta leer tabla Usuario",
                        "El rol de reportes solo tiene permisos sobre vistas seguras, nunca sobre tablas base con correos o contraseñas.",
                        "vilka_reportes",
                        "SELECT ID_Usuario, Correo, Contrasenia FROM Usuario LIMIT 1;",
                        "42501",
                        () -> reportesJdbc.queryForList("SELECT ID_Usuario, Correo, Contrasenia FROM Usuario LIMIT 1")
                ),
                new DefinicionPrueba(
                        "dcl-app-vendedor", "Permisos DCL y RLS", "P-02 / DCL",
                        "vilka_app intenta leer comisiones en Vendedor",
                        "La tienda consulta v_vendedor_publico (sin comisiones) y no tiene acceso directo a la tabla Vendedor.",
                        "vilka_app",
                        "SELECT ID_Vendedor, Comisiones_Acumuladas FROM Vendedor LIMIT 1;",
                        "42501",
                        () -> appJdbc.queryForList("SELECT ID_Vendedor, Comisiones_Acumuladas FROM Vendedor LIMIT 1")
                ),
                new DefinicionPrueba(
                        "dcl-inventario-cliente", "Permisos DCL y RLS", "DCL",
                        "vilka_inventario intenta leer tabla Cliente",
                        "El gestor de inventario solo administra catálogo (Prenda, Categoria, Oferta) y no puede ver clientes ni pagos.",
                        "vilka_inventario",
                        "SELECT ID_Cliente, Direccion_Envio FROM Cliente LIMIT 1;",
                        "42501",
                        () -> inventarioJdbc.queryForList("SELECT ID_Cliente, Direccion_Envio FROM Cliente LIMIT 1")
                ),
                new DefinicionPrueba(
                        "dcl-admin-auditoria", "Permisos DCL y RLS", "RNF-05 / DCL",
                        "vilka_admin intenta borrar la tabla Auditoria",
                        "Ni siquiera el rol administrador puede alterar o eliminar el historial de auditoría.",
                        "vilka_admin",
                        "DELETE FROM Auditoria WHERE ID_Auditoria = 1;",
                        "42501",
                        () -> adminJdbc.update("DELETE FROM Auditoria WHERE ID_Auditoria = 1")
                ),
                new DefinicionPrueba(
                        "rls-vendedor-ajeno", "Permisos DCL y RLS", "P-03 / RLS",
                        "vilka_vendedor intenta crear oferta de otro vendedor",
                        "Con sesión del vendedor #6 (vilka.id_vendedor = 6), intenta insertar una oferta para el vendedor #8; la política RLS lo bloquea.",
                        "vilka_vendedor",
                        "SELECT set_config('vilka.id_vendedor', '6', true);\nINSERT INTO Oferta (ID_Vendedor, Fecha_Inicio, Fecha_Fin, Porcentaje_Descuento)\nVALUES (8, '2026-12-01', '2026-12-15', 10);",
                        "42501",
                        () -> {
                            vendedorJdbc.queryForObject("SELECT set_config('vilka.id_vendedor', '6', true)", String.class);
                            vendedorJdbc.update("""
                                    INSERT INTO Oferta (ID_Vendedor, Fecha_Inicio, Fecha_Fin, Porcentaje_Descuento)
                                    VALUES (8, DATE '2026-12-01', DATE '2026-12-15', 10)
                                    """);
                        }
                )
        );

        Map<String, DefinicionPrueba> idx = new LinkedHashMap<>();
        for (DefinicionPrueba p : this.pruebas) {
            idx.put(p.id(), p);
        }
        this.porId = Collections.unmodifiableMap(idx);
    }

    private static PoolRol pool(String rol, JdbcTemplate jdbc, DataSource ds) {
        return new PoolRol(rol, jdbc, new TransactionTemplate(new DataSourceTransactionManager(ds)));
    }

    @GetMapping("/pruebas")
    public Map<String, Object> catalogo() {
        List<Map<String, Object>> lista = pruebas.stream().map(p -> {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", p.id());
            item.put("categoria", p.categoria());
            item.put("regla", p.regla());
            item.put("titulo", p.titulo());
            item.put("descripcion", p.descripcion());
            item.put("rol", p.rol());
            item.put("sql", p.sqlVisible());
            item.put("sqlStateEsperado", p.sqlStateEsperado());
            return item;
        }).toList();

        Map<String, Object> conexiones = new LinkedHashMap<>();
        pools.forEach((nombre, p) -> conexiones.put(nombre, p.jdbc().queryForMap("""
                SELECT current_user AS "rol",
                       r.rolsuper   AS "superusuario"
                FROM pg_roles r
                WHERE r.rolname = current_user
                """)));

        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("conexiones", conexiones);
        respuesta.put("pruebas", lista);
        return respuesta;
    }

    @PostMapping("/ejecutar/{id}")
    public Map<String, Object> ejecutar(@PathVariable String id) {
        DefinicionPrueba prueba = porId.get(id);
        if (prueba == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe la prueba '" + id + "'");
        }
        return correrEnRollback(prueba);
    }

    @PostMapping("/ejecutar-todas")
    public Map<String, Object> ejecutarTodas() {
        List<Map<String, Object>> resultados = pruebas.stream()
                .map(this::correrEnRollback)
                .toList();
        long bloqueadas = resultados.stream()
                .filter(r -> Boolean.TRUE.equals(r.get("bloqueado")))
                .count();
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("total", resultados.size());
        res.put("bloqueadas", bloqueadas);
        res.put("resultados", resultados);
        return res;
    }

    private Map<String, Object> correrEnRollback(DefinicionPrueba prueba) {
        PoolRol pool = pools.get(prueba.rol());
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("id", prueba.id());
        res.put("categoria", prueba.categoria());
        res.put("regla", prueba.regla());
        res.put("titulo", prueba.titulo());
        res.put("rol", prueba.rol());
        res.put("sql", prueba.sqlVisible());
        res.put("sqlStateEsperado", prueba.sqlStateEsperado());

        try {
            pool.tx().executeWithoutResult(status -> {
                status.setRollbackOnly();
                prueba.accion().run();
            });
            res.put("bloqueado", false);
            res.put("sqlState", null);
            res.put("restriccion", null);
            res.put("mensajePostgres", "La sentencia se ejecutó sin error (se aplicó ROLLBACK automáticamente).");
            res.put("detalle", null);
        } catch (Exception e) {
            PSQLException pg = buscarPsql(e);
            if (pg != null && pg.getServerErrorMessage() != null) {
                ServerErrorMessage m = pg.getServerErrorMessage();
                res.put("bloqueado", true);
                res.put("sqlState", pg.getSQLState());
                res.put("restriccion", m.getConstraint());
                res.put("mensajePostgres", m.getMessage());
                res.put("detalle", m.getDetail());
            } else {
                res.put("bloqueado", true);
                res.put("sqlState", "ERR");
                res.put("restriccion", null);
                res.put("mensajePostgres", e.getMessage());
                res.put("detalle", null);
            }
        }
        return res;
    }

    private static PSQLException buscarPsql(Throwable t) {
        while (t != null) {
            if (t instanceof PSQLException p) return p;
            t = t.getCause();
        }
        return null;
    }
}
