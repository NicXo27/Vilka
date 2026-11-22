package com.vilka.api.repository;

import com.vilka.api.model.ItemCarrito;
import com.vilka.api.model.ItemCarritoId;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ItemCarritoRepository extends JpaRepository<ItemCarrito, ItemCarritoId> {
}
