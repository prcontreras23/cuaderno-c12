// Internet Marketing: enlaces entre el esquema (layouts/internetMarketing.json) y decisiones / motor.
import { opcionesCompetencia } from '../nucleo/competencia.js';
import { n0, n1, n2, pct, sq, R, R2, reg, est, val } from '../nucleo/formato.js';

const rg = (c, p) => c.p.porRegion[p];
const par = (clave, f) => (c) => R2((p) => [f(rg(c, p).variables[clave].y11), f(rg(c, p).variables[clave].y12)]);
const lin = (clave) => (c) => R2((p) => [n0(rg(c, p).ingresos[clave].miles), n2(rg(c, p).ingresos[clave].porPar)]);
const prom = (clave, f) => (c) => R((p) => f(rg(c, p).supuestosCompetencia.promediosIndustria[clave]));

export default {
  id: 'internetMarketing',
  // Las listas de competencia salen de base.listas (con sesión), no del esquema público.
  opciones: (ruta, c) => opcionesCompetencia(ruta, c.b),
  filas: {
    '0.2': { v: par('sq', (x) => sq(x)) },
    '0.3': { v: par('modelos', n0) },
    '0.4': { v: par('publicidadMarca', n0) },
    '0.5': { ctl: reg('internetMarketing.precio', 'n2'), v: (c) => R((p) => n2(rg(c, p).variables.precio.y11)) },
    '0.6': { v: par('precioSobreMayoreo', (x) => pct(x, 0)) },
    '0.7': { ctl: reg('internetMarketing.buscador'), v: (c) => R((p) => n0(rg(c, p).variables.buscador.y11)) },
    '0.8': { ctl: reg('internetMarketing.envioGratis'), v: (c) => R((p) => String(rg(c, p).variables.envioGratis.y11)) },
    '0.9': { v: par('apelacionCelebridad', n0) },
    '0.10': { v: par('reputacion', n0) },

    '1.1': {
      v: (c) => R2((p) => {
        const q = rg(c, p).cuotaYVolumen.cuota;
        return [pct(q.y11), { t: pct(val(q.y12)), estimado: true }];
      }),
    },
    '1.2': {
      v: (c) => R2((p) => [n0(rg(c, p).cuotaYVolumen.paresVendidos.y11),
        est(n0(val(rg(c, p).cuotaYVolumen.paresVendidos.y12)), `estimados.paresInternet.${p}`)]),
    },

    '2.1': { v: lin('brutos') },
    '2.2': { v: lin('ajusteTipoCambio') },
    '2.3': { v: lin('brutosAjustados') },
    '2.4': { v: lin('cargosEnvio') },
    '2.5': { v: lin('netos') },
    '2.6': { v: lin('costoParesVendidos') },
    '2.7': { v: lin('almacen') },
    '2.8': { v: lin('mercadeo') },
    '2.9': { v: lin('admin') },
    '2.10': { v: lin('utilidadOperativa') },
    '2.11': { v: (c) => R((p) => pct(rg(c, p).ingresos.margenOperativo * 100)) },
    '2.12': { v: prom('sq', n1) },
    '2.13': { v: prom('modelos', n0) },
    '2.14': { v: prom('publicidadMarca', n0) },
    '2.15': { ctl: reg('internetMarketing.competencia.precio', 'n2') },
    '2.16': { ctl: reg('internetMarketing.competencia.buscador') },
    '2.17': { ctl: reg('internetMarketing.competencia.envioGratis') },
    '2.18': { v: prom('apelacionCelebridad', n0) },
    '2.19': { v: prom('reputacion', n0) },
  },
};
