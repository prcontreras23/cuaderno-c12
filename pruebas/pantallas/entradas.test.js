// Límites de las casillas de texto en la interfaz: mínimo, máximo y paso de las capturas; rechazo de lo que sale de rango.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IDS, cargar, guardadas } from './comparar.js';
import { limitesDeEntrada, interpretarEntrada } from '../../sitio/nucleo/entradas.js';

test('todas las casillas de texto tienen mínimo y máximo (no negativas como mínimo)', async () => {
  const sin = [];
  let n = 0;
  for (const id of IDS) {
    const { modelo } = await cargar(id);
    for (const t of modelo.tablas) for (const f of t.filas) for (const c of f.celdas) for (const p of c.partes) {
      const ruta = p.tipo === 'in' ? p.ruta : p.tipo === 'valor' && p.e ? p.e : null;
      if (!ruta || p.dis) continue;
      n++;
      const lim = limitesDeEntrada(ruta, { max: p.max }, p.k === 'pct' ? 100 : 1);
      if (!lim || !(lim.min >= 0) || !Number.isFinite(lim.max)) sin.push(`${id} ${ruta}`);
    }
  }
  assert.ok(n > 40, `solo ${n} casillas revisadas`);
  assert.deepEqual(sin, []);
});

test('límites que dicen las capturas: emisión máx. 5,000, recompra máx. 450', () => {
  assert.deepEqual(limitesDeEntrada('finance.emisionAcciones'), { min: 0, max: 5000, paso: undefined });
  assert.deepEqual(limitesDeEntrada('finance.recompraAcciones'), { min: 0, max: 450, paso: undefined });
  const l = limitesDeEntrada('finance.emisionAcciones');
  assert.equal(interpretarEntrada('5,000', l).ok, true);
  assert.equal(interpretarEntrada('5001', l).ok, false);
  assert.equal(interpretarEntrada('-1', l).ok, false);
  assert.equal(interpretarEntrada('abc', l).ok, false);
  assert.equal(interpretarEntrada('', l).ok, false);
  assert.match(interpretarEntrada('451', limitesDeEntrada('finance.recompraAcciones')).mensaje, /entre 0 y 450/);
});

test('el máximo dinámico solo puede bajar, nunca subir sobre el del esquema', () => {
  assert.equal(limitesDeEntrada('brandedProduction.pares.na', { max: 4800 }).max, 4800);
  assert.equal(limitesDeEntrada('brandedProduction.pares.na', { max: 99999 }).max, 7200);
  assert.equal(limitesDeEntrada('brandedProduction.pares.na', { max: -5 }).max, 0);
});

test('horas extra hasta 20 %: los pares a fabricar no pasan de la capacidad total de la planta', async () => {
  const { modelo } = await cargar('brandedProduction');
  const pares = [];
  for (const t of modelo.tablas) for (const f of t.filas) for (const c of f.celdas) for (const p of c.partes) if (p.tipo === 'in' && p.ruta?.startsWith('brandedProduction.pares.')) pares.push(p);
  const na = pares.find((p) => p.ruta.endsWith('.na'));
  assert.equal(na.max, 4800);
  const l = limitesDeEntrada(na.ruta, { max: na.max });
  assert.equal(interpretarEntrada('4,800', l).ok, true);
  assert.equal(interpretarEntrada('4,801', l).ok, false);
});

test('envíos de distribución: el máximo es lo disponible en la planta', async () => {
  const { modelo } = await cargar('distribution');
  let visto = 0;
  for (const t of modelo.tablas) for (const f of t.filas) for (const c of f.celdas) for (const p of c.partes) {
    if (p.tipo === 'in' && p.ruta?.startsWith('distribution.envios.na.') && !p.dis) { assert.equal(p.max, 3787); visto++; }
  }
  assert.ok(visto >= 1);
});

test('casillas con paso: valores que no caen en el paso se rechazan', () => {
  const l = limitesDeEntrada('compensation.incentivo.na');
  assert.equal(interpretarEntrada('0.75', l).ok, true);
  assert.equal(interpretarEntrada('0.8', l).ok, false);
  assert.equal(interpretarEntrada('8.25', l).ok, false);
  const pct = limitesDeEntrada('estimados.rechazoMarca.na', null, 100);
  assert.equal(interpretarEntrada('6.1', pct, 100).valor, 0.061);
  assert.equal(interpretarEntrada('101', pct, 100).ok, false);
});

test('las decisiones guardadas cumplen todos los límites de la interfaz', async () => {
  const { validarDecisiones } = await import('../../src/escenarios/decisiones.js');
  assert.equal(validarDecisiones(guardadas).ok, true);
});

test('envíos y pares a fabricar no aceptan decimales en la interfaz', () => {
  for (const ruta of ['distribution.envios.na.ea', 'privateLabel.envios.ap.la', 'brandedProduction.pares.na']) {
    const l = limitesDeEntrada(ruta, { max: 4800 });
    assert.equal(interpretarEntrada('100', l).ok, true, ruta);
    assert.equal(interpretarEntrada('100.5', l).ok, false, ruta);
    assert.equal(interpretarEntrada('0.5', l).ok, false, ruta);
  }
});
