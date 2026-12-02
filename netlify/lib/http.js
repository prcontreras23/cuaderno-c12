export function json(estado, datos, extra = {}) {
  return new Response(JSON.stringify(datos), {
    status: estado,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });
}

export const error = (estado, mensaje, extra = {}, cab = {}) => json(estado, { error: mensaje, ...extra }, cab);

/**
 * Comprobaciones de toda solicitud que escribe (no GET/HEAD): `Origin` obligatorio e igual al del sitio,
 * `Sec-Fetch-Site` (si viene) solo `same-origin`, y `Content-Type: application/json`.
 * Devuelve una Response de error, o null si todo está bien.
 */
export function comprobarEscritura(request, { tipo = true } = {}) {
  const origen = request.headers.get('origin');
  if (!origen || origen !== new URL(request.url).origin) return error(403, 'Origen no permitido.');
  const sitio = request.headers.get('sec-fetch-site');
  if (sitio && sitio !== 'same-origin') return error(403, 'Origen no permitido.');
  if (tipo && !(request.headers.get('content-type') || '').toLowerCase().startsWith('application/json')) {
    return error(415, 'Se esperaba application/json.');
  }
  return null;
}

/**
 * Lee el cuerpo como texto sin pasar de `max` bytes: rechaza por `Content-Length` antes de leer y, si no
 * viene o miente, lee en trozos y aborta al pasar el máximo. Devuelve { texto } o { fallo: Response }.
 */
export async function leerTextoLimitado(request, max) {
  const demasiado = () => ({ fallo: error(413, 'Solicitud demasiado grande.') });
  const declarado = request.headers.get('content-length');
  if (declarado !== null && (!/^\d+$/.test(declarado.trim()) || Number(declarado) > max)) return demasiado();
  if (!request.body) return { texto: '' };
  const lector = request.body.getReader();
  const trozos = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) { await lector.cancel().catch(() => {}); return demasiado(); }
    trozos.push(value);
  }
  const todo = new Uint8Array(total);
  let pos = 0;
  for (const t of trozos) { todo.set(t, pos); pos += t.byteLength; }
  return { texto: new TextDecoder('utf-8').decode(todo) };
}
