package com.vilka.api.controller;

import com.vilka.api.model.OfertaPrenda;
import com.vilka.api.model.OfertaPrendaId;
import com.vilka.api.repository.OfertaPrendaRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ofertas-prendas")
public class OfertaPrendaController extends CrudController<OfertaPrenda, OfertaPrendaId> {

    public OfertaPrendaController(OfertaPrendaRepository repo) {
        super(repo, "la asociación oferta–prenda", false, "idOferta", "idPrenda");
    }

    @Override
    protected OfertaPrendaId idDe(OfertaPrenda e) { return new OfertaPrendaId(e.getIdOferta(), e.getIdPrenda()); }

    @GetMapping("/{idOferta}/{idPrenda}")
    public OfertaPrenda obtenerPorId(@PathVariable Integer idOferta, @PathVariable Integer idPrenda) {
        return obtener(new OfertaPrendaId(idOferta, idPrenda));
    }

    @DeleteMapping("/{idOferta}/{idPrenda}")
    @ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Integer idOferta, @PathVariable Integer idPrenda) {
        eliminar(new OfertaPrendaId(idOferta, idPrenda));
    }
}
