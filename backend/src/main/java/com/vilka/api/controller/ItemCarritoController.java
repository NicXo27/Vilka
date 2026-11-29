package com.vilka.api.controller;

import com.vilka.api.model.ItemCarrito;
import com.vilka.api.model.ItemCarritoId;
import com.vilka.api.repository.ItemCarritoRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/items-carrito")
public class ItemCarritoController extends CrudController<ItemCarrito, ItemCarritoId> {

    public ItemCarritoController(ItemCarritoRepository repo) {
        super(repo, "el ítem de carrito", false, "idCarrito", "idItemCarrito");
    }

    @Override
    protected ItemCarritoId idDe(ItemCarrito e) { return new ItemCarritoId(e.getIdCarrito(), e.getIdItemCarrito()); }

    @GetMapping("/{idCarrito}/{idItemCarrito}")
    public ItemCarrito obtenerPorId(@PathVariable Integer idCarrito, @PathVariable Integer idItemCarrito) {
        return obtener(new ItemCarritoId(idCarrito, idItemCarrito));
    }

    @PutMapping("/{idCarrito}/{idItemCarrito}")
    public ItemCarrito actualizar(@PathVariable Integer idCarrito, @PathVariable Integer idItemCarrito, @RequestBody ItemCarrito cambios) {
        return actualizar(new ItemCarritoId(idCarrito, idItemCarrito), cambios);
    }

    @DeleteMapping("/{idCarrito}/{idItemCarrito}")
    @ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Integer idCarrito, @PathVariable Integer idItemCarrito) {
        eliminar(new ItemCarritoId(idCarrito, idItemCarrito));
    }
}
