# Vilka

Marketplace de ropa: proyecto final de **Bases de Datos**. El sitio web sirve para demostrar el funcionamiento de la base de datos PostgreSQL; las consultas se hacen desde una API **Spring Boot** y la interfaz es **React**. Todo corre en `localhost`.

## Estructura

```
Vilka/
├── database/   Script SQL: tablas, restricciones, vistas, roles y permisos (Vikla_db_9_11.sql)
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

Crear la base `vilka` y cargar el script (desde pgAdmin o con `psql`):

```powershell
psql -U postgres -c "CREATE DATABASE vilka"
psql -U postgres -d vilka -f database/Vikla_db_9_11.sql
```

### 2. Backend (puerto 8080)

```powershell
cd backend
$env:DB_PASSWORD = "tu_clave_de_postgres"
.\mvnw.cmd spring-boot:run
```

Variables opcionales: `DB_URL` (por defecto `jdbc:postgresql://localhost:5432/vilka`) y `DB_USER` (por defecto `postgres`).

### 3. Frontend (puerto 5173)

```powershell
cd frontend
npm install
npm run dev
```

Abrir http://localhost:5173. Para usar la API real en lugar de los datos simulados, poner `VITE_USE_MOCK=false` en `frontend/.env`.

Los detalles de la API (endpoints, formato JSON, errores) están en [frontend/README.md](frontend/README.md).
