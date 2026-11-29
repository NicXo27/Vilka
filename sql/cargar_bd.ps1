# Crea (si no existe) y recarga desde cero la base de datos del proyecto,
# ejecutando los scripts de esta carpeta en orden y en una sola transacción:
# si cualquier sentencia falla, la base queda como estaba.
#
# Uso (desde PowerShell):
#   .\sql\cargar_bd.ps1                       # BD "vilka", usuario "postgres"
#   .\sql\cargar_bd.ps1 -BaseDatos otra_bd
#
# La contraseña se toma de $env:PGPASSWORD; si no está definida, psql la pide.

param(
    [string]$BaseDatos = "vilka",
    [string]$Usuario   = "postgres",
    [string]$Servidor  = "localhost",
    [int]   $Puerto    = 5432,
    [string]$Psql      = ""
)

$ErrorActionPreference = "Stop"

if (-not $Psql) {
    $enPath = Get-Command psql -ErrorAction SilentlyContinue
    if ($enPath) {
        $Psql = $enPath.Source
    } else {
        $Psql = Get-ChildItem "C:\Program Files\PostgreSQL\*\bin\psql.exe" -ErrorAction SilentlyContinue |
                Sort-Object FullName -Descending | Select-Object -First 1 -ExpandProperty FullName
    }
}
if (-not $Psql -or -not (Test-Path $Psql)) {
    throw "No se encontró psql. Agrégalo al PATH o usa -Psql 'C:\ruta\a\psql.exe'."
}

$env:PGCLIENTENCODING = "UTF8"
$env:PGOPTIONS = "-c client_min_messages=warning"   # oculta avisos (NOTICE) de objetos que ya existen
$conexion = @("-h", $Servidor, "-p", $Puerto, "-U", $Usuario)

# 1. Crear la base si no existe
$existe = & $Psql @conexion -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$BaseDatos'"
if ($LASTEXITCODE -ne 0) { throw "No se pudo conectar a PostgreSQL." }
if (-not $existe) {
    Write-Host "Creando la base de datos $BaseDatos..."
    & $Psql @conexion -d postgres -qc "CREATE DATABASE $BaseDatos ENCODING 'UTF8' TEMPLATE template0"
    if ($LASTEXITCODE -ne 0) { throw "No se pudo crear la base de datos." }
}

# 2. Ejecutar los scripts en orden, todos en una transacción
$carpeta = $PSScriptRoot
$scripts = "00_drop.sql", "01_schema.sql", "02_constraints.sql", "03_views.sql",
           "04_seed.sql", "05_triggers.sql", "06_dcl.sql", "07_consultas.sql",
           "08_panel_vendedor.sql"

$argumentos = @("-d", $BaseDatos, "-q", "-1", "-v", "ON_ERROR_STOP=1")
foreach ($s in $scripts) {
    $ruta = Join-Path $carpeta $s
    if (-not (Test-Path $ruta)) { throw "Falta el script $s" }
    $argumentos += @("-f", $ruta)
}

Write-Host "Cargando $($scripts.Count) scripts en $BaseDatos..."
& $Psql @conexion @argumentos | Out-Null
if ($LASTEXITCODE -ne 0) { throw "La carga falló (no se aplicó ningún cambio)." }

Write-Host "Listo: base de datos $BaseDatos cargada."
