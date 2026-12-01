// Modo concentración: formulario para arrancar y temporizador en curso.
// La lógica (fases, hora real, registro automático) está en nucleo/pomodoro.js;
// acá solo se dibuja y se refresca el reloj.

import { perfilActual, cambiar } from '../nucleo/estado.js';
import {
  iniciarFoco, pausar, reanudar, saltarDescanso, terminarEstudioAhora, cancelarFoco, otroBloque, restanteMs,
} from '../nucleo/pomodoro.js';
import { materiaPorId, temasSugeridos } from '../nucleo/consultas.js';
import { XP_POR_MINUTO } from '../nucleo/xp.js';
import { formatoReloj } from '../nucleo/fechas.js';
import { esc, colorSeguro, opcionesMaterias, confirmar } from '../ui/dom.js';
import { icono } from '../ui/iconos.js';
import { toast } from '../ui/fx.js';
import { prepararAudio, tocarCampana } from '../ui/sonido.js';

const RADIO = 45;
const CIRCUNFERENCIA = 2 * Math.PI * RADIO;
const NOMBRES_FASE = { estudio: 'Estudio', descanso: 'Descanso', listo: 'Descanso terminado' };

function renderConfiguracion(raiz, perfil) {
  if (!perfil.materias.length) {
    raiz.innerHTML = `<div class="pantalla"><h1 class="titulo-pantalla">Modo concentración</h1>
      <div class="panel"><p>Primero agregá una materia en <a href="#/ajustes">Ajustes</a>.</p></div></div>`;
    return;
  }
  const { estudio, descanso } = perfil.ajustes.pomodoro;
  const ultima = perfil.sesiones.at(-1)?.materiaId;

  raiz.innerHTML = `
    <div class="pantalla">
      <header class="pantalla__cabecera">
        <h1 class="titulo-pantalla">Modo concentración</h1>
        <p class="pantalla__bajada">Bloques de estudio con descanso. Al terminar cada bloque la sesión se registra sola y ganás la XP.</p>
      </header>
      <form class="panel formulario foco-config">
        <label class="campo"><span>Materia</span><select name="materia" required>${opcionesMaterias(perfil.materias, ultima)}</select></label>
        <label class="campo">
          <span>Tema</span>
          <input name="tema" required maxlength="120" autocomplete="off" list="temas-foco" placeholder="¿Qué vas a estudiar?">
          <datalist id="temas-foco"></datalist>
        </label>
        <div class="fila-campos">
          <label class="campo"><span>Estudio (min)</span><input name="estudio" type="number" min="1" max="180" required value="${estudio}" inputmode="numeric"></label>
          <label class="campo"><span>Descanso (min)</span><input name="descanso" type="number" min="0" max="60" required value="${descanso}" inputmode="numeric"></label>
        </div>
        <div class="fila-sonido">
          <label class="interruptor">
            <input type="checkbox" name="sonido" ${perfil.ajustes.sonido ? 'checked' : ''}>
            <span>Sonido suave al terminar cada bloque</span>
          </label>
          <button type="button" class="boton-texto" data-accion="probar-sonido">Probar</button>
        </div>
        <p class="xp-previa">Bloque completo: <strong data-xp-bloque>${estudio * XP_POR_MINUTO}</strong> XP</p>
        <button type="submit" class="boton boton--principal boton--grande">▶ Empezar</button>
      </form>
      <p class="nota">Podés cambiar de pestaña: el tiempo se calcula con la hora real. Si el celular suspende el navegador, el bloque se registra igual cuando vuelvas.</p>
    </div>`;

  const form = raiz.querySelector('form');
  const actualizarTemas = () => {
    raiz.querySelector('#temas-foco').innerHTML = temasSugeridos(perfil, form.materia.value)
      .map((t) => `<option value="${esc(t)}"></option>`).join('');
  };
  form.materia.addEventListener('change', actualizarTemas);
  form.querySelector('[data-accion="probar-sonido"]').addEventListener('click', () => tocarCampana('estudio'));
  form.estudio.addEventListener('input', () => {
    raiz.querySelector('[data-xp-bloque]').textContent = (Number(form.estudio.value) || 0) * XP_POR_MINUTO;
  });
  actualizarTemas();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    prepararAudio(); // este clic "habilita" el sonido para cuando termine el bloque
    cambiar((p) => {
      p.ajustes.pomodoro = { estudio: Number(form.estudio.value), descanso: Number(form.descanso.value) };
      p.ajustes.sonido = form.sonido.checked;
    }, { silencioso: true });
    iniciarFoco({ materiaId: form.materia.value, tema: form.tema.value });
  });
}

function renderTemporizador(raiz, perfil, foco) {
  const m = materiaPorId(perfil, foco.materiaId);
  const pausado = foco.pausadoRestanteMs != null;
  const listo = foco.fase === 'listo';
  const boton = (accion, texto, clase = 'boton--secundario') => `<button type="button" class="boton ${clase}" data-accion="${accion}">${texto}</button>`;

  raiz.innerHTML = `
    <div class="pantalla foco foco--${foco.fase} ${pausado ? 'foco--pausado' : ''}" style="--color-materia:${colorSeguro(m.color)}">
      <p class="foco__fase">${NOMBRES_FASE[foco.fase]}${pausado ? ' · en pausa' : ''}</p>
      ${listo
        ? `<div class="panel foco__listo">
             <p class="foco__listo-titulo">¡Bien ahí!</p>
             <p>Llevás <strong>${foco.bloques}</strong> ${foco.bloques === 1 ? 'bloque' : 'bloques'} de ${esc(m.nombre)}. ¿Vamos por otro?</p>
           </div>`
        : `<div class="reloj">
             <svg class="reloj__aro" viewBox="0 0 100 100" aria-hidden="true">
               <circle class="reloj__fondo" cx="50" cy="50" r="${RADIO}"/>
               <circle class="reloj__progreso" cx="50" cy="50" r="${RADIO}" stroke-dasharray="${CIRCUNFERENCIA}" stroke-dashoffset="0"/>
             </svg>
             <p class="reloj__tiempo" data-tiempo role="timer" aria-label="Tiempo restante">--:--</p>
           </div>`}
      <p class="foco__tema"><span class="foco__materia">${esc(m.nombre)}</span> ${esc(foco.tema)}</p>
      <p class="foco__bloques">Bloques completados: <strong class="numero-pixel">${foco.bloques}</strong></p>
      <div class="foco__acciones">
        ${listo ? boton('otro', '▶ Otro bloque', 'boton--principal boton--grande') : boton('pausa', pausado ? '▶ Reanudar' : '❚❚ Pausar')}
        ${foco.fase === 'estudio' ? boton('terminar', 'Terminar y guardar') : ''}
        ${foco.fase === 'descanso' ? boton('saltar', 'Saltar descanso') : ''}
        ${boton('abandonar', listo ? 'Terminar' : 'Abandonar', 'boton--fantasma')}
      </div>
    </div>`;

  const pantalla = raiz.querySelector('.pantalla');
  pantalla.addEventListener('click', async (e) => {
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    if (!accion) return;
    prepararAudio();
    if (accion === 'pausa') (pausado ? reanudar : pausar)();
    if (accion === 'saltar') saltarDescanso();
    if (accion === 'otro') otroBloque();
    if (accion === 'terminar') {
      const minutos = terminarEstudioAhora();
      if (!minutos) toast('Pasó menos de un minuto: no se registró nada.');
    }
    if (accion === 'abandonar') {
      if (foco.fase === 'estudio' && !await confirmar('Este bloque no se va a registrar. Si querés guardar lo que llevás, usá "Terminar y guardar".', { titulo: '¿Abandonar el bloque?', aceptar: 'Abandonar', peligro: true })) return;
      cancelarFoco();
    }
  });

  if (listo) return null;

  // Refresco del reloj: solo cambia el texto y el aro, no redibuja la pantalla.
  const tiempo = pantalla.querySelector('[data-tiempo]');
  const aro = pantalla.querySelector('.reloj__progreso');
  const total = (foco.fase === 'estudio' ? foco.estudioMin : foco.descansoMin) * 60000 || 1;
  const refrescar = () => {
    const resto = restanteMs(foco);
    tiempo.textContent = formatoReloj(resto);
    aro.style.strokeDashoffset = String(CIRCUNFERENCIA * (1 - resto / total));
  };
  refrescar();
  const intervalo = setInterval(refrescar, 250);
  return () => clearInterval(intervalo); // main.js llama a esto al salir de la pantalla
}

export function renderFoco(raiz) {
  const perfil = perfilActual();
  return perfil.foco ? renderTemporizador(raiz, perfil, perfil.foco) : renderConfiguracion(raiz, perfil);
}
