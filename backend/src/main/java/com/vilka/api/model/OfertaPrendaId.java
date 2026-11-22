package com.vilka.api.model;

import java.io.Serializable;
import java.util.Objects;

/** Clave primaria compuesta de oferta_prenda. */
public class OfertaPrendaId implements Serializable {

    private Integer idOferta;
    private Integer idPrenda;

    public OfertaPrendaId() {}

    public OfertaPrendaId(Integer idOferta, Integer idPrenda) {
        this.idOferta = idOferta;
        this.idPrenda = idPrenda;
    }

    public Integer getIdOferta() { return idOferta; }
    public void setIdOferta(Integer idOferta) { this.idOferta = idOferta; }

    public Integer getIdPrenda() { return idPrenda; }
    public void setIdPrenda(Integer idPrenda) { this.idPrenda = idPrenda; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof OfertaPrendaId other)) return false;
        return Objects.equals(idOferta, other.idOferta) && Objects.equals(idPrenda, other.idPrenda);
    }

    @Override
    public int hashCode() { return Objects.hash(idOferta, idPrenda); }
}
