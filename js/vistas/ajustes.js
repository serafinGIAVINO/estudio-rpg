// Ajustes: jugador y perfiles, materias, fechas del plan, modo concentración y backup.

import { perfilActual, cambiar, activarPerfil } from '../nucleo/estado.js';
import { listaJugadores, renombrarJugador, borrarJugador } from '../nucleo/perfiles.js';
import { crearMateria, editarMateria, borrarMateria } from '../nucleo/juego.js';
import { aplicarPlan } from '../nucleo/plan.js';
import { exportarTodo } from '../nucleo/almacenamiento.js';
import { hoyISO } from '../nucleo/fechas.js';
import {
  esc, colorSeguro, confirmar, descargarJSON, leerArchivoJSON,
} from '../ui/dom.js';
import { icono } from '../ui/iconos.js';
import { toast } from '../ui/fx.js';
import { tocarCampana } from '../ui/sonido.js';
import { abrirNuevoJugador, importarBackupDesdeArchivo } from './bienvenida.js';

const COLORES_SUGERIDOS = ['#3ef0ff', '#ff5fd2', '#ffd23e', '#4dff9a', '#8f5bff', '#ff8a3e', '#5b9dff'];

/** <input type="color"> solo acepta "#rrggbb": expandimos "#abc" → "#aabbcc". */
function hex6(color) {
  const c = colorSeguro(color);
  return c.length === 4 ? `#${[...c.slice(1)].map((x) => x + x).join('')}` : c;
}

export function renderAjustes(raiz) {
  const perfil = perfilActual();
  const jugadores = listaJugadores();
  const { plan } = perfil;
  const colorNuevo = COLORES_SUGERIDOS[perfil.materias.length % COLORES_SUGERIDOS.length];

  raiz.innerHTML = `
    <div class="pantalla ajustes">
      <header class="pantalla__cabecera"><h1 class="titulo-pantalla">Ajustes</h1></header>

      <section class="panel" aria-labelledby="aj-jugador">
        <h2 class="titulo-seccion" id="aj-jugador">Jugador</h2>
        <form class="fila-form" data-form="nombre">
          <label class="campo"><span>Tu nombre</span><input name="nombre" value="${esc(perfil.nombre)}" required maxlength="30"></label>
          <button type="submit" class="boton boton--secundario">Guardar</button>
        </form>

        <h3 class="subtitulo">Jugadores en este navegador</h3>
        <ul class="lista-filas">
          ${jugadores.map((j) => `
            <li class="fila">
              <span class="fila__nombre">${icono('jugador')} ${esc(j.nombre)}</span>
              ${j.id === perfil.id
                ? '<span class="insignia">Jugando</span>'
                : `<button type="button" class="boton boton--fantasma boton--chico" data-usar-jugador="${esc(j.id)}">Cambiar</button>`}
              <button type="button" class="boton-icono" data-borrar-jugador="${esc(j.id)}" aria-label="Borrar a ${esc(j.nombre)}">${icono('basura')}</button>
            </li>`).join('')}
        </ul>
        <button type="button" class="boton boton--secundario" data-accion="nuevo-jugador">${icono('mas')} Nuevo jugador</button>
      </section>

      <section class="panel" aria-labelledby="aj-materias">
        <h2 class="titulo-seccion" id="aj-materias">Materias</h2>
        <p class="nota">Cada jugador tiene las suyas. Borrar una materia borra sus quests y jefes, pero no tus sesiones ni tu XP.</p>
        <ul class="lista-filas">
          ${perfil.materias.map((m) => `
            <li>
              <form class="fila-materia" data-form="materia" data-id="${esc(m.id)}">
                <input type="color" name="color" value="${hex6(m.color)}" aria-label="Color de ${esc(m.nombre)}">
                <input name="nombre" value="${esc(m.nombre)}" required maxlength="40" aria-label="Nombre de la materia">
                <button type="submit" class="boton boton--fantasma boton--chico">Guardar</button>
                <button type="button" class="boton-icono" data-borrar-materia="${esc(m.id)}" aria-label="Borrar ${esc(m.nombre)}">${icono('basura')}</button>
              </form>
            </li>`).join('')}
        </ul>
        <form class="fila-materia fila-materia--nueva" data-form="nueva-materia">
          <input type="color" name="color" value="${colorNuevo}" aria-label="Color de la nueva materia">
          <input name="nombre" required maxlength="40" placeholder="Nueva materia (ej: Microeconomía)" aria-label="Nombre de la nueva materia">
          <button type="submit" class="boton boton--secundario boton--chico">${icono('mas')} Agregar</button>
        </form>
      </section>

      <section class="panel" aria-labelledby="aj-plan">
        <h2 class="titulo-seccion" id="aj-plan">Plan de estudio</h2>
        <form class="formulario" data-form="plan">
          <label class="campo"><span>Nombre del plan</span><input name="nombre" maxlength="80" value="${esc(plan.nombre)}" placeholder="Ej: Primer cuatrimestre"></label>
          <div class="fila-campos">
            <label class="campo"><span>Empieza</span><input name="inicio" type="date" value="${esc(plan.inicio ?? '')}"></label>
            <label class="campo"><span>Termina</span><input name="fin" type="date" value="${esc(plan.fin ?? '')}"></label>
          </div>
          <p class="nota">La semana 1 arranca el día de inicio. Las quests se ubican por número de semana.</p>
          <button type="submit" class="boton boton--secundario">Guardar fechas</button>
        </form>
        <div class="fila-botones">
          <button type="button" class="boton boton--fantasma boton--chico" data-accion="elegir-plan">Importar plan (.json)</button>
          <a class="boton boton--fantasma boton--chico" href="data/plan-serafin.json" target="_blank" rel="noopener">Ver un plan de ejemplo</a>
          <input type="file" accept=".json,application/json" data-archivo="plan" hidden>
        </div>
      </section>

      <section class="panel" aria-labelledby="aj-foco">
        <h2 class="titulo-seccion" id="aj-foco">Modo concentración</h2>
        <form class="formulario" data-form="foco">
          <div class="fila-campos">
            <label class="campo"><span>Estudio (min)</span><input name="estudio" type="number" min="1" max="180" required value="${perfil.ajustes.pomodoro.estudio}" inputmode="numeric"></label>
            <label class="campo"><span>Descanso (min)</span><input name="descanso" type="number" min="0" max="60" required value="${perfil.ajustes.pomodoro.descanso}" inputmode="numeric"></label>
          </div>
          <label class="interruptor"><input type="checkbox" name="sonido" ${perfil.ajustes.sonido ? 'checked' : ''}><span>Sonido al terminar cada bloque</span></label>
          <div class="fila-botones">
            <button type="submit" class="boton boton--secundario">Guardar</button>
            <button type="button" class="boton boton--fantasma" data-accion="probar-sonido">Probar sonido</button>
          </div>
        </form>
      </section>

      <section class="panel panel--alerta" aria-labelledby="aj-backup">
        <h2 class="titulo-seccion" id="aj-backup">Backup</h2>
        <p>Tus datos viven <strong>solo en este navegador</strong>. Si borrás los datos de navegación, se pierden. Descargá un backup cada tanto (por ejemplo, los domingos) y guardalo en Drive.</p>
        <div class="fila-botones">
          <button type="button" class="boton boton--principal" data-accion="exportar">Exportar backup</button>
          <button type="button" class="boton boton--secundario" data-accion="elegir-backup">Importar backup</button>
          <input type="file" accept=".json,application/json" data-archivo="backup" hidden>
        </div>
        <p class="nota">El backup incluye a todos los jugadores. Al importarlo, los jugadores que ya existen se reemplazan por la versión del archivo.</p>
      </section>
    </div>`;

  const pantalla = raiz.querySelector('.pantalla');

  // ----- Formularios (un solo "submit" para todos, según data-form) -----
  pantalla.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    switch (form.dataset.form) {
      case 'nombre':
        renombrarJugador(form.nombre.value.trim());
        toast('Nombre guardado.', { tipo: 'exito' });
        break;
      case 'materia':
        editarMateria(form.dataset.id, { nombre: form.nombre.value.trim(), color: form.color.value });
        toast('Materia guardada.', { tipo: 'exito' });
        break;
      case 'nueva-materia':
        crearMateria({ nombre: form.nombre.value.trim(), color: form.color.value });
        break;
      case 'plan': {
        const inicio = form.inicio.value || null;
        let fin = form.fin.value || null;
        if (inicio && fin && fin < inicio) {
          toast('La fecha de fin es anterior a la de inicio.', { tipo: 'error' });
          return;
        }
        cambiar((p) => { p.plan = { nombre: form.nombre.value.trim(), inicio, fin }; });
        toast('Plan guardado.', { tipo: 'exito' });
        break;
      }
      case 'foco':
        cambiar((p) => {
          p.ajustes.pomodoro = { estudio: Number(form.estudio.value), descanso: Number(form.descanso.value) };
          p.ajustes.sonido = form.sonido.checked;
        });
        toast('Ajustes guardados.', { tipo: 'exito' });
        break;
      default:
    }
  });

  // ----- Botones -----
  pantalla.addEventListener('click', async (e) => {
    const el = e.target.closest('button, [data-accion]');
    if (!el) return;
    const accion = el.dataset.accion;

    if (accion === 'nuevo-jugador') abrirNuevoJugador();
    if (accion === 'probar-sonido') tocarCampana('estudio');
    if (accion === 'elegir-plan') pantalla.querySelector('[data-archivo="plan"]').click();
    if (accion === 'elegir-backup') pantalla.querySelector('[data-archivo="backup"]').click();
    if (accion === 'exportar') {
      descargarJSON(exportarTodo(), `estudio-rpg-backup-${hoyISO()}.json`);
      toast('Backup descargado. Guardalo en un lugar seguro.', { tipo: 'exito' });
    }

    if (el.dataset.usarJugador) activarPerfil(el.dataset.usarJugador);

    if (el.dataset.borrarJugador) {
      const j = jugadores.find((x) => x.id === el.dataset.borrarJugador);
      const ok = await confirmar(`Se borran TODOS los datos de ${j.nombre} en este navegador. Si los querés conservar, exportá un backup antes.`,
        { titulo: `¿Borrar a ${j.nombre}?`, aceptar: 'Borrar jugador', peligro: true });
      if (ok) borrarJugador(j.id);
    }

    if (el.dataset.borrarMateria) {
      const m = perfil.materias.find((x) => x.id === el.dataset.borrarMateria);
      const cuantas = perfil.quests.filter((q) => q.materiaId === m.id).length;
      const ok = await confirmar(`Se borran ${m.nombre}, sus ${cuantas} quests (con apuntes) y sus jefes. Tus sesiones y tu XP se conservan.`,
        { titulo: '¿Borrar materia?', aceptar: 'Borrar', peligro: true });
      if (ok) borrarMateria(m.id);
    }
  });

  // ----- Archivos -----
  pantalla.addEventListener('change', async (e) => {
    const input = e.target.closest('input[type="file"]');
    const archivo = input?.files?.[0];
    if (!archivo) return;
    input.value = ''; // así se puede elegir el mismo archivo de nuevo

    if (input.dataset.archivo === 'backup') {
      const ok = await confirmar('Los jugadores del archivo reemplazan a los que tengan el mismo id. ¿Seguimos?', { titulo: 'Importar backup', aceptar: 'Importar' });
      if (ok) importarBackupDesdeArchivo(archivo);
    }
    if (input.dataset.archivo === 'plan') {
      try {
        const nuevoPlan = await leerArchivoJSON(archivo);
        cambiar((p) => aplicarPlan(p, nuevoPlan));
        toast('Plan importado: se agregaron sus materias y quests.', { tipo: 'exito' });
      } catch (error) {
        toast(error.message, { tipo: 'error', duracion: 6000 });
      }
    }
  });
}
