package com.vilka.api.model;

import jakarta.persistence.*;

/** Tabla notificacion. Las llaves foráneas se guardan como el ID (Integer). */
@Entity
@Table(name = "notificacion")
public class Notificacion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_notificacion")
    private Integer idNotificacion;

    @Column(name = "id_usuario")
    private Integer idUsuario;

    @Column(name = "mensaje")
    private String mensaje;

    @Column(name = "medio_envio")
    private String medioEnvio;

    @Column(name = "estado_lectura")
    private Boolean estadoLectura;

    /** Replica los DEFAULT del SQL (JPA enviaría NULL explícito). */
    @PrePersist
    void valoresPorDefecto() {
        if (estadoLectura == null) estadoLectura = false;
    }

    public Integer getIdNotificacion() { return idNotificacion; }
    public void setIdNotificacion(Integer idNotificacion) { this.idNotificacion = idNotificacion; }

    public Integer getIdUsuario() { return idUsuario; }
    public void setIdUsuario(Integer idUsuario) { this.idUsuario = idUsuario; }

    public String getMensaje() { return mensaje; }
    public void setMensaje(String mensaje) { this.mensaje = mensaje; }

    public String getMedioEnvio() { return medioEnvio; }
    public void setMedioEnvio(String medioEnvio) { this.medioEnvio = medioEnvio; }

    public Boolean getEstadoLectura() { return estadoLectura; }
    public void setEstadoLectura(Boolean estadoLectura) { this.estadoLectura = estadoLectura; }
}
