# CLAUDE.md — Cuaderno C12 (Práctica BSG, Año 12)

Leer al inicio de cada sesión. Para el detalle del proyecto, `PLAN.md`.

## Qué es
Réplica web de práctica de The Business Strategy Game (bsg-online.com) para el equipo de la **Compañía A, Industria 60**, materia «Integración con Simulador» de la maestría en AI aplicada a los negocios (ADEN). Es de la maestría: **nada de ADOSE** (ni cuentas, ni repos, ni dominios de la Asociación).

- Lo trabajan cinco personas del equipo, cada una con su computadora y su propio Claude. Francis Contreras es el dueño del repo y de Netlify. Co-gerentes en BSG: Orlando Bonilla y Aline Sierra.
- La partida va por el **Año 12**. Cierre de decisiones: **9 dic 2026, 9:00 p. m.**
- Repo **público** `prcontreras23/cuaderno-c12` (Francis lo hizo público el 2 dic 2026). Todo lo que se sube lo puede ver cualquiera, también las compañías rivales de la Industria 60: nunca subir claves, contraseñas, correos ni teléfonos. El nombre no lleva «BSG» a propósito.
- Este repo es la fuente de las notas de BSG (antes estaban en el vault de Obsidian «Maestría AI»).

## Reglas duras
1. **En bsg-online.com solo se lee.** Nunca pulsar Save Decisions ni cambiar una casilla, ni para probar. BSG tiene modo de colaboración y los co-gerentes están conectados: un cambio se ve en sus pantallas. Si hace falta probar una variación en BSG, la hace Francis a mano.
2. **Nada de GLO-BUS:** ni logo, marca, imágenes, textos de ayuda, manual ni código JavaScript. La disposición y las etiquetas en inglés sí se reproducen (decisión 7 de `PLAN.md`). La ayuda de cada casilla es texto propio en español.
3. **La clave del equipo y el secreto de sesión** viven en Netlify como variables de entorno. Nunca se escriben en el repo, en el chat ni en un commit. Para la vista previa local, cada persona copia `.env.example` a `.env.local` y pone valores de prueba inventados; `.env.local` está en `.gitignore` y no es la clave real.
4. **Publicar en Netlify solo con el OK de Francis.** Nadie más publica ni hace merge a `main`.
5. Los cálculos se derivan de las fórmulas del Excel y de la aritmética visible en pantalla. La fórmula de demanda y cuota de mercado no se inventa: BSG no la publica. Las ventas se copian a mano de BSG; una estimación propia va marcada como estimación.

## Cómo leer pantallas de BSG
- Usar la sesión de BSG que la persona ya tiene abierta en su Chrome. Nunca introducir credenciales.
- La salida directa de JavaScript se trunca y se bloquea si lleva «=». Lo que funciona: un extractor JS que escribe el texto en un `<article>` oculto de la página y luego `get_page_text`.
- Las capturas ya hechas están en texto en `datos/y11/crudo/` y `datos/y12/crudo/` (`dec-*.txt` son las pantallas de decisiones).

## Mapa del repo
| Ruta | Contenido |
|---|---|
| `PLAN.md` | Plan aprobado, fases 0–5 y pendientes de seguridad |
| `notas/` | Notas de la materia, conceptos y fuentes |
| `notas/excel/` | Excel del Año 11: datos viejos, sirve solo por sus fórmulas |
| `datos/y12/base.json`, `decisiones-guardadas.json` | Datos de la partida; solo los sirve la función `datos` con sesión |
| `datos/*/crudo/` | Capturas en texto; no se publican |
| `src/` | Motor de cálculo y escenarios (fuente) |
| `sitio/` | Carpeta que se publica; `sitio/motor/` y `sitio/escenarios/` los genera `armar.mjs` (ignorados en git) |
| `netlify/functions/`, `netlify/lib/` | `entrar`, `salir`, `datos`, `escenarios`; sesión y Blobs |
| `pruebas/` | Pruebas en Node: motor, escenarios, datos, pantallas |
| `herramientas/` | Armado, servidor local, comparación de pantallas, prueba de entrega |

## Comandos
- `npm run build`: arma `sitio/` desde `src/`.
- `npm test`: arma y corre todas las pruebas (Node 22.12 o más).
- `npm run prueba:entrega`: prueba de lo que se publica.
- `sh herramientas/servir-local.sh [puerto]`: vista previa local con los valores de `.env.local` (puerto 4331 por defecto).

## Pendientes conocidos (ver `PLAN.md`)
- `netlify/lib/entrar.js`: el contador de intentos fallidos no tiene control de concurrencia. Usar escritura condicional (ETag de Blobs) o un blob por intento, y una clave larga.

## Modo didáctico (para todo el equipo)
La mayoría del equipo no usa Git ni la terminal, y el objetivo es aprender la materia, no solo sacar respuestas.
- Antes de cada comando, explicar en una línea qué hace y por qué; después, qué salió. La primera vez que aparezca una palabra técnica (rama, commit, push, PR, pull), explicarla.
- Claude corre los comandos de Git por la persona, con su «sí» antes de cada paso que cambie algo.
- Al enseñar o analizar: preguntar antes de dar la respuesta, decir de qué archivo sale cada cifra y marcar como estimación lo que no sale de una fórmula.
- Comandos del proyecto: `/empezar`, `/explicame`, `/leer-bsg`, `/analizar`, `/nota-nueva`, `/ayuda` (en `.claude/commands/`). Si alguien no sabe por dónde empezar, sugerir `/empezar`.
- Guía para las personas: `GUIA.md`.

## Qué va al repo y qué no
- **Al repo** (por PR): notas de conceptos de la materia en `notas/conceptos/`, sin cifras ni decisiones de la partida.
- **A la página del equipo** (con clave): las propuestas y pruebas de decisiones del Año 12, como escenario con el nombre de quien la hizo.
- **A ninguna parte:** claves, contraseñas, correos, teléfonos, la dirección de la página con su clave.

## Forma de trabajo en equipo
- Español, con tildes completas. Directo, sin frases de relleno.
- Antes de empezar: `git pull` en `main`. Cada cambio va en su propia rama (`nombre/tema`, por ejemplo `aline/pantalla-finanzas`) y se entrega por PR. Francis revisa y hace el merge.
- Nunca push directo a `main`. Commit y push solo cuando la persona que trabaja lo pida.
- Dos personas no trabajan a la vez la misma pantalla o el mismo archivo: avisar en el grupo del equipo qué se va a tocar.
- Los escenarios de práctica se guardan en la página publicada, no en el repo.
- Una regla nueva que deba valer para todos se agrega a este archivo por PR. La memoria personal de cada Claude no la ven los demás.
- Antes de un cambio grande, preguntar hasta que no quede nada por suponer.
