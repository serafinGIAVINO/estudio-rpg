// Reglas de experiencia (XP) y niveles.
// Todas las "constantes del juego" están acá juntas para poder balancearlas fácil.

import { sumar } from './util.js';

export const XP_POR_MINUTO = 10;   // 1 minuto de estudio = 10 XP
export const XP_POR_QUEST = 150;   // tachar un tema del plan
export const VIDA_JEFE_POR_DEFECTO = 6000; // = 600 minutos = 10 horas de esa materia

/**
 * XP que hace falta para pasar del nivel `nivel` al siguiente.
 * Crece como n^1.25: cada nivel pide un poco más que el anterior, pero sin
 * dispararse (con una potencia 2, a los pocos meses los niveles serían eternos).
 * Redondeamos a decenas para que los números se vean "de juego".
 *   nivel 1 → 400 · nivel 2 → 950 · nivel 5 → 2990 · nivel 10 → 7110
 */
export function xpParaSubir(nivel) {
  return Math.round((400 * nivel ** 1.25) / 10) * 10;
}

/** XP total del perfil = suma del registro de XP. */
export function xpTotal(perfil) {
  return sumar(perfil.xpLog, (e) => e.cantidad);
}

/**
 * A partir de la XP total calcula el nivel y cuánto llevás dentro de ese nivel.
 * Vamos "pagando" cada nivel hasta que no alcanza para el siguiente.
 */
export function nivelDesdeXP(xp) {
  let nivel = 1;
  let resto = xp;
  while (resto >= xpParaSubir(nivel)) {
    resto -= xpParaSubir(nivel);
    nivel++;
  }
  return { nivel, xpEnNivel: resto, xpNecesaria: xpParaSubir(nivel) };
}

/** Rangos: cada uno cambia el equipo del avatar (ver js/ui/avatar.js). */
export const RANGOS = [
  { desde: 1, nombre: 'Novato' },
  { desde: 3, nombre: 'Aprendiz' },
  { desde: 5, nombre: 'Estudioso' },
  { desde: 8, nombre: 'Erudito' },
  { desde: 12, nombre: 'Maestro' },
  { desde: 20, nombre: 'Leyenda' },
];

/** Devuelve el rango (y su posición) para un nivel. */
export function rangoDeNivel(nivel) {
  let indice = 0;
  RANGOS.forEach((r, i) => { if (nivel >= r.desde) indice = i; });
  return { ...RANGOS[indice], indice };
}
