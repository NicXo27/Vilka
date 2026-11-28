// =====================================================================
// Base de datos simulada en el navegador (localStorage).
// Sirve para usar y presentar la interfaz sin tener Spring Boot corriendo.
// Imita las reglas del SQL: claves primarias, UNIQUE, FKs y las acciones
// ON DELETE CASCADE / RESTRICT / SET NULL.
// =====================================================================
import { TABLES, pkFields, sameKey } from '../schema.js';
import { SEED } from './seed.js';

const KEY = 'vilka-mock-db-v1';
const clone = (o) => JSON.parse(JSON.stringify(o));

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.auditoria)) parsed.auditoria = clone(SEED.auditoria);
      return parsed;
    }
  } catch { /* sin almacenamiento: se usa la semilla */ }
  return clone(SEED);
}

let db = load();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* ignorar */ }
}

export function resetMock() {
  db = clone(SEED);
  save();
}

class DbError extends Error {
  constructor(message, status = 409) { super(message); this.status = status; }
}

const nowIso = () => new Date().toISOString().slice(0, 19);
const delay = (v) => new Promise((r) => setTimeout(() => r(clone(v)), 120));

const AUDIT_META = {
  usuarios: { tabla: 'Usuario', pk: 'idUsuario' },
  prendas: { tabla: 'Prenda', pk: 'idPrenda' },
  ofertas: { tabla: 'Oferta', pk: 'idOferta' },
  reembolsos: { tabla: 'Reembolso', pk: 'idReembolso' },
};

function sanitizeAudit(row) {
  if (!row) return null;
  const copy = clone(row);
  delete copy.contrasenia;
  return copy;
}

function recordAudit(targetDb, tKey, operacion, anterior, nuevo, rolBd = 'vilka_admin') {
  const meta = AUDIT_META[tKey];
  if (!meta) return;
  if (!Array.isArray(targetDb.auditoria)) targetDb.auditoria = [];
  const nextId = targetDb.auditoria.reduce((m, a) => Math.max(m, a.idAuditoria), 0) + 1;
  const datosAnteriores = sanitizeAudit(anterior);
  const datosNuevos = sanitizeAudit(nuevo);
  if (operacion === 'UPDATE' && anterior?.contrasenia !== nuevo?.contrasenia && datosNuevos) {
    datosNuevos.contrasenia_actualizada = true;
  }
  targetDb.auditoria.push({
    idAuditoria: nextId,
    tablaAfectada: meta.tabla,
    operacion,
    idRegistro: Number((nuevo || anterior)?.[meta.pk] ?? 0),
    rolBd,
    fechaEvento: nowIso(),
    datosAnteriores,
    datosNuevos,
  });
}

function checkRow(tKey, row, original) {
  const t = TABLES[tKey];
  const rows = db[tKey];
  for (const f of t.fields) {
    const v = row[f.name];
    if (f.required && (v === null || v === undefined || v === '')) {
      throw new DbError(`null value in column "${f.name}" violates not-null constraint`, 400);
    }
    if (f.ref && v !== null && v !== undefined) {
      const ref = TABLES[f.ref];
      const refPk = pkFields(ref)[0].name;
      if (!db[f.ref].some((r) => r[refPk] === v)) {
        throw new DbError(`La ${ref.singular} con ID ${v} no existe (violación de llave foránea en "${f.name}")`);
      }
    }
    if (f.unique && rows.some((r) => r !== original && r[f.name] === v)) {
      throw new DbError(`Ya existe un registro con ${f.label.toLowerCase()} = ${v} (restricción UNIQUE)`);
    }
  }
  if (rows.some((r) => r !== original && sameKey(t, r, row))) {
    throw new DbError(`Ya existe ${t.singular} con esa clave primaria`);
  }
}

export const mock = {
  list(tKey) {
    return delay(db[tKey]);
  },

  create(tKey, data) {
    const t = TABLES[tKey];
    const row = {};
    for (const f of t.fields) {
      if (f.auto) {
        row[f.name] = db[tKey].reduce((m, r) => Math.max(m, r[f.name]), 0) + 1;
      } else if (f.readonly && f.type === 'datetime') {
        row[f.name] = nowIso();
      } else {
        row[f.name] = data[f.name] ?? (f.default ?? null);
      }
    }
    checkRow(tKey, row, null);
    db[tKey].push(row);
    recordAudit(db, tKey, 'INSERT', null, row);
    save();
    return delay(row);
  },

  update(tKey, keyRow, data) {
    const t = TABLES[tKey];
    const original = db[tKey].find((r) => sameKey(t, r, keyRow));
    if (!original) throw new DbError('Registro no encontrado', 404);
    const snapshot = clone(original);
    const updated = { ...original };
    for (const f of t.fields) {
      if (!f.pk && !f.readonly && !f.auto && f.name in data) updated[f.name] = data[f.name];
    }
    checkRow(tKey, updated, original);
    if (JSON.stringify(snapshot) !== JSON.stringify(updated)) {
      recordAudit(db, tKey, 'UPDATE', snapshot, updated);
    }
    Object.assign(original, updated);
    save();
    return delay(original);
  },

  remove(tKey, keyRow) {
    // Trabajamos sobre una copia: si alguna FK con RESTRICT bloquea, no se toca nada
    const work = clone(db);
    const deleteIn = (k, match) => {
      const t = TABLES[k];
      const victims = work[k].filter(match);
      work[k] = work[k].filter((r) => !match(r));
      victims.forEach((v) => recordAudit(work, k, 'DELETE', v, null));
      if (pkFields(t).length !== 1) return victims.length;
      const pk = pkFields(t)[0].name;
      for (const v of victims) {
        const id = v[pk];
        for (const [ck, ct] of Object.entries(TABLES)) {
          for (const f of ct.fields.filter((x) => x.ref === k)) {
            const children = work[ck].filter((r) => r[f.name] === id);
            if (!children.length) continue;
            if (f.onDelete === 'restrict') {
              throw new DbError(`No se puede eliminar: ${t.singular} #${id} está referenciado en "${ct.label}" (ON DELETE RESTRICT)`);
            }
            if (f.onDelete === 'setnull') {
              if (f.required) {
                throw new DbError(`No se puede eliminar: "${ct.label}.${f.name}" es NOT NULL y la FK es ON DELETE SET NULL`);
              }
              children.forEach((c) => { c[f.name] = null; });
            } else {
              deleteIn(ck, (r) => r[f.name] === id);
            }
          }
        }
      }
      return victims.length;
    };
    const t = TABLES[tKey];
    const n = deleteIn(tKey, (r) => sameKey(t, r, keyRow));
    if (!n) throw new DbError('Registro no encontrado', 404);
    db = work;
    save();
    return delay(null);
  },

  // ---------------- vistas
  view(name) {
    const u = (id) => db.usuarios.find((x) => x.idUsuario === id);
    const p = (id) => db.prendas.find((x) => x.idPrenda === id);
    switch (name) {
      case 'detallePedidos':
        return delay(db.pedidos.flatMap((ped) =>
          db.detallesPedido.filter((d) => d.idPedido === ped.idPedido).map((d) => {
            const pr = p(d.idPrenda) || {};
            return {
              idPedido: ped.idPedido,
              clienteNombre: u(ped.idCliente)?.nombre,
              producto: pr.nombre, talla: pr.talla, color: pr.color,
              cantidad: d.cantidadSolicitada, subtotal: d.subtotal,
              fechaPedido: ped.fechaPedido,
            };
          })));
      case 'ventasCategoria':
        return delay(db.categorias.map((c) => {
          const prendas = db.prendas.filter((x) => x.idCategoria === c.idCategoria);
          const joined = prendas.flatMap((pr) => {
            const ds = db.detallesPedido.filter((d) => d.idPrenda === pr.idPrenda);
            return ds.length ? ds.map((d) => ({ pr, d })) : [{ pr, d: null }];
          });
          const sum = (fn) => joined.reduce((s, j) => s + (j.d ? fn(j.d) : 0), 0);
          const avg = joined.length ? joined.reduce((s, j) => s + j.pr.precio, 0) / joined.length : 0;
          return {
            categoria: c.nombreCategoria,
            totalPrendasCatalogo: prendas.length,
            unidadesVendidas: sum((d) => d.cantidadSolicitada),
            ingresosTotales: sum((d) => d.subtotal),
            precioPromedioPrenda: Math.round(avg * 100) / 100,
          };
        }).sort((a, b) => b.ingresosTotales - a.ingresosTotales));
      case 'prendasDisponibles':
        return delay(db.prendas.filter((x) => x.stock > 0).map(({ urlImagen, ...rest }) => rest));
      case 'clientesSeguridad':
        return delay(db.clientes.map((c) => ({ idCliente: c.idCliente, clienteNombre: u(c.idCliente)?.nombre, direccionEnvio: c.direccionEnvio })));
      default:
        throw new DbError('Vista desconocida', 404);
    }
  },

  auditoria(filtros = {}) {
    let rows = [...(db.auditoria || [])];
    if (filtros.tabla) rows = rows.filter((r) => r.tablaAfectada === filtros.tabla);
    if (filtros.operacion) rows = rows.filter((r) => r.operacion === filtros.operacion);
    if (filtros.rol) rows = rows.filter((r) => r.rolBd === filtros.rol);
    rows.sort((a, b) => String(b.fechaEvento).localeCompare(String(a.fechaEvento)) || b.idAuditoria - a.idAuditoria);
    return delay(rows);
  },

  eliminarAuditoria() {
    throw new DbError('Permiso denegado por PostgreSQL (DCL): permission denied for table auditoria (RNF-05: historial inmutable)', 403);
  },
};
