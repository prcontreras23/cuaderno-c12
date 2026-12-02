import { REGIONES, porRegion, num, redondear, memo } from './util.js';
import { productionFacilities } from './productionFacilities.js';

/** Volúmenes de producción por planta (marca propia + marca privada). Uso interno de varias pantallas. */
export const volumenes = memo((dec, base) => {
  const fac = productionFacilities(dec, base);
  const e = dec.estimados;
  const out = {};
  for (const p of REGIONES) {
    const cap = fac.porPlanta[p].capacidadSinOT;
    const otMax = redondear(cap * base.constantes.produccion.overtimeMaxPct, 0);
    const marca = num(dec.brandedProduction.pares?.[p]);
    const plEnvios = dec.privateLabel.envios?.[p] ?? {};
    const pl = REGIONES.reduce((s, r) => s + num(plEnvios[r]), 0);
    const regMarca = Math.min(marca, cap);
    const otMarca = marca - regMarca;
    const regPL = Math.min(pl, cap - regMarca);
    const otPL = pl - regPL;
    const rM = num(e.rechazoMarca?.[p]);
    const rP = num(e.rechazoPL?.[p]);
    // Se trabaja con pares rechazados sin redondear (BSG muestra el entero, pero calcula costos por par con decimales).
    const rechMarca = marca * rM;
    const rechPL = pl * rP;
    out[p] = {
      capacidad: cap, otMax, capacidadTotal: cap + otMax,
      marca, pl, total: marca + pl,
      regMarca, otMarca, regPL, otPL, regTotal: regMarca + regPL, otTotal: otMarca + otPL,
      rechMarca, rechPL, netoMarca: marca - rechMarca, netoPL: pl - rechPL,
      tasaRechazoMarca: rM, tasaRechazoPL: rP,
      restantePL: cap + otMax - marca,
      utilizacion: cap ? (marca + pl) / cap : 0,
    };
  }
  return out;
});
