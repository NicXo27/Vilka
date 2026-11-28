# 🛍️ Vilka — Marketplace de Ropa

Proyecto final de **Bases de Datos**. El sitio web demuestra en entorno local (`localhost`) el funcionamiento integral de una base de datos **PostgreSQL** (restricciones, vistas, triggers, funciones transaccionales y roles DCL), conectada a una API REST en **Spring Boot** y una interfaz web en **React**.

| Capa | Tecnología | Puerto / Ubicación |
| :--- | :--- | :--- |
| **Base de datos** | PostgreSQL 18 | `localhost:5432` (BD: `vilka`) |
| **Backend** | Spring Boot 3.5 (Java 17+, JPA) | `http://localhost:8080` |
| **Frontend** | React + Vite | `http://localhost:5173` |

---

## 📊 Planeación y Estado del Proyecto

**Avance general:** `8 completadas` · `1 en curso` · `14 pendientes`

| Módulo | Completadas | En curso | Pendientes |
| :--- | :---: | :---: | :---: |
| **Tienda (cliente)** | 3 | 1 | 6 |
| **Panel del vendedor** | 0 | 0 | 4 |
| **Panel de gerencia** | 2 | 0 | 3 |
| **Acceso y roles** | 3 | 0 | 1 |

### 1. Tienda (Cliente)

| Estado | Funcionalidad | Detalle / Responsable |
| :---: | :--- | :--- |
| ✅ | **Vitrina con filtros** | Categoría, talla, disponibles y oferta |
| ✅ | **Agregar al carrito** | Operativo desde tienda y detalle |
| ✅ | **Detalle de producto** | Incluye reseñas y reputación del vendedor *(Juli, PR #2)* |
| 🟡 | **Lista de deseos** | Se agrega desde el detalle; falta crear su página propia |
| ⬜ | **Página del carrito y pago** | Compra autónoma o con asesor, pago con tarjeta |
| ⬜ | **Mis pedidos** | Historial y estado de compras del cliente |
| ⬜ | **Pedir reembolso** | Solicitud sobre pedidos elegibles |
| ⬜ | **Calificar al vendedor** | Puntuación tras compra asesorada |
| ⬜ | **Notificaciones** | Bandeja de avisos al usuario |
| ⬜ | **Mi perfil** | Consulta y edición de datos del cliente |

### 2. Panel del Vendedor

| Estado | Funcionalidad | Detalle / Responsable |
| :---: | :--- | :--- |
| ⬜ | **Ventas asesoradas y comisiones** | Consulta de pedidos gestionados y ganancias |
| ⬜ | **Gestión de ofertas** | Crear y administrar descuentos vigentes |
| ⬜ | **Reputación y calificaciones** | Visualización de promedio y reseñas recibidas |
| ⬜ | **Rol `vilka_vendedor` y endpoints** | Permisos DCL en BD y rutas dedicadas en API |

### 3. Panel de Gerencia

| Estado | Funcionalidad | Detalle / Responsable |
| :---: | :--- | :--- |
| ✅ | **CRUD de las 19 tablas** | Administración completa de entidades |
| ✅ | **Reportes con las 4 vistas** | Consultas sobre vistas SQL |
| ⬜ | **Inventario con `vilka_inventario`** | Control de stock usando su rol específico |
| ⬜ | **Reportes analíticos adicionales** | Más vendidos, vendedor más solicitado y % asesoradas vs. autónomas |
| ⬜ | **Registro de auditoría** | Historial de cambios sobre tablas críticas |

### 4. Acceso y Roles

| Estado | Funcionalidad | Detalle / Responsable |
| :---: | :--- | :--- |
| ✅ | **Login y registro por rol** | Autenticación por tipo de usuario *(Dalonxon, PR #1)* |
| ✅ | **Conexión por rol en Backend** | Pools separados por rol de PostgreSQL |
| ✅ | **Protección de módulos por rol** | Restringir vistas según rol *(Julian, PR #4)* |
| ⬜ | **Contraseñas con BCrypt** | Reemplazar comparación en texto plano por hash seguro |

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
│   └── cargar_bd.ps1        # Crea la base si no existe y ejecuta todo lo anterior
├── backend/                 # API REST en Spring Boot 3.5 (Java 17+, JPA, PostgreSQL)
└── frontend/                # Interfaz web en React + Vite
```

---

## ⚙️ Requisitos

- **PostgreSQL:** versión 18 (o compatible).
