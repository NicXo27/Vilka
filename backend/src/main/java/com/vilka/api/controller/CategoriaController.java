package com.vilka.api.controller;

import com.vilka.api.model.Categoria;
import com.vilka.api.repository.CategoriaRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/categorias")
public class CategoriaController extends SimpleCrudController<Categoria> {

    public CategoriaController(CategoriaRepository repo) {
        super(repo, "la categoría", true, "idCategoria");
    }

    @Override
    protected Integer idDe(Categoria e) { return e.getIdCategoria(); }

    @Override
    protected void limpiarId(Categoria e) { e.setIdCategoria(null); }
}
