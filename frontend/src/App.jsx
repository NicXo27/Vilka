import { useEffect, useState } from 'react';
import { NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { TABLES, GROUPS } from './schema.js';
import { USE_MOCK, api } from './api.js';
import { resetMock } from './data/mockDb.js';
import Dashboard from './pages/Dashboard.jsx';
import TablePage from './pages/TablePage.jsx';
import Reports from './pages/Reports.jsx';
import Auditoria from './pages/Auditoria.jsx';
import DemoBd from './pages/DemoBd.jsx';
import ProductoDetalle from './pages/ProductoDetalle.jsx';
import Login from './pages/Login.jsx';
import Productos from './pages/Productos.jsx';
import Carrito from './pages/Carrito.jsx';
import MisPedidos from './pages/MisPedidos.jsx';
import Consultas from './pages/Consultas.jsx';
import PanelVendedor from './pages/PanelVendedor.jsx';
import Inventario from './pages/Inventario.jsx';
import ListaDeseos from './pages/ListaDeseos.jsx';
import Notificaciones from './pages/Notificaciones.jsx';
import Perfil from './pages/Perfil.jsx';
import RutaProtegida from './components/RutaProtegida.jsx';

export default function App() {
  const [open, setOpen] = useState(false);
  const [usuario, setUsuario] = useState(() => {
    try {
      const guardado = localStorage.getItem('vikla_usuario');
      return guardado ? JSON.parse(guardado) : null;
    } catch {
      return null;
    }
  });
  const [rolVerificado, setRolVerificado] = useState(null);

  const location = useLocation();
  const navigate = useNavigate();

  function handleAuth(datosUsuario) {
    setUsuario(datosUsuario);
    localStorage.setItem('vikla_usuario', JSON.stringify(datosUsuario));
  }

  function cerrarSesion() {
    api.logout().catch(() => {});
    setUsuario(null);
    setRolVerificado(null);
    localStorage.removeItem('vikla_usuario');
    navigate('/login');
  }

  // Valida que el rol guardado en localStorage coincida con la BD real
  useEffect(() => {
    let activo = true;
    if (!usuario) {
      setRolVerificado(null);
      return;
    }

    api.verificarRolReal(usuario).then((rolReal) => {
      if (!activo) return;
      if (!rolReal || rolReal !== usuario.rol?.toUpperCase()) {
        // Si alguien alteró localStorage manualmente, se invalida la sesión
        setUsuario(null);
        setRolVerificado(null);
        localStorage.removeItem('vikla_usuario');
      } else {
        setRolVerificado(rolReal);
      }
    });

    return () => {
      activo = false;
    };
  }, [usuario?.idUsuario, usuario?.rol]);

  // Notificaciones sin leer del cliente: se revisan al cambiar de página
  const [sinLeer, setSinLeer] = useState(0);
  useEffect(() => {
    if (rolVerificado !== 'CLIENTE') {
      setSinLeer(0);
      return undefined;
    }
    let activo = true;
    api.notificaciones()
      .then((l) => { if (activo) setSinLeer(l.filter((n) => !n.leida).length); })
      .catch(() => {});
    return () => { activo = false; };
  }, [rolVerificado, usuario?.idUsuario, location.pathname]);

  const esAdmin = rolVerificado === 'ADMINISTRADOR';

  return (
    <div className="layout">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <span className="logo">V</span>
          <div>
            <strong>Vilka</strong>
            <small>{USE_MOCK ? 'Modo simulado' : 'Conectado a Spring Boot'}</small>
          </div>
        </div>

        <nav onClick={() => setOpen(false)}>
          <NavLink to="/" end className="nav-link">Inicio</NavLink>
          {!usuario && (
            <NavLink to="/login" className="nav-link">Iniciar sesión</NavLink>
          )}

          {/* Visible para todos (Visitantes, Clientes, Vendedores y Admins) */}
          <div className="nav-group">
            <p className="nav-title">Tienda</p>
            <NavLink to="/" end className="nav-link">Catálogo</NavLink>
            <NavLink to="/producto/1" className="nav-link">Producto y reseñas</NavLink>
            {rolVerificado === 'CLIENTE' && (
              <>
                <NavLink to="/carrito" className="nav-link">Carrito y pago</NavLink>
                <NavLink to="/pedidos" className="nav-link">Mis pedidos</NavLink>
                <NavLink to="/deseos" className="nav-link">Lista de deseos</NavLink>
                <NavLink to="/notificaciones" className="nav-link">
                  Notificaciones{' '}
                  {sinLeer > 0 && (
                    <span className="cta-contador">{sinLeer}<span className="sr-only"> sin leer</span></span>
                  )}
                </NavLink>
                <NavLink to="/perfil" className="nav-link">Mi perfil</NavLink>
              </>
            )}
          </div>

          {rolVerificado === 'VENDEDOR' && (
            <div className="nav-group">
              <p className="nav-title">Vendedor</p>
              <NavLink to="/vendedor" className="nav-link">Mi panel</NavLink>
            </div>
          )}

          {/* Solo visible si el rol verificado en BD es ADMINISTRADOR */}
          {esAdmin && (
            <>
              <div className="nav-group">
                <p className="nav-title">Administración</p>
                <NavLink to="/panel" className="nav-link">Panel</NavLink>
                <NavLink to="/inventario" className="nav-link">Inventario</NavLink>
              </div>

              {GROUPS.map((g) => (
                <div key={g} className="nav-group">
                  <p className="nav-title">{g}</p>
                  {Object.entries(TABLES)
                    .filter(([, t]) => t.group === g)
                    .map(([k, t]) => (
                      <NavLink key={k} to={`/t/${k}`} className="nav-link">
                        {t.label}
                      </NavLink>
                    ))}
                </div>
              ))}

              <div className="nav-group">
                <p className="nav-title">Análisis</p>
                <NavLink to="/consultas" className="nav-link">Preguntas P1–P15</NavLink>
                <NavLink to="/reportes" className="nav-link">Reportes</NavLink>
                <NavLink to="/auditoria" className="nav-link">Auditoría</NavLink>
                <NavLink to="/demo-bd" className="nav-link">Demostración BD</NavLink>
              </div>
            </>
          )}
        </nav>

        {USE_MOCK && esAdmin && (
          <button
            className="btn btn-sm reset"
            onClick={() => {
              if (confirm('¿Restaurar los datos de prueba originales? Se perderán los cambios hechos en modo simulado.')) {
                resetMock();
                window.location.reload();
              }
            }}
          >
            Restaurar datos de prueba
          </button>
        )}
      </aside>

      <div className="main">
        <div className="topbar" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button className="btn menu-btn" onClick={() => setOpen((o) => !o)} aria-label="Abrir menú">☰</button>
          <span className={`status ${USE_MOCK ? 'status-mock' : 'status-live'}`}>
            {USE_MOCK ? 'Datos simulados' : 'API: /api'}
          </span>

          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            {usuario ? (
              <>
                <span style={{ fontSize: '0.88rem' }}>
                  <strong>{usuario.nombre}</strong> · <small>{rolVerificado || 'Verificando...'}</small>
                </span>
                <button type="button" className="btn btn-sm" onClick={cerrarSesion}>
                  Cerrar sesión
                </button>
              </>
            ) : (
              <NavLink to="/login" className="btn btn-sm btn-primary">
                Iniciar sesión
              </NavLink>
            )}
          </div>
        </div>

        <main key={location.pathname}>
          <Routes>
            {/* Rutas públicas de tienda */}
            <Route path="/" element={<Productos usuario={usuario} />} />
            <Route path="/productos" element={<Productos usuario={usuario} />} />
            <Route path="/login" element={<Login usuario={usuario} onAuth={handleAuth} />} />
            <Route path="/producto" element={<ProductoDetalle usuario={usuario} />} />
            <Route path="/producto/:id" element={<ProductoDetalle usuario={usuario} />} />

            {/* Rutas exclusivas de CLIENTE */}
            <Route
              path="/carrito"
              element={
                <RutaProtegida
                  usuario={usuario}
                  rolesPermitidos={['CLIENTE']}
                  onInvalidarSesion={cerrarSesion}
                >
                  <Carrito usuario={usuario} />
                </RutaProtegida>
              }
            />

            <Route
              path="/pedidos"
              element={
                <RutaProtegida
                  usuario={usuario}
                  rolesPermitidos={['CLIENTE']}
                  onInvalidarSesion={cerrarSesion}
                >
                  <MisPedidos usuario={usuario} />
                </RutaProtegida>
              }
            />

            <Route
              path="/deseos"
              element={
                <RutaProtegida
                  usuario={usuario}
                  rolesPermitidos={['CLIENTE']}
                  onInvalidarSesion={cerrarSesion}
                >
                  <ListaDeseos usuario={usuario} />
                </RutaProtegida>
              }
            />
            <Route
              path="/notificaciones"
              element={
                <RutaProtegida
                  usuario={usuario}
                  rolesPermitidos={['CLIENTE']}
                  onInvalidarSesion={cerrarSesion}
                >
                  <Notificaciones onCambio={setSinLeer} />
                </RutaProtegida>
              }
            />
            <Route
              path="/perfil"
              element={
                <RutaProtegida
                  usuario={usuario}
                  rolesPermitidos={['CLIENTE']}
                  onInvalidarSesion={cerrarSesion}
                >
                  <Perfil usuario={usuario} onActualizar={handleAuth} />
                </RutaProtegida>
              }
            />

            {/* Rutas exclusivas de VENDEDOR */}
            <Route
              path="/vendedor"
              element={
                <RutaProtegida
                  usuario={usuario}
                  rolesPermitidos={['VENDEDOR']}
                  onInvalidarSesion={cerrarSesion}
                >
                  <PanelVendedor usuario={usuario} />
                </RutaProtegida>
              }
            />

            {/* Rutas exclusivas de ADMINISTRADOR */}
            <Route
              path="/panel"
              element={
                <RutaProtegida
                  usuario={usuario}
                  rolesPermitidos={['ADMINISTRADOR']}
                  onInvalidarSesion={cerrarSesion}
                >
                  <Dashboard />
                </RutaProtegida>
              }
            />
            <Route
              path="/t/:key"
              element={
                <RutaProtegida
                  usuario={usuario}
                  rolesPermitidos={['ADMINISTRADOR']}
                  onInvalidarSesion={cerrarSesion}
                >
                  <TablePage />
                </RutaProtegida>
              }
            />
            <Route
              path="/inventario"
              element={
                <RutaProtegida
                  usuario={usuario}
                  rolesPermitidos={['ADMINISTRADOR']}
                  onInvalidarSesion={cerrarSesion}
                >
                  <Inventario />
                </RutaProtegida>
              }
            />
            <Route
              path="/consultas"
              element={
                <RutaProtegida
                  usuario={usuario}
                  rolesPermitidos={['ADMINISTRADOR']}
                  onInvalidarSesion={cerrarSesion}
                >
                  <Consultas />
                </RutaProtegida>
              }
            />
            <Route
              path="/reportes"
              element={
                <RutaProtegida
                  usuario={usuario}
                  rolesPermitidos={['ADMINISTRADOR']}
                  onInvalidarSesion={cerrarSesion}
                >
                  <Reports />
                </RutaProtegida>
              }
            />
            <Route
              path="/auditoria"
              element={
                <RutaProtegida
                  usuario={usuario}
                  rolesPermitidos={['ADMINISTRADOR']}
                  onInvalidarSesion={cerrarSesion}
                >
                  <Auditoria />
                </RutaProtegida>
              }
            />
            <Route
              path="/demo-bd"
              element={
                <RutaProtegida
                  usuario={usuario}
                  rolesPermitidos={['ADMINISTRADOR']}
                  onInvalidarSesion={cerrarSesion}
                >
                  <DemoBd />
                </RutaProtegida>
              }
            />

            <Route path="*" element={<Productos usuario={usuario} />} />
          </Routes>
        </main>
      </div>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
    </div>
  );
}