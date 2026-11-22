package com.vilka.api.controller;

import com.vilka.api.model.Carrito;
import com.vilka.api.repository.CarritoRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/carritos")
public class CarritoController extends SimpleCrudController<Carrito> {

    public CarritoController(CarritoRepository repo) {
        super(repo, "el carrito", true, "idCarrito");
    }

    @Override
    protected Integer idDe(Carrito e) { return e.getIdCarrito(); }

    @Override
    protected void limpiarId(Carrito e) { e.setIdCarrito(null); }
}
