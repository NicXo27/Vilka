package com.vilka.api.repository;

import com.vilka.api.model.ListaDeseosPrenda;
import com.vilka.api.model.ListaDeseosPrendaId;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ListaDeseosPrendaRepository extends JpaRepository<ListaDeseosPrenda, ListaDeseosPrendaId> {
}
