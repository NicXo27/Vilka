# 🛍️ Vilka — Marketplace de Ropa

Proyecto final de **Bases de Datos**. El sitio web demuestra en entorno local (`localhost`) el funcionamiento integral de una base de datos **PostgreSQL** (restricciones, vistas, triggers, funciones transaccionales y roles DCL), conectada a una API REST en **Spring Boot** y una interfaz web en **React**.

| Capa | Tecnología | Puerto / Ubicación |
| :--- | :--- | :--- |
| **Base de datos** | PostgreSQL 18 | `localhost:5432` (BD: `vilka`) |
| **Backend** | Spring Boot 3.5 (Java 17+, JPA) | `http://localhost:8080` |
| **Frontend** | React + Vite | `http://localhost:5173` |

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
├── backend/                 # API REST en Spring Boot 3.5 (Java 17+, JPA, PostgreSQL)
└── frontend/                # Interfaz web en React + Vite
```

---

## ⚙️ Requisitos

- **PostgreSQL:** versión 18 (o compatible).
- **Java:** JDK 17 o superior.
- **Node.js:** versión 18 o superior.
- **Maven:** **no** es necesario instalarlo; el backend incluye el Maven Wrapper (`mvnw` / `mvnw.cmd`).

---

## 🚀 Cómo ejecutarlo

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
