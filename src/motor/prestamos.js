import { num, memo, suma } from './util.js';

/** Deuda del año: pagos programados, pagos anticipados e intereses. Solo depende de las decisiones de Finance. */
export const prestamos = memo((dec, base) => {
  const f = dec.finance;
  const fin = base.financiero;
  const avisos = [];
  const sel = f.pagoAnticipado ?? {};
  const existentes = fin.prestamosExistentes.map((p) => {
    const programado = p.pagoAnual;
    const saldoTrasProgramado = p.saldo - programado;
    const elegido = (sel[p.id] ?? 'None').startsWith('#');
    const anticipado = elegido ? saldoTrasProgramado : 0;
    return { id: p.id, tasa: p.tasa, saldo: p.saldo, programado, saldoTrasProgramado, anticipado, interes: p.saldo * p.tasa };
  });
  const nuevos = { 1: num(f.prestamo1), 5: num(f.prestamo5), 10: num(f.prestamo10) };
  const interesNuevos = suma([1, 5, 10].map((n) => nuevos[n] * fin.prestamosNuevos[n]));
  const interesExistentes = suma(existentes.map((p) => p.interes));
  const pagoProgramado = suma(existentes.map((p) => p.programado)) + base.balanceY11.prestamo1Anio;
  const pagoAnticipado = suma(existentes.map((p) => p.anticipado));
  const saldoLP = suma(existentes.map((p) => p.saldoTrasProgramado - p.anticipado)) + nuevos[5] + nuevos[10];
  return {
    existentes, nuevos, interesExistentes, interesNuevos, interesTotal: interesExistentes + interesNuevos,
    pagoProgramado10: suma(existentes.map((p) => p.programado)), pagoPrestamo1Anio: base.balanceY11.prestamo1Anio,
    pagoAnticipado, principalTotal: pagoProgramado + pagoAnticipado,
    saldoLargoPlazoFinal: saldoLP, avisos,
  };
});
