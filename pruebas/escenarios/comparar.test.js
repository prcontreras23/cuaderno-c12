import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comparar } from '../../src/escenarios/comparar.js';

test('devuelve solo las casillas que difieren', () => {
  const a = { decisiones: { P: { NA: { pares: 100, precio: 50 }, EA: { pares: 10 } }, F: { div: 1 } } };
  const b = { decisiones: { P: { NA: { pares: 120, precio: 50 }, EA: { pares: 10 } }, F: { div: 1 } } };
  assert.deepEqual(comparar(a, b), [{ casilla: 'P.NA.pares', a: 100, b: 120 }]);
});

test('iguales: lista vacía', () => {
  const a = { decisiones: { x: [1, { y: 2 }], z: null } };
  assert.deepEqual(comparar(a, structuredClone(a)), []);
});

test('casillas que existen en un solo escenario aparecen con undefined', () => {
  const r = comparar({ decisiones: { a: 1 } }, { decisiones: { b: 2 } });
  assert.deepEqual(r, [{ casilla: 'a', a: 1, b: undefined }, { casilla: 'b', a: undefined, b: 2 }]);
});

test('arreglos, tipos distintos y vacíos', () => {
  const r = comparar({ decisiones: { l: [1, 2], n: '1', v: {} } }, { decisiones: { l: [1, 3], n: 1, v: [] } });
  assert.deepEqual(r.map((x) => x.casilla), ['l.1', 'n', 'v']);
  assert.deepEqual(comparar(null, undefined), []);
});
