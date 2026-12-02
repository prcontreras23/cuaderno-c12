import { manejarSalida } from '../lib/entrar.js';

export default async (request) =>
  request.method === 'POST' ? manejarSalida() : new Response('Método no permitido', { status: 405 });

export const config = { path: '/api/salir' };
