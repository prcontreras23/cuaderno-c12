// Función pura: casillas de `decisiones` que difieren entre dos escenarios.

function aplanar(valor, ruta, salida) {
  if (valor !== null && typeof valor === 'object') {
    const claves = Array.isArray(valor) ? valor.map((_, i) => i) : Object.keys(valor);
    if (claves.length === 0) { salida.set(ruta, Array.isArray(valor) ? [] : {}); return salida; }
    for (const k of claves) aplanar(valor[k], ruta ? `${ruta}.${k}` : String(k), salida);
  } else salida.set(ruta, valor);
  return salida;
}

const igual = (x, y) => JSON.stringify(x) === JSON.stringify(y);

/**
 * @returns {{casilla:string, a:any, b:any}[]} ordenadas por casilla; `undefined` = no existe en ese escenario.
 */
export function comparar(a, b) {
  const pa = aplanar(a?.decisiones ?? {}, '', new Map());
  const pb = aplanar(b?.decisiones ?? {}, '', new Map());
  const claves = [...new Set([...pa.keys(), ...pb.keys()])].sort();
  const dif = [];
  for (const casilla of claves) {
    const va = pa.get(casilla);
    const vb = pb.get(casilla);
    if (!pa.has(casilla) || !pb.has(casilla) || !igual(va, vb)) dif.push({ casilla, a: va, b: vb });
  }
  return dif;
}
