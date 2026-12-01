// Manejo de fechas.
//
// IMPORTANTE: guardamos los días como texto "AAAA-MM-DD" en HORA LOCAL.
// Si usáramos toISOString() (que está en UTC), en Argentina (UTC-3) una sesión
// a las 22 hs quedaría guardada como del día siguiente y rompería la racha.
// Otra ventaja: los textos "AAAA-MM-DD" se pueden comparar con < y > directamente.

export const MS_POR_DIA = 24 * 60 * 60 * 1000;

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
  'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

/** Convierte un Date a "AAAA-MM-DD" usando la hora local. */
export function aISO(fecha) {
  const a = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${a}-${m}-${d}`;
}

/** El día de hoy como "AAAA-MM-DD". */
export function hoyISO(ahora = new Date()) {
  return aISO(ahora);
}

/** Convierte "AAAA-MM-DD" a un Date a la medianoche LOCAL (new Date("2026-12-08") la tomaría en UTC). */
export function desdeISO(iso) {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d);
}

/** Suma (o resta, con n negativo) días a una fecha "AAAA-MM-DD". */
export function sumarDias(iso, n) {
  const fecha = desdeISO(iso);
  fecha.setDate(fecha.getDate() + n); // setDate maneja solo los cambios de mes y año
  return aISO(fecha);
}

/** Cuántos días hay desde `a` hasta `b` (positivo si b es posterior). */
export function diferenciaDias(a, b) {
  // Math.round corrige la hora de diferencia que puede aparecer por horario de verano.
  return Math.round((desdeISO(b) - desdeISO(a)) / MS_POR_DIA);
}

/** Día de la semana empezando en lunes: lunes = 0 … domingo = 6. */
export function diaSemana(iso) {
  return (desdeISO(iso).getDay() + 6) % 7;
}

/** El lunes de la semana de esa fecha. */
export function lunesDe(iso) {
  return sumarDias(iso, -diaSemana(iso));
}

/** "8 dic" */
export function formatoCorto(iso) {
  const f = desdeISO(iso);
  return `${f.getDate()} ${MESES[f.getMonth()]}`;
}

/** "martes 8 de diciembre" */
export function formatoLargo(iso) {
  const f = desdeISO(iso);
  return `${DIAS[f.getDay()]} ${f.getDate()} de ${MESES_LARGOS[f.getMonth()]}`;
}

/** "dic" */
export function mesCorto(iso) {
  return MESES[desdeISO(iso).getMonth()];
}

/** 95 → "1 h 35 min" */
export function formatoMinutos(minutos) {
  const h = Math.floor(minutos / 60);
  const m = Math.round(minutos % 60);
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** Milisegundos → "mm:ss" (para el temporizador). */
export function formatoReloj(ms) {
  const totalSeg = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSeg / 60);
  const s = totalSeg % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
