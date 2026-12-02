import { REGIONES, num, redondear, est, memo, divide } from './util.js';
import { ventas } from './ventas.js';
import { logistica } from './logistica.js';

/** Pantalla 5 — Internet Marketing. */
export const internetMarketing = memo((dec, base) => {
  const d = dec.internetMarketing;
  const vt = ventas(dec, base);
  const lg = logistica(dec, base);
  const ant = base.anterior;
  const comp = base.competencia.internet;
  const porRegion = {};
  const avisos = [...vt.avisos];
  for (const w of REGIONES) {
    const x = vt.porRegion[w];
    const a = lg.almacen[w];
    const s = x.resultado.internet;
    const par = (miles) => ({ miles, porPar: divide(miles, x.internet) });
    const gr = x.ingresos.internet;
    const precio = num(d.precio?.[w]);
    const gratis = d.envioGratis?.[w] === 'Yes';
    const precioMayoreo = num(dec.wholesaleMarketing.precio?.[w]);
    if (precioMayoreo <= 0) avisos.push(`Internet ${w}: el precio de mayoreo es ${precioMayoreo}; no se puede calcular el % del precio de internet sobre el de mayoreo (se muestra 0).`);
    if (precio <= 0) avisos.push(`Internet ${w}: el precio de internet es ${precio}.`);
    const sobreMayoreo = precioMayoreo > 0 ? redondear((precio / precioMayoreo - 1) * 100, 0) : 0;
    porRegion[w] = {
      variables: {
        sq: { y11: ant.mercado.sqPonderado[w], y12: redondear(a.sqPonderado, 1) },
        modelos: { y11: ant.mercado.modelos[w], y12: a.modelos },
        publicidadMarca: { y11: ant.mercado.publicidadMarca[w], y12: num(dec.wholesaleMarketing.publicidad?.[w]) },
        precio: { y11: ant.mercado.internet.precio[w], y12: precio },
        precioSobreMayoreo: { y11: redondear((ant.mercado.internet.precio[w] / ant.mercado.mayoreo.precio[w] - 1) * 100, 0), y12: sobreMayoreo },
        buscador: { y11: ant.mercado.buscador[w], y12: num(d.buscador?.[w]) },
        envioGratis: { y11: ant.mercado.envioGratis, y12: gratis ? 'Yes' : 'No' },
        apelacionCelebridad: { y11: 0, y12: 0 },
        reputacion: { y11: ant.mercado.imagen, y12: ant.mercado.imagen },
      },
      cuotaYVolumen: {
        cuota: { y11: ant.mercado.internet.cuota[w], y12: est(redondear(x.cuotaInternet * 100, 1), 'cuota: BSG no publica la fórmula; se recalcula con el volumen regional de la captura') },
        paresVendidos: { y11: ant.mercado.internet.pares[w], y12: est(x.internet, 'pares esperados: entrada manual') },
      },
      ingresos: {
        brutos: par(gr.brutos), ajusteTipoCambio: par(gr.cambio), brutosAjustados: par(gr.ajustados), cargosEnvio: par(gr.envio), netos: par(gr.netos),
        costoParesVendidos: par(s.costoVentas), almacen: par(s.almacen), mercadeo: par(s.mercadeo), admin: par(s.admin),
        utilidadOperativa: par(s.utilidadOperativa), margenOperativo: divide(s.utilidadOperativa, gr.netos),
      },
      detalleMercadeo: x.mercadeo.internet,
      supuestosCompetencia: {
        promediosIndustria: { sq: comp.sq[w], modelos: comp.modelos[w], publicidadMarca: comp.publicidadMarca[w], apelacionCelebridad: comp.apelacionCelebridad[w], reputacion: comp.reputacion },
        entradas: { precio: d.competencia?.precio?.[w], buscador: d.competencia?.buscador?.[w], envioGratis: d.competencia?.envioGratis?.[w] },
        nota: 'Son supuestos sobre la competencia; el motor no los usa porque no calcula demanda ni cuota.',
      },
    };
  }
  return { porRegion, avisos };
});
