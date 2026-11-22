package com.vilka.api.controller;

import com.vilka.api.model.Vendedor;
import com.vilka.api.repository.VendedorRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/vendedores")
public class VendedorController extends SimpleCrudController<Vendedor> {

    public VendedorController(VendedorRepository repo) {
        super(repo, "el vendedor", false, "idVendedor");
    }

    @Override
    protected Integer idDe(Vendedor e) { return e.getIdVendedor(); }
}
