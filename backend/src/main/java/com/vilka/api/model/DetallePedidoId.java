package com.vilka.api.model;

import java.io.Serializable;
import java.util.Objects;

/** Clave primaria compuesta de detalle_pedido. */
public class DetallePedidoId implements Serializable {

    private Integer idPedido;
    private Integer idDetalle;

    public DetallePedidoId() {}

    public DetallePedidoId(Integer idPedido, Integer idDetalle) {
        this.idPedido = idPedido;
        this.idDetalle = idDetalle;
    }

    public Integer getIdPedido() { return idPedido; }
    public void setIdPedido(Integer idPedido) { this.idPedido = idPedido; }

    public Integer getIdDetalle() { return idDetalle; }
    public void setIdDetalle(Integer idDetalle) { this.idDetalle = idDetalle; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof DetallePedidoId other)) return false;
        return Objects.equals(idPedido, other.idPedido) && Objects.equals(idDetalle, other.idDetalle);
    }

    @Override
    public int hashCode() { return Objects.hash(idPedido, idDetalle); }
}
