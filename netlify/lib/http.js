export function json(estado, datos, extra = {}) {
  return new Response(JSON.stringify(datos), {
    status: estado,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });
}

export const error = (estado, mensaje, extra = {}, cab = {}) => json(estado, { error: mensaje, ...extra }, cab);
