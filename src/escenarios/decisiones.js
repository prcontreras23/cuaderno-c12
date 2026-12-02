// Esquema cerrado de `decisiones` (forma documentada en src/motor/LEEME.md), validador y fusión segura.
// Lo usan el servidor (netlify/lib/escenarios.js) y el navegador (sitio/app.js, sitio/nucleo). Sin dependencias.
//
// Límites: salen de las capturas datos/y12/crudo/dec-*.txt cuando la pantalla los dice (listas desplegables,
// "Max. share issue = 5000k", "Max. share repurchase = 450 k", horas extra hasta 20 %). Donde la captura no
// los dice, la casilla solo exige un número no negativo (y un techo de cordura de TECHO, solo para evitar desbordes).
// Los rangos de competencia (internetMarketing.competencia.*, wholesaleMarketing.competencia.*) no van aquí: salen de
// base.listas, que solo llega con sesión, y los aplica el cliente (sitio/nucleo/competencia.js).
// pruebas/escenarios/decisiones.test.js comprueba este esquema contra base.listas y las listas de las pantallas.

export const REGIONES = ['na', 'ea', 'ap', 'la'];
export const PROHIBIDAS = ['__proto__', 'prototype', 'constructor'];
export const TECHO = 1e9; // techo de cordura para casillas "número ≥ 0" sin máximo en la captura
export const PROFUNDIDAD_MAX = 6;

const rango = (min, max, paso) => ({ t: 'rango', min, max, paso });
const lista = (...op) => ({ t: 'lista', op: op.flat() });
const numero = (min = 0, max = TECHO) => ({ t: 'num', min, max });
const secuencia = (a, b, paso) => Array.from({ length: Math.round((b - a) / paso) + 1 }, (_, i) => Math.round((a + i * paso) * 1e6) / 1e6);
const SINO = lista('No', 'Yes');
const PAGO = lista('None', 'N/A', '#1 $12,000k @ 8.2%', '#2 $69,300k @ 7.7%');

/** Una regla por región (na, ea, ap, la). `r` puede ser una regla o una función (región) → regla. */
const P = (r) => ({ k: 'obj', hijos: Object.fromEntries(REGIONES.map((x) => [x, typeof r === 'function' ? r(x) : r])) });
const O = (hijos) => ({ k: 'obj', hijos });

// Límites propios de cada región (de los máximos de las pantallas).
const porRegion = (v) => (x) => v[x];
const compra = porRegion({ na: rango(0, 1000, 250), ea: rango(0, 0, 250), ap: rango(0, 2000, 250), la: rango(0, 0, 250) });
const venta = porRegion({ na: rango(0, 4000, 250), ea: rango(0, 0, 250), ap: rango(0, 4000, 250), la: rango(0, 0, 250) });

export const ESQUEMA = O({
  _nota: { k: 'texto', max: 600 },
  compensation: O({
    pctBase: P(rango(-10, 15, 1)),
    incentivo: P(rango(0, 8, 0.25)),
    fringe: P(rango(0, 8000, 250)),
    bpTraining: P(lista(secuencia(0, 3000, 200), secuencia(3250, 7500, 250))),
    ratioSupervisores: P(lista(0, secuencia(10, 50, 5))),
    pctSupervisor: P(rango(-10, 15, 1)),
  }),
  brandedProduction: O({
    superiorPct: P(rango(0, 100, 2)),
    modelos: P(rango(50, 500, 50)),
    styling: P(lista(secuencia(0, 34, 2), secuencia(37, 100, 3))),
    tqm: P(rango(0, 5, 0.1)),
    // Horas extra hasta 20 % de la capacidad: el máximo exacto depende de la planta y del equipo (el motor y la
    // pantalla lo calculan); aquí va el máximo posible hoy (espacio de 6,000 × 1.2).
    pares: P(rango(0, 7200, 1)), // enteros en miles
    precioEstandar: rango(4.92, 6.92, 0.1),
    precioSuperior: rango(11.62, 13.62, 0.1),
  }),
  productionFacilities: O({
    compraNuevo: P(compra),
    compraReacondicionado: P(compra),
    venta: P(venta),
    opcionA: P(SINO), opcionB: P(SINO), opcionC: P(SINO), opcionD: P(SINO),
    construccion: P(rango(0, 5000, 1000)),
  }),
  distribution: O({
    envios: P(() => P(rango(0, TECHO, 1))), // enteros en miles
    liquidacionPct: P(lista(0, 25, 50, 75, 100)),
  }),
  internetMarketing: O({
    precio: P(numero()),
    buscador: P(rango(0, 20000, 250)),
    envioGratis: P(SINO),
    // Competencia: el rango exacto sale de base.listas y lo aplica solo el cliente (sitio/nucleo/competencia.js);
    // aquí solo hay una regla genérica para que el servidor y el módulo público no lleven cifras de la partida.
    competencia: O({
      precio: P(numero()),
      buscador: P(numero()),
      envioGratis: P(lista('None', 'Few', 'Some', 'Most', 'All')),
    }),
  }),
  wholesaleMarketing: O({
    precio: P(numero()),
    publicidad: P(rango(0, 30000, 500)),
    rebate: P(lista(0, secuencia(3, 15, 1))),
    entrega: P(lista(1, 2, 3, 4)),
    apoyoMinoristas: P(rango(0, 10000, 250)),
    competencia: O({
      sq: P(numero()), modelos: P(numero()), precio: P(numero()), publicidad: P(numero()),
      rebate: P(numero()), entrega: P(numero()), apoyo: P(numero()),
    }),
  }),
  privateLabel: O({
    superiorPct: P(rango(0, 100, 2)),
    styling: P(rango(0, 50, 2)),
    modelos: lista(100),
    envios: P(() => P(rango(0, TECHO, 1))), // enteros en miles
    precioOferta: P(numero()),
    incorporar: P(SINO),
  }),
  celebrities: O({
    ofertas: { k: 'dic', max: 20, valor: numero() },
    ganadas: { k: 'arr', max: 20 },
  }),
  corporateCitizenship: O({
    empaqueReciclado: SINO, etica: SINO, cafeteria: SINO, seguridad: SINO, codigoProveedores: SINO,
    eficienciaEnergetica: lista(0, 50, secuencia(75, 500, 25)),
    donacionMonto: rango(0, 10000, 1000),
    donacionPct: rango(0, 10, 1),
  }),
  finance: O({
    prestamo1: numero(), prestamo5: numero(), prestamo10: numero(),
    emisionAcciones: numero(0, 5000), // "Max. share issue in Y12 = 5000k"
    recompraAcciones: numero(0, 450), // "Max. share repurchase in Y12 = 450 k"
    dividendo: numero(),
    pagoAnticipado: O({ 1: PAGO, 2: PAGO }),
  }),
  estimados: O({
    _nota: { k: 'texto', max: 600 },
    paresInternet: P(numero()), demandaMayoreo: P(numero()), inventarioRequerido: P(numero()), tiendas: P(numero()),
    sqMarca: P(numero(0, 10)), sqPL: P(numero(0, 10)), // el S/Q va de 0.5 a 10.0 estrellas (0 = planta que no existe)
    rechazoMarca: P(numero(0, 1)), rechazoPL: P(numero(0, 1)), // tasa de rechazo, fracción
    productividad: P(numero()),
    opcionesAhorro: O({ A: P(numero()), B: P(numero()), C: P(numero()), D: P(numero()) }),
    imagen: numero(0, 100),
    credito: lista('D', 'C-', 'C', 'C+', 'B-', 'B', 'B+', 'A-', 'A', 'A+'),
  }),
});

/* ---------- reglas por casilla ---------- */

const esObjeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const propio = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const NOMBRE_CELEB = /^[\p{L}\p{N}][\p{L}\p{N} .'’-]{0,39}$/u;

/** Regla (hoja) de una ruta como "finance.emisionAcciones" o "brandedProduction.pares.na"; null si no existe. */
export function reglaDe(ruta) {
  let nodo = ESQUEMA;
  for (const k of String(ruta).split('.')) {
    if (!nodo || PROHIBIDAS.includes(k)) return null;
    if (nodo.k === 'obj') nodo = propio(nodo.hijos, k) ? nodo.hijos[k] : null;
    else if (nodo.k === 'dic') nodo = NOMBRE_CELEB.test(k) ? nodo.valor : null;
    else return null;
  }
  return nodo && nodo.k !== 'obj' ? nodo : null;
}

const casi = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));

/** null si `v` cumple la regla; si no, un texto que dice por qué. */
export function errorDeValor(regla, v) {
  if (!regla) return 'casilla desconocida';
  if (regla.t === 'lista') return regla.op.some((o) => (typeof o === 'number' && typeof v === 'number' ? casi(o, v) : o === v)) ? null : `debe ser uno de: ${regla.op.join(', ')}`;
  if (typeof v !== 'number' || !Number.isFinite(v)) return 'debe ser un número';
  if (v < regla.min || v > regla.max) return `debe estar entre ${regla.min} y ${regla.max}`;
  if (regla.t === 'rango' && regla.paso) {
    const pasos = (v - regla.min) / regla.paso;
    if (!casi(pasos, Math.round(pasos))) return `debe avanzar de ${regla.paso} en ${regla.paso} desde ${regla.min}`;
  }
  return null;
}

/** Atributos para una casilla de texto: { min, max, paso } (paso solo si lo dice la captura). */
export function limitesDe(ruta) {
  const r = reglaDe(ruta);
  if (!r || r.t === 'lista') return null;
  return { min: r.min, max: r.max, paso: r.t === 'rango' ? r.paso : undefined };
}

/* ---------- validación ---------- */

/** Rechaza `__proto__`, `prototype` y `constructor` como clave, a cualquier nivel (y recorrido acotado). */
export function clavesProhibidas(v, nivel = 0, ruta = '') {
  if (nivel > PROFUNDIDAD_MAX + 2) return `${ruta || 'decisiones'}: demasiado profundo`;
  if (Array.isArray(v)) {
    for (let i = 0; i < v.length; i++) { const e = clavesProhibidas(v[i], nivel + 1, `${ruta}[${i}]`); if (e) return e; }
  } else if (esObjeto(v)) {
    for (const k of Object.keys(v)) {
      if (PROHIBIDAS.includes(k)) return `${ruta ? ruta + '.' : ''}${k}: clave no permitida`;
      const e = clavesProhibidas(v[k], nivel + 1, ruta ? `${ruta}.${k}` : k);
      if (e) return e;
    }
  }
  return null;
}

function validarNodo(nodo, v, ruta, nivel, errores) {
  if (errores.length >= 10) return;
  if (nivel > PROFUNDIDAD_MAX) { errores.push(`${ruta}: demasiado profundo`); return; }
  if (nodo.k === 'obj') {
    if (!esObjeto(v)) { errores.push(`${ruta || 'decisiones'}: debe ser un objeto`); return; }
    for (const k of Object.keys(v)) {
      if (!propio(nodo.hijos, k)) { errores.push(`${ruta ? ruta + '.' : ''}${k}: casilla desconocida`); continue; }
      validarNodo(nodo.hijos[k], v[k], ruta ? `${ruta}.${k}` : k, nivel + 1, errores);
    }
  } else if (nodo.k === 'texto') {
    if (typeof v !== 'string' || v.length > nodo.max) errores.push(`${ruta}: debe ser un texto de hasta ${nodo.max} caracteres`);
  } else if (nodo.k === 'dic') {
    if (!esObjeto(v)) { errores.push(`${ruta}: debe ser un objeto`); return; }
    const claves = Object.keys(v);
    if (claves.length > nodo.max) errores.push(`${ruta}: máximo ${nodo.max} entradas`);
    for (const k of claves.slice(0, nodo.max)) {
      if (!NOMBRE_CELEB.test(k)) { errores.push(`${ruta}.${k}: nombre no válido`); continue; }
      const e = errorDeValor(nodo.valor, v[k]);
      if (e) errores.push(`${ruta}.${k}: ${e}`);
    }
  } else if (nodo.k === 'arr') {
    if (!Array.isArray(v) || v.length > nodo.max) { errores.push(`${ruta}: debe ser una lista de hasta ${nodo.max} nombres`); return; }
    v.forEach((x, i) => { if (typeof x !== 'string' || !NOMBRE_CELEB.test(x)) errores.push(`${ruta}[${i}]: nombre no válido`); });
  } else {
    const e = errorDeValor(nodo, v);
    if (e) errores.push(`${ruta}: ${e}`);
  }
}

/**
 * Valida `decisiones` contra el esquema cerrado. Devuelve { ok, errores[] }.
 * Las claves ausentes se aceptan (el cliente fusiona sobre lo guardado en BSG); las desconocidas se rechazan.
 */
export function validarDecisiones(d) {
  if (!esObjeto(d)) return { ok: false, errores: ['Las decisiones deben ser un objeto.'] };
  const mala = clavesProhibidas(d);
  if (mala) return { ok: false, errores: [mala] };
  const errores = [];
  validarNodo(ESQUEMA, d, '', 0, errores);
  return { ok: errores.length === 0, errores };
}

/* ---------- fusión segura ---------- */

function copiarNodo(nodo, origen, destino) {
  if (nodo.k === 'obj') {
    if (!esObjeto(origen)) return destino;
    for (const k of Object.keys(nodo.hijos)) {
      if (!propio(origen, k)) continue;
      const hijo = nodo.hijos[k];
      if (hijo.k === 'obj') {
        const base = propio(destino, k) && esObjeto(destino[k]) ? destino[k] : {};
        destino[k] = copiarNodo(hijo, origen[k], base);
      } else if (hijo.k === 'dic') {
        destino[k] = copiarNodo(hijo, origen[k], propio(destino, k) && esObjeto(destino[k]) ? destino[k] : {});
      } else if (hijo.k === 'arr') {
        if (Array.isArray(origen[k])) destino[k] = origen[k].filter((x) => typeof x === 'string' && NOMBRE_CELEB.test(x)).slice(0, hijo.max);
      } else if (typeof origen[k] === 'number' || typeof origen[k] === 'string') destino[k] = origen[k];
    }
    return destino;
  }
  if (nodo.k === 'dic' && esObjeto(origen)) {
    for (const k of Object.keys(origen).slice(0, nodo.max)) {
      if (PROHIBIDAS.includes(k) || !NOMBRE_CELEB.test(k)) continue;
      if (typeof origen[k] === 'number') Object.defineProperty(destino, k, { value: origen[k], enumerable: true, writable: true, configurable: true });
    }
  }
  return destino;
}

/**
 * Copia sobre `destino` solo las propiedades propias y permitidas por el esquema (nunca recorre el prototipo
 * ni toca `__proto__`, `prototype` ni `constructor`). Devuelve `destino`.
 */
export function fusionar(destino, origen) {
  return copiarNodo(ESQUEMA, origen, destino);
}
