package com.vilka.api.model;

import java.io.Serializable;
import java.util.Objects;

/** Clave primaria compuesta de item_carrito. */
public class ItemCarritoId implements Serializable {

    private Integer idCarrito;
    private Integer idItemCarrito;

    public ItemCarritoId() {}

    public ItemCarritoId(Integer idCarrito, Integer idItemCarrito) {
        this.idCarrito = idCarrito;
        this.idItemCarrito = idItemCarrito;
    }

    public Integer getIdCarrito() { return idCarrito; }
    public void setIdCarrito(Integer idCarrito) { this.idCarrito = idCarrito; }

    public Integer getIdItemCarrito() { return idItemCarrito; }
    public void setIdItemCarrito(Integer idItemCarrito) { this.idItemCarrito = idItemCarrito; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof ItemCarritoId other)) return false;
        return Objects.equals(idCarrito, other.idCarrito) && Objects.equals(idItemCarrito, other.idItemCarrito);
    }

    @Override
    public int hashCode() { return Objects.hash(idCarrito, idItemCarrito); }
}
