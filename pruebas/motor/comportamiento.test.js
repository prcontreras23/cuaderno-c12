// Pruebas de comportamiento: el motor responde de forma coherente cuando cambian las decisiones.
// No comparan contra BSG (no hay capturas de variaciones): comprueban pureza, forma y coherencia contable.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { base, decisiones } from './ayuda.js';
import { calcular } from '../../src/motor/index.js';

const copia = () => structuredClone(decisiones);
const congelar = (o) => { Object.values(o).forEach((v) => v && typeof v === 'object' && congelar(v)); return Object.freeze(o); };
const cerca = (a, b, tol = 0.5) => assert.ok(Math.abs(a - b) <= tol, `${a} no está a ±${tol} de ${b}`);

test('calcular no modifica las decisiones ni la base', () => {
  const d = congelar(copia());
  const b = congelar(structuredClone(base));
  assert.doesNotThrow(() => calcular(d, b));
});

test('el resultado trae las 10 pantallas, estado de resultados, flujo de caja, balance y proyecciones', () => {
  const r = calcular(copia(), base);
  assert.deepEqual(Object.keys(r.pantallas), ['compensation', 'brandedProduction', 'productionFacilities', 'distribution', 'internetMarketing', 'wholesaleMarketing', 'privateLabel', 'celebrities', 'corporateCitizenship', 'finance']);
  for (const k of ['estadoDeResultados', 'flujoDeCaja', 'balance', 'proyecciones', 'avisos']) assert.ok(r[k], k);
  for (const k of ['eps', 'roe', 'creditRating', 'imageRating', 'netRevenues', 'netProfit', 'endingCash']) assert.ok(r.proyecciones[k], k);
});

test('lo que el motor no calcula sale marcado estimado:true', () => {
  const r = calcular(copia(), base);
  assert.equal(r.pantallas.brandedProduction.porPlanta.na.sq.estimado, true);
  assert.equal(r.pantallas.brandedProduction.porPlanta.na.tasaRechazo.estimado, true);
  assert.equal(r.pantallas.compensation.porPlanta.na.productividad.estimado, true);
  assert.equal(r.pantallas.privateLabel.porPlanta.na.sq.estimado, true);
  assert.equal(r.pantallas.internetMarketing.porRegion.na.cuotaYVolumen.cuota.y12.estimado, true);
  assert.equal(r.pantallas.wholesaleMarketing.porRegion.na.cuotaYPares.demanda.y12.estimado, true);
  assert.equal(r.proyecciones.creditRating.estimado, true);
  assert.equal(r.proyecciones.imageRating.estimado, true);
});

test('si se cambia una casilla en el mismo objeto, el resultado se recalcula (sin caché vieja)', () => {
  const d = copia();
  const a = calcular(d, base).proyecciones.netProfit.valor;
  d.internetMarketing.buscador.na = 8000;
  const b = calcular(d, base).proyecciones.netProfit.valor;
  assert.ok(b < a, 'más publicidad en buscador baja la utilidad si las ventas escritas a mano no cambian');
  cerca(a - b, (3000 * 0.7), 1); // 3,000 más de gasto, menos 30% de impuesto
});

test('Base Wage +5% en N.A. sube el salario y baja la utilidad', () => {
  const d = copia();
  const antes = calcular(d, base);
  d.compensation.pctBase.na = 5;
  const despues = calcular(d, base);
  assert.equal(despues.pantallas.compensation.porPlanta.na.salarioBase, Math.round(35020 * 1.05));
  assert.ok(despues.proyecciones.netProfit.valor < antes.proyecciones.netProfit.valor);
});

test('enviar a mano el sobrante deja "Remaining Pairs" en 0 y no cambia los pares disponibles totales', () => {
  const d = copia();
  d.distribution.envios.na.na += 36;
  d.distribution.envios.ap.ap += 59;
  const r = calcular(d, base);
  assert.equal(r.pantallas.distribution.origenes.na.sinEnviar, 0);
  assert.equal(r.pantallas.distribution.origenes.ap.sinEnviar, 0);
  // el envío automático y el manual dan los mismos pares en total
  const tot = (x) => ['na', 'ea', 'ap', 'la'].reduce((s, w) => s + x.pantallas.distribution.almacenes[w].disponibleVentaConEnvioAutomatico, 0);
  assert.equal(tot(r), tot(calcular(copia(), base)));
});

test('enviar más pares de los disponibles avisa y no inventa pares', () => {
  const a = calcular(copia(), base);
  const totalAlmacenes = (x) => ['na', 'ea', 'ap', 'la'].reduce((s, w) => s + x.pantallas.distribution.almacenes[w].disponibleVentaConEnvioAutomatico, 0);
  const d = copia();
  d.distribution.envios.na.na += 500;
  const r = calcular(d, base);
  assert.ok(r.avisos.some((x) => x.includes('Distribution na')));
  assert.ok(r.avisos.some((x) => /recortaron 464 pares/.test(x)), 'el aviso dice cuánto se recortó (4,251 pedidos, 3,787 disponibles)');
  // los pares en almacenes se conservan y los ingresos no suben
  assert.equal(totalAlmacenes(r), totalAlmacenes(a));
  assert.ok(r.estadoDeResultados.total.ingresosNetos <= a.estadoDeResultados.total.ingresosNetos + 1e-6);
  // los envíos de una planta nunca suman más que sus pares disponibles
  const o = r.pantallas.distribution.origenes.na;
  const enviado = Object.values(o.envios).reduce((s, x) => s + x, 0);
  assert.ok(enviado <= o.paresDisponiblesParaEnvio + 1e-9, `${enviado} > ${o.paresDisponiblesParaEnvio}`);
});

test('el recorte de envíos manuales es determinista y sigue el orden de los almacenes de la pantalla', () => {
  const d = copia();
  d.distribution.envios.na = { na: 4000, ea: 4000, ap: 4000, la: 4000 };
  const r = calcular(d, base);
  const o = r.pantallas.distribution.origenes.na;
  const disp = o.paresDisponiblesParaEnvio;
  assert.equal(o.envios.na, disp, 'el primer almacén se queda con lo disponible');
  assert.equal(o.envios.ea + o.envios.ap + o.envios.la, 0);
  assert.deepEqual(calcular(d, base).avisos, r.avisos);
});

const totalAlmacenes = (x) => ['na', 'ea', 'ap', 'la'].reduce((s, w) => s + x.pantallas.distribution.almacenes[w].disponibleVentaConEnvioAutomatico, 0);

test('marca privada: la producción nunca pasa de la capacidad restante; ingresos y EPS no suben sobre lo factible', () => {
  // Caso de la revisión: +1,000 a privateLabel.envios.na.na con 767 de capacidad restante (430 ya enviados).
  const d = copia();
  d.privateLabel.envios.na.na += 1000;
  const r = calcular(d, base);
  const pl = r.pantallas.privateLabel.porPlanta.na;
  const produccion = pl.produccion.regular + pl.produccion.overtime;
  assert.equal(pl.capacidadDisponible, 767);
  assert.ok(produccion <= pl.capacidadDisponible + 1e-9, `${produccion} > ${pl.capacidadDisponible}`);
  const marca = r.pantallas.brandedProduction.porPlanta.na;
  assert.ok(marca.produccion.regular + marca.produccion.overtime + produccion <= marca.capacidad.total + 1e-9, 'marca propia + marca privada ≤ capacidad con horas extra');
  assert.ok(r.avisos.some((x) => /Private-Label na/.test(x) && /se piden 1430 pares.*se recortaron 663 pares/.test(x)), r.avisos.join(' | '));
  // Lo factible, en el orden de los almacenes: los 767 salen hacia N.A. y a E-A no le queda nada.
  const factible = copia();
  factible.privateLabel.envios.na = { na: 767, ea: 0, ap: 0, la: 0 };
  const f = calcular(factible, base);
  assert.equal(f.pantallas.privateLabel.porPlanta.na.produccion.regular + f.pantallas.privateLabel.porPlanta.na.produccion.overtime, 767);
  // pedir de más da exactamente lo mismo que pedir lo factible: ingresos, EPS y costos no suben
  assert.ok(r.estadoDeResultados.total.ingresosNetos <= f.estadoDeResultados.total.ingresosNetos + 1e-6, 'los ingresos no suben');
  assert.ok(r.proyecciones.eps.valor <= f.proyecciones.eps.valor + 1e-9, 'el EPS no sube');
  assert.ok(Math.abs(r.proyecciones.netRevenues.valor - f.proyecciones.netRevenues.valor) < 1e-6);
  // y se queda lejos de las cifras sin recorte de la revisión (Net Revenues 497,444; EPS 2.63)
  assert.ok(r.proyecciones.netRevenues.valor < 480000, String(r.proyecciones.netRevenues.valor));
  assert.ok(r.proyecciones.eps.valor < 2.5, String(r.proyecciones.eps.valor));
});

test('marca privada: el recorte es determinista y sigue el orden de los almacenes', () => {
  const d = copia();
  d.privateLabel.envios.na = { na: 5000, ea: 5000, ap: 5000, la: 5000 };
  const r = calcular(d, base);
  const pl = r.pantallas.privateLabel.porPlanta.na;
  assert.equal(pl.envios.na, pl.capacidadDisponible, 'el primer almacén se queda con la capacidad restante');
  assert.equal(pl.envios.ea + pl.envios.ap + pl.envios.la, 0);
  assert.equal(pl.produccion.regular + pl.produccion.overtime, pl.capacidadDisponible);
  const solo = copia();
  solo.privateLabel.envios.na = { na: 5000, ea: 0, ap: 0, la: 0 };
  assert.equal(r.proyecciones.netRevenues.valor, calcular(solo, base).proyecciones.netRevenues.valor, 'pedir de más en los últimos almacenes equivale a no pedirlo');
});

test('con marca propia por encima de la capacidad total no queda capacidad para marca privada', () => {
  const d = copia();
  d.brandedProduction.pares.na = 4800;
  const r = calcular(d, base);
  const pl = r.pantallas.privateLabel.porPlanta.na;
  assert.equal(pl.capacidadDisponible, 0);
  assert.equal(pl.produccion.regular + pl.produccion.overtime, 0);
});

test('envíos con decimales no crean pares: el total en almacenes se conserva exacto', () => {
  const d0 = copia();
  for (const p of ['na', 'ea', 'ap', 'la']) for (const w of ['na', 'ea', 'ap', 'la']) d0.distribution.envios[p][w] = 0;
  const a = calcular(d0, base);
  const d = structuredClone(d0);
  d.distribution.envios.na.na = 0.5;
  const r = calcular(d, base);
  assert.equal(totalAlmacenes(r), totalAlmacenes(a), 'sin crear ni perder pares');
  for (const w of ['na', 'ea', 'ap', 'la']) assert.ok(Number.isInteger(r.pantallas.distribution.almacenes[w].disponibleVentaConEnvioAutomatico), `${w} entero`);
  const f = structuredClone(d0);
  f.distribution.envios.na = { na: 100.3, ea: 200.6, ap: 0.4, la: 0.7 };
  f.brandedProduction.pares.ap = 4249.4;
  const g = calcular(f, base);
  assert.equal(totalAlmacenes(g), totalAlmacenes(a));
  assert.ok(g.avisos.some((x) => /entero|redonde/i.test(x)), 'avisa que redondeó');
});

test('dividendo de $1.00 por acción: sale 20,000 de caja y del patrimonio', () => {
  const d = copia();
  const a = calcular(d, base);
  d.finance.dividendo = 1;
  const b = calcular(d, base);
  cerca(a.flujoDeCaja.cajaFinal - b.flujoDeCaja.cajaFinal, 20000, 0.01);
  cerca(a.balance.patrimonio - b.balance.patrimonio, 20000, 0.01);
});

test('un dividendo demasiado grande crea préstamo por sobregiro y deja la caja en 0', () => {
  const d = copia();
  d.finance.dividendo = 10;
  const r = calcular(d, base);
  assert.ok(r.flujoDeCaja.entradas.prestamoSobregiro > 0);
  cerca(r.flujoDeCaja.cajaFinal, 0, 0.01);
  assert.ok(r.balance.pasivos.sobregiro > 0);
});

test('préstamo a 5 años de 10,000: entra la caja y suma 7.4% de intereses', () => {
  const d = copia();
  const a = calcular(d, base);
  d.finance.prestamo5 = 10000;
  const b = calcular(d, base);
  cerca(b.flujoDeCaja.entradas.total - a.flujoDeCaja.entradas.total, 10000, 0.01);
  cerca(b.flujoDeCaja.salidas.interesPrestamos - a.flujoDeCaja.salidas.interesPrestamos, 740, 0.01);
});

test('pago anticipado del préstamo #1 repite el saldo que ofrece la lista (12,000)', () => {
  const d = copia();
  d.finance.pagoAnticipado = { 1: '#1 $12,000k @ 8.2%', 2: 'N/A' };
  const r = calcular(d, base);
  assert.equal(r.flujoDeCaja.salidas.prestamo10, 15900 + 12000);
  assert.equal(r.pantallas.finance.usos.pagoAnticipado.opciones[0].monto, 12000);
});

test('emisión de acciones sube el patrimonio y la caja a 25.72 por acción', () => {
  const d = copia();
  const a = calcular(d, base);
  d.finance.emisionAcciones = 1000;
  const b = calcular(d, base);
  cerca(b.flujoDeCaja.entradas.emisionAcciones, 25720, 0.01);
  cerca(b.balance.patrimonio - a.balance.patrimonio, 25720, 0.01);
  assert.equal(b.pantallas.finance.usos.accionesFinY12, 21000);
});

test('el balance cuadra con la utilidad neta y la caja (diferencia < 20 mil por redondeo de inventario)', () => {
  const r = calcular(copia(), base);
  assert.ok(Math.abs(r.balance.cuadre.activosMenosPasivosMenosPatrimonio) < 20, String(r.balance.cuadre.activosMenosPasivosMenosPatrimonio));
});

test('comprar equipo nuevo suma capacidad, desembolso de $20 por par y depreciación', () => {
  const d = copia();
  d.productionFacilities.compraNuevo.na = 500;
  const r = calcular(d, base);
  const f = r.pantallas.productionFacilities.porPlanta.na;
  assert.equal(f.capacidadSinOT, 4500);
  assert.equal(f.desembolsos.equipoNuevo, 10000);
  assert.ok(f.depreciacion.equipo > 8000);
  assert.equal(f.pctNuevo, 100);
});

test('Corporate Citizenship: ética (+400/año) sube los gastos administrativos', () => {
  const d = copia();
  const a = calcular(d, base).estadoDeResultados.total.admin;
  d.corporateCitizenship.etica = 'Yes';
  const b = calcular(d, base).estadoDeResultados.total.admin;
  cerca(b - a, 400, 0.01);
});

test('marca privada con oferta "No" sale de las proyecciones', () => {
  const d = copia();
  const a = calcular(d, base).proyecciones.netRevenues.valor;
  d.privateLabel.incorporar.na = 'No';
  const b = calcular(d, base).proyecciones.netRevenues.valor;
  cerca(a - b, 6464, 0.01);
});
