// Dibuja el modelo de una pantalla en el DOM y lo actualiza en sitio (sin perder el foco).
import { parseOpcion } from './modelo.js';
import { limitesDeEntrada, interpretarEntrada, textoLimites } from './entradas.js';

const el = (tag, clase, texto) => {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
};

function llenarOpciones(sel, opciones) {
  sel.replaceChildren(...opciones.map((o) => { const op = el('option', '', o); op.value = o; return op; }));
}

/**
 * @param {HTMLElement} cont contenedor
 * @param {object} modelo salida de construirModelo
 * @param {{alCambiar(ruta, valor), alEnfocar(ruta), alRechazar?(mensaje)}} cb
 */
export function dibujar(cont, modelo, cb) {
  const refs = [];
  const frag = document.createDocumentFragment();
  for (const t of modelo.tablas) {
    const caja = el('div', 'caja-tabla');
    if (!t.filas[0]?.h) caja.append(el('div', 'titulo-tabla', t.titulo));
    const tabla = el('table', 'bsg');
    const cuerpo = el('tbody');
    for (const f of t.filas) {
      const tr = el('tr', f.h ? 'cab' : '');
      for (const c of f.celdas) {
        const etiqueta = c.partes.every((p) => p.tipo === 'texto');
        const td = el(f.h ? 'th' : 'td', c.pad ? 'relleno' : etiqueta ? 'etq' : '');
        if (c.s > 1) td.colSpan = c.s;
        for (const p of c.partes) {
          if (p.tipo === 'texto') { td.append(document.createTextNode(p.t)); continue; }
          if (p.tipo === 'valor' || p.tipo === 'btn') {
            if (p.e) {
              const inp = el('input', 'est');
              inp.type = 'text';
              inp.inputMode = 'decimal';
              inp.value = p.t;
              inp.title = 'Cifra estimada: BSG la calcula con una fórmula que no se publica. Escriba aquí el valor que usted espera.';
              inp.dataset.ruta = p.e;
              const escala = p.k === 'pct' ? 100 : 1;
              const lim = limitesDeEntrada(p.e, null, escala);
              if (lim) { inp.dataset.min = lim.min; inp.dataset.max = lim.max; }
              inp.addEventListener('change', () => {
                const r = interpretarEntrada(inp.value, lim, escala);
                if (!r.ok) { inp.value = refs.find((x) => x.nodo === inp).parte.t; cb.alRechazar?.(r.mensaje); return; }
                cb.alCambiar(p.e, r.valor);
              });
              inp.addEventListener('focus', () => cb.alEnfocar?.(p.e));
              td.append(inp, el('sup', 'marca-est', '*'));
              refs.push({ nodo: inp, parte: p, tipo: 'est' });
            } else {
              const s = el('span', p.tipo === 'btn' ? 'val boton' : 'val', p.t);
              if (p.estimado) { s.classList.add('estimado'); s.title = 'Cifra estimada: el motor no conoce la fórmula exacta de BSG.'; td.append(s, el('sup', 'marca-est', '*')); }
              else td.append(s);
              refs.push({ nodo: s, parte: p, tipo: 'val' });
            }
            continue;
          }
          if (p.tipo === 'sel') {
            const s = el('select');
            s.disabled = p.dis || !p.ruta;
            llenarOpciones(s, p.opciones);
            s.value = p.valor;
            s.dataset.ruta = p.ruta || '';
            s.addEventListener('change', () => cb.alCambiar(p.ruta, parseOpcion(s.value)));
            s.addEventListener('focus', () => cb.alEnfocar?.(p.ruta));
            td.append(s);
            refs.push({ nodo: s, parte: p, tipo: 'sel' });
            continue;
          }
          const inp = el('input');
          inp.type = 'text';
          inp.inputMode = 'decimal';
          inp.disabled = p.dis || !p.ruta;
          inp.value = p.valor;
          inp.dataset.ruta = p.ruta || '';
          const ref = { nodo: inp, parte: p, tipo: 'in' };
          const limites = () => limitesDeEntrada(ref.parte.ruta, { max: ref.parte.max });
          const marcar = () => {
            const lim = limites();
            if (!lim) return;
            inp.dataset.min = lim.min; inp.dataset.max = lim.max;
            if (lim.paso) inp.dataset.paso = lim.paso;
            inp.title = textoLimites(lim);
          };
          const pasa = () => {
            const r = interpretarEntrada(inp.value, limites());
            if (!r.ok) { inp.value = ref.parte.valor; cb.alRechazar?.(r.mensaje); return; }
            cb.alCambiar(ref.parte.ruta, r.valor);
          };
          marcar();
          ref.marcar = marcar;
          inp.addEventListener('change', pasa);
          inp.addEventListener('focus', () => cb.alEnfocar?.(p.ruta));
          td.append(inp);
          refs.push(ref);
        }
        tr.append(td);
      }
      cuerpo.append(tr);
    }
    tabla.append(cuerpo);
    caja.append(tabla);
    frag.append(caja);
  }
  cont.replaceChildren(frag);
  cont.__refs = refs;
}

/** Pone al día los textos y valores con un modelo nuevo de la misma pantalla. */
export function actualizar(cont, modelo) {
  const nuevos = [];
  for (const t of modelo.tablas) for (const f of t.filas) for (const c of f.celdas) {
    for (const p of c.partes) if (p.tipo !== 'texto') nuevos.push(p);
  }
  const refs = cont.__refs || [];
  refs.forEach((r, i) => {
    const p = nuevos[i];
    if (!p) return;
    r.parte = p;
    if (r.tipo === 'val') r.nodo.textContent = p.t;
    else if (r.tipo === 'est') { if (document.activeElement !== r.nodo) r.nodo.value = p.t; }
    else if (r.tipo === 'sel') {
      const actuales = [...r.nodo.options].map((o) => o.value);
      if (actuales.length !== p.opciones.length || actuales.some((o, k) => o !== p.opciones[k])) llenarOpciones(r.nodo, p.opciones);
      r.nodo.value = p.valor;
    } else if (r.tipo === 'in') { r.marcar?.(); if (document.activeElement !== r.nodo) r.nodo.value = p.valor; }
  });
}
