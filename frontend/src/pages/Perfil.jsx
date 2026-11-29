import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatValue } from '../format.js';
import './Cuenta.css';

const CLAVES = { actual: '', nueva: '', repetida: '' };

export default function Perfil({ usuario, onActualizar }) {
  const [perfil, setPerfil] = useState(null);
  const [claves, setClaves] = useState(CLAVES);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const cargar = () => { setError(''); api.perfil().then(setPerfil).catch((e) => setError(e.message)); };
  useEffect(cargar, []);

  async function ejecutar(accion, mensaje) {
    setOcupado(true);
    setError('');
    setAviso('');
    try {
      await accion();
      setAviso(mensaje);
    } catch (e) {
      setError(e.message);
    } finally {
      setOcupado(false);
    }
  }

  const campo = (k) => ({ value: perfil[k] ?? '', onChange: (e) => setPerfil((p) => ({ ...p, [k]: e.target.value })) });
  const clave = (k) => ({ type: 'password', required: true, value: claves[k], onChange: (e) => setClaves((c) => ({ ...c, [k]: e.target.value })) });

  const guardar = (e) => {
    e.preventDefault();
    ejecutar(async () => {
      const r = await api.cambiarPerfil({ nombre: perfil.nombre, telefono: perfil.telefono, direccionEnvio: perfil.direccionEnvio });
      setPerfil(r);
      onActualizar({ ...usuario, nombre: r.nombre });
    }, 'Datos guardados.');
  };

  const cambiarClave = (e) => {
    e.preventDefault();
    if (claves.nueva !== claves.repetida) {
      setAviso('');
      setError('La contraseña nueva y su repetición no coinciden.');
      return;
    }
    ejecutar(async () => {
      await api.cambiarContrasenia({ actual: claves.actual, nueva: claves.nueva });
      setClaves(CLAVES);
    }, 'Contraseña cambiada.');
  };

  return (
    <section>
      <header className="page-head">
        <div>
          <p className="eyebrow">Mi cuenta</p>
          <h1>Mi perfil</h1>
          {perfil && <p className="muted">Cliente desde el {formatValue({ type: 'datetime' }, perfil.fechaRegistro)}</p>}
        </div>
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          {error} {!perfil && <button className="btn btn-sm" onClick={cargar}>Reintentar</button>}
        </div>
      )}
      <div role="status">{aviso && <div className="alert cta-ok">{aviso}</div>}</div>
      {!perfil && !error && <p className="muted">Cargando perfil…</p>}

      {perfil && (
        <div className="cta-grid">
          <form className="card pad cta-form" onSubmit={guardar}>
            <h2>Mis datos</h2>
            <label>Correo (no se puede cambiar)<input value={perfil.correo} disabled /></label>
            <label>Nombre<input required maxLength={100} autoComplete="name" disabled={ocupado} {...campo('nombre')} /></label>
            <label>Teléfono (opcional)<input type="tel" maxLength={20} autoComplete="tel" disabled={ocupado} {...campo('telefono')} /></label>
            <label>Dirección de envío<input required maxLength={255} autoComplete="street-address" disabled={ocupado} {...campo('direccionEnvio')} /></label>
            <button className="btn btn-primary" disabled={ocupado}>Guardar datos</button>
          </form>

          <form className="card pad cta-form" onSubmit={cambiarClave}>
            <h2>Cambiar contraseña</h2>
            <label>Contraseña actual<input autoComplete="current-password" disabled={ocupado} {...clave('actual')} /></label>
            <label>Contraseña nueva (8 o más caracteres, una mayúscula y un número)
              <input autoComplete="new-password" minLength={8} disabled={ocupado} {...clave('nueva')} />
            </label>
            <label>Repite la contraseña nueva<input autoComplete="new-password" disabled={ocupado} {...clave('repetida')} /></label>
            <button className="btn btn-primary" disabled={ocupado}>Cambiar contraseña</button>
          </form>
        </div>
      )}
    </section>
  );
}
