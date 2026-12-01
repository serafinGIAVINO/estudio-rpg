// Punto de entrada de la app.
//
// Responsabilidades:
//   1. Ruteo: decide qué pantalla mostrar según la URL (#/inicio, #/misiones…).
//   2. Dibuja la barra superior y la navegación.
//   3. Conecta los eventos del juego con los efectos (XP flotante, subir de nivel…).
//   4. Mantiene el "reloj global" del modo concentración y su sonido.

import { on, perfilActual, activarPerfil } from './nucleo/estado.js';
import { leerIndice, almacenamientoDisponible } from './nucleo/almacenamiento.js';
import { xpTotal, nivelDesdeXP } from './nucleo/xp.js';
import { tickFoco, restanteMs } from './nucleo/pomodoro.js';
import { materiaPorId } from './nucleo/consultas.js';
import { hoyISO, formatoReloj } from './nucleo/fechas.js';
import { esc, abrirDialogo } from './ui/dom.js';
import { icono } from './ui/iconos.js';
import { avatarSVG } from './ui/avatar.js';
import {
  toast, xpFlotante, encolar, celebrarNivel, celebrarLogro, celebrarJefe,
} from './ui/fx.js';
import {
  prepararAudio, audioListo, programarCampana, tocarCampana,
} from './ui/sonido.js';
import { renderInicio } from './vistas/inicio.js';
import { renderMisiones } from './vistas/misiones.js';
import { renderFoco } from './vistas/foco.js';
import { renderJefes } from './vistas/jefes.js';
import { renderLogros } from './vistas/logros.js';
import { renderAjustes } from './vistas/ajustes.js';
import { renderBienvenida } from './vistas/bienvenida.js';
import { abrirJugadores } from './vistas/jugadores.js';
import { renderAyuda } from './vistas/ayuda.js';
import { renderEntrenamiento } from './vistas/entrenamiento.js';
import { renderCartas } from './vistas/cartas.js';

/**
 * Registro de pantallas. Para sumar una nueva:
 *   1. crear js/vistas/algo.js con una función render(raiz, parametros)
 *   2. agregar una línea acá. La navegación se arma sola.
 * `principal: true` = aparece en la barra de abajo del celular; las demás van en "Más".
 * `enNav: false`    = no aparece en la navegación (se abre desde otra pantalla).
 * `padre`           = qué sección de la barra se marca cuando estás en esa pantalla.
 */
const VISTAS = {
  inicio: { titulo: 'Inicio', icono: 'casa', principal: true, render: renderInicio },
  misiones: { titulo: 'Misiones', icono: 'bandera', principal: true, render: renderMisiones },
  entrenar: { titulo: 'Entrenar', icono: 'espada', principal: true, render: renderEntrenamiento },
  cartas: { titulo: 'Cartas', icono: 'cartas', principal: true, render: renderCartas },
  // Foco se abre desde Inicio (o desde el temporizador chiquito de arriba si hay un bloque en curso).
  foco: { titulo: 'Foco', icono: 'reloj', enNav: false, padre: 'inicio', render: renderFoco },
  jefes: { titulo: 'Jefes', icono: 'calavera', render: renderJefes },
  logros: { titulo: 'Logros', icono: 'trofeo', render: renderLogros },
  ayuda: { titulo: 'Cómo funciona', icono: 'libro', render: renderAyuda },
  ajustes: { titulo: 'Ajustes', icono: 'engranaje', render: renderAjustes },
};

const elVista = document.getElementById('vista');
const elNav = document.getElementById('navegacion');
const elBarra = document.getElementById('barra-superior');

let vistaActual = null;   // nombre de la pantalla que está dibujada
let limpiarVista = null;  // función que devuelve una vista para limpiar (ej.: intervalos)

/** "#/entrenar?tipo=oc-bases" → "entrenar" */
function rutaActual() {
  const ruta = location.hash.replace(/^#\/?/, '').split('?')[0] || 'inicio';
  return VISTAS[ruta] ? ruta : 'inicio';
}

/** "#/entrenar?tipo=oc-bases&nivel=2" → URLSearchParams { tipo, nivel } */
function parametrosRuta() {
  return new URLSearchParams(location.hash.split('?')[1] ?? '');
}

// ---------- Barra superior y navegación ----------

const enNavegacion = () => Object.entries(VISTAS).filter(([, v]) => v.enNav !== false);

function dibujarNavegacion() {
  elNav.innerHTML = `${enNavegacion().map(([id, v]) => `
    <a class="nav__item ${v.principal ? '' : 'nav__item--secundario'}" href="#/${id}" data-ruta="${id}">${icono(v.icono)}<span>${v.titulo}</span></a>`).join('')}
    <button type="button" class="nav__item nav__mas" data-accion="mas" aria-haspopup="dialog">${icono('puntos')}<span>Más</span></button>`;
}

function marcarNavegacion(ruta) {
  const seccion = VISTAS[ruta].padre ?? ruta; // en Foco se marca Inicio
  for (const a of elNav.querySelectorAll('a')) {
    if (a.dataset.ruta === seccion) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  // En el celu, si estás en una pantalla secundaria, se marca "Más".
  elNav.querySelector('.nav__mas').classList.toggle('nav__mas--activo', !VISTAS[seccion].principal);
}

/** Menú "Más" (celular): las pantallas que no entran en la barra de abajo. */
function abrirMenuMas() {
  abrirDialogo({
    clase: 'dialogo--menu',
    etiqueta: 'Más secciones',
    html: `
      <h2 class="dialogo__titulo">Más</h2>
      <ul class="lista-filas">
        ${enNavegacion().filter(([, v]) => !v.principal).map(([id, v]) => `
          <li><a class="boton boton--fantasma boton--ancho" href="#/${id}" data-cerrar>${icono(v.icono)} ${v.titulo}</a></li>`).join('')}
      </ul>`,
  });
}

elNav.addEventListener('click', (e) => {
  if (e.target.closest('[data-accion="mas"]')) abrirMenuMas();
});

function dibujarBarraSuperior() {
  const perfil = perfilActual();
  if (!perfil) {
    elBarra.innerHTML = '<span class="marca">Estudio<b>RPG</b></span>';
    return;
  }
  const nivel = nivelDesdeXP(xpTotal(perfil)).nivel;
  elBarra.innerHTML = `
    <span class="marca">Estudio<b>RPG</b></span>
    <a class="mini-foco" href="#/foco" hidden>${icono('reloj')}<span data-mini-foco></span></a>
    <button type="button" class="jugador-chip" data-accion="jugadores" aria-haspopup="dialog" aria-label="Jugador ${esc(perfil.nombre)}, nivel ${nivel}. Jugadores">
      ${avatarSVG(nivel, { clase: 'avatar--mini' })}
      <span class="jugador-chip__nombre">${esc(perfil.nombre)}</span>
      <span class="jugador-chip__nivel">NV ${nivel}</span>
    </button>`;
  actualizarMiniFoco();
}

// El chip con tu nombre abre el diálogo de jugadores (cambiar, crear, renombrar, borrar).
elBarra.addEventListener('click', (e) => {
  if (e.target.closest('[data-accion="jugadores"]')) abrirJugadores();
});

// ---------- Dibujo de la pantalla actual ----------

/**
 * Para no perder el foco del teclado al redibujar: guardamos un selector del elemento
 * enfocado (por sus data-*) y lo volvemos a enfocar después.
 */
function selectorDelFoco() {
  const activo = document.activeElement;
  if (!activo || !elVista.contains(activo)) return null;
  const [clave, valor] = Object.entries(activo.dataset)[0] ?? [];
  if (clave) return `[data-${clave.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${CSS.escape(valor)}"]`;
  return null;
}

function mostrarVista({ enfocar = false } = {}) {
  if (!perfilActual()) return;
  const ruta = rutaActual();
  const mismaVista = ruta === vistaActual;
  const scroll = window.scrollY;
  const foco = mismaVista ? selectorDelFoco() : null;

  limpiarVista?.();
  limpiarVista = VISTAS[ruta].render(elVista, parametrosRuta()) ?? null;

  if (mismaVista) {
    window.scrollTo(0, scroll); // un redibujo no te tiene que mover de lugar
    if (foco) elVista.querySelector(foco)?.focus({ preventScroll: true });
  } else {
    window.scrollTo(0, 0);
    if (enfocar) elVista.focus({ preventScroll: true }); // para lectores de pantalla
  }
  vistaActual = ruta;
  document.body.classList.remove('sin-perfil');
  marcarNavegacion(ruta);
  dibujarBarraSuperior();
}

function mostrarBienvenida() {
  limpiarVista?.();
  limpiarVista = null;
  vistaActual = null;
  document.body.classList.add('sin-perfil');
  dibujarBarraSuperior();
  renderBienvenida(elVista);
}

// ---------- Modo concentración: reloj global, mini temporizador y sonido ----------

function actualizarMiniFoco() {
  const foco = perfilActual()?.foco;
  const mini = elBarra.querySelector('.mini-foco');
  const activo = foco && foco.fase !== 'listo';

  if (mini) {
    mini.hidden = !foco || rutaActual() === 'foco';
    const texto = activo ? formatoReloj(restanteMs(foco)) : '¡Listo!';
    mini.querySelector('[data-mini-foco]').textContent = texto;
    mini.classList.toggle('mini-foco--descanso', foco?.fase === 'descanso');
  }
  // El título de la pestaña muestra el tiempo: se ve aunque estés en otra pestaña.
  if (activo) document.title = `${formatoReloj(restanteMs(foco))} ${foco.fase === 'estudio' ? 'Estudio' : 'Descanso'} · Estudio RPG`;
  else if (foco) document.title = '¡Descanso terminado! · Estudio RPG';
  else document.title = 'Estudio RPG';
}

let cancelarCampana = null;
let campanaPara = null; // finTs para el que ya hay una campana programada

/** Programa la campana para el final de la fase actual (o la cancela si no corresponde). */
function reprogramarCampana() {
  cancelarCampana?.();
  cancelarCampana = null;
  campanaPara = null;
  const perfil = perfilActual();
  const foco = perfil?.foco;
  if (!foco || !perfil.ajustes.sonido || foco.fase === 'listo' || foco.pausadoRestanteMs != null) return;
  const segundos = (foco.finTs - Date.now()) / 1000;
  if (segundos < 0) return;
  cancelarCampana = programarCampana(segundos, foco.fase);
  if (cancelarCampana) campanaPara = foco.finTs;
}

let diaVisto = hoyISO();
function tickGlobal() {
  if (!perfilActual()) return;
  tickFoco();
  actualizarMiniFoco();
  if (hoyISO() !== diaVisto) { // pasó la medianoche con la app abierta
    diaVisto = hoyISO();
    mostrarVista();
  }
}

// ---------- Eventos del juego ----------

on('perfil', (perfil) => {
  vistaActual = null;
  if (!perfil) {
    mostrarBienvenida();
    return;
  }
  mostrarVista();
  tickGlobal();          // por si un bloque terminó mientras la app estaba cerrada
  reprogramarCampana();
});
on('cambio', () => mostrarVista());
on('foco', () => {
  if (rutaActual() === 'foco') mostrarVista();
  actualizarMiniFoco();
  reprogramarCampana();
});
on('foco-transicion', ({ termino, finTs }) => {
  // Si la campana no estaba programada (ej.: recargaste la página), suena ahora,
  // pero solo si el bloque terminó hace poco.
  if (perfilActual()?.ajustes.sonido && campanaPara !== finTs && Date.now() - finTs < 60_000) tocarCampana(termino);
  if (termino === 'estudio') toast('Bloque terminado y registrado. ¡A descansar!', { tipo: 'exito', icono: 'reloj' });
  else toast('Terminó el descanso. ¿Otro bloque?', { icono: 'reloj' });
});
on('xp', ({ cantidad }) => xpFlotante(cantidad));
on('nivel', (datos) => encolar(() => celebrarNivel(datos)));
on('logro', (logro) => encolar(() => celebrarLogro(logro)));
on('jefe-vencido', (jefe) => encolar(() => celebrarJefe(jefe, materiaPorId(perfilActual(), jefe.materiaId))));
on('error-guardado', () => toast('No se pudo guardar (¿el navegador se quedó sin espacio?). Exportá un backup.', { tipo: 'error', duracion: 9000 }));

// ---------- Eventos del navegador ----------

window.addEventListener('hashchange', () => mostrarVista({ enfocar: true }));

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) tickGlobal(); // al volver a la pestaña, ponemos todo al día
});

// El audio solo se puede activar después de un toque del usuario.
document.addEventListener('pointerdown', () => {
  if (!audioListo()) {
    prepararAudio();
    reprogramarCampana();
  }
}, { passive: true });

// Si la app está abierta en dos pestañas y una guarda, la otra recarga los datos.
window.addEventListener('storage', (e) => {
  const perfil = perfilActual();
  if (perfil && e.key === `estudio-rpg:perfil:${perfil.id}`) activarPerfil(perfil.id);
});

// ---------- Arranque ----------

function iniciar() {
  dibujarNavegacion();
  if (!almacenamientoDisponible()) {
    toast('Este navegador no deja guardar datos (¿modo incógnito?). Lo que hagas se pierde al cerrar.', { tipo: 'error', duracion: 12000 });
  }
  const indice = leerIndice();
  const id = indice.perfiles.some((x) => x.id === indice.activo) ? indice.activo : indice.perfiles[0]?.id;
  if (!id || !activarPerfil(id)) mostrarBienvenida();
  setInterval(tickGlobal, 1000);
}

iniciar();
