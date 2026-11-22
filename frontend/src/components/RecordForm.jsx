import { useState } from 'react';
import { TABLES, pkFields, refLabel } from '../schema.js';
import { formatValue } from '../format.js';

// Convierte lo que hay en el <input> al tipo que espera el backend
function toApi(f, raw) {
  if (raw === '' || raw === undefined) return null;
  switch (f.type) {
    case 'int':
    case 'fk':
      return parseInt(raw, 10);
    case 'decimal':
      return Number(raw);
    case 'bool':
      return Boolean(raw);
    default:
      return raw;
  }
}

function initialValues(t, row) {
  const v = {};
  for (const f of t.fields) {
    if (row && f.type === 'password') v[f.name] = ''; // vacío = conservar la actual
    else if (row) v[f.name] = row[f.name] ?? (f.type === 'bool' ? false : '');
    else v[f.name] = f.default ?? (f.type === 'bool' ? false : '');
  }
  return v;
}

export default function RecordForm({ tableKey, row, ctx, onSubmit, onCancel }) {
  const t = TABLES[tableKey];
  const editing = Boolean(row);
  const [values, setValues] = useState(() => initialValues(t, row));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState(null);

  const visible = t.fields.filter((f) => (editing ? true : !f.auto && !f.readonly));
  const set = (name, val) => setValues((v) => ({ ...v, [name]: val }));

  function validate() {
    const e = {};
    for (const f of visible) {
      if (f.auto || f.readonly || (editing && f.pk)) continue;
      const raw = values[f.name];
      const empty = raw === '' || raw === null || raw === undefined;
      const keepPassword = editing && f.type === 'password';
      if (f.required && empty && !keepPassword) { e[f.name] = 'Campo obligatorio'; continue; }
      if (empty) continue;
      if (f.type === 'int' || f.type === 'decimal') {
        const n = Number(raw);
        if (Number.isNaN(n)) e[f.name] = 'Debe ser un número';
        else if (f.min !== undefined && n < f.min) e[f.name] = `Debe ser mayor o igual a ${f.min}`;
        else if (f.max !== undefined && n > f.max) e[f.name] = `Debe ser menor o igual a ${f.max}`;
        else if (f.type === 'int' && !Number.isInteger(n)) e[f.name] = 'Debe ser un número entero';
      }
      if (f.maxLength && String(raw).length > f.maxLength) e[f.name] = `Máximo ${f.maxLength} caracteres`;
      if (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) e[f.name] = 'Correo no válido';
      if (f.validate) {
        const msg = f.validate(raw);
        if (msg) e[f.name] = msg;
      }
    }
    if (!Object.keys(e).length && t.validateRow) {
      const msg = t.validateRow(values);
      if (msg) e._row = msg;
    }
    setErrors(e);
    return !Object.keys(e).length;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    setServerError(null);
    if (!validate()) return;
    const data = {};
    for (const f of t.fields) {
      if (f.auto || f.readonly) continue;
      if (editing && f.pk) continue;
      if (editing && f.type === 'password' && !values[f.name]) continue;
      data[f.name] = toApi(f, values[f.name]);
    }
    setSaving(true);
    try {
      await onSubmit(data);
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function renderInput(f) {
    const disabled = f.auto || f.readonly || (editing && f.pk);
    const id = `f-${f.name}`;
    const common = { id, name: f.name, disabled, 'aria-invalid': Boolean(errors[f.name]) };

    if (disabled) {
      const shown = f.type === 'fk' ? refLabel(f.ref, row?.[f.name], ctx) : formatValue(f, row?.[f.name]);
      return <input {...common} value={shown} readOnly />;
    }

    switch (f.type) {
      case 'fk': {
        const refT = TABLES[f.ref];
        const refPk = pkFields(refT)[0].name;
        const options = ctx[f.ref] || [];
        return (
          <select {...common} value={values[f.name] ?? ''} onChange={(e) => set(f.name, e.target.value)}>
            <option value="">{f.required ? 'Seleccione…' : '(ninguno)'}</option>
            {options.map((o) => (
              <option key={o[refPk]} value={o[refPk]}>
                {o[refPk]} — {refLabel(f.ref, o[refPk], ctx)}
              </option>
            ))}
          </select>
        );
      }
      case 'select':
        return (
          <select {...common} value={values[f.name] ?? ''} onChange={(e) => set(f.name, e.target.value)}>
            <option value="">{f.required ? 'Seleccione…' : '(ninguno)'}</option>
            {f.options.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
          </select>
        );
      case 'bool':
        return (
          <label className="switch">
            <input type="checkbox" {...common} checked={Boolean(values[f.name])} onChange={(e) => set(f.name, e.target.checked)} />
            <span>{values[f.name] ? 'Sí' : 'No'}</span>
          </label>
        );
      case 'textarea':
        return <textarea {...common} rows={3} value={values[f.name] ?? ''} onChange={(e) => set(f.name, e.target.value)} />;
      case 'int':
      case 'decimal':
        return (
          <input {...common} type="number" inputMode={f.type === 'int' ? 'numeric' : 'decimal'}
            step={f.step ?? 1} min={f.min} max={f.max}
            value={values[f.name] ?? ''} onChange={(e) => set(f.name, e.target.value)} />
        );
      case 'date':
        return <input {...common} type="date" value={(values[f.name] || '').slice(0, 10)} onChange={(e) => set(f.name, e.target.value)} />;
      case 'password':
        return <input {...common} type="password" autoComplete="new-password" placeholder={editing ? 'Dejar vacío para no cambiarla' : ''} value={values[f.name] ?? ''} onChange={(e) => set(f.name, e.target.value)} />;
      case 'email':
        return <input {...common} type="email" value={values[f.name] ?? ''} onChange={(e) => set(f.name, e.target.value)} />;
      default:
        return <input {...common} type="text" value={values[f.name] ?? ''} onChange={(e) => set(f.name, e.target.value)} />;
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="form-grid">
        {visible.map((f) => (
          <div key={f.name} className={`field ${f.type === 'textarea' ? 'span-2' : ''}`}>
            <label htmlFor={`f-${f.name}`}>
              {f.label}{f.required && !(editing && f.pk) && <span className="req" aria-hidden> *</span>}
              {f.pk && <span className="tag">PK</span>}
              {f.ref && <span className="tag tag-fk">FK</span>}
            </label>
            {renderInput(f)}
            {errors[f.name] && <small className="err">{errors[f.name]}</small>}
          </div>
        ))}
      </div>
      {errors._row && <div className="alert alert-error">{errors._row}</div>}
      {serverError && <div className="alert alert-error"><strong>La base de datos rechazó la operación:</strong> {serverError}</div>}
      <div className="form-actions">
        <button type="button" className="btn" onClick={onCancel}>Cancelar</button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Guardando…' : editing ? 'Guardar cambios' : 'Crear'}
        </button>
      </div>
    </form>
  );
}
