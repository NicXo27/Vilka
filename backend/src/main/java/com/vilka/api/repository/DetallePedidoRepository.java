package com.vilka.api.repository;

import com.vilka.api.model.DetallePedido;
import com.vilka.api.model.DetallePedidoId;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DetallePedidoRepository extends JpaRepository<DetallePedido, DetallePedidoId> {
}
