// =====================================================================
// Cliente de la API REST de Spring Boot.
// Convención de rutas (ver README.md para el detalle):
//   GET    /api/{recurso}             -> lista
//   POST   /api/{recurso}             -> crea   (body JSON)
//   PUT    /api/{recurso}/{id}        -> actualiza
//   DELETE /api/{recurso}/{id}        -> elimina
//   Claves compuestas: /api/{recurso}/{id1}/{id2}
// =====================================================================
import { TABLES, VIEWS, pkOf } from './schema.js';
import { mock } from './data/mockDb.js';

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

async function http(method, path, body) {
  let res;
  try {
    res = await fetch(`${BASE}/${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. ¿Está corriendo Spring Boot en el puerto 8080?');
  }
  if (!res.ok) {
    let msg = `Error ${res.status}`;
    try {
      const text = await res.text();
      try {
        const j = JSON.parse(text);
        msg = j.message || j.error || j.detail || msg;
      } catch {
        if (text) msg = text;
      }
    } catch { /* sin cuerpo */ }
    throw new Error(msg);
  }
  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

const keyPath = (t, row) => pkOf(t, row).map(encodeURIComponent).join('/');

// Ejecuta la llamada simulada como promesa para que los errores lleguen igual
const run = (fn) => { try { return Promise.resolve(fn()); } catch (e) { return Promise.reject(e); } };

export const api = {
  list: (tKey) =>
    USE_MOCK ? run(() => mock.list(tKey)) : http('GET', TABLES[tKey].endpoint),

  create: (tKey, data) =>
    USE_MOCK ? run(() => mock.create(tKey, data)) : http('POST', TABLES[tKey].endpoint, data),

  update: (tKey, row, data) =>
    USE_MOCK
      ? run(() => mock.update(tKey, row, data))
      : http('PUT', `${TABLES[tKey].endpoint}/${keyPath(TABLES[tKey], row)}`, data),

  remove: (tKey, row) =>
    USE_MOCK
      ? run(() => mock.remove(tKey, row))
      : http('DELETE', `${TABLES[tKey].endpoint}/${keyPath(TABLES[tKey], row)}`),

  view: (vKey) =>
    USE_MOCK ? run(() => mock.view(vKey)) : http('GET', VIEWS[vKey].endpoint),
};
