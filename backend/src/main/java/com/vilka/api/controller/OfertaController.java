package com.vilka.api.controller;

import com.vilka.api.model.Oferta;
import com.vilka.api.repository.OfertaRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ofertas")
public class OfertaController extends SimpleCrudController<Oferta> {

    public OfertaController(OfertaRepository repo) {
        super(repo, "la oferta", true, "idOferta");
    }

    @Override
    protected Integer idDe(Oferta e) { return e.getIdOferta(); }

    @Override
    protected void limpiarId(Oferta e) { e.setIdOferta(null); }
}
