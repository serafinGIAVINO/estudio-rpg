// Cálculo de la racha (días seguidos estudiando).
// La racha NO se guarda: se calcula siempre a partir de las sesiones.
// Así, si borrás o agregás una sesión de un día pasado, la racha se corrige sola.

import { hoyISO, sumarDias, diferenciaDias } from './fechas.js';

/** Agrupa las sesiones por día: Map { "2026-12-08" => 75 minutos, ... } */
export function minutosPorDia(sesiones) {
  const dias = new Map();
  for (const s of sesiones) {
    dias.set(s.fecha, (dias.get(s.fecha) ?? 0) + s.minutos);
  }
  return dias;
}

/**
 * Calcula la racha actual y la récord.
 * Regla: si HOY todavía no estudiaste, la racha sigue viva (contamos desde ayer)
 * hasta que termine el día. Si ayer tampoco estudiaste, la racha es 0.
 */
export function calcularRacha(sesiones, hoy = hoyISO()) {
  const dias = minutosPorDia(sesiones);
  const estudio = (fecha) => (dias.get(fecha) ?? 0) > 0;

  const estudioHoy = estudio(hoy);
  let cursor = estudioHoy ? hoy : sumarDias(hoy, -1);
  let actual = 0;
  while (estudio(cursor)) {
    actual++;
    cursor = sumarDias(cursor, -1);
  }

  // Récord: recorremos los días con estudio en orden y contamos tramos consecutivos.
  const fechas = [...dias.keys()].filter(estudio).sort();
  let record = 0;
  let tramo = 0;
  let anterior = null;
  for (const f of fechas) {
    tramo = anterior && diferenciaDias(anterior, f) === 1 ? tramo + 1 : 1;
    record = Math.max(record, tramo);
    anterior = f;
  }

  return { actual, record, estudioHoy, minutosHoy: dias.get(hoy) ?? 0 };
}
