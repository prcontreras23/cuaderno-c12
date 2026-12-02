// Diálogos de escenarios: abrir, guardar, duplicar, comparar y conflicto 409.
import { listar, leer, guardar, duplicar, borrar, comparar, fusionar, ErrorApi } from '../escenarios/index.js';
import { calcular } from '../motor/index.js';
import { n0, n1, n2, usd, pct } from './formato.js';

const el = (tag, clase, texto) => {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
};

/** Muestra un diálogo y devuelve el valor del botón pulsado (null si se cierra con Esc). */
export function dialogo({ titulo, cuerpo, botones }) {
  const d = document.getElementById('dialogo');
  return new Promise((resolver) => {
    d.replaceChildren(el('h2', '', titulo));
    if (cuerpo) d.append(cuerpo);
    const acc = el('div', 'acciones');
    for (const b of botones) {
      const x = el('button', b.clase || '', b.texto);
      x.type = 'button';
      x.addEventListener('click', () => { d.__valor = b.valor; d.close(); });
      acc.append(x);
    }
    d.append(acc);
    d.__valor = null;
    d.addEventListener('close', () => resolver(d.__valor), { once: true });
    d.showModal();
  });
}

const fecha = (iso) => {
  const f = new Date(iso);
  return Number.isNaN(f.getTime()) ? '' : f.toLocaleString('es-DO', { dateStyle: 'short', timeStyle: 'short', hour12: false, timeZone: 'America/Santo_Domingo' });
};

function guardarAutor(a) { try { localStorage.setItem('bsg_autor', a); } catch { /* sin almacenamiento */ } }
export function autorGuardado() { try { return localStorage.getItem('bsg_autor') || ''; } catch { return ''; } }

/** Pide nombre y autor. Devuelve {nombre, autor} o null. */
export async function pedirNombreYAutor({ nombre = '', autor = autorGuardado(), titulo = 'Guardar escenario', texto }) {
  const f = el('div');
  if (texto) f.append(el('p', '', texto));
  const ln = el('label', '', 'Nombre del escenario (máximo 80 caracteres)'); ln.htmlFor = 'esc-nombre';
  const inN = el('input'); inN.type = 'text'; inN.id = 'esc-nombre'; inN.maxLength = 80; inN.value = nombre;
  const la = el('label', '', 'Autor (su nombre, máximo 60 caracteres)'); la.htmlFor = 'esc-autor';
  const inA = el('input'); inA.type = 'text'; inA.id = 'esc-autor'; inA.maxLength = 60; inA.value = autor;
  const err = el('p', 'error');
  f.append(ln, inN, la, inA, err);
  for (;;) {
    const r = await dialogo({ titulo, cuerpo: f, botones: [{ texto: 'Cancelar', valor: false }, { texto: 'Guardar', clase: 'primario', valor: true }] });
    if (!r) return null;
    if (!inN.value.trim() || !inA.value.trim()) { err.textContent = 'El nombre y el autor son obligatorios.'; continue; }
    guardarAutor(inA.value.trim());
    return { nombre: inN.value.trim(), autor: inA.value.trim() };
  }
}

function tablaEscenarios(lista, alElegir) {
  const t = el('table');
  const cab = el('tr');
  for (const h of ['Nombre', 'Autor', 'Última vez']) cab.append(el('th', '', h));
  t.append(cab);
  for (const e of lista) {
    const tr = el('tr', 'fila-abrir');
    tr.tabIndex = 0;
    tr.append(el('td', '', e.nombre), el('td', '', e.autor), el('td', '', fecha(e.actualizado)));
    const elegir = () => alElegir(e);
    tr.addEventListener('click', elegir);
    tr.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') elegir(); });
    t.append(tr);
  }
  return t;
}

/** Abre el selector de un escenario existente. Devuelve el escenario completo o null. */
export async function elegirEscenario(titulo = 'Abrir escenario') {
  const lista = await listar();
  if (!lista.length) { await dialogo({ titulo, cuerpo: el('p', '', 'Todavía no hay escenarios guardados.'), botones: [{ texto: 'Cerrar', valor: null }] }); return null; }
  const d = document.getElementById('dialogo');
  const cuerpo = el('div');
  cuerpo.append(el('p', '', 'Haga clic en un escenario para elegirlo.'), tablaEscenarios(lista, (e) => { d.__valor = e; d.close(); }));
  const r = await dialogo({ titulo, cuerpo, botones: [{ texto: 'Cancelar', valor: null }] });
  return r ? leer(r.id) : null;
}

export async function borrarEscenarioActual(esc) {
  const ok = await dialogo({
    titulo: 'Borrar escenario',
    cuerpo: el('p', '', `Se borrará «${esc.nombre}» de ${esc.autor} para todo el equipo. No se puede deshacer.`),
    botones: [{ texto: 'Cancelar', valor: false }, { texto: 'Borrar', clase: 'peligro', valor: true }],
  });
  if (ok) await borrar(esc.id);
  return !!ok;
}

/** Guarda con manejo del conflicto 409. Devuelve el escenario guardado o null. */
export async function guardarConConflicto(carga, { alCargarActual }) {
  try {
    return await guardar(carga);
  } catch (e) {
    if (!(e instanceof ErrorApi) || e.estado !== 409 || !e.actual) throw e;
    const a = e.actual;
    const r = await dialogo({
      titulo: 'Otra persona guardó este escenario',
      cuerpo: el('p', '', `«${a.nombre}» se guardó el ${fecha(a.actualizado)} por ${a.autor}, después de que usted lo abrió. ¿Qué desea hacer?`),
      botones: [
        { texto: 'Cancelar', valor: 'cancelar' },
        { texto: 'Cargar el de ellos', valor: 'cargar' },
        { texto: 'Sobrescribir con el mío', clase: 'peligro', valor: 'forzar' },
      ],
    });
    if (r === 'forzar') return guardar({ ...carga, forzar: true });
    if (r === 'cargar') { alCargarActual(a); }
    return null;
  }
}

export async function duplicarEscenario(esc) {
  const datos = await pedirNombreYAutor({ titulo: 'Duplicar escenario', nombre: `${esc.nombre} (copia)`, texto: 'Se crea una copia con su nombre como autor.' });
  if (!datos) return null;
  return duplicar(esc.id, datos);
}

/* ---------- Comparar ---------- */
function resumenPanel(decisiones, base, guardadas) {
  // Se fusiona sobre lo guardado en BSG con el esquema compartido: solo entran casillas propias y permitidas.
  const p = calcular(fusionar(structuredClone(guardadas), decisiones), base).proyecciones;
  return [
    ['EPS', usd(p.eps.valor, 2)], ['ROE', pct(p.roe.valor)], ['Net Revenues ($000s)', usd(p.netRevenues.valor)],
    ['Net Profit ($000s)', usd(p.netProfit.valor)], ['Ending Cash ($000s)', usd(p.endingCash.valor)],
  ];
}

const txt = (v) => (v === undefined ? '—' : typeof v === 'number' ? (Number.isInteger(v) ? n0(v) : String(v)) : String(v));

export async function compararEscenarios({ base, guardadas, actual }) {
  const lista = await listar();
  const opciones = [
    { clave: 'bsg', nombre: 'Decisiones guardadas en BSG (1 dic 2026)', cargar: async () => ({ nombre: 'BSG guardadas', autor: '', decisiones: guardadas }) },
    { clave: 'actual', nombre: 'Lo que tengo en pantalla ahora', cargar: async () => ({ nombre: 'En pantalla', autor: '', decisiones: actual }) },
    ...lista.map((e) => ({ clave: e.id, nombre: `${e.nombre} — ${e.autor}`, cargar: () => leer(e.id) })),
  ];
  const cuerpo = el('div');
  const sa = el('select'), sb = el('select');
  for (const [s, i] of [[sa, 0], [sb, 1]]) {
    for (const o of opciones) { const op = el('option', '', o.nombre); op.value = o.clave; s.append(op); }
    s.selectedIndex = Math.min(i, opciones.length - 1);
  }
  const la = el('label', '', 'Escenario A'), lb = el('label', '', 'Escenario B');
  const salida = el('div');
  cuerpo.append(la, sa, lb, sb, salida);

  const pintar = async () => {
    salida.replaceChildren(el('p', '', 'Calculando…'));
    const oa = opciones.find((o) => o.clave === sa.value), ob = opciones.find((o) => o.clave === sb.value);
    const [A, B] = await Promise.all([oa.cargar(), ob.cargar()]);
    const frag = el('div');
    const pa = resumenPanel(A.decisiones, base, guardadas), pb = resumenPanel(B.decisiones, base, guardadas);
    const t1 = el('table');
    const h1 = el('tr');
    for (const h of ['Proyección', oa.nombre, ob.nombre]) h1.append(el('th', '', h));
    t1.append(h1);
    pa.forEach(([n, va], i) => { const tr = el('tr'); tr.append(el('td', '', n), el('td', 'num', va), el('td', 'num', pb[i][1])); t1.append(tr); });
    const difs = comparar(A, B);
    frag.append(el('h2', '', 'Resultados'), t1, el('h2', '', `Casillas distintas (${difs.length})`));
    if (!difs.length) frag.append(el('p', '', 'Los dos escenarios tienen las mismas decisiones.'));
    else {
      const t2 = el('table');
      const h2 = el('tr');
      for (const h of ['Casilla', 'A', 'B']) h2.append(el('th', '', h));
      t2.append(h2);
      for (const d of difs) { const tr = el('tr'); tr.append(el('td', '', d.casilla), el('td', 'num', txt(d.a)), el('td', 'num', txt(d.b))); t2.append(tr); }
      frag.append(t2);
    }
    salida.replaceChildren(frag);
  };
  sa.addEventListener('change', pintar);
  sb.addEventListener('change', pintar);
  const abrir = dialogo({ titulo: 'Comparar escenarios', cuerpo, botones: [{ texto: 'Cerrar', valor: null }] });
  pintar();
  await abrir;
}
