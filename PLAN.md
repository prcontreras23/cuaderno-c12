# PLAN — Práctica BSG (Año 12)

Fecha: 2026-12-01 · Estado: pendiente del OK de Francis

## Objetivo
Página web para que el equipo de la Compañía A (maestría ADEN, Industria 60) practique las decisiones del Año 12 de The Business Strategy Game fuera del simulador: mismas pantallas, mismas casillas, mismos cálculos, y escenarios guardados por compañero para compararlos.

## Fuera de alcance
- Guardar o cambiar decisiones en BSG real. Todo acceso a bsg-online.com es de solo lectura.
- La fórmula de demanda y cuota de mercado (BSG no la publica).
- Logo, marca, gráficos, código y textos de ayuda o del manual de GLO-BUS.
- Años posteriores al 12 (queda preparado para cargar otro año, no construido).
- Nada de ADOSE: ni cuentas, ni repos, ni dominios de la Asociación.

## Decisiones tomadas
1. Año: decisiones del Año 12 sobre resultados del Año 11 (BSG ya procesó el Año 11; la fecha límite del Año 12 es el 9 dic 2026, 9:00 p. m.).
2. Diez pantallas, mismo orden y etiquetas en inglés que BSG: Compensation & Training, Branded Production, Production Facilities, Distribution & Warehouse, Internet Marketing, Wholesale Marketing, Private-Label Operations, Celebrity Endorsements, Corporate Citizenship, Finance & Cash Flow. Panel de proyecciones fijo arriba (EPS, ROE, Credit Rating, Image Rating, Net Revenues, Net Profit, Ending Cash).
3. Mismos límites por casilla: las listas desplegables llevan exactamente las opciones de BSG.
4. Ventas: los pares que se esperan vender se escriben a mano, copiados de BSG. Si se añade una estimación propia, va marcada como estimación.
5. Datos de los rivales: se leen una vez del Footwear Industry Report del Año 11 y quedan fijos.
6. Ayuda de cada casilla en español, con texto propio (base: las notas del Excel «BSG — Year 11 Simulator.xlsx»).
7. Apariencia (ajustada el 1 dic 2026, a pedido de Francis: «idéntico al original»): la página reproduce la disposición de BSG lo más fielmente posible. Barra lateral izquierda con las diez pantallas en el mismo orden, barra superior fija de proyecciones con las siete cifras, tablas con las cuatro regiones lado a lado, mismos bloques y filas en el mismo orden, mismas etiquetas, casillas del mismo tipo (lista o texto) en la misma posición, colores y densidad parecidos. Referencia: `datos/y12/crudo/dec-*.txt` y las capturas de `00 Fuentes/BSG capturas año 11/` del vault Maestría AI. Lo que no se copia: logo y nombre comercial de GLO-BUS como si la página fuera suya, imágenes, textos de ayuda, manual y código. Nombre: «Práctica BSG — Año 12», con una línea visible: herramienta de práctica del equipo, no es el simulador oficial.
8. Colaboración: escenarios con nombre y autor; comparación lado a lado. Sin edición simultánea.
9. Acceso: una clave del equipo. Francis la escribe en Netlify como variable de entorno; no pasa por el chat ni queda en el repo.
10. Técnica: sitio estático en HTML, CSS y JavaScript sin framework; motor de cálculo en módulos puros con pruebas en Node; funciones de Netlify y Netlify Blobs para los escenarios. Repo privado nuevo en la cuenta personal de GitHub.
11. Los cálculos se derivan de las fórmulas del Excel y de la aritmética visible en pantalla; no se copia el JavaScript de BSG.

## Fases

### Fase 0 — Captura de BSG (en el chat de planificación, con la sesión de Chrome de Francis)
- Archivos: `datos/y12/decisiones/*.json` (una por pantalla), `datos/y12/informes/*.json` (FIR páginas 1–8 y Comparative Efforts).
- Tarea: leer de cada pantalla las etiquetas, las opciones de cada lista, los valores actuales, los datos del año anterior y los resultados calculados.
- Regla: no pulsar Save Decisions ni cambiar ninguna casilla. Hay modo de colaboración y otros co-gerentes conectados.
- Verificación: 10 pantallas y 9 informes capturados; conteo de casillas por pantalla igual al de BSG.
- Depende de: nada.

### Fase 1 — Motor de cálculo
- Archivos: `src/motor/`, `pruebas/motor/`.
- Tarea: una función por pantalla que recibe decisiones y datos base y devuelve todo lo que la pantalla calcula; más estado de resultados, caja y panel de proyecciones.
- Verificación: con las decisiones capturadas, cada resultado coincide con el de BSG al redondeo que muestra la pantalla. Lo que no coincida se lista con su causa.
- Depende de: Fase 0.

### Fase 2 — Pantallas
- Archivos: `index.html`, `src/pantallas/`, `src/estilos/`, `src/ayuda/es.json`.
- Tarea: las diez pantallas con sus bloques, las cuatro regiones lado a lado, panel fijo y ayuda en español.
- Verificación: vista previa local; cada pantalla contra su captura, casilla por casilla.
- Depende de: Fase 1. En paralelo con la Fase 3.

### Fase 3 — Escenarios y acceso
- Archivos: `netlify/functions/`, `netlify.toml`, `src/escenarios/`.
- Tarea: entrada con la clave del equipo; guardar, listar, duplicar y comparar escenarios.
- Verificación: pruebas de las funciones; sin clave no se lee ni se escribe nada.
- Depende de: Fase 0 (forma de los datos). En paralelo con la Fase 2.

### Fase 4 — Verificación final
- Tarea: correr todas las pruebas; recorrer las diez pantallas contra BSG con las decisiones guardadas; informe de diferencias.
- Las variaciones (cambiar una casilla y comparar con BSG) las prueba Francis a mano si quiere, porque tocar casillas en BSG con el modo de colaboración activo puede verse en las pantallas de los compañeros.

### Fase 5 — Publicación
- Netlify, proyecto nuevo. Solo con el OK de Francis, después de que él ponga la clave.

## Orden de integración
0 → 1 → (2 y 3 en paralelo) → 4 → 5.

## Qué se audita al final
- Ninguna escritura hacia bsg-online.com.
- Sin marca, textos de ayuda ni código de GLO-BUS.
- La clave no está en el repo.
- La lista de diferencias de la Fase 4 está completa y explicada.

## Pendiente antes de publicar (revisión de seguridad, 1 dic 2026)
- `netlify/lib/entrar.js`: el contador de intentos fallidos se lee y se escribe sin control de concurrencia; muchas peticiones simultáneas pueden pasar del límite. Usar escritura condicional (ETag de Blobs) o un blob por intento, y una clave del equipo larga.
- Mejor que las redirecciones: publicar solo una carpeta `sitio/` con lo público, en vez de la raíz del repo.
