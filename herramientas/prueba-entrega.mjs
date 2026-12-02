// Prueba de entrega: corre todas las pruebas y FALLA si queda cualquier cifra pendiente, prueba `todo` o `skip`.
// `npm test` deja pasar los pendientes (así se puede trabajar); antes de entregar se corre `npm run prueba:entrega`.
// Uso: node herramientas/prueba-entrega.mjs
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PATRONES = ['pruebas/motor/*.test.js', 'pruebas/escenarios/*.test.js', 'pruebas/datos/*.test.js', 'pruebas/pantallas/*.test.js'];

const armar = spawnSync(process.execPath, [process.env.PRUEBA_ENTREGA_ARMAR || 'herramientas/armar.mjs'], { cwd: RAIZ, encoding: 'utf8' });
if (armar.status !== 0) {
  console.error(`ENTREGA NO LISTA: el armado de sitio/ falló (código ${armar.status ?? 'sin código'}).\n${(armar.stderr || armar.stdout || '').trim().slice(0, 800)}`);
  process.exit(1);
}
const r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...PATRONES], { cwd: RAIZ, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const salida = `${r.stdout}\n${r.stderr}`;
const cuenta = (nombre) => Number((salida.match(new RegExp(`^# ${nombre} (\\d+)`, 'm')) || [])[1] ?? NaN);
const total = { pruebas: cuenta('tests'), pasan: cuenta('pass'), fallan: cuenta('fail'), todo: cuenta('todo'), omitidas: cuenta('skipped') };

// Detalle de lo pendiente: cada prueba `# TODO` trae la lista de cifras con su causa.
const lineas = salida.split('\n').filter((l) => !l.startsWith('# '));
const pendientes = lineas.filter((l) => /# TODO\b/.test(l)).map((l) => l.replace(/^\s*not ok \d+ - /, '').slice(0, 1200));
const omitidas = lineas.filter((l) => /# SKIP\b/.test(l)).map((l) => l.trim());

console.log(`Pruebas: ${total.pruebas} · pasan ${total.pasan} · fallan ${total.fallan} · todo ${total.todo} · omitidas ${total.omitidas}`);
for (const p of pendientes) console.log(`\nPENDIENTE: ${p}`);
for (const o of omitidas) console.log(`\nOMITIDA: ${o}`);

const hayDatos = Object.values(total).every(Number.isFinite);
const mal = !hayDatos || r.status !== 0 || total.fallan > 0 || total.todo > 0 || total.omitidas > 0 || pendientes.length > 0 || omitidas.length > 0;
if (mal) {
  console.error(`\nENTREGA NO LISTA: ${!hayDatos ? 'no se pudo leer el resultado de las pruebas' : `fallan ${total.fallan}, todo ${total.todo}, omitidas ${total.omitidas}`}.`);
  process.exit(1);
}
console.log('\nENTREGA LISTA: sin fallos, sin pendientes, sin pruebas omitidas.');
