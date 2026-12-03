---
description: Lee la pantalla de BSG abierta en Chrome, sin cambiar ni guardar nada
argument-hint: qué quieres saber de la pantalla (opcional)
---

Pregunta del compañero sobre la pantalla: $ARGUMENTS

**Regla absoluta: en bsg-online.com solo se lee.** No hagas clic en casillas, botones, pestañas que guarden, ni en Save Decisions. No escribas en ningún campo. No introduzcas usuario ni contraseña: si la página pide iniciar sesión, el compañero entra él mismo. Si algo de lo que vas a hacer podría cambiar la pantalla, no lo hagas y pregúntale.

1. **Explica primero** qué vas a hacer: «Voy a leer el texto de la pantalla que tienes abierta en tu Chrome con la extensión Claude in Chrome. No voy a tocar ninguna casilla».
2. **Conexión.** Busca las herramientas de Claude in Chrome. Si no están conectadas, explícale paso a paso: instalar la extensión Claude in Chrome desde la Chrome Web Store, iniciar sesión en ella con su cuenta de Claude y volver a correr `/leer-bsg`. Para aquí.
3. **Ubica la pestaña** de bsg-online.com. Si no hay, pídele que la abra en la pantalla que quiere y que te avise.
4. **Lee sin tocar.** Usa `get_page_text` o `read_page`. Si el texto sale cortado o incompleto, usa el método del `CLAUDE.md`: un extractor JavaScript que solo lee el texto de la página y lo escribe en un `<article>` oculto, y luego `get_page_text`. El extractor no modifica ningún campo del formulario.
5. **Resume** lo que hay en la pantalla: nombre de la pantalla, casillas con su valor actual y los resultados proyectados que muestre BSG. Si hizo una pregunta, contéstala con esas cifras.
6. **Compara**, si sirve, con la captura del 1 dic en `datos/y12/crudo/` y señala qué cambió.
7. **Recuerda** al final: las cifras de la partida no se suben al repo; si quiere probar una variación, se hace en la página del equipo como escenario con su nombre.
