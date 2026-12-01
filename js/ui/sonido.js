// Sonidos suaves generados con la Web Audio API (sin archivos de audio).
//
// Truco para el Pomodoro: los navegadores "frenan" los setInterval de las pestañas
// que no estás mirando (a veces se ejecutan una vez por minuto). El reloj de audio,
// en cambio, es exacto. Por eso PROGRAMAMOS la campana por adelantado para que suene
// justo al terminar el bloque, aunque estés en otra pestaña.
//
// Restricción: el navegador solo deja crear/activar el audio después de que el usuario
// toca algo (para evitar páginas que suenan solas). Por eso `prepararAudio()` se llama
// desde un clic.

let contexto = null;

/** Crea (o reactiva) el contexto de audio. Llamar desde un clic del usuario. */
export function prepararAudio() {
  const ClaseAudio = window.AudioContext || window.webkitAudioContext;
  if (!ClaseAudio) return null;
  if (!contexto) contexto = new ClaseAudio();
  if (contexto.state === 'suspended') contexto.resume();
  return contexto;
}

export function audioListo() {
  return Boolean(contexto && contexto.state === 'running');
}

/**
 * Programa una campana para dentro de `segundos`. Devuelve una función que la cancela,
 * o null si el audio no está disponible todavía.
 * tipo 'estudio' = dos notas que suben; 'descanso' = tres notas.
 */
export function programarCampana(segundos, tipo = 'estudio') {
  if (!contexto) return null;
  const inicio = contexto.currentTime + Math.max(0, segundos);
  const notas = tipo === 'descanso' ? [523.25, 659.25, 783.99] : [659.25, 880]; // Do-Mi-Sol / Mi-La
  const osciladores = notas.map((frecuencia, i) => {
    const t = inicio + i * 0.22;
    const osc = contexto.createOscillator();
    const volumen = contexto.createGain();
    osc.type = 'sine';
    osc.frequency.value = frecuencia;
    // Envolvente: sube rápido y se apaga despacio → suena "suave", sin golpe.
    volumen.gain.setValueAtTime(0.0001, t);
    volumen.gain.exponentialRampToValueAtTime(0.18, t + 0.03);
    volumen.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    osc.connect(volumen).connect(contexto.destination);
    osc.start(t);
    osc.stop(t + 1);
    return osc;
  });
  return () => {
    for (const osc of osciladores) {
      try { osc.stop(); } catch { /* ya había terminado */ }
    }
  };
}

/** Toca la campana ahora mismo. */
export function tocarCampana(tipo = 'estudio') {
  prepararAudio();
  return programarCampana(0.05, tipo);
}
