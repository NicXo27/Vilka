package com.vilka.api.controller;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

/**
 * CRUD para tablas con clave primaria simple (un Integer):
 *  GET    /api/{recurso}/{id}
 *  PUT    /api/{recurso}/{id}
 *  DELETE /api/{recurso}/{id}
 */
public abstract class SimpleCrudController<T> extends CrudController<T, Integer> {

    protected SimpleCrudController(JpaRepository<T, Integer> repo, String nombre, boolean idGenerado, String... noEditables) {
        super(repo, nombre, idGenerado, noEditables);
    }

    @GetMapping("/{id}")
    public T obtenerPorId(@PathVariable Integer id) {
        return obtener(id);
    }

    @PutMapping("/{id}")
    public T actualizarPorId(@PathVariable Integer id, @RequestBody T cambios) {
        return actualizar(id, cambios);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminarPorId(@PathVariable Integer id) {
        eliminar(id);
    }
}
