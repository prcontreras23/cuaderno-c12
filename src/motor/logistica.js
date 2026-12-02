import { REGIONES, num, redondear, memo, divide, porRegion, sumaRegiones } from './util.js';
import { volumenes } from './volumenes.js';
import { costosPlanta } from './costosPlanta.js';

/**
 * Núcleo de logística: envíos planta→almacén (manuales + envío automático de lo no enviado),
 * costo promedio por par disponible y fletes/aranceles. Lo usan Distribution, Internet y Wholesale.
 */
export const logistica = memo((dec, base) => {
  const vol = volumenes(dec, base);
  const cp = costosPlanta(dec, base);
  const k = base.constantes.logistica;
  const envios = dec.distribution.envios;
  const avisos = [];
  const manual = {}; // manual[planta][almacen]
  const sobrante = {};
  for (const p of REGIONES) {
    manual[p] = {};
    const disponible = redondear(vol[p].netoMarca, 0); // la pantalla muestra los pares disponibles en miles enteros
    let usado = 0;
    let recortado = 0;
    for (const w of REGIONES) {
      const bruto = Math.max(0, num(envios?.[p]?.[w]));
      const pedido = redondear(bruto, 0); // los envíos son enteros en miles
      if (Math.abs(bruto - pedido) > 1e-9) avisos.push(`Distribution ${p}→${w}: los envíos son números enteros en miles; ${bruto} se redondeó a ${pedido}.`);
      // Una planta nunca envía más de lo que tiene: el exceso se recorta en el orden de los almacenes de la pantalla.
      const cabe = Math.max(0, disponible - usado);
      manual[p][w] = Math.min(pedido, cabe);
      recortado += pedido - manual[p][w];
      usado += manual[p][w];
    }
    sobrante[p] = Math.max(0, redondear(disponible - usado, 0));
    if (recortado > 1e-9) avisos.push(`Distribution ${p}: se piden ${redondear(usado + recortado, 0)} pares y solo hay ${redondear(disponible, 0)} disponibles; se recortaron ${redondear(recortado, 0)} pares de los últimos almacenes.`);
  }
  // Envío automático: reparto parejo entre los 4 almacenes, el sobrante cae en los últimos; cada almacén toma de su planta primero.
  const totalAuto = sumaRegiones(sobrante);
  const baseAuto = Math.floor(totalAuto / 4);
  const extra = totalAuto - baseAuto * 4;
  const meta = { na: baseAuto, ea: baseAuto, ap: baseAuto, la: baseAuto };
  const orden = ['la', 'ap', 'ea', 'na'];
  for (let i = 0; i < extra; i++) meta[orden[i]] += 1;
  const preferencia = { na: ['na', 'ap'], ea: ['na', 'ap'], ap: ['ap', 'na'], la: ['ap', 'na'] };
  const auto = { na: {}, ea: {}, ap: {}, la: {} };
  const resto = { ...sobrante };
  for (const w of REGIONES) {
    for (const p of REGIONES) auto[p][w] = 0;
    let falta = meta[w];
    for (const p of [...preferencia[w], ...REGIONES]) {
      if (falta <= 0) break;
      const t = Math.min(falta, resto[p] ?? 0);
      if (t > 0) { auto[p][w] += t; resto[p] -= t; falta -= t; }
    }
  }
  const almacen = {};
  for (const w of REGIONES) {
    const inv0 = base.anterior.inventario[w];
    const pctLiq = num(dec.distribution.liquidacionPct?.[w]);
    const paresLiquidados = (inv0.pares * pctLiq) / 100;
    const inicial = inv0.pares - paresLiquidados;
    const costoInicial = inv0.costo * (1 - pctLiq / 100);
    const entrantes = {};
    let paresEntrantes = 0, paresManual = 0, costoProd = 0, flete = 0, arancel = 0, sqSuma = inicial * inv0.sq, sqPares = inicial;
    let sqSumaManual = inicial * inv0.sq, paresManualMasInicial = inicial;
    for (const p of REGIONES) {
      const m = manual[p][w], a = auto[p][w];
      const n = m + a;
      entrantes[p] = { manual: m, automatico: a, total: n, modelos: n ? 200 : 0, sq: n ? num(dec.estimados.sqMarca?.[p]) : 0 };
      if (!n) continue;
      paresEntrantes += n; paresManual += m;
      costoProd += n * cp[p].costoPorParNetoMarca;
      flete += n * (p === w ? k.fleteMismaRegion : k.fleteEntreRegiones);
      if (p !== w) {
        const t = k.arancelPorParDestino[w];
        if (t === null || t === undefined) avisos.push(`Distribution: no se conoce el arancel de ${p}→${w}; se usó 0.`);
        else arancel += n * t;
      }
      sqSuma += n * num(dec.estimados.sqMarca?.[p]); sqPares += n;
      sqSumaManual += m * num(dec.estimados.sqMarca?.[p]); paresManualMasInicial += m;
    }
    const cambio = k.cambioCostoEntrante.valor[w];
    const disponible = inicial + paresEntrantes;
    const costoTotal = costoInicial + costoProd + flete + arancel + cambio;
    almacen[w] = {
      inventarioInicial: { pares: inv0.pares, modelos: inv0.modelos, sq: inv0.sq },
      paresLiquidados, inicial, costoInicial, entrantes, paresEntrantes, paresEntrantesManual: paresManual,
      disponibleVenta: disponible, disponibleVentaPantalla: inicial + paresManual,
      sqPonderado: sqPares ? sqSuma / sqPares : 0, sqPonderadoPantalla: paresManualMasInicial ? sqSumaManual / paresManualMasInicial : 0,
      modelos: 200,
      costoProduccionEntrante: costoProd, flete, arancel, cambioCosto: cambio,
      costoPromedio: divide(costoTotal, disponible),
      almacenaje: k.almacenajePorPar * inicial, arriendo: k.arriendoAlmacen,
    };
  }
  return { almacen, manual, auto, sobrante, avisos };
});
