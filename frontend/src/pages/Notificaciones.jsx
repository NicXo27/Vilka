import { useEffect, useState } from 'react';
import { api } from '../api.js';
import './Cuenta.css';

export default function Notificaciones({ onCambio }) {
  const [lista, setLista] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');

  async function cargar() {
    const l = await api.notificaciones();
    setLista(l);
    onCambio(l.filter((n) => !n.leida).length);   // contador del menú
  }
  const reintentar = () => { setError(''); cargar().catch((e) => setError(e.message)); };
  useEffect(reintentar, []);

  async function ejecutar(accion) {
    setOcupado(true);
    setError('');
    try {
      await accion();
      await cargar();
    } catch (e) {
      setError(e.message);
    } finally {
      setOcupado(false);
    }
  }

  const pendientes = (lista || []).filter((n) => !n.leida).length;

  return (
    <section>
      <header className="page-head">
        <div>
          <p className="eyebrow">Mi cuenta</p>
          <h1>Notificaciones</h1>
          <p className="muted" role="status">
            {lista && (pendientes ? `${pendientes} sin leer` : 'Estás al día')}
          </p>
        </div>
        {pendientes > 0 && (
          <button className="btn" disabled={ocupado} onClick={() => ejecutar(api.leerNotificaciones)}>Marcar todas como leídas</button>
        )}
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          {error} {!lista && <button className="btn btn-sm" onClick={reintentar}>Reintentar</button>}
        </div>
      )}
      {!lista && !error && <p className="muted">Cargando notificaciones…</p>}
      {lista?.length === 0 && <div className="card empty">No tienes notificaciones.</div>}

      {lista?.length > 0 && (
        <ul className="card cta-lista">
          {lista.map((n) => (
            <li key={n.idNotificacion} className={n.leida ? '' : 'cta-nueva'}>
              <div className="cta-texto">
                <p>{!n.leida && <span className="pill pill-warn">Nueva</span>} {n.mensaje}</p>
                {n.medio && <p className="muted small">Por {n.medio}</p>}
              </div>
              <button className="btn btn-sm" disabled={ocupado} aria-label={`Marcar como ${n.leida ? 'no leída' : 'leída'}: ${n.mensaje}`}
                onClick={() => ejecutar(() => api.marcarNotificacion(n.idNotificacion, !n.leida))}>
                {n.leida ? 'Marcar no leída' : 'Marcar leída'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
