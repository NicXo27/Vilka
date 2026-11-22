package com.vilka.api.controller;

import com.vilka.api.model.CalificacionVendedor;
import com.vilka.api.repository.CalificacionVendedorRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/calificaciones-vendedor")
public class CalificacionVendedorController extends SimpleCrudController<CalificacionVendedor> {

    public CalificacionVendedorController(CalificacionVendedorRepository repo) {
        super(repo, "la calificación", true, "idCalificacion");
    }

    @Override
    protected Integer idDe(CalificacionVendedor e) { return e.getIdCalificacion(); }

    @Override
    protected void limpiarId(CalificacionVendedor e) { e.setIdCalificacion(null); }
}
