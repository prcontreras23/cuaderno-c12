import { REGIONES, memo, suma } from './util.js';
import { ventas } from './ventas.js';
import { productionFacilities } from './productionFacilities.js';
import { estadoDeResultados } from './estadoDeResultados.js';
import { flujoDeCaja } from './flujoDeCaja.js';
import { prestamos } from './prestamos.js';
import { corporateCitizenship } from './corporateCitizenship.js';

/** Balance proyectado y razones de crédito del Año 12. */
export const balance = memo((dec, base) => {
  const ac = base.balanceY11;
  const vt = ventas(dec, base);
  const fac = productionFacilities(dec, base);
  const er = estadoDeResultados(dec, base).total;
  const fc = flujoDeCaja(dec, base);
  const pr = prestamos(dec, base);
  const cc = corporateCitizenship(dec, base);
  const inventarios = suma(REGIONES.map((w) => vt.porRegion[w].costoInventarioFinal));
  const dep = suma(REGIONES.map((p) => fac.porPlanta[p].depreciacion.total));
  const capex = fc.salidas.expansionInstalaciones + fc.salidas.compraEquipo + fc.salidas.opcionesMejora + fc.salidas.eficienciaEnergetica;
  const fijosNetos = ac.activoFijoNeto + capex - fc.entradas.ventaEquipoUsado - dep;
  const activos = fc.cajaFinal + fc.cuentasPorCobrarFinal + inventarios + fijosNetos;
  const proxPagoLP = suma(pr.existentes.map((p) => (p.saldoTrasProgramado - p.anticipado > 0 ? p.programado : 0)));
  const prestamosLP = pr.saldoLargoPlazoFinal - proxPagoLP;
  const pasivos = fc.cuentasPorPagarFinal + fc.entradas.prestamo1Anio + fc.entradas.prestamoSobregiro + proxPagoLP + prestamosLP;
  const patrimonio = ac.patrimonio + er.utilidadNeta - fc.salidas.dividendos - fc.salidas.recompraAcciones + fc.entradas.emisionAcciones;
  const flujoOperativo = er.utilidadNeta + dep;
  return {
    activos: { caja: fc.cajaFinal, cuentasPorCobrar: fc.cuentasPorCobrarFinal, inventarios, activoCorriente: fc.cajaFinal + fc.cuentasPorCobrarFinal + inventarios, activoFijoNeto: fijosNetos, total: activos },
    pasivos: { cuentasPorPagar: fc.cuentasPorPagarFinal, prestamo1Anio: fc.entradas.prestamo1Anio, porcionCorrienteLP: proxPagoLP, sobregiro: fc.entradas.prestamoSobregiro, prestamosLP, total: pasivos },
    patrimonio, depreciacionTotal: dep, flujoOperativo,
    razones: {
      coberturaIntereses: er.interesNeto > 0 ? er.utilidadOperativa / er.interesNeto : null,
      deudaActivos: activos ? pasivos / activos : 0,
      razonRiesgoDefault: pr.principalTotal > 0 ? flujoOperativo / pr.principalTotal : null,
      razonCorriente: pasivos ? (fc.cajaFinal + fc.cuentasPorCobrarFinal + inventarios) / (fc.cuentasPorPagarFinal + fc.entradas.prestamo1Anio + fc.entradas.prestamoSobregiro + proxPagoLP) : null,
    },
    cuadre: { activosMenosPasivosMenosPatrimonio: activos - pasivos - patrimonio },
  };
});
