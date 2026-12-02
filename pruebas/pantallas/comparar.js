// Compara el modelo de cada pantalla con su captura (datos/y12/crudo/dec-*.txt).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PANTALLAS, construirLayout } from '../../herramientas/generar-layouts.mjs';
import { construirModelo } from '../../sitio/nucleo/modelo.js';
import { calcular } from '../../src/motor/index.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const leerJson = (r) => JSON.parse(fs.readFileSync(path.join(RAIZ, r), 'utf8'));

export const IDS = PANTALLAS.map(([id]) => id);
export const base = leerJson('datos/y12/base.json');
export const guardadas = leerJson('datos/y12/decisiones-guardadas.json');

export const norm = (s) => String(s ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').replace(/\s*★/g, '★').trim();

export function capturaDe(id) {
  const archivo = PANTALLAS.find(([i]) => i === id)[1];
  return fs.readFileSync(path.join(RAIZ, 'datos/y12/crudo', archivo), 'utf8');
}

export async function cargar(id, decisiones = guardadas) {
  const layoutConX = construirLayout(id, capturaDe(id), { conValores: true });
  const enlaces = (await import(`../../sitio/pantallas/${id}.js`)).default;
  const r = calcular(structuredClone(decisiones), base);
  const modelo = construirModelo(layoutConX, enlaces, { r, d: decisiones, b: base });
  return { layout: layoutConX, enlaces, modelo, resultado: r };
}

/** Lista de diferencias y conteos de una pantalla frente a su captura. */
export async function compararPantalla(id) {
  const { layout, modelo } = await cargar(id);
  const difs = [];
  const detalle = []; // diferencias de cifras calculadas, en forma estructurada: { fila, n, motor, captura }
  let sel = 0, inp = 0;
  const listasEsperadas = layout.listas;
  modelo.tablas.forEach((t, ti) => t.filas.forEach((f, ri) => {
   let n = 0; // orden de la cifra dentro de la fila
   f.celdas.forEach((c) => c.partes.forEach((p) => {
    const dir = `${ti}.${ri}`;
    if (p.tipo === 'valor' || p.tipo === 'btn') {
      n++;
      if (p.esperado !== undefined && norm(p.t) !== norm(p.esperado)) { difs.push(`${dir} valor: «${p.t}» ≠ captura «${p.esperado}»`); detalle.push({ fila: dir, n, motor: norm(p.t), captura: norm(p.esperado) }); }
    } else if (p.tipo === 'sel' || p.tipo === 'in') {
      if (p.tipo === 'sel') sel++; else inp++;
      if (p.esperado !== undefined && norm(p.valor) !== norm(p.esperado)) difs.push(`${dir} casilla ${p.ruta}: «${p.valor}» ≠ captura «${p.esperado}»`);
      if (p.tipo === 'sel' && p.lista) {
        const esp = listasEsperadas[p.lista].map(norm);
        const tiene = p.opciones.map(norm);
        const extra = tiene.filter((o) => !esp.includes(o));
        if (extra.length) difs.push(`${dir} opciones añadidas en ${p.ruta}: ${extra.join(', ')}`);
      }
    }
  }));
  }));
  return { id, difs, detalle, faltantes: modelo.faltantes, sel, inp, conteos: layout.conteos };
}
