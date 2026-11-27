import { useState } from 'react';
import { NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { TABLES, GROUPS } from './schema.js';
import { USE_MOCK } from './api.js';
import { resetMock } from './data/mockDb.js';
import Dashboard from './pages/Dashboard.jsx';
import TablePage from './pages/TablePage.jsx';
import Reports from './pages/Reports.jsx';
import ProductoDetalle from './pages/ProductoDetalle.jsx';
import Login from './pages/Login.jsx';
import Productos from './pages/Productos.jsx';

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

  const location = useLocation();
  const navigate = useNavigate();

  function handleAuth(datosUsuario) {
    setUsuario(datosUsuario);
    localStorage.setItem('vikla_usuario', JSON.stringify(datosUsuario));
  }

  function cerrarSesion() {
    setUsuario(null);
    localStorage.removeItem('vikla_usuario');
    navigate('/login');
  }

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
          <NavLink to="/login" className="nav-link">
            {usuario ? 'Cambiar cuenta' : 'Iniciar sesión'}
          </NavLink>
          <div className="nav-group">
            <p className="nav-title">Tienda</p>
            <NavLink to="/producto/1" className="nav-link">Producto y reseñas</NavLink>
          </div>
          <div className="nav-group">
            <p className="nav-title">Administración</p>
            <NavLink to="/panel" className="nav-link">Panel</NavLink>
          </div>
          {GROUPS.map((g) => (
            <div key={g} className="nav-group">
              <p className="nav-title">{g}</p>
              {Object.entries(TABLES).filter(([, t]) => t.group === g).map(([k, t]) => (
                <NavLink key={k} to={`/t/${k}`} className="nav-link">{t.label}</NavLink>
              ))}
            </div>
          ))}
          <div className="nav-group">
            <p className="nav-title">Análisis</p>
            <NavLink to="/reportes" className="nav-link">Reportes</NavLink>
          </div>
        </nav>
        {USE_MOCK && (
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
                  <strong>{usuario.nombre}</strong> · <small>{usuario.rol}</small>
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
            <Route path="/" element={<Productos usuario={usuario} />} />
            <Route path="/productos" element={<Productos usuario={usuario} />} />
            <Route path="/panel" element={<Dashboard />} />
            <Route path="/login" element={<Login usuario={usuario} onAuth={handleAuth} />} />
            <Route path="/producto" element={<ProductoDetalle />} />
            <Route path="/producto/:id" element={<ProductoDetalle />} />
            <Route path="/t/:key" element={<TablePage />} />
            <Route path="/reportes" element={<Reports />} />
            <Route path="*" element={<Productos usuario={usuario} />} />
          </Routes>
        </main>
      </div>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
    </div>
  );
}