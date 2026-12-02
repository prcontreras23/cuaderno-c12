// Utilidades puras del motor. Sin dependencias, sin red, sin DOM.
export const REGIONES = ['na', 'ea', 'ap', 'la'];

/** Redondeo "mitad hacia arriba" como el de las pantallas (evita 0.1+0.2 y 1.005). */
export function redondear(x, d = 0) {
  if (x === null || x === undefined || Number.isNaN(x)) return x;
  const f = 10 ** d;
  return (Math.sign(x) * Math.round(Math.abs(x) * f + 1e-9)) / f;
}
export const suma = (a) => a.reduce((s, x) => s + x, 0);
export const porRegion = (fn) => Object.fromEntries(REGIONES.map((r) => [r, fn(r)]));
export const sumaRegiones = (o) => suma(REGIONES.map((r) => o[r]));
export const num = (x) => (x === undefined || x === null || Number.isNaN(Number(x)) ? 0 : Number(x));
export const piso = (x) => Math.floor(x + 1e-9);

/** Valor que el motor no puede calcular: lo marca para que la pantalla lo muestre como estimación. */
export const est = (valor, nota) => (nota ? { valor, estimado: true, nota } : { valor, estimado: true });
export const val = (x) => (x !== null && typeof x === 'object' && 'valor' in x ? x.valor : x);

/** Memoiza por (decisiones, base): las funciones de pantalla se llaman unas a otras. */
export function memo(fn) {
  const cache = new WeakMap();
  return (dec, base, ...resto) => {
    if (resto.length) return fn(dec, base, ...resto);
    let porBase = cache.get(dec);
    if (!porBase) { porBase = new WeakMap(); cache.set(dec, porBase); }
    if (!porBase.has(base)) porBase.set(base, fn(dec, base));
    return porBase.get(base);
  };
}
export const divide = (a, b) => (b ? a / b : 0);
