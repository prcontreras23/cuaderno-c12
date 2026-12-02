import { REGIONES, porRegion, num, redondear, piso, est, memo, divide } from './util.js';
import { volumenes } from './volumenes.js';

/**
 * Pantalla 1 — Compensation & Training.
 * Salarios, incentivos, horas extra, supervisores, trabajadores y costo laboral por planta.
 * Productividad proyectada y descuento de materiales por BP vienen de entradas manuales (estimado:true).
 */
export const compensation = memo((dec, base) => {
  const d = dec.compensation;
  const vol = volumenes(dec, base);
  const ant = base.anterior.trabajo;
  const dsc = base.constantes.produccion.descuentoMaterialesBP.valor;
  const porPlanta = {};
  for (const p of REGIONES) {
    const a = ant[p];
    const v = vol[p];
    const activa = v.capacidad > 0;
    const prod = num(dec.estimados.productividad?.[p]);
    const baseSalario = a.baseSalario ? redondear(a.baseSalario * (1 + num(d.pctBase?.[p]) / 100), 0) : 0;
    const incPar = num(d.incentivo?.[p]);
    const fringe = num(d.fringe?.[p]);
    // Pares no rechazados por obrero (ponderados por línea) y regla observada: se trunca al dólar.
    const noRechPorObrero = prod * (v.marca ? 1 - v.tasaRechazoMarca : 1);
    const incentivo = activa ? piso(incPar * noRechPorObrero) : 0;
    const regular = baseSalario + incentivo + fringe;
    const trabajadoresMarca = prod ? redondear((Math.min(v.capacidad, v.marca) * 1000) / prod, 0) : 0;
    const trabajadores = prod ? redondear((v.regTotal * 1000) / prod, 0) : 0;
    // Horas extra por obrero: 1.5 × base × (pares OT ÷ pares regulares) + incentivo por los pares OT no rechazados.
    const otNoRech = v.otMarca * (1 - v.tasaRechazoMarca) + v.otPL * (1 - v.tasaRechazoPL);
    const otBase = v.regTotal ? 1.5 * baseSalario * (v.otTotal / v.regTotal) : 0;
    const otInc = trabajadores ? (incPar * otNoRech * 1000) / trabajadores : 0;
    const overtime = activa ? redondear(otBase + otInc, 0) : 0;
    const total = regular + overtime;
    const ratio = num(d.ratioSupervisores?.[p]);
    const supervisores = ratio ? redondear(trabajadores / ratio, 0) : 0;
    const supSalario = a.supervisorSalario ? redondear(a.supervisorSalario * (1 + num(d.pctSupervisor?.[p]) / 100), 0) : 0;
    const bp = num(d.bpTraining?.[p]);
    const parTotal = v.total;
    const mk = (miles) => ({ miles, porPar: divide(miles, parTotal) });
    const baseM = (trabajadores * baseSalario) / 1000;
    const incM = (trabajadores * incentivo) / 1000;
    const friM = (trabajadores * fringe) / 1000;
    const otM = (trabajadores * overtime) / 1000;
    const subtotal = baseM + incM + friM + otM;
    const bpM = (trabajadores * bp) / 1000;
    const supM = (supervisores * supSalario) / 1000;
    porPlanta[p] = {
      habilitada: activa,
      salarioMinimo: base.anterior.salarioMinimo[p],
      supervisorMinimo: base.anterior.salarioSupervisorMinimo[p],
      salarioBase: baseSalario, incentivoPorObrero: incentivo, fringe,
      totalRegular: activa ? regular : 0, overtimePorObrero: overtime, totalCompensacion: activa ? total : 0,
      incentivoPctRegular: regular ? redondear((incentivo / regular) * 100, 1) : 0,
      bpPorObrero: bp,
      impactoMaterialesBP: activa ? est({ estandar: -redondear(dsc * dec.brandedProduction.precioEstandar, 2), superior: -redondear(dsc * dec.brandedProduction.precioSuperior, 2) }, 'viene del BP acumulado; fórmula no publicada') : { valor: { estandar: 0, superior: 0 }, estimado: true },
      ratioSupervisores: ratio, supervisores, supervisorSalario: supSalario,
      productividad: est(prod, 'entrada manual (BSG no publica la fórmula)'),
      trabajadores, trabajadoresSegunMarca: trabajadoresMarca,
      costoLaboral: {
        paresBase: parTotal,
        salariosBase: mk(baseM), incentivos: mk(incM), fringe: mk(friM), horasExtra: mk(otM), subtotalObreros: mk(subtotal),
        bp: mk(bpM), supervisores: mk(supM), total: mk(subtotal + bpM + supM),
      },
      _interno: {
        costoRegularPorParRegular: divide(baseM + incM + friM, v.regTotal),
        costoOTPorParOT: divide(otM, v.otTotal),
      },
    };
  }
  return { porPlanta, anterior: ant, anteriorIndustria: Object.fromEntries(REGIONES.map((r) => [r, ant[r].industria])) };
});
