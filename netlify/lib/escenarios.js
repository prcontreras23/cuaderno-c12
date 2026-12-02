// Lógica de escenarios sobre un almacén tipo Netlify Blobs (un blob por escenario).
import { randomUUID } from 'node:crypto';
import { leerCookie, verificarToken } from './sesion.js';
import { json, error, comprobarEscritura, leerTextoLimitado } from './http.js';
import { validarDecisiones as validarEsquema } from '../../src/escenarios/decisiones.js';

export const TOPE_DECISIONES_BYTES = 200 * 1024;
export const TOPE_CUERPO_BYTES = 256 * 1024;
export const MAX_NOMBRE = 80;
export const MAX_AUTOR = 60;
// Tope aproximado: se cuenta con una lectura de la lista antes de crear, así que dos creaciones simultáneas pueden pasarse por poco.
export const MAX_ESCENARIOS = 500;
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/; // UUID v4 completo
const PREFIJO = 'escenario/';
const REINTENTOS_FORZAR = 5;

const esObjeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const texto = (v, max) => (typeof v === 'string' && v.trim() && v.trim().length <= max ? v.trim() : null);
const bytes = (s) => Buffer.byteLength(s, 'utf8');
const versionDe = (e) => (Number.isInteger(e?.version) ? e.version : 0);

function resumen({ decisiones, ...resto }) { return resto; }

async function leerCuerpo(request) {
  const { texto: t, fallo } = await leerTextoLimitado(request, TOPE_CUERPO_BYTES);
  if (fallo) return { fallo };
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
  const r = validarEsquema(d);
  if (!r.ok) return error(400, `Decisiones no válidas: ${r.errores.slice(0, 5).join('; ')}`, { errores: r.errores });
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
    const malo = comprobarEscritura(request);
    if (malo) return malo;
  }

  const m = url.pathname.replace(/\/+$/, '').match(/^\/api\/escenarios(?:\/([^/]+)(\/duplicar)?)?$/);
  if (!m) return error(404, 'No encontrado.');
  const [, id, duplicar] = m;
  if (id !== undefined && !ID.test(id)) return error(400, 'Identificador no válido.');
  const leer = async (i) => almacen.get(PREFIJO + i, { type: 'json' });
  const leerConEtag = async (i) => almacen.getWithMetadata(PREFIJO + i, { type: 'json' });
  const crear = (e) => almacen.setJSON(PREFIJO + e.id, e, { onlyIfNew: true });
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
      const nuevo = { id: randomUUID(), nombre, autor, creado: t, actualizado: t, version: 1, anio: 12, decisiones: datos.decisiones };
      await crear(nuevo);
      return json(201, nuevo);
    }
    if (typeof datos.id !== 'string' || !ID.test(datos.id)) return error(400, 'Identificador no válido.');
    // Guardado con escritura condicional (ETag): si otra persona guardó entre la lectura y la escritura, la escritura no se hace.
    for (let intento = 0; intento < REINTENTOS_FORZAR; intento++) {
      const leido = await leerConEtag(datos.id);
      const actual = leido?.data;
      if (!actual) return error(404, 'El escenario ya no existe.');
      if (!leido.etag) return error(500, 'El almacén no devolvió ETag; no se puede guardar con seguridad.');
      if (datos.forzar !== true && datos.version !== versionDe(actual)) {
        return error(409, 'El escenario cambió desde que lo abrió.', { actual });
      }
      const nuevo = { ...actual, nombre, autor, actualizado: marca(), version: versionDe(actual) + 1, decisiones: datos.decisiones };
      const r = await almacen.setJSON(PREFIJO + datos.id, nuevo, { onlyIfMatch: leido.etag });
      if (r.modified) return json(200, nuevo);
      if (datos.forzar !== true) {
        const ahoraGuardado = await leer(datos.id);
        return ahoraGuardado ? error(409, 'El escenario cambió desde que lo abrió.', { actual: ahoraGuardado }) : error(404, 'El escenario ya no existe.');
      }
    }
    return error(409, 'El escenario está recibiendo muchos cambios a la vez. Intente de nuevo.');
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
    const copia = { id: randomUUID(), nombre, autor, creado: t, actualizado: t, version: 1, anio: origen.anio, decisiones: origen.decisiones };
    await crear(copia);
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
