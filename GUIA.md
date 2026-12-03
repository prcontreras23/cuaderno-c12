# Guía del equipo — Cuaderno C12

Para los compañeros de la Compañía A (Industria 60). No hace falta saber programar ni usar Git: Claude te guía y te pide permiso antes de cada paso.

## 1. Instalar (una sola vez)

1. Instala **Git** (git-scm.com) y **Node 22.12 o más reciente** (nodejs.org, versión LTS).
2. Instala la **app de escritorio de Claude** (claude.ai/download) y entra con tu cuenta.
3. Abre la Terminal (Mac) o PowerShell (Windows), pega esto y pulsa Enter:

   ```bash
   git clone https://github.com/prcontreras23/cuaderno-c12.git && cd cuaderno-c12 && npm install
   ```

4. En la app de Claude, ve a la pestaña **Code**, escoge la carpeta `cuaderno-c12` y escribe `/empezar`.
5. Para leer tus pantallas de BSG: instala la extensión **Claude in Chrome** en tu Chrome y entra con la misma cuenta de Claude.

## 2. Cada día

| Quiero… | Escribo |
|---|---|
| Arrancar y traer lo último del equipo | `/empezar` |
| Entender un concepto | `/explicame calificación S/Q` |
| Ver qué dice mi pantalla de BSG ahora | `/leer-bsg` |
| Analizar una decisión del Año 12 | `/analizar producción` |
| Guardar para el equipo algo que aprendí | `/nota-nueva inventario` |
| Ver la lista de comandos | `/ayuda` |

También puedes escribirle a Claude con tus palabras; los comandos son atajos.

## 3. Cómo trabajamos

1. **Estudiamos** con `/explicame` y las notas del repo.
2. **Analizamos** cada área con `/analizar`: Claude te hace preguntas y te da opciones, pero la propuesta es tuya.
3. **Probamos** la propuesta en la página del equipo (dirección y clave en el grupo) y la **guardamos como escenario con nuestro nombre**.
4. **Comparamos** escenarios en la reunión del equipo y decidimos.
5. **Francis carga** la decisión final en BSG antes del cierre: **9 dic 2026, 9:00 p. m.**

## 4. Reglas que no se rompen

- **En BSG solo se lee.** Nunca Save Decisions ni cambiar una casilla. Los co-gerentes están conectados y ven los cambios.
- **Las cifras de la partida no van al repo.** El repo es público: las compañías rivales lo pueden leer. Las propuestas van a la página como escenario.
- **Nada de claves, contraseñas, correos ni teléfonos** en el repo ni en el chat con Claude.
- **Nadie hace merge.** Cada quien entrega por PR y Francis integra.

## 5. Si algo sale mal

Escríbele a Claude qué pasó, con el mensaje de error. Si no se resuelve, avisa en el grupo del equipo. No borres la carpeta para empezar de nuevo sin preguntar: puedes perder una nota que no has entregado.
