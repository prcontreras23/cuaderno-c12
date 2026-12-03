---
description: Guarda una nota de concepto en el repo y la entrega a Francis por PR
argument-hint: tema de la nota
---

Tema de la nota: $ARGUMENTS

El compañero no conoce Git. Tú haces los comandos, pero **antes de cada paso que cambie algo explica qué hace y espera su «sí»**. Usa estas palabras la primera vez: *rama* = copia aparte para trabajar sin tocar lo del equipo; *commit* = guardar un punto con descripción; *push* = subir la rama a GitHub; *PR* = pedirle a Francis que revise e integre.

1. **Qué va en una nota.** Solo conceptos de la materia: qué es, qué decisiones lo mueven, por qué importa, cuidado. **Nada de cifras ni decisiones de la partida del Año 12**: el repo es público. Nunca textos copiados del manual de BSG, ni claves, correos o teléfonos.
2. **Revisa que no exista** ya una nota del tema en `notas/conceptos/`. Si existe, propón mejorarla en vez de crear otra.
3. **Redacta la nota con él**, con el mismo formato que `notas/conceptos/calificacion-s-q.md`: frontmatter (`tipo: concepto`, `titulo`, `temas`, `fuentes`, `actualizado` con la fecha de hoy), y las secciones *Qué la mueve*, *Por qué importa* y *Cuidado*. Nombre del archivo en minúsculas con guiones, sin tildes. Muéstrale el texto y espera su OK.
4. **Rama.** Pregunta su nombre si no lo sabes. `git switch main`, `git pull`, luego `git switch -c nombre/nota-tema` (por ejemplo `aline/nota-inventario`).
5. **Guardar y subir**, con su OK: `git add` solo del archivo de la nota, `git commit` con un mensaje en español que diga qué nota es, y `git push -u origin` la rama. Si GitHub le pide iniciar sesión, que lo haga él; tú no escribes credenciales. Si no tiene permiso de escritura en el repo, explícale que debe pedirle a Francis que lo agregue como colaborador.
6. **PR.** Crea el PR con `gh pr create` hacia `main`, título y descripción en español. Si `gh` no está instalado o no tiene sesión, dale el enlace que mostró `git push` para abrirlo desde el navegador.
7. **Cierre.** Explica que Francis lo revisa y hace el merge, y que mientras tanto vuelva a `main` con `git switch main`.

Nunca hagas push a `main` ni merge.
