// Muestra las diferencias de una pantalla frente a su captura: node herramientas/comparar-pantalla.mjs compensation
import { compararPantalla, IDS } from '../pruebas/pantallas/comparar.js';
for (const id of process.argv.slice(2).length ? process.argv.slice(2) : IDS) {
  try {
    const r = await compararPantalla(id);
    console.log(`== ${id}: ${r.difs.length} diferencias, ${r.faltantes.length} sin enlace, sel ${r.sel}/${r.conteos.sel}, in ${r.inp}/${r.conteos.inp}`);
    for (const d of r.difs) console.log('  ' + d);
    if (r.faltantes.length) console.log('  sin enlace: ' + r.faltantes.join(' '));
  } catch (e) { console.log(`== ${id}: ${e.code === 'ERR_MODULE_NOT_FOUND' ? 'sin módulo' : e.stack}`); }
}
