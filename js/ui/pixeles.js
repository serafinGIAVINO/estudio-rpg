// Mini motor de pixel art.
//
// Un "sprite" es una lista de filas de texto. Cada carácter es un píxel:
//   '.' = transparente, cualquier otra letra = un color de la paleta.
// Ejemplo (una flecha):
//   ['..#..',
//    '.###.',
//    '#####']
// spriteSVG() lo convierte en un <svg>. Para que el SVG sea liviano, junta los
// píxeles iguales que están seguidos en una misma fila en un solo rectángulo.

import { esc } from './dom.js';

export function spriteSVG(filas, paleta, { clase = '', etiqueta = '' } = {}) {
  const alto = filas.length;
  const ancho = Math.max(...filas.map((f) => f.length));
  let rects = '';

  filas.forEach((fila, y) => {
    let x = 0;
    while (x < fila.length) {
      const c = fila[x];
      let largo = 1;
      while (fila[x + largo] === c) largo++; // cuántos iguales seguidos hay
      const color = paleta[c];
      if (c !== '.' && color) {
        rects += `<rect x="${x}" y="${y}" width="${largo}" height="1" fill="${color}"/>`;
      }
      x += largo;
    }
  });

  // Si tiene etiqueta es una imagen con significado; si no, es decorativa y los lectores de pantalla la ignoran.
  const accesibilidad = etiqueta ? `role="img" aria-label="${esc(etiqueta)}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="pixel ${clase}" viewBox="0 0 ${ancho} ${alto}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" ${accesibilidad}>${rects}</svg>`;
}

/**
 * Superpone una capa a un sprite base (del mismo tamaño).
 *   modo 'encima': los píxeles de la capa tapan a la base.
 *   modo 'detras': la capa solo pinta donde la base es transparente (ej.: una capa de héroe).
 */
export function superponer(base, capa, modo = 'encima') {
  return base.map((fila, y) => {
    const filaCapa = capa[y] ?? '';
    return [...fila].map((c, x) => {
      const nuevo = filaCapa[x];
      if (!nuevo || nuevo === '.') return c;
      if (modo === 'detras' && c !== '.') return c;
      return nuevo;
    }).join('');
  });
}
