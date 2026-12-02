// Branded Production: enlaces entre el esquema y decisiones / motor.
import { n0, n2, pct, pctF, pares, sq, usd, R, R2, reg, est, val } from '../nucleo/formato.js';

const pl = (c, p) => c.p.porPlanta[p];
const costo = (clave) => (c) => R2((p) => [n0(pl(c, p).costos[clave].miles), n2(pl(c, p).costos[clave].porPar)]);

export default {
  id: 'brandedProduction',
  // Horas extra hasta 20 %: los pares a fabricar no pasan de la capacidad total (regular + horas extra) de la planta.
  limites: (ruta, c) => (ruta.startsWith('brandedProduction.pares.') ? { max: pl(c, ruta.split('.')[2])?.capacidad.total } : null),
  filas: {
    '0.1': { v: (c) => R((p) => `${n0(pl(c, p).materiales.estandarPct)} %`) },
    '0.2': { ctl: reg('brandedProduction.superiorPct') },
    '0.3': { ctl: reg('brandedProduction.modelos') },
    '0.4': { ctl: reg('brandedProduction.styling') },
    '0.5': { ctl: reg('brandedProduction.tqm', 'n2') },
    '0.6': { v: (c) => R((p) => est(sq(val(pl(c, p).sq)), `estimados.sqMarca.${p}`)) },
    '0.7': { v: (c) => R((p) => est(pctF(val(pl(c, p).tasaRechazo)), `estimados.rechazoMarca.${p}`, 'pct')) },
    '0.8': { v: (c) => R((p) => pares(pl(c, p).capacidadMaxima.sinOT)) },
    '0.9': { v: (c) => R((p) => pares(pl(c, p).capacidadMaxima.conOT)) },

    '1.1': { v: (c) => R((p) => pares(pl(c, p).capacidad.regular)) },
    '1.2': { v: (c) => R((p) => n0(pl(c, p).capacidad.overtimeMax)) },
    '1.3': { v: (c) => R((p) => pares(pl(c, p).capacidad.total)) },
    '1.4': { ctl: reg('brandedProduction.pares'), v: (c) => [n0(c.p.totalParesAFabricar)] },
    '1.5': { v: (c) => R((p) => pares(pl(c, p).produccion.regular)) },
    '1.6': { v: (c) => R((p) => n0(pl(c, p).produccion.overtime)) },
    '1.7': { v: (c) => R((p) => `${n0(pl(c, p).produccion.rechazados)} (${pctF(pl(c, p).produccion.tasaRechazoReal)})`) },
    '1.8': { v: (c) => R((p) => n0(pl(c, p).produccion.neto)) },
    '1.9': { v: (c) => R((p) => pares(pl(c, p).capacidadRestanteMarcaPrivada)) },
    // Cifras estimadas: el motor no conoce la fórmula con que BSG cobra los pares rechazados (se marcan con *).
    '1.10': {
      v: (c) => R2((p) => {
        const x = pl(c, p).costoRechazados;
        const marca = (t, e) => (pl(c, p).habilitada ? { t, estimado: !!e } : t);
        return [marca(usd(val(x.miles)), x.miles.estimado), marca(usd(val(x.porPar), 2), x.porPar.estimado)];
      }),
    },

    '2.1': { v: costo('materiales') },
    '2.2': { v: costo('labor') },
    '2.3': { v: costo('styling') },
    '2.4': { v: costo('tqm') },
    '2.5': { v: costo('setup') },
    '2.6': { v: costo('mantenimiento') },
    '2.7': { v: costo('depreciacion') },
    '2.8': { v: costo('total') },
    '2.9': { ctl: [{ r: 'brandedProduction.precioEstandar', f: 'n2' }, { r: 'brandedProduction.precioSuperior', f: 'n2' }] },
  },
};
