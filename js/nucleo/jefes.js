// Jefes (parciales). Su vida baja con la XP que ganás EN ESA MATERIA
// hasta la fecha del parcial.
//
// Detalle: si una materia tiene dos parciales, el segundo solo recibe el daño
// de la XP ganada DESPUÉS del primero. Si no, arrancaría medio muerto.

import { hoyISO, diferenciaDias } from './fechas.js';

/** Daño total recibido por el jefe (= XP de su materia dentro de su "ventana"). */
export function danioAJefe(perfil, jefe) {
  const fechasPrevias = perfil.jefes
    .filter((j) => j.id !== jefe.id && j.materiaId === jefe.materiaId && j.fecha < jefe.fecha)
    .map((j) => j.fecha)
    .sort();
  const desde = fechasPrevias.at(-1) ?? null; // fecha del parcial anterior de la misma materia

  return perfil.xpLog
    .filter((e) => e.materiaId === jefe.materiaId
      && e.fecha <= jefe.fecha
      && (desde === null || e.fecha > desde))
    .reduce((total, e) => total + e.cantidad, 0);
}

/**
 * Estado actual de un jefe:
 *   'activo'  → todavía tiene vida y no llegó la fecha
 *   'vencido' → le bajaste toda la vida
 *   'escapo'  → pasó la fecha y le quedó vida
 */
export function estadoJefe(perfil, jefe, hoy = hoyISO()) {
  const danio = danioAJefe(perfil, jefe);
  const vida = Math.max(0, jefe.vidaMax - danio);
  const dias = diferenciaDias(hoy, jefe.fecha);
  let estado = 'activo';
  if (vida === 0) estado = 'vencido';
  else if (dias < 0) estado = 'escapo';
  return { danio, vida, porcentaje: jefe.vidaMax ? vida / jefe.vidaMax : 0, dias, estado };
}

/** El próximo jefe activo (el de fecha más cercana), o null. */
export function proximoJefe(perfil, hoy = hoyISO()) {
  return perfil.jefes
    .filter((j) => estadoJefe(perfil, j, hoy).estado === 'activo')
    .sort((a, b) => a.fecha.localeCompare(b.fecha))[0] ?? null;
}
