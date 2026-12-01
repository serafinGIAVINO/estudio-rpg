// Quests: la fila con checkbox (se usa en Inicio y en Misiones) y el diálogo
// con los apuntes del tema.

import { perfilActual } from '../nucleo/estado.js';
import {
  marcarQuest, editarQuest, guardarApunte, borrarQuest, crearQuest, revisarLogros,
} from '../nucleo/juego.js';
import { materiaPorId } from '../nucleo/consultas.js';
import { XP_POR_QUEST } from '../nucleo/xp.js';
import { debounce } from '../nucleo/util.js';
import { abrirDialogo, confirmar, esc, colorSeguro } from '../ui/dom.js';
import { icono } from '../ui/iconos.js';
import { markdownAHTML } from '../ui/markdown.js';
import { leccionDeQuest } from '../nucleo/lecciones.js';
import { htmlLeccion } from './leccion.js';

export function htmlQuest(perfil, q, { mostrarMateria = false } = {}) {
  const m = materiaPorId(perfil, q.materiaId);
  const tieneApunte = Boolean(q.apunte?.trim());
  return `
    <li class="quest ${q.hecha ? 'quest--hecha' : ''}" style="--color-materia:${colorSeguro(m.color)}">
      <label class="quest__check">
        <input type="checkbox" data-quest="${esc(q.id)}" ${q.hecha ? 'checked' : ''}>
        <span class="casilla" aria-hidden="true"></span>
        <span class="quest__texto">
          ${mostrarMateria ? `<span class="quest__materia">${esc(m.nombre)}</span>` : ''}
          <span class="quest__titulo">${esc(q.titulo)}</span>
        </span>
      </label>
      <button type="button" class="boton-icono quest__abrir ${tieneApunte ? 'quest__abrir--con-apunte' : ''}"
              data-abrir-quest="${esc(q.id)}" title="${tieneApunte ? 'Ver apuntes' : 'Escribir apuntes'}"
              aria-label="${tieneApunte ? 'Ver apuntes' : 'Escribir apuntes'}: ${esc(q.titulo)}">${icono('pluma')}</button>
    </li>`;
}

/** Conecta checkboxes y botones de apuntes dentro de un contenedor (delegación de eventos). */
export function conectarQuests(contenedor) {
  contenedor.addEventListener('change', (e) => {
    const casilla = e.target.closest('input[data-quest]');
    if (casilla) marcarQuest(casilla.dataset.quest, casilla.checked);
  });
  contenedor.addEventListener('click', (e) => {
    const boton = e.target.closest('[data-abrir-quest]');
    if (boton) abrirQuest(boton.dataset.abrirQuest);
  });
}

/** Lee "semana desde/hasta" de un formulario. Vacío = sin semana. */
function leerSemanas(form) {
  let desde = form.desde.value ? Number(form.desde.value) : null;
  let hasta = form.hasta.value ? Number(form.hasta.value) : desde;
  if (desde == null && hasta != null) desde = hasta;
  if (desde != null && hasta < desde) [desde, hasta] = [hasta, desde];
  return { semanaDesde: desde, semanaHasta: hasta };
}

const camposSemanas = (desde, hasta) => `
  <div class="fila-campos">
    <label class="campo"><span>Semana desde</span><input name="desde" type="number" min="1" max="99" value="${desde ?? ''}" inputmode="numeric"></label>
    <label class="campo"><span>Semana hasta</span><input name="hasta" type="number" min="1" max="99" value="${hasta ?? ''}" inputmode="numeric"></label>
  </div>`;

/** Diálogo de una quest: apuntes con vista previa + edición del título y las semanas. */
export function abrirQuest(id) {
  const perfil = perfilActual();
  const q = perfil.quests.find((x) => x.id === id);
  if (!q) return;
  const m = materiaPorId(perfil, q.materiaId);
  let borrada = false;
  let area = null; // referencia al <textarea> de este diálogo (se completa al abrir)

  abrirDialogo({
    clase: 'dialogo--ancho',
    etiqueta: q.titulo,
    html: `
      <form class="formulario">
        <p class="dialogo__supra" style="--color-materia:${colorSeguro(m.color)}">${esc(m.nombre)} · ${q.hecha ? 'Completada' : `+${XP_POR_QUEST} XP al completarla`}</p>
        <h2 class="dialogo__titulo">${esc(q.titulo)}</h2>

        <div class="pestanas" role="tablist" aria-label="Contenido de la quest">
          <button type="button" role="tab" class="pestana" aria-selected="false" data-pestana="leccion" hidden>Lección</button>
          <button type="button" role="tab" class="pestana" aria-selected="true" data-pestana="escribir">Mi apunte</button>
          <button type="button" role="tab" class="pestana" aria-selected="false" data-pestana="ver">Vista previa</button>
        </div>
        <div class="leccion" hidden><p class="nota">Cargando la lección…</p></div>
        <div class="apunte">
          <textarea name="apunte" rows="11" aria-label="Apunte del tema"
            placeholder="Tu resumen del tema…&#10;&#10;# Idea principal&#10;- punto clave&#10;**importante**">${esc(q.apunte)}</textarea>
          <div class="apunte__vista md" hidden></div>
          <p class="apunte__ayuda">
            <code># título</code> <code>**negrita**</code> <code>*cursiva*</code> <code>- lista</code> <code>\`código\`</code>
            <span class="apunte__guardado" aria-live="polite"></span>
          </p>
        </div>

        <details class="plegable">
          <summary>Editar quest</summary>
          <label class="campo"><span>Título</span><input name="titulo" value="${esc(q.titulo)}" required maxlength="120"></label>
          ${camposSemanas(q.semanaDesde, q.semanaHasta)}
          <button type="button" class="boton boton--peligro boton--chico" data-accion="borrar">${icono('basura')} Borrar quest</button>
        </details>

        <div class="dialogo__acciones">
          <button type="submit" class="boton boton--principal">Listo</button>
        </div>
      </form>`,
    alAbrir: (dialogo) => {
      const form = dialogo.querySelector('form');
      area = form.apunte;
      const vista = dialogo.querySelector('.apunte__vista');
      const aviso = dialogo.querySelector('.apunte__guardado');

      // Autoguardado: medio segundo después de que dejás de escribir.
      const guardarDemorado = debounce(() => {
        guardarApunte(id, area.value);
        aviso.textContent = 'Guardado ✓';
      }, 500);
      let interactuo = false; // si ya tocaste algo, no te cambiamos de pestaña al llegar la lección
      area.addEventListener('input', () => {
        interactuo = true;
        aviso.textContent = 'Escribiendo…';
        guardarDemorado();
      });

      // Tres pestañas: Lección / Mi apunte / Vista previa.
      const panelLeccion = dialogo.querySelector('.leccion');
      const panelApunte = dialogo.querySelector('.apunte');
      const mostrar = (cual) => {
        for (const b of dialogo.querySelectorAll('[data-pestana]')) b.setAttribute('aria-selected', String(b.dataset.pestana === cual));
        panelLeccion.hidden = cual !== 'leccion';
        panelApunte.hidden = cual === 'leccion';
        vista.innerHTML = cual === 'ver' ? (markdownAHTML(area.value) || '<p class="nota">Todavía no escribiste nada.</p>') : '';
        vista.hidden = cual !== 'ver';
        area.hidden = cual === 'ver';
      };
      dialogo.querySelector('.pestanas').addEventListener('click', (e) => {
        const pestana = e.target.closest('[data-pestana]');
        if (!pestana) return;
        interactuo = true;
        mostrar(pestana.dataset.pestana);
      });

      // La lección se descarga aparte (fetch). Si existe, aparece su pestaña y se abre primero.
      leccionDeQuest(q).then((leccion) => {
        if (!leccion || !dialogo.isConnected) return;
        panelLeccion.innerHTML = htmlLeccion(leccion);
        dialogo.querySelector('[data-pestana="leccion"]').hidden = false;
        if (!interactuo && !q.apunte?.trim()) mostrar('leccion');
      });

      dialogo.querySelector('[data-accion="borrar"]').addEventListener('click', async () => {
        const ok = await confirmar(`Se borra "${q.titulo}" con su apunte${q.hecha ? ` y se descuentan ${XP_POR_QUEST} XP` : ''}.`,
          { titulo: '¿Borrar quest?', aceptar: 'Borrar', peligro: true });
        if (!ok) return;
        borrada = true;
        dialogo.close();
        borrarQuest(id);
      });

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const titulo = form.titulo.value.trim();
        const semanas = leerSemanas(form);
        if (titulo && (titulo !== q.titulo || semanas.semanaDesde !== q.semanaDesde || semanas.semanaHasta !== q.semanaHasta)) {
          editarQuest(id, { titulo, ...semanas });
        }
        dialogo.close('ok');
      });
    },
    alCerrar: () => {
      if (borrada) return;
      // Guardamos lo último que escribiste (por si cerraste antes del autoguardado)
      // y revisamos logros ("Escriba"); esto también redibuja la pantalla.
      if (area) guardarApunte(id, area.value);
      revisarLogros();
    },
  });
}

/** Diálogo para crear una quest nueva en una materia. */
export function abrirNuevaQuest(materiaId, semanaSugerida = null) {
  const m = materiaPorId(perfilActual(), materiaId);
  abrirDialogo({
    etiqueta: 'Nueva quest',
    html: `
      <form class="formulario">
        <p class="dialogo__supra" style="--color-materia:${colorSeguro(m.color)}">${esc(m.nombre)}</p>
        <h2 class="dialogo__titulo">Nueva quest</h2>
        <label class="campo"><span>Tema</span><input name="titulo" required maxlength="120" placeholder="Ej: Recursión"></label>
        ${camposSemanas(semanaSugerida, semanaSugerida)}
        <div class="dialogo__acciones">
          <button type="button" class="boton boton--fantasma" data-cerrar>Cancelar</button>
          <button type="submit" class="boton boton--principal">Agregar</button>
        </div>
      </form>`,
    alAbrir: (dialogo) => {
      const form = dialogo.querySelector('form');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        dialogo.close('ok');
        crearQuest({ materiaId, titulo: form.titulo.value.trim(), ...leerSemanas(form) });
      });
    },
  });
}
