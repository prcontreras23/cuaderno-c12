// Wholesale Marketing: enlaces entre el esquema (layouts/wholesaleMarketing.json) y decisiones / motor.
import { opcionesCompetencia } from '../nucleo/competencia.js';
import { n0, n1, n2, pct, sq, R, R2, reg, est, val } from '../nucleo/formato.js';

const rg = (c, p) => c.p.porRegion[p];
const par = (clave, f) => (c) => R2((p) => [f(rg(c, p).variables[clave].y11), f(rg(c, p).variables[clave].y12)]);
const lin = (clave) => (c) => R2((p) => [n0(rg(c, p).ingresos[clave].miles), n2(rg(c, p).ingresos[clave].porPar)]);
const y11 = (clave, f) => (c) => R((p) => f(rg(c, p).variables[clave].y11));
const pares = (clave, f = n0) => (c) => R2((p) => [f(rg(c, p).cuotaYPares[clave].y11), f(val(rg(c, p).cuotaYPares[clave].y12))]);
const entrada = (clave, ruta) => (c) => R2((p) => [n0(rg(c, p).cuotaYPares[clave].y11), est(n0(val(rg(c, p).cuotaYPares[clave].y12)), `estimados.${ruta}.${p}`)]);
// Apelación de celebridades y reputación de la industria: las trae el cálculo de Internet Marketing.
const ind = (clave) => (c) => R((p) => n0(c.r.pantallas.internetMarketing.porRegion[p].supuestosCompetencia.promediosIndustria[clave]));

export default {
  id: 'wholesaleMarketing',
  // Las listas de competencia salen de base.listas (con sesión), no del esquema público.
  opciones: (ruta, c) => opcionesCompetencia(ruta, c.b),
  filas: {
    '0.2': { v: par('sq', (x) => sq(x, false)) },
    '0.3': { v: par('modelos', n0) },
    '0.4': { ctl: reg('wholesaleMarketing.precio', 'n2'), v: y11('precio', n2) },
    '0.5': { ctl: reg('wholesaleMarketing.publicidad'), v: y11('publicidadMarca', n0) },
    '0.6': { ctl: reg('wholesaleMarketing.rebate'), v: y11('rebate', n2) },
    '0.7': { ctl: reg('wholesaleMarketing.entrega'), v: y11('entregaSemanas', n0) },
    '0.8': { ctl: reg('wholesaleMarketing.apoyoMinoristas'), v: y11('apoyoMinoristas', n0) },
    '0.9': {
      v: (c) => R2((p) => [n0(rg(c, p).variables.tiendas.y11), est(n0(val(rg(c, p).variables.tiendas.y12)), `estimados.tiendas.${p}`)]),
    },
    '0.10': { v: par('apelacionCelebridad', n0) },
    '0.11': { v: par('reputacion', n0) },

    '1.1': { v: (c) => R2((p) => { const q = rg(c, p).cuotaYPares.cuota; return [pct(q.y11), { t: pct(val(q.y12)), estimado: true }]; }) },
    '1.2': { v: pares('disponibleVenta') },
    '1.3': { v: entrada('demanda', 'demandaMayoreo') },
    '1.4': { v: entrada('inventarioRequerido', 'inventarioRequerido') },
    '1.5': { v: pares('excedenteFaltante') },

    '2.1': { v: lin('brutos') },
    '2.2': { v: lin('ajusteTipoCambio') },
    '2.3': { v: lin('netos') },
    '2.4': { v: lin('costoParesVendidos') },
    '2.5': { v: lin('almacen') },
    '2.6': { v: lin('mercadeo') },
    '2.7': { v: lin('admin') },
    '2.8': { v: lin('utilidadOperativa') },
    '2.9': { v: (c) => R((p) => pct(rg(c, p).ingresos.margenOperativo * 100)) },
    '2.10': { ctl: reg('wholesaleMarketing.competencia.sq') },
    '2.11': { ctl: reg('wholesaleMarketing.competencia.modelos') },
    '2.12': { ctl: reg('wholesaleMarketing.competencia.precio') },
    '2.13': { ctl: reg('wholesaleMarketing.competencia.publicidad') },
    '2.14': { ctl: reg('wholesaleMarketing.competencia.rebate') },
    '2.15': { ctl: reg('wholesaleMarketing.competencia.entrega') },
    '2.16': { ctl: reg('wholesaleMarketing.competencia.apoyo') },
    '2.17': { v: (c) => R((p) => `${n0(rg(c, p).supuestosCompetencia.promediosIndustria.tiendas)} outlets`) },
    '2.18': { v: ind('apelacionCelebridad') },
    '2.19': { v: ind('reputacion') },
  },
};
