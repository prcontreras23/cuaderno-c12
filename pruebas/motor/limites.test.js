// El motor no devuelve Infinity ni NaN con entradas extremas (precio en cero incluido): avisa y sigue.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { base, decisiones } from './ayuda.js';
import { calcular } from '../../src/motor/index.js';

const copia = () => structuredClone(decisiones);
const REG = ['na', 'ea', 'ap', 'la'];
function noFinitos(x, ruta = '', salida = []) {
  if (typeof x === 'number') { if (!Number.isFinite(x)) salida.push(`${ruta} = ${x}`); }
  else if (Array.isArray(x)) x.forEach((v, i) => noFinitos(v, `${ruta}[${i}]`, salida));
  else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) noFinitos(v, ruta ? `${ruta}.${k}` : k, salida);
  return salida;
}
const poner = (d, ruta, v) => { const ks = ruta.split('.'); let x = d; for (const k of ks.slice(0, -1)) x = x[k]; x[ks.at(-1)] = v; };
const porRegion = (d, ruta, v) => REG.forEach((r) => poner(d, `${ruta}.${r}`, v));

const CASOS = {
  'precio de mayoreo en 0': (d) => porRegion(d, 'wholesaleMarketing.precio', 0),
  'precio de internet en 0': (d) => porRegion(d, 'internetMarketing.precio', 0),
  'todos los precios en 0': (d) => { porRegion(d, 'wholesaleMarketing.precio', 0); porRegion(d, 'internetMarketing.precio', 0); porRegion(d, 'privateLabel.precioOferta', 0); },
  'precio de mayoreo en 0 solo en N.A.': (d) => poner(d, 'wholesaleMarketing.precio.na', 0),
  'precio de oferta de marca privada en 0': (d) => porRegion(d, 'privateLabel.precioOferta', 0),
  'sin producción': (d) => porRegion(d, 'brandedProduction.pares', 0),
  'sin envíos': (d) => { for (const p of REG) for (const w of REG) { d.distribution.envios[p][w] = 0; d.privateLabel.envios[p][w] = 0; } },
  'sin producción ni envíos ni marca privada': (d) => { porRegion(d, 'brandedProduction.pares', 0); for (const p of REG) for (const w of REG) { d.distribution.envios[p][w] = 0; d.privateLabel.envios[p][w] = 0; } },
  'vender todo el equipo': (d) => { d.productionFacilities.venta.na = 4000; d.productionFacilities.venta.ap = 4000; },
  'vender más equipo del que hay': (d) => { d.productionFacilities.venta.na = 9000; },
  'comprar más equipo que el espacio': (d) => { d.productionFacilities.compraNuevo.na = 9000; },
  'sin tiendas, sin demanda y sin inventario requerido': (d) => { for (const k of ['tiendas', 'demandaMayoreo', 'inventarioRequerido', 'paresInternet']) porRegion(d, `estimados.${k}`, 0); },
  'rechazo de 100 %': (d) => { porRegion(d, 'estimados.rechazoMarca', 1); porRegion(d, 'estimados.rechazoPL', 1); },
  'productividad en 0': (d) => porRegion(d, 'estimados.productividad', 0),
  'valores enormes': (d) => { porRegion(d, 'brandedProduction.pares', 1e9); porRegion(d, 'wholesaleMarketing.precio', 1e9); porRegion(d, 'internetMarketing.precio', 1e9); d.finance.dividendo = 1e9; },
  'valores negativos': (d) => { porRegion(d, 'wholesaleMarketing.precio', -5); porRegion(d, 'internetMarketing.precio', -5); porRegion(d, 'brandedProduction.pares', -100); d.finance.dividendo = -3; },
  'texto, null y NaN en las casillas': (d) => { porRegion(d, 'wholesaleMarketing.precio', 'caro'); porRegion(d, 'internetMarketing.precio', null); porRegion(d, 'brandedProduction.pares', Number.NaN); d.finance.dividendo = Infinity; },
  'sin acciones': (d) => { d.finance.recompraAcciones = 450; d.finance.emisionAcciones = 0; },
  'liquidar todo el inventario': (d) => porRegion(d, 'distribution.liquidacionPct', 100),
  'préstamos y recompra extremos': (d) => { d.finance.prestamo1 = 1e9; d.finance.prestamo5 = 1e9; d.finance.prestamo10 = 1e9; d.finance.recompraAcciones = 450; },
};

for (const [nombre, fn] of Object.entries(CASOS)) {
  test(`sin Infinity ni NaN: ${nombre}`, () => {
    const d = copia();
    fn(d);
    const r = calcular(d, base);
    assert.deepEqual(noFinitos(r), []);
  });
}

test('precio en 0: avisa en vez de devolver Infinity', () => {
  const d = copia();
  d.wholesaleMarketing.precio.na = 0;
  const r = calcular(d, base);
  assert.deepEqual(noFinitos(r), []);
  assert.ok(r.avisos.some((a) => /precio/i.test(a) && /\bna\b/.test(a)), r.avisos.join(' | '));
});

test('equipo vendido más allá del instalado: la capacidad no baja de 0', () => {
  const d = copia();
  d.productionFacilities.venta.na = 9000;
  const r = calcular(d, base);
  assert.equal(r.pantallas.productionFacilities.porPlanta.na.capacidadSinOT, 0);
  assert.ok(r.avisos.some((a) => /Facilities na/.test(a)));
});
