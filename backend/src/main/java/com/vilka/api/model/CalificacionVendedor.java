package com.vilka.api.model;

import jakarta.persistence.*;

/** Tabla calificacion_vendedor. Las llaves foráneas se guardan como el ID (Integer). */
@Entity
@Table(name = "calificacion_vendedor")
public class CalificacionVendedor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_calificacion")
    private Integer idCalificacion;

    @Column(name = "id_pedido")
    private Integer idPedido;

    @Column(name = "puntaje")
    private Integer puntaje;

    @Column(name = "comentario_asesoria")
    private String comentarioAsesoria;

    public Integer getIdCalificacion() { return idCalificacion; }
    public void setIdCalificacion(Integer idCalificacion) { this.idCalificacion = idCalificacion; }

    public Integer getIdPedido() { return idPedido; }
    public void setIdPedido(Integer idPedido) { this.idPedido = idPedido; }

    public Integer getPuntaje() { return puntaje; }
    public void setPuntaje(Integer puntaje) { this.puntaje = puntaje; }

    public String getComentarioAsesoria() { return comentarioAsesoria; }
    public void setComentarioAsesoria(String comentarioAsesoria) { this.comentarioAsesoria = comentarioAsesoria; }
}
