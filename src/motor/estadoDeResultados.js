import { REGIONES, num, redondear, memo, divide, suma, sumaRegiones, porRegion } from './util.js';
import { ventas } from './ventas.js';
import { privateLabel } from './privateLabel.js';
import { prestamos } from './prestamos.js';
import { corporateCitizenship } from './corporateCitizenship.js';
import { celebrities } from './celebrities.js';

/** Estado de resultados proyectado del Año 12: por región, por canal y consolidado. */
export const estadoDeResultados = memo((dec, base) => {
  const vt = ventas(dec, base);
  const pl = privateLabel(dec, base);
  const pr = prestamos(dec, base);
  const cc = corporateCitizenship(dec, base);
  const cel = celebrities(dec, base);
  const fin = base.financiero;
  const porReg = {};
  for (const w of REGIONES) {
    const x = vt.porRegion[w];
    const p = pl.porRegion[w];
    const inc = p.incorporar ? 1 : 0;
    const plIng = inc * p.ingresos.netos;
    const plCosto = inc * (p.costoProduccion + p.cambioCosto + p.fletePuro + p.arancelTotal);
    const plAlmacen = inc * p.empaque;
    const empaqueReciclado = dec.corporateCitizenship?.empaqueReciclado === 'Yes' ? base.constantes.ciudadania.empaqueReciclado.porPar * (x.total + inc * p.paresOfrecidos) : 0;
    const ingresos = x.resultado.internet.ingresosNetos + x.resultado.mayoreo.ingresosNetos + plIng;
    const costo = x.resultado.internet.costoVentas + x.resultado.mayoreo.costoVentas + plCosto;
    const almacen = x.resultado.internet.almacen + x.resultado.mayoreo.almacen + plAlmacen + empaqueReciclado;
    const mercadeo = x.resultado.internet.mercadeo + x.resultado.mayoreo.mercadeo + cel.costoAnual.valor * divide(x.total, sumaRegiones(porRegion((r) => vt.porRegion[r].total))); // celebridades: sin verificar
    const admin = x.resultado.internet.admin + x.resultado.mayoreo.admin;
    porReg[w] = {
      ingresosInternet: x.resultado.internet.ingresosNetos, ingresosMayoreo: x.resultado.mayoreo.ingresosNetos, ingresosMarcaPrivada: plIng,
      ingresosNetos: ingresos, costoParesVendidos: costo, almacen, mercadeo, admin,
      utilidadOperativa: ingresos - costo - almacen - mercadeo - admin,
      cambioIngresos: x.ingresos.internet.cambio + x.ingresos.mayoreo.cambio + inc * p.ingresos.cambio,
    };
  }
  const tot = (campo) => sumaRegiones(porRegion((w) => porReg[w][campo]));
  const utilidadOperativa = tot('utilidadOperativa');
  const intExpense = pr.interesTotal;
  const intIncome = base.balanceY11.caja * fin.interesSobreCaja;
  const interesNeto = intExpense - intIncome;
  const donacion = num(dec.corporateCitizenship?.donacionMonto) > 0
    ? num(dec.corporateCitizenship.donacionMonto)
    : Math.max(0, (num(dec.corporateCitizenship?.donacionPct) / 100) * (utilidadOperativa - interesNeto));
  const antesImpuestos = utilidadOperativa - interesNeto - donacion;
  const impuestos = Math.max(0, antesImpuestos * fin.impuesto);
  const utilidadNeta = antesImpuestos - impuestos;
  return {
    porRegion: porReg,
    total: {
      ingresosInternet: tot('ingresosInternet'), ingresosMayoreo: tot('ingresosMayoreo'), ingresosMarcaPrivada: tot('ingresosMarcaPrivada'),
      ingresosNetos: tot('ingresosNetos'), costoParesVendidos: tot('costoParesVendidos'), almacen: tot('almacen'), mercadeo: tot('mercadeo'), admin: tot('admin'),
      utilidadOperativa, interesGasto: intExpense, interesIngreso: intIncome, interesNeto, otrosGastos: donacion,
      utilidadAntesImpuestos: antesImpuestos, impuestos, utilidadNeta,
    },
    marca: {
      internet: Object.fromEntries(REGIONES.map((w) => [w, vt.porRegion[w].resultado.internet])),
      mayoreo: Object.fromEntries(REGIONES.map((w) => [w, vt.porRegion[w].resultado.mayoreo])),
    },
    donaciones: donacion,
    avisos: [...vt.avisos, ...pl.avisos],
  };
});
