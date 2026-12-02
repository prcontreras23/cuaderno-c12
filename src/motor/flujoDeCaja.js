import { REGIONES, num, memo, suma, sumaRegiones, porRegion } from './util.js';
import { ventas } from './ventas.js';
import { privateLabel } from './privateLabel.js';
import { costosPlanta } from './costosPlanta.js';
import { productionFacilities } from './productionFacilities.js';
import { distribution } from './distribution.js';
import { estadoDeResultados } from './estadoDeResultados.js';
import { prestamos } from './prestamos.js';
import { corporateCitizenship } from './corporateCitizenship.js';

/** Flujo de caja proyectado del Año 12. */
export const flujoDeCaja = memo((dec, base) => {
  const f = dec.finance;
  const fin = base.financiero;
  const ac = base.balanceY11;
  const rb = base.reglasBalance;
  const er = estadoDeResultados(dec, base);
  const cp = costosPlanta(dec, base);
  const fac = productionFacilities(dec, base);
  const pl = privateLabel(dec, base);
  const dist = distribution(dec, base);
  const pr = prestamos(dec, base);
  const cc = corporateCitizenship(dec, base);
  const T = er.total;
  const precio = base.acciones.precio;
  // Ingresos por ventas → cobros
  const ventasCredito = T.ingresosMayoreo + T.ingresosMarcaPrivada;
  const cxcFin = ventasCredito * rb.cuentasPorCobrarFraccion;
  const cobros = T.ingresosNetos + ac.cuentasPorCobrar - cxcFin;
  // Materiales
  const materiales = suma(REGIONES.map((p) => cp[p].materialesTotal));
  const cxpFin = materiales * rb.cuentasPorPagarFraccion;
  const pagoMateriales = materiales + ac.cuentasPorPagar - cxpFin;
  // El ajuste de tipo de cambio sobre costos (pares entrantes y marca privada) se paga en caja y BSG lo muestra
  // dentro de "Production Expenses": 143 + 14 = 157 en el Año 12, que es lo que faltaba frente a los 106,520 de BSG.
  const cambioCostos = suma(REGIONES.map((w) => dist.almacenes[w].costos.ajusteTipoCambio.miles)) + suma(REGIONES.map((w) => (pl.porRegion[w].incorporar ? pl.porRegion[w].cambioCosto : 0)));
  const produccion = suma(REGIONES.map((p) => cp[p].gastoProduccionSinMaterialesNiDep)) + cambioCostos;
  let distCaja = 0;
  for (const w of REGIONES) {
    distCaja += dist.almacenes[w].costos.total.miles;
    const p = pl.porRegion[w];
    if (p.incorporar) distCaja += p.fletePuro + p.arancelTotal + p.empaque;
  }
  distCaja += cc.costos.empaque;
  const mercadeoAdmin = T.mercadeo + T.admin;
  const compraEquipo = suma(REGIONES.map((p) => fac.porPlanta[p].desembolsos.equipoNuevo + fac.porPlanta[p].desembolsos.equipoReacondicionado));
  const ventaEquipo = suma(REGIONES.map((p) => fac.porPlanta[p].desembolsos.valorLibrosVendido));
  const opciones = suma(REGIONES.map((p) => fac.porPlanta[p].desembolsos.opcionesMejora));
  const espacioNuevo = suma(REGIONES.map((p) => fac.porPlanta[p].desembolsos.espacioNuevo)) + cc.costos.inversionCapital;
  const energia = cc.costos.energia;
  const emision = num(f.emisionAcciones);
  const recompra = num(f.recompraAcciones);
  const avisos = [];
  if (emision > base.acciones.maxEmision) avisos.push(`Finance: la emisión (${emision}k) supera el máximo ${base.acciones.maxEmision}k.`);
  if (recompra > base.acciones.maxRecompra) avisos.push(`Finance: la recompra (${recompra}k) supera el máximo ${base.acciones.maxRecompra}k.`);
  const accionesInicio = base.acciones.enCirculacionInicio;
  const accionesFin = accionesInicio + emision - recompra;
  const dividendos = num(f.dividendo) * accionesInicio;
  const interesCaja = T.interesIngreso;
  const entradasSinSobregiro = ac.caja + cobros + num(f.prestamo1) + num(f.prestamo5) + num(f.prestamo10) + emision * precio + ventaEquipo + interesCaja;
  const salidas = {
    pagoMateriales, produccion, distribucion: distCaja, mercadeoAdmin,
    expansionInstalaciones: espacioNuevo, compraEquipo, opcionesMejora: opciones, eficienciaEnergetica: energia,
    prestamo1Anio: pr.pagoPrestamo1Anio, prestamo5: 0, prestamo10: pr.pagoProgramado10 + pr.pagoAnticipado,
    interesPrestamos: pr.interesTotal, interesSobregiroY11: ac.sobregiro * fin.tasaSobregiroAnterior,
    recompraAcciones: recompra * precio, impuestos: T.impuestos, dividendos, donaciones: er.donaciones, multa: 0,
  };
  const totalSalidas = suma(Object.values(salidas));
  let sobregiro = 0;
  let finalCaja = entradasSinSobregiro - totalSalidas;
  if (finalCaja < 0) { sobregiro = -finalCaja; finalCaja = 0; }
  const entradas = {
    cajaInicial: ac.caja, cobrosVentas: cobros, prestamo1Anio: num(f.prestamo1), prestamo5: num(f.prestamo5), prestamo10: num(f.prestamo10),
    emisionAcciones: emision * precio, ventaEquipoUsado: ventaEquipo, interesSobreCaja: interesCaja, prestamoSobregiro: sobregiro, reembolso: 0,
  };
  const totalEntradas = suma(Object.values(entradas));
  return {
    entradas: { ...entradas, total: totalEntradas }, salidas: { ...salidas, total: totalSalidas },
    cajaFinal: totalEntradas - totalSalidas,
    cuentasPorCobrarFinal: cxcFin, cuentasPorPagarFinal: cxpFin, materialesDelAnio: materiales,
    accionesFin, accionesInicio, avisos,
  };
});
