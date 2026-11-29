package com.vilka.api.controller;

import com.vilka.api.model.DetallePedido;
import com.vilka.api.model.DetallePedidoId;
import com.vilka.api.repository.DetallePedidoRepository;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/detalles-pedido")
public class DetallePedidoController extends CrudController<DetallePedido, DetallePedidoId> {

    public DetallePedidoController(DetallePedidoRepository repo) {
        super(repo, "el detalle de pedido", false, "idPedido", "idDetalle");
    }

    @Override
    protected DetallePedidoId idDe(DetallePedido e) { return new DetallePedidoId(e.getIdPedido(), e.getIdDetalle()); }

    @GetMapping("/{idPedido}/{idDetalle}")
    public DetallePedido obtenerPorId(@PathVariable Integer idPedido, @PathVariable Integer idDetalle) {
        return obtener(new DetallePedidoId(idPedido, idDetalle));
    }

    @PutMapping("/{idPedido}/{idDetalle}")
    public DetallePedido actualizar(@PathVariable Integer idPedido, @PathVariable Integer idDetalle, @RequestBody DetallePedido cambios) {
        return actualizar(new DetallePedidoId(idPedido, idDetalle), cambios);
    }

    @DeleteMapping("/{idPedido}/{idDetalle}")
    @ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Integer idPedido, @PathVariable Integer idDetalle) {
        eliminar(new DetallePedidoId(idPedido, idDetalle));
    }
}
