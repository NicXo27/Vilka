package com.vilka.api.controller;

import com.vilka.api.model.Usuario;
import java.util.Set;
import com.vilka.api.repository.UsuarioRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/usuarios")
public class UsuarioController extends SimpleCrudController<Usuario> {

    public UsuarioController(UsuarioRepository repo) {
        super(repo, "el usuario", true, "idUsuario", "fechaRegistro");
    }

    @Override
    protected Integer idDe(Usuario e) { return e.getIdUsuario(); }

    @Override
    protected void limpiarId(Usuario e) { e.setIdUsuario(null); }

    /** Si al editar no llega contraseña, se conserva la actual. */
    @Override
    protected Set<String> camposIgnorados(Usuario cambios) {
        Set<String> s = super.camposIgnorados(cambios);
        if (cambios.getContrasenia() == null || cambios.getContrasenia().isBlank()) s.add("contrasenia");
        return s;
    }
}
