// Entrada con la clave del equipo, con límite de intentos por IP.
import { createHash, randomUUID } from 'node:crypto';
import { clavesIguales, crearToken, cookieSesion, cookieBorrada } from './sesion.js';
import { json, error, comprobarEscritura, leerTextoLimitado } from './http.js';

export const MAX_INTENTOS = 5;
export const VENTANA_MS = 15 * 60 * 1000;
export const CLAVE_MIN_LARGO = 12;
const MAX_CUERPO = 2048;
const TOPE_REGISTROS = 100; // por IP: pasado este número ya no se escriben más registros (el bloqueo sigue)
const LIMPIEZA_MAX = 50; // registros vencidos (de cualquier IP) que se borran por solicitud

const prefijoIp = (ip) => 'ip/' + createHash('sha256').update(String(ip || 'desconocida')).digest('hex').slice(0, 32) + '/';
const marcaDe = (key) => Number(key.slice(key.lastIndexOf('/') + 1).split('-')[0]);

/**
 * deps: { env, almacenIntentos (Blobs: setJSON/list/delete), ip, ahora }
 *
 * Cada intento se guarda como un registro propio (`ip/<hash de la IP>/<marca de tiempo>-<azar>`), sin leer-sumar-escribir:
 * primero se escribe el registro y después se cuentan los de la ventana (incluido el propio), así que solicitudes
 * simultáneas no se pisan. Nunca se registra la clave.
 */
export async function manejarEntrada(request, { env, almacenIntentos, ip, ahora = Date.now() }) {
  if (request.method !== 'POST') return error(405, 'Método no permitido', {}, { allow: 'POST' });
  if (!env.CLAVE_EQUIPO || !env.SECRETO_SESION) return error(500, 'El servidor no está configurado.');
  if (env.CLAVE_EQUIPO.length < CLAVE_MIN_LARGO) {
    return error(503, `Entrada deshabilitada: la variable CLAVE_EQUIPO debe tener al menos ${CLAVE_MIN_LARGO} caracteres. El administrador debe cambiarla en Netlify y volver a desplegar.`);
  }
  const malo = comprobarEscritura(request);
  if (malo) return malo;

  // Un cuerpo inválido es un error de la solicitud, no un intento de clave: no cuenta.
  const { texto, fallo } = await leerTextoLimitado(request, MAX_CUERPO);
  if (fallo) return fallo;
  let clave;
  try { clave = JSON.parse(texto)?.clave; } catch { return error(400, 'JSON inválido.'); }
  if (typeof clave !== 'string') return error(400, 'Falta la clave.');

  const prefijo = prefijoIp(ip);
  const desde = ahora - VENTANA_MS;
  // Se lista todo `ip/`: los vencidos de cualquier IP se borran (el almacén no crece sin tope); los vigentes se cuentan solo para esta IP.
  const { blobs } = await almacenIntentos.list({ prefix: 'ip/' });
  const todos = blobs.map((b) => b.key);
  const vencidos = todos.filter((k) => !(marcaDe(k) > desde));
  const vigentesPrevios = todos.filter((k) => k.startsWith(prefijo) && marcaDe(k) > desde).length;
  if (vigentesPrevios < TOPE_REGISTROS) await almacenIntentos.setJSON(`${prefijo}${String(ahora).padStart(13, '0')}-${randomUUID()}`, { t: ahora });
  await Promise.all(vencidos.slice(0, LIMPIEZA_MAX).map((k) => almacenIntentos.delete(k)));

  // Se cuentan los de la ventana después de escribir el propio: un intento simultáneo nunca ve menos que los que terminaron antes.
  const { blobs: ahoraBlobs } = await almacenIntentos.list({ prefix: prefijo });
  const marcas = ahoraBlobs.map((b) => marcaDe(b.key)).filter((m) => m > desde).sort((a, b) => a - b);
  if (marcas.length > MAX_INTENTOS) {
    const libera = marcas[Math.min(marcas.length - MAX_INTENTOS - 1, marcas.length - 1)] + VENTANA_MS;
    const espera = Math.max(1, Math.ceil((libera - ahora) / 1000));
    return error(429, 'Demasiados intentos desde esta conexión. El bloqueo dura 15 minutos y se aplica por dirección IP: quienes compartan la misma red lo comparten.', {}, { 'retry-after': String(espera) });
  }

  if (!clavesIguales(clave, env.CLAVE_EQUIPO)) return error(401, 'Clave incorrecta.');
  await Promise.all(ahoraBlobs.map((b) => almacenIntentos.delete(b.key)));
  return json(200, { ok: true }, { 'set-cookie': cookieSesion(crearToken(env.SECRETO_SESION, ahora)) });
}

export function manejarSalida(request) {
  if (request.method !== 'POST') return error(405, 'Método no permitido', {}, { allow: 'POST' });
  const malo = comprobarEscritura(request);
  if (malo) return malo;
  return json(200, { ok: true }, { 'set-cookie': cookieBorrada() });
}
