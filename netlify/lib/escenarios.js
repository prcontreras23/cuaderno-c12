// Lógica de escenarios sobre un almacén tipo Netlify Blobs (un blob por escenario).
import { randomUUID } from 'node:crypto';
import { leerCookie, verificarToken } from './sesion.js';
import { json, error } from './http.js';

export const TOPE_DECISIONES_BYTES = 200 * 1024;
export const TOPE_CUERPO_BYTES = 256 * 1024;
export const MAX_NOMBRE = 80;
export const MAX_AUTOR = 60;
export const MAX_ESCENARIOS = 500;
const ID = /^[0-9a-f-]{36}$/;
const PREFIJO = 'escenario/';

const esObjeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const texto = (v, max) => (typeof v === 'string' && v.trim() && v.trim().length <= max ? v.trim() : null);
const bytes = (s) => Buffer.byteLength(s, 'utf8');

function resumen({ decisiones, ...resto }) { return resto; }

async function leerCuerpo(request) {
  const tipo = request.headers.get('content-type') || '';
  if (!tipo.toLowerCase().startsWith('application/json')) return { fallo: error(415, 'Se esperaba application/json.') };
  const declarado = Number(request.headers.get('content-length'));
  if (declarado > TOPE_CUERPO_BYTES) return { fallo: error(413, 'Solicitud demasiado grande.') };
  const t = await request.text();
  if (bytes(t) > TOPE_CUERPO_BYTES) return { fallo: error(413, 'Solicitud demasiado grande.') };
  try {
    const d = JSON.parse(t);
    if (!esObjeto(d)) throw new Error();
    return { datos: d };
  } catch { return { fallo: error(400, 'JSON inválido.') }; }
}

function validarDecisiones(d) {
  if (!esObjeto(d)) return error(400, 'Las decisiones deben ser un objeto.');
  if (bytes(JSON.stringify(d)) > TOPE_DECISIONES_BYTES) {
    return error(413, `Las decisiones superan el tope de ${TOPE_DECISIONES_BYTES / 1024} KB.`);
  }
  return null;
}

/** Entrada: { env, almacen, ahora } — devuelve Response. */
export async function manejarEscenarios(request, { env, almacen, ahora = () => new Date() }) {
  if (!env.SECRETO_SESION) return error(500, 'El servidor no está configurado.');
  if (!verificarToken(leerCookie(request), env.SECRETO_SESION, ahora().getTime())) {
    return error(401, 'Sesión no válida. Entre con la clave del equipo.');
  }

  const url = new URL(request.url);
  const metodo = request.method;
  const mutante = metodo !== 'GET';
  if (mutante) {
    const origen = request.headers.get('origin');
    if (origen && origen !== url.origin) return error(403, 'Origen no permitido.');
  }

  const m = url.pathname.replace(/\/+$/, '').match(/^\/api\/escenarios(?:\/([^/]+)(\/duplicar)?)?$/);
  if (!m) return error(404, 'No encontrado.');
  const [, id, duplicar] = m;
  if (id !== undefined && !ID.test(id)) return error(400, 'Identificador no válido.');
  const leer = async (i) => almacen.get(PREFIJO + i, { type: 'json' });
  const guardar = (e) => almacen.setJSON(PREFIJO + e.id, e);
  const marca = () => ahora().toISOString();

  // Lista
  if (!id && metodo === 'GET') {
    const { blobs } = await almacen.list({ prefix: PREFIJO });
    const todos = (await Promise.all(blobs.map((b) => almacen.get(b.key, { type: 'json' })))).filter(Boolean);
    todos.sort((a, b) => (a.actualizado < b.actualizado ? 1 : -1));
    return json(200, { escenarios: todos.map(resumen) });
  }
  // Crear o guardar
  if (!id && metodo === 'POST') {
    const { datos, fallo } = await leerCuerpo(request);
    if (fallo) return fallo;
    const nombre = texto(datos.nombre, MAX_NOMBRE);
    const autor = texto(datos.autor, MAX_AUTOR);
    if (!nombre) return error(400, `El nombre es obligatorio (máximo ${MAX_NOMBRE} caracteres).`);
    if (!autor) return error(400, `El autor es obligatorio (máximo ${MAX_AUTOR} caracteres).`);
    const malo = validarDecisiones(datos.decisiones);
    if (malo) return malo;

    if (datos.id === undefined) {
      const { blobs } = await almacen.list({ prefix: PREFIJO });
      if (blobs.length >= MAX_ESCENARIOS) return error(409, 'Se alcanzó el máximo de escenarios. Borre alguno.');
      const t = marca();
      const nuevo = { id: randomUUID(), nombre, autor, creado: t, actualizado: t, anio: 12, decisiones: datos.decisiones };
      await guardar(nuevo);
      return json(201, nuevo);
    }
    if (typeof datos.id !== 'string' || !ID.test(datos.id)) return error(400, 'Identificador no válido.');
    const actual = await leer(datos.id);
    if (!actual) return error(404, 'El escenario ya no existe.');
    if (datos.forzar !== true && datos.actualizado !== actual.actualizado) {
      return error(409, 'El escenario cambió desde que lo abrió.', { actual });
    }
    const nuevo = { ...actual, nombre, autor, actualizado: marca(), decisiones: datos.decisiones };
    await guardar(nuevo);
    return json(200, nuevo);
  }
  if (!id) return error(405, 'Método no permitido.', {}, { allow: 'GET, POST' });

  // Duplicar
  if (duplicar) {
    if (metodo !== 'POST') return error(405, 'Método no permitido.', {}, { allow: 'POST' });
    const { datos, fallo } = await leerCuerpo(request);
    if (fallo) return fallo;
    const origen = await leer(id);
    if (!origen) return error(404, 'No encontrado.');
    const { blobs } = await almacen.list({ prefix: PREFIJO });
    if (blobs.length >= MAX_ESCENARIOS) return error(409, 'Se alcanzó el máximo de escenarios. Borre alguno.');
    const autor = texto(datos.autor, MAX_AUTOR);
    const nombre = texto(datos.nombre ?? `${origen.nombre} (copia)`, MAX_NOMBRE);
    if (!autor) return error(400, `El autor es obligatorio (máximo ${MAX_AUTOR} caracteres).`);
    if (!nombre) return error(400, `El nombre no es válido (máximo ${MAX_NOMBRE} caracteres).`);
    const t = marca();
    const copia = { id: randomUUID(), nombre, autor, creado: t, actualizado: t, anio: origen.anio, decisiones: origen.decisiones };
    await guardar(copia);
    return json(201, copia);
  }

  // Leer / borrar
  if (metodo === 'GET') {
    const e = await leer(id);
    return e ? json(200, e) : error(404, 'No encontrado.');
  }
  if (metodo === 'DELETE') {
    if (!(await leer(id))) return error(404, 'No encontrado.');
    await almacen.delete(PREFIJO + id);
    return json(200, { ok: true });
  }
  return error(405, 'Método no permitido.', {}, { allow: 'GET, DELETE' });
}
