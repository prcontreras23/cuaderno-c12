import { REGIONES, num, redondear, est, memo, divide, porRegion, sumaRegiones } from './util.js';
import { logistica } from './logistica.js';
import { ventas } from './ventas.js';
import { volumenes } from './volumenes.js';
import { privateLabel } from './privateLabel.js';

/** Pantalla 4 — Distribution & Warehouse. */
export const distribution = memo((dec, base) => {
  const lg = logistica(dec, base);
  const vt = ventas(dec, base);
  const vol = volumenes(dec, base);
  const avisos = [...lg.avisos];
  const origenes = {};
  for (const p of REGIONES) {
    origenes[p] = {
      habilitada: vol[p].capacidad > 0,
      paresDisponiblesParaEnvio: redondear(vol[p].netoMarca, 0),
      envios: lg.manual[p],
      sinEnviar: lg.sobrante[p],
    };
  }
  const almacenes = {};
  for (const w of REGIONES) {
    const a = lg.almacen[w];
    const x = vt.porRegion[w];
    const den = a.disponibleVenta;
    // BSG calcula el costo por par con los miles ya redondeados (p. ej. almacenaje 37.5 → 38 → 0.02 por par).
    const por = (miles) => ({ miles, porPar: divide(redondear(miles, 0), den) });
    const fletes = a.flete, arancel = a.arancel;
    const empaque = x.almacen.empaqueInternet + x.almacen.empaqueMayoreo;
    // El total NO incluye el ajuste de tipo de cambio (va al costo de los pares vendidos).
    const total = fletes + arancel + a.almacenaje + empaque + a.arriendo;
    if (num(dec.distribution.liquidacionPct?.[w]) > 0) avisos.push(`Distribution ${w}: el ingreso por liquidar inventario no se modela (precio de liquidación desconocido).`);
    almacenes[w] = {
      inventarioFinalY11: a.inventarioInicial,
      liquidacion: { pct: num(dec.distribution.liquidacionPct?.[w]), pares: a.paresLiquidados },
      estadisticasLiquidacion: { ingresos: est(0, 'fórmula de precio de liquidación no observada'), costoDirecto: 0, margen: 0 },
      inicial: { pares: a.inicial, modelos: a.inventarioInicial.modelos, sq: a.inventarioInicial.sq },
      entrantes: Object.fromEntries(REGIONES.map((p) => [p, { pares: a.entrantes[p].manual, modelos: a.entrantes[p].manual ? 200 : 0, sq: a.entrantes[p].manual ? a.entrantes[p].sq : 0, automatico: a.entrantes[p].automatico }])),
      disponibleVentaPantalla: { pares: a.disponibleVentaPantalla, modelos: 200, sq: a.sqPonderadoPantalla },
      disponibleVentaConEnvioAutomatico: a.disponibleVenta,
      demandaProyectada: x.internet + x.demanda,
      inventarioRequerido: est(x.requerido, 'depende de la semana de entrega; fórmula no publicada'),
      excedenteFaltante: a.disponibleVentaPantalla - x.requerido - (x.internet + x.demanda),
      costos: {
        ajusteTipoCambio: por(a.cambioCosto), flete: por(fletes), aranceles: por(arancel),
        almacenaje: por(a.almacenaje), empaque: por(empaque), arriendo: por(a.arriendo), total: por(total),
      },
    };
  }
  return { origenes, almacenes, avisos };
});
