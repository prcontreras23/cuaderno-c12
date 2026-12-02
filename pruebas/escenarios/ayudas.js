// Blobs simulado en memoria y utilidades para las pruebas. La clave es de mentira, solo de pruebas.
// Imita lo que importa del servicio real: ETag por escritura y escritura condicional (onlyIfNew / onlyIfMatch).
// `latencia` (ms) hace que cada lectura y escritura ceda el turno, para forzar solicitudes que se intercalan.
export function almacenMemoria({ latencia = 0 } = {}) {
  const m = new Map(); // clave -> { v, etag }
  let n = 0;
  const espera = () => (latencia ? new Promise((r) => setTimeout(r, latencia)) : Promise.resolve());
  return {
    // Vista simple de los valores, para las pruebas.
    m: { get size() { return m.size; }, has: (k) => m.has(k), keys: () => m.keys(), values: () => [...m.values()].map((x) => x.v)[Symbol.iterator]() },
    async get(k) { const v = m.has(k) ? structuredClone(m.get(k).v) : null; await espera(); return v; },
    async getWithMetadata(k) { const r = m.has(k) ? { data: structuredClone(m.get(k).v), etag: m.get(k).etag, metadata: {} } : null; await espera(); return r; },
    async setJSON(k, v, o = {}) {
      await espera();
      if (o.onlyIfNew && m.has(k)) return { modified: false };
      if (o.onlyIfMatch !== undefined && (!m.has(k) || m.get(k).etag !== o.onlyIfMatch)) return { modified: false };
      const etag = `"e${++n}"`;
      m.set(k, { v: structuredClone(v), etag });
      return { modified: true, etag };
    },
    async delete(k) { await espera(); m.delete(k); },
    async list({ prefix = '' } = {}) { await espera(); return { blobs: [...m.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key, etag: m.get(key).etag })), directories: [] }; },
  };
}

export const ENV = { CLAVE_EQUIPO: 'clave-de-prueba', SECRETO_SESION: 'secreto-de-prueba-0123456789' };
export const ORIGEN = 'https://sitio.test';

/** Solicitud de prueba. Las que escriben llevan, por defecto, el Origin del sitio y application/json; `cab` los cambia o quita (null). */
export function req(metodo, ruta, { cuerpo, cookie, cab = {}, crudo } = {}) {
  const headers = {};
  if (!['GET', 'HEAD'].includes(metodo)) { headers.origin = ORIGEN; headers['content-type'] = 'application/json'; }
  for (const [k, v] of Object.entries(cab)) { if (v === null) delete headers[k]; else headers[k] = v; }
  if (cookie) headers.cookie = cookie;
  let body;
  if (crudo !== undefined) body = crudo;
  else if (cuerpo !== undefined) body = JSON.stringify(cuerpo);
  return new Request(ORIGEN + ruta, { method: metodo, headers, body });
}

export const cookieDe = (resp) => resp.headers.get('set-cookie').split(';')[0];
