import { test } from 'node:test';
import assert from 'node:assert/strict';
import { almacenMemoria, ENV, req, cookieDe } from './ayudas.js';
import { manejarEntrada, manejarSalida, MAX_INTENTOS, VENTANA_MS } from '../../netlify/lib/entrar.js';
import { manejarEscenarios, TOPE_DECISIONES_BYTES } from '../../netlify/lib/escenarios.js';
import { crearToken } from '../../netlify/lib/sesion.js';

function montar() {
  const almacen = almacenMemoria();
  const intentos = almacenMemoria();
  let t = Date.parse('2026-12-01T12:00:00Z');
  const reloj = { avanzar: (ms) => { t += ms; }, ms: () => t };
  const api = (r) => manejarEscenarios(r, { env: ENV, almacen, ahora: () => new Date(t) });
  const entrar = (clave, ip = '1.1.1.1') =>
    manejarEntrada(req('POST', '/api/entrar', { cuerpo: { clave } }), { env: ENV, almacenIntentos: intentos, ip, ahora: t });
  return { almacen, intentos, reloj, api, entrar };
}

async function sesion(ctx) {
  const r = await ctx.entrar(ENV.CLAVE_EQUIPO);
  assert.equal(r.status, 200);
  return cookieDe(r);
}

const DEC = { brandedProduction: { pares: { na: 100 } }, finance: { dividendo: 0.5 } };
const nuevo = (cookie, ctx, extra = {}) =>
  ctx.api(req('POST', '/api/escenarios', { cookie, cuerpo: { nombre: 'Base', autor: 'Ana', decisiones: DEC, ...extra } }));

test('sin cookie todo responde 401', async () => {
  const ctx = montar();
  const id = '00000000-0000-4000-8000-000000000000';
  for (const [m, ruta, cuerpo] of [
    ['GET', '/api/escenarios'], ['GET', `/api/escenarios/${id}`], ['DELETE', `/api/escenarios/${id}`],
    ['POST', '/api/escenarios', { nombre: 'x', autor: 'y', decisiones: {} }],
    ['POST', `/api/escenarios/${id}/duplicar`, { autor: 'y' }],
  ]) {
    const r = await ctx.api(req(m, ruta, { cuerpo }));
    assert.equal(r.status, 401, `${m} ${ruta}`);
  }
  assert.equal(ctx.almacen.m.size, 0);
});

test('clave incorrecta: 401, cuenta el intento y no entrega cookie', async () => {
  const ctx = montar();
  const r = await ctx.entrar('mala');
  assert.equal(r.status, 401);
  assert.equal(r.headers.get('set-cookie'), null);
  assert.equal(ctx.intentos.m.size, 1, 'un registro por intento fallido');
  await ctx.entrar('mala');
  assert.equal(ctx.intentos.m.size, 2);
});

test('límite de intentos por IP, con ventana y sin afectar a otras IP', async () => {
  const ctx = montar();
  for (let i = 0; i < MAX_INTENTOS; i++) assert.equal((await ctx.entrar('mala')).status, 401);
  const bloqueada = await ctx.entrar(ENV.CLAVE_EQUIPO); // aun la correcta se bloquea
  assert.equal(bloqueada.status, 429);
  assert.ok(Number(bloqueada.headers.get('retry-after')) > 0);
  assert.equal((await ctx.entrar(ENV.CLAVE_EQUIPO, '2.2.2.2')).status, 200);
  ctx.reloj.avanzar(VENTANA_MS + 1000);
  assert.equal((await ctx.entrar(ENV.CLAVE_EQUIPO)).status, 200);
});

test('entrada correcta: cookie HttpOnly, Secure, SameSite=Lax, con vencimiento; reinicia el contador', async () => {
  const ctx = montar();
  await ctx.entrar('mala');
  const r = await ctx.entrar(ENV.CLAVE_EQUIPO);
  const c = r.headers.get('set-cookie');
  for (const parte of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Max-Age=']) assert.ok(c.includes(parte), parte);
  assert.equal(ctx.intentos.m.size, 0);
  assert.ok(!c.includes(ENV.CLAVE_EQUIPO));
});

test('sin configurar el servidor falla cerrado', async () => {
  const ctx = montar();
  const r = await manejarEntrada(req('POST', '/api/entrar', { cuerpo: { clave: '' } }),
    { env: {}, almacenIntentos: ctx.intentos, ip: '1.1.1.1' });
  assert.equal(r.status, 500);
  const r2 = await manejarEscenarios(req('GET', '/api/escenarios', { cookie: 'bsg_sesion=x' }), { env: {}, almacen: ctx.almacen });
  assert.equal(r2.status, 500);
});

test('cookie alterada, de otro secreto o vencida se rechaza', async () => {
  const ctx = montar();
  const c = await sesion(ctx);
  const [nombre, valor] = c.split('=');
  const p = valor.split('.');
  const alteradas = [
    `${nombre}=${p[0]}.${Number(p[1]) + 99999}.${p[2]}`,
    `${nombre}=${valor}x`,
    `${nombre}=${p[0]}.${p[1]}.`,
    `${nombre}=${crearToken('otro-secreto', ctx.reloj.ms())}`,
    `${nombre}=basura`,
    `${nombre}=${crearToken(ENV.SECRETO_SESION, ctx.reloj.ms() - 10 * 24 * 3600 * 1000)}`,
  ];
  for (const a of alteradas) assert.equal((await ctx.api(req('GET', '/api/escenarios', { cookie: a }))).status, 401, a);
  assert.equal((await ctx.api(req('GET', '/api/escenarios', { cookie: c }))).status, 200);
});

test('la sesión vence con el tiempo', async () => {
  const ctx = montar();
  const c = await sesion(ctx);
  ctx.reloj.avanzar(8 * 24 * 3600 * 1000);
  assert.equal((await ctx.api(req('GET', '/api/escenarios', { cookie: c }))).status, 401);
});

test('salir borra la cookie', () => {
  assert.ok(manejarSalida(req('POST', '/api/salir')).headers.get('set-cookie').includes('Max-Age=0'));
});

test('guardar, leer, listar: decisiones se devuelven tal cual', async () => {
  const ctx = montar();
  const c = await sesion(ctx);
  const r = await nuevo(c, ctx);
  assert.equal(r.status, 201);
  const e = await r.json();
  assert.equal(e.anio, 12);
  assert.deepEqual(Object.keys(e).sort(), ['actualizado', 'anio', 'autor', 'creado', 'decisiones', 'id', 'nombre', 'version']);
  assert.deepEqual(e.decisiones, DEC);
  const leido = await (await ctx.api(req('GET', `/api/escenarios/${e.id}`, { cookie: c }))).json();
  assert.deepEqual(leido, e);
  const lista = (await (await ctx.api(req('GET', '/api/escenarios', { cookie: c }))).json()).escenarios;
  assert.equal(lista.length, 1);
  assert.equal(lista[0].id, e.id);
  assert.equal('decisiones' in lista[0], false);
  assert.equal((await ctx.api(req('GET', '/api/escenarios/00000000-0000-4000-8000-000000000000', { cookie: c }))).status, 404);
  assert.equal((await ctx.api(req('GET', '/api/escenarios/../x', { cookie: c }))).status, 404);
  assert.equal((await ctx.api(req('GET', '/api/escenarios/no-valido', { cookie: c }))).status, 400);
});

test('actualizar con la misma versión funciona, sube la versión y cambia la marca', async () => {
  const ctx = montar();
  const c = await sesion(ctx);
  const e = await (await nuevo(c, ctx)).json();
  ctx.reloj.avanzar(5000);
  const r = await ctx.api(req('POST', '/api/escenarios', { cookie: c, cuerpo: {
    id: e.id, nombre: 'Base v2', autor: 'Ana', decisiones: { finance: { dividendo: 1 } }, version: e.version } }));
  assert.equal(r.status, 200);
  const g = await r.json();
  assert.equal(g.nombre, 'Base v2');
  assert.equal(g.creado, e.creado);
  assert.notEqual(g.actualizado, e.actualizado);
  assert.deepEqual(g.decisiones, { finance: { dividendo: 1 } });
  assert.equal(g.version, e.version + 1);
});

test('conflicto 409 si el escenario cambió; "forzar" permite sobrescribir', async () => {
  const ctx = montar();
  const c = await sesion(ctx);
  const e = await (await nuevo(c, ctx)).json();
  ctx.reloj.avanzar(5000);
  const otro = await ctx.api(req('POST', '/api/escenarios', { cookie: c, cuerpo: {
    id: e.id, nombre: 'Base', autor: 'Luis', decisiones: { finance: { dividendo: 2 } }, version: e.version } }));
  assert.equal(otro.status, 200);
  const r = await ctx.api(req('POST', '/api/escenarios', { cookie: c, cuerpo: {
    id: e.id, nombre: 'Base', autor: 'Ana', decisiones: { finance: { dividendo: 3 } }, version: e.version } }));
  assert.equal(r.status, 409);
  const cuerpo = await r.json();
  assert.deepEqual(cuerpo.actual.decisiones, { finance: { dividendo: 2 } });
  const sin = await ctx.api(req('POST', '/api/escenarios', { cookie: c, cuerpo: { id: e.id, nombre: 'B', autor: 'Ana', decisiones: {} } }));
  assert.equal(sin.status, 409);
  const f = await ctx.api(req('POST', '/api/escenarios', { cookie: c, cuerpo: {
    id: e.id, nombre: 'Base', autor: 'Ana', decisiones: { finance: { dividendo: 3 } }, version: e.version, forzar: true } }));
  assert.equal(f.status, 200);
  assert.deepEqual((await f.json()).decisiones, { finance: { dividendo: 3 } });
});

test('guardar sobre un escenario borrado responde 404', async () => {
  const ctx = montar();
  const c = await sesion(ctx);
  const r = await ctx.api(req('POST', '/api/escenarios', { cookie: c, cuerpo: {
    id: '00000000-0000-4000-8000-000000000000', nombre: 'a', autor: 'b', decisiones: {} } }));
  assert.equal(r.status, 404);
});

test('duplicar y borrar', async () => {
  const ctx = montar();
  const c = await sesion(ctx);
  const e = await (await nuevo(c, ctx)).json();
  const d = await ctx.api(req('POST', `/api/escenarios/${e.id}/duplicar`, { cookie: c, cuerpo: { autor: 'Luis' } }));
  assert.equal(d.status, 201);
  const copia = await d.json();
  assert.notEqual(copia.id, e.id);
  assert.equal(copia.nombre, 'Base (copia)');
  assert.equal(copia.autor, 'Luis');
  assert.deepEqual(copia.decisiones, e.decisiones);
  const sinAutor = await ctx.api(req('POST', `/api/escenarios/${e.id}/duplicar`, { cookie: c, cuerpo: {} }));
  assert.equal(sinAutor.status, 400);
  assert.equal((await ctx.api(req('POST', '/api/escenarios/00000000-0000-4000-8000-000000000000/duplicar', { cookie: c, cuerpo: { autor: 'a' } }))).status, 404);

  assert.equal((await ctx.api(req('DELETE', `/api/escenarios/${e.id}`, { cookie: c }))).status, 200);
  assert.equal((await ctx.api(req('GET', `/api/escenarios/${e.id}`, { cookie: c }))).status, 404);
  assert.equal((await ctx.api(req('DELETE', `/api/escenarios/${e.id}`, { cookie: c }))).status, 404);
  const lista = (await (await ctx.api(req('GET', '/api/escenarios', { cookie: c }))).json()).escenarios;
  assert.deepEqual(lista.map((x) => x.id), [copia.id]);
});

test('tope de tamaño de decisiones (200 KB)', async () => {
  const ctx = montar();
  const c = await sesion(ctx);
  assert.equal((await nuevo(c, ctx)).status, 201);
  const grande = { t: 'a'.repeat(TOPE_DECISIONES_BYTES + 1) };
  assert.equal((await nuevo(c, ctx, { decisiones: grande })).status, 413);
  const enorme = { t: 'a'.repeat(400 * 1024) };
  assert.equal((await nuevo(c, ctx, { decisiones: enorme })).status, 413);
  assert.equal(ctx.almacen.m.size, 1);
});

test('validación de campos y del cuerpo', async () => {
  const ctx = montar();
  const c = await sesion(ctx);
  assert.equal((await nuevo(c, ctx, { nombre: '  ' })).status, 400);
  assert.equal((await nuevo(c, ctx, { autor: undefined })).status, 400);
  assert.equal((await nuevo(c, ctx, { nombre: 'n'.repeat(81) })).status, 400);
  assert.equal((await nuevo(c, ctx, { decisiones: [1] })).status, 400);
  assert.equal((await nuevo(c, ctx, { decisiones: 'x' })).status, 400);
  assert.equal((await ctx.api(req('POST', '/api/escenarios', { cookie: c, crudo: '{no', cab: { 'content-type': 'application/json' } }))).status, 400);
  assert.equal((await ctx.api(req('POST', '/api/escenarios', { cookie: c, crudo: '{}', cab: { 'content-type': 'text/plain' } }))).status, 415);
  assert.equal(ctx.almacen.m.size, 0);
});

test('origen distinto en peticiones que escriben se rechaza', async () => {
  const ctx = montar();
  const c = await sesion(ctx);
  const r = await ctx.api(req('POST', '/api/escenarios', { cookie: c, cab: { origin: 'https://malo.test' },
    cuerpo: { nombre: 'a', autor: 'b', decisiones: {} } }));
  assert.equal(r.status, 403);
});

test('id de escenario: solo UUID v4 completo', async () => {
  const ctx = montar();
  const c = await sesion(ctx);
  for (const malo of ['00000000-0000-0000-0000-000000000000', '00000000-0000-4000-c000-000000000000', '----------------------------------------', 'AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA', '00000000-0000-4000-8000-00000000000']) {
    assert.equal((await ctx.api(req('GET', `/api/escenarios/${malo}`, { cookie: c }))).status, 400, malo);
  }
  const e = await (await nuevo(c, ctx)).json();
  assert.match(e.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  const r = await ctx.api(req('POST', '/api/escenarios', { cookie: c, cuerpo: { id: '00000000-0000-0000-0000-000000000000', nombre: 'a', autor: 'b', decisiones: {} } }));
  assert.equal(r.status, 400);
});
