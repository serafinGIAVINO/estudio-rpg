// Números al azar "con semilla".
//
// Math.random() da números distintos cada vez y no se puede repetir.
// Con una semilla, el mismo número de semilla genera SIEMPRE la misma secuencia:
//   - podemos probar los ejercicios de forma reproducible (tests),
//   - y en la v3 (simulacro) se puede guardar solo la semilla de cada ejercicio.
//
// Algoritmo: mulberry32, un generador chico y rápido (no sirve para criptografía,
// pero para ejercicios alcanza y sobra).

export function crearAzar(semilla = Date.now()) {
  let estado = semilla >>> 0; // ">>> 0" lo fuerza a entero sin signo de 32 bits

  /** Número entre 0 (incluido) y 1 (excluido), como Math.random(). */
  function numero() {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    numero,
    /** Entero entre min y max, ambos incluidos. */
    entero: (min, max) => min + Math.floor(numero() * (max - min + 1)),
    /** Un elemento cualquiera de la lista. */
    elegir: (lista) => lista[Math.floor(numero() * lista.length)],
    /** true con probabilidad p (entre 0 y 1). */
    probabilidad: (p) => numero() < p,
    /** Copia mezclada de la lista (algoritmo de Fisher-Yates). */
    mezclar(lista) {
      const copia = [...lista];
      for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(numero() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
      }
      return copia;
    },
  };
}
