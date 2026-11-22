package com.vilka.api.controller;

import com.vilka.api.model.Prenda;
import com.vilka.api.repository.PrendaRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/prendas")
public class PrendaController extends SimpleCrudController<Prenda> {

    public PrendaController(PrendaRepository repo) {
        super(repo, "la prenda", true, "idPrenda");
    }

    @Override
    protected Integer idDe(Prenda e) { return e.getIdPrenda(); }

    @Override
    protected void limpiarId(Prenda e) { e.setIdPrenda(null); }
}
