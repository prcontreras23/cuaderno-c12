// Utilidades puras del motor. Sin dependencias, sin red, sin DOM.
export const REGIONES = ['na', 'ea', 'ap', 'la'];

/** Redondeo "mitad hacia arriba" como el de las pantallas (evita 0.1+0.2 y 1.005). */
export function redondear(x, d = 0) {
  if (x === null || x === undefined || Number.isNaN(x)) return x;
  const f = 10 ** d;
  return (Math.sign(x) * Math.round(Math.abs(x) * f + 1e-9)) / f + 0; // + 0 evita -0
}
export const suma = (a) => a.reduce((s, x) => s + x, 0);
export const porRegion = (fn) => Object.fromEntries(REGIONES.map((r) => [r, fn(r)]));
export const sumaRegiones = (o) => suma(REGIONES.map((r) => o[r]));
// Una casilla vacía, de texto, NaN o infinita vale 0 (index.js avisa de las que no son números finitos).
export const num = (x) => (x === undefined || x === null || !Number.isFinite(Number(x)) ? 0 : Number(x));
export const piso = (x) => Math.floor(x + 1e-9);

/** Valor que el motor no puede calcular: lo marca para que la pantalla lo muestre como estimación. */
export const est = (valor, nota) => (nota ? { valor, estimado: true, nota } : { valor, estimado: true });
export const val = (x) => (x !== null && typeof x === 'object' && 'valor' in x ? x.valor : x);

/**
 * Memoiza por contenido de las decisiones (no por identidad del objeto): si la pantalla cambia una casilla
 * en el mismo objeto y vuelve a calcular, el resultado se recalcula. `base` se trata como constante.
 */
export function memo(fn) {
  const porBase = new WeakMap();
  return (dec, base, ...resto) => {
    if (resto.length) return fn(dec, base, ...resto);
    let cache = porBase.get(base);
    if (!cache) { cache = new Map(); porBase.set(base, cache); }
    const clave = JSON.stringify(dec);
    if (cache.has(clave)) return cache.get(clave);
    const r = fn(dec, base);
    if (cache.size >= 8) cache.delete(cache.keys().next().value);
    cache.set(clave, r);
    return r;
  };
}
export const divide = (a, b) => (b ? a / b : 0);
