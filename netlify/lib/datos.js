// Entrega los datos de la partida (base.json y decisiones guardadas) solo con sesión válida.
// Estos archivos no están en la carpeta publicada: solo viajan dentro de la función.
import { leerCookie, verificarToken } from './sesion.js';
import { json, error } from './http.js';

export const ARCHIVOS = {
  y12: { base: 'datos/y12/base.json', decisiones: 'datos/y12/decisiones-guardadas.json' },
};

/**
 * @param {Request} request
 * @param {{ env: object, leerArchivo: (rutaRelativa: string) => Promise<string>, ahora?: () => Date }} deps
 */
export async function manejarDatos(request, { env, leerArchivo, ahora = () => new Date() }) {
  if (!env.SECRETO_SESION) return error(500, 'El servidor no está configurado.');
  const valida = verificarToken(leerCookie(request), env.SECRETO_SESION, ahora().getTime());
  const ruta = new URL(request.url).pathname.replace(/\/+$/, '');
  // Solo dice si hay sesión (no entrega nada): el sitio la usa para decidir si pide la clave sin ensuciar la consola con un 401.
  if (ruta === '/api/datos/sesion' && request.method === 'GET') return json(200, { activa: valida });
  if (!valida) return error(401, 'Sesión no válida. Entre con la clave del equipo.');
  if (request.method !== 'GET') return error(405, 'Método no permitido.');

  const m = ruta.match(/^\/api\/datos\/([a-z0-9]+)$/);
  const conjunto = m && Object.hasOwn(ARCHIVOS, m[1]) ? ARCHIVOS[m[1]] : null;
  if (!conjunto) return error(404, 'No encontrado.');

  try {
    const [base, decisiones] = await Promise.all([leerArchivo(conjunto.base), leerArchivo(conjunto.decisiones)]);
    return json(200, { base: JSON.parse(base), decisiones: JSON.parse(decisiones) });
  } catch {
    return error(500, 'No se pudieron leer los datos de la partida.');
  }
}
