// Servidor: decisiones validadas, intentos simultáneos, versión con escritura condicional, origen y tamaño.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { almacenMemoria, ENV, req, cookieDe, ORIGEN } from './ayudas.js';
import { manejarEntrada, manejarSalida, MAX_INTENTOS, CLAVE_MIN_LARGO } from '../../netlify/lib/entrar.js';
import { manejarEscenarios, TOPE_CUERPO_BYTES } from '../../netlify/lib/escenarios.js';

const AHORA = Date.parse('2026-12-01T12:00:00Z');

function montar({ latencia = 0, env = ENV } = {}) {
  const almacen = almacenMemoria({ latencia });
  const intentos = almacenMemoria({ latencia });
  const api = (r) => manejarEscenarios(r, { env, almacen, ahora: () => new Date(AHORA) });
  const entrar = (clave, ip = '1.1.1.1', cuerpo = { clave }) =>
    manejarEntrada(req('POST', '/api/entrar', { cuerpo }), { env, almacenIntentos: intentos, ip, ahora: AHORA });
  return { almacen, intentos, api, entrar };
}
const sesion = async (ctx) => cookieDe(await ctx.entrar(ENV.CLAVE_EQUIPO));
const cuerpoNuevo = (extra = {}) => ({ nombre: 'Base', autor: 'Ana', decisiones: { finance: { dividendo: 0.5 } }, ...extra });
const crear = async (ctx, c) => (await ctx.api(req('POST', '/api/escenarios', { cookie: c, cuerpo: cuerpoNuevo() }))).json();

/* ---- punto 2: decisiones ---- */
test('el servidor rechaza con 400 claves __proto__, prototype y constructor a cualquier nivel', async () => {
  const ctx = montar();
  const c = await sesion(ctx);
  for (const crudo of [
    '{"nombre":"a","autor":"b","decisiones":{"__proto__":{"toString":null}}}',
    '{"nombre":"a","autor":"b","decisiones":{"finance":{"constructor":{"x":1}}}}',
    '{"nombre":"a","autor":"b","decisiones":{"celebrities":{"ofertas":{"prototype":1}}}}',
    '{"nombre":"a","autor":"b","decisiones":{"compensation":{"pctBase":{"na":3,"__proto__":{"a":1}}}}}',
  ]) {
    const r = await ctx.api(req('POST', '/api/escenarios', { cookie: c, crudo }));
    assert.equal(r.status, 400, crudo);
  }
  assert.equal(ctx.almacen.m.size, 0);
  assert.equal(String({}), '[object Object]');
});

test('el servidor rechaza decisiones fuera del esquema (claves, tipos y límites de las capturas)', async () => {
  const ctx = montar();
  const c = await sesion(ctx);
  for (const dec of [
    { inventada: 1 }, { finance: { dividendo: -1 } }, { finance: { emisionAcciones: 5001 } }, { finance: { recompraAcciones: 451 } },
    { compensation: { pctBase: { na: 99 } } }, { internetMarketing: { precio: { na: 'caro' } } }, { distribution: { envios: { na: { na: -1 } } } },
  ]) {
    const r = await ctx.api(req('POST', '/api/escenarios', { cookie: c, cuerpo: cuerpoNuevo({ decisiones: dec }) }));
    assert.equal(r.status, 400, JSON.stringify(dec));
    assert.ok((await r.json()).errores.length > 0);
  }
  assert.equal(ctx.almacen.m.size, 0);
});

/* ---- punto 3: intentos simultáneos y clave mínima ---- */
test('50 intentos fallidos simultáneos cuentan 50 y solo los primeros 5 llegan a comprobar la clave', async () => {
  const ctx = montar({ latencia: 2 });
  const rs = await Promise.all(Array.from({ length: 50 }, () => ctx.entrar('mala')));
  assert.equal(ctx.intentos.m.size, 50, 'un registro por intento');
  const estados = rs.map((r) => r.status);
  assert.ok(estados.filter((s) => s === 401).length <= MAX_INTENTOS, `401: ${estados.filter((s) => s === 401).length}`);
  assert.ok(estados.filter((s) => s === 429).length >= 50 - MAX_INTENTOS);
  assert.equal((await ctx.entrar(ENV.CLAVE_EQUIPO)).status, 429, 'ni la clave correcta entra bloqueado');
});

test('CLAVE_EQUIPO con menos de 12 caracteres: la entrada responde 503 sin revelar la clave', async () => {
  for (const corta of ['abc', 'a'.repeat(CLAVE_MIN_LARGO - 1)]) {
    const env = { ...ENV, CLAVE_EQUIPO: corta };
    const ctx = montar({ env });
    const r = await ctx.entrar(corta, '1.1.1.1');
    assert.equal(r.status, 503);
    const t = await r.text();
    assert.ok(t.includes('12'), 'dice la longitud mínima');
    assert.ok(!t.includes(corta), 'no revela la clave');
    assert.equal(r.headers.get('set-cookie'), null);
    assert.equal(ctx.intentos.m.size, 0);
  }
  const ok = montar({ env: { ...ENV, CLAVE_EQUIPO: 'a'.repeat(CLAVE_MIN_LARGO) } });
  assert.equal((await ok.entrar('a'.repeat(CLAVE_MIN_LARGO))).status, 200);
});

/* ---- punto 5: versión con escritura condicional ---- */
test('dos guardados simultáneos con la misma versión: uno gana y el otro recibe 409', async () => {
  const ctx0 = montar();
  assert.equal((await crear(ctx0, await sesion(ctx0))).version, 1, 'un escenario nuevo empieza en la versión 1');
  const lento = montar({ latencia: 3 });
  // Almacén con latencia: las dos lecturas ocurren antes de cualquier escritura.
  const c2 = await sesion(lento);
  const e2 = await crear(lento, c2);
  const guardar = (nombre) => lento.api(req('POST', '/api/escenarios', { cookie: c2, cuerpo: { id: e2.id, nombre, autor: 'Ana', decisiones: {}, version: e2.version } }));
  const rs = await Promise.all([guardar('x'), guardar('y')]);
  assert.deepEqual(rs.map((r) => r.status).sort(), [200, 409]);
  const perdedor = rs.find((r) => r.status === 409);
  const actual = (await perdedor.json()).actual;
  assert.equal(actual.version, 2);
  const guardado = await (await lento.api(req('GET', `/api/escenarios/${e2.id}`, { cookie: c2 }))).json();
  assert.equal(guardado.version, 2, 'la versión sube de uno en uno');
  assert.equal(guardado.nombre, actual.nombre);
});

test('guardados simultáneos con "forzar" se aplican uno tras otro: la versión sube en cada uno', async () => {
  const ctx = montar({ latencia: 3 });
  const c = await sesion(ctx);
  const e = await crear(ctx, c);
  const guardar = (n) => ctx.api(req('POST', '/api/escenarios', { cookie: c, cuerpo: { id: e.id, nombre: n, autor: 'Ana', decisiones: {}, forzar: true } }));
  const rs = await Promise.all([guardar('x'), guardar('y'), guardar('z')]);
  assert.deepEqual(rs.map((r) => r.status), [200, 200, 200]);
  const versiones = (await Promise.all(rs.map((r) => r.json()))).map((x) => x.version).sort();
  assert.deepEqual(versiones, [2, 3, 4]);
});

test('la versión es un entero y no depende de la hora', async () => {
  const ctx = montar();
  const c = await sesion(ctx);
  const e = await crear(ctx, c);
  const r = await ctx.api(req('POST', '/api/escenarios', { cookie: c, cuerpo: { id: e.id, nombre: 'a', autor: 'b', decisiones: {}, version: e.version } }));
  const g = await r.json();
  assert.equal(g.version, 2);
  assert.equal(g.actualizado, e.actualizado, 'con el reloj detenido la marca no cambia, pero la versión sí');
  const viejo = await ctx.api(req('POST', '/api/escenarios', { cookie: c, cuerpo: { id: e.id, nombre: 'a', autor: 'b', decisiones: {}, version: e.version } }));
  assert.equal(viejo.status, 409);
});

/* ---- punto 6: origen, Sec-Fetch-Site y Content-Type ---- */
test('toda solicitud que escribe exige Origin igual al del sitio (si falta, 403)', async () => {
  const ctx = montar();
  const c = await sesion(ctx);
  const e = await crear(ctx, c);
  const sinOrigen = { origin: null };
  const casos = [
    ['POST', '/api/escenarios', cuerpoNuevo()], ['POST', `/api/escenarios/${e.id}/duplicar`, { autor: 'a' }], ['DELETE', `/api/escenarios/${e.id}`, undefined],
  ];
  for (const [m, ruta, cuerpo] of casos) {
    assert.equal((await ctx.api(req(m, ruta, { cookie: c, cuerpo, cab: sinOrigen }))).status, 403, `${m} sin Origin`);
    assert.equal((await ctx.api(req(m, ruta, { cookie: c, cuerpo, cab: { origin: 'https://malo.test' } }))).status, 403, `${m} otro origen`);
  }
  assert.equal((await manejarEntrada(req('POST', '/api/entrar', { cuerpo: { clave: 'x' }, cab: sinOrigen }), { env: ENV, almacenIntentos: ctx.intentos, ip: '5.5.5.5', ahora: AHORA })).status, 403);
  assert.equal(manejarSalida(req('POST', '/api/salir', { cab: sinOrigen })).status, 403);
  assert.equal(manejarSalida(req('POST', '/api/salir', { cab: { origin: 'https://malo.test' } })).status, 403);
  assert.equal(manejarSalida(req('POST', '/api/salir')).status, 200);
  assert.equal(ctx.almacen.m.size, 1, 'nada se escribió ni borró');
});

test('Sec-Fetch-Site, si viene, debe ser same-origin', async () => {
  const ctx = montar();
  const c = await sesion(ctx);
  for (const v of ['cross-site', 'same-site', 'none']) {
    const r = await ctx.api(req('POST', '/api/escenarios', { cookie: c, cuerpo: cuerpoNuevo(), cab: { 'sec-fetch-site': v } }));
    assert.equal(r.status, 403, v);
  }
  assert.equal(manejarSalida(req('POST', '/api/salir', { cab: { 'sec-fetch-site': 'cross-site' } })).status, 403);
  assert.equal((await ctx.api(req('POST', '/api/escenarios', { cookie: c, cuerpo: cuerpoNuevo(), cab: { 'sec-fetch-site': 'same-origin' } }))).status, 201);
});

test('toda solicitud que escribe exige Content-Type: application/json (415)', async () => {
  const ctx = montar();
  const c = await sesion(ctx);
  const e = await crear(ctx, c);
  for (const tipo of [null, 'text/plain', 'application/x-www-form-urlencoded']) {
    assert.equal((await ctx.api(req('POST', '/api/escenarios', { cookie: c, cuerpo: cuerpoNuevo(), cab: { 'content-type': tipo } }))).status, 415, String(tipo));
    assert.equal((await ctx.api(req('DELETE', `/api/escenarios/${e.id}`, { cookie: c, cab: { 'content-type': tipo } }))).status, 415);
  }
  assert.equal(manejarSalida(req('POST', '/api/salir', { cab: { 'content-type': 'text/plain' } })).status, 415);
  assert.equal((await manejarEntrada(req('POST', '/api/entrar', { cuerpo: { clave: 'x' }, cab: { 'content-type': 'text/plain' } }), { env: ENV, almacenIntentos: ctx.intentos, ip: '6.6.6.6', ahora: AHORA })).status, 415);
});

test('un cuerpo inválido en la entrada no cuenta como intento fallido de clave', async () => {
  const ctx = montar();
  const enviar = (crudo) => manejarEntrada(req('POST', '/api/entrar', { crudo }), { env: ENV, almacenIntentos: ctx.intentos, ip: '7.7.7.7', ahora: AHORA });
  for (const crudo of ['{no es json', '', '[]', 'null', '{"clave":123}', '{}']) {
    const r = await enviar(crudo);
    assert.ok([400].includes(r.status), `${crudo} → ${r.status}`);
  }
  assert.equal(ctx.intentos.m.size, 0);
  assert.equal((await ctx.entrar('mala', '7.7.7.7')).status, 401);
  assert.equal(ctx.intentos.m.size, 1, 'una clave equivocada sí cuenta');
});

/* ---- punto 7: tope de tamaño ---- */
function cuerpoEnTrozos(n, tam, cuenta) {
  return new ReadableStream({
    pull(ctrl) {
      if (cuenta.leidos >= n) return ctrl.close();
      cuenta.leidos += 1;
      ctrl.enqueue(new TextEncoder().encode('x'.repeat(tam)));
    },
  });
}

test('se rechaza por Content-Length antes de leer el cuerpo', async () => {
  const ctx = montar();
  const c = await sesion(ctx);
  const cuenta = { leidos: 0 };
  const r = await ctx.api(new Request(ORIGEN + '/api/escenarios', {
    method: 'POST', duplex: 'half', body: cuerpoEnTrozos(40, 64 * 1024, cuenta),
    headers: { cookie: c, origin: ORIGEN, 'content-type': 'application/json', 'content-length': String(TOPE_CUERPO_BYTES + 1) },
  }));
  assert.equal(r.status, 413);
  assert.ok(cuenta.leidos <= 1, 'el cuerpo no se consumió (el 1 es el trozo que el propio ReadableStream precarga)');
  const e = await manejarEntrada(new Request(ORIGEN + '/api/entrar', { method: 'POST', body: '{"clave":"x"}', headers: { origin: ORIGEN, 'content-type': 'application/json', 'content-length': '999999' } }), { env: ENV, almacenIntentos: ctx.intentos, ip: '8.8.8.8', ahora: AHORA });
  assert.equal(e.status, 413);
  assert.equal(ctx.intentos.m.size, 0, 'un cuerpo demasiado grande no cuenta como intento');
});

test('sin Content-Length, el cuerpo se lee por trozos y se aborta al pasar el máximo', async () => {
  const ctx = montar();
  const c = await sesion(ctx);
  const cuenta = { leidos: 0 };
  const r = await ctx.api(new Request(ORIGEN + '/api/escenarios', {
    method: 'POST', duplex: 'half', body: cuerpoEnTrozos(400, 64 * 1024, cuenta),
    headers: { cookie: c, origin: ORIGEN, 'content-type': 'application/json' },
  }));
  assert.equal(r.status, 413);
  assert.ok(cuenta.leidos <= TOPE_CUERPO_BYTES / (64 * 1024) + 3, `se leyeron ${cuenta.leidos} trozos de 400`);
  const cuenta2 = { leidos: 0 };
  const e = await manejarEntrada(new Request(ORIGEN + '/api/entrar', { method: 'POST', duplex: 'half', body: cuerpoEnTrozos(400, 1024, cuenta2), headers: { origin: ORIGEN, 'content-type': 'application/json' } }), { env: ENV, almacenIntentos: ctx.intentos, ip: '8.8.8.9', ahora: AHORA });
  assert.equal(e.status, 413);
  assert.ok(cuenta2.leidos <= 5, `se leyeron ${cuenta2.leidos} trozos de 400`);
});

/* ---- limpieza del registro de intentos y mensaje del 429 ---- */
test('los registros vencidos de cualquier IP se limpian al registrar un intento', async () => {
  const ctx = montar();
  const viejo = AHORA - 16 * 60 * 1000;
  for (const ip of ['aaaa', 'bbbb', 'cccc']) for (let i = 0; i < 10; i++) await ctx.intentos.setJSON(`ip/${ip.repeat(8)}/${String(viejo - i).padStart(13, '0')}-x${i}`, { t: viejo });
  assert.equal(ctx.intentos.m.size, 30);
  await ctx.entrar('mala', '4.4.4.4');
  const quedan = [...ctx.intentos.m.keys()];
  assert.equal(quedan.length, 1, `quedan ${quedan.length}: solo el intento reciente`);
  assert.ok(Number(quedan[0].split('/').pop().split('-')[0]) > AHORA - 1000);
});

test('el almacén de intentos no crece sin tope con IP distintas a lo largo del tiempo', async () => {
  const intentos = almacenMemoria();
  let t = AHORA;
  for (let i = 0; i < 300; i++) {
    t += 60 * 1000; // un intento por minuto desde una IP distinta
    await manejarEntrada(req('POST', '/api/entrar', { cuerpo: { clave: 'mala' } }), { env: ENV, almacenIntentos: intentos, ip: `10.0.${i >> 8}.${i & 255}`, ahora: t });
  }
  assert.ok(intentos.m.size <= 20, `quedaron ${intentos.m.size} registros (ventana de 15 minutos = 15 intentos)`);
});

test('el 429 dice que el bloqueo es por IP y que compañeros en la misma red lo comparten', async () => {
  const ctx = montar();
  for (let i = 0; i < MAX_INTENTOS; i++) await ctx.entrar('mala');
  const r = await ctx.entrar('mala');
  assert.equal(r.status, 429);
  const { error } = await r.json();
  assert.match(error, /misma red/i);
  assert.match(error, /15 minutos/);
});
