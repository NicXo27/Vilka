package com.vilka.api.controller;

import com.vilka.api.model.ListaDeseosPrenda;
import com.vilka.api.model.ListaDeseosPrendaId;
import com.vilka.api.repository.ListaDeseosPrendaRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/listas-deseos-prendas")
public class ListaDeseosPrendaController extends CrudController<ListaDeseosPrenda, ListaDeseosPrendaId> {

    public ListaDeseosPrendaController(ListaDeseosPrendaRepository repo) {
        super(repo, "la prenda en la lista", false, "idLista", "idPrenda");
    }

    @Override
    protected ListaDeseosPrendaId idDe(ListaDeseosPrenda e) { return new ListaDeseosPrendaId(e.getIdLista(), e.getIdPrenda()); }

    @GetMapping("/{idLista}/{idPrenda}")
    public ListaDeseosPrenda obtenerPorId(@PathVariable Integer idLista, @PathVariable Integer idPrenda) {
        return obtener(new ListaDeseosPrendaId(idLista, idPrenda));
    }

    @DeleteMapping("/{idLista}/{idPrenda}")
    @ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Integer idLista, @PathVariable Integer idPrenda) {
        eliminar(new ListaDeseosPrendaId(idLista, idPrenda));
    }
}
