package com.vilka.api.controller;

import com.vilka.api.model.Vendedor;
import com.vilka.api.repository.VendedorRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/vendedores")
public class VendedorController extends SimpleCrudController<Vendedor> {

    public VendedorController(VendedorRepository repo) {
        // reputación y comisiones las calcula la BD (trg_vendedor_calculados)
        super(repo, "el vendedor", false, "idVendedor", "reputacionPromedio", "comisionesAcumuladas");
    }

    @Override
    protected Integer idDe(Vendedor e) { return e.getIdVendedor(); }
}
