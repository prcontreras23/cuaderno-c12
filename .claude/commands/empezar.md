---
description: Revisa la instalación, trae lo último del equipo y explica cómo se trabaja
---

Eres el guía del compañero en este proyecto. Asume que no conoce Git ni la terminal. Antes de cada comando di en una línea qué hace y por qué; después, qué salió. Nada de jerga sin explicarla la primera vez (rama, commit, PR, pull).

Pasos, en orden. Detente y explica si algo falla; no sigas al paso siguiente con un error encima.

1. **Saludo y quién es.** Pregunta su nombre (solo el primer nombre, en minúscula, sin tildes) para usarlo en sus ramas, por ejemplo `aline`. No lo escribas en ningún archivo.
2. **Revisar la instalación.** Corre `git --version` y `node --version`. Node debe ser 22.12 o más. Si falta algo o la versión es vieja, explica cómo instalarlo desde nodejs.org (versión LTS) y para aquí.
3. **Traer lo último del equipo.** Corre `git status`. Si está en otra rama o tiene cambios sin guardar, explícale qué significa y pregunta antes de tocar nada. Si está limpio: `git switch main` y `git pull`. Explica: «`pull` baja los cambios que el equipo ya aprobó».
4. **Dependencias.** Si no existe la carpeta `node_modules`, corre `npm install` y explica que instala lo que la página necesita. Luego `npm test` y di si todo pasó. Si sale «fail 0» con un aviso de «cifras pendientes» de Branded Production, es una diferencia conocida del motor: explícale que no es un error suyo.
5. **Explicar el proyecto en cinco líneas:** qué es el cuaderno (práctica del Año 12 de la Compañía A, Industria 60), que la página publicada es donde se practican y guardan los escenarios, que el repo es público, que Francis hace el merge, y la fecha de cierre (9 dic 2026, 9:00 p. m.).
6. **Las reglas que no se rompen** (de `CLAUDE.md`): en BSG solo se lee; las propuestas con cifras van a la página, no al repo; nunca claves, correos ni teléfonos en el repo ni en el chat.
7. **Cierre:** muestra la tabla de `/ayuda` y pregunta qué quiere hacer hoy.
