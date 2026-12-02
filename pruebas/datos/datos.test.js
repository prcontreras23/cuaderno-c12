import { test } from 'node:test';
import assert from 'node:assert/strict';
import { manejarDatos } from '../../netlify/lib/datos.js';
import { crearToken } from '../../netlify/lib/sesion.js';
import { ENV, req } from '../escenarios/ayudas.js';

const ARCHIVOS = {
  'datos/y12/base.json': JSON.stringify({ anio: 12, dato: 'base' }),
  'datos/y12/decisiones-guardadas.json': JSON.stringify({ compensation: {} }),
};
const leerArchivo = async (ruta) => {
  if (!(ruta in ARCHIVOS)) throw new Error('no existe');
  return ARCHIVOS[ruta];
};
const AHORA = Date.parse('2026-12-01T12:00:00Z');
const llamar = (r, extra = {}) => manejarDatos(r, { env: ENV, leerArchivo, ahora: () => new Date(AHORA), ...extra });
const cookie = (ms = AHORA) => `bsg_sesion=${crearToken(ENV.SECRETO_SESION, ms)}`;

test('sin cookie la función de datos responde 401 y no entrega nada', async () => {
  const r = await llamar(req('GET', '/api/datos/y12'));
  assert.equal(r.status, 401);
  const t = await r.text();
  assert.ok(!t.includes('"dato"') && !t.includes('compensation'));
});

test('cookie falsa, de otro secreto o vencida: 401', async () => {
  for (const c of ['bsg_sesion=v1.9999999999.firma-falsa', 'bsg_sesion=basura', `bsg_sesion=${crearToken('otro-secreto-distinto-0123456789', AHORA)}`, cookie(AHORA - 8 * 24 * 3600 * 1000)]) {
    assert.equal((await llamar(req('GET', '/api/datos/y12', { cookie: c }))).status, 401, c.slice(0, 30));
  }
});

test('con sesión válida entrega base y decisiones, sin caché', async () => {
  const r = await llamar(req('GET', '/api/datos/y12', { cookie: cookie() }));
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('cache-control'), 'no-store');
  const d = await r.json();
  assert.equal(d.base.dato, 'base');
  assert.ok(d.decisiones.compensation);
});

test('rutas no previstas: 404; métodos distintos de GET: 405', async () => {
  for (const ruta of ['/api/datos/y13', '/api/datos/', '/api/datos/..%2f..%2fPLAN.md', '/api/datos/y12/extra', '/api/datos/constructor']) {
    assert.equal((await llamar(req('GET', ruta, { cookie: cookie() }))).status, 404, ruta);
  }
  assert.equal((await llamar(req('POST', '/api/datos/y12', { cookie: cookie(), cuerpo: {} }))).status, 405);
  assert.equal((await llamar(req('DELETE', '/api/datos/y12', { cookie: cookie() }))).status, 405);
});

test('sin SECRETO_SESION el servidor responde 500 (nunca entrega datos)', async () => {
  const r = await llamar(req('GET', '/api/datos/y12', { cookie: cookie() }), { env: {} });
  assert.equal(r.status, 500);
});

test('si falta un archivo responde 500 sin detalles', async () => {
  const r = await llamar(req('GET', '/api/datos/y12', { cookie: cookie() }), { leerArchivo: async () => { throw new Error('/ruta/interna'); } });
  assert.equal(r.status, 500);
  assert.ok(!(await r.text()).includes('/ruta/interna'));
});

test('/api/datos/sesion solo dice si hay sesión', async () => {
  const sin = await llamar(req('GET', '/api/datos/sesion'));
  assert.equal(sin.status, 200);
  assert.deepEqual(await sin.json(), { activa: false });
  const con = await llamar(req('GET', '/api/datos/sesion', { cookie: cookie() }));
  assert.deepEqual(await con.json(), { activa: true });
});
