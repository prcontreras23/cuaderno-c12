// Cookie de sesión firmada y comparación de clave en tiempo constante.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const NOMBRE_COOKIE = 'bsg_sesion';
export const DURACION_SEGUNDOS = 7 * 24 * 60 * 60;


/** Compara dos textos en tiempo constante (se comparan sus hashes SHA-256). */
export function clavesIguales(a, b) {
  const ha = createHash('sha256').update(String(a ?? '')).digest();
  const hb = createHash('sha256').update(String(b ?? '')).digest();
  return timingSafeEqual(ha, hb);
}

function firmar(carga, secreto) {
  return createHmac('sha256', secreto).update(carga).digest('base64url');
}

/** Valor de la cookie: v1.<vencimiento en segundos>.<firma> */
export function crearToken(secreto, ahoraMs = Date.now(), duracion = DURACION_SEGUNDOS) {
  const exp = Math.floor(ahoraMs / 1000) + duracion;
  const carga = `v1.${exp}`;
  return `${carga}.${firmar(carga, secreto)}`;
}

export function verificarToken(token, secreto, ahoraMs = Date.now()) {
  if (!secreto || typeof token !== 'string') return false;
  const partes = token.split('.');
  if (partes.length !== 3 || partes[0] !== 'v1' || !/^\d{1,12}$/.test(partes[1])) return false;
  const esperada = Buffer.from(firmar(`v1.${partes[1]}`, secreto));
  const recibida = Buffer.from(partes[2]);
  if (esperada.length !== recibida.length || !timingSafeEqual(esperada, recibida)) return false;
  return Number(partes[1]) > Math.floor(ahoraMs / 1000);
}

export function leerCookie(request, nombre = NOMBRE_COOKIE) {
  const cab = request.headers.get('cookie');
  if (!cab) return null;
  for (const trozo of cab.split(';')) {
    const i = trozo.indexOf('=');
    if (i > 0 && trozo.slice(0, i).trim() === nombre) return trozo.slice(i + 1).trim();
  }
  return null;
}

export function cookieSesion(token, duracion = DURACION_SEGUNDOS) {
  return `${NOMBRE_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${duracion}`;
}

export function cookieBorrada() {
  return `${NOMBRE_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

