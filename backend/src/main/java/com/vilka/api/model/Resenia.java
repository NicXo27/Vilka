package com.vilka.api.model;

import jakarta.persistence.*;

/** Tabla resenia. Las llaves foráneas se guardan como el ID (Integer). */
@Entity
@Table(name = "resenia")
public class Resenia {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_resenia")
    private Integer idResenia;

    @Column(name = "id_cliente")
    private Integer idCliente;

    @Column(name = "id_prenda")
    private Integer idPrenda;

    @Column(name = "texto_resenia")
    private String textoResenia;

    @Column(name = "puntuacion")
    private Integer puntuacion;

    public Integer getIdResenia() { return idResenia; }
    public void setIdResenia(Integer idResenia) { this.idResenia = idResenia; }

    public Integer getIdCliente() { return idCliente; }
    public void setIdCliente(Integer idCliente) { this.idCliente = idCliente; }

    public Integer getIdPrenda() { return idPrenda; }
    public void setIdPrenda(Integer idPrenda) { this.idPrenda = idPrenda; }

    public String getTextoResenia() { return textoResenia; }
    public void setTextoResenia(String textoResenia) { this.textoResenia = textoResenia; }

    public Integer getPuntuacion() { return puntuacion; }
    public void setPuntuacion(Integer puntuacion) { this.puntuacion = puntuacion; }
}
