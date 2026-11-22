package com.vilka.api.model;

import jakarta.persistence.*;
import java.math.BigDecimal;

/** Tabla vendedor. Las llaves foráneas se guardan como el ID (Integer). */
@Entity
@Table(name = "vendedor")
public class Vendedor {

    @Id
    @Column(name = "id_vendedor")
    private Integer idVendedor;

    @Column(name = "reputacion_promedio")
    private BigDecimal reputacionPromedio;

    @Column(name = "comisiones_acumuladas")
    private BigDecimal comisionesAcumuladas;

    /** Replica los DEFAULT del SQL (JPA enviaría NULL explícito). */
    @PrePersist
    void valoresPorDefecto() {
        if (reputacionPromedio == null) reputacionPromedio = BigDecimal.ZERO;
        if (comisionesAcumuladas == null) comisionesAcumuladas = BigDecimal.ZERO;
    }

    public Integer getIdVendedor() { return idVendedor; }
    public void setIdVendedor(Integer idVendedor) { this.idVendedor = idVendedor; }

    public BigDecimal getReputacionPromedio() { return reputacionPromedio; }
    public void setReputacionPromedio(BigDecimal reputacionPromedio) { this.reputacionPromedio = reputacionPromedio; }

    public BigDecimal getComisionesAcumuladas() { return comisionesAcumuladas; }
    public void setComisionesAcumuladas(BigDecimal comisionesAcumuladas) { this.comisionesAcumuladas = comisionesAcumuladas; }
}
