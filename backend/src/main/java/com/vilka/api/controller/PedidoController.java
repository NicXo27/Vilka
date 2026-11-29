package com.vilka.api.controller;

import com.vilka.api.model.Pedido;
import com.vilka.api.repository.PedidoRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/pedidos")
public class PedidoController extends SimpleCrudController<Pedido> {

    public PedidoController(PedidoRepository repo) {
        // montoTotal lo calcula la BD (RN-09): nunca se copia desde el body
        super(repo, "el pedido", true, "idPedido", "fechaPedido", "montoTotal", "porcentajeComision");
    }

    @Override
    protected Integer idDe(Pedido e) { return e.getIdPedido(); }

    @Override
    protected void limpiarId(Pedido e) { e.setIdPedido(null); }
}
