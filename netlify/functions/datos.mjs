import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { manejarDatos } from '../lib/datos.js';

// Los archivos llegan con `included_files` (netlify.toml). Según el entorno quedan junto a la función
// o bajo el directorio del proyecto, así que se prueban ambas raíces.
const RAICES = [process.env.LAMBDA_TASK_ROOT, process.cwd()].filter(Boolean);

async function leerArchivo(relativa) {
  for (const raiz of RAICES) {
    try { return await readFile(path.join(raiz, relativa), 'utf8'); } catch { /* probar la siguiente raíz */ }
  }
  throw new Error('archivo no encontrado');
}

export default async (request) => manejarDatos(request, { env: process.env, leerArchivo });

export const config = { path: '/api/datos/*' };
