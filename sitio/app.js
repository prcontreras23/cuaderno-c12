// Práctica BSG — Año 12: arranque, panel de proyecciones, navegación y escenarios.
import { calcular } from './motor/index.js';
import { entrar, salir, ErrorApi, fusionar } from './escenarios/index.js';
import { PANTALLAS, cargarPantalla } from './pantallas/index.js';
import { construirModelo } from './nucleo/modelo.js';
import { dibujar, actualizar } from './nucleo/render.js';
import { errorCompetencia } from './nucleo/competencia.js';
import { escribir, usd, pct, n0, mas } from './nucleo/formato.js';
import {
  dialogo, pedirNombreYAutor, elegirEscenario, guardarConConflicto, duplicarEscenario, compararEscenarios, borrarEscenarioActual,
} from './nucleo/escenarios-ui.js';

const $ = (id) => document.getElementById(id);
const el = (tag, clase, texto) => { const e = document.createElement(tag); if (clase) e.className = clase; if (texto !== undefined) e.textContent = texto; return e; };

const estado = {
  base: null,
  guardadas: null,
  dec: null,
  res: null,
  pantalla: PANTALLAS[0].id,
  esc: null, // { id, nombre, autor, actualizado, version }
  sucio: false,
  ayuda: {},
  contenido: null, // { id, layout, enlaces }
};

/* ---------- datos ---------- */
const copia = (x) => structuredClone(x);

async function pedirDatos() {
  const s = await fetch('/api/datos/sesion', { credentials: 'same-origin' });
  if (!s.ok || !(await s.json()).activa) return null;
  const r = await fetch('/api/datos/y12', { credentials: 'same-origin' });
  if (r.status === 401) return null;
  if (!r.ok) throw new Error('No se pudieron cargar los datos de la partida.');
  return r.json();
}

async function cargarAyuda() {
  try { estado.ayuda = await (await fetch('ayuda/es.json')).json(); } catch { estado.ayuda = {}; }
}

/* ---------- panel ---------- */
function celdaProy(nombre, cifra, detalle, estimado) {
  const c = el('div', 'proy-celda');
  const f = el('div', 'cifra', cifra);
  if (estimado) f.append(el('span', 'marca-est', '*'));
  c.append(el('div', 'nombre', nombre), f, el('div', 'detalle', detalle));
  return c;
}

function pintarPanel() {
  const p = estado.res.proyecciones;
  const cambio = (x) => mas(pct(x));
  const celdas = [
    celdaProy('EPS', usd(p.eps.valor, 2), `(Expectation = ${usd(p.eps.expectativa, 2)})`),
    celdaProy('ROE', pct(p.roe.valor), `(Expectation = ${pct(p.roe.expectativa)})`),
    celdaProy('Credit Rating', String(p.creditRating.valor), `(Expectation = ${p.creditRating.expectativa})`, p.creditRating.estimado),
    celdaProy('Image Rating', String(p.imageRating.valor), `(Expectation = ${p.imageRating.expectativa})`, p.imageRating.estimado),
    celdaProy('Net Revenues($000s)', usd(p.netRevenues.valor), `(Change from Year 11: ${cambio(p.netRevenues.cambioPct)})`),
    celdaProy('Net Profit($000s)', usd(p.netProfit.valor), `(${cambio(p.netProfit.cambioPct)})`),
    celdaProy('Ending Cash($000s)', usd(p.endingCash.valor), `(${p.endingCash.cambioAbs >= 0 ? '+' : ''}${n0(p.endingCash.cambioAbs)})`),
  ];
  $('proy-celdas').replaceChildren(...celdas);
}

/* ---------- ayuda de casillas ---------- */
function claveAyuda(ruta) {
  const ayuda = estado.ayuda;
  const partes = String(ruta).split('.');
  while (partes.length) {
    const k = partes.join('.');
    if (ayuda[k]) return k;
    partes.pop();
  }
  return null;
}

function mostrarAyuda(ruta) {
  const caja = $('ayuda-casilla');
  const a = estado.ayuda[claveAyuda(ruta)];
  if (!a) { caja.replaceChildren(el('div', 'ayuda-vacia', 'No hay ayuda escrita para esta casilla.')); return; }
  const dl = el('dl');
  for (const [t, k] of [['Qué es', 'que'], ['Unidad', 'unidad'], ['Si sube', 'sube'], ['Si baja', 'baja']]) {
    if (!a[k]) continue;
    dl.append(el('dt', '', t), el('dd', '', a[k]));
  }
  caja.replaceChildren(el('h2', '', a.titulo || ''), dl);
}

/* ---------- pantallas ---------- */
const callbacks = { alCambiar: cambiarCasilla, alEnfocar: mostrarAyuda, alRechazar: (m) => aviso(m) };

function modeloActual() {
  const { layout, enlaces } = estado.contenido;
  return construirModelo(layout, enlaces, { r: estado.res, d: estado.dec, b: estado.base });
}

function pintarAvisos() {
  const caja = $('avisos');
  const propios = estado.res.pantallas[estado.pantalla]?.avisos || [];
  const globales = estado.res.avisos || [];
  const lista = [...new Set([...propios, ...globales])];
  if (!lista.length) { caja.hidden = true; return; }
  const ul = el('ul');
  for (const a of lista) ul.append(el('li', '', typeof a === 'string' ? a : a.texto || JSON.stringify(a)));
  caja.replaceChildren(el('strong', '', 'Avisos del cálculo'), ul);
  caja.hidden = false;
}

async function mostrarPantalla(id) {
  estado.pantalla = id;
  for (const b of $('lateral').children) {
    if (b.dataset.id === id) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  $('titulo-pantalla').textContent = PANTALLAS.find((p) => p.id === id).titulo;
  const contenido = await cargarPantalla(id);
  if (estado.pantalla !== id) return;
  estado.contenido = { id, ...contenido };
  dibujar($('pantalla'), modeloActual(), callbacks);
  pintarAvisos();
  window.scrollTo({ top: 0 });
}

function recalcular() {
  estado.res = calcular(copia(estado.dec), estado.base);
  pintarPanel();
  if (estado.contenido) { actualizar($('pantalla'), modeloActual()); pintarAvisos(); }
}

function cambiarCasilla(ruta, valor) {
  const e = errorCompetencia(ruta, valor, estado.base);
  if (e) { aviso(e); if (estado.contenido) actualizar($('pantalla'), modeloActual()); return; }
  escribir(estado.dec, ruta, valor);
  marcarSucio(true);
  recalcular();
}

function marcarSucio(s) {
  estado.sucio = s;
  pintarEscenario();
}

function pintarEscenario() {
  const e = $('escenario-actual');
  e.textContent = estado.esc ? `${estado.esc.nombre} — ${estado.esc.autor}` : 'Sin guardar';
  e.classList.toggle('sucio', estado.sucio);
  e.title = estado.sucio ? 'Tiene cambios sin guardar' : '';
}

function aviso(texto) {
  const m = el('div', 'mensaje-estado', texto);
  m.setAttribute('role', 'status');
  document.body.append(m);
  setTimeout(() => m.remove(), 3500);
}

/* ---------- escenarios ---------- */
function cargarDecisiones(dec, esc) {
  estado.dec = fusionar(copia(estado.guardadas), dec);
  estado.esc = esc ? { id: esc.id, nombre: esc.nombre, autor: esc.autor, actualizado: esc.actualizado, version: esc.version } : null;
  estado.sucio = false;
  recalcular();
  pintarEscenario();
}

async function accion(nombre) {
  try {
    if (nombre === 'abrir') {
      if (estado.sucio && !(await confirmarDescartar())) return;
      const e = await elegirEscenario();
      if (e) { cargarDecisiones(e.decisiones, e); aviso(`Abierto: ${e.nombre}`); }
    } else if (nombre === 'guardar' || nombre === 'guardar-como') {
      let { id, nombre: nom, autor, version } = estado.esc || {};
      if (!id || nombre === 'guardar-como') {
        const d = await pedirNombreYAutor({ nombre: nombre === 'guardar-como' ? '' : '', texto: 'El escenario queda visible para todo el equipo.' });
        if (!d) return;
        ({ nombre: nom, autor } = d);
        id = undefined; version = undefined;
      }
      const e = await guardarConConflicto(
        { id, nombre: nom, autor, decisiones: copia(estado.dec), version },
        { alCargarActual: (a) => { cargarDecisiones(a.decisiones, a); aviso('Se cargó la versión guardada por la otra persona.'); } },
      );
      if (e) {
        estado.esc = { id: e.id, nombre: e.nombre, autor: e.autor, actualizado: e.actualizado, version: e.version };
        marcarSucio(false);
        aviso('Escenario guardado.');
      }
    } else if (nombre === 'duplicar') {
      if (!estado.esc) { aviso('Primero guarde el escenario para poder duplicarlo.'); return; }
      const c = await duplicarEscenario(estado.esc);
      if (c) { cargarDecisiones(c.decisiones, c); aviso(`Copia creada: ${c.nombre}`); }
    } else if (nombre === 'comparar') {
      await compararEscenarios({ base: estado.base, guardadas: estado.guardadas, actual: copia(estado.dec) });
    } else if (nombre === 'restablecer') {
      if (estado.sucio && !(await confirmarDescartar())) return;
      cargarDecisiones({}, null);
      aviso('Decisiones restablecidas a lo guardado en BSG.');
    } else if (nombre === 'ayuda') {
      mostrarAyudaGeneral();
    } else if (nombre === 'salir') {
      await salir().catch(() => {});
      location.reload();
    } else if (nombre === 'borrar' && estado.esc) {
      if (await borrarEscenarioActual(estado.esc)) { estado.esc = null; pintarEscenario(); }
    }
  } catch (e) {
    if (e instanceof ErrorApi && e.estado === 401) { aviso('La sesión venció. Entre de nuevo.'); setTimeout(() => location.reload(), 1200); return; }
    aviso(e.message || 'Ocurrió un error.');
  }
}

async function confirmarDescartar() {
  return dialogo({
    titulo: 'Cambios sin guardar',
    cuerpo: el('p', '', 'Tiene cambios sin guardar en este escenario. Si continúa, se pierden.'),
    botones: [{ texto: 'Cancelar', valor: false }, { texto: 'Descartar cambios', clase: 'peligro', valor: true }],
  });
}

function mostrarAyudaGeneral() {
  const c = el('div', 'ayuda-general');
  for (const t of estado.ayuda._general || []) c.append(el('p', '', t));
  c.append(el('h3', '', 'Pantallas'));
  for (const p of PANTALLAS) {
    c.append(el('h3', '', p.titulo));
    c.append(el('p', '', estado.ayuda._pantallas?.[p.id] || ''));
  }
  dialogo({ titulo: 'Cómo se usa', cuerpo: c, botones: [{ texto: 'Cerrar', valor: null }] });
}

/* ---------- arranque ---------- */
function armarMenu() {
  const nav = $('lateral');
  nav.replaceChildren(...PANTALLAS.map((p) => {
    const b = el('button', '', p.titulo);
    b.type = 'button';
    b.dataset.id = p.id;
    b.addEventListener('click', () => mostrarPantalla(p.id));
    return b;
  }));
}

async function iniciar(datos) {
  estado.base = datos.base;
  estado.guardadas = datos.decisiones;
  estado.dec = copia(datos.decisiones);
  await cargarAyuda();
  armarMenu();
  estado.res = calcular(copia(estado.dec), estado.base);
  pintarPanel();
  pintarEscenario();
  $('barra-escenarios').hidden = false;
  $('proyecciones').hidden = false;
  $('cuerpo').hidden = false;
  $('entrada').hidden = true;
  $('cargando').hidden = true;
  await mostrarPantalla(estado.pantalla);
}

function mostrarEntrada() {
  $('cargando').hidden = true;
  $('entrada').hidden = false;
  $('clave').focus();
}

$('barra-escenarios').addEventListener('click', (ev) => {
  const b = ev.target.closest('button[data-acc]');
  if (b) accion(b.dataset.acc);
});

$('form-entrada').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const err = $('error-entrada');
  err.textContent = '';
  try {
    await entrar($('clave').value);
    $('clave').value = '';
    const datos = await pedirDatos();
    if (!datos) throw new Error('No se pudo abrir la sesión.');
    await iniciar(datos);
  } catch (e) {
    err.textContent = e instanceof ErrorApi && e.estado === 429 ? 'Demasiados intentos. Espere unos minutos.' : e instanceof ErrorApi && e.estado === 401 ? 'Clave incorrecta.' : (e.message || 'No se pudo entrar.');
  }
});

window.addEventListener('beforeunload', (ev) => { if (estado.sucio) { ev.preventDefault(); ev.returnValue = ''; } });

(async () => {
  try {
    const datos = await pedirDatos();
    if (!datos) return mostrarEntrada();
    await iniciar(datos);
  } catch (e) {
    $('cargando').textContent = e.message || 'No se pudo cargar.';
  }
})();

