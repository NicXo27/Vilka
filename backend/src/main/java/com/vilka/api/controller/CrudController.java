package com.vilka.api.controller;

import org.springframework.beans.BeanUtils;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Lógica CRUD común a todas las tablas.
 *  GET  /api/{recurso}  -> listar
 *  POST /api/{recurso}  -> crear
 * Las rutas con la clave en la URL (GET por id, PUT y DELETE) las define cada subclase,
 * porque unas tablas tienen clave simple y otras compuesta.
 *
 * @param <T>  entidad
 * @param <ID> tipo de la clave primaria
 */
public abstract class CrudController<T, ID> {

    protected final JpaRepository<T, ID> repo;
    private final String nombre;
    private final boolean idGenerado;
    private final Set<String> noEditables;

    /**
     * @param nombre      texto para los mensajes de error ("el pedido")
     * @param idGenerado  true si la clave es SERIAL (la pone la base de datos)
     * @param noEditables campos que nunca cambian al actualizar (clave y fechas automáticas)
     */
    protected CrudController(JpaRepository<T, ID> repo, String nombre, boolean idGenerado, String... noEditables) {
        this.repo = repo;
        this.nombre = nombre;
        this.idGenerado = idGenerado;
        this.noEditables = Set.of(noEditables);
    }

    /** Clave primaria de una entidad. */
    protected abstract ID idDe(T entidad);

    /** Pone la clave en null para que la genere la base de datos (solo tablas SERIAL). */
    protected void limpiarId(T entidad) { }

    /** Campos que no se copian del body al actualizar. */
    protected Set<String> camposIgnorados(T cambios) {
        return new HashSet<>(noEditables);
    }

    @GetMapping
    public List<T> listar() {
        return repo.findAll();
    }

    @PostMapping
    public ResponseEntity<T> crear(@RequestBody T entidad) {
        if (idGenerado) {
            limpiarId(entidad);
        } else {
            ID id = idDe(entidad);
            if (id == null || tieneNulos(id)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Falta la clave primaria de " + nombre);
            }
            // Sin esta comprobación, save() actualizaría el registro existente en vez de fallar
            if (repo.existsById(id)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe " + nombre + " con esa clave primaria");
            }
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(releer(repo.saveAndFlush(entidad)));
    }

    /** Un registro por su clave, o 404 si no existe. */
    protected T obtener(ID id) {
        return repo.findById(id).orElseThrow(() -> noEncontrado());
    }

    protected T actualizar(ID id, T cambios) {
        T actual = obtener(id);
        BeanUtils.copyProperties(cambios, actual, camposIgnorados(cambios).toArray(String[]::new));
        return releer(repo.saveAndFlush(actual));
    }

    /**
     * Vuelve a leer el registro de la BD: los triggers pueden haber cambiado
     * columnas (Monto_Total, Subtotal...) que la entidad en memoria no refleja.
     */
    private T releer(T guardado) {
        return repo.findById(idDe(guardado)).orElse(guardado);
    }

    protected void eliminar(ID id) {
        if (!repo.existsById(id)) throw noEncontrado();
        repo.deleteById(id);
        repo.flush();
    }

    private ResponseStatusException noEncontrado() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró " + nombre);
    }

    /** Para claves compuestas: comprueba que ninguna parte venga vacía. */
    private boolean tieneNulos(ID id) {
        if (!(id.getClass().getPackageName().startsWith("com.vilka"))) return false;
        for (var pd : BeanUtils.getPropertyDescriptors(id.getClass())) {
            if (pd.getReadMethod() == null || pd.getName().equals("class")) continue;
            try {
                if (pd.getReadMethod().invoke(id) == null) return true;
            } catch (ReflectiveOperationException e) {
                return true;
            }
        }
        return false;
    }
}
