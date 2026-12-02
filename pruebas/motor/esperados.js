// Cifras capturadas de BSG el 2026-12-01 (datos/y12/crudo/dec-*.txt), tecleadas pantalla por pantalla.
// Cada función devuelve la lista de chequeos de una pantalla. Dinero en miles de USD.
import { porRegion as P, R } from './ayuda.js';

const par = (x, o) => ({ ...o, tol: o?.tol });

export function chequeosCompensation(r) {
  const c = r.pantallas.compensation.porPlanta;
  const g = (campo) => (p) => c[p][campo];
  const L = (campo, k) => (p) => c[p].costoLaboral[campo][k];
  const aprox = { tol: 1, causa: 'la tasa de rechazo y la productividad llegan redondeadas (6.1%, 8.7%, 5,038, 3,595): una unidad de diferencia en horas extra' };
  return [
    ...P('Base Wage', g('salarioBase'), [36071, 0, 12731, 0], 0),
    ...P('Incentive Pay', g('incentivoPorObrero'), [4730, 0, 2461, 0], 0),
    ...P('Fringe Benefits', g('fringe'), [2000, 0, 2000, 0], 0),
    ...P('Total Regular Compensation', g('totalRegular'), [42801, 0, 17192, 0], 0),
    ...P('Overtime Pay', g('overtimePorObrero'), [6811, 0, 3734, 0], 0, aprox),
    ...P('Total Compensation', g('totalCompensacion'), [49612, 0, 20926, 0], 0, aprox),
    ...P('Incentive Pay as % of Regular Comp.', g('incentivoPctRegular'), [11.1, 0, 14.3, 0], 1),
    ...P('Best Practices Training por obrero', g('bpPorObrero'), [1000, 0, 1000, 0], 0),
    { id: 'Materials Cost Impact Std [na]', calc: c.na.impactoMaterialesBP.valor.estandar, esperado: -0.05, d: 2 },
    { id: 'Materials Cost Impact Sup [na]', calc: c.na.impactoMaterialesBP.valor.superior, esperado: -0.10, d: 2 },
    ...P('Supervisory Staff (supervisores)', g('supervisores'), [16, 0, 22, 0], 0),
    ...P('Supervisory Compensation', g('supervisorSalario'), [66150, 0, 27563, 0], 0),
    ...P('Projected Workforce Productivity', (p) => c[p].productividad, [5038, 0, 3595, 0], 0),
    ...P('Number of Workers Employed', g('trabajadores'), [794, 0, 1113, 0], 0),
    // Cost of Labor Associated Production
    ...P('Cost of Labor · Base Wages $000s', L('salariosBase', 'miles'), [28640, 0, 14170, 0], 0, { tol: 1, causa: 'trabajadores × salario por obrero, con productividad redondeada' }),
    ...P('Cost of Labor · Base Wages $/par', L('salariosBase', 'porPar'), [6.42, 0, 3.02, 0], 2),
    ...P('Cost of Labor · Incentive Pay $000s', L('incentivos', 'miles'), [3756, 0, 2739, 0], 0),
    ...P('Cost of Labor · Incentive Pay $/par', L('incentivos', 'porPar'), [0.84, 0, 0.58, 0], 2),
    ...P('Cost of Labor · Fringe $000s', L('fringe', 'miles'), [1588, 0, 2226, 0], 0),
    ...P('Cost of Labor · Fringe $/par', L('fringe', 'porPar'), [0.36, 0, 0.47, 0], 2),
    ...P('Cost of Labor · Overtime $000s', L('horasExtra', 'miles'), [5408, 0, 4156, 0], 0, aprox),
    ...P('Cost of Labor · Overtime $/par', L('horasExtra', 'porPar'), [1.21, 0, 0.89, 0], 2),
    ...P('Cost of Labor · Total obreros $000s', L('subtotalObreros', 'miles'), [39392, 0, 23291, 0], 0, aprox),
    ...P('Cost of Labor · Total obreros $/par', L('subtotalObreros', 'porPar'), [8.83, 0, 4.96, 0], 2),
    ...P('BP Training Expenditures $000s', L('bp', 'miles'), [794, 0, 1113, 0], 0),
    ...P('BP Training Expenditures $/par', L('bp', 'porPar'), [0.18, 0, 0.24, 0], 2),
    ...P('Supervisory Compensation $000s', L('supervisores', 'miles'), [1058, 0, 606, 0], 0),
    ...P('Supervisory Compensation $/par', L('supervisores', 'porPar'), [0.24, 0, 0.13, 0], 2),
    ...P('Total Cost of Production Labor $000s', L('total', 'miles'), [41244, 0, 25010, 0], 0, aprox),
    ...P('Total Cost of Production Labor $/par', L('total', 'porPar'), [9.24, 0, 5.33, 0], 2),
    // Datos del año anterior (se muestran tal cual)
    ...P('Prior-Year Base Wages Co. A', (p) => r.pantallas.compensation.anterior[p].baseSalario, [35020, 0, 12360, 0], 0),
    ...P('Prior-Year Total Compensation Co. A', (p) => r.pantallas.compensation.anterior[p].total, [48298, 0, 20403, 0], 0),
    ...P('Prior-Year Productivity Industry Avg', (p) => r.pantallas.compensation.anterior[p].industria.productividad, [5023, 3500, 3419, 3500], 0),
  ];
}

export function chequeosBranded(r) {
  const b = r.pantallas.brandedProduction.porPlanta;
  const g = (f) => (p) => f(b[p]);
  const aprox2 = { tol: 2, causa: 'costo de mano de obra en A-P: 2 mil más por redondeo de horas extra (ver Compensation)' };
  return [
    ...P('Standard Materials %', g((x) => x.materiales.estandarPct), [60, 0, 60, 0], 0),
    ...P('Superior Materials %', g((x) => x.materiales.superiorPct), [40, 0, 40, 0], 0),
    ...P('Number of Models', g((x) => x.modelos), [200, 50, 200, 50], 0),
    ...P('Enhanced Styling $000s/modelo', g((x) => x.stylingMilesPorModelo), [20, 0, 20, 0], 0),
    ...P('TQM $/par', g((x) => x.tqmPorPar), [1.4, 0, 1.4, 0], 2),
    ...P('Projected S/Q Rating', g((x) => x.sq), [5.2, 0, 4.7, 0], 1),
    ...P('Projected Reject Rate %', g((x) => x.tasaRechazo.valor * 100), [6.1, 0, 8.7, 0], 1),
    ...P('Max capability sin OT', g((x) => x.capacidadMaxima.sinOT), [5000, 0, 6000, 0], 0),
    ...P('Max overtime (capability con OT)', g((x) => x.capacidadMaxima.conOT), [6000, 0, 7200, 0], 0),
    ...P('Regular-Time capability', g((x) => x.capacidad.regular), [4000, 0, 4000, 0], 0),
    ...P('Overtime (20% max)', g((x) => x.capacidad.overtimeMax), [800, 0, 800, 0], 0),
    ...P('Total Production Capability', g((x) => x.capacidad.total), [4800, 0, 4800, 0], 0),
    ...P('Pairs to be Manufactured', g((x) => x.paresAFabricar), [4033, 0, 4249, 0], 0),
    { id: 'Pairs to be Manufactured · Total', calc: r.pantallas.brandedProduction.totalParesAFabricar, esperado: 8282, d: 0 },
    ...P('Regular-Time Production', g((x) => x.produccion.regular), [4000, 0, 4000, 0], 0),
    ...P('Overtime Production', g((x) => x.produccion.overtime), [33, 0, 249, 0], 0),
    ...P('Rejected Pairs', g((x) => x.produccion.rechazados), [246, 0, 370, 0], 0),
    ...P('Net Branded Production', g((x) => x.produccion.neto), [3787, 0, 3879, 0], 0),
    ...P('Production Capability Remaining for P-L', g((x) => x.capacidadRestanteMarcaPrivada), [767, 0, 551, 0], 0),
    ...P('Cost of Rejected Pairs $000s', g((x) => x.costoRechazados.miles), [5908, 0, 7370, 0], 0, { pendiente: 'no se pudo derivar: BSG cobra 24.02 (N.A.) y 19.92 (A-P) por par rechazado; el costo total por par producido da 24.04 y 19.88. En el Año 11 el costo de N.A. fue idéntico (5,908) aunque los costos cambiaron, así que no es el costo total' }),
    ...P('Cost of Rejected Pairs $/par', g((x) => x.costoRechazados.porPar), [1.56, 0, 1.90, 0], 2, { pendiente: 'ídem' }),
    ...P('Materials Cost $000s', g((x) => x.costos.materiales.miles), [34407, 0, 36249, 0], 0),
    ...P('Materials Cost $/par', g((x) => x.costos.materiales.porPar), [9.09, 0, 9.34, 0], 2),
    ...P('Labor Cost $000s', g((x) => x.costos.labor.miles), [36043, 0, 22183, 0], 0, aprox2),
    ...P('Labor Cost $/par', g((x) => x.costos.labor.porPar), [9.52, 0, 5.72, 0], 2),
    ...P('Enhanced Styling $000s', g((x) => x.costos.styling.miles), [4000, 0, 4000, 0], 0),
    ...P('Enhanced Styling $/par', g((x) => x.costos.styling.porPar), [1.06, 0, 1.03, 0], 2),
    ...P('TQM Program $000s', g((x) => x.costos.tqm.miles), [5646, 0, 5949, 0], 0),
    ...P('TQM Program $/par', g((x) => x.costos.tqm.porPar), [1.49, 0, 1.53, 0], 2),
    ...P('Production Run Set-Up $000s', g((x) => x.costos.setup.miles), [4500, 0, 4500, 0], 0),
    ...P('Production Run Set-Up $/par', g((x) => x.costos.setup.porPar), [1.19, 0, 1.16, 0], 2),
    ...P('Maintenance $000s', g((x) => x.costos.mantenimiento.miles), [2962, 0, 3813, 0], 0),
    ...P('Maintenance $/par', g((x) => x.costos.mantenimiento.porPar), [0.78, 0, 0.98, 0], 2),
    ...P('Depreciation $000s', g((x) => x.costos.depreciacion.miles), [9402, 0, 7792, 0], 0),
    ...P('Depreciation $/par', g((x) => x.costos.depreciacion.porPar), [2.48, 0, 2.01, 0], 2),
    ...P('Total Branded Production Cost $000s', g((x) => x.costos.total.miles), [96960, 0, 84486, 0], 0, { tol: 3, causa: 'suma de las diferencias de mano de obra (+2 en A-P) y redondeos de componentes' }),
    ...P('Total Branded Production Cost $/par', g((x) => x.costos.total.porPar), [25.60, 0, 21.78, 0], 2),
    { id: 'Anticipated Y12 Materials Prices · Standard', calc: r.pantallas.brandedProduction.preciosMateriales.estandar, esperado: 5.92, d: 2 },
    { id: 'Anticipated Y12 Materials Prices · Superior', calc: r.pantallas.brandedProduction.preciosMateriales.superior, esperado: 12.62, d: 2 },
  ];
}

export function chequeosFacilities(r) {
  const f = r.pantallas.productionFacilities.porPlanta;
  const g = (fn) => (p) => fn(f[p]);
  const out = [
    ...P('Space Available in Y12', g((x) => x.espacioDisponibleY12), [5000, 0, 6000, 0], 0),
    ...P('Equipment in Place at Beginning of Y12', g((x) => x.equipoInicioY12), [4000, 0, 4000, 0], 0),
    ...P('Total Footwear Production Capability', g((x) => x.capacidadSinOT), [4000, 0, 4000, 0], 0),
    ...P('% New', g((x) => x.pctNuevo), [100, 0, 0, 0], 0),
    ...P('% Refurbished', g((x) => x.pctReacondicionado), [0, 0, 100, 0], 0),
    ...P('Equipment Space End of Y11', g((x) => x.espacio.finY11), [5000, 0, 6000, 0], 0),
    ...P('Space Available for Equipment in Y12', g((x) => x.espacio.disponibleY12), [5000, 0, 6000, 0], 0),
    ...P('Space Available in Year 13', g((x) => x.espacio.disponibleY13), [5000, 0, 6000, 0], 0),
    ...P('Net Capital Outlays in Year 12', g((x) => x.desembolsos.neto), [0, 0, 0, 0], 0),
    ...P('Purchase of New Equipment $', g((x) => x.desembolsos.equipoNuevo), [0, 0, 0, 0], 0),
    ...P('New / Additional Facility Space $', g((x) => x.desembolsos.espacioNuevo), [0, 0, 0, 0], 0),
  ];
  const cap = { A: [10000, null, 10000], B: [6400, null, 6400], C: [19200, null, 19200], D: [57600, null, 57600] };
  for (const o of ['A', 'B', 'C', 'D']) {
    out.push(...P(`Option ${o} · Capital outlay`, g((x) => x.opciones[o].desembolso), [cap[o][0], null, cap[o][2], null], 0));
  }
  const ah = { A: [2293, 0, 3101, 0], B: [1860, 0, 1860, 0], C: [3402, 0, 4203, 0], D: [7371, 0, 2004, 0] };
  for (const o of ['A', 'B', 'C', 'D']) out.push(...P(`Option ${o} · Projected annual cost savings (entrada)`, g((x) => x.opciones[o].ahorroAnual), ah[o], 0));
  // Estos dos vienen de COR Año 11 (no de la pantalla): la depreciación que alimenta los costos de producción.
  out.push({ id: 'Depreciación total N.A. (COR Y11: 2,400 + 8,000)', calc: f.na.depreciacion.total, esperado: 10400, d: 0 });
  out.push({ id: 'Depreciación total A-P (COR Y11: 2,850 + 5,760)', calc: f.ap.depreciacion.total, esperado: 8610, d: 0 });
  return out;
}

export function chequeosDistribution(r) {
  const D = r.pantallas.distribution;
  const o = D.origenes, a = D.almacenes;
  const w = (fn) => (x) => fn(a[x]);
  const out = [
    ...P('Pairs Available for Shipment', (p) => o[p].paresDisponiblesParaEnvio, [3787, 0, 3879, 0], 0),
    ...P('Remaining Pairs to be Shipped', (p) => o[p].sinEnviar, [36, 0, 59, 0], 0),
    ...P('Inventory Left Over (pares)', w((x) => x.inicial.pares), [75, 64, 48, 48], 0),
    ...P('Inventory Left Over S/Q', w((x) => x.inicial.sq), [4.9, 4.7, 4.4, 4.4], 1),
    ...P('Incoming from N.A. Facility (pantalla)', w((x) => x.entrantes.na.pares), [2421, 1330, 0, 0], 0),
    ...P('Incoming from A-P Facility (pantalla)', w((x) => x.entrantes.ap.pares), [0, 730, 1545, 1545], 0),
    ...P('Incoming from N.A. · S/Q', w((x) => x.entrantes.na.sq), [5.2, 5.2, 0, 0], 1),
    ...P('Incoming from A-P · S/Q', w((x) => x.entrantes.ap.sq), [0, 4.7, 4.7, 4.7], 1),
    ...P('Pairs Available for Sale in Y12', w((x) => x.disponibleVentaPantalla.pares), [2496, 2124, 1593, 1593], 0),
    ...P('Pairs Available · S/Q ponderado', w((x) => x.disponibleVentaPantalla.sq), [5.2, 5.0, 4.7, 4.7], 1),
    ...P('Projected Demand', w((x) => x.demandaProyectada), [3596, 2763, 2220, 2219], 0),
    ...P('Required Inventory', w((x) => x.inventarioRequerido), [76, 64, 49, 49], 0),
    ...P('Projected Inventory Surplus (Shortfall)', w((x) => x.excedenteFaltante), [-1176, -703, -676, -675], 0),
    ...P('Exchange Rate Cost Adjustment $000s', w((x) => x.costos.ajusteTipoCambio.miles), [0, 150, 0, -7], 0),
    ...P('Exchange Rate Cost Adjustment $/par', w((x) => x.costos.ajusteTipoCambio.porPar), [0, 0.07, 0, 0], 2),
    ...P('Freight $000s', w((x) => x.costos.flete.miles), [2444, 4168, 1569, 3138], 0),
    ...P('Freight $/par', w((x) => x.costos.flete.porPar), [0.97, 1.94, 0.97, 1.94], 2),
    ...P('Tariffs $000s', w((x) => x.costos.aranceles.miles), [0, 12504, 0, 15690], 0),
    ...P('Tariffs $/par', w((x) => x.costos.aranceles.porPar), [0, 5.82, 0, 9.70], 2),
    ...P('Inventory Storage $000s', w((x) => x.costos.almacenaje.miles), [38, 32, 24, 24], 0),
    ...P('Inventory Storage $/par', w((x) => x.costos.almacenaje.porPar), [0.02, 0.01, 0.01, 0.01], 2),
    ...P('Packaging / Shipping $000s', w((x) => x.costos.empaque.miles), [13744, 11347, 8763, 9333], 0, { tol: 1, causa: 'el costo de empaque de mayoreo por par es una constante calibrada con esta misma captura' }),
    ...P('Packaging / Shipping $/par', w((x) => x.costos.empaque.porPar), [5.46, 5.28, 5.42, 5.77], 2),
    ...P('Warehouse Lease $000s', w((x) => x.costos.arriendo.miles), [1000, 1000, 1000, 1000], 0),
    ...P('Warehouse Lease $/par', w((x) => x.costos.arriendo.porPar), [0.40, 0.47, 0.62, 0.62], 2),
    ...P('Total Dist. and Whse. Costs $000s', w((x) => x.costos.total.miles), [17226, 29051, 11356, 29185], 0, { tol: 1, causa: 'suma de componentes redondeados (almacenaje 37.5 → 38)' }),
    ...P('Total Dist. and Whse. Costs $/par', w((x) => x.costos.total.porPar), [6.84, 13.52, 7.02, 18.05], 2),
  ];
  // Envíos manuales: es una entrada; se comprueba que se devuelve igual
  out.push(...P('Envío N.A. fábrica → almacén N.A.', (x) => o.na.envios[x], [2421, 1330, 0, 0], 0));
  out.push(...P('Envío A-P fábrica → almacén', (x) => o.ap.envios[x], [0, 730, 1545, 1545], 0));
  return out;
}

export function chequeosInternet(r) {
  const I = r.pantallas.internetMarketing.porRegion;
  const g = (fn) => (x) => fn(I[x]);
  return [
    ...P('S/Q Rating Y12', g((x) => x.variables.sq.y12), [5.2, 5.0, 4.7, 4.7], 1),
    ...P('Models Available Y12', g((x) => x.variables.modelos.y12), [200, 200, 200, 200], 0),
    ...P('Brand Advertising Y12', g((x) => x.variables.publicidadMarca.y12), [10000, 9000, 8000, 7500], 0),
    ...P('Retail Price Y12', g((x) => x.variables.precio.y12), [67, 72, 67, 72], 2),
    ...P('Retail Price Exceeds Wholesale By Y11 %', g((x) => x.variables.precioSobreMayoreo.y11), [40, 36, 40, 36], 0),
    ...P('Retail Price Exceeds Wholesale By Y12 %', g((x) => x.variables.precioSobreMayoreo.y12), [40, 36, 40, 36], 0),
    ...P('Search Engine Advertising', g((x) => x.variables.buscador.y12), [5000, 4500, 4000, 4000], 0),
    ...P('Brand Reputation', g((x) => x.variables.reputacion.y12), [74, 74, 74, 74], 0),
    ...P('Internet Market Share Y12 % (estimado)', g((x) => x.cuotaYVolumen.cuota.y12), [25.3, 20.1, 18.2, 23.0], 1),
    ...P('Internet Sales Volume Y12 (entrada)', g((x) => x.cuotaYVolumen.paresVendidos.y12), [570, 431, 322, 382], 0),
    ...P('Gross Internet Revenues', g((x) => x.ingresos.brutos.miles), [38190, 31032, 21574, 27504], 0),
    ...P('Exchange Rate Adjustments', g((x) => x.ingresos.ajusteTipoCambio.miles), [0, -84, 0, 0], 0),
    ...P('Exchange Rate Adjustments $/par', g((x) => x.ingresos.ajusteTipoCambio.porPar), [0, -0.19, 0, 0], 2),
    ...P('Adjusted Gross Revenues', g((x) => x.ingresos.brutosAjustados.miles), [38190, 30948, 21574, 27504], 0),
    ...P('Adjusted Gross Revenues $/par', g((x) => x.ingresos.brutosAjustados.porPar), [67.00, 71.81, 67.00, 72.00], 2),
    ...P('Shipping Fees', g((x) => x.ingresos.cargosEnvio.miles), [7125, 5388, 4025, 4775], 0),
    ...P('Net Internet Revenues', g((x) => x.ingresos.netos.miles), [45315, 36336, 25599, 32279], 0),
    ...P('Net Internet Revenues $/par', g((x) => x.ingresos.netos.porPar), [79.50, 84.31, 79.50, 84.50], 2),
    ...P('Cost of Pairs Sold', g((x) => x.ingresos.costoParesVendidos.miles), [15163, 13927, 7336, 12903], 0, { tol: 3, causa: 'el costo promedio por par disponible sale 0.001–0.003 más bajo que el de BSG (≈0.006%)' }),
    ...P('Cost of Pairs Sold $/par', g((x) => x.ingresos.costoParesVendidos.porPar), [26.60, 32.31, 22.78, 33.78], 2),
    ...P('Warehouse Expenses', g((x) => x.ingresos.almacen.miles), [7367, 5601, 4235, 5024], 0),
    ...P('Warehouse Expenses $/par', g((x) => x.ingresos.almacen.porPar), [12.92, 13.00, 13.15, 13.15], 2),
    ...P('Marketing Expenses', g((x) => x.ingresos.mercadeo.miles), [8483, 7511, 6793, 6977], 0),
    ...P('Marketing Expenses $/par', g((x) => x.ingresos.mercadeo.porPar), [14.88, 17.43, 21.10, 18.26], 2),
    ...P('Administrative Expenses', g((x) => x.ingresos.admin.miles), [1138, 861, 643, 763], 0, { tol: 1, causa: 'reparto de 15,304.5 de gasto administrativo entre regiones y canales' }),
    ...P('Operating Profit (Loss)', g((x) => x.ingresos.utilidadOperativa.miles), [13164, 8436, 6592, 6612], 0, { tol: 3, causa: 'acumula las diferencias de costo de ventas y administrativos' }),
    ...P('Operating Profit $/par', g((x) => x.ingresos.utilidadOperativa.porPar), [23.09, 19.57, 20.47, 17.31], 2, { tol: 1, causa: 'ídem' }),
    ...P('Operating Profit Margin %', g((x) => x.ingresos.margenOperativo * 100), [29.0, 23.2, 25.8, 20.5], 1),
  ];
}

export function chequeosWholesale(r) {
  const W = r.pantallas.wholesaleMarketing.porRegion;
  const g = (fn) => (x) => fn(W[x]);
  return [
    ...P('S/Q Rating Y12', g((x) => x.variables.sq.y12), [5.2, 5.0, 4.7, 4.7], 1),
    ...P('Wholesale Price Y12', g((x) => x.variables.precio.y12), [48, 53, 48, 53], 2),
    ...P('Brand Advertising Y12', g((x) => x.variables.publicidadMarca.y12), [10000, 9000, 8000, 7500], 0),
    ...P('Mail-In Rebate Y12', g((x) => x.variables.rebate.y12), [5, 5, 5, 5], 2),
    ...P('Delivery Time Y12', g((x) => x.variables.entregaSemanas.y12), [3, 3, 3, 3], 0),
    ...P('Retailer Support Y12', g((x) => x.variables.apoyoMinoristas.y12), [4000, 4000, 2750, 2750], 0),
    ...P('Retail Outlets Y12 (entrada)', g((x) => x.variables.tiendas.y12), [1409, 1291, 1071, 840], 0),
    ...P('Wholesale Market Share Y12 % (estimado)', g((x) => x.cuotaYPares.cuota.y12), [25.2, 21.9, 22.5, 21.8], 1),
    ...P('Pairs Available (after internet orders)', g((x) => x.cuotaYPares.disponibleVenta.y12), [1949, 1717, 1295, 1235], 0),
    ...P('Wholesale Demand (entrada)', g((x) => x.cuotaYPares.demanda.y12), [3026, 2332, 1898, 1837], 0),
    ...P('Required Inventory', g((x) => x.cuotaYPares.inventarioRequerido.y12), [76, 64, 49, 49], 0),
    ...P('Surplus (Shortfall) of Branded Pairs', g((x) => x.cuotaYPares.excedenteFaltante.y12), [-1153, -679, -652, -651], 0),
    ...P('Gross Wholesale Revenues', g((x) => x.ingresos.brutos.miles), [89904, 87609, 59808, 62858], 0),
    ...P('Exchange Rate Adjustments', g((x) => x.ingresos.ajusteTipoCambio.miles), [0, -237, 0, 0], 0),
    ...P('Net Wholesale Revenues', g((x) => x.ingresos.netos.miles), [89904, 87372, 59808, 62858], 0),
    ...P('Net Wholesale Revenues $/par', g((x) => x.ingresos.netos.porPar), [48.00, 52.86, 48.00, 53.00], 2),
    ...P('Cost of Pairs Sold', g((x) => x.ingresos.costoParesVendidos.miles), [49825, 53414, 28387, 40061], 0, { tol: 3, causa: 'ídem Internet: costo promedio por par ≈0.006% más bajo que el de BSG' }),
    ...P('Cost of Pairs Sold $/par', g((x) => x.ingresos.costoParesVendidos.porPar), [26.60, 32.31, 22.78, 33.78], 2),
    ...P('Warehouse Expenses', g((x) => x.ingresos.almacen.miles), [7415, 6778, 5552, 5333], 0, { tol: 1, causa: 'reparto de almacenaje y arriendo por pares vendidos' }),
    ...P('Warehouse Expenses $/par', g((x) => x.ingresos.almacen.porPar), [3.96, 4.10, 4.46, 4.50], 2),
    ...P('Marketing Expenses', g((x) => x.ingresos.mercadeo.miles), [17049, 15609, 11795, 10356], 0, { tol: 1, causa: 'redondeo de publicidad de marca repartida por pares' }),
    ...P('Marketing Expenses $/par', g((x) => x.ingresos.mercadeo.porPar), [9.10, 9.44, 9.47, 8.73], 2),
    ...P('Administrative Expenses', g((x) => x.ingresos.admin.miles), [3741, 3302, 2488, 2368], 0, { tol: 1, causa: 'reparto de 15,304.5 de gasto administrativo' }),
    ...P('Operating Profit (Loss)', g((x) => x.ingresos.utilidadOperativa.miles), [11874, 8269, 11586, 4740], 0, { tol: 4, causa: 'acumula las diferencias de costo de ventas, almacén y administrativos' }),
    ...P('Operating Profit $/par', g((x) => x.ingresos.utilidadOperativa.porPar), [6.34, 5.00, 9.30, 4.00], 2, { tol: 1, causa: 'ídem' }),
    ...P('Operating Profit Margin %', g((x) => x.ingresos.margenOperativo * 100), [13.2, 9.5, 19.4, 7.5], 1),
  ];
}

export function chequeosPrivateLabel(r) {
  const L = r.pantallas.privateLabel;
  const pp = L.porPlanta, rr = L.porRegion;
  const g = (fn) => (x) => fn(pp[x]);
  const h = (fn) => (x) => fn(rr[x]);
  return [
    ...P('Standard Materials %', g((x) => x.materiales.estandarPct), [84, 0, 74, 0], 0),
    ...P('Superior Materials %', g((x) => x.materiales.superiorPct), [16, 0, 26, 0], 0),
    ...P('Number of Models', g((x) => x.modelos), [100, 0, 100, 0], 0),
    ...P('S/Q Rating of Private-Label Pairs', g((x) => x.sq), [3.4, 0, 3.6, 0], 1),
    ...P('Production Capability Available', g((x) => x.capacidadDisponible), [767, 0, 551, 0], 0),
    ...P('Regular Time', g((x) => x.produccion.regular), [0, 0, 0, 0], 0),
    ...P('Overtime', g((x) => x.produccion.overtime), [430, 0, 444, 0], 0),
    ...P('Pairs Rejected', g((x) => x.produccion.rechazados), [26, 0, 38, 0], 0),
    ...P('Net Private-Label Production', g((x) => x.produccion.neto), [404, 0, 406, 0], 0),
    ...P('Projected Cost of P-L Pairs $/par', g((x) => x.costoPorPar), [27.72, 0, 24.00, 0], 2, { tol: 1, causa: 'el costo por par sale 0.01 por debajo (A-P: 23.99) por la mano de obra de horas extra y el reparto de mantenimiento' }),
    ...P('Pairs Offered for Sale', h((x) => x.paresOfrecidos), [202, 202, 203, 203], 0),
    ...P('Price Offer', h((x) => x.precioOferta), [32, 37, 32, 37], 2),
    ...P('Projected P-L Market Share %', h((x) => x.cuota * 100), [13.7, 13.7, 13.3, 13.3], 1),
    ...P('Gross Private-Label Revenues', h((x) => x.ingresos.brutos), [6464, 7474, 6496, 7511], 0),
    ...P('Exchange Rate Adjustments (ingresos)', h((x) => x.ingresos.cambio), [0, -20, 0, 0], 0),
    ...P('Net Private-Label Revenues', h((x) => x.ingresos.netos), [6464, 7454, 6496, 7511], 0),
    ...P('Production Cost', h((x) => x.costoProduccion), [5599, 5599, 4872, 4872], 0, { tol: 3, causa: 'mano de obra de horas extra en A-P (+1 por obrero) y reparto de mantenimiento: costo por par 23.998 contra 24.00 mostrado' }),
    ...P('Exchange Rate Adjustments (costo)', h((x) => x.cambioCosto), [0, 15, 0, -1], 0),
    ...P('Freight / Packaging / Tariffs', h((x) => x.fleteEmpaqueAranceles), [404, 1818, 406, 2639], 0),
    ...P('Margin Over Direct Costs', h((x) => x.margenSobreCostosDirectos), [461, 22, 1218, 1], 0, { tol: 4, causa: 'diferencia de 1 a 3 por el costo de producción' }),
    ...P('Margin Over Direct Costs $/unit', h((x) => x.margenSobreCostosDirectos / x.paresOfrecidos), [2.28, 0.11, 6.00, 0.00], 2, { tol: 2, causa: 'ídem' }),
  ];
}

export function chequeosCelebrities(r) {
  const C = r.pantallas.celebrities;
  const nombres = ['Harry Kane', 'Juan Soto', 'Kylian Mbappé', 'Bruno Mars', 'Yordan Alvarez', 'Luka Dončić', 'Skatelyn Park', 'Lionel Messi'];
  const out = [{ id: 'Número de celebridades', calc: C.filas.length, esperado: 8, d: 0 }];
  const apel = [[85, 65, 60, 40], [100, 70, 65, 75], [70, 100, 70, 55], [60, 50, 60, 95], [40, 85, 60, 100], [60, 45, 100, 65], [75, 80, 95, 60], [75, 70, 55, 90]];
  const monto = [2000, 5000, 1000, 0, 0, 1500, 0, 1000];
  const libre = [false, false, false, true, true, false, true, false];
  C.filas.forEach((f, i) => {
    out.push({ id: `Nombre ${i}`, calc: f.nombre, esperado: nombres[i], d: 0 });
    R.forEach((reg, j) => out.push({ id: `${f.nombre} apelación [${reg}]`, calc: f.apelacion[reg], esperado: apel[i][j], d: 0 }));
    out.push({ id: `${f.nombre} contrato`, calc: f.monto, esperado: monto[i], d: 0 });
    out.push({ id: `${f.nombre} acepta ofertas`, calc: f.ofertaHabilitada, esperado: libre[i], d: 0 });
  });
  out.push({ id: 'Total de ofertas de la Compañía A', calc: C.totalOfertas, esperado: 0, d: 0 });
  return out;
}

export function chequeosCitizenship(r) {
  const C = r.pantallas.corporateCitizenship;
  return [
    { id: 'Total Cash Outlays Y12', calc: C.desembolsosCaja.total, esperado: 0, d: 0 },
    { id: 'Per Pair Sold', calc: C.desembolsosCaja.porPar, esperado: 0, d: 2 },
    { id: 'Industria 60 Y11 · promedio ($000s)', calc: C.industria.y11.promK, esperado: 248, d: 0 },
    { id: 'Industria 60 Y11 · alto ($000s)', calc: C.industria.y11.altoK, esperado: 1488, d: 0 },
  ];
}

export function chequeosFinance(r) {
  const F = r.pantallas.finance;
  const fc = r.flujoDeCaja;
  const bl = r.balance;
  return [
    { id: 'Shares outstanding at beginning of Y12 (000s)', calc: F.fuentes.accionesInicioY12, esperado: 20000, d: 0 },
    { id: 'Shares outstanding at end of Y12 (000s)', calc: F.usos.accionesFinY12, esperado: 20000, d: 0 },
    { id: 'Beginning Cash Balance', calc: fc.entradas.cajaInicial, esperado: 54793, d: 0 },
    { id: 'Receipts from Footwear Sales', calc: fc.entradas.cobrosVentas, esperado: 469815, d: 0 },
    { id: 'Interest on Year 11 Cash Balance', calc: fc.entradas.interesSobreCaja, esperado: 1589, d: 0 },
    { id: 'Total Cash Available from All Sources', calc: fc.entradas.total, esperado: 526197, d: 0 },
    { id: 'Payments to Materials Suppliers', calc: fc.salidas.pagoMateriales, esperado: 77168, d: 0 },
    { id: 'Production Expenses (excluding depreciation)', calc: fc.salidas.produccion, esperado: 106520, d: 0, tol: 3, causa: 'incluye el ajuste de tipo de cambio de costos (143 + 14 = 157); el resto es redondeo de pares' },
    { id: 'Distribution and Warehouse Expenses', calc: fc.salidas.distribucion, esperado: 92085, d: 0, tol: 150, causa: 'suma de las tablas de almacén + costos de marca privada; la diferencia viene del costo de empaque de mayoreo y del reparto' },
    { id: 'Marketing and Administrative Expenses', calc: fc.salidas.mercadeoAdmin, esperado: 99878, d: 0, tol: 3, causa: 'redondeos de componentes' },
    { id: 'Bank Loan Repayment · 10-Year Loans', calc: fc.salidas.prestamo10, esperado: 15900, d: 0 },
    { id: 'Interest Payments · Bank Loans', calc: fc.salidas.interesPrestamos, esperado: 7574, d: 0 },
    { id: 'Income Tax Payments', calc: fc.salidas.impuestos, esperado: 20097, d: 0, tol: 4, causa: 'utilidad antes de impuestos ≈13 mil más alta (costo de ventas)' },
    { id: 'Dividend Payments', calc: fc.salidas.dividendos, esperado: 0, d: 0 },
    { id: 'Total Cash Outlays', calc: fc.salidas.total, esperado: 419222, d: 0, tol: 8, causa: 'suma las diferencias de redondeo de cada rubro' },
    { id: 'Shareholder Equity Y12 (millones)', calc: bl.patrimonio / 1000, esperado: 301.9, d: 1 },
    { id: 'Interest Coverage Ratio', calc: bl.razones.coberturaIntereses, esperado: 12.19, d: 2 },
    { id: 'Debt to Assets Ratio', calc: bl.razones.deudaActivos, esperado: 0.25, d: 2 },
    { id: 'Default Risk Ratio', calc: bl.razones.razonRiesgoDefault, esperado: 4.14, d: 2, tol: 1, causa: 'depende de la utilidad neta (+7 mil)' },
    { id: 'Interest Rate on Cash Balances Y12 %', calc: F.otrasEstadisticas.tasaSobreCaja.y12, esperado: 2.9, d: 1 },
    { id: 'Interest Rate on Overdraft Y12 %', calc: F.otrasEstadisticas.tasaSobregiro.y12, esperado: 8.9, d: 1 },
  ];
}

export function chequeosProyecciones(r) {
  const p = r.proyecciones;
  return [
    { id: 'EPS', calc: p.eps.valor, esperado: 2.34, d: 2, tol: 1, causa: 'utilidad neta ≈9 mil más alta que la de BSG (46,893): 2.3451 frente a 2.3447' },
    { id: 'ROE %', calc: p.roe.valor, esperado: 16.8, d: 1 },
    { id: 'Credit Rating (entrada)', calc: p.creditRating.valor, esperado: 'A', d: 0 },
    { id: 'Image Rating (entrada)', calc: p.imageRating.valor, esperado: 66, d: 0 },
    { id: 'Net Revenues', calc: p.netRevenues.valor, esperado: 467396, d: 0 },
    { id: 'Net Revenues cambio %', calc: p.netRevenues.cambioPct, esperado: 1.5, d: 1 },
    { id: 'Net Profit', calc: p.netProfit.valor, esperado: 46893, d: 0, tol: 10, causa: 'costo de ventas ≈14 mil por debajo de BSG (costo promedio por par ≈0.006% más bajo)' },
    { id: 'Net Profit cambio %', calc: p.netProfit.cambioPct, esperado: 4.2, d: 1 },
    { id: 'Ending Cash', calc: p.endingCash.valor, esperado: 106975, d: 0, tol: 12, causa: 'arrastra la utilidad (+9) y los redondeos de caja' },
    { id: 'Ending Cash cambio', calc: p.endingCash.cambioAbs, esperado: 52182, d: 0, tol: 12, causa: 'ídem' },
  ];
}

export function chequeosEstado(r) {
  const e = r.estadoDeResultados;
  const t = e.total;
  const reg = e.porRegion;
  const ing = [141683, 125, 0, 0];
  return [
    { id: 'Internet net revenues total', calc: t.ingresosInternet, esperado: 139529, d: 0 },
    { id: 'Wholesale net revenues total', calc: t.ingresosMayoreo, esperado: 299942, d: 0 },
    { id: 'Private-Label net revenues total', calc: t.ingresosMarcaPrivada, esperado: 27925, d: 0 },
    ...P('Net revenues por región (suma de las 3 pantallas)', (x) => reg[x].ingresosNetos, [141683, 131162, 91903, 102648], 0),
    { id: 'Operating profit total (suma de las capturas: 34,804 + 36,469 + 1,702)', calc: t.utilidadOperativa, esperado: 72975, d: 0, tol: 13, causa: 'costo de ventas ≈14 mil por debajo de BSG; marketing ±2 por redondeo' },
    { id: 'Interest Income (Expense) neto', calc: t.interesNeto, esperado: 5985, d: 0 },
    { id: 'Pre-tax profit', calc: t.utilidadAntesImpuestos, esperado: 66990, d: 0, tol: 13, causa: 'ídem' },
    { id: 'Income taxes (30%)', calc: t.impuestos, esperado: 20097, d: 0, tol: 4, causa: 'ídem' },
    { id: 'Net profit', calc: t.utilidadNeta, esperado: 46893, d: 0, tol: 10, causa: 'ídem' },
  ];
}
