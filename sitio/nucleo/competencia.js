// Supuestos sobre la competencia: sus rangos salen de base.listas (llega con sesión), nunca del código público.
// El esquema compartido solo exige un número no negativo en estas casillas; el rango exacto se aplica aquí.

// ruta sin región → [rama en base.listas, decimales con que la captura de BSG muestra la lista]
const CAMPOS = {
  'internetMarketing.competencia.precio': ['internetMarketing', 'precio', 2],
  'internetMarketing.competencia.buscador': ['internetMarketing', 'buscador', 0],
  'wholesaleMarketing.competencia.sq': ['wholesaleMarketing', 'sq', 1],
  'wholesaleMarketing.competencia.modelos': ['wholesaleMarketing', 'modelos', 0],
  'wholesaleMarketing.competencia.precio': ['wholesaleMarketing', 'precio', 2],
  'wholesaleMarketing.competencia.publicidad': ['wholesaleMarketing', 'publicidad', 0],
  'wholesaleMarketing.competencia.rebate': ['wholesaleMarketing', 'rebate', 2],
  'wholesaleMarketing.competencia.entrega': ['wholesaleMarketing', 'entrega', 1],
  'wholesaleMarketing.competencia.apoyo': ['wholesaleMarketing', 'apoyo', 0],
};

const sinRegion = (ruta) => String(ruta).split('.').slice(0, -1).join('.');
export const esCompetencia = (ruta) => Object.hasOwn(CAMPOS, sinRegion(ruta));

function regla(ruta, base) {
  const region = String(ruta).split('.').at(-1);
  const campo = esCompetencia(ruta) ? CAMPOS[sinRegion(ruta)] : null;
  if (!campo) return null;
  const r = base?.listas?.[campo[0]]?.competencia?.[campo[1]]?.[region];
  return r && r.tipo === 'rango' ? { ...r, dec: campo[2] } : null;
}

/** Opciones de la lista desplegable (texto, como las muestra BSG) o undefined si la ruta no es de competencia. */
export function opcionesCompetencia(ruta, base) {
  const r = regla(ruta, base);
  if (!r) return undefined;
  const n = Math.round((r.max - r.min) / r.paso);
  return Array.from({ length: n + 1 }, (_, i) => (r.min + i * r.paso).toFixed(r.dec));
}

/** null si el valor cabe en el rango de la competencia (o la ruta no es de competencia); si no, un texto que dice por qué. */
export function errorCompetencia(ruta, valor, base) {
  if (!esCompetencia(ruta)) return null;
  const r = regla(ruta, base);
  if (!r) return 'No hay rango de competencia para esta casilla.';
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return 'Escriba un número.';
  const e = 1e-6 * Math.max(1, Math.abs(valor));
  if (valor < r.min - e || valor > r.max + e) return `El valor debe estar entre ${r.min} y ${r.max}.`;
  const pasos = (valor - r.min) / r.paso;
  if (Math.abs(pasos - Math.round(pasos)) > 1e-6) return `El valor avanza de ${r.paso} en ${r.paso} desde ${r.min}.`;
  return null;
}
