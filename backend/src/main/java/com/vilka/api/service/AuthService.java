package com.vilka.api.service;

import com.vilka.api.dto.AuthDtos.*;
import com.vilka.api.model.Usuario;
import com.vilka.api.repository.UsuarioRepository;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final JdbcTemplate jdbcTemplate;

    public AuthService(UsuarioRepository usuarioRepository, JdbcTemplate jdbcTemplate) {
        this.usuarioRepository = usuarioRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    public AuthResponse login(LoginRequest req) {
        if (req == null || req.correo == null || req.correo.isBlank()
                || req.contrasenia == null || req.contrasenia.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Debes ingresar correo y contraseña");
        }

        Usuario usuario = usuarioRepository.findByCorreoIgnoreCase(req.correo.trim())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "No existe una cuenta registrada con ese correo"));

        if (!usuario.getContrasenia().equals(req.contrasenia)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Contraseña incorrecta");
        }

        String rol = detectarRol(usuario.getIdUsuario());
        Integer idCarrito = "CLIENTE".equals(rol) ? obtenerCarritoActivo(usuario.getIdUsuario()) : null;

        return new AuthResponse(
                usuario.getIdUsuario(),
                usuario.getNombre(),
                usuario.getCorreo(),
                rol,
                idCarrito,
                "Inicio de sesión exitoso"
        );
    }

    @Transactional
    public AuthResponse registrar(RegistroRequest req) {
        if (req == null || req.nombre == null || req.nombre.isBlank()
                || req.correo == null || req.correo.isBlank()
                || req.contrasenia == null || req.contrasenia.isBlank()
                || req.rol == null || req.rol.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Todos los campos obligatorios deben completarse");
        }

        String rol = req.rol.trim().toUpperCase();
        if (!rol.equals("CLIENTE") && !rol.equals("VENDEDOR")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El rol debe ser CLIENTE o VENDEDOR");
        }

        if (rol.equals("CLIENTE") && (req.direccionEnvio == null || req.direccionEnvio.isBlank())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La dirección de envío es obligatoria para clientes");
        }

        Usuario nuevo = new Usuario();
        nuevo.setNombre(req.nombre.trim());
        nuevo.setCorreo(req.correo.trim());
        nuevo.setContrasenia(req.contrasenia);
        nuevo.setTelefono(req.telefono != null && !req.telefono.isBlank() ? req.telefono.trim() : null);

        // saveAndFlush dispara las validaciones UNIQUE y CHECK de PostgreSQL dentro de la transacción
        Usuario guardado = usuarioRepository.saveAndFlush(nuevo);
        Integer idUsuario = guardado.getIdUsuario();
        Integer idCarrito = null;

        if (rol.equals("CLIENTE")) {
            jdbcTemplate.update(
                    "INSERT INTO cliente (id_cliente, direccion_envio) VALUES (?, ?)",
                    idUsuario, req.direccionEnvio.trim()
            );
            idCarrito = jdbcTemplate.queryForObject(
                    "INSERT INTO carrito (id_cliente, estado_carrito) VALUES (?, 'Activo') RETURNING id_carrito",
                    Integer.class, idUsuario
            );
            jdbcTemplate.update(
                    "INSERT INTO lista_deseos (id_cliente) VALUES (?)",
                    idUsuario
            );
        } else {
            jdbcTemplate.update(
                    "INSERT INTO vendedor (id_vendedor) VALUES (?)",
                    idUsuario
            );
        }

        return new AuthResponse(
                idUsuario,
                guardado.getNombre(),
                guardado.getCorreo(),
                rol,
                idCarrito,
                "Cuenta creada correctamente"
        );
    }

    private String detectarRol(Integer idUsuario) {
        Integer esAdmin = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM administrador WHERE id_administrador = ?", Integer.class, idUsuario);
        if (esAdmin != null && esAdmin > 0) return "ADMINISTRADOR";

        Integer esVendedor = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM vendedor WHERE id_vendedor = ?", Integer.class, idUsuario);
        if (esVendedor != null && esVendedor > 0) return "VENDEDOR";

        Integer esCliente = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM cliente WHERE id_cliente = ?", Integer.class, idUsuario);
        if (esCliente != null && esCliente > 0) return "CLIENTE";

        return "SIN_ROL";
    }

    private Integer obtenerCarritoActivo(Integer idCliente) {
        List<Integer> ids = jdbcTemplate.queryForList(
                "SELECT id_carrito FROM carrito WHERE id_cliente = ? AND estado_carrito = 'Activo' ORDER BY id_carrito DESC LIMIT 1",
                Integer.class, idCliente
        );
        return ids.isEmpty() ? null : ids.get(0);
    }
}