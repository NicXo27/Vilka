package com.vilka.api.repository;

import com.vilka.api.model.OfertaPrenda;
import com.vilka.api.model.OfertaPrendaId;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OfertaPrendaRepository extends JpaRepository<OfertaPrenda, OfertaPrendaId> {
}
