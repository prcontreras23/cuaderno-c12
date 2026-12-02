// `prueba:entrega` debe fallar si el armado de sitio/ falla (sin llegar a correr las pruebas).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

test('si herramientas/armar.mjs falla, prueba:entrega falla y lo dice', () => {
  const r = spawnSync(process.execPath, ['herramientas/prueba-entrega.mjs'], {
    cwd: RAIZ, encoding: 'utf8', env: { ...process.env, PRUEBA_ENTREGA_ARMAR: 'herramientas/no-existe.mjs' }, timeout: 60000,
  });
  assert.notEqual(r.status, 0, 'debe salir con código distinto de 0');
  assert.match(`${r.stdout}${r.stderr}`, /armado|armar/i);
  assert.doesNotMatch(r.stdout, /ENTREGA LISTA/);
});
