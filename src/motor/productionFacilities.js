import { REGIONES, porRegion, num, redondear, est, memo, sumaRegiones } from './util.js';

/**
 * Pantalla 3 — Production Facilities.
 * Capacidad, compras/ventas de equipo, opciones de mejora, espacio y desembolsos de capital.
 */
export const productionFacilities = memo((dec, base) => {
  const d = dec.productionFacilities;
  const k = base.constantes.produccion;
  const avisos = [];
  const planta = {};
  for (const p of REGIONES) {
    const ins = base.instalaciones[p];
    const nuevo = num(d.compraNuevo?.[p]);
    const ref = num(d.compraReacondicionado?.[p]);
    const ventaPedida = num(d.venta?.[p]);
    const venta = Math.min(ventaPedida, ins.equipo); // no se vende más equipo del instalado: la capacidad no baja de 0
    const espacioY12 = ins.espacio + ins.construccionY11;
    const espacioLibre = espacioY12 - ins.equipo;
    if (nuevo + ref > espacioLibre + 1e-9) avisos.push(`Facilities ${p}: se compra más equipo (${nuevo + ref}) que el espacio libre (${espacioLibre}).`);
    if (ventaPedida > ins.equipo + 1e-9) avisos.push(`Facilities ${p}: se pide vender ${ventaPedida} de equipo y solo hay ${ins.equipo} instalado; se vendió ${ins.equipo}.`);
    const capacidad = ins.equipo + nuevo + ref - venta;
    // Mezcla nuevo/reacondicionado: la venta quita primero el equipo más viejo (se asume el reacondicionado).
    const nuevoExistente = (ins.equipo * ins.equipoNuevoPct) / 100;
    const refExistente = ins.equipo - nuevoExistente;
    const refTrasVenta = Math.max(0, refExistente - venta);
    const nuevoTrasVenta = nuevoExistente - Math.max(0, venta - refExistente);
    const pctNuevo = capacidad ? ((nuevoTrasVenta + nuevo) / capacidad) * 100 : 0;
    const pctRef = capacidad ? ((refTrasVenta + ref) / capacidad) * 100 : 0;
    const construccion = num(d.construccion?.[p]);
    const opciones = {};
    for (const o of ['A', 'B', 'C', 'D']) {
      const elegida = d[`opcion${o}`]?.[p] === 'Yes';
      const costo = k.opcionesMejora[o].costoPorParCapacidad * ins.equipo;
      opciones[o] = {
        desembolso: costo,
        elegida,
        ahorroAnual: est(dec.estimados?.opcionesAhorro?.[o]?.[p] ?? 0, 'ahorro anual proyectado: fórmula no publicada; entrada manual'),
      };
    }
    const valorLibrosPorPar = ins.equipo ? (ins.equipoBruto - ins.depAcumEquipo - ins.equipoBruto * k.depreciacion.equipo) / ins.equipo : 0;
    const valorLibrosVendido = valorLibrosPorPar * venta;
    const compraNuevoMiles = nuevo * k.costoEquipo.nuevo;
    const compraRefMiles = ref * k.costoEquipo.reacondicionado;
    const opcionesMiles = ['A', 'B', 'C', 'D'].reduce((s, o) => s + (opciones[o].elegida ? opciones[o].desembolso : 0), 0);
    const espacioNuevoMiles = construccion * k.costoEspacioPorPar;
    const netoCapital = compraNuevoMiles + compraRefMiles - valorLibrosVendido + opcionesMiles + espacioNuevoMiles;
    // Depreciación del año: 2.5% del espacio bruto y 10% del equipo bruto (incluye compras del año).
    const equipoBrutoY12 = ins.equipoBruto + compraNuevoMiles + compraRefMiles - (ins.equipo ? (ins.equipoBruto / ins.equipo) * venta : 0);
    const depEspacio = ins.espacioBruto * k.depreciacion.espacio;
    const depEquipo = equipoBrutoY12 * k.depreciacion.equipo;
    planta[p] = {
      habilitada: ins.espacio > 0,
      espacioDisponibleY12: espacioY12,
      equipoInicioY12: ins.equipo,
      compraNuevo: nuevo, compraReacondicionado: ref, venta,
      capacidadSinOT: capacidad,
      pctNuevo: redondear(pctNuevo, 0), pctReacondicionado: redondear(pctRef, 0),
      opciones,
      espacio: {
        finY11: ins.espacio, construccionIniciadaY11: ins.construccionY11, disponibleY12: espacioY12,
        construccionNueva: construccion, disponibleY13: espacioY12 + construccion,
      },
      desembolsos: {
        equipoNuevo: compraNuevoMiles, equipoReacondicionado: compraRefMiles, valorLibrosVendido,
        opcionesMejora: opcionesMiles, eficienciaEnergetica: 0, espacioNuevo: espacioNuevoMiles, neto: netoCapital,
      },
      depreciacion: { espacio: depEspacio, equipo: depEquipo, total: depEspacio + depEquipo },
      listas: {
        compra: { min: 0, max: Math.max(0, espacioLibre) },
        venta: { min: 0, max: ins.equipo },
      },
    };
  }
  return {
    porPlanta: planta,
    totales: {
      capacidadSinOT: sumaRegiones(porRegion((r) => planta[r].capacidadSinOT)),
      desembolsosNetos: sumaRegiones(porRegion((r) => planta[r].desembolsos.neto)),
      depreciacion: sumaRegiones(porRegion((r) => planta[r].depreciacion.total)),
    },
    avisos,
  };
});
