import { REGIONES, num, est, memo, suma } from './util.js';

/** Pantalla 8 — Celebrity Endorsements. La contratación real depende de las ofertas de los rivales: no se simula. */
export const celebrities = memo((dec, base) => {
  const ofertas = dec.celebrities?.ofertas ?? {};
  const filas = base.competencia.celebridades.map((c) => {
    const oferta = num(ofertas[c.nombre]);
    const libre = c.disponible === 'NOW';
    return {
      nombre: c.nombre, apelacion: c.apelacion, firmadoPor: c.firmadoPor, monto: c.monto, duracion: c.duracion, disponible: c.disponible,
      ofertaHabilitada: libre, oferta: libre ? oferta : 0, ofertasRecientes: c.ofertas,
    };
  });
  const total = suma(filas.map((f) => f.oferta));
  // El usuario puede declarar qué ofertas supone ganadas (dec.celebrities.ganadas = ['Bruno Mars']): solo esas cuestan.
  const ganadas = new Set(dec.celebrities?.ganadas ?? []);
  const costo = suma(filas.filter((f) => ganadas.has(f.nombre)).map((f) => f.oferta));
  return {
    filas,
    totalOfertas: total,
    costoAnual: est(costo, 'solo se paga si el contrato se gana y eso depende de las ofertas rivales (no publicado): el costo cuenta solo las celebridades listadas en decisiones.celebrities.ganadas'),
    apelacionContratada: { na: 0, ea: 0, ap: 0, la: 0 },
    nota: 'La Compañía A no tiene contratos. Si una oferta gana, su costo se paga cada año del contrato; el motor no decide quién gana.',
  };
});
