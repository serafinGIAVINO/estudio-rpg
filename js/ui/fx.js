// Efectos visuales: +XP flotante, avisos ("toasts"), subida de nivel, logros, jefes.
//
// Las celebraciones grandes van a una COLA: si en una misma sesión subís de nivel,
// desbloqueás dos logros y vencés un jefe, se muestran uno después del otro.

import { esc, abrirDialogo } from './dom.js';
import { icono, jefeSVG } from './iconos.js';
import { avatarSVG } from './avatar.js';
import { rangoDeNivel } from '../nucleo/xp.js';

/** ¿El sistema pide menos animaciones? (opción de accesibilidad del celu/compu) */
export const movimientoReducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const capa = () => document.getElementById('capa-fx');

let cola = Promise.resolve();
/** Agrega una celebración a la cola. `fn` devuelve una Promesa que termina cuando la celebración termina. */
export function encolar(fn) {
  cola = cola.then(fn).catch((e) => console.error(e));
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

/** Aviso chico que aparece arriba y se va solo. */
export function toast(mensaje, { tipo = 'info', icono: nombreIcono = null, titulo = '', duracion = 3800 } = {}) {
  const el = document.createElement('div');
  el.className = `toast toast--${tipo}`;
  el.setAttribute('role', tipo === 'error' ? 'alert' : 'status');
  el.innerHTML = `
    ${nombreIcono ? `<span class="toast__icono">${icono(nombreIcono)}</span>` : ''}
    <div>
      ${titulo ? `<p class="toast__titulo">${esc(titulo)}</p>` : ''}
      <p class="toast__texto">${esc(mensaje)}</p>
    </div>`;
  capa().append(el);
  setTimeout(() => {
    el.classList.add('toast--saliendo');
    setTimeout(() => el.remove(), movimientoReducido() ? 0 : 300);
  }, duracion);
}

/** "+250 XP" que sube y se desvanece, cerca de la barra de XP si está visible. */
export function xpFlotante(cantidad) {
  const el = document.createElement('div');
  el.className = 'xp-flotante';
  el.textContent = `+${cantidad} XP`;

  const barra = document.querySelector('.barra--xp');
  const r = barra?.getBoundingClientRect();
  const visible = r && r.top > 0 && r.bottom < innerHeight;
  el.style.left = visible ? `${r.left + r.width / 2}px` : '50%';
  el.style.top = visible ? `${r.top}px` : '40%';
  capa().append(el);

  barra?.classList.remove('barra--destello');
  void barra?.offsetWidth; // truco para reiniciar una animación CSS
  barra?.classList.add('barra--destello');

  setTimeout(() => el.remove(), movimientoReducido() ? 1500 : 1600);
}

/** Pantalla de "¡Subiste de nivel!". Termina cuando el usuario la cierra. */
export function celebrarNivel({ nivel, anterior }) {
  return new Promise((resolver) => {
    const rango = rangoDeNivel(nivel);
    const nuevoRango = rango.indice > rangoDeNivel(anterior).indice;
    abrirDialogo({
      clase: 'dialogo--celebracion',
      etiqueta: `Subiste al nivel ${nivel}`,
      html: `
        <div class="celebracion">
          <div class="celebracion__rayos" aria-hidden="true"></div>
          <p class="celebracion__pre">¡Subiste de nivel!</p>
          ${avatarSVG(nivel, { clase: 'avatar--celebracion' })}
          <p class="celebracion__grande">NIVEL ${nivel}</p>
          ${nuevoRango
            ? `<p class="celebracion__texto">Nuevo rango: <strong>${esc(rango.nombre)}</strong>. Tu personaje consiguió equipo nuevo.</p>`
            : '<p class="celebracion__texto">Cada nivel pide un poco más. Seguí así.</p>'}
          <form method="dialog"><button class="boton boton--principal" autofocus>¡Vamos!</button></form>
        </div>`,
      alCerrar: () => resolver(),
    });
  });
}

/** Aviso de logro desbloqueado (no bloquea: solo espera un poco para escalonar varios). */
export async function celebrarLogro(logro) {
  toast(logro.titulo, { tipo: 'logro', icono: logro.icono, titulo: '¡Logro desbloqueado!', duracion: 4500 });
  await esperar(movimientoReducido() ? 200 : 700);
}

/** Pantalla de jefe vencido. */
export function celebrarJefe(jefe, materia) {
  return new Promise((resolver) => {
    abrirDialogo({
      clase: 'dialogo--celebracion',
      etiqueta: `Jefe vencido: ${jefe.nombre}`,
      html: `
        <div class="celebracion celebracion--jefe">
          <div class="celebracion__rayos" aria-hidden="true"></div>
          <p class="celebracion__pre">¡Jefe vencido!</p>
          <div class="celebracion__jefe">${jefeSVG(materia.color, { vencido: true })}</div>
          <p class="celebracion__grande">${esc(jefe.nombre)}</p>
          <p class="celebracion__texto">Le sacaste toda la vida antes del ${esc(jefe.fecha.split('-').reverse().join('/'))}. Ahora a rendirlo con confianza.</p>
          <form method="dialog"><button class="boton boton--principal" autofocus>¡Victoria!</button></form>
        </div>`,
      alCerrar: () => resolver(),
    });
  });
}
