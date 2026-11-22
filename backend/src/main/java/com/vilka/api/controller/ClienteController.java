package com.vilka.api.controller;

import com.vilka.api.model.Cliente;
import com.vilka.api.repository.ClienteRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/clientes")
public class ClienteController extends SimpleCrudController<Cliente> {

    public ClienteController(ClienteRepository repo) {
        super(repo, "el cliente", false, "idCliente");
    }

    @Override
    protected Integer idDe(Cliente e) { return e.getIdCliente(); }
}
