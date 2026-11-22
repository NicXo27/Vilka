package com.vilka.api.controller;

import com.vilka.api.model.Pedido;
import com.vilka.api.repository.PedidoRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/pedidos")
public class PedidoController extends SimpleCrudController<Pedido> {

    public PedidoController(PedidoRepository repo) {
        super(repo, "el pedido", true, "idPedido", "fechaPedido");
    }

    @Override
    protected Integer idDe(Pedido e) { return e.getIdPedido(); }

    @Override
    protected void limpiarId(Pedido e) { e.setIdPedido(null); }
}
