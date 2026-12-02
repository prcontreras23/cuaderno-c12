// Límites de las casillas de texto: mínimo, máximo y paso salen del esquema compartido (src/escenarios/decisiones.js),
// que a su vez sigue lo que dicen las capturas de BSG. El máximo puede bajar según el estado (capacidad con horas extra,
// pares disponibles para envío), pero nunca subir sobre el del esquema.
import { limitesDe } from '../escenarios/index.js';
import { parseEntrada } from './modelo.js';
import { n0, n2 } from './formato.js';

/** { min, max, paso } de una casilla, con `dinamico` ({ max }) aplicado; null si la ruta no tiene regla de rango. */
export function limitesDeEntrada(ruta, dinamico, escala = 1) {
  const l = limitesDe(ruta);
  if (!l) return null;
  let max = l.max;
  if (dinamico && Number.isFinite(dinamico.max)) max = Math.min(max, Math.max(l.min, dinamico.max));
  return { min: l.min * escala, max: max * escala, paso: l.paso === undefined ? undefined : l.paso * escala };
}

const fmt = (x) => (Number.isInteger(x) ? n0(x) : n2(x));

/** Texto de una casilla → { ok, valor } o { ok: false, mensaje }. `escala` 100 para casillas en % que se guardan como fracción. */
export function interpretarEntrada(texto, lim, escala = 1) {
  const n = String(texto ?? '').trim() === '' ? NaN : parseEntrada(texto); // una casilla vacía no es 0
  if (Number.isNaN(n)) return { ok: false, mensaje: 'Escriba un número.' };
  if (lim) {
    if (n < lim.min - 1e-9 || n > lim.max + 1e-9) return { ok: false, mensaje: `El valor debe estar entre ${fmt(lim.min)} y ${fmt(lim.max)}.` };
    if (lim.paso) {
      const pasos = (n - lim.min) / lim.paso;
      if (Math.abs(pasos - Math.round(pasos)) > 1e-6) return { ok: false, mensaje: `El valor avanza de ${fmt(lim.paso)} en ${fmt(lim.paso)} desde ${fmt(lim.min)}.` };
    }
  }
  return { ok: true, valor: n / escala };
}

export const textoLimites = (lim) => (lim ? `Mínimo ${fmt(lim.min)}, máximo ${fmt(lim.max)}${lim.paso ? `, de ${fmt(lim.paso)} en ${fmt(lim.paso)}` : ''}` : '');
