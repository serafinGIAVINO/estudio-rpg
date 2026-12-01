// Diálogo "Registrar sesión": materia, tema, minutos y día.

import { perfilActual } from '../nucleo/estado.js';
import { registrarSesion } from '../nucleo/juego.js';
import { temasSugeridos } from '../nucleo/consultas.js';
import { XP_POR_MINUTO } from '../nucleo/xp.js';
import { hoyISO } from '../nucleo/fechas.js';
import { abrirDialogo, esc, opcionesMaterias } from '../ui/dom.js';
import { toast } from '../ui/fx.js';

const ATAJOS_MINUTOS = [15, 25, 45, 60, 90, 120];

/** La última materia que estudiaste (para preseleccionarla). */
function ultimaMateria(perfil) {
  const ultima = perfil.sesiones.at(-1)?.materiaId;
  return perfil.materias.some((m) => m.id === ultima) ? ultima : null;
}

export function abrirRegistrarSesion({ fecha = hoyISO(), materiaId = null } = {}) {
  const perfil = perfilActual();
  if (!perfil.materias.length) {
    toast('Primero agregá una materia en Ajustes.', { tipo: 'error' });
    location.hash = '#/ajustes';
    return;
  }
  const hoy = hoyISO();
  const inicial = materiaId ?? ultimaMateria(perfil) ?? perfil.materias[0].id;

  abrirDialogo({
    etiqueta: 'Registrar sesión',
    html: `
      <form class="formulario">
        <h2 class="dialogo__titulo">Registrar sesión</h2>
        <label class="campo">
          <span>Materia</span>
          <select name="materia" required>${opcionesMaterias(perfil.materias, inicial)}</select>
        </label>
        <label class="campo">
          <span>Tema</span>
          <input name="tema" required maxlength="120" autocomplete="off" list="temas-sesion" placeholder="Ej: Vectores: búsqueda">
          <datalist id="temas-sesion"></datalist>
        </label>
        <fieldset class="campo">
          <legend>Minutos</legend>
          <div class="chips" role="group" aria-label="Atajos de minutos">
            ${ATAJOS_MINUTOS.map((n) => `<button type="button" class="chip" data-min="${n}">${n}</button>`).join('')}
          </div>
          <input name="minutos" type="number" min="1" max="720" step="1" value="30" required inputmode="numeric" aria-label="Minutos estudiados">
        </fieldset>
        <label class="campo">
          <span>Día</span>
          <input name="fecha" type="date" value="${esc(fecha)}" max="${hoy}" required>
        </label>
        <p class="xp-previa">Vas a ganar <strong data-xp-previa>0</strong> XP</p>
        <div class="dialogo__acciones">
          <button type="button" class="boton boton--fantasma" data-cerrar>Cancelar</button>
          <button type="submit" class="boton boton--principal">Guardar</button>
        </div>
      </form>`,
    alAbrir: (dialogo) => {
      const form = dialogo.querySelector('form');

      const actualizarTemas = () => {
        dialogo.querySelector('#temas-sesion').innerHTML = temasSugeridos(perfil, form.materia.value)
          .map((t) => `<option value="${esc(t)}"></option>`).join('');
      };
      const actualizarXP = () => {
        const minutos = Math.max(0, Math.round(Number(form.minutos.value) || 0));
        dialogo.querySelector('[data-xp-previa]').textContent = (minutos * XP_POR_MINUTO).toLocaleString('es-AR');
        for (const chip of dialogo.querySelectorAll('[data-min]')) {
          chip.classList.toggle('chip--activo', Number(chip.dataset.min) === minutos);
        }
      };

      form.materia.addEventListener('change', actualizarTemas);
      form.minutos.addEventListener('input', actualizarXP);
      dialogo.querySelector('.chips').addEventListener('click', (e) => {
        const chip = e.target.closest('[data-min]');
        if (!chip) return;
        form.minutos.value = chip.dataset.min;
        actualizarXP();
      });

      // El navegador ya validó required/min/max antes de disparar "submit".
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const datos = {
          materiaId: form.materia.value,
          tema: form.tema.value,
          minutos: Math.round(Number(form.minutos.value)),
          fecha: form.fecha.value && form.fecha.value <= hoy ? form.fecha.value : hoy,
          origen: 'manual',
        };
        dialogo.close('ok'); // cerramos primero, así la animación de XP se ve
        registrarSesion(datos);
      });

      actualizarTemas();
      actualizarXP();
    },
  });
}
