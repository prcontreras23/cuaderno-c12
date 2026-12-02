import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resultado, evaluar, formato } from './ayuda.js';
import * as E from './esperados.js';

const pantallas = [
  ['Compensation & Training', E.chequeosCompensation],
  ['Branded Production', E.chequeosBranded],
  ['Production Facilities', E.chequeosFacilities],
  ['Distribution & Warehouse', E.chequeosDistribution],
  ['Internet Marketing', E.chequeosInternet],
  ['Wholesale Marketing', E.chequeosWholesale],
  ['Private-Label Operations', E.chequeosPrivateLabel],
  ['Celebrity Endorsements', E.chequeosCelebrities],
  ['Corporate Citizenship', E.chequeosCitizenship],
  ['Finance & Cash Flow', E.chequeosFinance],
  ['Panel de proyecciones', E.chequeosProyecciones],
  ['Estado de resultados', E.chequeosEstado],
];

for (const [nombre, fn] of pantallas) {
  const res = evaluar(fn(resultado));
  const total = res.exactos.length + res.aproximados.length + res.pendientes.length + res.fallos.length;
  test(`${nombre}: ${res.exactos.length} exactas, ${res.aproximados.length} con tolerancia declarada, ${res.pendientes.length} pendientes de ${total}`, () => {
    const detalle = res.fallos.map((f) => `${f.id}: BSG ${formato(f.esperado)} · motor ${formato(f.calculado)} (bruto ${formato(f.bruto)}, dif ${f.diff})`);
    assert.deepEqual(detalle, []);
  });
  if (res.pendientes.length) {
    test(`${nombre}: cifras pendientes`, { todo: res.pendientes.map((p) => `${p.id} (BSG ${formato(p.esperado)} · motor ${formato(p.calculado)}): ${p.causa}`).join(' | ') }, () => {
      assert.fail('hay cifras pendientes de explicar');
    });
  }
}
