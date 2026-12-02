// Lista EXACTA de las cifras en que el motor difiere de la captura de BSG, con su causa. Nada fuera de esta lista se tolera:
// una diferencia nueva rompe la prueba, y una de la lista que ya no ocurre también (hay que quitarla).
// Cada entrada: pantalla · fila (tabla.fila del esquema) · n (orden de la cifra dentro de la fila) · lo que muestra el motor ·
// lo que muestra la captura · tol (diferencia máxima, en unidades del último dígito que muestra la pantalla) · causa.
// Tope por tipo de cifra (CAPAS): miles de dólares 4, cifras con 2 decimales 1, porcentajes con 1 decimal 1.
// Las `pendiente: true` son cifras sin explicar (punto 4 de la auditoría): llevan su propia tolerancia y se muestran como estimadas.

export const CAPAS = { miles: 4, dosDecimales: 1, porcentaje: 1, razon: 1 };

const REDONDEO_HE = 'la tasa de rechazo y la productividad llegan redondeadas (6.1%, 8.7%, 5,038, 3,595): una unidad de diferencia en horas extra de A-P';
const MO_AP = 'costo de mano de obra en A-P: 2 mil más por redondeo de horas extra (ver Compensation)';
const EMPAQUE = 'el costo de empaque de mayoreo por par es una constante calibrada con esta misma captura';
const COMPONENTES = 'suma de componentes redondeados (almacenaje 37.5 → 38)';
const COSTO_VENTAS = 'el costo promedio por par disponible sale ≈0.006% más bajo que el de BSG';
const ACUMULA = 'acumula las diferencias de costo de ventas, almacén y administrativos';
const PL_COSTO = 'mano de obra de horas extra en A-P (+1 por obrero) y reparto de mantenimiento: costo por par 23.998 contra 24.00 mostrado';

const e = (pantalla, fila, n, motor, captura, tol, tipo, causa, extra = {}) => ({ pantalla, fila, n, motor, captura, tol, tipo, causa, ...extra });

export const DIFERENCIAS_CONOCIDAS = [
  e('compensation', '1.6', 3, '3,735', '3,734', 1, 'miles', REDONDEO_HE),
  e('compensation', '1.7', 3, '20,927', '20,926', 1, 'miles', REDONDEO_HE),
  e('compensation', '2.4', 5, '4,157', '4,156', 1, 'miles', REDONDEO_HE),
  e('compensation', '2.5', 5, '23,292', '23,291', 1, 'miles', REDONDEO_HE),
  e('compensation', '2.8', 5, '25,011', '25,010', 1, 'miles', REDONDEO_HE),

  e('brandedProduction', '1.10', 1, '$5,915', '$5,908', 7, 'miles', 'cifra sin explicar: BSG cobra 24.02 por par rechazado en N.A. y el motor usa el costo total por par producido (24.04); en el Año 11 BSG dio la misma cifra con otros costos', { pendiente: true }),
  e('brandedProduction', '1.10', 5, '$7,350', '$7,370', 20, 'miles', 'cifra sin explicar: BSG cobra 19.92 por par rechazado en A-P y el motor 19.88', { pendiente: true }),
  e('brandedProduction', '1.10', 6, '$1.89', '$1.90', 1, 'dosDecimales', 'cifra sin explicar: consecuencia de la anterior (costo de rechazados de A-P por par)', { pendiente: true }),
  e('brandedProduction', '2.2', 5, '22,185', '22,183', 2, 'miles', MO_AP),
  e('brandedProduction', '2.8', 5, '84,488', '84,486', 2, 'miles', 'suma de la diferencia de mano de obra (+2 en A-P)'),

  e('distribution', '5.5', 5, '8,764', '8,763', 1, 'miles', EMPAQUE),
  e('distribution', '5.5', 7, '9,334', '9,333', 1, 'miles', EMPAQUE),
  e('distribution', '5.7', 5, '11,357', '11,356', 1, 'miles', COMPONENTES),
  e('distribution', '5.7', 7, '29,186', '29,185', 1, 'miles', COMPONENTES),

  e('internetMarketing', '2.6', 1, '15,162', '15,163', 1, 'miles', COSTO_VENTAS),
  e('internetMarketing', '2.6', 3, '13,926', '13,927', 1, 'miles', COSTO_VENTAS),
  e('internetMarketing', '2.6', 5, '7,335', '7,336', 1, 'miles', COSTO_VENTAS),
  e('internetMarketing', '2.6', 7, '12,902', '12,903', 1, 'miles', COSTO_VENTAS),
  e('internetMarketing', '2.10', 5, '6,593', '6,592', 1, 'miles', ACUMULA),

  e('wholesaleMarketing', '2.4', 1, '49,823', '49,825', 2, 'miles', COSTO_VENTAS),
  e('wholesaleMarketing', '2.4', 3, '53,411', '53,414', 3, 'miles', COSTO_VENTAS),
  e('wholesaleMarketing', '2.4', 5, '28,384', '28,387', 3, 'miles', COSTO_VENTAS),
  e('wholesaleMarketing', '2.4', 7, '40,058', '40,061', 3, 'miles', COSTO_VENTAS),
  e('wholesaleMarketing', '2.5', 7, '5,334', '5,333', 1, 'miles', 'reparto de almacenaje y arriendo por pares vendidos'),
  e('wholesaleMarketing', '2.6', 5, '11,794', '11,795', 1, 'miles', 'redondeo de publicidad de marca repartida por pares'),
  e('wholesaleMarketing', '2.6', 7, '10,355', '10,356', 1, 'miles', 'redondeo de publicidad de marca repartida por pares'),
  e('wholesaleMarketing', '2.7', 3, '3,301', '3,302', 1, 'miles', 'reparto de 15,304.5 de gasto administrativo'),
  e('wholesaleMarketing', '2.7', 5, '2,489', '2,488', 1, 'miles', 'reparto de 15,304.5 de gasto administrativo'),
  e('wholesaleMarketing', '2.7', 7, '2,369', '2,368', 1, 'miles', 'reparto de 15,304.5 de gasto administrativo'),
  e('wholesaleMarketing', '2.8', 1, '11,877', '11,874', 3, 'miles', ACUMULA),
  e('wholesaleMarketing', '2.8', 3, '8,273', '8,269', 4, 'miles', ACUMULA),
  e('wholesaleMarketing', '2.8', 4, '5.01', '5.00', 1, 'dosDecimales', ACUMULA),
  e('wholesaleMarketing', '2.8', 5, '11,589', '11,586', 3, 'miles', ACUMULA),
  e('wholesaleMarketing', '2.8', 7, '4,743', '4,740', 3, 'miles', ACUMULA),

  e('privateLabel', '0.13', 1, '26 (6.1%)', '26 (6.0%)', 1, 'porcentaje', 'la tasa de rechazo de marca privada llega como 6.05%; BSG muestra 6.0% (su tasa real es menor que la entrada)'),
  e('privateLabel', '2.4', 1, '5,600', '5,599', 1, 'miles', PL_COSTO),
  e('privateLabel', '2.4', 3, '5,600', '5,599', 1, 'miles', PL_COSTO),
  e('privateLabel', '2.7', 1, '460', '461', 1, 'miles', 'diferencia por el costo de producción'),
  e('privateLabel', '2.7', 3, '21', '22', 1, 'miles', 'diferencia por el costo de producción'),
  e('privateLabel', '2.7', 4, '0.10', '0.11', 1, 'dosDecimales', 'diferencia por el costo de producción'),
  e('privateLabel', '2.7', 8, '0.01', '0.00', 1, 'dosDecimales', 'diferencia por el costo de producción'),

  e('finance', '3.1', 1, '106,521', '106,520', 1, 'miles', 'incluye el ajuste de tipo de cambio de costos (143 + 14 = 157); el resto es redondeo de pares'),
  e('finance', '3.2', 1, '92,086', '92,085', 1, 'miles', 'suma de las tablas de almacén y costos de marca privada: empaque de mayoreo y reparto'),
  e('finance', '3.3', 1, '99,876', '99,878', 2, 'miles', 'redondeos de componentes'),
  e('finance', '3.14', 1, '20,101', '20,097', 4, 'miles', 'utilidad antes de impuestos ≈13 mil más alta (costo de ventas)'),
  e('finance', '3.18', 1, '$ 419,225', '$ 419,222', 3, 'miles', 'suma las diferencias de redondeo de cada rubro'),
  e('finance', '5.3', 1, 'Risk of Default (based on Y12 default risk ratio of 4.15)', 'Risk of Default (based on Y12 default risk ratio of 4.14)', 1, 'razon', 'depende de la utilidad neta (+7 mil)'),
];
