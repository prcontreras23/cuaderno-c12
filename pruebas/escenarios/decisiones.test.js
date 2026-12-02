// Esquema cerrado de `decisiones`: formas válidas, límites de las capturas, claves prohibidas y fusión segura.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { validarDecisiones, fusionar, reglaDe, errorDeValor, limitesDe, ESQUEMA, REGIONES, TECHO } from '../../src/escenarios/decisiones.js';
import { leer, base, decisiones } from '../motor/ayuda.js';
import { opcionesCompetencia, errorCompetencia, esCompetencia } from '../../sitio/nucleo/competencia.js';

const copia = () => structuredClone(decisiones);
const con = (ruta, valor) => {
  const d = copia();
  const ks = ruta.split('.');
  let x = d;
  for (const k of ks.slice(0, -1)) x = x[k];
  x[ks.at(-1)] = valor;
  return d;
};
const malo = (d, parte) => {
  const r = validarDecisiones(d);
  assert.equal(r.ok, false, `debía rechazarse: ${parte}`);
  if (parte) assert.ok(r.errores.some((e) => e.includes(parte)), `${parte} ∉ ${r.errores.join(' | ')}`);
};

test('las decisiones guardadas en BSG son válidas', () => {
  assert.deepEqual(validarDecisiones(copia()), { ok: true, errores: [] });
  assert.deepEqual(validarDecisiones({}), { ok: true, errores: [] });
});

test('claves desconocidas y tipos incorrectos se rechazan', () => {
  malo({ ...copia(), extra: 1 }, 'extra');
  malo({ compensation: { sueldo: { na: 1 } } }, 'compensation.sueldo');
  malo({ compensation: { pctBase: { na: 3, xx: 1 } } }, 'compensation.pctBase.xx');
  malo({ compensation: [] }, 'compensation');
  malo([1], 'objeto');
  malo('x', 'objeto');
  malo(con('finance.dividendo', '1'), 'finance.dividendo');
  malo(con('finance.dividendo', Number.NaN), 'finance.dividendo');
  malo(con('finance.dividendo', null), 'finance.dividendo');
  malo(con('finance.dividendo', { a: 1 }), 'finance.dividendo');
});

test('claves __proto__, prototype y constructor se rechazan a cualquier nivel (también en JSON.parse)', () => {
  malo(JSON.parse('{"__proto__":{"toString":null}}'), '__proto__');
  malo(JSON.parse('{"compensation":{"pctBase":{"__proto__":{"x":1}}}}'), '__proto__');
  malo(JSON.parse('{"celebrities":{"ofertas":{"constructor":5}}}'), 'constructor');
  malo(JSON.parse('{"celebrities":{"ganadas":[{"prototype":1}]}}'), 'prototype');
  malo(JSON.parse('{"estimados":{"opcionesAhorro":{"A":{"na":1,"constructor":{"prototype":{}}}}}}'), 'constructor');
  malo({ finance: { prototype: 1 } }, 'prototype');
});

test('profundidad acotada', () => {
  let x = { a: 1 };
  for (let i = 0; i < 50; i++) x = { a: x };
  malo(x);
});

test('fusionar no contamina Object.prototype aunque el origen traiga __proto__', () => {
  const origen = JSON.parse('{"__proto__":{"toString":null},"finance":{"__proto__":{"polluted":true},"dividendo":2},"celebrities":{"ofertas":{"__proto__":5,"Bruno Mars":10}}}');
  const r = fusionar(copia(), origen);
  assert.equal(String({}), '[object Object]');
  assert.equal({}.polluted, undefined);
  assert.equal(r.finance.dividendo, 2);
  assert.equal(r.celebrities.ofertas['Bruno Mars'], 10);
  assert.equal(Object.getPrototypeOf(r), Object.prototype);
  assert.equal(Object.hasOwn(r.celebrities.ofertas, '__proto__'), false);
});

test('fusionar solo copia propiedades propias y permitidas', () => {
  const heredado = Object.create({ finance: { dividendo: 99 } });
  const r = fusionar(copia(), heredado);
  assert.equal(r.finance.dividendo, 0, 'no recorre el prototipo');
  const r2 = fusionar(copia(), { inventada: 1, finance: { dividendo: 1, secreto: 2 }, compensation: { pctBase: { na: 5, zz: 1 } } });
  assert.equal(r2.inventada, undefined);
  assert.equal(r2.finance.secreto, undefined);
  assert.equal(r2.compensation.pctBase.zz, undefined);
  assert.equal(r2.finance.dividendo, 1);
  assert.equal(r2.compensation.pctBase.na, 5);
  assert.equal(r2.compensation.pctBase.ap, 3, 'conserva lo que el origen no trae');
});

test('límites de las capturas: emisión máx. 5,000, recompra máx. 450, negativos fuera', () => {
  assert.ok(validarDecisiones(con('finance.emisionAcciones', 5000)).ok);
  malo(con('finance.emisionAcciones', 5001), 'finance.emisionAcciones');
  assert.ok(validarDecisiones(con('finance.recompraAcciones', 450)).ok);
  malo(con('finance.recompraAcciones', 451), 'finance.recompraAcciones');
  malo(con('finance.recompraAcciones', -1), 'finance.recompraAcciones');
  malo(con('finance.dividendo', -0.5), 'finance.dividendo');
  malo(con('internetMarketing.precio.na', -1), 'internetMarketing.precio.na');
  malo(con('internetMarketing.precio.na', Infinity), 'internetMarketing.precio.na');
  malo(con('distribution.envios.na.na', -5), 'distribution.envios.na.na');
  malo(con('privateLabel.envios.na.na', -5), 'privateLabel.envios.na.na');
  malo(con('celebrities.ofertas', { 'Bruno Mars': -1 }), 'celebrities.ofertas.Bruno Mars');
});

test('listas y rangos con paso: fuera de la lista o del paso se rechazan', () => {
  malo(con('compensation.pctBase.na', 16), 'compensation.pctBase.na');
  malo(con('compensation.pctBase.na', 2.5), 'compensation.pctBase.na');
  malo(con('compensation.incentivo.na', 0.3), 'compensation.incentivo.na');
  malo(con('brandedProduction.modelos.na', 75), 'brandedProduction.modelos.na');
  malo(con('productionFacilities.opcionA.na', 'Tal vez'), 'productionFacilities.opcionA.na');
  malo(con('productionFacilities.compraNuevo.na', 1250), 'productionFacilities.compraNuevo.na');
  malo(con('productionFacilities.compraNuevo.ea', 250), 'productionFacilities.compraNuevo.ea');
  malo(con('distribution.liquidacionPct.na', 30), 'distribution.liquidacionPct.na');
  malo(con('wholesaleMarketing.entrega.na', 5), 'wholesaleMarketing.entrega.na');
  malo(con('estimados.rechazoMarca.na', 1.5), 'estimados.rechazoMarca.na');
  malo(con('estimados.credito', 'Z'), 'estimados.credito');
  malo(con('brandedProduction.pares.na', 7201), 'brandedProduction.pares.na');
  assert.ok(validarDecisiones(con('compensation.pctBase.na', -10)).ok);
  assert.ok(validarDecisiones(con('brandedProduction.pares.na', 4800)).ok);
});

test('envíos y pares a fabricar son enteros en miles: los decimales se rechazan', () => {
  malo(con('distribution.envios.na.na', 0.5), 'distribution.envios.na.na');
  malo(con('privateLabel.envios.na.na', 10.25), 'privateLabel.envios.na.na');
  malo(con('brandedProduction.pares.na', 4033.5), 'brandedProduction.pares.na');
  assert.ok(validarDecisiones(con('distribution.envios.na.na', 2421)).ok);
  assert.deepEqual(limitesDe('distribution.envios.na.ea'), { min: 0, max: 1e9, paso: 1 });
  assert.equal(limitesDe('privateLabel.envios.ap.la').paso, 1);
  assert.equal(limitesDe('brandedProduction.pares.na').paso, 1);
});

test('celebridades: nombres válidos y tope de entradas', () => {
  assert.ok(validarDecisiones(con('celebrities', { ofertas: { 'Bruno Mars': 100 }, ganadas: ['Bruno Mars'] })).ok);
  malo(con('celebrities', { ofertas: { '<script>': 1 } }), 'nombre no válido');
  malo(con('celebrities', { ganadas: [1] }), 'celebrities.ganadas');
  const muchas = Object.fromEntries(Array.from({ length: 21 }, (_, i) => [`Nombre ${i}`, 1]));
  malo(con('celebrities', { ofertas: muchas }), 'máximo');
});

// El esquema estático debe coincidir con las listas de la partida (base.listas) y con las de cada pantalla.
test('el esquema coincide con base.listas en rangos y listas (menos la competencia, que va en el cliente)', () => {
  const L = base.listas;
  const hoja = (r, esperado, dir) => {
    if (esperado.tipo === 'rango') {
      assert.equal(r.t, 'rango', dir);
      assert.deepEqual([r.min, r.max, r.paso], [esperado.min, esperado.max, esperado.paso], dir);
    } else if (esperado.tipo === 'lista') {
      assert.equal(r.t, 'lista', dir);
      assert.deepEqual(r.op, esperado.opciones, dir);
    }
  };
  const reg = (ruta, p) => reglaDe(`${ruta}.${p}`);
  for (const p of REGIONES) {
    hoja(reg('compensation.incentivo', p), L.compensation.incentivo, 'incentivo');
    hoja(reg('compensation.fringe', p), L.compensation.fringe, 'fringe');
    hoja(reg('compensation.bpTraining', p), L.compensation.bpTraining, 'bpTraining');
    hoja(reg('compensation.ratioSupervisores', p), L.compensation.ratioSupervisores, 'ratio');
    hoja(reg('brandedProduction.superiorPct', p), L.brandedProduction.superiorPct, 'superior');
    hoja(reg('brandedProduction.modelos', p), L.brandedProduction.modelos, 'modelos');
    hoja(reg('brandedProduction.styling', p), L.brandedProduction.styling, 'styling');
    hoja(reg('brandedProduction.tqm', p), L.brandedProduction.tqm, 'tqm');
    hoja(reg('productionFacilities.construccion', p), L.productionFacilities.construccion, 'construccion');
    hoja(reg('distribution.liquidacionPct', p), L.distribution.liquidacionPct, 'liquidación');
    hoja(reg('internetMarketing.buscador', p), L.internetMarketing.buscador, 'buscador');
    hoja(reg('wholesaleMarketing.publicidad', p), L.wholesaleMarketing.publicidad, 'publicidad');
    hoja(reg('wholesaleMarketing.rebate', p), L.wholesaleMarketing.rebate, 'rebate');
    hoja(reg('wholesaleMarketing.entrega', p), L.wholesaleMarketing.entrega, 'entrega');
    hoja(reg('wholesaleMarketing.apoyoMinoristas', p), L.wholesaleMarketing.apoyoMinoristas, 'apoyo');
    hoja(reg('privateLabel.superiorPct', p), L.privateLabel.superiorPct, 'pl superior');
    hoja(reg('privateLabel.styling', p), L.privateLabel.styling, 'pl styling');
  }
  for (const p of ['na', 'ap']) {
    hoja(reg('productionFacilities.compraNuevo', p), L.productionFacilities.compra[p], 'compra');
    hoja(reg('productionFacilities.venta', p), L.productionFacilities.venta[p], 'venta');
  }
  hoja(reglaDe('brandedProduction.precioEstandar'), L.brandedProduction.precioEstandar, 'precio est');
  hoja(reglaDe('brandedProduction.precioSuperior'), L.brandedProduction.precioSuperior, 'precio sup');
  hoja(reglaDe('corporateCitizenship.eficienciaEnergetica'), L.corporateCitizenship.energia, 'energía');
  hoja(reglaDe('corporateCitizenship.donacionMonto'), L.corporateCitizenship.donacion, 'donación');
  hoja(reglaDe('corporateCitizenship.donacionPct'), L.corporateCitizenship.donacionPct, 'donación %');
  assert.deepEqual([reglaDe('finance.emisionAcciones').max, reglaDe('finance.recompraAcciones').max], [L.finance.emision.max, L.finance.recompra.max]);
});

// La competencia no tiene rangos en el esquema (es público): solo un número ≥ 0. El rango exacto sale de base.listas en el cliente.
const CAMPOS_COMP = [
  ...['precio', 'buscador'].map((k) => ['internetMarketing', k]),
  ...['sq', 'modelos', 'precio', 'publicidad', 'rebate', 'entrega', 'apoyo'].map((k) => ['wholesaleMarketing', k]),
];

test('el esquema no lleva rangos de competencia: solo número no negativo con techo', () => {
  for (const [m, k] of CAMPOS_COMP) for (const p of REGIONES) {
    const r = reglaDe(`${m}.competencia.${k}.${p}`);
    assert.equal(r.t, 'num', `${m}.${k}.${p}`);
    assert.deepEqual([r.min, r.max], [0, TECHO]);
    assert.equal(errorDeValor(r, -1) === null, false);
    assert.equal(errorDeValor(r, 12345.678), null);
  }
  assert.equal(validarDecisiones(con('internetMarketing.competencia.precio.na', 1)).ok, true);
  malo(con('internetMarketing.competencia.precio.na', -1), 'internetMarketing.competencia.precio.na');
});

test('el cliente aplica los rangos de competencia de base.listas: opciones exactas y fuera de rango rechazado', () => {
  const L = base.listas;
  for (const [m, k] of CAMPOS_COMP) for (const p of REGIONES) {
    const ruta = `${m}.competencia.${k}.${p}`;
    const r = L[m].competencia[k][p];
    assert.equal(r.tipo, 'rango', ruta);
    assert.ok(esCompetencia(ruta), ruta);
    const ops = opcionesCompetencia(ruta, base);
    assert.equal(ops.length, Math.round((r.max - r.min) / r.paso) + 1, `${ruta}: cantidad de opciones`);
    assert.ok(Math.abs(Number(ops[0]) - r.min) < 1e-9 && Math.abs(Number(ops.at(-1)) - r.max) < 1e-9, `${ruta}: extremos`);
    for (const o of ops) assert.equal(errorCompetencia(ruta, Number(o), base), null, `${ruta}: opción ${o}`);
    assert.notEqual(errorCompetencia(ruta, r.min - r.paso, base), null, `${ruta}: bajo el mínimo`);
    assert.notEqual(errorCompetencia(ruta, r.max + r.paso, base), null, `${ruta}: sobre el máximo`);
    assert.notEqual(errorCompetencia(ruta, r.min + r.paso / 2, base), null, `${ruta}: fuera del paso`);
    assert.notEqual(errorCompetencia(ruta, Number.NaN, base), null, `${ruta}: no numérico`);
  }
  assert.equal(opcionesCompetencia('finance.dividendo', base), undefined);
  assert.equal(errorCompetencia('finance.dividendo', -5, base), null, 'otras casillas no se tocan aquí');
});

test('toda opción que ofrece una pantalla es aceptada por el esquema (y las casillas de texto tienen límites)', async () => {
  const { IDS, cargar } = await import('../pantallas/comparar.js');
  for (const id of IDS) {
    const { modelo } = await cargar(id);
    for (const t of modelo.tablas) for (const f of t.filas) for (const c of f.celdas) for (const p of c.partes) {
      if (p.tipo === 'in') {
        const lim = limitesDe(p.ruta);
        assert.ok(lim && lim.min >= 0 && Number.isFinite(lim.max), `${id} ${p.ruta}: la casilla de texto no tiene mínimo y máximo`);
      }
      if (p.tipo === 'sel' && p.ruta && !p.dis) {
        const r = reglaDe(p.ruta);
        assert.ok(r, `${id} ${p.ruta}: sin regla`);
        for (const o of p.opciones) {
          const txt = String(o).trim();
          const v = /^[+-]?[\d,]*\.?\d+%?$/.test(txt) ? Number(txt.replace(/[%,+]/g, '')) : txt;
          assert.equal(errorDeValor(r, v), null, `${id} ${p.ruta}: opción «${o}»`);
        }
      }
    }
  }
});

test('el esquema es cerrado: cada nodo objeto solo admite sus hijos', () => {
  assert.equal(ESQUEMA.k, 'obj');
  assert.equal(reglaDe('__proto__.x'), null);
  assert.equal(reglaDe('finance.constructor'), null);
  assert.equal(reglaDe('inventada.na'), null);
});
