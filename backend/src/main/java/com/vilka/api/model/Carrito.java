package com.vilka.api.model;

import jakarta.persistence.*;

/** Tabla carrito. Las llaves foráneas se guardan como el ID (Integer). */
@Entity
@Table(name = "carrito")
public class Carrito {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_carrito")
    private Integer idCarrito;

    @Column(name = "id_cliente")
    private Integer idCliente;

    @Column(name = "estado_carrito")
    private String estadoCarrito;

    /** Replica los DEFAULT del SQL (JPA enviaría NULL explícito). */
    @PrePersist
    void valoresPorDefecto() {
        if (estadoCarrito == null) estadoCarrito = "Activo";
    }

    public Integer getIdCarrito() { return idCarrito; }
    public void setIdCarrito(Integer idCarrito) { this.idCarrito = idCarrito; }

    public Integer getIdCliente() { return idCliente; }
    public void setIdCliente(Integer idCliente) { this.idCliente = idCliente; }

    public String getEstadoCarrito() { return estadoCarrito; }
    public void setEstadoCarrito(String estadoCarrito) { this.estadoCarrito = estadoCarrito; }
}
