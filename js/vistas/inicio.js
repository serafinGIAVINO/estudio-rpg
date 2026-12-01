// Pantalla principal: el "HUD" del jugador.
// Muestra avatar, nivel y XP, la racha bien grande, el botón para registrar,
// las quests de esta semana, el próximo jefe y el calendario.

import { perfilActual } from '../nucleo/estado.js';
import { xpTotal, nivelDesdeXP, rangoDeNivel, XP_POR_MINUTO } from '../nucleo/xp.js';
import { calcularRacha } from '../nucleo/racha.js';
import { hoyISO, formatoMinutos, formatoLargo, diferenciaDias } from '../nucleo/fechas.js';
import { semanaDelPlan, totalSemanas } from '../nucleo/plan.js';
import { questsDeSemana, materiaPorId } from '../nucleo/consultas.js';
import { proximoJefe, estadoJefe } from '../nucleo/jefes.js';
import { esc, colorSeguro } from '../ui/dom.js';
import { avatarSVG } from '../ui/avatar.js';
import { icono, llamaSVG, jefeSVG } from '../ui/iconos.js';
import { htmlBarra, animarBarras } from '../ui/barra.js';
import { htmlCalendario, conectarCalendario } from './calendario.js';
import { abrirRegistrarSesion } from './sesion.js';
import { htmlQuest, conectarQuests } from './quest.js';

let ultimoNivel = null; // para saber si la barra de XP tiene que arrancar de cero
const numero = (n) => n.toLocaleString('es-AR');

function htmlRacha(racha, record) {
  let estado;
  if (racha.estudioHoy) estado = `Hoy llevás ${formatoMinutos(racha.minutosHoy)}. ¡Racha a salvo!`;
  else if (racha.actual) estado = `¡Estudiá hoy para no perder ${racha.actual === 1 ? 'tu día' : `tus ${racha.actual} días`}!`;
  else estado = 'Estudiá hoy para encender tu racha.';

  const clases = ['panel', 'racha',
    !racha.actual && 'racha--apagada',
    racha.actual && !racha.estudioHoy && 'racha--en-peligro',
    racha.estudioHoy && 'racha--segura',
  ].filter(Boolean).join(' ');

  return `
    <section class="${clases}" aria-labelledby="titulo-racha">
      <h2 class="visualmente-oculto" id="titulo-racha">Racha</h2>
      <div class="racha__llama">${llamaSVG({ apagada: !racha.actual })}</div>
      <div class="racha__principal">
        <p class="racha__numero">${racha.actual}</p>
        <p class="racha__unidad">${racha.actual === 1 ? 'día' : 'días'} de racha</p>
      </div>
      <div class="racha__record">
        <span>Récord</span>
        <strong class="numero-pixel">${record}</strong>
      </div>
      <p class="racha__estado">${estado}</p>
    </section>`;
}

function htmlSemana(perfil, hoy) {
  const semana = semanaDelPlan(perfil.plan, hoy);
  if (semana == null) return '';
  const total = totalSemanas(perfil.plan);

  if (total && semana > total) {
    return `
      <section class="panel" aria-labelledby="titulo-semana">
        <h2 class="titulo-seccion" id="titulo-semana">Plan terminado</h2>
        <p>Terminó "${esc(perfil.plan.nombre || 'tu plan')}". Podés cargar fechas nuevas en Ajustes.</p>
      </section>`;
  }

  const antesDeEmpezar = semana < 1;
  const numeroSemana = antesDeEmpezar ? 1 : semana;
  const quests = questsDeSemana(perfil, numeroSemana);
  const pendientes = quests.filter((q) => !q.hecha);
  const hechas = quests.length - pendientes.length;
  const faltan = diferenciaDias(hoy, perfil.plan.inicio);

  return `
    <section class="panel" aria-labelledby="titulo-semana">
      <div class="panel__cabecera">
        <h2 class="titulo-seccion" id="titulo-semana">${antesDeEmpezar ? 'Primera semana' : `Semana ${semana}${total ? ` de ${total}` : ''}`}</h2>
        <a class="enlace-chico" href="#/misiones">Ver todo</a>
      </div>
      ${antesDeEmpezar ? `<p class="nota">El plan arranca el ${formatoLargo(perfil.plan.inicio)} (en ${faltan} ${faltan === 1 ? 'día' : 'días'}). Podés adelantarte.</p>` : ''}
      ${quests.length
        ? `<p class="nota">${hechas} de ${quests.length} temas completados esta semana.</p>
           <ul class="lista-quests">${(pendientes.length ? pendientes : quests).slice(0, 6).map((q) => htmlQuest(perfil, q, { mostrarMateria: true })).join('')}</ul>`
        : '<p class="nota">No hay temas cargados para esta semana.</p>'}
    </section>`;
}

function htmlProximoJefe(perfil) {
  const jefe = proximoJefe(perfil);
  if (!jefe) {
    return `
      <section class="panel panel--jefe-vacio" aria-labelledby="titulo-jefe">
        <h2 class="titulo-seccion" id="titulo-jefe">Próximo jefe</h2>
        <p class="nota">No hay jefes a la vista. Cargá tus parciales en <a href="#/jefes">Jefes</a>.</p>
      </section>`;
  }
  const e = estadoJefe(perfil, jefe);
  const m = materiaPorId(perfil, jefe.materiaId);
  const cuando = e.dias === 0 ? '¡Es hoy!' : e.dias === 1 ? 'Mañana' : `En ${e.dias} días`;
  return `
    <section class="panel jefe-mini" style="--acento:${colorSeguro(m.color)}" aria-labelledby="titulo-jefe">
      <div class="panel__cabecera">
        <h2 class="titulo-seccion" id="titulo-jefe">Próximo jefe</h2>
        <a class="enlace-chico" href="#/jefes">Ver jefes</a>
      </div>
      <div class="jefe-mini__cuerpo">
        <div class="jefe-mini__retrato">${jefeSVG(colorSeguro(m.color))}</div>
        <div class="jefe-mini__info">
          <p class="jefe-mini__nombre">${esc(jefe.nombre)} <span class="jefe-mini__materia">${esc(m.nombre)}</span></p>
          <p class="nota">${cuando} · faltan ~${formatoMinutos(Math.ceil(e.vida / XP_POR_MINUTO))} de estudio</p>
          ${htmlBarra({ clave: `jefe:${jefe.id}`, valor: e.porcentaje, tipo: 'vida', etiqueta: `Vida de ${jefe.nombre}`, actual: e.vida, max: jefe.vidaMax })}
          <p class="barra__pie"><span>${numero(e.vida)} / ${numero(jefe.vidaMax)} HP</span></p>
        </div>
      </div>
    </section>`;
}

export function renderInicio(raiz) {
  const perfil = perfilActual();
  const xp = xpTotal(perfil);
  const { nivel, xpEnNivel, xpNecesaria } = nivelDesdeXP(xp);
  const rango = rangoDeNivel(nivel);
  const racha = calcularRacha(perfil.sesiones);
  const record = Math.max(racha.record, perfil.rachaRecord ?? 0);
  const subioDeNivel = ultimoNivel !== null && nivel > ultimoNivel;
  ultimoNivel = nivel;

  raiz.innerHTML = `
    <div class="hud">
      <section class="panel jugador" aria-labelledby="titulo-jugador">
        ${avatarSVG(nivel, { clase: 'avatar--grande' })}
        <div class="jugador__datos">
          <p class="jugador__rango">${esc(rango.nombre)}</p>
          <h1 class="jugador__nombre" id="titulo-jugador">${esc(perfil.nombre)}</h1>
          <p class="jugador__nivel"><span class="jugador__nv">NV</span><span class="numero-pixel">${nivel}</span></p>
          ${htmlBarra({ clave: 'xp', valor: xpEnNivel / xpNecesaria, tipo: 'xp', etiqueta: 'Experiencia del nivel actual', actual: xpEnNivel, max: xpNecesaria, reiniciar: subioDeNivel })}
          <p class="barra__pie"><span>${numero(xpEnNivel)} / ${numero(xpNecesaria)} XP</span><span>Total ${numero(xp)}</span></p>
        </div>
      </section>

      ${htmlRacha(racha, record)}

      <div class="acciones-principales">
        <button type="button" class="boton boton--principal boton--grande" data-accion="registrar">${icono('mas')} Registrar sesión</button>
        <a class="boton boton--secundario" href="#/foco">${icono('reloj')} Modo concentración</a>
      </div>

      ${htmlSemana(perfil, hoyISO())}
      ${htmlProximoJefe(perfil)}

      <section class="panel panel--calendario" aria-labelledby="titulo-calendario">
        <h2 class="titulo-seccion" id="titulo-calendario">Calendario de racha</h2>
        ${htmlCalendario(perfil)}
      </section>
    </div>`;

  const hud = raiz.querySelector('.hud'); // conectamos eventos al contenido nuevo, no a #vista
  hud.querySelector('[data-accion="registrar"]').addEventListener('click', () => abrirRegistrarSesion());
  conectarQuests(hud);
  conectarCalendario(hud.querySelector('.panel--calendario'));
  animarBarras(hud);
}
