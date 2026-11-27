Planeación:

Tienda (cliente)

✅ Vitrina con filtros (categoría, talla, disponibles, oferta)
✅ Agregar al carrito
✅ Detalle de producto con reseñas y reputación del vendedor (Juli, PR #2)
🟡 Lista de deseos: se agrega desde el detalle, falta una página propia
⬜ Página del carrito y pago (autónoma o con asesor, con tarjeta)
⬜ Mis pedidos
⬜ Pedir reembolso
⬜ Calificar al vendedor
⬜ Notificaciones
⬜ Mi perfil

Panel del vendedor

⬜ Sus ventas asesoradas y comisiones
⬜ Crear y administrar sus ofertas
⬜ Ver su reputación y calificaciones
⬜ Rol vilka_vendedor y sus endpoints

Panel de gerencia

✅ CRUD de las 19 tablas
✅ Reportes con las 4 vistas
⬜ Inventario con el rol vilka_inventario
⬜ Reportes de más vendidos, vendedor más solicitado y % asesoradas vs. autónomas
⬜ Registro de auditoría

Acceso y roles

✅ Login y registro por rol (Dalonxon, PR #1)
✅ Backend con una conexión por rol de PostgreSQL
⬜ Mostrar y proteger cada módulo según el rol (hoy cualquiera ve el CRUD del admin)
⬜ Contraseñas con BCrypt (hoy se comparan en texto plano)


# Vilka

Marketplace de ropa: proyecto final de **Bases de Datos**. El sitio web sirve para demostrar el funcionamiento de la base de datos PostgreSQL; las consultas se hacen desde una API **Spring Boot** y la interfaz es **React**. Todo corre en `localhost`.

## Estructura

```
Vilka/
├── sql/        Scripts de la base de datos, en orden de ejecución
│   ├── 00_drop.sql          borra vistas, tablas y funciones (para recargar desde cero)
│   ├── 01_schema.sql        tablas, PK y FK con ON DELETE / ON UPDATE
│   ├── 02_constraints.sql   restricciones CHECK (reglas de negocio)
│   ├── 03_views.sql         vistas de simplificación, reporte, actualizable y seguridad
│   ├── 04_seed.sql          datos de prueba
│   ├── 05_triggers.sql      triggers de reglas de negocio y función realizar_pedido()
│   ├── 06_dcl.sql           roles, usuarios y permisos mínimos
│   └── cargar_bd.ps1        crea la base si no existe y ejecuta todo lo anterior
├── backend/    API REST en Spring Boot 3.5 (Java 17+, JPA, PostgreSQL)
└── frontend/   Interfaz web en React + Vite
```

## Requisitos

- PostgreSQL (probado con la versión 18)
- Java 17 o superior
- Node.js 18 o superior
- Maven **no** hace falta: el backend trae el Maven Wrapper (`mvnw` / `mvnw.cmd`)

## Cómo ejecutarlo

### 1. Base de datos

Desde la raíz del repo, con la clave de `postgres` en `PGPASSWORD`:

```powershell
$env:PGPASSWORD = "tu_clave_de_postgres"
.\sql\cargar_bd.ps1
```

Crea la base `vilka` si no existe y ejecuta los scripts `00` a `06` en una sola transacción: si algo falla, la base queda como estaba. Se puede ejecutar las veces que haga falta para volver a los datos de prueba. Si `psql` no está en el `PATH`, el script lo busca en `C:\Program Files\PostgreSQL\*\bin`.

Sin PowerShell (por ejemplo desde pgAdmin), basta con ejecutar los scripts `sql/00_drop.sql` a `sql/06_dcl.sql` en orden sobre la base `vilka`.

### 2. Backend (puerto 8080)

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

El backend **no usa el superusuario `postgres`**: abre una conexión por cada rol de `sql/06_dcl.sql`, y cada parte de la API trabaja solo con los permisos de su rol.

| Parte de la API | Rol de PostgreSQL | Qué puede hacer |
|---|---|---|
| `/api/{tabla}` (panel de administración) | `vilka_admin` | Leer y modificar datos de todas las tablas. No puede borrar tablas, desactivar triggers ni cambiar permisos |
| `/api/tienda/...` (tienda) | `vilka_app` | Lo mínimo de la tienda: catálogo, vista pública de vendedores, `realizar_pedido()` |
| `/api/reportes/...` | `vilka_reportes` | Solo leer vistas, nunca tablas base |

`GET /api/conexiones` muestra con qué rol entra cada conexión.

Las claves por defecto son las de ejemplo de `06_dcl.sql`. Si las cambias en la BD, pásalas con `DB_ADMIN_PASSWORD`, `DB_APP_PASSWORD` y `DB_REPORTES_PASSWORD`. `DB_URL` cambia la base (por defecto `jdbc:postgresql://localhost:5432/vilka`).

### 3. Frontend (puerto 5173)

```powershell
cd frontend
npm install
npm run dev
```

Abrir http://localhost:5173. Para usar la API real en lugar de los datos simulados, poner `VITE_USE_MOCK=false` en `frontend/.env`.

Los detalles de la API (endpoints, formato JSON, errores) están en [frontend/README.md](frontend/README.md).
