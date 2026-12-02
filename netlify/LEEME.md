# Netlify — cómo crear el sitio y poner la clave

Este paso lo hace Francis. La clave del equipo y el secreto de sesión se escriben solo en el panel de Netlify: no van en el repositorio, en el chat ni en ningún archivo.

## Pasos

1. Entre a https://app.netlify.com con la cuenta personal (no la de ADOSE).
2. **Add new project → Import an existing project** y elija el repositorio privado de GitHub de Práctica BSG.
3. En la configuración de compilación deje vacío el comando de build, con **Publish directory** = `.` y **Functions directory** = `netlify/functions` (ya vienen en `netlify.toml`). Antes de este paso, `package.json` debe tener la dependencia indicada más abajo.
4. Antes del primer despliegue, abra **Project configuration → Environment variables → Add a variable** y cree dos variables con ámbito *Functions*:
   - `CLAVE_EQUIPO`: la clave que usará el equipo. Escríbala usted mismo, con 12 o más caracteres.
   - `SECRETO_SESION`: una cadena larga al azar, de 32 caracteres o más, solo para firmar las cookies. Puede generarla en Terminal con `openssl rand -base64 48` y pegarla directo en el campo. No es la clave del equipo y no se comparte.
   Marque ambas como **Contains secret values** (así no se vuelven a mostrar).
5. Despliegue con **Deploy project**. Si desplegó antes de crear las variables, haga **Deploys → Trigger deploy → Clear cache and deploy site**.
6. Abra la dirección del sitio, entre con la clave y guarde un escenario de prueba.
7. Para cambiar la clave: edite `CLAVE_EQUIPO` y vuelva a desplegar. Para cerrar todas las sesiones abiertas: cambie `SECRETO_SESION` y vuelva a desplegar.

Netlify Blobs no necesita configuración: se activa solo en el sitio.

## Dependencia para `package.json` (la añade quien integra al final)

```json
"dependencies": { "@netlify/blobs": "^8.0.0" }
```

Al integrar, confirme la versión vigente con `npm view @netlify/blobs version`. Las pruebas no la necesitan (usan Blobs simulado).

## Cómo funciona

- `POST /api/entrar` con `{ "clave": "..." }` devuelve la cookie `bsg_sesion` firmada (HMAC-SHA256, HttpOnly, Secure, SameSite=Lax, 7 días). Máximo 5 intentos fallidos por IP cada 15 minutos; después responde 429.
- `POST /api/salir` borra la cookie.
- `GET /api/escenarios` lista (sin `decisiones`). `GET /api/escenarios/:id` lee. `POST /api/escenarios` crea (sin `id`) o guarda (con `id` y el `actualizado` que se leyó; si cambió, responde 409 con el escenario actual y el cliente puede reenviar con `forzar: true`). `POST /api/escenarios/:id/duplicar` con `{ autor, nombre? }`. `DELETE /api/escenarios/:id`.
- Todo, salvo entrar, exige la cookie. Las peticiones que escriben exigen `application/json` y, si traen `Origin`, que sea el del propio sitio.
- Topes: `decisiones` 200 KB, nombre 80 caracteres, autor 60, 500 escenarios.
- Almacenes de Blobs: `escenarios` (clave `escenario/<id>`) e `intentos` (hash de la IP; nunca se guarda la clave).

## Notas

- `netlify.toml` publica la raíz del repositorio y responde 404 para `PLAN.md`, `pruebas/`, `netlify/`, `package*.json` y `netlify.toml`. Si la fase 2 crea carpetas que no deben publicarse, añádalas ahí. Conviene que exista un `404.html`.
- La CSP no permite scripts ni estilos en línea ni fuentes externas: el sitio debe usar archivos `.js` y `.css` propios.
- Correr las pruebas: `node --test "pruebas/escenarios/*.test.js"`. En Node 24, `node --test pruebas/escenarios/` (carpeta sola) falla; con el patrón entre comillas funciona.
