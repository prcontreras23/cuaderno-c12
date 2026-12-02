import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const leer = (r) => fs.readFileSync(path.join(RAIZ, r), 'utf8');
const toml = leer('netlify.toml');

function archivos(dir) {
  const salida = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const ruta = path.join(dir, e.name);
    if (e.isDirectory()) salida.push(...archivos(ruta));
    else salida.push(path.relative(RAIZ, ruta));
  }
  return salida;
}

test('netlify.toml publica solo sitio/ y arma con herramientas/armar.mjs', () => {
  assert.match(toml, /publish\s*=\s*"sitio"/);
  assert.match(toml, /command\s*=\s*"node herramientas\/armar\.mjs"/);
  assert.match(toml, /included_files\s*=\s*\[\s*"datos\/y12\/base\.json"\s*,\s*"datos\/y12\/decisiones-guardadas\.json"\s*\]/);
  const pkg = JSON.parse(leer('package.json'));
  assert.equal(pkg.scripts.build, 'node herramientas/armar.mjs');
  assert.ok(pkg.dependencies['@netlify/blobs']);
});

test('dentro de sitio/ no hay datos de la partida, notas, plan ni capturas', () => {
  const lista = archivos(path.join(RAIZ, 'sitio'));
  assert.ok(lista.length > 20);
  for (const f of lista) {
    assert.ok(!/base\.json$|decisiones-guardadas|[\\/]crudo[\\/]|PLAN\.md|[\\/]notas[\\/]|\.xlsx$|\.txt$/.test(f), `no debe publicarse: ${f}`);
  }
});

test('los esquemas publicados no llevan cifras ni valores de la captura', () => {
  const dir = path.join(RAIZ, 'sitio/pantallas/layouts');
  for (const f of fs.readdirSync(dir)) {
    const t = fs.readFileSync(path.join(dir, f), 'utf8');
    const l = JSON.parse(t);
    for (const tabla of l.tablas) for (const fila of tabla.filas) for (const c of fila.c) for (const p of c.p) {
      if (typeof p === 'object') assert.ok(!('x' in p), `${f}: valor de la captura en el esquema`);
      else assert.ok(!/^\s*[-–+]?\$?\s?[\d,]{2,}(\.\d+)?\s*(%|★|pairs)?\s*$/.test(p), `${f}: cifra suelta «${p}»`);
    }
  }
});

test('el sitio no usa scripts, estilos ni fuentes de terceros', () => {
  const html = leer('sitio/index.html');
  assert.ok(!/https?:\/\//.test(html), 'index.html no debe llamar a otros orígenes');
  assert.ok(!/\sstyle=|<style|<script(?![^>]*src=)/.test(html), 'sin estilos ni scripts en línea (CSP)');
  for (const f of archivos(path.join(RAIZ, 'sitio')).filter((x) => /\.(js|css)$/.test(x))) {
    const t = leer(f);
    assert.ok(!/(from|import\()\s*['"]https?:/.test(t) && !/url\(\s*['"]?https?:/.test(t), `${f}: recurso externo`);
  }
});

test('las funciones existentes no cambiaron de comportamiento: entrar, salir y escenarios siguen en sus rutas', () => {
  assert.match(leer('netlify/functions/entrar.mjs'), /\/api\/entrar/);
  assert.match(leer('netlify/functions/escenarios.mjs'), /\/api\/escenarios/);
  assert.match(leer('netlify/functions/datos.mjs'), /\/api\/datos\/\*/);
});

// Los rangos de competencia salen de base.listas (con sesión); nada de eso puede viajar en la carpeta pública.
test('ningún .js ni .json de sitio/ lleva las cifras de competencia de base.listas', () => {
  const L = JSON.parse(leer('datos/y12/base.json')).listas;
  const rangos = [];
  for (const m of ['internetMarketing', 'wholesaleMarketing']) {
    for (const campo of Object.values(L[m].competencia)) {
      for (const r of Object.values(campo)) if (r && r.tipo === 'rango') rangos.push(r);
    }
  }
  assert.ok(rangos.length === 36, 'no se leyeron los rangos de competencia');
  // Cifras distintivas: las de dos o más decimales (95.17, 50.67…) de cada opción de cada rango.
  const cifras = new Set();
  for (const r of rangos) {
    const n = Math.round((r.max - r.min) / r.paso);
    for (let i = 0; i <= n; i++) {
      const v = Math.round((r.min + i * r.paso) * 1e6) / 1e6;
      if (/\.\d{2,}$/.test(String(v))) cifras.add(String(v));
    }
  }
  assert.ok(cifras.size > 100);
  const esc = (x) => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const hallazgos = [];
  for (const f of archivos(path.join(RAIZ, 'sitio')).filter((x) => /\.(js|json)$/.test(x))) {
    const t = leer(f);
    for (const c of cifras) if (new RegExp(`(?<![\\d.])${esc(c)}(?!\\d)`).test(t)) { hallazgos.push(`${f}: ${c}`); break; }
    // Extremos de un rango escritos juntos (p. ej. «2500, 7500»); se omiten los enteros chicos (2–4), que salen en cualquier código.
    for (const r of rangos) if ((!Number.isInteger(r.min) || !Number.isInteger(r.max) || r.max >= 1000) && new RegExp(`(?<![\\d.])${esc(r.min)}\\D{1,8}${esc(r.max)}(?![\\d.])`).test(t)) { hallazgos.push(`${f}: rango ${r.min}–${r.max}`); break; }
  }
  assert.deepEqual(hallazgos, [], `cifras de competencia en la carpeta pública:\n${hallazgos.join('\n')}`);
});
