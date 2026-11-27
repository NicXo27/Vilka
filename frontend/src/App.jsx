import { useState } from 'react';
import { NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { TABLES, GROUPS } from './schema.js';
import { USE_MOCK } from './api.js';
import { resetMock } from './data/mockDb.js';
import Dashboard from './pages/Dashboard.jsx';
import TablePage from './pages/TablePage.jsx';
import Reports from './pages/Reports.jsx';
import ProductoDetalle from './pages/ProductoDetalle.jsx';

export default function App() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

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
          <div className="nav-group">
            <p className="nav-title">Tienda</p>
            <NavLink to="/producto/1" className="nav-link">Producto y reseñas</NavLink>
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
        <div className="topbar">
          <button className="btn menu-btn" onClick={() => setOpen((o) => !o)} aria-label="Abrir menú">☰</button>
          <span className={`status ${USE_MOCK ? 'status-mock' : 'status-live'}`}>{USE_MOCK ? 'Datos simulados' : 'API: /api'}</span>
        </div>
        <main key={location.pathname}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/producto" element={<ProductoDetalle />} />
            <Route path="/producto/:id" element={<ProductoDetalle />} />
            <Route path="/t/:key" element={<TablePage />} />
            <Route path="/reportes" element={<Reports />} />
            <Route path="*" element={<Dashboard />} />
          </Routes>
        </main>
      </div>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
    </div>
  );
}