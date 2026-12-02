// Arma la carpeta publicada: copia el motor y el cliente de escenarios a sitio/ (código, sin cifras de la partida).
// Uso: node herramientas/armar.mjs   (npm run build)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const COPIAS = [
  ['src/motor', 'sitio/motor'],
  ['src/escenarios', 'sitio/escenarios'],
];
// Nada de lo que viaje a sitio/ puede ser texto de documentación ni datos.
const EXTENSIONES = new Set(['.js']);

for (const [origen, destino] of COPIAS) {
  const o = path.join(RAIZ, origen);
  const d = path.join(RAIZ, destino);
  fs.rmSync(d, { recursive: true, force: true });
  fs.mkdirSync(d, { recursive: true });
  let n = 0;
  for (const nombre of fs.readdirSync(o)) {
    if (!EXTENSIONES.has(path.extname(nombre))) continue;
    fs.copyFileSync(path.join(o, nombre), path.join(d, nombre));
    n++;
  }
  console.log(`${origen} -> ${destino} (${n} archivos)`);
}

// Control: ningún archivo de datos de la partida dentro de sitio/.
const prohibidos = [];
(function recorrer(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const ruta = path.join(dir, e.name);
    if (e.isDirectory()) recorrer(ruta);
    else if (/base\.json$|decisiones-guardadas|crudo/.test(ruta)) prohibidos.push(path.relative(RAIZ, ruta));
  }
})(path.join(RAIZ, 'sitio'));
if (prohibidos.length) {
  console.error('Datos de la partida dentro de sitio/:', prohibidos.join(', '));
  process.exit(1);
}
