// Arma el modelo de una pantalla (sin DOM): esquema + enlaces + decisiones + resultado del motor.
import { FORMATOS, leer, n0, n2 } from './formato.js';

/** "+3%" -> 3 · "1.00" -> 1 · "No" -> "No" */
export function parseOpcion(t) {
  const s = String(t).trim();
  return /^[+-]?[\d,]*\.?\d+%?$/.test(s) ? Number(s.replace(/[%,+]/g, '')) : s;
}

export function parseEntrada(t) {
  const n = Number(String(t).replace(/[$,%\s]/g, ''));
  return Number.isFinite(n) ? n : NaN;
}

function formatoEntrada(valor, f) {
  if (typeof valor !== 'number') return String(valor ?? '');
  if (f && FORMATOS[f]) return FORMATOS[f](valor);
  return Number.isInteger(valor) ? n0(valor) : n2(valor);
}

function textoOpcion(valor, opciones) {
  const i = opciones.findIndex((o) => {
    const p = parseOpcion(o);
    return typeof p === 'number' && typeof valor === 'number' ? Math.abs(p - valor) < 1e-9 : p === valor;
  });
  return i >= 0 ? opciones[i] : null;
}

/**
 * @param layout  JSON de sitio/pantallas/layouts (puede traer `x` con lo esperado, solo en pruebas)
 * @param enlaces módulo de la pantalla: { filas: { 't.r': { v(c)->[ranuras], ctl: [rutas] } }, opciones?(ruta, c), limites?(ruta, c)->{max} }
 * @param ctx     { r: resultado del motor, d: decisiones, b: base }
 */
export function construirModelo(layout, enlaces, ctx) {
  const c = { ...ctx, p: ctx.r.pantallas[layout.id] };
  const faltantes = [];
  const tablas = layout.tablas.map((t, ti) => ({
    titulo: t.titulo,
    filas: t.filas.map((f, ri) => {
      const clave = `${ti}.${ri}`;
      const en = enlaces.filas?.[clave] || {};
      const ranuras = en.v ? en.v(c) : [];
      const ctls = en.ctl ? (typeof en.ctl === 'function' ? en.ctl(c) : en.ctl) : [];
      let iv = 0, ic = 0;
      const celdas = f.c.map((cel) => ({
        s: cel.s,
        pad: !!cel.pad,
        partes: cel.p.map((p) => {
          if (typeof p === 'string') return { tipo: 'texto', t: p };
          if (p.v) {
            const k = iv++;
            const r = ranuras[k];
            if (r === undefined) { faltantes.push(`${clave}#${k}`); return { tipo: 'valor', t: '·', esperado: p.x }; }
            return typeof r === 'string' ? { tipo: 'valor', t: r, esperado: p.x } : { tipo: 'valor', ...r, esperado: p.x };
          }
          if (p.btn) {
            const k = iv++;
            return { tipo: 'btn', t: ranuras[k] ?? '', esperado: p.x };
          }
          const k = ic++;
          const def = ctls[k];
          const ruta = typeof def === 'string' ? def : def?.r;
          if (!ruta) { faltantes.push(`${clave}@${k}`); return { tipo: p.sel ? 'sel' : 'in', ruta: null, dis: !!p.dis, valor: '', opciones: [], esperado: p.x }; }
          const valor = leer(ctx.d, ruta);
          if (p.sel) {
            let opciones = enlaces.opciones?.(ruta, c) || layout.listas[p.sel] || [];
            let t = textoOpcion(valor, opciones);
            if (t === null) {
              t = typeof valor === 'number' ? String(valor) : String(valor ?? '');
              opciones = [...opciones, t];
            }
            return { tipo: 'sel', ruta, dis: !!p.dis, valor: t, opciones, lista: p.sel, esperado: p.x };
          }
          return { tipo: 'in', ruta, dis: !!p.dis, valor: formatoEntrada(valor, def?.f), max: enlaces.limites?.(ruta, c)?.max, esperado: p.x };
        }),
      }));
      return { h: !!f.h, celdas };
    }),
  }));
  return { id: layout.id, titulo: layout.titulo, tablas, faltantes };
}

/** Texto plano de una celda del modelo (para pruebas). */
export function textoDeCelda(cel) {
  return cel.partes.map((p) => (p.tipo === 'texto' ? p.t : p.tipo === 'valor' || p.tipo === 'btn' ? p.t : p.valor)).join('').replace(/\s+/g, ' ').trim();
}
