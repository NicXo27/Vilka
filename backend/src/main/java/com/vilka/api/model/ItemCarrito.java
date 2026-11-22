package com.vilka.api.model;

import jakarta.persistence.*;

/** Tabla item_carrito. Las llaves foráneas se guardan como el ID (Integer). */
@Entity
@Table(name = "item_carrito")
@IdClass(ItemCarritoId.class)
public class ItemCarrito {

    @Id
    @Column(name = "id_carrito")
    private Integer idCarrito;

    @Id
    @Column(name = "id_item_carrito")
    private Integer idItemCarrito;

    @Column(name = "id_prenda")
    private Integer idPrenda;

    @Column(name = "cantidad_agregada")
    private Integer cantidadAgregada;

    /** Replica los DEFAULT del SQL (JPA enviaría NULL explícito). */
    @PrePersist
    void valoresPorDefecto() {
        if (cantidadAgregada == null) cantidadAgregada = 1;
    }

    public Integer getIdCarrito() { return idCarrito; }
    public void setIdCarrito(Integer idCarrito) { this.idCarrito = idCarrito; }

    public Integer getIdItemCarrito() { return idItemCarrito; }
    public void setIdItemCarrito(Integer idItemCarrito) { this.idItemCarrito = idItemCarrito; }

    public Integer getIdPrenda() { return idPrenda; }
    public void setIdPrenda(Integer idPrenda) { this.idPrenda = idPrenda; }

    public Integer getCantidadAgregada() { return cantidadAgregada; }
    public void setCantidadAgregada(Integer cantidadAgregada) { this.cantidadAgregada = cantidadAgregada; }
}
