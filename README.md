# 🛍️ Vilka — Marketplace de Ropa

Vilka es un marketplace de moda en el que los **clientes** compran por su cuenta o con la asesoría de un **vendedor**, que gestiona sus ofertas y consulta sus comisiones. Los **administradores** manejan inventario, reportes, auditoría y los datos de las 19 entidades.

Proyecto final de **Bases de Datos**. El sitio web demuestra en entorno local (`localhost`) el funcionamiento integral de una base de datos **PostgreSQL** (restricciones, vistas, triggers, funciones transaccionales y roles DCL), conectada a una API REST en **Spring Boot** y una interfaz web en **React**.

| Capa | Tecnología | Puerto / Ubicación |
| :--- | :--- | :--- |
| **Base de datos** | PostgreSQL 18 | `localhost:5432` (BD: `vilka`) |
| **Backend** | Spring Boot 3.5 (Java 17+, JPA) | `http://localhost:8080` |
| **Frontend** | React + Vite | `http://localhost:5173` |

---

## 👥 Integrantes

- Sergio Porras Rodriguez
- Julian Felipe Donoso Hurtado
- Sebastian Charry Corredor
- Nicolas Velez Flor

---

## 📊 Planeación y Estado del Proyecto

**Avance general:** `23 completadas` · `0 en curso` · `0 pendientes`

| Módulo | Completadas | En curso | Pendientes |
| :--- | :---: | :---: | :---: |
| **Tienda (cliente)** | 10 | 0 | 0 |
| **Panel del vendedor** | 4 | 0 | 0 |
| **Panel de gerencia** | 5 | 0 | 0 |
| **Acceso y roles** | 4 | 0 | 0 |

### 1. Tienda (Cliente)

| Estado | Funcionalidad | Detalle / Responsable |
| :---: | :--- | :--- |
| ✅ | **Vitrina con filtros** | Categoría, talla, disponibles y oferta |
| ✅ | **Agregar al carrito** | Operativo desde tienda y detalle |
| ✅ | **Detalle de producto** | Incluye reseñas y reputación del vendedor *(Juli, PR #2)* |
| ✅ | **Lista de deseos** | Se agrega desde el detalle; página propia para comprar o quitar |
| ✅ | **Página del carrito y pago** | Compra autónoma o con asesor, pago con tarjeta |
| ✅ | **Mis pedidos** | Historial y estado de compras del cliente |
| ✅ | **Pedir reembolso** | Solicitud sobre pedidos elegibles |
| ✅ | **Calificar al vendedor** | Puntuación tras compra asesorada |
| ✅ | **Notificaciones** | Bandeja de avisos al usuario |
| ✅ | **Mi perfil** | Consulta y edición de datos del cliente |

### 2. Panel del Vendedor

| Estado | Funcionalidad | Detalle / Responsable |
| :---: | :--- | :--- |
| ✅ | **Ventas asesoradas y comisiones** | Consulta de pedidos gestionados y ganancias |
| ✅ | **Gestión de ofertas** | Crear y administrar descuentos vigentes |
| ✅ | **Reputación y calificaciones** | Visualización de promedio y reseñas recibidas |
| ✅ | **Rol `vilka_vendedor` y endpoints** | Permisos DCL en BD y rutas dedicadas en API |

### 3. Panel de Gerencia

| Estado | Funcionalidad | Detalle / Responsable |
| :---: | :--- | :--- |
| ✅ | **CRUD de las 19 tablas** | Administración completa de entidades |
| ✅ | **Reportes con las 4 vistas** | Consultas sobre vistas SQL |
| ✅ | **Inventario con `vilka_inventario`** | Control de stock usando su rol específico |
| ✅ | **Reportes analíticos adicionales** | Preguntas P1–P15 con su SQL: más vendidos, vendedor más solicitado y % asesoradas vs. autónomas |
| ✅ | **Registro de auditoría** | Historial de cambios sobre tablas críticas *(Sebastián)* |

### 4. Acceso y Roles

| Estado | Funcionalidad | Detalle / Responsable |
| :---: | :--- | :--- |
| ✅ | **Login y registro por rol** | Autenticación por tipo de usuario *(Dalonxon, PR #1)* |
| ✅ | **Conexión por rol en Backend** | Pools separados por rol de PostgreSQL |
| ✅ | **Protección de módulos por rol** | Restringir vistas según rol *(Julian, PR #4)* |
| ✅ | **Contraseñas con BCrypt** | Hash con `pgcrypto`, sesión en el servidor y permisos por rol en la API |

---

## 📁 Estructura del Proyecto

```text
Vilka/
├── sql/                     # Scripts de la base de datos, en orden de ejecución
│   ├── 00_drop.sql          # Borra vistas, tablas y funciones (para recargar desde cero)
│   ├── 01_schema.sql        # Tablas, PK y FK con ON DELETE / ON UPDATE
│   ├── 02_constraints.sql   # Restricciones CHECK (reglas de negocio)
│   ├── 03_views.sql         # Vistas de simplificación, reporte, actualizable y seguridad
│   ├── 04_seed.sql          # Datos de prueba
│   ├── 05_triggers.sql      # Triggers de reglas de negocio y función realizar_pedido()
│   ├── 06_dcl.sql           # Roles, usuarios y permisos mínimos
│   ├── 07_consultas.sql     # Vistas de las preguntas P1–P15 y su permiso de lectura
│   ├── 08_panel_vendedor.sql # Rol vilka_vendedor y seguridad a nivel de fila (RLS)
│   └── cargar_bd.ps1        # Crea la base si no existe y ejecuta todo lo anterior
├── docs/                    # Diagrama entidad-relación
├── backend/                 # API REST en Spring Boot 3.5 (Java 17+, JPA, PostgreSQL)
└── frontend/                # Interfaz web en React + Vite
```

---

## 🗂️ Diagrama ER

20 tablas: 19 entidades del dominio y la tabla de auditoría.

![Diagrama entidad-relación de Vilka](docs/diagrama_er.png)

---

## ⚙️ Requisitos

- **PostgreSQL:** versión 18 (o compatible).
- **Java:** JDK 17 o superior.
- **Node.js:** versión 18 o superior.
- **Maven:** **no** es necesario instalarlo; el backend incluye el Maven Wrapper (`mvnw` / `mvnw.cmd`).

---

## 🚀 Cómo ejecutarlo

### 0. Clonar el repositorio

```powershell
git clone https://github.com/NicXo27/Vilka.git
cd Vilka
```

### 1. Base de datos

Desde la raíz del repositorio en PowerShell, asignando tu contraseña de `postgres` en `PGPASSWORD`:

```powershell
$env:PGPASSWORD = "tu_clave_de_postgres"
.\sql\cargar_bd.ps1
```

- Crea la base `vilka` si no existe y ejecuta los scripts `00` a `08` en una sola transacción (si algo falla, la base permanece intacta).
- Puedes ejecutarlo las veces que necesites para restaurar los datos de prueba.
- Si `psql` no está en el `PATH`, el script lo busca automáticamente en `C:\Program Files\PostgreSQL\*\bin`.
- **Alternativa sin PowerShell (pgAdmin):** ejecuta los archivos `sql/00_drop.sql` a `sql/08_panel_vendedor.sql` en orden sobre la base `vilka`.

### 2. Backend (puerto 8080)

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

El backend **no utiliza el superusuario `postgres`**: abre una conexión independiente por cada rol definido en `sql/06_dcl.sql`, restringiendo cada módulo de la API a los permisos de su rol:

| Parte de la API | Rol de PostgreSQL | Permisos y alcance |
| :--- | :--- | :--- |
| `/api/{tabla}` *(administración)* | `vilka_admin` | Lee y modifica datos de todas las tablas. No puede borrar tablas, desactivar triggers ni alterar permisos |
| `/api/tienda/...` *(tienda)* | `vilka_app` | Operaciones mínimas de cliente: catálogo, vista pública de vendedores y `realizar_pedido()` |
| `/api/reportes/...` y `/api/consultas/...` *(reportes)* | `vilka_reportes` | Solo lectura sobre vistas; sin acceso a tablas base |
| `/api/inventario/...` *(inventario)* | `vilka_inventario` | Prendas, stock y categorías; sin acceso a clientes, pedidos ni pagos |
| `/api/panel-vendedor/...` *(vendedor)* | `vilka_vendedor` | Solo sus ventas, calificaciones y ofertas, con seguridad a nivel de fila (RLS) |

- **Acceso a la API:** la vitrina y la ficha de producto son públicas; el resto exige iniciar sesión con el rol que corresponde (`AccesoInterceptor`). Las cuentas de prueba y su contraseña están en `sql/04_seed.sql`.
- **Verificación de conexiones:** con sesión de administrador, consulta `GET /api/conexiones` para comprobar con qué rol entra cada pool.
- **Configuración de la conexión:** está en `backend/src/main/resources/application.properties` y, con las claves de ejemplo, funciona sin cambios.
- **Variables de entorno opcionales:** si cambias las claves por defecto de `06_dcl.sql`, pásalas mediante `DB_ADMIN_PASSWORD`, `DB_APP_PASSWORD`, `DB_REPORTES_PASSWORD`, `DB_VENDEDOR_PASSWORD` y `DB_INVENTARIO_PASSWORD`. Para cambiar la ruta de conexión usa `DB_URL` (por defecto `jdbc:postgresql://localhost:5432/vilka`).

### 3. Frontend (puerto 5173)

```powershell
cd frontend
npm install
npm run dev
```

- Abre `http://localhost:5173` en el navegador.
- Para conectarte a la API real de Spring Boot en lugar de los datos simulados, configura `VITE_USE_MOCK=false` en `frontend/.env`.
- Consulta los detalles de endpoints, formatos JSON y manejo de errores en [frontend/README.md](frontend/README.md).

---

## ✅ Requerimientos funcionales (R5)

| # | Funcionalidad | Qué hace | Endpoint | Tablas |
| :---: | :--- | :--- | :--- | :--- |
| 1 | **Registro transaccional e inicio de sesión** | Crea al cliente con su carrito y lista de deseos en una sola transacción; la contraseña se guarda con BCrypt y la sesión identifica el rol. | `POST /api/auth/registro`, `POST /api/auth/login` | Modifica `Usuario`, `Cliente`, `Carrito`, `Lista_Deseos` y `Auditoria`. Consulta `Administrador`, `Vendedor` y `Cliente` |
| 2 | **Confirmar compra (caso de uso principal)** | `realizar_pedido()` convierte el carrito en un pedido pagado: aplica la mejor oferta vigente, descuenta stock, registra el pago, vacía el carrito, acumula la comisión y notifica. Si algo falla, se revierte todo. | `POST /api/tienda/pedidos` | Modifica `Pedido`, `Detalle_Pedido`, `Pago`, `Prenda`, `Item_Carrito`, `Vendedor`, `Notificacion` y `Auditoria`. Consulta `Carrito`, `Oferta` y `Oferta_Prenda` |
| 3 | **Solicitar reembolso** | Exige pago aprobado (RN-11) y un monto que no supere lo pagado (RN-12); recalcula la comisión del vendedor. | `POST /api/tienda/pedidos/{idPedido}/reembolso` | Modifica `Reembolso`, `Vendedor` y `Auditoria`. Consulta `Pedido` y `Pago` |
| 4 | **Calificar la asesoría** | Solo en pedidos propios, asesorados y pagados; recalcula la reputación del vendedor. | `POST /api/tienda/pedidos/{idPedido}/calificacion` | Modifica `Calificacion_Vendedor` y `Vendedor`. Consulta `Pedido` y `Pago` |
| 5 | **Gestionar ofertas del vendedor** | Crea, edita o elimina una oferta con sus prendas en una transacción, protegida con RLS. | `POST`, `PUT` y `DELETE` en `/api/panel-vendedor/{idVendedor}/ofertas` | Modifica `Oferta`, `Oferta_Prenda` y `Auditoria`. Consulta `Vendedor` y `Detalle_Pedido` |
| 6 | **Ajustar inventario** | Suma o resta unidades sin dejar el stock negativo, y el cambio queda en la auditoría. | `POST /api/inventario/prendas/{idPrenda}/ajuste` | Modifica `Prenda` y `Auditoria` |
| 7 | **Analítica P1–P15** | Responde las 15 preguntas de negocio con vistas y subconsultas, con un rol que no lee tablas base. | `GET /api/consultas/{numero}` | Solo consulta: vistas `v_p01_*` a `v_p15_*` sobre `Pedido`, `Detalle_Pedido`, `Pago`, `Prenda`, `Categoria`, `Vendedor`, `Usuario`, `Resenia`, `Reembolso`, `Calificacion_Vendedor` y `Lista_Deseos_Prenda` |

### Demostración de la compra que falla a mitad de camino

1. Como cliente, agrega dos prendas al carrito (2 unidades de cada una) y deja abierta la página del carrito.
2. En otro navegador o ventana de incógnito, como administrador, baja a 1 el stock de la segunda prenda en **Inventario**.
3. Sin recargar, el cliente paga. La primera línea se procesa, la segunda incumple RN-05 y la interfaz muestra el error de la API (409).
4. En pgAdmin se comprueba que no quedaron pedido, detalle, pago ni notificación, y que el stock y el carrito siguen igual.

---

## 🔌 Endpoints

Prefijo: `http://localhost:8080`. La vitrina (`catalogo`, `productos`, `ficha`, `vendedores`) y `/api/auth` son públicos; el resto exige sesión con el rol del módulo (401 sin sesión, 403 con otro rol).

### 1. Autenticación y Sesión (/api/auth)

| Método | URL | Descripción |
| :--- | :--- | :--- |
| POST | `/api/auth/login` | Valida correo y contraseña (BCrypt), identifica el rol y abre sesión en servidor. |
| POST | `/api/auth/registro` | Registra un nuevo cliente con su carrito activo y su lista de deseos en una transacción (201). |
| GET | `/api/auth/sesion` | Retorna el usuario autenticado en la sesión actual, o 204 si no hay sesión. |
| POST | `/api/auth/logout` | Cierra la sesión activa del usuario en el servidor. |

### 2. Tienda, Carrito, Pedidos y Cuenta del Cliente (/api/tienda — rol vilka_app)

| Método | URL | Descripción |
| :--- | :--- | :--- |
| GET | `/api/tienda/catalogo` | Lista las prendas con stock (vista v_prendas_disponibles). Público. |
| GET | `/api/tienda/productos` | Lista todas las prendas con categoría, disponibilidad, mejor oferta vigente y reseñas; la interfaz aplica los filtros. Público. |
| GET | `/api/tienda/ficha` | Retorna los datos públicos para armar la ficha: prendas, categorías, ofertas, reseñas y reputación de vendedores. Público. |
| GET | `/api/tienda/vendedores` | Lista los vendedores activos disponibles para asesoría, sin comisiones. Público. |
| POST | `/api/tienda/carrito/items` | Agrega una prenda al carrito del cliente validando disponibilidad de stock. |
| GET | `/api/tienda/carrito/{idCliente}` | Consulta el resumen del carrito activo del cliente. |
| GET | `/api/tienda/carrito/{idCliente}/detalle` | Retorna los ítems del carrito con precios, ofertas vigentes y totales calculados. |
| PUT | `/api/tienda/carrito/{idCliente}/items/{idItem}` | Actualiza la cantidad de un ítem dentro del carrito del cliente. |
| DELETE | `/api/tienda/carrito/{idCliente}/items/{idItem}` | Elimina un ítem específico del carrito del cliente. |
| POST | `/api/tienda/pedidos` | Ejecuta la función transaccional realizar_pedido() para comprar el carrito (autónoma o asesorada). Si falla, no queda nada a medias (409). |
| GET | `/api/tienda/clientes/{idCliente}/pedidos` | Consulta el historial de pedidos, detalles, pagos y reembolsos de un cliente. |
| POST | `/api/tienda/pedidos/{idPedido}/reembolso` | Registra el reembolso total o parcial de un pedido propio; la BD valida pago aprobado y monto. |
| POST | `/api/tienda/pedidos/{idPedido}/calificacion` | Registra la calificación (1–5) y el comentario de asesoría de un pedido propio, asesorado y pagado. |
| POST | `/api/tienda/resenias` | Publica una nueva reseña y puntuación (1–5) sobre una prenda. |
| GET | `/api/tienda/deseos/{idCliente}` | Lista los IDs de las prendas guardadas en la lista de deseos del cliente. |
| PUT | `/api/tienda/deseos/{idCliente}/{idPrenda}` | Agrega una prenda a la lista de deseos del cliente (sin duplicados). |
| DELETE | `/api/tienda/deseos/{idCliente}/{idPrenda}` | Retira una prenda de la lista de deseos del cliente. |
| GET | `/api/tienda/perfil` | Consulta los datos de perfil y dirección de envío del usuario autenticado. |
| PUT | `/api/tienda/perfil` | Actualiza nombre, teléfono y dirección de envío del cliente autenticado. |
| PUT | `/api/tienda/perfil/contrasenia` | Cambia la contraseña: exige la actual y guarda el hash BCrypt de la nueva. |
| GET | `/api/tienda/notificaciones` | Lista las notificaciones recibidas por el usuario autenticado. |
| PUT | `/api/tienda/notificaciones/{idNotificacion}` | Marca una notificación específica como leída o no leída. |
| PUT | `/api/tienda/notificaciones` | Marca todas las notificaciones del usuario como leídas. |

### 3. Panel del Vendedor (/api/panel-vendedor/{idVendedor} — rol vilka_vendedor)

| Método | URL | Descripción |
| :--- | :--- | :--- |
| GET | `/api/panel-vendedor/{idVendedor}/resumen` | Retorna reputación promedio, comisiones acumuladas y métricas generales del vendedor. |
| GET | `/api/panel-vendedor/{idVendedor}/ventas` | Lista los pedidos asesorados y comisiones generadas por el vendedor. |
| GET | `/api/panel-vendedor/{idVendedor}/calificaciones` | Lista las calificaciones y comentarios de asesoría recibidos por el vendedor. |
| GET | `/api/panel-vendedor/{idVendedor}/prendas` | Consulta las prendas del catálogo disponibles para vincular a ofertas. |
| GET | `/api/panel-vendedor/{idVendedor}/ofertas` | Lista las ofertas creadas por el vendedor junto con sus prendas asociadas. |
| POST | `/api/panel-vendedor/{idVendedor}/ofertas` | Crea una nueva oferta promocional y la asocia a prendas del catálogo. |
| PUT | `/api/panel-vendedor/{idVendedor}/ofertas/{idOferta}` | Actualiza fechas, descuento o prendas de una oferta propia (requiere vendedor activo). |
| DELETE | `/api/panel-vendedor/{idVendedor}/ofertas/{idOferta}` | Elimina una oferta propia que no se haya usado en ninguna venta (requiere vendedor activo). |

### 4. Gestión de Inventario (/api/inventario — rol vilka_inventario)

| Método | URL | Descripción |
| :--- | :--- | :--- |
| GET | `/api/inventario/prendas` | Lista todas las prendas con su nivel actual de stock y categoría. |
| POST | `/api/inventario/prendas` | Registra una nueva prenda en el catálogo. |
| PUT | `/api/inventario/prendas/{idPrenda}` | Actualiza nombre, precio e imagen de una prenda; el stock solo cambia con un ajuste. |
| POST | `/api/inventario/prendas/{idPrenda}/ajuste` | Aplica un ajuste controlado de inventario (entrada o salida de unidades). |
| GET | `/api/inventario/categorias` | Lista las categorías disponibles para clasificar prendas. |
| POST | `/api/inventario/categorias` | Crea una nueva categoría en el catálogo. |

### 5. Reportes (Vistas SQL) y Consultas Analíticas P1–P15 (rol vilka_reportes)

| Método | URL | Descripción |
| :--- | :--- | :--- |
| GET | `/api/reportes/ventas-categoria` | Consulta la vista v_reporte_ventas_categoria (ingresos y unidades por categoría). |
| GET | `/api/reportes/detalle-pedidos` | Consulta la vista v_detalle_pedidos_cliente (historial consolidado con JOINs). |
| GET | `/api/reportes/prendas-disponibles` | Consulta la vista v_prendas_disponibles (prendas activas con stock > 0). |
| GET | `/api/reportes/clientes` | Consulta la vista v_cliente_seguridad (nombre y dirección, sin correo, teléfono ni contraseña). |
| GET | `/api/consultas` | Retorna el catálogo descriptivo de las 15 preguntas analíticas de negocio (P1–P15). |
| GET | `/api/consultas/{numero}` | Ejecuta la consulta analítica correspondiente al número indicado (1 a 15, incluyendo subconsultas y agregaciones). |

### 6. Auditoría, Verificación de Roles y Pruebas de Integridad

| Método | URL | Descripción |
| :--- | :--- | :--- |
| GET | `/api/auditoria` | Lista hasta 200 registros de auditoría con vilka_reportes (vista v_auditoria); filtros opcionales: tabla, operacion y rol. |
| DELETE | `/api/auditoria/{id}` | Intenta eliminar un registro para demostrar la inmutabilidad: PostgreSQL lo rechaza siempre (42501 -> 403). |
| GET | `/api/conexiones` | Muestra el rol activo de PostgreSQL en cada uno de los 5 pools de conexión del backend. |
| GET | `/api/demo/pruebas` | Lista las 16 pruebas de CHECK/UNIQUE, llaves foráneas, triggers y DCL/RLS. |
| POST | `/api/demo/ejecutar/{id}` | Ejecuta una prueba en una transacción que siempre se revierte y devuelve el resultado real de PostgreSQL. |
| POST | `/api/demo/ejecutar-todas` | Ejecuta las 16 pruebas de integridad y resume cuántas bloqueó PostgreSQL. |

### 7. CRUD Administrativo de las 19 Entidades Base (rol vilka_admin)

| Método | URL | Descripción |
| :--- | :--- | :--- |
| GET | `/api/{recurso}` | Lista todos los registros de cualquiera de los 19 recursos (200). |
| POST | `/api/{recurso}` | Crea un registro en cualquiera de los 19 recursos (201; 400 o 409 si no es válido). |
| GET | `/api/{recurso}/{id}` | Retorna un registro por su clave (200, o 404 si no existe). |
| PUT | `/api/{recurso}/{id}` | Actualiza un registro (200, o 404 si no existe). |
| DELETE | `/api/{recurso}/{id}` | Elimina un registro (204; 404 si no existe, 409 si otros dependen de él). |
| GET / PUT / DELETE | `/api/items-carrito/{idCarrito}/{idItemCarrito}` | Consulta, actualiza o elimina un ítem de la entidad débil Item_Carrito (PK compuesta). |
| GET / PUT / DELETE | `/api/detalles-pedido/{idPedido}/{idDetalle}` | Consulta, actualiza o elimina una línea de la entidad débil Detalle_Pedido (PK compuesta). |
| GET / DELETE | `/api/ofertas-prendas/{idOferta}/{idPrenda}` | Consulta o desvincula una prenda de una oferta (tabla intermedia Oferta_Prenda). |
| GET / DELETE | `/api/listas-deseos-prendas/{idLista}/{idPrenda}` | Consulta o desvincula una prenda de una lista de deseos (tabla intermedia Lista_Deseos_Prenda). |

Las rutas con {id} aplican a los 15 recursos de clave simple: usuarios, clientes, vendedores, administradores, notificaciones, categorias, prendas, ofertas, carritos, listas-deseos, resenias, pedidos, pagos, reembolsos y calificaciones-vendedor. Todo el CRUD exige sesión de administrador (401 sin sesión, 403 con otro rol).

### Subconsultas y vistas con JOIN

- **Subconsultas:** `GET /api/consultas/9` y `/11` (`NOT EXISTS`), `/13` (en el `FROM`) y `/15` (`IN`). El SQL comentado está en `sql/07_consultas.sql`.
- **Vistas con JOIN:** `GET /api/reportes/detalle-pedidos`, `/ventas-categoria` y `/clientes`. El SQL comentado está en `sql/03_views.sql`.
