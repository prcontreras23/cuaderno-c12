import { manejarSalida } from '../lib/entrar.js';

export default async (request) => manejarSalida(request);

export const config = { path: '/api/salir' };
