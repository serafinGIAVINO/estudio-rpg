// Calendario de racha, estilo "grilla de contribuciones":
// cada columna es una semana (lunes arriba), cada cuadrito un día, y el color
// es más intenso cuantos más minutos estudiaste. Tocando un día se ve el detalle.

import { perfilActual } from '../nucleo/estado.js';
import { minutosPorDia } from '../nucleo/racha.js';
import { materiaPorId, sesionesDelDia } from '../nucleo/consultas.js';
import { borrarSesion } from '../nucleo/juego.js';
import { XP_POR_MINUTO } from '../nucleo/xp.js';
import {
  hoyISO, sumarDias, lunesDe, diaSemana, desdeISO, mesCorto, formatoLargo, formatoMinutos,
} from '../nucleo/fechas.js';
import { esc, colorSeguro, confirmar } from '../ui/dom.js';
import { abrirRegistrarSesion } from './sesion.js';

const SEMANAS_ATRAS = 17;     // semanas anteriores a la actual que se muestran
const SEMANAS_ADELANTE = 16;  // máximo hacia el futuro (para ver hasta el fin del plan)

let diaSeleccionado = null;   // se recuerda entre redibujos

/** Intensidad del color según los minutos (0 a 4). */
export function nivelDeMinutos(min) {
  if (min <= 0) return 0;
  if (min < 30) return 1;
  if (min < 60) return 2;
  if (min < 120) return 3;
  return 4;
}

const ORIGENES = { manual: '', pomodoro: 'Foco', 'pomodoro-parcial': 'Foco (parcial)' };

function htmlDetalle(perfil, fecha) {
  const sesiones = sesionesDelDia(perfil, fecha);
  const total = sesiones.reduce((t, s) => t + s.minutos, 0);
  const lista = sesiones.length
    ? `<ul class="detalle-dia__lista">${sesiones.map((s) => {
      const m = materiaPorId(perfil, s.materiaId);
      return `
        <li class="detalle-dia__sesion" style="--color-materia:${colorSeguro(m.color)}">
          <span class="detalle-dia__materia">${esc(m.nombre)}</span>
          <span class="detalle-dia__tema">${esc(s.tema)}</span>
          <span class="detalle-dia__min">${formatoMinutos(s.minutos)}${ORIGENES[s.origen] ? ` · ${ORIGENES[s.origen]}` : ''}</span>
          <button type="button" class="boton-texto" data-borrar-sesion="${esc(s.id)}" aria-label="Borrar sesión ${esc(s.tema)}">Borrar</button>
        </li>`;
    }).join('')}</ul>`
    : '<p class="detalle-dia__vacio">Ese día no registraste estudio.</p>';

  return `
    <div class="detalle-dia__cabecera">
      <h3 class="detalle-dia__fecha">${formatoLargo(fecha)}${fecha === hoyISO() ? ' (hoy)' : ''}</h3>
      <span class="detalle-dia__total">${total ? formatoMinutos(total) : '—'}</span>
    </div>
    ${lista}
    <button type="button" class="boton boton--fantasma boton--chico" data-registrar-dia="${fecha}">+ Registrar en este día</button>`;
}

export function htmlCalendario(perfil) {
  const hoy = hoyISO();
  if (!diaSeleccionado || diaSeleccionado > hoy) diaSeleccionado = hoy;
  const dias = minutosPorDia(perfil.sesiones);

  const lunesActual = lunesDe(hoy);
  const inicio = sumarDias(lunesActual, -7 * SEMANAS_ATRAS);
  let fin = sumarDias(lunesActual, 6);
  // Si el plan termina más adelante, mostramos también esas semanas (vacías).
  if (perfil.plan?.fin && perfil.plan.fin > fin) {
    const tope = sumarDias(lunesActual, 7 * SEMANAS_ADELANTE + 6);
    fin = sumarDias(lunesDe(perfil.plan.fin), 6);
    if (fin > tope) fin = tope;
  }

  let celdas = '';
  let meses = '';
  let columna = 0;
  for (let d = inicio; d <= fin; d = sumarDias(d, 1)) {
    if (diaSemana(d) === 0) {
      // Etiqueta del mes en la columna donde cae el día 1 (el lunes es del 1 al 7).
      const dia = desdeISO(d).getDate();
      const poner = columna === 0 ? dia <= 21 : dia <= 7;
      meses += `<span>${poner ? mesCorto(d) : ''}</span>`;
      columna++;
    }
    const min = dias.get(d) ?? 0;
    const futuro = d > hoy;
    const clases = [
      'cal__dia', `nivel-${nivelDeMinutos(min)}`,
      d === hoy && 'es-hoy', d === diaSeleccionado && 'seleccionado', futuro && 'futuro',
      perfil.plan?.inicio && d >= perfil.plan.inicio && (!perfil.plan.fin || d <= perfil.plan.fin) && 'en-plan',
    ].filter(Boolean).join(' ');
    celdas += futuro
      ? `<span class="${clases}" aria-hidden="true"></span>`
      : `<button type="button" class="${clases}" data-dia="${d}" aria-pressed="${d === diaSeleccionado}"
           aria-label="${formatoLargo(d)}: ${min ? formatoMinutos(min) : 'sin estudio'}"></button>`;
  }

  return `
    <div class="cal">
      <div class="cal__scroll">
        <div class="cal__lienzo">
          <span></span>
          <div class="cal__meses" aria-hidden="true">${meses}</div>
          <div class="cal__dias-semana" aria-hidden="true"><span>L</span><span></span><span>X</span><span></span><span>V</span><span></span><span>D</span></div>
          <div class="cal__grilla" role="group" aria-label="Días de estudio">${celdas}</div>
        </div>
      </div>
      <div class="cal__leyenda" aria-hidden="true">
        <span>Menos</span>
        ${[0, 1, 2, 3, 4].map((n) => `<i class="cal__dia nivel-${n}"></i>`).join('')}
        <span>Más</span>
        ${perfil.plan?.inicio ? '<span class="cal__leyenda-plan"><i class="cal__dia en-plan"></i> días del plan</span>' : ''}
      </div>
      <div class="detalle-dia" aria-live="polite">${htmlDetalle(perfil, diaSeleccionado)}</div>
    </div>`;
}

/** Conecta los clics del calendario. `contenedor` es el elemento que contiene a .cal */
export function conectarCalendario(contenedor) {
  const scroll = contenedor.querySelector('.cal__scroll');
  const hoyEl = contenedor.querySelector('.es-hoy');
  // Hacemos scroll horizontal para que "hoy" quede a la vista (a la derecha).
  if (scroll && hoyEl) scroll.scrollLeft = hoyEl.offsetLeft - scroll.clientWidth + 48;

  contenedor.addEventListener('click', async (e) => {
    const celda = e.target.closest('[data-dia]');
    if (celda) {
      diaSeleccionado = celda.dataset.dia;
      for (const c of contenedor.querySelectorAll('.cal__dia.seleccionado')) {
        c.classList.remove('seleccionado');
        c.setAttribute('aria-pressed', 'false');
      }
      celda.classList.add('seleccionado');
      celda.setAttribute('aria-pressed', 'true');
      contenedor.querySelector('.detalle-dia').innerHTML = htmlDetalle(perfilActual(), diaSeleccionado);
      return;
    }

    const registrar = e.target.closest('[data-registrar-dia]');
    if (registrar) {
      abrirRegistrarSesion({ fecha: registrar.dataset.registrarDia });
      return;
    }

    const borrar = e.target.closest('[data-borrar-sesion]');
    if (borrar) {
      const sesion = perfilActual().sesiones.find((s) => s.id === borrar.dataset.borrarSesion);
      if (!sesion) return;
      const ok = await confirmar(
        `Se borra "${sesion.tema}" (${formatoMinutos(sesion.minutos)}) y se descuentan ${sesion.minutos * XP_POR_MINUTO} XP.`,
        { titulo: '¿Borrar sesión?', aceptar: 'Borrar', peligro: true },
      );
      if (ok) borrarSesion(sesion.id);
    }
  });
}
