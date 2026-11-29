package com.vilka.api.service;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;

/**
 * Contraseñas con BCrypt (RNF-01), usando la extensión pgcrypto de PostgreSQL.
 * En la tabla solo se guarda el hash: chk_contrasenia_hash rechaza cualquier otra cosa.
 */
@Component
public class Contrasenias {

    private final JdbcTemplate jdbc;

    public Contrasenias(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Valida la contraseña en texto plano y devuelve su hash BCrypt, con sal aleatoria. */
    public String hash(String plana) {
        // BCrypt ignora lo que pase de 72 bytes
        if (plana == null || plana.length() < 8 || plana.getBytes(StandardCharsets.UTF_8).length > 72
                || plana.chars().noneMatch(Character::isUpperCase)
                || plana.chars().noneMatch(Character::isDigit)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "La contraseña debe tener entre 8 y 72 caracteres, al menos una mayúscula y un número");
        }
        return jdbc.queryForObject("SELECT crypt(?, gen_salt('bf', 10))", String.class, plana);
    }

    public boolean coincide(String plana, String hash) {
        return Boolean.TRUE.equals(jdbc.queryForObject("SELECT crypt(?, ?) = ?", Boolean.class, plana, hash, hash));
    }
}
