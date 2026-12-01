// Cómo se dibuja una lección: teoría, ejemplos resueltos (con la resolución plegada,
// para intentarlo primero) y botones para practicar.

import { enlacePractica } from '../nucleo/lecciones.js';
import { esc } from '../ui/dom.js';
import { icono } from '../ui/iconos.js';
import { markdownAHTML } from '../ui/markdown.js';

export function htmlLeccion(leccion) {
  const ejemplos = leccion.ejemplos ?? [];
  const practicar = leccion.practicar ?? [];
  return `
    <div class="md leccion__teoria">${markdownAHTML(`# ${leccion.titulo}\n\n${leccion.teoria.join('\n')}`)}</div>

    ${ejemplos.length ? `
      <p class="leccion__subtitulo">Ejemplos resueltos</p>
      ${ejemplos.map((e) => `
        <div class="ejemplo">
          <p class="ejemplo__titulo">${esc(e.titulo)}</p>
          <div class="md">${markdownAHTML(e.enunciado.join('\n'))}</div>
          <details class="plegable">
            <summary>Ver resolución</summary>
            <div class="md">${markdownAHTML(e.resolucion.join('\n'))}</div>
          </details>
        </div>`).join('')}` : ''}

    ${practicar.length || leccion.mazo ? `
      <p class="leccion__subtitulo">Practicar</p>
      <div class="fila-botones">
        ${practicar.map((p) => `
          <a class="boton boton--secundario boton--chico" href="${esc(enlacePractica(p))}" data-cerrar>${icono('espada')} ${esc(p.texto)}</a>`).join('')}
        ${leccion.mazo ? `
          <a class="boton boton--fantasma boton--chico" href="#/cartas?mazo=${encodeURIComponent(leccion.mazo)}" data-cerrar>${icono('cartas')} Repasar con flashcards</a>` : ''}
      </div>` : ''}`;
}
