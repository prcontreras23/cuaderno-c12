// Servidor local de prueba: sirve solo sitio/ y simula las funciones de Netlify con Blobs en memoria.
// Uso: CLAVE_EQUIPO=<clave de prueba> SECRETO_SESION=<cadena larga> node herramientas/servir.mjs [puerto]
// No usa Netlify ni sus credenciales. Los escenarios se pierden al apagarlo.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { manejarEntrada, manejarSalida } from '../netlify/lib/entrar.js';
import { manejarEscenarios } from '../netlify/lib/escenarios.js';
import { manejarDatos } from '../netlify/lib/datos.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITIO = path.join(RAIZ, 'sitio');
const PUERTO = Number(process.argv[2]) || 8888;
const env = {
  CLAVE_EQUIPO: process.env.CLAVE_EQUIPO,
  SECRETO_SESION: process.env.SECRETO_SESION,
};
if (!env.CLAVE_EQUIPO || !env.SECRETO_SESION) {
  console.error('Faltan CLAVE_EQUIPO y SECRETO_SESION en el entorno (valores de prueba, solo para esta ejecución).');
  process.exit(1);
}

// Blobs simulado en memoria con ETag y escritura condicional (onlyIfNew / onlyIfMatch), como el servicio real.
function almacenMemoria() {
  const m = new Map(); // clave -> { v, etag }
  let n = 0;
  return {
    async get(k) { return m.has(k) ? structuredClone(m.get(k).v) : null; },
    async getWithMetadata(k) { return m.has(k) ? { data: structuredClone(m.get(k).v), etag: m.get(k).etag, metadata: {} } : null; },
    async setJSON(k, v, o = {}) {
      if (o.onlyIfNew && m.has(k)) return { modified: false };
      if (o.onlyIfMatch !== undefined && (!m.has(k) || m.get(k).etag !== o.onlyIfMatch)) return { modified: false };
      const etag = `"e${++n}"`;
      m.set(k, { v: structuredClone(v), etag });
      return { modified: true, etag };
    },
    async delete(k) { m.delete(k); },
    async list({ prefix = '' } = {}) { return { blobs: [...m.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key, etag: m.get(key).etag })), directories: [] }; },
  };
}
const escenarios = almacenMemoria();
const intentos = almacenMemoria();
const leerArchivo = (rel) => fs.promises.readFile(path.join(RAIZ, rel), 'utf8');

// Mismas cabeceras que netlify.toml
const toml = fs.readFileSync(path.join(RAIZ, 'netlify.toml'), 'utf8');
const cabeceras = {};
for (const m of toml.matchAll(/^\s{4}([A-Za-z-]+) = "(.*)"$/gm)) cabeceras[m[1]] = m[2];

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
};

async function aRequest(req) {
  const trozos = [];
  for await (const t of req) trozos.push(t);
  const cuerpo = Buffer.concat(trozos);
  const url = `http://${req.headers.host}${req.url}`;
  const init = { method: req.method, headers: req.headers };
  if (cuerpo.length && !['GET', 'HEAD'].includes(req.method)) init.body = cuerpo;
  return new Request(url, init);
}

async function responder(res, r) {
  const cab = {};
  r.headers.forEach((v, k) => { cab[k] = v; });
  // En http local la cookie Secure no se guardaría en todos los navegadores.
  const sc = r.headers.get('set-cookie');
  if (sc) cab['set-cookie'] = sc.replace('; Secure', '');
  res.writeHead(r.status, { ...cabeceras, ...cab });
  res.end(Buffer.from(await r.arrayBuffer()));
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname.startsWith('/api/')) {
      const request = await aRequest(req);
      let r;
      if (url.pathname === '/api/entrar') r = await manejarEntrada(request, { env, almacenIntentos: intentos, ip: req.socket.remoteAddress });
      else if (url.pathname === '/api/salir') r = manejarSalida(request);
      else if (url.pathname.startsWith('/api/escenarios')) r = await manejarEscenarios(request, { env, almacen: escenarios });
      else if (url.pathname.startsWith('/api/datos/')) r = await manejarDatos(request, { env, leerArchivo });
      else r = new Response('No encontrado', { status: 404 });
      return await responder(res, r);
    }
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    const archivo = path.normalize(path.join(SITIO, rel));
    if (!archivo.startsWith(SITIO + path.sep) || !fs.existsSync(archivo) || fs.statSync(archivo).isDirectory()) {
      res.writeHead(404, { ...cabeceras, 'content-type': 'text/plain; charset=utf-8' });
      return res.end('No encontrado');
    }
    res.writeHead(200, { ...cabeceras, 'content-type': TIPOS[path.extname(archivo)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(archivo).pipe(res);
  } catch (e) {
    res.writeHead(500, { 'content-type': 'text/plain' });
    res.end('Error: ' + e.message);
  }
}).listen(PUERTO, '127.0.0.1', () => console.log(`http://127.0.0.1:${PUERTO}/ (sirve solo sitio/)`));
