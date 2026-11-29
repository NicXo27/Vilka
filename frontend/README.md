# Vilka · Interfaz React

Panel web para administrar la base de datos **Vilka** (scripts de `../sql/`) a través de una API REST hecha con **Spring Boot**.

- Listado, búsqueda, ordenamiento, creación, edición y eliminación de las 19 tablas.
- Formularios generados desde el esquema: listas desplegables para las llaves foráneas, validación de los `CHECK` (precio ≥ 0, stock ≥ 0, contraseña con mayúscula y número, etc.).
- Pestaña **Reportes** con las 4 vistas SQL (`v_reporte_ventas_categoria`, `v_detalle_pedidos_cliente`, `v_prendas_disponibles`, `v_cliente_seguridad`).
- **Modo simulado**: funciona sin backend, con los mismos datos de los `INSERT`, para probar o presentar.

## Cómo ejecutarla

Requisitos: Node.js 18 o superior.

```bash
npm install
npm run dev
```

Abre http://localhost:5173

### Conectarla a Spring Boot

1. En `.env` cambia `VITE_USE_MOCK=true` por `VITE_USE_MOCK=false`.
2. Arranca Spring Boot en el puerto **8080**.
3. Reinicia `npm run dev`.

Vite redirige todo lo que empieza por `/api` a `http://localhost:8080` (ver `vite.config.js`), así que **no hace falta configurar CORS** en desarrollo.

## Estructura

```
src/
  schema.js          <- descripción de todas las tablas y vistas (lo más importante)
  api.js             <- llamadas HTTP a Spring Boot
  data/seed.js       <- datos de prueba (los INSERT del SQL)
  data/mockDb.js     <- base de datos simulada en el navegador
  components/        <- formulario, modal, notificaciones
  pages/             <- inicio, página genérica de tabla, reportes
```

Si agregas o cambias una columna en la base de datos, solo tienes que editar `src/schema.js`.

---

## Contrato de la API (lo que debe implementar Spring Boot)

### Formato JSON

Los campos van en **camelCase** (como Jackson serializa los atributos Java) y las llaves foráneas van **como ID plano**, no como objeto anidado. Ejemplo de `Prenda`:

```json
{
  "idPrenda": 1,
  "idCategoria": 1,
  "nombre": "Pantalon",
  "talla": "M",
  "color": "Negro",
  "precio": 45000.00,
  "stock": 20,
  "urlImagen": "https://tienda.com/img/camisa-negra.jpg"
}
```

Por eso se recomienda usar **DTOs** (o `@JsonProperty`/`@JsonIgnore` en la entidad) en lugar de devolver entidades JPA con relaciones `@ManyToOne` anidadas.

Fechas: `DATE` como `"2026-10-01"`, `TIMESTAMP` como `"2026-10-18T14:30:00"` (el formato por defecto de `LocalDate`/`LocalDateTime`).

### Endpoints CRUD

Para cada recurso:

| Método | Ruta | Uso | Respuesta |
|---|---|---|---|
| GET | `/api/{recurso}` | Listar todos | `200` + arreglo JSON |
| GET | `/api/{recurso}/{id}` | Consultar uno por su clave | `200` + el registro, `404` si no existe |
| POST | `/api/{recurso}` | Crear (sin el ID si es SERIAL) | `201` + el registro creado |
| PUT | `/api/{recurso}/{id}` | Actualizar (sin la PK en el body) | `200` + el registro |
| DELETE | `/api/{recurso}/{id}` | Eliminar | `204` |

| Tabla | `{recurso}` | Clave en la URL |
|---|---|---|
| Usuario | `usuarios` | `/{idUsuario}` |
| Cliente | `clientes` | `/{idCliente}` |
| Vendedor | `vendedores` | `/{idVendedor}` |
| Administrador | `administradores` | `/{idAdministrador}` |
| Notificacion | `notificaciones` | `/{idNotificacion}` |
| Categoria | `categorias` | `/{idCategoria}` |
| Prenda | `prendas` | `/{idPrenda}` |
| Oferta | `ofertas` | `/{idOferta}` |
| Oferta_Prenda | `ofertas-prendas` | `/{idOferta}/{idPrenda}` (solo GET, POST, DELETE) |
| Carrito | `carritos` | `/{idCarrito}` |
| Item_Carrito | `items-carrito` | `/{idCarrito}/{idItemCarrito}` |
| Lista_Deseos | `listas-deseos` | `/{idLista}` |
| Lista_Deseos_Prenda | `listas-deseos-prendas` | `/{idLista}/{idPrenda}` (solo GET, POST, DELETE) |
| Resenia | `resenias` | `/{idResenia}` |
| Pedido | `pedidos` | `/{idPedido}` |
| Detalle_Pedido | `detalles-pedido` | `/{idPedido}/{idDetalle}` |
| Calificacion_Vendedor | `calificaciones-vendedor` | `/{idCalificacion}` |
| Pago | `pagos` | `/{idPago}` |
| Reembolso | `reembolsos` | `/{idReembolso}` |

Para `clientes`, `vendedores` y `administradores` el POST **sí incluye** el ID (es el `idUsuario` del usuario existente).

En `usuarios`, al editar, si el body **no trae** `contrasenia` se debe conservar la actual.

### Vistas (solo GET)

| Vista SQL | Ruta | Campos |
|---|---|---|
| `v_reporte_ventas_categoria` | `/api/reportes/ventas-categoria` | `categoria, totalPrendasCatalogo, unidadesVendidas, ingresosTotales, precioPromedioPrenda` |
| `v_detalle_pedidos_cliente` | `/api/reportes/detalle-pedidos` | `idPedido, clienteNombre, producto, talla, color, cantidad, subtotal, fechaPedido` |
| `v_prendas_disponibles` | `/api/reportes/prendas-disponibles` | `idPrenda, idCategoria, nombre, talla, color, precio, stock` |
| `v_cliente_seguridad` | `/api/reportes/clientes` | `idCliente, clienteNombre, direccionEnvio` |

### Errores

Si la base de datos rechaza algo (FK, UNIQUE, CHECK…), responde con un código 4xx y un JSON con `message`; la interfaz lo muestra tal cual:

```json
{ "message": "No se puede eliminar el pedido: tiene un pago asociado" }
```

En Spring Boot se puede hacer con un `@RestControllerAdvice` que capture `DataIntegrityViolationException` y devuelva `409` con `message`. También conviene poner `server.error.include-message=always` en `application.properties`.

### Ejemplo mínimo de controlador

```java
@RestController
@RequestMapping("/api/prendas")
@RequiredArgsConstructor
public class PrendaController {
    private final PrendaRepository repo;

    @GetMapping
    public List<Prenda> listar() { return repo.findAll(); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Prenda crear(@RequestBody Prenda p) { p.setIdPrenda(null); return repo.save(p); }

    @PutMapping("/{id}")
    public Prenda actualizar(@PathVariable Integer id, @RequestBody Prenda p) {
        if (!repo.existsById(id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        p.setIdPrenda(id);
        return repo.save(p);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Integer id) { repo.deleteById(id); }
}
```

Con la entidad mapeando la FK como columna simple:

```java
@Entity @Table(name = "prenda") @Data
public class Prenda {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_prenda") private Integer idPrenda;
    @Column(name = "id_categoria") private Integer idCategoria;
    private String nombre;
    private String talla;
    private String color;
    private BigDecimal precio;
    private Integer stock;
    @Column(name = "url_imagen") private String urlImagen;
}
```

Para las tablas con clave compuesta (`Item_Carrito`, `Detalle_Pedido`, `Oferta_Prenda`, `Lista_Deseos_Prenda`) usa `@IdClass` o `@EmbeddedId`.

### Si sirves el frontend desde otro origen (sin el proxy de Vite)

Pon `VITE_API_URL=http://localhost:8080/api` en `.env` y habilita CORS en Spring Boot:

```java
@Configuration
public class CorsConfig implements WebMvcConfigurer {
    @Override public void addCorsMappings(CorsRegistry r) {
        r.addMapping("/api/**").allowedOrigins("http://localhost:5173")
         .allowedMethods("GET", "POST", "PUT", "DELETE");
    }
}
```
