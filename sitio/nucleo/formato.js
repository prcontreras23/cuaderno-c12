// Formato de cifras igual al de las pantallas de BSG. Todo devuelve texto.

/** Redondeo de mitad hacia arriba (en valor absoluto), sin -0. */
export function redondear(x, d = 0) {
  const f = 10 ** d;
  const r = Math.sign(x) * Math.round(Math.abs(x) * f + 1e-9) / f;
  return r === 0 ? 0 : r;
}

/** Número, venga o no marcado como estimado ({valor, estimado}). */
export const val = (x) => (x !== null && typeof x === 'object' && 'valor' in x ? x.valor : x);
export const esEstimado = (x) => !!(x && typeof x === 'object' && x.estimado);

function conMiles(n, d) {
  const r = redondear(n, d);
  const [ent, dec] = Math.abs(r).toFixed(d).split('.');
  const t = ent.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (dec ? '.' + dec : '');
  return (r < 0 ? '-' : '') + t;
}

const num = (x) => Number(val(x)) || 0;

export const n0 = (x) => conMiles(num(x), 0);
export const n1 = (x) => conMiles(num(x), 1);
export const n2 = (x) => conMiles(num(x), 2);
export const n3 = (x) => conMiles(num(x), 3);
/** "$1,234" (o "$ 1,234" con sp) */
export const usd = (x, d = 0, sp = false) => {
  const t = conMiles(num(x), d);
  return t.startsWith('-') ? `-$${sp ? ' ' : ''}${t.slice(1)}` : `$${sp ? ' ' : ''}${t}`;
};
/** porcentaje: x ya viene en % (11.1 -> "11.1%") */
export const pct = (x, d = 1) => `${conMiles(num(x), d)}%`;
/** fracción a porcentaje (0.061 -> "6.1%") */
export const pctF = (x, d = 1) => pct(num(x) * 100, d);
export const pares = (x) => `${n0(x)} pairs`;
export const sq = (x, sp = true) => `${n1(x)}${sp ? ' ' : ''}★`;
/** signo explícito: +1.5% */
export const mas = (t) => (t.startsWith('-') ? t : `+${t}`);

export const P = ['na', 'ea', 'ap', 'la'];
/** Una entrada por región. */
export const R = (fn) => P.map((p, i) => fn(p, i));
/** Dos o más ranuras por región (aplana). */
export const R2 = (fn) => P.flatMap((p, i) => fn(p, i));

/** Rutas de control por región: reg('compensation.pctBase') -> 4 rutas. f = formato de las casillas de texto. */
export const reg = (ruta, f) => P.map((p) => (f ? { r: `${ruta}.${p}`, f } : `${ruta}.${p}`));

/** Ranura editable de una cifra estimada: texto mostrado + ruta de decisiones.estimados.* que la fija. */
export const est = (t, ruta, k = 'n') => ({ t, e: ruta, k });

export const FORMATOS = { n0, n1, n2, n3 };

export function leer(obj, ruta) {
  let x = obj;
  for (const k of String(ruta).split('.')) { if (x == null) return undefined; x = x[k]; }
  return x;
}
export function escribir(obj, ruta, valor) {
  const ks = String(ruta).split('.');
  let x = obj;
  for (let i = 0; i < ks.length - 1; i++) { x[ks[i]] ??= {}; x = x[ks[i]]; }
  x[ks[ks.length - 1]] = valor;
}
