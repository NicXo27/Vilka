package com.vilka.api.model;

import java.io.Serializable;
import java.util.Objects;

/** Clave primaria compuesta de lista_deseos_prenda. */
public class ListaDeseosPrendaId implements Serializable {

    private Integer idLista;
    private Integer idPrenda;

    public ListaDeseosPrendaId() {}

    public ListaDeseosPrendaId(Integer idLista, Integer idPrenda) {
        this.idLista = idLista;
        this.idPrenda = idPrenda;
    }

    public Integer getIdLista() { return idLista; }
    public void setIdLista(Integer idLista) { this.idLista = idLista; }

    public Integer getIdPrenda() { return idPrenda; }
    public void setIdPrenda(Integer idPrenda) { this.idPrenda = idPrenda; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof ListaDeseosPrendaId other)) return false;
        return Objects.equals(idLista, other.idLista) && Objects.equals(idPrenda, other.idPrenda);
    }

    @Override
    public int hashCode() { return Objects.hash(idLista, idPrenda); }
}
