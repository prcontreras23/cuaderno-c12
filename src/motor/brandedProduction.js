import { REGIONES, porRegion, num, redondear, est, memo, divide, sumaRegiones } from './util.js';
import { volumenes } from './volumenes.js';
import { costosPlanta } from './costosPlanta.js';

const NOTA_RECHAZADOS = 'costo de pares rechazados: fórmula no publicada; se calcula con el costo total por par producido y difiere de BSG (N.A. 5,908 · A-P 7,370 con las decisiones guardadas)';

/** Pantalla 2 — Branded Production. */
export const brandedProduction = memo((dec, base) => {
  const d = dec.brandedProduction;
  const vol = volumenes(dec, base);
  const cp = costosPlanta(dec, base);
  const porPlanta = {};
  const avisos = [];
  for (const p of REGIONES) {
    const v = vol[p];
    const c = cp[p];
    const habilitada = v.capacidad > 0;
    const sup = num(d.superiorPct?.[p]);
    if (Math.abs(v.marcaPedida - v.marca) > 1e-9) avisos.push(`Branded ${p}: los pares a fabricar son un número entero en miles; ${v.marcaPedida} se redondeó a ${v.marca}.`);
    if (v.marca + 0 > v.capacidadTotal + 1e-9) avisos.push(`Branded ${p}: ${v.marca} pares exceden la capacidad con horas extra (${v.capacidadTotal}).`);
    const fila = (miles) => ({ miles, porPar: divide(miles, v.netoMarca) });
    const costoPorProducido = divide(c.marca.total, v.marca);
    porPlanta[p] = {
      habilitada,
      materiales: { estandarPct: habilitada ? 100 - sup : 0, superiorPct: sup },
      modelos: num(d.modelos?.[p]), stylingMilesPorModelo: num(d.styling?.[p]), tqmPorPar: num(d.tqm?.[p]),
      sq: est(num(dec.estimados.sqMarca?.[p]), 'S/Q: fórmula no publicada; entrada manual'),
      tasaRechazo: est(v.tasaRechazoMarca, 'tasa de rechazo: fórmula no publicada; entrada manual'),
      capacidadMaxima: { sinOT: habilitada ? base.instalaciones[p].espacio : 0, conOT: habilitada ? redondear(base.instalaciones[p].espacio * 1.2, 0) : 0 },
      capacidad: { regular: v.capacidad, overtimeMax: v.otMax, total: v.capacidadTotal },
      paresAFabricar: v.marca,
      produccion: { regular: v.regMarca, overtime: v.otMarca, rechazados: redondear(v.rechMarca, 0), tasaRechazoReal: divide(v.rechMarca, v.marca), neto: redondear(v.netoMarca, 0) },
      capacidadRestanteMarcaPrivada: v.restantePL,
      // BSG no publica cómo cobra los pares rechazados (con las decisiones guardadas difiere en N.A. y A-P): sale marcado como estimado.
      costoRechazados: {
        miles: est(v.rechMarca * costoPorProducido, NOTA_RECHAZADOS),
        porPar: est(divide(v.rechMarca * costoPorProducido, v.netoMarca), NOTA_RECHAZADOS),
      },
      costos: {
        materiales: fila(c.marca.materiales), labor: fila(c.marca.labor), styling: fila(c.marca.styling), tqm: fila(c.marca.tqm),
        setup: fila(c.marca.setup), mantenimiento: fila(c.marca.mantenimiento), depreciacion: fila(c.marca.depreciacion), total: fila(c.marca.total),
      },
      costoPorParNeto: c.costoPorParNetoMarca,
    };
  }
  return {
    porPlanta,
    totalParesAFabricar: sumaRegiones(porRegion((r) => vol[r].marca)),
    preciosMateriales: { estandar: d.precioEstandar, superior: d.precioSuperior, nota: 'Supuesto de precio del año (lista de BSG); el motor no lo predice.' },
    avisos,
  };
});
