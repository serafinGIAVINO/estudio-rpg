// Logros (insignias).
//
// Cada logro es un objeto con un `progreso(estadisticas)` que devuelve
// { actual, objetivo }. Se desbloquea cuando actual >= objetivo.
// Para agregar un logro nuevo alcanza con sumar un objeto a la lista LOGROS
// (y, si hace falta, un dato nuevo en calcularEstadisticas).

import { calcularRacha, minutosPorDia } from './racha.js';
import { xpTotal, nivelDesdeXP } from './xp.js';
import { sumar } from './util.js';

/** Calcula una sola vez todos los números que necesitan los logros. */
export function calcularEstadisticas(perfil) {
  const porMateria = {};
  for (const s of perfil.sesiones) {
    porMateria[s.materiaId] = (porMateria[s.materiaId] ?? 0) + s.minutos;
  }
  const racha = calcularRacha(perfil.sesiones);
  return {
    sesiones: perfil.sesiones.length,
    totalMinutos: sumar(perfil.sesiones, (s) => s.minutos),
    maxMinutosMateria: Math.max(0, ...Object.values(porMateria)),
    maxMinutosDia: Math.max(0, ...minutosPorDia(perfil.sesiones).values()),
    rachaActual: racha.actual,
    rachaMax: Math.max(racha.record, perfil.rachaRecord ?? 0),
    nivel: nivelDesdeXP(xpTotal(perfil)).nivel,
    questsHechas: perfil.quests.filter((q) => q.hecha).length,
    jefesVencidos: perfil.jefes.filter((j) => j.vencidoEn).length,
    pomodoros: perfil.sesiones.filter((s) => s.origen === 'pomodoro').length,
    apuntes: perfil.quests.filter((q) => q.apunte?.trim()).length,
    ejerciciosAcertados: perfil.entrenamiento?.aciertos ?? 0,
    mejorCombo: perfil.entrenamiento?.mejorCombo ?? 0,
    cartasAcertadas: sumar(Object.values(perfil.flashcards?.progreso ?? {}), (e) => e.aciertos ?? 0),
    cartasDominadas: Object.values(perfil.flashcards?.progreso ?? {}).filter((e) => e.caja === 5).length,
  };
}

/** Atajo para logros del tipo "llegá a X en la estadística Y". */
const meta = (dato, objetivo, unidad = '') => ({
  unidad,
  progreso: (e) => ({ actual: Math.min(e[dato], objetivo), objetivo }),
});

// `unidad: 'min'` hace que la pantalla muestre el progreso en horas y minutos.
export const LOGROS = [
  { id: 'primera-sesion', titulo: 'Primer paso', descripcion: 'Registrá tu primera sesión de estudio.', icono: 'estrella', ...meta('sesiones', 1) },
  { id: 'racha-3', titulo: 'Chispa', descripcion: 'Estudiá 3 días seguidos.', icono: 'llama', ...meta('rachaMax', 3, 'días') },
  { id: 'racha-7', titulo: 'Llama constante', descripcion: 'Estudiá 7 días seguidos.', icono: 'llama', ...meta('rachaMax', 7, 'días') },
  { id: 'racha-30', titulo: 'Fuego eterno', descripcion: 'Estudiá 30 días seguidos.', icono: 'llama', ...meta('rachaMax', 30, 'días') },
  { id: 'primera-quest', titulo: 'Misión cumplida', descripcion: 'Completá tu primera quest del plan.', icono: 'bandera', ...meta('questsHechas', 1) },
  { id: 'quests-10', titulo: 'Veterano', descripcion: 'Completá 10 quests.', icono: 'bandera', ...meta('questsHechas', 10) },
  { id: 'primer-foco', titulo: 'Foco total', descripcion: 'Terminá un bloque completo del modo concentración.', icono: 'reloj', ...meta('pomodoros', 1) },
  { id: 'primer-apunte', titulo: 'Escriba', descripcion: 'Escribí tu primer apunte dentro de una quest.', icono: 'pluma', ...meta('apuntes', 1) },
  { id: 'especialista', titulo: 'Especialista', descripcion: 'Acumulá 10 horas en una misma materia.', icono: 'libro', ...meta('maxMinutosMateria', 600, 'min') },
  { id: 'maraton', titulo: 'Maratón', descripcion: 'Estudiá 3 horas en un solo día.', icono: 'reloj', ...meta('maxMinutosDia', 180, 'min') },
  { id: 'erudito', titulo: 'Biblioteca andante', descripcion: 'Acumulá 50 horas de estudio en total.', icono: 'libro', ...meta('totalMinutos', 3000, 'min') },
  { id: 'nivel-5', titulo: 'Estudioso', descripcion: 'Llegá al nivel 5.', icono: 'estrella', ...meta('nivel', 5) },
  { id: 'nivel-10', titulo: 'Adepto', descripcion: 'Llegá al nivel 10.', icono: 'estrella', ...meta('nivel', 10) },
  { id: 'primer-jefe', titulo: 'Cazador de jefes', descripcion: 'Vencé a tu primer jefe (parcial).', icono: 'calavera', ...meta('jefesVencidos', 1) },
  // v2: entrenamiento
  { id: 'primer-ejercicio', titulo: 'Primer golpe', descripcion: 'Resolvé bien tu primer ejercicio del entrenamiento.', icono: 'espada', ...meta('ejerciciosAcertados', 1) },
  { id: 'ejercicios-50', titulo: 'Gimnasio mental', descripcion: 'Acertá 50 ejercicios.', icono: 'espada', ...meta('ejerciciosAcertados', 50) },
  { id: 'combo-10', titulo: 'Combo x10', descripcion: 'Acertá 10 ejercicios seguidos sin errar.', icono: 'llama', ...meta('mejorCombo', 10) },
  // v2: flashcards
  { id: 'primera-carta', titulo: 'Primer combate', descripcion: 'Acertá tu primera flashcard.', icono: 'cartas', ...meta('cartasAcertadas', 1) },
  { id: 'cartas-100', titulo: 'Memoria de acero', descripcion: 'Acertá 100 flashcards.', icono: 'cartas', ...meta('cartasAcertadas', 100) },
  { id: 'carta-dominada', titulo: 'Dominada', descripcion: 'Llevá una carta hasta la caja 5.', icono: 'estrella', ...meta('cartasDominadas', 1) },
];

export function logroCumplido(logro, estadisticas) {
  const { actual, objetivo } = logro.progreso(estadisticas);
  return actual >= objetivo;
}

/** Logros que se cumplen ahora y todavía no estaban desbloqueados. */
export function logrosNuevos(perfil) {
  const e = calcularEstadisticas(perfil);
  return LOGROS.filter((l) => !perfil.logros[l.id] && logroCumplido(l, e));
}
