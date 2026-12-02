// Production Facilities: enlaces entre el esquema y decisiones / motor.
import { n0, pares, usd, R, reg, est, val, P } from '../nucleo/formato.js';

const pl = (c, p) => c.p.porPlanta[p];
const opcion = (k) => ({
  ctl: reg(`productionFacilities.opcion${k}`),
});
const desembolso = (k) => (c) => R((p) => usd(pl(c, p).opciones[k].desembolso));
const ahorro = (k) => (c) => R((p) => est(usd(val(pl(c, p).opciones[k].ahorroAnual)), `estimados.opcionesAhorro.${k}.${p}`));
const fila = (clave) => (c) => R((p) => n0(pl(c, p).desembolsos[clave]));
const lista = (min, max) => {
  const o = [];
  for (let x = min; x <= max; x += 250) o.push(String(x));
  return o.length ? o : ['0'];
};

export default {
  id: 'productionFacilities',
  // Las listas de compra y venta de equipo dependen del estado de cada planta.
  opciones(ruta, c) {
    const m = ruta.match(/^productionFacilities\.(compraNuevo|compraReacondicionado|venta)\.(na|ea|ap|la)$/);
    if (!m) return undefined;
    const l = pl(c, m[2]).listas[m[1] === 'venta' ? 'venta' : 'compra'];
    return lista(l.min, l.max);
  },
  filas: {
    '0.1': { v: (c) => R((p) => pares(pl(c, p).espacioDisponibleY12)) },
    '0.2': { v: (c) => R((p) => pares(pl(c, p).equipoInicioY12)) },
    '0.3': { ctl: reg('productionFacilities.compraNuevo') },
    '0.4': { ctl: reg('productionFacilities.compraReacondicionado') },
    '0.5': { ctl: reg('productionFacilities.venta') },
    '0.6': { v: (c) => R((p) => pares(pl(c, p).capacidadSinOT)) },
    '0.7': { v: (c) => R((p) => `${n0(pl(c, p).pctNuevo)}% ${n0(pl(c, p).pctReacondicionado)}%`) },

    '1.1': { ...opcion('A'), v: desembolso('A') },
    '1.2': { v: ahorro('A') },
    '1.3': { ...opcion('B'), v: desembolso('B') },
    '1.4': { v: ahorro('B') },
    '1.5': { ...opcion('C'), v: desembolso('C') },
    '1.6': { v: ahorro('C') },
    '1.7': { ...opcion('D'), v: desembolso('D') },
    '1.8': { v: ahorro('D') },

    '2.1': { v: (c) => R((p) => pares(pl(c, p).espacio.finY11)) },
    '2.2': { v: (c) => R((p) => n0(pl(c, p).espacio.construccionIniciadaY11)) },
    '2.3': { v: (c) => R((p) => pares(pl(c, p).espacio.disponibleY12)) },
    '2.4': { ctl: reg('productionFacilities.construccion') },
    '2.5': { v: (c) => R((p) => pares(pl(c, p).espacio.disponibleY13)) },
    '2.6': { v: (c) => R((p) => usd(pl(c, p).desembolsos.equipoNuevo, 0, true)) },
    '2.7': { v: fila('equipoReacondicionado') },
    '2.8': { v: fila('valorLibrosVendido') },
    '2.9': { v: fila('opcionesMejora') },
    '2.10': { v: fila('eficienciaEnergetica') },
    '2.11': { v: fila('espacioNuevo') },
    '2.12': { v: (c) => R((p) => usd(pl(c, p).desembolsos.neto, 0, true)) },
  },
};
