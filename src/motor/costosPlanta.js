import { REGIONES, num, redondear, memo, divide } from './util.js';
import { volumenes } from './volumenes.js';
import { compensation } from './compensation.js';
import { productionFacilities } from './productionFacilities.js';

/** Costo de producción por planta, repartido entre marca propia y marca privada. */
export const costosPlanta = memo((dec, base) => {
  const vol = volumenes(dec, base);
  const comp = compensation(dec, base);
  const fac = productionFacilities(dec, base);
  const k = base.constantes.produccion;
  const dsc = k.descuentoMaterialesBP.valor;
  const pe = dec.brandedProduction.precioEstandar;
  const ps = dec.brandedProduction.precioSuperior;
  const out = {};
  for (const p of REGIONES) {
    const v = vol[p];
    const c = comp.porPlanta[p];
    const activa = v.capacidad > 0;
    const supM = num(dec.brandedProduction.superiorPct?.[p]);
    const supPL = num(dec.privateLabel.superiorPct?.[p]);
    const mezcla = (sup) => ((100 - sup) / 100) * pe + (sup / 100) * ps;
    const matMarca = activa ? v.marca * mezcla(supM) * (1 - dsc) : 0;
    const matPL = activa ? v.pl * mezcla(supPL) * (1 - dsc) : 0;
    const lab = c.costoLaboral;
    const share = divide(v.pl, v.total);
    const laborPL = c._interno.costoRegularPorParRegular * v.regPL + c._interno.costoOTPorParOT * v.otPL + share * (lab.bp.miles + lab.supervisores.miles);
    const laborTotal = lab.total.miles;
    const laborMarca = laborTotal - laborPL;
    const stylingMarca = (num(dec.brandedProduction.modelos?.[p]) * num(dec.brandedProduction.styling?.[p]) * (activa ? 1 : 0));
    const stylingPL = activa ? num(dec.privateLabel.modelos ?? 100) * num(dec.privateLabel.styling?.[p]) : 0;
    const tqm = num(dec.brandedProduction.tqm?.[p]);
    const tqmMarcaM = v.marca * tqm;
    const tqmPLM = v.pl * tqm;
    const setupMarca = k.setup.marca[p];
    const setupPL = activa ? k.setup.marcaPL[p] : 0;
    const mantTotal = k.mantenimientoTotal.valor[p];
    const mantMarca = mantTotal * (1 - share);
    const mantPL = mantTotal * share;
    const dep = fac.porPlanta[p].depreciacion.total;
    const shareDep = Math.min(1, share * k.factorDepreciacionMarcaPrivada.valor[p]);
    const depMarca = dep * (1 - shareDep);
    const depPL = dep * shareDep;
    const total = (m, l, s, t, su, ma, de) => m + l + s + t + su + ma + de;
    const marca = {
      materiales: matMarca, labor: laborMarca, styling: stylingMarca, tqm: tqmMarcaM, setup: setupMarca, mantenimiento: mantMarca, depreciacion: depMarca,
    };
    marca.total = total(matMarca, laborMarca, stylingMarca, tqmMarcaM, setupMarca, mantMarca, depMarca);
    const pl = {
      materiales: matPL, labor: laborPL, styling: stylingPL, tqm: tqmPLM, setup: setupPL, mantenimiento: mantPL, depreciacion: depPL,
    };
    pl.total = total(matPL, laborPL, stylingPL, tqmPLM, setupPL, mantPL, depPL);
    out[p] = {
      marca, pl, compartidoMarca: share,
      costoPorParNetoMarca: divide(marca.total, v.netoMarca),
      costoPorParNetoPL: divide(pl.total, v.netoPL),
      costoPorParProducidoMarca: divide(marca.total, v.marca),
      materialesTotal: matMarca + matPL,
      gastoProduccionSinMaterialesNiDep: marca.total + pl.total - matMarca - matPL - depMarca - depPL,
      depreciacion: dep,
    };
  }
  return out;
});
