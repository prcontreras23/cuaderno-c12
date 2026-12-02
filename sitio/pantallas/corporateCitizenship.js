// Corporate Citizenship.
import { n0, n2, usd, R } from '../nucleo/formato.js';

// El motor guarda un solo valor para Y7–Y11 (todos iguales en esta partida): se repite en las cinco columnas.
const h = (c) => Object.fromEntries(Object.entries(c.p.historial.y7a11).map(([k, v]) => [k, [v, v, v, v, v]]));
export default {
  id: 'corporateCitizenship',
  filas: {
    '0.0': { ctl: ['corporateCitizenship.empaqueReciclado'] },
    '0.1': { ctl: ['corporateCitizenship.eficienciaEnergetica'] },
    '0.2': { ctl: ['corporateCitizenship.donacionMonto', 'corporateCitizenship.donacionPct'] },
    '0.3': { ctl: ['corporateCitizenship.etica'] },
    '0.4': { ctl: ['corporateCitizenship.cafeteria'] },
    '0.5': { ctl: ['corporateCitizenship.seguridad'] },
    '0.6': { ctl: ['corporateCitizenship.codigoProveedores'] },
    '0.7': { v: (c) => [usd(c.p.desembolsosCaja.total), usd(c.p.desembolsosCaja.porPar, 2)] },
    '1.1': { v: (c) => h(c).reciclado.map(String) },
    '1.2': { v: (c) => h(c).energia.map(n0) },
    '1.3': { v: (c) => h(c).donaciones.map(n0) },
    '1.4': { v: (c) => h(c).etica.map(String) },
    '1.5': { v: (c) => h(c).condiciones.map(String) },
    '1.6': { v: (c) => h(c).seguridad.map(String) },
    '1.7': { v: (c) => h(c).codigo.map(String) },
    '1.8': { v: (c) => h(c).totalCaja.map(n0) },
    '1.9': { v: (c) => h(c).porPar.map(n2) },
    '2.1': { v: (c) => [n0(c.p.industria.y10.altoK), n0(c.p.industria.y11.altoK)] },
    '2.2': { v: (c) => [n0(c.p.industria.y10.promK), n0(c.p.industria.y11.promK)] },
    '2.3': { v: (c) => [n0(c.p.industria.y10.bajoK), n0(c.p.industria.y11.bajoK)] },
    '2.4': { v: (c) => [n2(c.p.industria.y10.altoPorPar ?? 0), n2(c.p.industria.y11.altoPorPar)] },
    '2.5': { v: (c) => [n2(c.p.industria.y10.promPorPar ?? 0), n2(c.p.industria.y11.promPorPar)] },
    '2.6': { v: (c) => [n2(c.p.industria.y10.bajoPorPar ?? 0), n2(c.p.industria.y11.bajoPorPar ?? 0)] },
  },
};
