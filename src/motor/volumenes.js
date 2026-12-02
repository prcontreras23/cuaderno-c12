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
    // Los pares a fabricar y los envíos son enteros en miles (como en BSG): lo que llegue con decimales se redondea.
    const marcaPedida = Math.max(0, num(dec.brandedProduction.pares?.[p]));
    const marca = redondear(marcaPedida, 0);
    const plEnvios = dec.privateLabel.envios?.[p] ?? {};
    // La producción de marca privada de una planta nunca pasa de su capacidad restante (la que deja la marca propia, con horas extra):
    // lo pedido de más se recorta en el orden de los almacenes de la pantalla.
    const restante = Math.max(0, cap + otMax - marca);
    const enviosPL = {};
    let plPedido = 0, plUsado = 0;
    for (const r of REGIONES) {
      const pedido = redondear(Math.max(0, num(plEnvios[r])), 0);
      plPedido += pedido;
      enviosPL[r] = Math.min(pedido, Math.max(0, restante - plUsado));
      plUsado += enviosPL[r];
    }
    const pl = plUsado;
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
      marca, marcaPedida, pl, plPedido, plRecortado: plPedido - pl, enviosPL, total: marca + pl,
      regMarca, otMarca, regPL, otPL, regTotal: regMarca + regPL, otTotal: otMarca + otPL,
      rechMarca, rechPL, netoMarca: marca - rechMarca, netoPL: pl - rechPL,
      tasaRechazoMarca: rM, tasaRechazoPL: rP,
      restantePL: cap + otMax - marca,
      utilizacion: cap ? (marca + pl) / cap : 0,
    };
  }
  return out;
});
