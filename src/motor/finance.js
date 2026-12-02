import { memo, est, num } from './util.js';
import { flujoDeCaja } from './flujoDeCaja.js';
import { estadoDeResultados } from './estadoDeResultados.js';
import { balance } from './balance.js';
import { prestamos } from './prestamos.js';

/** Pantalla 10 — Finance & Cash Flow. */
export const finance = memo((dec, base) => {
  const f = dec.finance;
  const fc = flujoDeCaja(dec, base);
  const er = estadoDeResultados(dec, base).total;
  const bl = balance(dec, base);
  const pr = prestamos(dec, base);
  const fin = base.financiero;
  const ant = base.informeY11.indicadores;
  const rd = bl.razones.razonRiesgoDefault;
  return {
    fuentes: {
      prestamo1Anio: { monto: num(f.prestamo1), tasa: fin.prestamosNuevos[1] },
      prestamo5: { monto: num(f.prestamo5), tasa: fin.prestamosNuevos[5] },
      prestamo10: { monto: num(f.prestamo10), tasa: fin.prestamosNuevos[10] },
      emisionAcciones: { miles: num(f.emisionAcciones), precio: base.acciones.precio, maximo: base.acciones.maxEmision },
      accionesInicioY12: fc.accionesInicio,
    },
    usos: {
      pagoAnticipado: { opciones: pr.existentes.map((p) => ({ id: p.id, etiqueta: `#${p.id} $${p.saldoTrasProgramado.toLocaleString('en-US')}k @ ${(p.tasa * 100).toFixed(1)}%`, monto: p.saldoTrasProgramado })), elegido: f.pagoAnticipado },
      dividendoPorAccion: { valor: num(f.dividendo), anterior: base.acciones.dividendoAnterior },
      recompraAcciones: { miles: num(f.recompraAcciones), precio: base.acciones.precio, maximo: base.acciones.maxRecompra },
      accionesFinY12: fc.accionesFin,
    },
    efectivoDisponible: fc.entradas,
    desembolsos: fc.salidas,
    cajaFinal: fc.cajaFinal,
    otrasEstadisticas: {
      tasaSobregiro: { anterior: fin.tasaSobregiroAnterior * 100, y12: est(fin.tasaSobregiro * 100, 'tasa del año: dato de BSG') },
      tasaSobreCaja: { anterior: 2.9, y12: fin.interesSobreCaja * 100 },
      patrimonio: { anterior: base.balanceY11.patrimonio, y12: bl.patrimonio, minimoObligatorio: fin.patrimonioMinimo },
    },
    medidasDeCredito: {
      coberturaIntereses: { anterior: ant.coberturaIntereses, y12: bl.razones.coberturaIntereses },
      deudaActivos: { anterior: ant.deudaActivos, y12: bl.razones.deudaActivos },
      razonRiesgoDefault: { anterior: ant.riesgoDefault, y12: rd },
      riesgoDefault: { anterior: 'Low', y12: est(rd !== null && rd >= 2 ? 'Low' : 'Medium/High', 'umbral no publicado; con razón ≥ 2 se muestra Low') },
    },
    balance: bl,
    avisos: fc.avisos,
  };
});
