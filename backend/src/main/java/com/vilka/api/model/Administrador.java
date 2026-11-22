package com.vilka.api.model;

import jakarta.persistence.*;

/** Tabla administrador. Las llaves foráneas se guardan como el ID (Integer). */
@Entity
@Table(name = "administrador")
public class Administrador {

    @Id
    @Column(name = "id_administrador")
    private Integer idAdministrador;

    @Column(name = "nivel_permisos")
    private String nivelPermisos;

    public Integer getIdAdministrador() { return idAdministrador; }
    public void setIdAdministrador(Integer idAdministrador) { this.idAdministrador = idAdministrador; }

    public String getNivelPermisos() { return nivelPermisos; }
    public void setNivelPermisos(String nivelPermisos) { this.nivelPermisos = nivelPermisos; }
}
