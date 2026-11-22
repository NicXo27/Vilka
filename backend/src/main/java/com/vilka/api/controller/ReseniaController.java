package com.vilka.api.controller;

import com.vilka.api.model.Resenia;
import com.vilka.api.repository.ReseniaRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/resenias")
public class ReseniaController extends SimpleCrudController<Resenia> {

    public ReseniaController(ReseniaRepository repo) {
        super(repo, "la reseña", true, "idResenia");
    }

    @Override
    protected Integer idDe(Resenia e) { return e.getIdResenia(); }

    @Override
    protected void limpiarId(Resenia e) { e.setIdResenia(null); }
}
