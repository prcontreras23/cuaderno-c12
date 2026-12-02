// Finance & Cash Flow. Las etiquetas con tasas, precio de la acción y máximos las arma la pantalla.
import { n0, n1, n2, pct, usd } from '../nucleo/formato.js';

const f = (c) => c.p;
const pc = (x) => `${(x * 100).toFixed(2)}%`;
const acc = (x) => `${n0(x)} k`;
const caja = (x) => usd(x, 0, true);

export default {
  id: 'finance',
  filas: {
    '0.0': { ctl: ['finance.prestamo1'], v: (c) => [`1-Year Bank Loan (${pc(f(c).fuentes.prestamo1Anio.tasa)} interest)`] },
    '0.1': { ctl: ['finance.prestamo5'], v: (c) => [`5-Year Bank Loan (${pc(f(c).fuentes.prestamo5.tasa)} interest)`] },
    '0.2': { ctl: ['finance.prestamo10'], v: (c) => [`10-Year Bank Loan (${pc(f(c).fuentes.prestamo10.tasa)} interest)`] },
    '0.3': {
      ctl: ['finance.emisionAcciones'],
      v: (c) => [`Stock Issue (000s of shares at ${usd(f(c).fuentes.emisionAcciones.precio, 2)}) Max. share issue in Y12 = ${f(c).fuentes.emisionAcciones.maximo}k`],
    },
    '0.4': { v: (c) => [acc(f(c).fuentes.accionesInicioY12)] },

    '1.0': { v: (c) => [caja(f(c).efectivoDisponible.cajaInicial)] },
    '1.1': { v: (c) => [n0(f(c).efectivoDisponible.cobrosVentas)] },
    '1.2': { v: (c) => [n0(f(c).efectivoDisponible.prestamo1Anio)] },
    '1.3': { v: (c) => [n0(f(c).efectivoDisponible.prestamo5)] },
    '1.4': { v: (c) => [n0(f(c).efectivoDisponible.prestamo10)] },
    '1.5': {
      v: (c) => [`Stock Issue (${n0(f(c).fuentes.emisionAcciones.miles)} shares @ ${usd(f(c).fuentes.emisionAcciones.precio, 2)})`, n0(f(c).efectivoDisponible.emisionAcciones)],
    },
    '1.6': { v: (c) => [n0(f(c).efectivoDisponible.ventaEquipoUsado)] },
    '1.7': { v: (c) => [n0(f(c).efectivoDisponible.interesSobreCaja)] },
    '1.8': { v: (c) => [n0(f(c).efectivoDisponible.prestamoSobregiro)] },
    '1.9': { v: (c) => [n0(f(c).efectivoDisponible.reembolso)] },
    '1.10': { v: (c) => [caja(f(c).efectivoDisponible.total)] },

    '2.0': { ctl: ['finance.pagoAnticipado.1', 'finance.pagoAnticipado.2'] },
    '2.1': { ctl: [{ r: 'finance.dividendo', f: 'n2' }], v: (c) => [`Dividend ($/share) Year 11 dividend was ${usd(f(c).usos.dividendoPorAccion.anterior, 2)}`] },
    '2.2': {
      ctl: ['finance.recompraAcciones'],
      v: (c) => [`Stock Repurchase (000s of shares at ${usd(f(c).usos.recompraAcciones.precio, 2)}) Max. share repurchase in Y12 = ${f(c).usos.recompraAcciones.maximo} k`],
    },
    '2.3': { v: (c) => [acc(f(c).usos.accionesFinY12)] },

    '3.0': { v: (c) => [caja(f(c).desembolsos.pagoMateriales)] },
    '3.1': { v: (c) => [n0(f(c).desembolsos.produccion)] },
    '3.2': { v: (c) => [n0(f(c).desembolsos.distribucion)] },
    '3.3': { v: (c) => [n0(f(c).desembolsos.mercadeoAdmin)] },
    '3.4': { v: (c) => [n0(f(c).desembolsos.expansionInstalaciones)] },
    '3.5': { v: (c) => [n0(f(c).desembolsos.compraEquipo)] },
    '3.6': { v: (c) => [n0(f(c).desembolsos.opcionesMejora)] },
    '3.7': { v: (c) => [n0(f(c).desembolsos.eficienciaEnergetica)] },
    '3.8': { v: (c) => [n0(f(c).desembolsos.prestamo1Anio)] },
    '3.9': { v: (c) => [n0(f(c).desembolsos.prestamo5)] },
    '3.10': { v: (c) => [n0(f(c).desembolsos.prestamo10)] },
    '3.11': { v: (c) => [n0(f(c).desembolsos.interesPrestamos)] },
    '3.12': { v: (c) => [n0(f(c).desembolsos.interesSobregiroY11)] },
    '3.13': {
      v: (c) => [`Stock Repurchases (${n0(f(c).usos.recompraAcciones.miles)} shares @ ${usd(f(c).usos.recompraAcciones.precio, 2)})`, n0(f(c).desembolsos.recompraAcciones)],
    },
    '3.14': { v: (c) => [n0(f(c).desembolsos.impuestos)] },
    '3.15': { v: (c) => [n0(f(c).desembolsos.dividendos)] },
    '3.16': { v: (c) => [n0(f(c).desembolsos.donaciones)] },
    '3.17': { v: (c) => [n0(f(c).desembolsos.multa)] },
    '3.18': { v: (c) => [caja(f(c).desembolsos.total)] },

    '4.1': { v: (c) => [pct(f(c).otrasEstadisticas.tasaSobregiro.anterior), pct(f(c).otrasEstadisticas.tasaSobregiro.y12.valor)] },
    '4.2': { v: (c) => [pct(f(c).otrasEstadisticas.tasaSobreCaja.anterior), pct(f(c).otrasEstadisticas.tasaSobreCaja.y12)] },
    '4.3': { v: (c) => [`${n1(f(c).otrasEstadisticas.patrimonio.anterior / 1000)} mil.`, `${n1(f(c).otrasEstadisticas.patrimonio.y12 / 1000)} mil.`] },
    '5.1': { v: (c) => [n2(f(c).medidasDeCredito.coberturaIntereses.anterior), n2(f(c).medidasDeCredito.coberturaIntereses.y12)] },
    '5.2': { v: (c) => [n2(f(c).medidasDeCredito.deudaActivos.anterior), n2(f(c).medidasDeCredito.deudaActivos.y12)] },
    '5.3': {
      v: (c) => {
        const m = f(c).medidasDeCredito;
        const rd = m.riesgoDefault.y12;
        return [
          `Risk of Default (based on Y12 default risk ratio of ${n2(m.razonRiesgoDefault.y12)})`,
          String(m.riesgoDefault.anterior),
          String(typeof rd === 'object' ? rd.valor : rd),
        ];
      },
    },
  },
};
