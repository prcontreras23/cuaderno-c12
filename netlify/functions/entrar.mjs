import { getStore } from '@netlify/blobs';
import { manejarEntrada } from '../lib/entrar.js';

export default async (request, context) =>
  manejarEntrada(request, {
    env: process.env,
    almacenIntentos: getStore({ name: 'intentos', consistency: 'strong' }),
    ip: context.ip,
  });

export const config = { path: '/api/entrar' };
