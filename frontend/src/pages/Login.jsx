import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';

const SEED_PASS = '2a12$eImiTXuWVxjM72fGC47Auu94g.YyB4y/9p';

export default function Login({ usuario, onAuth }) {
  const location = useLocation();
  // Si se llegó desde la tienda, se vuelve allá después de entrar
  const destino = location.state?.from || '/';
  const [modo, setModo] = useState(location.state?.modo === 'registro' ? 'registro' : 'login'); // 'login' | 'registro'
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // Estado formulario login
  const [correo, setCorreo] = useState('');
  const [contrasenia, setContrasenia] = useState('');

  // Estado formulario registro
  const [nombre, setNombre] = useState('');
  const [regCorreo, setRegCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  const [regContrasenia, setRegContrasenia] = useState('');
  const [rol, setRol] = useState('CLIENTE');
  const [direccionEnvio, setDireccionEnvio] = useState('');

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setCargando(true);
    try {
      const data = await api.login({ correo, contrasenia });
      onAuth(data);
      navigate(destino);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  async function handleRegistro(e) {
    e.preventDefault();
    setError('');
    setCargando(true);
    try {
      const data = await api.registro({
        nombre,
        correo: regCorreo,
        telefono,
        contrasenia: regContrasenia,
        rol,
        direccionEnvio,
      });
      onAuth(data);
      navigate(destino);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  function autollenarPrueba(correoPrueba) {
    setModo('login');
    setError('');
    setCorreo(correoPrueba);
    setContrasenia(SEED_PASS);
  }

  return (
    <div style={{ maxWidth: '460px', margin: '2rem auto', padding: '0 1rem' }}>
      <div
        style={{
          background: '#fff',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          padding: '1.75rem',
          boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)',
        }}
      >
        <h2 style={{ margin: '0 0 0.25rem' }}>Acceso a Vilka</h2>
        <p style={{ margin: '0 0 1.25rem', color: '#64748b', fontSize: '0.9rem' }}>
          {usuario
            ? `Sesión activa como ${usuario.nombre} (${usuario.rol})`
            : 'Inicia sesión o crea una cuenta de Cliente o Vendedor'}
        </p>

        {/* Pestañas */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
          <button
            type="button"
            className={`btn ${modo === 'login' ? 'btn-primary' : ''}`}
            style={{ flex: 1 }}
            onClick={() => { setModo('login'); setError(''); }}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            className={`btn ${modo === 'registro' ? 'btn-primary' : ''}`}
            style={{ flex: 1 }}
            onClick={() => { setModo('registro'); setError(''); }}
          >
            Registrarse
          </button>
        </div>

        {/* Mensaje de error exacto de la API (Requerimiento R6) */}
        {error && (
          <div
            role="alert"
            style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#b91c1c',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              marginBottom: '1rem',
              fontSize: '0.9rem',
            }}
          >
            {error}
          </div>
        )}

        {modo === 'login' ? (
          <form onSubmit={handleLogin} style={{ display: 'grid', gap: '0.9rem' }}>
            <label style={{ display: 'grid', gap: '0.35rem', fontSize: '0.9rem' }}>
              <span>Correo electrónico</span>
              <input
                type="email"
                required
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="cliente1@gmail.com"
                style={inputStyle}
              />
            </label>

            <label style={{ display: 'grid', gap: '0.35rem', fontSize: '0.9rem' }}>
              <span>Contraseña</span>
              <input
                type="password"
                required
                value={contrasenia}
                onChange={(e) => setContrasenia(e.target.value)}
                placeholder="••••••••"
                style={inputStyle}
              />
            </label>

            <button type="submit" className="btn btn-primary" disabled={cargando}>
              {cargando ? 'Verificando...' : 'Entrar'}
            </button>

            {/* Accesos rápidos para pruebas con los datos de 04_seed.sql */}
            <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '0.85rem', marginTop: '0.25rem' }}>
              <small style={{ display: 'block', color: '#64748b', marginBottom: '0.5rem' }}>
                Cuentas de prueba rápidas:
              </small>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-sm" onClick={() => autollenarPrueba('cliente1@gmail.com')}>
                  Cliente 1
                </button>
                <button type="button" className="btn btn-sm" onClick={() => autollenarPrueba('vendedor1@tienda.com')}>
                  Vendedor 1
                </button>
                <button type="button" className="btn btn-sm" onClick={() => autollenarPrueba('admin1@tienda.com')}>
                  Admin 1
                </button>
              </div>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegistro} style={{ display: 'grid', gap: '0.85rem' }}>
            <label style={{ display: 'grid', gap: '0.35rem', fontSize: '0.9rem' }}>
              <span>Nombre completo *</span>
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Laura Gómez"
                style={inputStyle}
              />
            </label>

            <label style={{ display: 'grid', gap: '0.35rem', fontSize: '0.9rem' }}>
              <span>Correo electrónico *</span>
              <input
                type="email"
                required
                value={regCorreo}
                onChange={(e) => setRegCorreo(e.target.value)}
                placeholder="laura@gmail.com"
                style={inputStyle}
              />
            </label>

            <label style={{ display: 'grid', gap: '0.35rem', fontSize: '0.9rem' }}>
              <span>Teléfono</span>
              <input
                type="text"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="+573001234567"
                style={inputStyle}
              />
            </label>

            <label style={{ display: 'grid', gap: '0.35rem', fontSize: '0.9rem' }}>
              <span>Contraseña * (8+ caracteres, 1 mayúscula y 1 número)</span>
              <input
                type="password"
                required
                value={regContrasenia}
                onChange={(e) => setRegContrasenia(e.target.value)}
                placeholder="Clave2026"
                style={inputStyle}
              />
            </label>

            <label style={{ display: 'grid', gap: '0.35rem', fontSize: '0.9rem' }}>
              <span>Tipo de cuenta *</span>
              <select value={rol} onChange={(e) => setRol(e.target.value)} style={inputStyle}>
                <option value="CLIENTE">Cliente</option>
                <option value="VENDEDOR">Vendedor / Asesor</option>
              </select>
            </label>

            {rol === 'CLIENTE' && (
              <label style={{ display: 'grid', gap: '0.35rem', fontSize: '0.9rem' }}>
                <span>Dirección de envío *</span>
                <input
                  type="text"
                  required
                  value={direccionEnvio}
                  onChange={(e) => setDireccionEnvio(e.target.value)}
                  placeholder="Calle 100 # 15-20, Bogotá"
                  style={inputStyle}
                />
              </label>
            )}

            <button type="submit" className="btn btn-primary" disabled={cargando}>
              {cargando ? 'Registrando...' : 'Crear cuenta'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

const inputStyle = {
  width: '100%',
  padding: '0.55rem 0.75rem',
  border: '1px solid #cbd5e1',
  borderRadius: '8px',
  fontSize: '0.95rem',
  boxSizing: 'border-box',
};