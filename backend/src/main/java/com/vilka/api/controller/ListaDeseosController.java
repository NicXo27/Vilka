package com.vilka.api.controller;

import com.vilka.api.model.ListaDeseos;
import com.vilka.api.repository.ListaDeseosRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/listas-deseos")
public class ListaDeseosController extends SimpleCrudController<ListaDeseos> {

    public ListaDeseosController(ListaDeseosRepository repo) {
        super(repo, "la lista de deseos", true, "idLista", "fechaCreacion");
    }

    @Override
    protected Integer idDe(ListaDeseos e) { return e.getIdLista(); }

    @Override
    protected void limpiarId(ListaDeseos e) { e.setIdLista(null); }
}
