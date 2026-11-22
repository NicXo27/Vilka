package com.vilka.api.controller;

import com.vilka.api.model.Administrador;
import com.vilka.api.repository.AdministradorRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/administradores")
public class AdministradorController extends SimpleCrudController<Administrador> {

    public AdministradorController(AdministradorRepository repo) {
        super(repo, "el administrador", false, "idAdministrador");
    }

    @Override
    protected Integer idDe(Administrador e) { return e.getIdAdministrador(); }
}
