// Distribution & Warehouse: enlaces entre el esquema y decisiones / motor.
import { n0, n2, pares, sq, val, R, R2, P } from '../nucleo/formato.js';

const alm = (c, w) => c.p.almacenes[w];
const tres = (fn) => (c) => R2((w) => { const x = fn(c, w); return [n0(x.pares), n0(x.modelos), sq(x.sq)]; });
const costo = (clave) => (c) => R2((w) => [n0(alm(c, w).costos[clave].miles), n2(alm(c, w).costos[clave].porPar)]);
const liq = (clave) => (c) => R2((w) => {
  const a = alm(c, w);
  const e = a.estadisticasLiquidacion;
  const m = clave === 'ingresos' ? val(e.ingresos) : e[clave];
  return [n0(m), n2(a.liquidacion.pares > 0 ? m / a.liquidacion.pares : 0)];
});
const envios = (w) => ({ ctl: P.map((o) => `distribution.envios.${o}.${w}`) });
const entrantes = (o) => tres((c, w) => alm(c, w).entrantes[o]);

export default {
  id: 'distribution',
  // Una planta no envía más de los pares que tiene disponibles.
  limites: (ruta, c) => (ruta.startsWith('distribution.envios.') ? { max: c.p.origenes[ruta.split('.')[2]]?.paresDisponiblesParaEnvio } : null),
  filas: {
    '0.1': { v: (c) => R((o) => pares(c.p.origenes[o].paresDisponiblesParaEnvio)) },
    '0.2': envios('na'),
    '0.3': envios('ea'),
    '0.4': envios('ap'),
    '0.5': envios('la'),
    '0.6': { v: (c) => R((o) => pares(c.p.origenes[o].sinEnviar)) },

    '1.2': { v: tres((c, w) => alm(c, w).inventarioFinalY11) },

    '2.0': { ctl: P.map((w) => `distribution.liquidacionPct.${w}`), v: (c) => R((w) => pares(alm(c, w).liquidacion.pares)) },

    '3.1': { v: liq('ingresos') },
    '3.2': { v: liq('costoDirecto') },
    '3.3': { v: liq('margen') },

    '4.1': { v: tres((c, w) => alm(c, w).inicial) },
    '4.2': { v: entrantes('na') },
    '4.3': { v: entrantes('ea') },
    '4.4': { v: entrantes('ap') },
    '4.5': { v: entrantes('la') },
    '4.6': { v: tres((c, w) => alm(c, w).disponibleVentaPantalla) },
    '4.7': { v: (c) => R((w) => n0(alm(c, w).demandaProyectada)) },
    '4.8': { v: (c) => R((w) => `${n0(val(alm(c, w).inventarioRequerido))} (${c.d.wholesaleMarketing.entrega[w]}-week delivery)`) },
    '4.9': { v: (c) => R((w) => { const x = alm(c, w).excedenteFaltante; return x < 0 ? `${n0(x)} (minimal)` : n0(x); }) },

    '5.1': { v: costo('ajusteTipoCambio') },
    '5.2': { v: costo('flete') },
    '5.3': { v: costo('aranceles') },
    '5.4': { v: costo('almacenaje') },
    '5.5': { v: costo('empaque') },
    '5.6': { v: costo('arriendo') },
    '5.7': { v: costo('total') },
  },
};
