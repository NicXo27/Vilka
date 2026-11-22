package com.vilka.api.model;

import jakarta.persistence.*;

/** Tabla oferta_prenda. Las llaves foráneas se guardan como el ID (Integer). */
@Entity
@Table(name = "oferta_prenda")
@IdClass(OfertaPrendaId.class)
public class OfertaPrenda {

    @Id
    @Column(name = "id_oferta")
    private Integer idOferta;

    @Id
    @Column(name = "id_prenda")
    private Integer idPrenda;

    public Integer getIdOferta() { return idOferta; }
    public void setIdOferta(Integer idOferta) { this.idOferta = idOferta; }

    public Integer getIdPrenda() { return idPrenda; }
    public void setIdPrenda(Integer idPrenda) { this.idPrenda = idPrenda; }
}
