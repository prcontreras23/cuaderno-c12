import { REGIONES, num, redondear, est, memo, divide } from './util.js';
import { ventas } from './ventas.js';
import { logistica } from './logistica.js';

/** Pantalla 6 — Wholesale Marketing. */
export const wholesaleMarketing = memo((dec, base) => {
  const d = dec.wholesaleMarketing;
  const vt = ventas(dec, base);
  const lg = logistica(dec, base);
  const ant = base.anterior;
  const comp = base.competencia.mayoreo;
  const porRegion = {};
  for (const w of REGIONES) {
    const x = vt.porRegion[w];
    const a = lg.almacen[w];
    const s = x.resultado.mayoreo;
    const par = (miles) => ({ miles, porPar: divide(miles, x.mayoreo) });
    const g = x.ingresos.mayoreo;
    porRegion[w] = {
      variables: {
        sq: { y11: ant.mercado.sqPonderado[w], y12: redondear(a.sqPonderado, 1) },
        modelos: { y11: ant.mercado.modelos[w], y12: a.modelos },
        precio: { y11: ant.mercado.mayoreo.precio[w], y12: num(d.precio?.[w]) },
        publicidadMarca: { y11: ant.mercado.publicidadMarca[w], y12: num(d.publicidad?.[w]) },
        rebate: { y11: ant.mercado.rebate, y12: num(d.rebate?.[w]) },
        entregaSemanas: { y11: ant.mercado.entregaSemanas, y12: num(d.entrega?.[w]) },
        apoyoMinoristas: { y11: ant.mercado.apoyoMinoristas[w], y12: num(d.apoyoMinoristas?.[w]) },
        tiendas: { y11: ant.mercado.mayoreo.tiendas[w], y12: est(num(dec.estimados.tiendas?.[w]), 'tiendas que aceptan la marca: fórmula no publicada; entrada manual') },
        apelacionCelebridad: { y11: 0, y12: 0 },
        reputacion: { y11: ant.mercado.imagen, y12: ant.mercado.imagen },
      },
      cuotaYPares: {
        cuota: { y11: ant.mercado.mayoreo.cuota[w], y12: est(redondear(x.cuotaMayoreo * 100, 1), 'cuota: se recalcula con el volumen regional de la captura') },
        disponibleVenta: { y11: ant.mercado.mayoreo.disponibleVenta[w], y12: x.dispMayoreo },
        demanda: { y11: ant.mercado.mayoreo.demanda[w], y12: est(x.demanda, 'demanda de mayoreo: entrada manual') },
        inventarioRequerido: { y11: ant.mercado.mayoreo.inventarioRequerido[w], y12: est(x.requerido, 'depende de la semana de entrega; entrada manual') },
        excedenteFaltante: { y11: ant.mercado.mayoreo.excedente[w], y12: x.dispMayoreo - x.requerido - x.demanda },
        paresVendidos: { y11: ant.mercado.mayoreo.pares[w], y12: x.mayoreo },
      },
      ingresos: {
        brutos: par(g.brutos), ajusteTipoCambio: par(g.cambio), netos: par(g.netos),
        costoParesVendidos: par(s.costoVentas), almacen: par(s.almacen), mercadeo: par(s.mercadeo), admin: par(s.admin),
        utilidadOperativa: par(s.utilidadOperativa), margenOperativo: divide(s.utilidadOperativa, g.netos),
      },
      detalleMercadeo: x.mercadeo.mayoreo,
      supuestosCompetencia: {
        promediosIndustria: { sq: comp.sq[w], modelos: comp.modelos[w], precio: comp.precio[w], publicidad: comp.publicidad[w], rebate: comp.rebate, entrega: comp.entrega[w], apoyo: comp.apoyo[w], tiendas: comp.tiendas[w] },
        entradas: Object.fromEntries(Object.keys(d.competencia ?? {}).map((k) => [k, d.competencia[k][w]])),
        nota: 'Son supuestos sobre la competencia; el motor no los usa porque no calcula demanda ni cuota.',
      },
    };
  }
  return { porRegion, avisos: vt.avisos };
});
