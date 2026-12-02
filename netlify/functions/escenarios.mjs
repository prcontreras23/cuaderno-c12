import { getStore } from '@netlify/blobs';
import { manejarEscenarios } from '../lib/escenarios.js';

export default async (request) =>
  manejarEscenarios(request, {
    env: process.env,
    almacen: getStore({ name: 'escenarios', consistency: 'strong' }),
  });

export const config = { path: ['/api/escenarios', '/api/escenarios/*'] };
