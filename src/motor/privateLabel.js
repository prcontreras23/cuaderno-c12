import { REGIONES, num, redondear, est, memo, divide, porRegion, sumaRegiones } from './util.js';
import { volumenes } from './volumenes.js';
import { costosPlanta } from './costosPlanta.js';

/** Pantalla 7 — Private-Label Operations. */
export const privateLabel = memo((dec, base) => {
  const d = dec.privateLabel;
  const vol = volumenes(dec, base);
  const cp = costosPlanta(dec, base);
  const kp = base.constantes.marcaPrivada;
  const kl = base.constantes.logistica;
  const avisos = [];
  const porPlanta = {};
  for (const p of REGIONES) {
    const v = vol[p];
    const hab = v.capacidad > 0;
    const sup = num(d.superiorPct?.[p]);
    const sq = num(dec.estimados.sqPL?.[p]);
    if (hab && v.pl > 0 && sq < kp.minimoSQ) avisos.push(`Private-Label ${p}: S/Q ${sq} por debajo del mínimo global ${kp.minimoSQ}.`);
    if (v.plRecortado > 1e-9) avisos.push(`Private-Label ${p}: se piden ${v.plPedido} pares y la capacidad restante es ${Math.max(0, v.restantePL)}; se recortaron ${v.plRecortado} pares de los últimos almacenes.`);
    porPlanta[p] = {
      habilitada: hab,
      materiales: { estandarPct: hab ? 100 - sup : 0, superiorPct: sup },
      modelos: hab ? num(d.modelos ?? 100) : 0, stylingMilesPorModelo: num(d.styling?.[p]),
      sq: est(sq, 'S/Q de marca privada: fórmula no publicada; entrada manual'),
      capacidadDisponible: Math.max(0, v.restantePL),
      envios: { ...v.enviosPL },
      produccion: { regular: v.regPL, overtime: v.otPL, rechazados: redondear(v.rechPL, 0), tasaRechazo: est(v.tasaRechazoPL, 'entrada manual'), neto: redondear(v.netoPL, 0) },
      costoPorPar: cp[p].costoPorParNetoPL,
      costoTotal: cp[p].pl.total,
    };
  }
  const porRegionR = {};
  const e = dec.estimados;
  for (const w of REGIONES) {
    let ofrecidosBrutos = 0, costoProd = 0, flete = 0, arancel = 0;
    const lineas = [];
    for (const p of REGIONES) {
      const env = vol[p].enviosPL[w];
      if (!env) continue;
      const neto = env * (1 - vol[p].tasaRechazoPL);
      ofrecidosBrutos += neto;
      lineas.push({ p, neto });
    }
    const ofrecidos = redondear(ofrecidosBrutos, 0);
    for (const { p, neto } of lineas) {
      const f = divide(neto, ofrecidosBrutos) * ofrecidos;
      costoProd += f * porPlanta[p].costoPorPar;
      flete += f * (p === w ? kl.fleteMismaRegion : kl.fleteEntreRegiones);
      if (p !== w) {
        const t = kl.arancelPorParDestino[w];
        if (t === null || t === undefined) avisos.push(`Private-Label: no se conoce el arancel de ${p}→${w}; se usó 0.`);
        else arancel += f * t;
      }
    }
    const precio = num(d.precioOferta?.[w]);
    const maxPrecio = base.competencia.mayoreo.precio[w] - kp.descuentoMinimoVsMayoreo;
    if (precio > maxPrecio + 1e-9) avisos.push(`Private-Label ${w}: el precio ${precio} supera el máximo ${maxPrecio.toFixed(2)} (promedio de mayoreo − $10).`);
    const bruto = precio * ofrecidos;
    const cambioIng = bruto * kp.cambioIngresosPct[w];
    const cambioCosto = costoProd * kp.cambioCostoPct[w];
    const empaque = ofrecidos * kp.empaquePorPar;
    const margen = bruto + cambioIng - costoProd - cambioCosto - flete - arancel - empaque;
    porRegionR[w] = {
      demanda: base.competencia.demandaProyectada.marcaPrivada[12][w],
      paresOfrecidos: ofrecidos, precioOferta: precio, precioMaximo: maxPrecio,
      cuota: divide(ofrecidos, base.competencia.demandaProyectada.marcaPrivada[12][w]),
      ofertaAceptada: est(true, 'BSG decide si el contrato se acepta según precio y S/Q; aquí se asume aceptado'),
      ingresos: { brutos: bruto, cambio: cambioIng, netos: bruto + cambioIng },
      costoProduccion: costoProd, cambioCosto, fleteEmpaqueAranceles: flete + arancel + empaque,
      fletePuro: flete, arancelTotal: arancel, empaque,
      margenSobreCostosDirectos: margen,
      incorporar: d.incorporar?.[w] === 'Yes',
      _porPar: (x) => divide(x, ofrecidos),
    };
    delete porRegionR[w]._porPar;
  }
  return { porPlanta, porRegion: porRegionR, avisos };
});
