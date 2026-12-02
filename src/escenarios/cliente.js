// Cliente del API de escenarios. Sin dependencias; usa fetch del navegador.

export class ErrorApi extends Error {
  constructor(estado, datos) {
    super(datos?.error || `Error ${estado}`);
    this.estado = estado;
    this.datos = datos;
  }
  /** En un 409, el escenario tal como está guardado ahora. */
  get actual() { return this.datos?.actual; }
}

async function pedir(metodo, ruta, cuerpo) {
  const opciones = { method: metodo, credentials: 'same-origin', headers: {} };
  // Toda solicitud que escribe lleva application/json (el servidor lo exige, aunque no haya cuerpo).
  if (metodo !== 'GET') opciones.headers['content-type'] = 'application/json';
  if (cuerpo !== undefined) opciones.body = JSON.stringify(cuerpo);
  const r = await fetch(ruta, opciones);
  let datos = null;
  try { datos = await r.json(); } catch { /* sin cuerpo */ }
  if (!r.ok) throw new ErrorApi(r.status, datos);
  return datos;
}

const ruta = (id) => `/api/escenarios/${encodeURIComponent(id)}`;

export const entrar = (clave) => pedir('POST', '/api/entrar', { clave });
export const salir = () => pedir('POST', '/api/salir');
export const listar = async () => (await pedir('GET', '/api/escenarios')).escenarios;
export const leer = (id) => pedir('GET', ruta(id));
export const borrar = (id) => pedir('DELETE', ruta(id));
export const duplicar = (id, { autor, nombre } = {}) => pedir('POST', `${ruta(id)}/duplicar`, { autor, nombre });

/**
 * Crea (sin `id`) o actualiza. Para actualizar, pasar la `version` que se leyó.
 * Si responde 409 (ErrorApi.estado === 409), preguntar al usuario y reintentar con `forzar: true`.
 */
export const guardar = ({ id, nombre, autor, decisiones, version, forzar }) =>
  pedir('POST', '/api/escenarios', { id, nombre, autor, decisiones, version, forzar });
