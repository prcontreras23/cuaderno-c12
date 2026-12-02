import { REGIONES, num, redondear, memo, divide, porRegion, sumaRegiones, suma } from './util.js';
import { logistica } from './logistica.js';
import { costosPlanta } from './costosPlanta.js';
import { volumenes } from './volumenes.js';

/**
 * Ventas de marca propia por región y canal (internet / mayoreo) y su estado de resultados por segmento.
 * Los pares que se esperan vender son una entrada escrita a mano (BSG no publica la demanda).
 */
export const ventas = memo((dec, base) => {
  const lg = logistica(dec, base);
  const m = base.constantes.mercadeo;
  const k = base.constantes.logistica;
  const dI = dec.internetMarketing, dW = dec.wholesaleMarketing, e = dec.estimados;
  const avisos = [];
  const r = {};
  // 1) Pares vendidos
  for (const w of REGIONES) {
    const a = lg.almacen[w];
    const disp = a.disponibleVenta;
    const internet = Math.min(num(e.paresInternet?.[w]), disp);
    const dispMayoreo = disp - internet;
    const requerido = num(e.inventarioRequerido?.[w]);
    const demanda = num(e.demandaMayoreo?.[w]);
    const mayoreo = Math.max(0, Math.min(demanda, dispMayoreo - requerido));
    r[w] = { disp, internet, dispMayoreo, requerido, demanda, mayoreo, total: internet + mayoreo, inventarioFinal: disp - internet - mayoreo };
  }
  // 2) Administrativos de la empresa, repartidos por pares de marca vendidos
  const adm = base.constantes.mercadeo.admin;
  const csrc = ciudadaniaAdmin(dec, base);
  const adminTotal = adm.ejecutivos * (1 + adm.crecimientoEjecutivos) + adm.corporativo + csrc;
  const totalPares = sumaRegiones(porRegion((w) => r[w].total));
  for (const w of REGIONES) {
    const x = r[w];
    const a = lg.almacen[w];
    const shareI = divide(x.internet, x.total), shareW = divide(x.mayoreo, x.total);
    // Ingresos
    const brutoI = num(dI.precio?.[w]) * x.internet; // $ por par × miles de pares = miles de $
    const brutoW = num(dW.precio?.[w]) * x.mayoreo;
    const cambioPct = m.cambioIngresosPct[w];
    const cambioI = brutoI * cambioPct, cambioW = brutoW * cambioPct;
    const gratis = dI.envioGratis?.[w] === 'Yes';
    const envioI = gratis ? 0 : m.tarifaEnvioCliente * x.internet;
    x.ingresos = {
      internet: { brutos: brutoI, cambio: cambioI, ajustados: brutoI + cambioI, envio: envioI, netos: brutoI + cambioI + envioI },
      mayoreo: { brutos: brutoW, cambio: cambioW, netos: brutoW + cambioW },
    };
    // Costo de pares vendidos (promedio ponderado)
    x.costoVentas = { internet: x.internet * a.costoPromedio, mayoreo: x.mayoreo * a.costoPromedio };
    x.costoInventarioFinal = x.inventarioFinal * a.costoPromedio;
    // Almacén
    const empaqueI = k.empaqueInternet * x.internet;
    const empaqueW = k.empaqueMayoreoPorPar.valor[w] * x.mayoreo;
    const fijos = a.almacenaje + a.arriendo;
    x.almacen = {
      empaqueInternet: empaqueI, empaqueMayoreo: empaqueW, almacenaje: a.almacenaje, arriendo: a.arriendo,
      internet: empaqueI + fijos * shareI, mayoreo: empaqueW + fijos * shareW,
    };
    // Mercadeo
    const pubMarca = num(dW.publicidad?.[w]);
    const buscador = num(dI.buscador?.[w]);
    const rebate = num(dW.rebate?.[w]);
    const sem = num(dW.entrega?.[w]);
    const porParEntrega = m.entregaPorPar[sem];
    if (porParEntrega === null || porParEntrega === undefined) { avisos.push(`Wholesale ${w}: no se conoce el costo de entrega a ${sem} semanas; se usó 0.`); }
    const tiendas = num(e.tiendas?.[w]);
    const apoyo = num(dW.apoyoMinoristas?.[w]);
    x.mercadeo = {
      internet: { buscador, sitioWeb: m.sitioWebPorRegion, publicidadMarca: pubMarca * shareI, celebridades: 0 },
      mayoreo: {
        publicidadMarca: pubMarca * shareW, rebate: rebate * m.redencionRebate * x.mayoreo,
        entrega: (porParEntrega ?? 0) * x.mayoreo, apoyoMinoristas: (apoyo * tiendas) / 1000, celebridades: 0,
      },
    };
    x.mercadeo.internet.total = x.mercadeo.internet.buscador + x.mercadeo.internet.sitioWeb + x.mercadeo.internet.publicidadMarca + x.mercadeo.internet.celebridades;
    x.mercadeo.mayoreo.total = x.mercadeo.mayoreo.publicidadMarca + x.mercadeo.mayoreo.rebate + x.mercadeo.mayoreo.entrega + x.mercadeo.mayoreo.apoyoMinoristas + x.mercadeo.mayoreo.celebridades;
    // Administrativos
    const admR = adminTotal * divide(x.total, totalPares);
    x.admin = { region: admR, internet: admR * shareI, mayoreo: admR * shareW };
    x.resultado = {
      internet: {
        ingresosNetos: x.ingresos.internet.netos, costoVentas: x.costoVentas.internet, almacen: x.almacen.internet, mercadeo: x.mercadeo.internet.total, admin: x.admin.internet,
      },
      mayoreo: {
        ingresosNetos: x.ingresos.mayoreo.netos, costoVentas: x.costoVentas.mayoreo, almacen: x.almacen.mayoreo, mercadeo: x.mercadeo.mayoreo.total, admin: x.admin.mayoreo,
      },
    };
    for (const c of ['internet', 'mayoreo']) {
      const s = x.resultado[c];
      s.utilidadOperativa = s.ingresosNetos - s.costoVentas - s.almacen - s.mercadeo - s.admin;
    }
    // Cuotas (estimadas: volumen regional calibrado con la captura; BSG no publica la fórmula)
    x.cuotaInternet = divide(x.internet, base.estimadosPorDefecto.demanda.volumenInternetRegional[w]);
    x.cuotaMayoreo = divide(x.demanda, base.estimadosPorDefecto.demanda.volumenMayoreoRegional[w]);
  }
  return { porRegion: r, adminTotal, avisos: [...lg.avisos, ...avisos] };
});

function ciudadaniaAdmin(dec, base) {
  const c = dec.corporateCitizenship ?? {};
  const k = base.constantes.ciudadania;
  const vol = volumenes(dec, base);
  const plantas = REGIONES.filter((p) => vol[p].capacidad > 0).length;
  let s = 0;
  if (c.etica === 'Yes') s += k.etica.anual;
  if (c.cafeteria === 'Yes') s += k.cafeteria.anualPorPlanta * plantas;
  if (c.seguridad === 'Yes') s += k.seguridad.anualPorPlanta * plantas;
  if (c.codigoProveedores === 'Yes') s += k.codigoProveedores.anualPorPlanta * plantas;
  return s;
}
export { ciudadaniaAdmin };
