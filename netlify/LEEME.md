# Netlify — cómo crear el sitio y poner la clave

Este paso lo hace Francis. La clave del equipo y el secreto de sesión se escriben solo en el panel de Netlify: no van en el repositorio, en el chat ni en ningún archivo.

## Pasos

1. Entre a https://app.netlify.com con la cuenta personal (no la de ADOSE).
2. **Add new project → Import an existing project** y elija el repositorio privado de GitHub de Práctica BSG.
3. En la configuración de compilación no cambie nada: `netlify.toml` ya trae **Build command** = `node herramientas/armar.mjs`, **Publish directory** = `sitio` y **Functions directory** = `netlify/functions`. Netlify instala `@netlify/blobs` desde `package.json` (ya está declarada).
4. Antes del primer despliegue, abra **Project configuration → Environment variables → Add a variable** y cree dos variables con ámbito *Functions*:
   - `CLAVE_EQUIPO`: la clave que usará el equipo. Escríbala usted mismo, con **12 o más caracteres como mínimo**. Si tiene menos de 12, el sitio no deja entrar a nadie: `/api/entrar` responde 503 con un mensaje para el administrador (sin mostrar la clave) hasta que la cambie y vuelva a desplegar.
   - `SECRETO_SESION`: una cadena larga al azar, de 32 caracteres o más, solo para firmar las cookies. Puede generarla en Terminal con `openssl rand -base64 48` y pegarla directo en el campo. No es la clave del equipo y no se comparte.
   Marque ambas como **Contains secret values** (así no se vuelven a mostrar).
5. Despliegue con **Deploy project**. Si desplegó antes de crear las variables, haga **Deploys → Trigger deploy → Clear cache and deploy site**.
6. Abra la dirección del sitio, entre con la clave y guarde un escenario de prueba.
7. Para cambiar la clave: edite `CLAVE_EQUIPO` y vuelva a desplegar. Para cerrar todas las sesiones abiertas: cambie `SECRETO_SESION` y vuelva a desplegar.

Netlify Blobs no necesita configuración: se activa solo en el sitio.

## Dependencia

`package.json` declara `"@netlify/blobs": "^11.1.12"` (versión vigente el 1 dic 2026; pide Node 22.12 o superior, por eso `netlify.toml` fija `NODE_VERSION = "22"`). Se comprobó que el paquete carga en Node 24 y que acepta `getStore({ name, consistency })`; no se probó contra el servicio real de Netlify. Las pruebas no la necesitan (usan Blobs simulado).

## Cómo funciona

- `POST /api/entrar` con `{ "clave": "..." }` devuelve la cookie `bsg_sesion` firmada (HMAC-SHA256, HttpOnly, Secure, SameSite=Lax, 7 días). Cada intento se guarda como un registro propio (un blob por intento, con su marca de tiempo) y se cuentan los de los últimos 15 minutos por IP, así que solicitudes simultáneas no se pisan: más de 5 intentos en la ventana responde 429. **El bloqueo es por IP pública**: compañeros que salen por la misma red (misma oficina, mismo wifi) comparten el contador y el bloqueo de 15 minutos, y el mensaje del 429 lo dice. Los registros vencidos de cualquier IP se borran al registrar un intento (hasta 50 por solicitud), así que el almacén `intentos` no crece sin tope. Un cuerpo inválido (JSON roto, sin `clave`, demasiado grande) responde 400 o 413 y no cuenta como intento. Si `CLAVE_EQUIPO` tiene menos de 12 caracteres, responde 503.
- `POST /api/salir` borra la cookie.
- `GET /api/escenarios` lista (sin `decisiones`). `GET /api/escenarios/:id` lee. `POST /api/escenarios` crea (sin `id`) o guarda (con `id` y la `version` que se leyó; si otra persona guardó antes, responde 409 con el escenario actual y el cliente puede reenviar con `forzar: true`). La versión es un entero que sube de uno en uno; el guardado usa escritura condicional de Netlify Blobs (`onlyIfMatch` con el ETag leído), así que dos guardados simultáneos con la misma versión no pasan los dos: el segundo recibe 409. `actualizado` es solo la hora, para mostrar. `POST /api/escenarios/:id/duplicar` con `{ autor, nombre? }`. `DELETE /api/escenarios/:id`.
- `GET /api/datos/y12` devuelve `{ base, decisiones }` (las cifras de la partida) solo con la cookie; sin ella, 401. `GET /api/datos/sesion` responde `{ activa: true|false }` y no entrega nada más: el sitio lo usa para saber si pide la clave. Los dos archivos de datos (`datos/y12/base.json` y `datos/y12/decisiones-guardadas.json`) no están en la carpeta publicada: viajan dentro de la función con `included_files` de `netlify.toml`. La función los busca bajo `LAMBDA_TASK_ROOT` y bajo el directorio actual; si en el primer despliegue responde 500, revise el registro de la función y esa ruta (no se pudo comprobar sin desplegar).
- Todo, salvo entrar y `/api/datos/sesion`, exige la cookie. Toda petición que escribe (POST y DELETE, incluidas entrar y salir) exige `Origin` igual al del sitio (si falta, 403), `Sec-Fetch-Site: same-origin` cuando el navegador lo envía y `Content-Type: application/json` (si no, 415).
- `decisiones` se valida contra un esquema cerrado (`src/escenarios/decisiones.js`, el mismo módulo que usa el navegador): claves conocidas, tipos, rangos y pasos de las capturas; `__proto__`, `prototype` y `constructor` se rechazan a cualquier nivel con 400. El código del servidor lo importa con ruta relativa y esbuild lo empaqueta con la función.
- Topes: cuerpo 256 KB (se rechaza por `Content-Length` antes de leer y, sin él, se lee por trozos y se aborta al pasar el tope), `decisiones` 200 KB, nombre 80 caracteres, autor 60. El tope de **500 escenarios es aproximado**: se cuenta con una lectura de la lista antes de crear, así que creaciones simultáneas pueden pasarse por poco.
- Los identificadores de escenario son UUID v4 completos.
- Almacenes de Blobs: `escenarios` (clave `escenario/<id>`) e `intentos` (hash de la IP; nunca se guarda la clave).

## Qué se publica

- Solo `sitio/`. El comando `node herramientas/armar.mjs` copia el motor (`src/motor/`) y el cliente de escenarios (`src/escenarios/`) a `sitio/motor/` y `sitio/escenarios/` (están en `.gitignore`: se arman en cada despliegue; en local, `npm run build`). Si el armado encuentra `base.json`, `decisiones-guardadas` o `crudo` dentro de `sitio/`, falla.
- `datos/`, `notas/`, `PLAN.md`, `pruebas/`, `netlify/` y `herramientas/` quedan fuera de la carpeta publicada: no se pueden pedir por URL. `pruebas/pantallas/publicacion.test.js` lo comprueba.
- Los esquemas de pantalla (`sitio/pantallas/layouts/*.json`) se generan de las capturas con `node herramientas/generar-layouts.mjs` y solo llevan etiquetas, tipos de casilla y opciones de las listas, sin cifras.
- La CSP no permite scripts ni estilos en línea ni fuentes externas: el sitio usa archivos `.js` y `.css` propios.

## Probar en local

```
npm run build
CLAVE_EQUIPO=<clave de prueba> SECRETO_SESION=<cadena larga de prueba> npm run servir -- 8888
```

`herramientas/servir.mjs` sirve solo `sitio/`, simula las funciones con Blobs en memoria y aplica las mismas cabeceras de `netlify.toml`. No usa Netlify. Use valores de prueba, nunca la clave real del equipo.

## Pruebas

- `npm test` corre las de motor, escenarios, datos y pantallas (arma `sitio/` antes, con `pretest`). Deja pasar las cifras pendientes (salen como `todo`). **`npm run prueba:entrega` es la prueba de entrega: falla si queda cualquier cifra pendiente, `todo` u omitida; hoy falla por las 3 cifras de «Cost of Rejected Pairs» (N.A. y A-P en miles, A-P por par), que la interfaz muestra marcadas como estimadas.** Por separado: `node --test "pruebas/escenarios/*.test.js"`. En Node 24, `node --test pruebas/escenarios/` (carpeta sola) falla; con el patrón entre comillas funciona.
