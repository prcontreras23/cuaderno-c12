import { compensation } from './compensation.js';
import { brandedProduction } from './brandedProduction.js';
import { productionFacilities } from './productionFacilities.js';
import { distribution } from './distribution.js';
import { internetMarketing } from './internetMarketing.js';
import { wholesaleMarketing } from './wholesaleMarketing.js';
import { privateLabel } from './privateLabel.js';
import { celebrities } from './celebrities.js';
import { corporateCitizenship } from './corporateCitizenship.js';
import { finance } from './finance.js';
import { estadoDeResultados } from './estadoDeResultados.js';
import { flujoDeCaja } from './flujoDeCaja.js';
import { balance } from './balance.js';
import { proyecciones } from './proyecciones.js';

export { redondear, val, est, REGIONES } from './util.js';
export {
  compensation, brandedProduction, productionFacilities, distribution, internetMarketing, wholesaleMarketing,
  privateLabel, celebrities, corporateCitizenship, finance, estadoDeResultados, flujoDeCaja, balance, proyecciones,
};

/** Casillas con NaN, Infinity o vacías donde va un número: el motor usa 0 y lo dice. */
function avisosDeEntradas(d, ruta = '', nivel = 0, salida = []) {
  if (nivel > 6 || d === null || typeof d !== 'object') return salida;
  for (const [k, v] of Object.entries(d)) {
    const r = ruta ? `${ruta}.${k}` : k;
    if (typeof v === 'number' && !Number.isFinite(v)) salida.push(`La casilla ${r} no es un número válido (${v}); se usó 0.`);
    else if (v === null) salida.push(`La casilla ${r} está vacía; se usó 0.`);
    else if (v && typeof v === 'object') avisosDeEntradas(v, r, nivel + 1, salida);
  }
  return salida;
}

/** Calcula todo: las 10 pantallas, estado de resultados, flujo de caja, balance y panel de proyecciones. */
export function calcular(decisiones, base) {
  const pantallas = {
    compensation: compensation(decisiones, base),
    brandedProduction: brandedProduction(decisiones, base),
    productionFacilities: productionFacilities(decisiones, base),
    distribution: distribution(decisiones, base),
    internetMarketing: internetMarketing(decisiones, base),
    wholesaleMarketing: wholesaleMarketing(decisiones, base),
    privateLabel: privateLabel(decisiones, base),
    celebrities: celebrities(decisiones, base),
    corporateCitizenship: corporateCitizenship(decisiones, base),
    finance: finance(decisiones, base),
  };
  const avisos = [...new Set([
    ...avisosDeEntradas(decisiones),
    ...pantallas.internetMarketing.avisos, ...pantallas.wholesaleMarketing.avisos,
    ...pantallas.productionFacilities.avisos, ...pantallas.brandedProduction.avisos, ...pantallas.distribution.avisos,
    ...pantallas.privateLabel.avisos, ...pantallas.finance.avisos, ...estadoDeResultados(decisiones, base).avisos,
  ])];
  return {
    pantallas,
    estadoDeResultados: estadoDeResultados(decisiones, base),
    flujoDeCaja: flujoDeCaja(decisiones, base),
    balance: balance(decisiones, base),
    proyecciones: proyecciones(decisiones, base),
    avisos,
  };
}
