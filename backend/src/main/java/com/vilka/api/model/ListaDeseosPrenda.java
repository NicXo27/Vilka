package com.vilka.api.model;

import jakarta.persistence.*;

/** Tabla lista_deseos_prenda. Las llaves foráneas se guardan como el ID (Integer). */
@Entity
@Table(name = "lista_deseos_prenda")
@IdClass(ListaDeseosPrendaId.class)
public class ListaDeseosPrenda {

    @Id
    @Column(name = "id_lista")
    private Integer idLista;

    @Id
    @Column(name = "id_prenda")
    private Integer idPrenda;

    public Integer getIdLista() { return idLista; }
    public void setIdLista(Integer idLista) { this.idLista = idLista; }

    public Integer getIdPrenda() { return idPrenda; }
    public void setIdPrenda(Integer idPrenda) { this.idPrenda = idPrenda; }
}
