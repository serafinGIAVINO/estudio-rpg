// Planes de estudio: cargar un plan desde JSON y aplicarlo a un perfil,
// y calcular en qué semana del plan estamos.

import { nuevoId } from './util.js';
import { diferenciaDias, sumarDias } from './fechas.js';

/** Plantillas que se ofrecen al crear un jugador. Para sumar una, agregá un JSON en /data y una línea acá. */
export const PLANTILLAS = [
  { id: 'serafin', nombre: 'Lic. en Sistemas (UNLP) — plan de Serafín', url: 'data/plan-serafin.json' },
  { id: 'vacio', nombre: 'Vacío: cargo mis propias materias', url: null },
];

/** Descarga un plan JSON (funciona con un servidor local o en GitHub Pages, no con file://). */
export async function cargarPlantilla(url) {
  const respuesta = await fetch(url);
  if (!respuesta.ok) throw new Error(`No se pudo cargar ${url} (${respuesta.status})`);
  return respuesta.json();
}

/** Revisa que el plan tenga lo mínimo indispensable. */
export function validarPlan(plan) {
  if (!plan || !Array.isArray(plan.materias)) throw new Error('El plan no tiene una lista "materias".');
  for (const m of plan.materias) {
    if (!m || typeof m.nombre !== 'string') throw new Error('Hay una materia sin "nombre".');
  }
}

/**
 * Agrega al perfil las materias y quests del plan.
 * Si una materia con el mismo id ya existe, se reutiliza y no se duplican sus quests.
 */
export function aplicarPlan(perfil, plan) {
  validarPlan(plan);
  if (plan.inicio) {
    perfil.plan = { nombre: plan.nombre ?? '', inicio: plan.inicio, fin: plan.fin ?? null };
  }
  for (const m of plan.materias) {
    let materia = m.id ? perfil.materias.find((x) => x.id === m.id) : null;
    if (!materia) {
      materia = {
        id: m.id ?? nuevoId('m-'),
        nombre: m.nombre,
        nombreLargo: m.nombreLargo ?? '',
        color: m.color ?? '#3ef0ff',
      };
      perfil.materias.push(materia);
    }
    const existentes = new Set(perfil.quests.filter((q) => q.materiaId === materia.id).map((q) => q.titulo));
    for (const q of m.quests ?? []) {
      if (existentes.has(q.titulo)) continue;
      const [desde = null, hasta = desde] = q.semanas ?? [];
      perfil.quests.push({
        id: nuevoId('q-'),
        materiaId: materia.id,
        titulo: q.titulo,
        semanaDesde: desde,
        semanaHasta: hasta,
        hecha: false,
        hechaEn: null,
        apunte: '',
      });
    }
  }
  return perfil;
}

/** Número de semana del plan para una fecha (1 = la semana que arranca en `inicio`). */
export function semanaDelPlan(plan, fecha) {
  if (!plan?.inicio) return null;
  return Math.floor(diferenciaDias(plan.inicio, fecha) / 7) + 1;
}

/** Fechas de inicio y fin de la semana `n` del plan. */
export function rangoDeSemana(plan, n) {
  const desde = sumarDias(plan.inicio, (n - 1) * 7);
  return { desde, hasta: sumarDias(desde, 6) };
}

/** Cantidad de semanas del plan (13 en el plan de verano). */
export function totalSemanas(plan) {
  if (!plan?.inicio || !plan?.fin) return null;
  return Math.ceil((diferenciaDias(plan.inicio, plan.fin) + 1) / 7);
}
