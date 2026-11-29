# Planeación — sitio de demostración de la BD Vikla/Vilka

Objetivo: una página web, corriendo en `localhost`, que demuestre ante el profesor que la base de datos cumple lo entregado (Entrega 1, labs de las semanas 1, 3 y 13): reglas de negocio, restricciones, vistas, roles y las 15 preguntas de negocio. Las consultas se hacen desde Spring Boot.

Documentos de referencia (fuera del repo): `Entrega1_Vikla_020-85.pdf`, `1_Lab_Libre.pdf`, `Entregable 3 proyecto final.docx.pdf`, `S3_Semana13_Lab_Libre (2).docx.pdf`.

---

## Estado

| Fase | Estado |
|---|---|
| 0. Repo y entorno | ✅ Hecha (código en el repo, `.gitignore`, Maven Wrapper; todo en GitHub) |
| 1. Base de datos local + correcciones del SQL | 🟡 Prioridades A y B hechas; solo falta C-17 |
| 2. Backend Spring Boot | ✅ Hecha (conexiones por rol, transacciones, P1–P15, BCrypt y `/api/demo` *(Sebastián)*) |
| 3. Frontend | ✅ Hecha (tienda, vendedor, gerencia, auditoría y `/demo-bd` *(Sebastián)*) |
| 4. Todo en un solo servidor localhost | ⬜ |
| 5. Pruebas y guion de demo | ⬜ |

---

## Correcciones detectadas (revisión del 2026-11-22)

Comparando los 4 entregables con el script único original (`database/Vikla_db_9_11.sql`, hoy dividido en `sql/`) y con los datos cargados en la BD `vilka`.
Prioridad: **A** = rompe una regla entregada o se nota en la demo · **B** = el profesor lo pidió en un checklist · **C** = mejora o detalle de documento.

### Esquema (DDL)

| ID | Prior. | Problema | Corrección propuesta |
|---|---|---|---|
| ✅ C-01 | A | `fk_prenda_categoria` quedó `ON DELETE SET NULL`, pero `Prenda.ID_Categoria` es `NOT NULL` y el Entregable 3 justifica **RESTRICT**. Borrar una categoría con prendas falla con un error de NOT NULL, no de FK. | Cambiar a `ON DELETE RESTRICT ON UPDATE CASCADE`. |
| ✅ C-02 | A | RN-10 (calificación 1–5): `chk_puntaje` y `chk_puntuacion` solo exigen `>= 0`. La reflexión del Entregable 3 dice que se agregó `BETWEEN 1 AND 5`, pero no está en el script. | `CHECK (Puntaje BETWEEN 1 AND 5)` y `CHECK (Puntuacion BETWEEN 1 AND 5)`. |
| ✅ C-03 | A | RN-03 (precio > 0): `chk_precio` es `>= 0` (y la reflexión dice `> 0`). | `CHECK (Precio > 0)`. |
| ✅ C-04 | A | RN-14 (descuento 1–100 %): solo `> 0`, sin tope. | `CHECK (Porcentaje_Descuento BETWEEN 1 AND 100)`. |
| ✅ C-05 | A | RN-15 (inicio ≤ fin de la oferta): no hay restricción. | `CONSTRAINT chk_oferta_fechas CHECK (Fecha_Inicio <= Fecha_Fin)`. |
| ✅ C-06 | A | RN-05 (no vender más que el stock) y RN-16 (vaciar el carrito al pagar) no están implementadas en la BD. | Trigger o función `realizar_pedido` que valide stock, descuente stock y vacíe el carrito en una transacción. Es la mejor demo de integridad. |
| ✅ C-07 | A | RN-12 (reembolso ≤ monto del pedido) y RN-11 (solo de pedidos con pago aprobado) no están implementadas. | Trigger `BEFORE INSERT` en `Reembolso`. |
| ✅ C-08 | A | RN-09 (Monto_Total = suma de subtotales) no se controla. | Trigger que recalcule `Pedido.Monto_Total` al insertar o cambiar `Detalle_Pedido`, o una vista que lo calcule. |
| ✅ C-09 | B | `Vendedor.Reputacion_Promedio` se guarda a mano y no coincide con `Calificacion_Vendedor` (ej.: vendedor 9 tiene 4.20, pero su única calificación es 3). | Trigger que la recalcule al insertar una calificación, o calcularla en una vista (P5). |
| ✅ C-10 | B | P6 (comisiones del trimestre) no se puede responder: no hay porcentaje de comisión ni comisión por venta, solo un acumulado manual. | Agregar `Pedido.Comision` (o `Vendedor.Porcentaje_Comision`) y calcular P6 desde los pedidos. |
| ✅ C-11 | B | P5 habla de "vendedores activos", pero no hay columna de estado. | Agregar `Vendedor.Activo BOOLEAN DEFAULT TRUE` o redefinir P5. |
| ✅ C-12 | B | RNF-05 (auditoría de cambios en productos y usuarios) no existe. | Tabla `Auditoria` + vista `v_auditoria` + triggers `SECURITY DEFINER` en `Usuario`, `Prenda`, `Oferta` y `Reembolso` + inmutabilidad DCL. |
| ✅ C-13 | B | Checklist sem. 3: "nombres explícitos en todos los CONSTRAINT". Las PK y UNIQUE tienen nombres automáticos (`usuario_correo_key`, `pago_id_pedido_key`, `*_pkey`…). | Nombrarlas: `pk_*`, `uq_usuario_correo`, `uq_pago_pedido`, etc. |
| ✅ C-14 | B | Checklist sem. 3: "script ejecutable desde cero con DROP IF EXISTS". No tiene DROP, y `CREATE ROLE` falla si los roles ya existen, porque son globales del servidor y no de la BD. | Separar en `01_ddl.sql`, `02_datos.sql`, `03_vistas.sql`, `04_dcl.sql` (el lab de la sem. 13 pide `dcl.sql` aparte), con `DROP ... IF EXISTS`. Agregar un `reset_db.ps1`. |
| ✅ C-15 | B | Las FK se crean dos veces: en línea en el `CREATE TABLE` y luego con DROP + ADD. Es confuso. | Declararlas una sola vez, con nombre, dentro del `CREATE TABLE`. |
| ✅ C-16 | C | El CHECK de contraseña se llama `chk_constraseña` (con errata y "ñ" en el nombre). Además valida mayúscula y número sobre el valor guardado, que según RNF-01 debería ser un hash. | Renombrar a `chk_contrasenia`. Validar la contraseña en texto plano en el backend y guardar un hash BCrypt. El CHECK solo debería validar el formato del hash (o eliminarse). |
| C-17 | C | RN-02: nada impide que un mismo usuario sea cliente y vendedor a la vez, y la regla menciona una entidad "Rol" que no existe. | Aceptar los subtipos solapados y ajustar el texto de RN-02, o agregar `Usuario.Tipo` con un CHECK. |
| ✅ C-18 | C | `Calificacion_Vendedor` se liga al `Pedido`; si el pedido es autónomo (sin vendedor) la calificación queda sin vendedor. | Trigger o CHECK que exija `Pedido.ID_Vendedor IS NOT NULL`. |
| ✅ C-19 | C | `v_reporte_ventas_categoria` calcula `AVG(pr.Precio)` después del JOIN con `Detalle_Pedido`: con más ventas por prenda, el promedio se infla (el lab de la sem. 13 lo advierte). | Calcular el promedio con una subconsulta sobre `Prenda`. |

Hecho el 2026-11-22 (marcado con ✅): CHECK de RN-03/10/14/15, FK RESTRICT y triggers para RN-05, RN-09, RN-11, RN-12 y RN-16, más la función `realizar_pedido(cliente, metodo_pago, vendedor)`, que ejecuta `vilka_app`. Cada regla se probó en psql y por la API. Ver `sql/02_constraints.sql` y `sql/05_triggers.sql`.

Notas que salieron al implementarlo:
- Los triggers solo validan los registros **nuevos**. Los datos de prueba que ya violan RN-11 (reembolsos de los pedidos 3 y 4) se arreglan con D-03.
- Al script le faltaba el `setval` de `reembolso_id_reembolso_seq`, así que el primer reembolso nuevo chocaba con el ID 1. Ya está corregido.
- `Subtotal` es `DECIMAL(10,2)` (máximo 99 999 999,99): un pedido absurdo, como 999 chaquetas, falla por desbordamiento antes de llegar a la validación de stock.
- El backend ahora vuelve a leer el registro después de guardarlo (para mostrar lo que calcularon los triggers) y traduce el error de `ON DELETE RESTRICT` (SQLSTATE 23001). `montoTotal` y `subtotal` son de solo lectura en el frontend.
- El modo simulado del frontend (`VITE_USE_MOCK=true`) no replica los triggers: para la demo hay que usar la BD real.

Unificación en `sql/` (2026-11-24):
- `sql/` es ahora la **única fuente** del SQL. Se mantuvieron `01_schema`, `03_views` y `04_seed` del compañero, con dos ajustes en el seed: el monto del pedido 1 (D-01) y el `setval` de reembolsos.
- Su seed trae cambios propios: ofertas 1 y 3 vigentes hasta diciembre, la prenda 6 en una lista de deseos sin ventas (para P9) y el texto de una notificación. Por eso `realizar_pedido` ahora aplica la oferta 1 a la prenda 1.
- Se comparó un `pg_dump` de la BD cargada con el script viejo contra uno de la BD cargada con `sql/`: la estructura es idéntica (tablas, restricciones, triggers, funciones y permisos).
- `cargar_bd.ps1` se puede ejecutar varias veces: los roles se crean solo si no existen.
- RN-01: `uq_usuario_correo_minusculas` impide dos cuentas con el mismo correo en distinta capitalización (bloqueaban el login).
- C-16: `chk_contrasenia_hash` reemplaza a `chk_constraseña` y solo admite hashes BCrypt.

Comisiones, reputación y nombres (2026-11-28: C-09, C-10, C-11, C-13, C-19):
- `Vendedor.Reputacion_Promedio` y `Comisiones_Acumuladas` las calcula siempre la BD (`trg_vendedor_calculados`); lo que se escriba a mano se reemplaza.
- Cada pedido guarda en `Porcentaje_Comision` el porcentaje que tenía el vendedor al vender: cambiarlo después no altera las ventas pasadas. Por defecto es 5 % (**supuesto, por confirmar con el equipo**).
- `v_comision_pedido` es la única definición del cálculo: solo cuentan pagos aprobados y lo reembolsado no genera comisión (**supuesto, por confirmar**). P6 se responde agrupándola por trimestre.
- `Vendedor.Activo`: un vendedor inactivo no puede asesorar ventas nuevas ni aparece en la tienda. En el seed, el vendedor 7 está inactivo.
- C-18: `trg_calificacion_validar` solo acepta calificar pedidos con vendedor y pago aprobado.
- Las 20 PK y 4 UNIQUE tienen nombre explícito (`pk_*`, `uq_*`).
- Diccionario de datos: faltan las columnas nuevas (`Vendedor.Porcentaje_Comision`, `Vendedor.Activo`, `Pedido.Porcentaje_Comision`).
- ⚠️ Después de cargar esta versión, el `00_drop.sql` anterior ya no puede borrar la BD (no conoce `v_comision_pedido`): al volver a una rama vieja hay que ejecutar antes `DROP VIEW v_comision_pedido;`.

### Datos de prueba (INSERT)

| ID | Prior. | Problema | Corrección propuesta |
|---|---|---|---|
| ✅ D-01 | A | Pedido 1: `Monto_Total = 140250`, pero su único detalle suma 38250 (viola RN-09). | Corregir el monto o agregar los detalles faltantes. |
| ✅ D-02 | A | Los 5 pedidos tienen vendedor → no hay ventas autónomas. P1 y P15 dan resultados triviales. | Agregar pedidos con `ID_Vendedor NULL`. |
| ✅ D-03 | A | Los 5 pedidos tienen reembolso total, incluso el 3 (pago Pendiente) y el 4 (pago Rechazado), lo que viola RN-11. Además el reembolso (octubre) es anterior al pedido. | Dejar 1–2 reembolsos coherentes, y poner `Fecha_Pedido` explícita en los INSERT. |
| ✅ D-04 | A | Las prendas no coinciden con su categoría ni con su imagen ("Pantalon" en Camisetas, "Camiseta" en Accesorios con imagen de cinturón, "Chaqueta" talla 32 en Pantalones…). Se nota mucho en una tienda web. | Rehacer el catálogo con nombres, categorías, tallas e imágenes coherentes. |
| ✅ D-05 | A | `Fecha_Pedido` toma la fecha de carga del script → P1 (mes), P6 (trimestre), P10 (último mes) y P11 (6 meses) no muestran nada interesante. | Fechas explícitas repartidas en varios meses. |
| ✅ D-06 | B | Faltan casos "sin relación" para las consultas de ausencia: prenda con stock 0 (P14), prenda en lista de deseos nunca comprada (P9), talla M (P2), varios colores por categoría (P8). | Ampliar el catálogo a unas 15–20 prendas y unos 10–15 pedidos. |
| ✅ D-07 | C | Hay pagos con `PSE` y `Efectivo`, pero el alcance dice que solo hay pago con tarjeta y que PSE está excluido. | Usar `Tarjeta_Credito` / `Tarjeta_Debito`. |
| ✅ D-08 | C | Las contraseñas de prueba (`2a12$eImi…`) son un hash BCrypt incompleto (le falta el `$` inicial) y todos los usuarios tienen la misma. | Generar hashes BCrypt reales de una contraseña de prueba conocida, para poder hacer login en la demo. |
| ✅ D-09 | C | La oferta 4 (15–20 oct) se aplicó a un pedido de noviembre: la oferta ya había vencido. | Coherente con las fechas de D-05. |

Datos de prueba rehechos (2026-11-24, `sql/04_seed.sql`):
- 18 usuarios (8 clientes; el 18 sin compras), 16 prendas coherentes con su categoría e imagen (3 agotadas), 13 pedidos entre el 12-oct y el 23-nov de 2026 (4 autónomos), pagos solo con tarjeta (1 pendiente y 1 rechazado) y 5 reembolsos válidos.
- Calificaciones solo en pedidos con vendedor y pago aprobado. `Reputacion_Promedio` coincide con ellas (los datos de C-09 están bien, falta el trigger).
- Validado con consultas: todas las tablas tienen 5 filas o más, y ningún dato viola RN-09, RN-11, RN-12 ni la coherencia de fechas. P1–P15 dan resultados con sentido.
- ⚠️ Límite para P11 ("sin ventas en 6 meses"): `chk_fecha_registro` exige registros posteriores al 2026-10-01, así que no puede haber ventas de hace más de 2 meses. P11 hoy devuelve las prendas que nunca se vendieron. Para mostrarla bien habría que adelantar esa fecha de apertura (decisión del equipo).
- D-08 (hashes BCrypt reales) queda para cuando se haga el login.

### Permisos (DCL) frente a la app web

| ID | Prior. | Problema | Corrección propuesta |
|---|---|---|---|
| ✅ P-01 | A | El backend se conecta como `postgres` (superusuario): los roles nunca se usan en la demo. | Que la tienda use `vilka_app`, los reportes `vilka_reportes` y el panel de inventario `vilka_inventario` (varios *datasources* o perfiles). |
| ✅ P-02 | A | `vilka_app` no tiene SELECT en `Vendedor`, pero RF-05 pide mostrar la reputación del vendedor al cliente. | Vista `v_vendedor_publico` (nombre + reputación, sin comisiones) con GRANT a `vilka_app`. |
| ✅ P-03 | B | No hay rol para el panel del vendedor (objetivo 5 de la Entrega 1) ni para el administrador (CRUD completo). | Crear `vilka_vendedor` (sus ofertas y sus ventas asesoradas) y `vilka_admin` (gestión), o documentar que el admin usa el dueño de la BD. |
| ✅ P-04 | B | `vilka_reportes` solo ve 3 vistas: no alcanza para P1–P15. | Crear vistas o funciones para las preguntas y darle GRANT a `rol_lectura`. |

Permisos (2026-11-24):
- El backend ya no usa `postgres`: `DataSourceConfig` abre una conexión por rol y `GET /api/conexiones` muestra cuál usa cada parte (ninguna es superusuario).
- Nuevo rol `vilka_admin` (parte de P-03): lee y modifica las 19 tablas, pero no es dueño de ellas. No puede borrar tablas ni desactivar triggers, y las reglas de negocio se le aplican igual que a la tienda (comprobado con `SET ROLE`).
- Nueva vista `v_vendedor_publico` (P-02), con GRANT a `vilka_app` y `rol_lectura`. También se le dio `v_prendas_disponibles` a `rol_lectura`, porque `/api/reportes/prendas-disponibles` ahora corre con `vilka_reportes` (la vista no tiene datos sensibles).
- Nuevos endpoints de la tienda con `vilka_app`: `GET /api/tienda/catalogo`, `GET /api/tienda/vendedores` y `POST /api/tienda/pedidos`, que llama a `realizar_pedido` y solo acepta tarjeta.
- Un permiso denegado (SQLSTATE 42501) ahora responde 403, y una ruta inexistente 404 (antes, 500).

### Documentos

| ID | Prior. | Problema |
|---|---|---|
| X-01 | C | El nombre del proyecto aparece como "Vikla" en los entregables y como "Vilka" en el repo. Hay que unificarlo. |
| X-02 | C | RF-10 (chat en vivo, prioridad Alta) contradice el alcance, que excluye el chat en tiempo real. |
| X-03 | C | El diccionario (Entregable 3) dice `Subtotal CHECK > 0`, pero el script tiene `>= 0`. Revisar que el diccionario y el DDL coincidan después de las correcciones. |
| X-04 | C | En el Entregable 3, el código de Sergio aparece como 2022202016 (en los demás es 20222020146). |

---

## Fases

### Fase 1 — Base de datos (correcciones)
1. ✅ Scripts unificados en `sql/` (2026-11-24), sobre la división que subió Dalonxon: `00_drop`, `01_schema`, `02_constraints`, `03_views`, `04_seed`, `05_triggers`, `06_dcl` y `cargar_bd.ps1` (C-14, C-15). Se retiró `database/Vikla_db_9_11.sql`.
2. Aplicar las correcciones de esquema C-01 a C-05, C-13 y C-16.
3. Triggers y funciones: `realizar_pedido` (C-06), validación de reembolso (C-07), monto total (C-08), reputación (C-09), auditoría (C-12).
4. Rehacer los datos de prueba (D-01 a D-09) pensando en que P1–P15 den resultados interesantes.
5. ✅ Vistas para P1–P15 en `07_consultas.sql` (P-04, C-19). ✅ La vista pública de vendedor (P-02) ya está.
6. Ajustar el DCL: ✅ P-02, `vilka_admin` y `vilka_vendedor` con RLS en `08_panel_vendedor.sql` (P-03).

### Fase 2 — Backend Spring Boot
- ✅ Una conexión por rol (P-01): `vilka_admin` (CRUD), `vilka_app` (`/api/tienda`) y `vilka_reportes` (`/api/reportes`). ✅ `vilka_vendedor` (`/api/panel-vendedor`). ✅ `vilka_inventario` (`/api/inventario`).
- Endpoint transaccional "realizar pedido", que llame a la función de la BD (C-06).
- ✅ Endpoints `/api/consultas` y `/api/consultas/{1..15}` que devuelvan el resultado **y** el texto SQL.
- ✅ Endpoints de demostración `/api/demo/pruebas`, `/api/demo/ejecutar/{id}` y `/api/demo/ejecutar-todas`: violar CHECK, UNIQUE, FK, triggers, DCL y RLS con `ROLLBACK` automático y mostrar el error real de PostgreSQL.
- ✅ Login con contraseña hasheada (BCrypt con `pgcrypto`), sesión en el servidor y permisos por rol en la API (C-16, D-08).

### Fase 3 — Frontend (3 módulos de la Entrega 1 + demo)
- **Tienda (cliente):** catálogo con filtros (RF-07), detalle con reseñas y reputación del vendedor (RF-05), carrito, checkout, lista de deseos, mis pedidos, reembolso y notificaciones.
- **Panel vendedor:** sus ofertas (RF-09) y sus ventas asesoradas.
- **Panel administración:** el CRUD actual de las 19 tablas y los reportes.
- **Demostración BD:** P1–P15 con su SQL, las 4 vistas, pruebas de restricciones, pruebas de roles y registro de auditoría.

### Fase 4 — Todo desde localhost
- Compilar el frontend dentro de `backend/src/main/resources/static` → un solo servidor en `http://localhost:8080`.
- `iniciar.ps1` (reset de la BD opcional y arranque del servidor). Las claves van en variables de entorno, no en el repo.

### Fase 5 — Pruebas y guion
- Recorrer cada RN y cada P1–P15 en la web contra la BD real.
- Guion de presentación paso a paso y README actualizado.
