package com.vilka.api.controller;

import com.vilka.api.config.AccesoInterceptor;
import com.vilka.api.service.Contrasenias;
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

/**
 * Perfil y notificaciones del cliente, con la conexión de vilka_app. El cliente es
 * siempre el de la sesión. El correo no se puede cambiar: vilka_app solo tiene
 * UPDATE sobre Nombre, Telefono, Contrasenia y Direccion_Envio.
 */
@RestController
@RequestMapping("/api/tienda")
public class CuentaController {

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final Contrasenias contrasenias;

    public CuentaController(@Qualifier("appJdbc") JdbcTemplate jdbc,
                            @Qualifier("appDataSource") DataSource ds,
                            Contrasenias contrasenias) {
        this.jdbc = jdbc;
        this.tx = new TransactionTemplate(new DataSourceTransactionManager(ds));
        this.contrasenias = contrasenias;
    }

    // ---- perfil ------------------------------------------------------------

    @GetMapping("/perfil")
    public Map<String, Object> perfil(@RequestAttribute(AccesoInterceptor.ID_USUARIO) Integer id) {
        return jdbc.queryForMap("""
                SELECT u.nombre AS "nombre", u.correo AS "correo", u.telefono AS "telefono",
                       u.fecha_registro AS "fechaRegistro", c.direccion_envio AS "direccionEnvio"
                FROM usuario u
                JOIN cliente c ON c.id_cliente = u.id_usuario
                WHERE u.id_usuario = ?
                """, id);
    }

    public record PerfilRequest(String nombre, String telefono, String direccionEnvio) { }

    /** Cambia las dos tablas en una transacción: o se guarda todo o nada. */
    @PutMapping("/perfil")
    public Map<String, Object> cambiarPerfil(@RequestAttribute(AccesoInterceptor.ID_USUARIO) Integer id,
                                             @RequestBody PerfilRequest r) {
        if (vacio(r.nombre()) || vacio(r.direccionEnvio())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El nombre y la dirección son obligatorios");
        }
        return tx.execute(status -> {
            jdbc.update("UPDATE usuario SET nombre = ?, telefono = ? WHERE id_usuario = ?",
                    r.nombre().trim(), vacio(r.telefono()) ? null : r.telefono().trim(), id);
            jdbc.update("UPDATE cliente SET direccion_envio = ? WHERE id_cliente = ?", r.direccionEnvio().trim(), id);
            return perfil(id);
        });
    }

    public record ContraseniaRequest(String actual, String nueva) { }

    @PutMapping("/perfil/contrasenia")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cambiarContrasenia(@RequestAttribute(AccesoInterceptor.ID_USUARIO) Integer id,
                                   @RequestBody ContraseniaRequest r) {
        String hash = jdbc.queryForObject("SELECT contrasenia FROM usuario WHERE id_usuario = ?", String.class, id);
        if (vacio(r.actual()) || !contrasenias.coincide(r.actual(), hash)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La contraseña actual no es correcta");
        }
        jdbc.update("UPDATE usuario SET contrasenia = ? WHERE id_usuario = ?", contrasenias.hash(r.nueva()), id);
    }

    // ---- notificaciones ----------------------------------------------------

    @GetMapping("/notificaciones")
    public List<Map<String, Object>> notificaciones(@RequestAttribute(AccesoInterceptor.ID_USUARIO) Integer id) {
        return jdbc.queryForList("""
                SELECT id_notificacion AS "idNotificacion", mensaje AS "mensaje", medio_envio AS "medio",
                       COALESCE(estado_lectura, FALSE) AS "leida"
                FROM notificacion
                WHERE id_usuario = ?
                ORDER BY id_notificacion DESC
                """, id);
    }

    public record LecturaRequest(Boolean leida) { }

    @PutMapping("/notificaciones/{idNotificacion}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void marcar(@RequestAttribute(AccesoInterceptor.ID_USUARIO) Integer id,
                       @PathVariable Integer idNotificacion, @RequestBody LecturaRequest r) {
        int n = jdbc.update("UPDATE notificacion SET estado_lectura = ? WHERE id_notificacion = ? AND id_usuario = ?",
                Boolean.TRUE.equals(r.leida()), idNotificacion, id);
        if (n == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró la notificación");
        }
    }

    @PutMapping("/notificaciones")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void marcarTodas(@RequestAttribute(AccesoInterceptor.ID_USUARIO) Integer id) {
        jdbc.update("UPDATE notificacion SET estado_lectura = TRUE WHERE id_usuario = ? AND estado_lectura IS NOT TRUE", id);
    }

    private static boolean vacio(String s) {
        return s == null || s.isBlank();
    }
}
