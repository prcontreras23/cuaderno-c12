// Private-Label Operations: enlaces entre el esquema (layouts/privateLabel.json) y decisiones / motor.
import { n0, n2, pct, pctF, sq, R, R2, P, reg, est, val } from '../nucleo/formato.js';

const pl = (c, p) => c.p.porPlanta[p];
const rg = (c, p) => c.p.porRegion[p];
const envios = (destino) => P.map((o) => `privateLabel.envios.${o}.${destino}`);
// Por unidad ofrecida: BSG muestra $/unit sobre los pares ofrecidos de cada región.
const lin = (clave) => (c) => R2((p) => {
  const r = rg(c, p);
  const x = r[clave] ?? r.ingresos[clave];
  return [n0(x), n2(r.paresOfrecidos ? x / r.paresOfrecidos : 0)];
});

export default {
  id: 'privateLabel',
  // Marca privada: hasta la capacidad que le queda a la planta después de la marca propia.
  limites: (ruta, c) => (ruta.startsWith('privateLabel.envios.') ? { max: pl(c, ruta.split('.')[2])?.capacidadDisponible } : null),
  filas: {
    '0.1': { v: (c) => R((p) => `${n0(pl(c, p).materiales.estandarPct)} %`) },
    '0.2': { ctl: reg('privateLabel.superiorPct') },
    '0.3': { v: (c) => R((p) => `${n0(pl(c, p).modelos)} models`) },
    '0.4': { ctl: reg('privateLabel.styling') },
    '0.5': { v: (c) => R((p) => est(sq(val(pl(c, p).sq), false), `estimados.sqPL.${p}`)) },
    '0.6': { v: (c) => R((p) => `${n0(pl(c, p).capacidadDisponible)} pairs`) },
    '0.7': { ctl: envios('na') },
    '0.8': { ctl: envios('ea') },
    '0.9': { ctl: envios('ap') },
    '0.10': { ctl: envios('la') },
    '0.11': { v: (c) => R((p) => `${n0(pl(c, p).produccion.regular)} pairs`) },
    '0.12': { v: (c) => R((p) => n0(pl(c, p).produccion.overtime)) },
    '0.13': {
      v: (c) => R((p) => {
        const t = val(pl(c, p).produccion.tasaRechazo);
        return est(`${n0(pl(c, p).produccion.rechazados)} (${pctF(t)})`, `estimados.rechazoPL.${p}`, 'pct');
      }),
    },
    '0.14': { v: (c) => R((p) => `${n0(pl(c, p).produccion.neto)} pairs`) },
    '0.15': { v: (c) => R((p) => `$ ${n2(pl(c, p).costoPorPar)} per pair`) },

    '1.1': { v: (c) => R((p) => `${n0(rg(c, p).demanda)} pairs`) },
    '1.2': { v: (c) => R((p) => `${n0(rg(c, p).paresOfrecidos)} pairs`) },
    '1.3': { ctl: reg('privateLabel.precioOferta', 'n2') },
    '1.4': { v: (c) => R((p) => pct(rg(c, p).cuota * 100)) },

    '2.1': { v: lin('brutos') },
    '2.2': { v: lin('cambio') },
    '2.3': { v: lin('netos') },
    '2.4': { v: lin('costoProduccion') },
    '2.5': { v: lin('cambioCosto') },
    '2.6': { v: lin('fleteEmpaqueAranceles') },
    '2.7': { v: lin('margenSobreCostosDirectos') },
    '2.8': { ctl: reg('privateLabel.incorporar') },
  },
};
