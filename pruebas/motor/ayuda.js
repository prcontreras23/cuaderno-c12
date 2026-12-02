// Ayuda común de las pruebas del motor: carga datos y compara "al redondeo que muestra la pantalla".
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { calcular } from '../../src/motor/index.js';
import { redondear, val } from '../../src/motor/util.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const leer = (ruta) => JSON.parse(readFileSync(join(raiz, ruta), 'utf8'));
export const base = leer('datos/y12/base.json');
export const decisiones = leer('datos/y12/decisiones-guardadas.json');
export const resultado = calcular(decisiones, base);
export const R = ['na', 'ea', 'ap', 'la'];

/**
 * Un chequeo: { id, calc, esperado, d, tol, pendiente }
 *  - d: decimales que muestra la pantalla; se compara redondear(calc, d) con el esperado.
 *  - tol: tolerancia en unidades del último dígito (0 = exacto). Solo se sube con una causa escrita.
 *  - pendiente: texto con la causa; el chequeo no rompe la corrida, queda como "todo".
 */
export function evaluar(checks) {
  const salida = { exactos: [], aproximados: [], pendientes: [], fallos: [] };
  for (const c of checks) {
    const calc = val(c.calc);
    const obtenido = typeof calc === 'number' ? redondear(calc, c.d ?? 0) : calc;
    let diff = 0;
    let ok;
    if (typeof calc === 'number' && typeof c.esperado === 'number') {
      const paso = 10 ** -(c.d ?? 0);
      diff = Math.round((obtenido - c.esperado) / paso);
      ok = diff === 0;
    } else ok = obtenido === c.esperado;
    const fila = { id: c.id, esperado: c.esperado, calculado: obtenido, bruto: calc, diff, tol: c.tol ?? 0, causa: c.causa };
    if (ok) salida.exactos.push(fila);
    else if (c.pendiente) salida.pendientes.push({ ...fila, causa: c.pendiente });
    else if (typeof diff === 'number' && Math.abs(diff) <= (c.tol ?? 0)) salida.aproximados.push(fila);
    else salida.fallos.push(fila);
  }
  return salida;
}

/** Expande un chequeo por región: esperados = [na, ea, ap, la]; null salta la región. */
export function porRegion(id, getter, esperados, d, extra = {}) {
  return R.map((r, i) => (esperados[i] === null || esperados[i] === undefined ? null : { id: `${id} [${r}]`, calc: getter(r), esperado: esperados[i], d, ...extra })).filter(Boolean);
}
export const formato = (x) => (typeof x === 'number' ? x.toLocaleString('en-US', { maximumFractionDigits: 4 }) : String(x));
