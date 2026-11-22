package com.vilka.api.controller;

import com.vilka.api.model.Reembolso;
import com.vilka.api.repository.ReembolsoRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reembolsos")
public class ReembolsoController extends SimpleCrudController<Reembolso> {

    public ReembolsoController(ReembolsoRepository repo) {
        super(repo, "el reembolso", true, "idReembolso", "fechaSolicitud");
    }

    @Override
    protected Integer idDe(Reembolso e) { return e.getIdReembolso(); }

    @Override
    protected void limpiarId(Reembolso e) { e.setIdReembolso(null); }
}
