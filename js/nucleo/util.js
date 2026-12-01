// Utilidades chicas que se usan en todo el proyecto.
// No tocan el HTML, así se pueden usar (y probar) en cualquier lado.

/**
 * Genera un id corto y único. Combina la hora actual con un poco de azar.
 * (crypto.randomUUID sería mejor, pero no funciona abriendo el archivo con file://)
 */
export function nuevoId(prefijo = '') {
  const azar = Math.random().toString(36).slice(2, 8);
  return `${prefijo}${Date.now().toString(36)}${azar}`;
}

/** Deja un número dentro de un rango [min, max]. */
export function limitar(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

/** Suma los valores de un arreglo. `f` elige qué sumar de cada elemento. */
export function sumar(lista, f = (x) => x) {
  return lista.reduce((total, x) => total + f(x), 0);
}

/**
 * "Debounce": espera a que dejes de llamar a la función durante `ms` milisegundos
 * antes de ejecutarla. Sirve para no guardar en cada tecla que apretás.
 */
export function debounce(fn, ms) {
  let temporizador;
  return (...args) => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => fn(...args), ms);
  };
}
