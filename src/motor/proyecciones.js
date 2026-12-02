import { memo, redondear, est, divide } from './util.js';
import { estadoDeResultados } from './estadoDeResultados.js';
import { flujoDeCaja } from './flujoDeCaja.js';
import { balance } from './balance.js';

/** Panel fijo: EPS, ROE, Credit Rating, Image Rating, Net Revenues, Net Profit, Ending Cash. */
export const proyecciones = memo((dec, base) => {
  const er = estadoDeResultados(dec, base).total;
  const fc = flujoDeCaja(dec, base);
  const bl = balance(dec, base);
  const y11 = base.informeY11.estadoResultados;
  const ex = base.expectativas;
  const accionesProm = (fc.accionesInicio + fc.accionesFin) / 2; // sin verificar: en las decisiones guardadas no hay emisión ni recompra
  const eps = divide(er.utilidadNeta, accionesProm);
  const patrimonioProm = (base.balanceY11.patrimonio + bl.patrimonio) / 2;
  const roe = divide(er.utilidadNeta, patrimonioProm) * 100;
  return {
    anio: base.anio,
    eps: { valor: eps, expectativa: ex.eps[base.anio] },
    roe: { valor: roe, expectativa: ex.roe[base.anio] },
    creditRating: { ...est(dec.estimados.credito, 'el puntaje depende de umbrales no publicados; entrada manual'), expectativa: ex.credito[base.anio], razones: bl.razones },
    imageRating: { ...est(dec.estimados.imagen, 'fórmula no publicada; entrada manual'), expectativa: ex.imagen[base.anio] },
    netRevenues: { valor: er.ingresosNetos, cambioPct: (er.ingresosNetos / y11.ingresosTotal - 1) * 100 },
    netProfit: { valor: er.utilidadNeta, cambioPct: (er.utilidadNeta / y11.utilidadNeta - 1) * 100 },
    endingCash: { valor: fc.cajaFinal, cambioAbs: fc.cajaFinal - base.balanceY11.caja },
  };
});
