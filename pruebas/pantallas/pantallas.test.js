// Cada pantalla contra su captura (datos/y12/crudo/dec-*.txt): etiquetas, casillas, opciones y valores iniciales.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IDS, cargar, compararPantalla, capturaDe, norm } from './comparar.js';
import { celdasCrudas, esValor, leerCaptura } from '../../herramientas/generar-layouts.mjs';
import { DIFERENCIAS_CONOCIDAS, CAPAS } from './diferencias-conocidas.js';

// Celebrities: la captura cuenta 4 casillas de texto, pero una está fuera de las tablas y el extractor no la describió.
const CASILLAS_PENDIENTES = { celebrities: { inp: 1 } };
// Diferencias del motor ya conocidas: lista exacta, con su causa, en ./diferencias-conocidas.js.
// Se compara cifra por cifra: lo que no esté en la lista falla, y lo que esté en la lista y ya no ocurra también.

const cifras = (s) => String(s).match(/-?[\d,]*\.\d+|-?[\d,]+/g) || [];
const numeros = (s) => cifras(s).map((x) => Number(x.replace(/,/g, '')));
/** Mayor diferencia entre las cifras de dos textos, en unidades del último dígito que muestra la captura (1,234 → 1; 5.00 → 0.01; 6.0% → 0.1). */
function unidadesDeDiferencia(motor, captura) {
  const [a, b, textos] = [numeros(motor), numeros(captura), cifras(captura)];
  assert.equal(a.length, b.length, `distinto número de cifras: «${motor}» y «${captura}»`);
  return Math.max(0, ...a.map((x, i) => Math.round(Math.abs(x - b[i]) / 10 ** -(textos[i].split('.')[1]?.length ?? 0))));
}

for (const id of IDS) {
  test(`${id}: todas las casillas y cifras tienen enlace`, async () => {
    const r = await compararPantalla(id);
    assert.deepEqual(r.faltantes, []);
  });

  test(`${id}: número y tipo de casillas igual a los COUNTS de la captura`, async () => {
    const r = await compararPantalla(id);
    const pend = CASILLAS_PENDIENTES[id] || {};
    assert.equal(r.sel, r.conteos.sel - (pend.sel || 0), 'listas desplegables');
    assert.equal(r.inp, r.conteos.inp - (pend.inp || 0), 'casillas de texto');
  });

  test(`${id}: etiquetas, opciones, deshabilitadas y valores iniciales de las casillas`, async () => {
    const { layout, modelo } = await cargar(id);
    // Etiquetas: cada celda de texto de la captura aparece, en orden, en la fila correspondiente del modelo.
    const cap = leerCaptura(capturaDe(id));
    cap.tablas.forEach((t, ti) => {
      assert.equal(modelo.tablas[ti].titulo, t.titulo);
      assert.equal(modelo.tablas[ti].filas.length, t.crudo.length, `filas de «${t.titulo}»`);
      t.crudo.forEach((linea, ri) => {
        const etiquetasCaptura = celdasCrudas(linea).map((c) => c.texto)
          .filter((x) => x && !/\[(sel|in|btn)/.test(x) && !esValor(x) && !/= ?[\d$]/.test(x) && !/^[a-zA-Z]+ Company$|^\[unsigned\]$|^(No|Yes|Low|NOW|Year \d+)$|^\d+% \d+%$|^\$ [\d.]+ per pair$|\$25\.72|interest\)|dividend was|default risk ratio|\$[\d,.]+$/.test(x));
        const celdasModelo = modelo.tablas[ti].filas[ri].celdas;
        const textos = celdasModelo.map((c) => norm(c.partes.map((p) => (p.tipo === 'texto' ? p.t : '')).join('')));
        for (const e of etiquetasCaptura) {
          assert.ok(textos.some((x) => x === norm(e) || x.startsWith(norm(e)) || norm(e).startsWith(x)), `${id} ${ti}.${ri}: falta la etiqueta «${e}»`);
        }
      });
    });
    // Casillas: opciones exactas, deshabilitadas y valor inicial
    modelo.tablas.forEach((t, ti) => t.filas.forEach((f, ri) => f.celdas.forEach((c) => c.partes.forEach((p) => {
      if (p.tipo !== 'sel' && p.tipo !== 'in') return;
      const dir = `${id} ${ti}.${ri} ${p.ruta}`;
      assert.ok(p.ruta, `${dir}: casilla sin ruta`);
      assert.equal(norm(p.valor), norm(p.esperado), `${dir}: valor inicial`);
      if (p.tipo === 'sel') {
        assert.deepEqual(p.opciones.map(norm), layout.listas[p.lista].map(norm), `${dir}: opciones de la lista ${p.lista}`);
        assert.ok(p.opciones.map(norm).includes(norm(p.esperado)), `${dir}: el valor inicial no está en las opciones`);
      }
    }))));
    // Deshabilitadas: las que la captura marca `dis`
    const disCaptura = (capturaDe(id).match(/\[(sel|in)[^\]]*\sdis\]/g) || []).length;
    let disModelo = 0;
    modelo.tablas.forEach((t) => t.filas.forEach((f) => f.celdas.forEach((c) => c.partes.forEach((p) => { if ((p.tipo === 'sel' || p.tipo === 'in') && p.dis) disModelo++; }))));
    assert.equal(disModelo, disCaptura, 'casillas deshabilitadas');
  });

  test(`${id}: las cifras calculadas coinciden con la captura salvo la lista exacta de diferencias conocidas`, async () => {
    const r = await compararPantalla(id);
    const conocidas = DIFERENCIAS_CONOCIDAS.filter((d) => d.pantalla === id);
    const clave = (d) => `${d.fila}#${d.n}`;
    const porClave = new Map(conocidas.map((d) => [clave(d), d]));
    assert.equal(porClave.size, conocidas.length, 'entradas repetidas en la lista de conocidas');
    const vistas = new Set();
    for (const d of r.detalle) {
      const k = clave(d);
      const c = porClave.get(k);
      assert.ok(c, `diferencia NO conocida en ${id} ${d.fila} (cifra ${d.n}): motor «${d.motor}» ≠ captura «${d.captura}»`);
      assert.equal(d.motor, c.motor, `${id} ${k}: el motor ahora muestra otra cosa`);
      assert.equal(d.captura, c.captura, `${id} ${k}: la captura cambió`);
      vistas.add(k);
      // tolerancia por campo: en unidades del último dígito que muestra la pantalla
      const mayor = unidadesDeDiferencia(d.motor, d.captura);
      assert.ok(mayor <= c.tol, `${id} ${k}: diferencia de ${mayor} unidades, la tolerancia declarada es ${c.tol}`);
      if (!c.pendiente) assert.ok(c.tol <= CAPAS[c.tipo], `${id} ${k}: tolerancia ${c.tol} sobre el tope ${CAPAS[c.tipo]} de las cifras «${c.tipo}»`);
      assert.ok(c.causa && c.causa.length > 15, `${id} ${k}: falta la causa`);
    }
    for (const c of conocidas) assert.ok(vistas.has(clave(c)), `${id} ${clave(c)} está en la lista de conocidas pero ya no difiere: quítela de diferencias-conocidas.js`);
  });
}

test('la lista de diferencias conocidas es la de las 10 pantallas y su total no crece sin que alguien la edite', async () => {
  let n = 0;
  for (const id of IDS) n += (await compararPantalla(id)).detalle.length;
  assert.equal(n, DIFERENCIAS_CONOCIDAS.length);
});

test('el panel inicial coincide con la captura, cifra por cifra, salvo diferencias declaradas con su causa', async () => {
  const { resultado, } = await cargar('compensation');
  const { redondear } = await import('../../sitio/nucleo/formato.js');
  const p = resultado.proyecciones;
  // [lo que muestra el panel, lo que muestra BSG, diferencia máxima en unidades del último dígito mostrado, causa]
  const cifrasPanel = {
    'Net Revenues': [redondear(p.netRevenues.valor, 0), 467396, 0, null],
    'ROE': [redondear(p.roe.valor, 1), 16.8, 0, null],
    'EPS': [redondear(p.eps.valor, 2), 2.34, 1, 'utilidad neta ≈9 mil más alta que la de BSG (46,893): 2.3451 frente a 2.3447'],
    'Net Profit': [redondear(p.netProfit.valor, 0), 46893, 9, 'costo de ventas ≈14 mil por debajo de BSG (costo promedio por par ≈0.006% más bajo)'],
    'Ending Cash': [redondear(p.endingCash.valor, 0), 106975, 3, 'arrastra la utilidad (+9) y los redondeos de caja'],
  };
  const pasos = { 'Net Revenues': 1, ROE: 0.1, EPS: 0.01, 'Net Profit': 1, 'Ending Cash': 1 };
  for (const [nombre, [motor, bsg, tol, causa]] of Object.entries(cifrasPanel)) {
    const unidades = Math.round(Math.abs(motor - bsg) / pasos[nombre]);
    assert.ok(unidades <= tol, `${nombre}: motor ${motor}, BSG ${bsg}, ${unidades} unidades (tolerancia ${tol})`);
    if (tol > 0) assert.ok(causa, `${nombre}: falta la causa`);
    if (tol > 0) assert.equal(unidades, tol, `${nombre}: la diferencia declarada (${tol}) ya no ocurre: ajuste la lista`);
  }
});
