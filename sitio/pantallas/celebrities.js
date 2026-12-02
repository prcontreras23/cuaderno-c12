// Celebrity Endorsements. Los datos de cada celebridad vienen del motor (base protegida), no del esquema.
import { n0 } from '../nucleo/formato.js';

const NOMBRES_FILA = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const f = (c, i) => c.p.filas[i];
const tabla0 = {};
const tabla1 = {};
for (const i of NOMBRES_FILA.slice(1)) {
  const k = i - 1;
  tabla0[`0.${i}`] = {
    v: (c) => {
      const x = f(c, k);
      return [
        n0(x.apelacion.na), n0(x.apelacion.ea), n0(x.apelacion.ap), n0(x.apelacion.la),
        x.firmadoPor ? `${x.firmadoPor} Company` : '[unsigned]',
        n0(x.monto),
        x.disponible,
      ];
    },
    // la oferta solo existe para las celebridades que están NOW
    ctl: (c) => (f(c, k).ofertaHabilitada ? [`celebrities.ofertas.${f(c, k).nombre}`] : []),
  };
  tabla1[`1.${i}`] = {
    v: (c) => {
      const x = f(c, k).ofertasRecientes;
      return [n0(x?.n ?? 0), String(x?.mayor ?? 0), String(x?.segunda ?? 0), String(x?.tercera ?? 0)];
    },
  };
}
export default { id: 'celebrities', filas: { ...tabla0, ...tabla1 } };
