// Jefes: los parciales. Cargás materia, nombre y fecha, y su barra de vida baja
// con la XP que ganás en esa materia antes de esa fecha.

import { perfilActual } from '../nucleo/estado.js';
import { estadoJefe } from '../nucleo/jefes.js';
import { crearJefe, editarJefe, borrarJefe } from '../nucleo/juego.js';
import { materiaPorId } from '../nucleo/consultas.js';
import { XP_POR_MINUTO, VIDA_JEFE_POR_DEFECTO } from '../nucleo/xp.js';
import { hoyISO, sumarDias, formatoLargo, formatoMinutos } from '../nucleo/fechas.js';
import { abrirDialogo, confirmar, esc, colorSeguro, opcionesMaterias } from '../ui/dom.js';
import { icono, jefeSVG } from '../ui/iconos.js';
import { htmlBarra, animarBarras } from '../ui/barra.js';
import { toast } from '../ui/fx.js';

const numero = (n) => n.toLocaleString('es-AR');

function textoCuando(e) {
  if (e.estado === 'vencido') return '¡Vencido!';
  if (e.estado === 'escapo') return 'Escapó: pasó la fecha';
  if (e.dias === 0) return '¡Es hoy!';
  if (e.dias === 1) return 'Mañana';
  return `Faltan ${e.dias} días`;
}

function htmlJefe(perfil, jefe, e) {
  const m = materiaPorId(perfil, jefe.materiaId);
  const color = colorSeguro(m.color);
  const minutosFaltan = Math.ceil(e.vida / XP_POR_MINUTO);
  const porDia = e.dias >= 0 ? Math.ceil(minutosFaltan / (e.dias + 1)) : 0; // +1: hoy también cuenta

  return `
    <article class="panel jefe jefe--${e.estado}" style="--acento:${color};--color-materia:${color}">
      <div class="jefe__retrato">${jefeSVG(color, { vencido: e.estado === 'vencido' })}</div>
      <div class="jefe__info">
        <p class="jefe__materia">${esc(m.nombre)}</p>
        <h2 class="jefe__nombre">${esc(jefe.nombre)}</h2>
        <p class="jefe__fecha">${formatoLargo(jefe.fecha)} · <strong>${textoCuando(e)}</strong></p>
        ${htmlBarra({ clave: `jefe:${jefe.id}`, valor: e.porcentaje, tipo: 'vida', etiqueta: `Vida de ${jefe.nombre}`, actual: e.vida, max: jefe.vidaMax })}
        <p class="barra__pie"><span>${numero(e.vida)} / ${numero(jefe.vidaMax)} HP</span><span>Daño ${numero(Math.min(e.danio, jefe.vidaMax))}</span></p>
        ${e.estado === 'activo'
          ? `<p class="nota">Para vencerlo te faltan ~${formatoMinutos(minutosFaltan)} de ${esc(m.nombre)}${porDia ? ` (≈ ${formatoMinutos(porDia)} por día)` : ''}.</p>`
          : ''}
      </div>
      <div class="jefe__acciones">
        <button type="button" class="boton boton--fantasma boton--chico" data-editar-jefe="${esc(jefe.id)}">Editar</button>
        <button type="button" class="boton-icono" data-borrar-jefe="${esc(jefe.id)}" aria-label="Borrar ${esc(jefe.nombre)}">${icono('basura')}</button>
      </div>
    </article>`;
}

/** Diálogo para crear (jefe = null) o editar un jefe. */
function abrirFormularioJefe(jefe = null) {
  const perfil = perfilActual();
  if (!perfil.materias.length) {
    toast('Primero agregá una materia en Ajustes.', { tipo: 'error' });
    return;
  }
  const vida = jefe?.vidaMax ?? VIDA_JEFE_POR_DEFECTO;
  abrirDialogo({
    etiqueta: jefe ? 'Editar jefe' : 'Invocar jefe',
    html: `
      <form class="formulario">
        <h2 class="dialogo__titulo">${jefe ? 'Editar jefe' : 'Invocar jefe'}</h2>
        <label class="campo"><span>Materia</span><select name="materia" required>${opcionesMaterias(perfil.materias, jefe?.materiaId)}</select></label>
        <label class="campo"><span>Nombre</span><input name="nombre" required maxlength="60" value="${esc(jefe?.nombre ?? '')}" placeholder="Ej: Primer parcial"></label>
        <label class="campo"><span>Fecha del parcial</span><input name="fecha" type="date" required value="${esc(jefe?.fecha ?? sumarDias(hoyISO(), 30))}"></label>
        <label class="campo">
          <span>Vida (HP)</span>
          <input name="vida" type="number" min="100" max="100000" step="100" required value="${vida}" inputmode="numeric">
          <small class="campo__ayuda" data-ayuda-vida></small>
        </label>
        <div class="dialogo__acciones">
          <button type="button" class="boton boton--fantasma" data-cerrar>Cancelar</button>
          <button type="submit" class="boton boton--principal">${jefe ? 'Guardar' : 'Invocar'}</button>
        </div>
      </form>`,
    alAbrir: (dialogo) => {
      const form = dialogo.querySelector('form');
      const ayuda = dialogo.querySelector('[data-ayuda-vida]');
      const actualizarAyuda = () => {
        const hp = Number(form.vida.value) || 0;
        ayuda.textContent = `1 XP = 1 de daño. ${numero(hp)} HP ≈ ${formatoMinutos(Math.ceil(hp / XP_POR_MINUTO))} de estudio de esa materia.`;
      };
      form.vida.addEventListener('input', actualizarAyuda);
      actualizarAyuda();

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const datos = {
          materiaId: form.materia.value,
          nombre: form.nombre.value.trim(),
          fecha: form.fecha.value,
          vidaMax: Math.round(Number(form.vida.value)),
        };
        dialogo.close('ok');
        if (jefe) editarJefe(jefe.id, datos);
        else crearJefe(datos);
      });
    },
  });
}

export function renderJefes(raiz) {
  const perfil = perfilActual();
  const orden = { activo: 0, vencido: 1, escapo: 2 };
  const lista = perfil.jefes
    .map((jefe) => ({ jefe, e: estadoJefe(perfil, jefe) }))
    .sort((a, b) => orden[a.e.estado] - orden[b.e.estado] || a.jefe.fecha.localeCompare(b.jefe.fecha));

  raiz.innerHTML = `
    <div class="pantalla">
      <header class="pantalla__cabecera">
        <h1 class="titulo-pantalla">Jefes</h1>
        <p class="pantalla__bajada">Cada parcial es un jefe. Su vida baja con la XP que ganás en esa materia hasta el día del parcial. Bajásela a cero y llegás preparado.</p>
      </header>
      <button type="button" class="boton boton--principal" data-accion="nuevo-jefe">${icono('calavera')} Invocar jefe</button>
      <div class="lista-jefes">
        ${lista.length
          ? lista.map(({ jefe, e }) => htmlJefe(perfil, jefe, e)).join('')
          : '<div class="panel"><p class="nota">Todavía no cargaste ningún parcial. Cuando tengas las fechas, invocá a tus jefes.</p></div>'}
      </div>
    </div>`;

  const pantalla = raiz.querySelector('.pantalla');
  pantalla.addEventListener('click', async (e) => {
    if (e.target.closest('[data-accion="nuevo-jefe"]')) {
      abrirFormularioJefe();
      return;
    }
    const editar = e.target.closest('[data-editar-jefe]');
    if (editar) {
      abrirFormularioJefe(perfil.jefes.find((j) => j.id === editar.dataset.editarJefe));
      return;
    }
    const borrar = e.target.closest('[data-borrar-jefe]');
    if (borrar) {
      const jefe = perfil.jefes.find((j) => j.id === borrar.dataset.borrarJefe);
      if (jefe && await confirmar(`Se borra "${jefe.nombre}". Tu XP no cambia.`, { titulo: '¿Borrar jefe?', aceptar: 'Borrar', peligro: true })) {
        borrarJefe(jefe.id);
      }
    }
  });
  animarBarras(pantalla);
}
