// Imprime la tabla de verificación por pantalla: node pruebas/motor/reporte.mjs
import { resultado, evaluar, formato } from './ayuda.js';
import * as E from './esperados.js';

const pantallas = [
  ['Compensation & Training', E.chequeosCompensation], ['Branded Production', E.chequeosBranded], ['Production Facilities', E.chequeosFacilities],
  ['Distribution & Warehouse', E.chequeosDistribution], ['Internet Marketing', E.chequeosInternet], ['Wholesale Marketing', E.chequeosWholesale],
  ['Private-Label Operations', E.chequeosPrivateLabel], ['Celebrity Endorsements', E.chequeosCelebrities], ['Corporate Citizenship', E.chequeosCitizenship],
  ['Finance & Cash Flow', E.chequeosFinance], ['Panel de proyecciones', E.chequeosProyecciones], ['Estado de resultados', E.chequeosEstado],
];
let T = [0, 0, 0, 0];
console.log('| Pantalla | Comprobadas | Coinciden | Con diferencia (tolerancia declarada) | Pendientes |\n|---|---|---|---|---|');
const detalle = [];
for (const [n, fn] of pantallas) {
  const r = evaluar(fn(resultado));
  const tot = r.exactos.length + r.aproximados.length + r.pendientes.length + r.fallos.length;
  console.log(`| ${n} | ${tot} | ${r.exactos.length} | ${r.aproximados.length} | ${r.pendientes.length + r.fallos.length} |`);
  T = [T[0] + tot, T[1] + r.exactos.length, T[2] + r.aproximados.length, T[3] + r.pendientes.length + r.fallos.length];
  for (const f of [...r.aproximados, ...r.pendientes, ...r.fallos]) detalle.push(`${n} · ${f.id}: BSG ${formato(f.esperado)} · motor ${formato(f.calculado)} (bruto ${formato(f.bruto)}) — ${f.causa}`);
}
console.log(`| **Total** | **${T[0]}** | **${T[1]}** | **${T[2]}** | **${T[3]}** |\n`);
console.log('Diferencias:\n' + detalle.map((x) => '- ' + x).join('\n'));
