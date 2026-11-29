package com.vilka.api.controller;

import com.vilka.api.model.Usuario;
import java.util.Set;
import com.vilka.api.repository.UsuarioRepository;
import com.vilka.api.service.Contrasenias;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/usuarios")
public class UsuarioController extends SimpleCrudController<Usuario> {

    private final Contrasenias contrasenias;

    public UsuarioController(UsuarioRepository repo, Contrasenias contrasenias) {
        super(repo, "el usuario", true, "idUsuario", "fechaRegistro");
        this.contrasenias = contrasenias;
    }

    @Override
    protected Integer idDe(Usuario e) { return e.getIdUsuario(); }

    @Override
    protected void limpiarId(Usuario e) { e.setIdUsuario(null); }

    /** La contraseña llega en texto plano y se guarda solo su hash (RNF-01). */
    @Override
    public ResponseEntity<Usuario> crear(@RequestBody Usuario usuario) {
        usuario.setContrasenia(contrasenias.hash(usuario.getContrasenia()));
        return super.crear(usuario);
    }

    @Override
    public Usuario actualizarPorId(@PathVariable Integer id, @RequestBody Usuario cambios) {
        if (cambios.getContrasenia() != null && !cambios.getContrasenia().isBlank()) {
            cambios.setContrasenia(contrasenias.hash(cambios.getContrasenia()));
        }
        return super.actualizarPorId(id, cambios);
    }

    /** Si al editar no llega contraseña, se conserva la actual. */
    @Override
    protected Set<String> camposIgnorados(Usuario cambios) {
        Set<String> s = super.camposIgnorados(cambios);
        if (cambios.getContrasenia() == null || cambios.getContrasenia().isBlank()) s.add("contrasenia");
        return s;
    }
}
