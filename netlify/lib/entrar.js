// Entrada con la clave del equipo, con límite de intentos por IP.
import { createHash } from 'node:crypto';
import { clavesIguales, crearToken, cookieSesion, cookieBorrada } from './sesion.js';
import { json, error } from './http.js';

export const MAX_INTENTOS = 5;
export const VENTANA_MS = 15 * 60 * 1000;
const MAX_CUERPO = 2048;

const llaveIp = (ip) => 'ip/' + createHash('sha256').update(String(ip || 'desconocida')).digest('hex').slice(0, 32);

/**
 * deps: { env, almacenIntentos (Blobs: get/setJSON/delete), ip, ahora }
 * Los intentos se guardan con el hash de la IP; nunca se registra la clave.
 */
export async function manejarEntrada(request, { env, almacenIntentos, ip, ahora = Date.now() }) {
  if (request.method !== 'POST') return error(405, 'Método no permitido', {}, { allow: 'POST' });
  if (!env.CLAVE_EQUIPO || !env.SECRETO_SESION) return error(500, 'El servidor no está configurado.');

  const llave = llaveIp(ip);
  let reg = (await almacenIntentos.get(llave, { type: 'json' })) || null;
  if (!reg || ahora - reg.desde > VENTANA_MS) reg = { n: 0, desde: ahora };
  if (reg.n >= MAX_INTENTOS) {
    const espera = Math.max(1, Math.ceil((reg.desde + VENTANA_MS - ahora) / 1000));
    return error(429, 'Demasiados intentos. Espere unos minutos.', {}, { 'retry-after': String(espera) });
  }

  let clave = null;
  try {
    const texto = await request.text();
    if (texto.length <= MAX_CUERPO) clave = JSON.parse(texto)?.clave;
  } catch { /* cuerpo inválido: cuenta como intento fallido */ }

  if (typeof clave !== 'string' || !clavesIguales(clave, env.CLAVE_EQUIPO)) {
    reg.n += 1;
    await almacenIntentos.setJSON(llave, reg);
    return error(401, 'Clave incorrecta.');
  }
  await almacenIntentos.delete(llave);
  return json(200, { ok: true }, { 'set-cookie': cookieSesion(crearToken(env.SECRETO_SESION, ahora)) });
}

export function manejarSalida() {
  return json(200, { ok: true }, { 'set-cookie': cookieBorrada() });
}
