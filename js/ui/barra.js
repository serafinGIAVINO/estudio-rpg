// Barras de progreso (XP, vida de jefes, avance de materias) con animación.
//
// Problema: cada vez que cambian los datos, la pantalla se vuelve a dibujar desde cero,
// así que la barra "aparecería" ya llena, sin animarse.
// Solución: recordamos el último valor de cada barra (por una clave) y la dibujamos
// primero con ese valor viejo; un instante después le ponemos el nuevo y la
// transición de CSS hace la animación.

import { esc } from './dom.js';

const ultimos = new Map(); // clave → último valor (0 a 1)

export function htmlBarra({ clave, valor, tipo = 'xp', etiqueta, actual, max, reiniciar = false }) {
  const v = Math.max(0, Math.min(1, valor));
  const desde = reiniciar ? 0 : (ultimos.get(clave) ?? v);
  ultimos.set(clave, v);
  return `
    <div class="barra barra--${tipo}" role="progressbar" aria-label="${esc(etiqueta)}"
         aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${actual}">
      <div class="barra__relleno" style="--valor:${desde}" data-valor="${v}"></div>
    </div>`;
}

/** Llamar después de meter el HTML en la página: arranca las animaciones. */
export function animarBarras(raiz) {
  // Doble requestAnimationFrame: asegura que el navegador ya "pintó" el valor viejo.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    for (const el of raiz.querySelectorAll('.barra__relleno[data-valor]')) {
      el.style.setProperty('--valor', el.dataset.valor);
    }
  }));
}
