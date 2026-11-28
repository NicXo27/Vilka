import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { api } from '../api.js';

export default function RutaProtegida({ usuario, rolesPermitidos, onInvalidarSesion, children }) {
  const location = useLocation();
  const [verificando, setVerificando] = useState(Boolean(usuario));
  const [rolVerificado, setRolVerificado] = useState(null);

  useEffect(() => {
    let activo = true;
    if (!usuario) {
      setVerificando(false);
      setRolVerificado(null);
      return;
    }

    setVerificando(true);
    api.verificarRolReal(usuario).then((rolReal) => {
      if (!activo) return;
      // Si alguien manipuló el rol en localStorage y no coincide con la BD, cerramos sesión
      if (!rolReal || rolReal !== usuario.rol?.toUpperCase()) {
        setRolVerificado(null);
        if (onInvalidarSesion) onInvalidarSesion();
      } else {
        setRolVerificado(rolReal);
      }
      setVerificando(false);
    });

    return () => {
      activo = false;
    };
  }, [usuario?.idUsuario, usuario?.rol]);

  if (!usuario) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (verificando) {
    return <p className="muted" style={{ padding: '1rem' }}>Verificando permisos de acceso...</p>;
  }

  if (!rolVerificado) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (rolesPermitidos && !rolesPermitidos.includes(rolVerificado)) {
    return (
      <div className="card pad" style={{ maxWidth: '520px', margin: '2rem auto' }}>
        <p className="eyebrow">Acceso restringido</p>
        <h2 style={{ marginTop: 0 }}>No tienes permisos para ver esta sección</h2>
        <p className="muted">
          Tu cuenta tiene el rol <strong>{rolVerificado}</strong>, pero esta vista requiere:{' '}
          <strong>{rolesPermitidos.join(' o ')}</strong>.
        </p>
        <div style={{ display: 'flex', gap: '0.65rem', marginTop: '1rem', flexWrap: 'wrap' }}>
          <Link to="/" className="btn btn-primary">
            Ir a la tienda
          </Link>
          <Link to="/login" state={{ from: location.pathname }} className="btn">
            Cambiar de cuenta
          </Link>
        </div>
      </div>
    );
  }

  return children;
}