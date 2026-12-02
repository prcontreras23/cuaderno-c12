// Las cifras que el motor no logra igualar a BSG (costo de pares rechazados) salen marcadas como estimadas en la interfaz.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cargar } from './comparar.js';
import { evaluar } from '../motor/ayuda.js';
import { chequeosBranded } from '../motor/esperados.js';

test('Cost of Rejected Pairs: N.A. y A-P en miles y A-P por par salen marcados como estimados', async () => {
  const { modelo, resultado } = await cargar('brandedProduction');
  const fila = modelo.tablas.flatMap((t) => t.filas).find((f) => f.celdas.some((c) => c.partes.some((p) => p.tipo === 'texto' && /Cost of Rejected Pairs/.test(p.t))));
  assert.ok(fila, 'fila de Cost of Rejected Pairs');
  const valores = fila.celdas.flatMap((c) => c.partes).filter((p) => p.tipo === 'valor');
  assert.equal(valores.length, 8); // [miles, $/par] × 4 plantas
  const [naMiles, naPar, , , apMiles, apPar, eaMiles, laPar] = [valores[0], valores[1], valores[2], valores[3], valores[4], valores[5], valores[2], valores[7]];
  assert.equal(naMiles.estimado, true, 'N.A. miles');
  assert.equal(apMiles.estimado, true, 'A-P miles');
  assert.equal(apPar.estimado, true, 'A-P por par');
  assert.ok(!eaMiles.estimado && !laPar.estimado, 'las plantas que no existen no se marcan');
  assert.equal(naMiles.t.replace(/\s/g, ''), '$5,915');
  assert.equal(naPar.t.includes('1.56'), true);
  // y el motor lo declara
  assert.equal(resultado.pantallas.brandedProduction.porPlanta.na.costoRechazados.miles.estimado, true);
});

test('esas tres cifras son justo las pendientes de esperados.js', async () => {
  const { resultado } = await cargar('brandedProduction');
  const r = evaluar(chequeosBranded(resultado));
  assert.deepEqual(r.pendientes.map((p) => p.id).sort(), ['Cost of Rejected Pairs $/par [ap]', 'Cost of Rejected Pairs $000s [ap]', 'Cost of Rejected Pairs $000s [na]'].sort());
  assert.deepEqual(r.fallos, []);
});
