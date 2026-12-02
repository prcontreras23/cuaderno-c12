// Blobs simulado en memoria y utilidades para las pruebas. La clave es de mentira, solo de pruebas.
export function almacenMemoria() {
  const m = new Map();
  return {
    m,
    async get(k) { return m.has(k) ? structuredClone(m.get(k)) : null; },
    async setJSON(k, v) { m.set(k, structuredClone(v)); },
    async delete(k) { m.delete(k); },
    async list({ prefix = '' } = {}) { return { blobs: [...m.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }; },
  };
}

export const ENV = { CLAVE_EQUIPO: 'clave-de-prueba', SECRETO_SESION: 'secreto-de-prueba-0123456789' };
export const ORIGEN = 'https://sitio.test';

export function req(metodo, ruta, { cuerpo, cookie, cab = {}, crudo } = {}) {
  const headers = { ...cab };
  if (cookie) headers.cookie = cookie;
  let body;
  if (crudo !== undefined) body = crudo;
  else if (cuerpo !== undefined) { headers['content-type'] ??= 'application/json'; body = JSON.stringify(cuerpo); }
  return new Request(ORIGEN + ruta, { method: metodo, headers, body });
}

export const cookieDe = (resp) => resp.headers.get('set-cookie').split(';')[0];
