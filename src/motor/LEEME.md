# Motor de cálculo — Práctica BSG (Año 12)

Módulos ES puros: sin dependencias, sin red, sin DOM. Funcionan en el navegador y en Node.

```js
import { calcular } from './src/motor/index.js';
const resultado = calcular(decisiones, base);   // base = datos/y12/base.json
```

- **Unidades.** Pares en **miles** (4,033 = 4,033,000 pares). Dinero en **miles de USD**. Los valores "por par", "por modelo", "por obrero" y los precios están en dólares.
- **Regiones.** Siempre las cuatro claves `na`, `ea`, `ap`, `la` (N.A., E-A, A-P, L.A.). Las casillas de una planta que no existe (E-A y L.A. hoy) valen 0 y su resultado sale con `habilitada: false`.
- **Redondeo.** El motor devuelve números **sin redondear**. La pantalla redondea a lo que muestra BSG (enteros en miles, 2 decimales por par, 1 decimal en porcentajes y S/Q). `redondear(x, decimales)` está exportada (mitad hacia arriba, sin `-0`).
- **Puro.** No cambia `decisiones` ni `base`. Cada llamada recalcula si cambió una casilla (la caché es por contenido, no por objeto).
- **Estimado.** Lo que BSG calcula con una fórmula no publicada sale como `{ valor, estimado: true, nota }`. La pantalla debe mostrarlo marcado y dejar editar su entrada (ver `estimados`). Con `val(x)` se obtiene el número venga o no marcado.
- **Avisos.** `resultado.avisos` y `pantallas.<x>.avisos` son textos para mostrar junto a la casilla (envío mayor al disponible, precio en cero, arancel desconocido, etc.). El motor calcula con lo que recibe, salvo tres casos en que corrige y avisa: los envíos manuales de una planta se recortan a sus pares disponibles y los de marca privada a su capacidad restante (con horas extra), ambos en el orden de los almacenes de la pantalla; los envíos y los pares a fabricar son enteros en miles (lo que traiga decimales se redondea y se avisa), el equipo vendido no pasa del instalado, y una casilla con NaN, Infinity o vacía vale 0. El motor nunca devuelve `Infinity` ni `NaN`.
- **Límites de las casillas.** Los rangos, pasos y máximos de cada casilla (los de las capturas) están en `src/escenarios/decisiones.js`; el servidor y la interfaz los aplican. Las casillas `brandedProduction.pares` y los envíos tienen además un máximo que depende del estado (capacidad con horas extra, pares disponibles).

## Forma de `decisiones`

Es lo que contiene `datos/y12/decisiones-guardadas.json` (los valores guardados en BSG el 1 dic 2026). `P` = objeto `{ na, ea, ap, la }`.

```
compensation:          pctBase P (% de cambio, 3 = +3%) · incentivo P ($ por par no rechazado)
                       fringe P ($/año) · bpTraining P ($ por obrero)
                       ratioSupervisores P (obreros por supervisor) · pctSupervisor P (% de cambio)
brandedProduction:     superiorPct P (0–100; el estándar es 100 − superior) · modelos P · styling P (miles $ por modelo)
                       tqm P ($ por par) · pares P (miles a fabricar, antes de rechazos)
                       precioEstandar · precioSuperior ($ por par; supuesto del año, lista de BSG)
productionFacilities:  compraNuevo P · compraReacondicionado P · venta P (miles de pares de equipo)
                       opcionA / opcionB / opcionC / opcionD P ('No' | 'Yes') · construccion P (miles de pares de espacio)
distribution:          envios { planta: P }  → envios.na.ea = pares de la planta N.A. al almacén E-A
                       liquidacionPct P (0, 25, 50, 75, 100)
internetMarketing:     precio P · buscador P (miles $) · envioGratis P ('No' | 'Yes')
                       competencia { precio P, buscador P, envioGratis P ('None'|'Few'|'Some'|'Most'|'All') }   ← supuestos sobre rivales
wholesaleMarketing:    precio P · publicidad P (miles $) · rebate P ($ por par) · entrega P (semanas 1–4) · apoyoMinoristas P ($ por tienda)
                       competencia { sq P, modelos P, precio P, publicidad P, rebate P, entrega P, apoyo P }     ← supuestos sobre rivales
privateLabel:          superiorPct P · styling P (miles $ por modelo) · modelos (global, 100)
                       envios { planta: P } (pares antes de rechazos) · precioOferta P · incorporar P ('Yes' | 'No')
celebrities:           ofertas { 'Bruno Mars': 0, ... } (solo las que están 'NOW') · ganadas: ['Nombre', ...] (opcional)
corporateCitizenship:  empaqueReciclado · etica · cafeteria · seguridad · codigoProveedores ('No' | 'Yes')
                       eficienciaEnergetica (miles $) · donacionMonto (miles $) · donacionPct (% de la utilidad antes de impuestos)
finance:               prestamo1 · prestamo5 · prestamo10 (miles $) · emisionAcciones · recompraAcciones (miles de acciones)
                       pagoAnticipado { 1: 'None' | '#1 $12,000k @ 8.2%', 2: 'N/A' | '#2 $69,300k @ 7.7%' } · dividendo ($ por acción)
estimados:             entradas manuales (abajo)
```

Los valores permitidos de cada casilla (opciones de las listas, mínimos, máximos, pasos) están en `base.listas`. Las listas de equipo (`compra`, `venta`) dependen del estado: el motor las devuelve en `pantallas.productionFacilities.porPlanta[p].listas`.

### `decisiones.estimados` — lo que el motor no calcula

| Clave | Qué es | Valor inicial |
|---|---|---|
| `paresInternet` P | pares que se esperan vender por internet (miles) | 570, 431, 322, 382 |
| `demandaMayoreo` P | demanda de mayoreo (miles); se vende el menor entre la demanda y lo disponible menos el inventario requerido | 3,026, 2,332, 1,898, 1,837 |
| `inventarioRequerido` P | inventario que exige la entrega a la semana elegida | 76, 64, 49, 49 |
| `tiendas` P | tiendas que aceptan la marca | 1,409, 1,291, 1,071, 840 |
| `sqMarca` P · `sqPL` P | S/Q de marca propia y de marca privada | 5.2 / 4.7 · 3.4 / 3.6 |
| `rechazoMarca` P · `rechazoPL` P | tasa de rechazo (fracción) | 0.061 / 0.087 · 0.0605 / 0.086 |
| `productividad` P | pares por obrero al año | 5,038 y 3,595 |
| `opcionesAhorro` { A,B,C,D: P } | ahorro anual proyectado de cada opción de mejora | de la pantalla |
| `imagen` · `credito` | Image Rating y Credit Rating proyectados | 66 · 'A' |

Cambiar una decisión **no** actualiza estas entradas (p. ej. subir el precio no baja `paresInternet`). Eso lo decide quien practica, mirando BSG.

## Forma del resultado

```
calcular(...) → {
  pantallas: { compensation, brandedProduction, productionFacilities, distribution, internetMarketing,
               wholesaleMarketing, privateLabel, celebrities, corporateCitizenship, finance },
  estadoDeResultados, flujoDeCaja, balance, proyecciones, avisos }
```

Una **fila de costo** es `{ miles, porPar }`. Una columna **Y11/Y12** es `{ y11, y12 }`. `x.y12` puede ser `{valor, estimado:true}`.

**`pantallas.compensation`** — `porPlanta[p]`: `salarioBase, incentivoPorObrero, fringe, totalRegular, overtimePorObrero, totalCompensacion, incentivoPctRegular, bpPorObrero, impactoMaterialesBP{estimado}, ratioSupervisores, supervisores, supervisorSalario, productividad{estimado}, trabajadores, costoLaboral{ salariosBase, incentivos, fringe, horasExtra, subtotalObreros, bp, supervisores, total : fila }, salarioMinimo, supervisorMinimo`. Además `anterior[p]` (tabla del año anterior, Compañía A y `industria`).

**`pantallas.brandedProduction`** — `porPlanta[p]`: `materiales{estandarPct, superiorPct}, modelos, stylingMilesPorModelo, tqmPorPar, sq{estimado}, tasaRechazo{estimado}, capacidadMaxima{sinOT, conOT}, capacidad{regular, overtimeMax, total}, paresAFabricar, produccion{regular, overtime, rechazados, neto}, capacidadRestanteMarcaPrivada, costoRechazados, costos{ materiales, labor, styling, tqm, setup, mantenimiento, depreciacion, total : fila }`. Más `totalParesAFabricar`, `preciosMateriales`.

**`pantallas.productionFacilities`** — `porPlanta[p]`: `capacidadSinOT, pctNuevo, pctReacondicionado, opciones{A..D: {desembolso, elegida, ahorroAnual{estimado}}}, espacio{finY11, construccionIniciadaY11, disponibleY12, construccionNueva, disponibleY13}, desembolsos{equipoNuevo, equipoReacondicionado, valorLibrosVendido, opcionesMejora, espacioNuevo, neto}, depreciacion{espacio, equipo, total}, listas`.

**`pantallas.distribution`** — `origenes[p]`: `paresDisponiblesParaEnvio, envios{almacén}, sinEnviar`. `almacenes[w]`: `inicial, liquidacion, entrantes[p]{pares, modelos, sq, automatico}, disponibleVentaPantalla{pares, modelos, sq}` (lo que muestra la pantalla, solo envíos manuales), `disponibleVentaConEnvioAutomatico` (lo que usa el cálculo), `demandaProyectada, inventarioRequerido{estimado}, excedenteFaltante, costos{ajusteTipoCambio, flete, aranceles, almacenaje, empaque, arriendo, total : fila}`. El `total` **no** incluye el ajuste de tipo de cambio (igual que BSG).

**`pantallas.internetMarketing` / `wholesaleMarketing`** — `porRegion[w]`: `variables` (columnas `{y11,y12}`), `cuotaYVolumen` / `cuotaYPares` (cuota, pares, demanda, excedente), `ingresos` (cada línea es una fila; `utilidadOperativa`, `margenOperativo`), `detalleMercadeo`, `supuestosCompetencia{promediosIndustria, entradas}`. Los supuestos de competencia se devuelven tal cual: el motor no los usa.

**`pantallas.privateLabel`** — `porPlanta[p]`: especificaciones, `capacidadDisponible, envios, produccion{regular, overtime, rechazados, neto}, costoPorPar`. `porRegion[w]`: `demanda, paresOfrecidos, precioOferta, precioMaximo, cuota, ofertaAceptada{estimado}, ingresos{brutos, cambio, netos}, costoProduccion, cambioCosto, fleteEmpaqueAranceles, margenSobreCostosDirectos, incorporar`.

**`pantallas.celebrities`** — `filas[]` (apelación por región, contrato vigente, `ofertaHabilitada`, ofertas recientes), `totalOfertas`, `costoAnual{estimado}`. **`corporateCitizenship`** — `iniciativas, costos, desembolsosCaja{total, donaciones, porPar}, historial, industria`. **`finance`** — `fuentes, usos, efectivoDisponible, desembolsos, cajaFinal, otrasEstadisticas, medidasDeCredito, balance`.

**`estadoDeResultados`** — `porRegion[w]` y `total`: `ingresosInternet/Mayoreo/MarcaPrivada, ingresosNetos, costoParesVendidos, almacen, mercadeo, admin, utilidadOperativa`; el `total` añade `interesGasto, interesIngreso, interesNeto, otrosGastos, utilidadAntesImpuestos, impuestos, utilidadNeta`. `marca.internet[w]` y `marca.mayoreo[w]` traen el estado por canal.

**`flujoDeCaja`** — `entradas{cajaInicial, cobrosVentas, prestamo1Anio, prestamo5, prestamo10, emisionAcciones, ventaEquipoUsado, interesSobreCaja, prestamoSobregiro, reembolso, total}`, `salidas{pagoMateriales, produccion, distribucion, mercadeoAdmin, expansionInstalaciones, compraEquipo, opcionesMejora, eficienciaEnergetica, prestamo1Anio, prestamo5, prestamo10, interesPrestamos, interesSobregiroY11, recompraAcciones, impuestos, dividendos, donaciones, multa, total}`, `cajaFinal`.

**`balance`** — `activos, pasivos, patrimonio, depreciacionTotal, flujoOperativo, razones{coberturaIntereses, deudaActivos, razonRiesgoDefault, razonCorriente}`.

**`proyecciones`** (panel fijo) — `eps{valor, expectativa}, roe{valor, expectativa}` (ROE en %), `creditRating{valor, estimado, expectativa, razones}`, `imageRating{valor, estimado, expectativa}`, `netRevenues{valor, cambioPct}`, `netProfit{valor, cambioPct}`, `endingCash{valor, cambioAbs}`.

## Lo que el motor supone sin poder verificarlo

Con las decisiones guardadas estos casos valen 0, así que no hay captura que los compruebe; la fórmula sale de la descripción de cada pantalla o de una suposición razonable:

- Intereses de préstamos nuevos: año completo. Pago anticipado: no reduce el interés de este año.
- Sobregiro: si la caja final es negativa se crea un préstamo de sobregiro por la diferencia y la caja queda en 0.
- Venta de equipo: se cobra el valor en libros promedio por par. Mezcla nuevo/reacondicionado: la venta quita primero el reacondicionado.
- Ciudadanía corporativa: costos según el resumen de la pantalla; el efecto en imagen y productividad no está modelado. Energía: se toma la casilla como desembolso total del año.
- Celebridades: solo cuestan las listadas en `decisiones.celebrities.ganadas`; el motor no decide quién gana.
- Liquidación de inventario: quita pares y costo del inventario inicial, pero no modela el ingreso (precio de liquidación desconocido).
- Aranceles N.A. y A-P: nunca se observaron; sale 0 con un aviso. Entrega a 1, 2 o 4 semanas: costo por par desconocido (solo se observó 3 semanas = $0.75); sale 0 con un aviso.
- EPS: usa el promedio de acciones del año; ROE: patrimonio promedio (verificado).

## Constantes calibradas (no se pueden comprobar contra otra fuente)

`base.constantes` marca con `estimado: true` y un `origen` cada constante que se ajustó con la captura del Año 12: descuento de materiales por BP, mantenimiento total por planta, empaque de mayoreo por par, setup, factor de reparto de depreciación a marca privada y el ajuste de tipo de cambio de costos. Probar esas cifras contra la captura solo confirma la aritmética que las rodea, no la constante.

## Pruebas

```
npm test                          # node --test "pruebas/motor/*.test.js"
node pruebas/motor/reporte.mjs    # tabla de verificación por pantalla
```

En Node 22 o superior `node --test pruebas/motor/` (carpeta sin comodín) da error; se usa el comodín.
