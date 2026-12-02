import { REGIONES, num, est, memo, suma, divide } from './util.js';
import { volumenes } from './volumenes.js';
import { ventas } from './ventas.js';

/** Pantalla 9 — Corporate Citizenship. Costos tomados de lo que dice la pantalla; sin verificar contra números (todo guardado está en cero). */
export const corporateCitizenship = memo((dec, base) => {
  const c = dec.corporateCitizenship ?? {};
  const k = base.constantes.ciudadania;
  const vol = volumenes(dec, base);
  const vt = ventas(dec, base);
  const plantas = REGIONES.filter((p) => vol[p].capacidad > 0).length;
  const trabajadores = REGIONES.reduce((s, p) => s + (vol[p].capacidad > 0 ? Math.round((vol[p].regTotal * 1000) / Math.max(1, num(dec.estimados.productividad?.[p]))) : 0), 0);
  const paresVendidos = suma(REGIONES.map((w) => vt.porRegion[w].total));
  const si = (x) => x === 'Yes';
  const empaque = si(c.empaqueReciclado) ? k.empaqueReciclado.porPar * paresVendidos : 0;
  const energia = num(c.eficienciaEnergetica);
  const etica = si(c.etica) ? k.etica.anual : 0;
  const cafeteriaAnual = si(c.cafeteria) ? k.cafeteria.anualPorPlanta * plantas : 0;
  const cafeteriaInv = si(c.cafeteria) ? k.cafeteria.inversion * plantas : 0;
  const seguridadAnual = si(c.seguridad) ? k.seguridad.anualPorPlanta * plantas : 0;
  const seguridadInv = si(c.seguridad) ? k.seguridad.inversion * plantas : 0;
  const codigo = si(c.codigoProveedores) ? k.codigoProveedores.anualPorPlanta * plantas : 0;
  const donaciones = num(c.donacionMonto); // si se usa el % de la utilidad antes de impuestos, lo resuelve estadoDeResultados
  const adminCSRC = etica + cafeteriaAnual + seguridadAnual + codigo;
  const capital = cafeteriaInv + seguridadInv;
  const sinDonacion = empaque + energia + adminCSRC + capital;
  return {
    iniciativas: {
      empaqueReciclado: si(c.empaqueReciclado), eficienciaEnergetica: energia, donacionMonto: donaciones, donacionPctUtilidad: num(c.donacionPct),
      etica: si(c.etica), cafeteria: si(c.cafeteria), seguridad: si(c.seguridad), codigoProveedores: si(c.codigoProveedores),
    },
    costos: { empaque, energia, etica, cafeteriaAnual, cafeteriaInversion: cafeteriaInv, seguridadAnual, seguridadInversion: seguridadInv, codigoProveedores: codigo, adminCSRC, inversionCapital: capital },
    desembolsosCaja: { total: sinDonacion, donaciones, porPar: divide(sinDonacion + donaciones, paresVendidos) },
    efectosSinModelar: est(null, 'el efecto de estas iniciativas en imagen y productividad no está publicado; solo se calcula el costo'),
    historial: { y7a11: { reciclado: 'No', energia: 0, donaciones: 0, etica: 'No', condiciones: 'No', seguridad: 'No', codigo: 'No', totalCaja: 0, porPar: 0 } },
    industria: base.competencia.ciudadaniaIndustria,
    trabajadores,
  };
});
