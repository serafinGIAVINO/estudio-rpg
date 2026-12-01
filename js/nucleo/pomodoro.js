// Modo concentración (Pomodoro).
//
// NO contamos "tics" (restar 1 segundo cada segundo), porque los navegadores frenan
// los temporizadores en pestañas ocultas y el conteo se atrasaría. En cambio guardamos
// la HORA EXACTA en que termina el bloque (finTs) y en cada tic comparamos con Date.now().
//
// El estado se guarda dentro del perfil (perfil.foco), así que si recargás la página
// o cerrás el navegador, al volver el bloque sigue (o se registra si ya terminó).
//
// Fases:  'estudio' → 'descanso' → 'listo' (espera a que elijas "otro bloque" o "terminar")
// Después del descanso NO arrancamos otro bloque solos: si te fuiste, no queremos
// registrar horas que no estudiaste.

import { cambiar, perfilActual, emit } from './estado.js';
import { registrarSesion } from './juego.js';
import { aISO } from './fechas.js';

const MS_POR_MIN = 60 * 1000;

export function estadoFoco() {
  return perfilActual()?.foco ?? null;
}

/** Guarda el estado sin redibujar ni avisar (uso interno). */
function persistir(foco) {
  cambiar((p) => { p.foco = foco; }, { silencioso: true });
}

/** Guarda y avisa con el evento 'foco' (la pantalla y el sonido se actualizan). */
function guardar(foco) {
  persistir(foco);
  emit('foco', foco);
}

/** Milisegundos que faltan para terminar la fase actual. */
export function restanteMs(foco, ahora = Date.now()) {
  if (foco.pausadoRestanteMs != null) return foco.pausadoRestanteMs;
  if (!foco.finTs) return 0;
  return Math.max(0, foco.finTs - ahora);
}

export function iniciarFoco({ materiaId, tema, bloques = 0 }) {
  const { estudio, descanso } = perfilActual().ajustes.pomodoro;
  const ahora = Date.now();
  guardar({
    fase: 'estudio',
    materiaId,
    tema: tema.trim() || 'Estudio libre',
    finTs: ahora + estudio * MS_POR_MIN,
    estudioMin: estudio,
    descansoMin: descanso,
    pausadoRestanteMs: null,
    bloques,
  });
}

/** Desde 'listo': arranca otro bloque con la misma materia y tema. */
export function otroBloque() {
  const f = estadoFoco();
  if (f) iniciarFoco({ materiaId: f.materiaId, tema: f.tema, bloques: f.bloques });
}

export function pausar() {
  const f = estadoFoco();
  if (!f || f.fase === 'listo' || f.pausadoRestanteMs != null) return;
  guardar({ ...f, pausadoRestanteMs: restanteMs(f) });
}

export function reanudar() {
  const f = estadoFoco();
  if (!f || f.pausadoRestanteMs == null) return;
  guardar({ ...f, finTs: Date.now() + f.pausadoRestanteMs, pausadoRestanteMs: null });
}

export function saltarDescanso() {
  const f = estadoFoco();
  if (f?.fase === 'descanso') guardar({ ...f, fase: 'listo', finTs: null, pausadoRestanteMs: null });
}

/** Corta el bloque de estudio y registra los minutos completos que llevabas. */
export function terminarEstudioAhora() {
  const f = estadoFoco();
  if (!f || f.fase !== 'estudio') return 0;
  const minutos = Math.floor((f.estudioMin * MS_POR_MIN - restanteMs(f)) / MS_POR_MIN);
  guardar(null);
  if (minutos >= 1) registrarSesion({ materiaId: f.materiaId, tema: f.tema, minutos, origen: 'pomodoro-parcial' });
  return minutos;
}

export function cancelarFoco() {
  guardar(null);
}

/**
 * Se llama cada segundo (y al volver a la pestaña). Procesa las fases que ya terminaron.
 * Usa un while porque, si la pestaña estuvo dormida, pudo haber terminado más de una fase.
 */
export function tickFoco(ahora = Date.now()) {
  let f = estadoFoco();
  if (!f || f.fase === 'listo' || f.pausadoRestanteMs != null) return;

  let huboCambios = false;
  while (f.fase !== 'listo' && ahora >= f.finTs) {
    huboCambios = true;
    const terminoEn = f.finTs;
    if (f.fase === 'estudio') {
      // El descanso arranca cuando terminó el estudio (no cuando volviste a la pestaña).
      f = { ...f, fase: 'descanso', finTs: terminoEn + f.descansoMin * MS_POR_MIN, bloques: f.bloques + 1 };
      persistir(f); // primero guardamos la fase nueva, así nunca se registra dos veces
      registrarSesion({
        materiaId: f.materiaId,
        tema: f.tema,
        minutos: f.estudioMin,
        fecha: aISO(new Date(terminoEn)), // el día en que realmente terminó
        origen: 'pomodoro',
      });
      emit('foco-transicion', { termino: 'estudio', finTs: terminoEn });
    } else {
      f = { ...f, fase: 'listo', finTs: null };
      persistir(f);
      emit('foco-transicion', { termino: 'descanso', finTs: terminoEn });
    }
  }
  if (huboCambios) emit('foco', f);
}
