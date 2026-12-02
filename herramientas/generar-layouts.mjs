// Lee datos/y12/crudo/dec-*.txt y escribe sitio/pantallas/layouts/<id>.json.
// El esquema guarda solo etiquetas, tipos de casilla y opciones de las listas.
// Las cifras (calculadas o guardadas) se quitan: el sitio las trae de /api/datos y del motor.
// Uso: node herramientas/generar-layouts.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CRUDO = path.join(RAIZ, 'datos/y12/crudo');
const SALIDA = path.join(RAIZ, 'sitio/pantallas/layouts');

export const PANTALLAS = [
  ['compensation', 'dec-01-comp-training.txt'],
  ['brandedProduction', 'dec-02-branded-production.txt'],
  ['productionFacilities', 'dec-03-production-facilities.txt'],
  ['distribution', 'dec-04-distribution-warehouse.txt'],
  ['internetMarketing', 'dec-05-internet-marketing.txt'],
  ['wholesaleMarketing', 'dec-06-wholesale-marketing.txt'],
  ['privateLabel', 'dec-07-private-label.txt'],
  ['celebrities', 'dec-08-celebrity-endorsements.txt'],
  ['corporateCitizenship', 'dec-09-corporate-citizenship.txt'],
  ['finance', 'dec-10-finance-cash-flow.txt'],
];

// Celdas de texto que en la captura son valores aunque no parezcan números.
const VALOR_TEXTO = {
  internetMarketing: /^(No|Yes)$/,
  corporateCitizenship: /^(No|Yes)$/,
  finance: /^(Low|Medium|High)$/,
  productionFacilities: /^\d+% \d+%$/,
  privateLabel: /^\$ [\d.]+ per pair$/,
  celebrities: /^(\w Company|\[unsigned\]|Year \d+|NOW)$/,
};
// Etiquetas que llevan una cifra de la partida dentro del texto: la celda entera pasa a ser una ranura
// y el texto lo arma la pantalla.
const ETIQUETA_DINAMICA = {
  finance: [/\$25\.72/, /interest\)/, /Year 11 dividend was/, /default risk ratio/],
};
// Pantallas cuya primera fila no es un encabezado de tabla.
const SIN_ENCABEZADO = { corporateCitizenship: [0] };

const NUM = String.raw`[-–+]?\s?\$?\s?[-–]?[\d,]+(?:\.\d+)?`;
const UNIDAD = String.raw`(?:\s?(?:%|★|k|mil\.|pairs?|models?|outlets?|weeks?))?`;
const RE_VALOR = new RegExp(`^${NUM}${UNIDAD}(?:\\s\\(.*\\))?$`);

export function esValor(t) {
  const s = t.trim();
  if (!s) return false;
  if (RE_VALOR.test(s)) return true;
  if (/^(Std|Sup) [-\d.]+$/.test(s)) return true;
  return false;
}

/** "a..b paso s" o literales separados por " ; " -> arreglo de textos */
export function expandirLista(def) {
  const salida = [];
  for (const seg of def.replace(/\(\d+ opciones\)/, '').split(' ; ')) {
    const m = seg.trim().match(/^([-+]?[\d.]+)(%?)\.\.([-+]?[\d.]+)%? paso ([\d.]+)%?$/);
    if (!m) { salida.push(seg.trim()); continue; }
    const dec = Math.max(...[m[1], m[4]].map((x) => (x.split('.')[1] || '').length));
    const [a, b, s] = [Number(m[1]), Number(m[3]), Number(m[4])];
    const n = Math.round((b - a) / s);
    for (let i = 0; i <= n; i++) salida.push((a + i * s).toFixed(dec) + m[2]);
  }
  return salida;
}

/** Parte una celda en partes: texto | {sel,dis} | {in,dis} | {btn} */
function partesDeCelda(texto, etiquetasFila, conValores) {
  const partes = [];
  const re = /\[(sel|in|btn)([^\]]*)\]/g;
  let i = 0, m;
  const metas = [];
  while ((m = re.exec(texto))) {
    if (m.index > i) partes.push(texto.slice(i, m.index));
    const dis = /\sdis$/.test(m[2]);
    const x = (m[2].split('->')[1] || m[2]).replace(/\sdis$/, '').trim();
    const extra = conValores ? { x } : {};
    if (m[1] === 'sel') partes.push({ sel: m[2].trim().split(' ')[0], dis, ...extra });
    else if (m[1] === 'in') partes.push({ in: true, dis, ...extra });
    else partes.push({ btn: true, ...extra });
    metas.push(partes.length - 1);
    i = m.index + m[0].length;
  }
  if (i < texto.length) partes.push(texto.slice(i));
  const tieneCtl = metas.length > 0;
  const salida = [];
  for (let k = 0; k < partes.length; k++) {
    let p = partes[k];
    if (typeof p === 'string') {
      p = p.replace(/\s+/g, ' ');
      if (tieneCtl && k > 0 && typeof partes[k - 1] === 'object') {
        // nombre accesible repetido tras la lista (p. ej. "Base Wage"): se quita
        const t = p.trim();
        let quitar = false;
        for (const e of etiquetasFila) {
          const nucleo = e.replace(/\s*\(.*$/, '').trim();
          if (nucleo.length < 6) continue;
          if (t === nucleo) { quitar = true; break; }
          if (t.startsWith(nucleo + ' ')) { p = ' ' + t.slice(nucleo.length).trim(); break; }
        }
        if (quitar) continue;
      }
      // "... = 16" al final: la cifra pasa a una ranura
      const mm = p.match(/^(.*= ?)(\$?[\d,]+(?:\.\d+)?k?)$/);
      if (mm) { if (mm[1].trim()) salida.push(mm[1]); salida.push(conValores ? { v: true, x: mm[2] } : { v: true }); continue; }
      const mt = p.match(/^(.*\s)(\$[\d,]+(?:\.\d+)?)$/);
      if (mt && mt[1].trim()) { salida.push(mt[1], conValores ? { v: true, x: mt[2] } : { v: true }); continue; }
    }
    salida.push(p);
  }
  return salida;
}

export function leerCaptura(texto) {
  const lineas = texto.split('\n');
  const cab = { listas: {}, conteos: null };
  let i = lineas.findIndex((l) => l.trim() === 'LISTS' || l.startsWith('LISTS ')) + 1;
  const iFilas = lineas.findIndex((l) => l.trim() === 'ROWS');
  const conteo = lineas.find((l) => l.startsWith('COUNTS '));
  if (conteo) {
    const c = conteo.match(/sel (\d+) inp (\d+) tables (\d+) outside (\d+)/);
    cab.conteos = { sel: +c[1], inp: +c[2], tablas: +c[3], fuera: +c[4] };
  }
  if (i > 0) {
    for (; i < iFilas; i++) {
      const m = lineas[i].match(/^(L\d+): (.*)$/);
      if (m) cab.listas[m[1]] = expandirLista(m[2]);
    }
  }
  const tablas = [];
  for (let j = iFilas + 1; j < lineas.length; j++) {
    const l = lineas[j];
    if (l.startsWith('## ')) { tablas.push({ titulo: l.slice(3).trim(), crudo: [] }); continue; }
    if (!l.trim() || !tablas.length || /^\(/.test(l) || l.startsWith('NOTA') || l.startsWith('PAGE') || l.startsWith('TITLE')) continue;
    tablas[tablas.length - 1].crudo.push(l);
  }
  return { ...cab, titulo: (texto.match(/^TITLE (.*?) - BSG/m) || [])[1], tablas };
}

/** Celdas crudas de una línea: [{s, texto}] */
export function celdasCrudas(linea) {
  return linea.replace(/^\|(?=\s)/, ' |').split(/\s\|(?=\s|$)/).map((c) => {
    c = c.trim();
    const m = c.match(/^<(\d+)>([\s\S]*)$/);
    return { s: m ? +m[1] : 1, texto: (m ? m[2] : c).trim() };
  });
}

export function construirLayout(id, texto, { conValores = false } = {}) {
  const cap = leerCaptura(texto);
  const reValor = VALOR_TEXTO[id];
  const reDin = ETIQUETA_DINAMICA[id] || [];
  const tablas = cap.tablas.map((t, ti) => {
    const filasCrudas = t.crudo.map(celdasCrudas);
    const ancho = Math.max(...filasCrudas.map((f) => f.reduce((a, c) => a + c.s, 0)));
    const k = filasCrudas[0].length >= 5 ? filasCrudas[0][filasCrudas[0].length - 1].s : 1;
    const filas = filasCrudas.map((f, ri) => {
      const etiquetas = f.map((c) => c.texto).filter((x) => x && !/\[(sel|in|btn)/.test(x));
      const celdas = f.map((c, ci) => {
        const dir = `${ti}.${ri}.${ci}`;
        let partes;
        if (/\[(sel|in|btn)/.test(c.texto)) partes = partesDeCelda(c.texto, etiquetas, conValores);
        else if ((reValor && reValor.test(c.texto)) || reDin.some((r) => r.test(c.texto)) || esValor(c.texto)) partes = [conValores ? { v: true, x: c.texto } : { v: true }];
        else partes = partesDeCelda(c.texto, [], conValores);
        // "Std -0.05" y similares: texto + ranura
        return { s: c.s, p: partes.filter((x) => x !== ''), };
      });
      // Filas con una sola celda por región en una tabla de regiones anchas: cada celda ocupa el ancho de la región.
      const i0 = celdas.findIndex((c) => c.p.some((x) => typeof x === 'object'));
      const cola = i0 >= 0 ? celdas.slice(i0) : [];
      if (k > 1 && cola.length === 4 && cola.every((c) => c.s === 1)) cola.forEach((c) => { c.s = k; });
      const suma = celdas.reduce((a, c) => a + c.s, 0);
      const pad = ancho - suma;
      if (pad > 0) {
        // Una etiqueta larga en una sola columna se ensancha sobre las columnas de grupo que sobran.
        const eti = celdas.find((c) => c.p.length && c.p.every((x) => typeof x === 'string'));
        const largo = eti && eti.s === 1 && eti.p.join('').length > 24 && celdas.indexOf(eti) === 0;
        if (largo && pad >= 2) { eti.s += pad - 1; celdas.unshift({ s: 1, p: [], pad: true }); }
        else celdas.unshift({ s: pad, p: [], pad: true });
      }
      const sinValores = celdas.every((c) => !c.p.some((p) => typeof p === 'object'));
      const h = (ri === 0 && !(SIN_ENCABEZADO[id] || []).includes(ti)) || (sinValores && celdas.filter((c) => !c.pad).length >= 2);
      return h ? { h: true, c: celdas } : { c: celdas };
    });
    return { titulo: t.titulo, ancho, filas };
  });
  return { id, titulo: cap.titulo, conteos: cap.conteos, listas: cap.listas, tablas };
}

// Filas ("tabla.fila") cuyas listas son rangos de competencia: esos rangos salen de base.listas (con sesión)
// y el cliente los arma en sitio/nucleo/competencia.js, así que no se publican en el esquema.
const FILAS_COMPETENCIA = {
  internetMarketing: ['2.15', '2.16'],
  wholesaleMarketing: ['2.10', '2.11', '2.12', '2.13', '2.14', '2.15', '2.16'],
};

/** Copia del layout sin las listas de competencia (para publicar). */
export function layoutPublicable(layout) {
  const quitar = new Set();
  const otras = new Set();
  const claves = new Set(FILAS_COMPETENCIA[layout.id] || []);
  layout.tablas.forEach((t, ti) => t.filas.forEach((f, ri) => f.c.forEach((c) => c.p.forEach((p) => {
    if (typeof p === 'object' && p.sel) (claves.has(`${ti}.${ri}`) ? quitar : otras).add(p.sel);
  }))));
  const listas = Object.fromEntries(Object.entries(layout.listas).filter(([k]) => !quitar.has(k) || otras.has(k)));
  return { ...layout, listas };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  fs.mkdirSync(SALIDA, { recursive: true });
  for (const [id, archivo] of PANTALLAS) {
    const layout = construirLayout(id, fs.readFileSync(path.join(CRUDO, archivo), 'utf8'));
    fs.writeFileSync(path.join(SALIDA, `${id}.json`), JSON.stringify(layoutPublicable(layout), null, 1) + '\n');
    console.log(id, layout.tablas.length, 'tablas');
  }
}
