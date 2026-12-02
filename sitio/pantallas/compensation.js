// Compensation & Training: enlaces entre el esquema (layouts/compensation.json) y decisiones / motor.
import { n0, n2, pct, R, R2, reg, est, val } from '../nucleo/formato.js';

const pl = (c, p) => c.p.porPlanta[p];
const costo = (clave) => (c) => R2((p) => [n0(pl(c, p).costoLaboral[clave].miles), n2(pl(c, p).costoLaboral[clave].porPar)]);
const previo = (clave, f = n0) => (c) => R2((p) => [f(c.p.anterior[p].industria[clave]), f(c.p.anterior[p][clave])]);
const mat = (x) => (x === 0 ? '0' : n2(x));

export default {
  id: 'compensation',
  filas: {
    '0.2': { v: previo('baseSalario') },
    '0.3': { v: previo('incentivo') },
    '0.4': { v: previo('fringe') },
    '0.5': { v: previo('regular') },
    '0.6': { v: previo('overtime') },
    '0.7': { v: previo('total') },
    '0.8': { v: previo('incentivoPct', pct) },
    '0.9': { v: previo('productividad') },

    '1.1': { v: (c) => R((p) => n0(pl(c, p).salarioMinimo)) },
    '1.2': { ctl: reg('compensation.pctBase'), v: (c) => R((p) => n0(pl(c, p).salarioBase)) },
    '1.3': { ctl: reg('compensation.incentivo', 'n2'), v: (c) => R((p) => n0(pl(c, p).incentivoPorObrero)) },
    '1.4': { ctl: reg('compensation.fringe'), v: (c) => R((p) => n0(pl(c, p).fringe)) },
    '1.5': { v: (c) => R((p) => n0(pl(c, p).totalRegular)) },
    '1.6': { v: (c) => R((p) => n0(pl(c, p).overtimePorObrero)) },
    '1.7': { v: (c) => R((p) => n0(pl(c, p).totalCompensacion)) },
    '1.8': { v: (c) => R((p) => pct(pl(c, p).incentivoPctRegular)) },
    '1.9': { ctl: reg('compensation.bpTraining') },
    '1.10': {
      v: (c) => R2((p) => {
        const m = val(pl(c, p).impactoMaterialesBP);
        return [`Std ${mat(m.estandar)}`, `Sup ${mat(m.superior)}`];
      }),
    },
    '1.11': { ctl: reg('compensation.ratioSupervisores'), v: (c) => R((p) => n0(pl(c, p).supervisores)) },
    '1.13': { v: (c) => R2((p) => [n0(c.p.anterior[p].industria.supervisorSalario), n0(c.p.anterior[p].supervisorSalario)]) },
    '1.14': { v: (c) => R((p) => n0(pl(c, p).supervisorMinimo)) },
    '1.15': { ctl: reg('compensation.pctSupervisor'), v: (c) => R((p) => n0(pl(c, p).supervisorSalario)) },
    '1.16': { v: (c) => R((p) => est(n0(val(pl(c, p).productividad)), `estimados.productividad.${p}`)) },
    '1.17': { v: (c) => R((p) => n0(pl(c, p).trabajadores)) },

    '2.1': { v: costo('salariosBase') },
    '2.2': { v: costo('incentivos') },
    '2.3': { v: costo('fringe') },
    '2.4': { v: costo('horasExtra') },
    '2.5': { v: costo('subtotalObreros') },
    '2.6': { v: costo('bp') },
    '2.7': { v: costo('supervisores') },
    '2.8': { v: costo('total') },
  },
};
