// Entrenamiento: ejercicios generados al azar, corrección automática y explicación paso a paso.
//
// La pantalla tiene dos estados:
//   - sin sesión → "vestuario": elegís materia, tema, nivel y variante
//   - con sesión → un ejercicio por vez: Comprobar → resultado → Siguiente
// El estado vive en la variable `sesion` del módulo, así sobrevive a los redibujos.

import { perfilActual } from '../nucleo/estado.js';
import { registrarEjercicio } from '../nucleo/juego.js';
import {
  tiposDeEjercicio, tipoPorId, generarEjercicio, corregir, NIVELES, XP_POR_NIVEL, MATERIAS_DE_EJERCICIOS,
} from '../nucleo/ejercicios/index.js';
import { esc, colorSeguro, enlaceAyuda } from '../ui/dom.js';
import { icono } from '../ui/iconos.js';
import { markdownAHTML } from '../ui/markdown.js';

let sesion = null;          // { tipoId, nivel, variante, ejercicio, respuestas, resultado, aciertos, intentos, combo, enfocar }
let materiaElegida = 'oc';  // pestaña del vestuario
let nivelElegido = 1;       // un solo nivel para todos los temas (se recuerda mientras usás la app)

/** Nombre y color de una materia de ejercicios (los del jugador si la tiene). */
function datosMateria(id) {
  const delJugador = perfilActual().materias.find((m) => m.id === id);
  const base = MATERIAS_DE_EJERCICIOS.find((m) => m.id === id);
  return { nombre: delJugador?.nombre ?? base?.nombre ?? id, color: colorSeguro(delJugador?.color ?? base?.color) };
}

/** Empieza (o reinicia) una sesión con un tipo de ejercicio. */
export function empezarSesion(tipoId, nivel = 1, variante = null, semilla = null) {
  const tipo = tipoPorId(tipoId);
  if (!tipo) return false;
  const nivelValido = tipo.niveles.includes(nivel) ? nivel : tipo.niveles[0];
  const varianteValida = tipo.variantes.some((v) => v.id === variante) ? variante : null;
  sesion = {
    tipoId, nivel: nivelValido, variante: varianteValida,
    aciertos: 0, intentos: 0, combo: 0, xpGanada: 0,
  };
  materiaElegida = tipo.materia;
  nivelElegido = nivelValido;
  nuevoEjercicio(semilla);
  return true;
}

/** Genera el próximo ejercicio. Con semilla, se puede repetir uno exacto (útil para compartirlo o probar). */
function nuevoEjercicio(semilla = null) {
  sesion.ejercicio = generarEjercicio(sesion.tipoId, { nivel: sesion.nivel, variante: sesion.variante, semilla });
  sesion.respuestas = {};
  sesion.resultado = null;
  sesion.enfocar = 'campo';
}

// ---------- Vestuario (elegir qué entrenar) ----------

function htmlVestuario(perfil) {
  const materias = MATERIAS_DE_EJERCICIOS.filter((m) => tiposDeEjercicio(m.id).length);
  if (!materias.some((m) => m.id === materiaElegida)) materiaElegida = materias[0].id;
  const e = perfil.entrenamiento;

  return `
    <div class="pantalla">
      <header class="pantalla__cabecera">
        <h1 class="titulo-pantalla">Entrenamiento</h1>
        ${enlaceAyuda('Ejercicios al azar, corregidos al instante y con la resolución paso a paso.', 'entrenar')}
      </header>

      <div class="chips chips--filtro" role="group" aria-label="Materia">
        ${materias.map((m) => {
          const d = datosMateria(m.id);
          return `<button type="button" class="chip ${m.id === materiaElegida ? 'chip--activo' : ''}" data-materia="${esc(m.id)}"
                    aria-pressed="${m.id === materiaElegida}" style="--color-materia:${d.color}">${esc(d.nombre)}</button>`;
        }).join('')}
      </div>

      <fieldset class="campo nivel-global">
        <legend>Nivel</legend>
        <div class="chips">
          ${Object.entries(NIVELES).map(([n, nombre]) => `
            <label class="chip-radio"><input type="radio" name="nivel" value="${n}" ${Number(n) === nivelElegido ? 'checked' : ''}>
              <span>${nombre} · +${XP_POR_NIVEL[n]} XP</span></label>`).join('')}
        </div>
      </fieldset>

      <div class="lista-tipos">
        ${tiposDeEjercicio(materiaElegida).map((tipo) => {
          const stats = e.porTipo[tipo.id] ?? { aciertos: 0, intentos: 0 };
          const color = datosMateria(tipo.materia).color;
          // Sin partes: un botón. Con partes: "Todo mezclado" + un botón por parte. Un toque y arranca.
          const inicios = tipo.variantes.length
            ? [{ id: '', nombre: 'Todo mezclado' }, ...tipo.variantes]
            : [{ id: '', nombre: 'Entrenar' }];
          return `
            <article class="panel tipo-ejercicio" style="--acento:${color};--color-materia:${color}">
              <h2 class="tipo-ejercicio__titulo">${esc(tipo.titulo)}</h2>
              <p class="tipo-ejercicio__descripcion">${esc(tipo.descripcion)}</p>
              <p class="nota">${stats.intentos ? `Tus aciertos: ${stats.aciertos} de ${stats.intentos}` : 'Todavía no lo practicaste.'}</p>
              <div class="tipo-ejercicio__inicios">
                ${inicios.map((v, i) => `
                  <button type="button" class="boton ${i === 0 ? 'boton--principal' : 'boton--secundario'} boton--chico"
                    data-tipo="${esc(tipo.id)}" data-variante="${esc(v.id)}">${i === 0 ? icono('espada') : ''} ${esc(v.nombre)}</button>`).join('')}
              </div>
            </article>`;
        }).join('')}
      </div>
    </div>`;
}

function conectarVestuario(raiz) {
  const pantalla = raiz.querySelector('.pantalla');
  pantalla.addEventListener('change', (e) => {
    if (e.target.name === 'nivel') nivelElegido = Number(e.target.value);
  });
  pantalla.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-materia]');
    if (chip) {
      materiaElegida = chip.dataset.materia;
      renderEntrenamiento(raiz);
      raiz.querySelector(`[data-materia="${CSS.escape(materiaElegida)}"]`)?.focus();
      return;
    }
    const inicio = e.target.closest('[data-tipo]');
    if (inicio) {
      empezarSesion(inicio.dataset.tipo, nivelElegido, inicio.dataset.variante || null);
      renderEntrenamiento(raiz);
      window.scrollTo(0, 0);
    }
  });
}

// ---------- Ejercicio ----------

/** Dibuja un campo de respuesta según su formato. */
function htmlCampo(campo, sesionActual) {
  const valor = sesionActual.respuestas[campo.id] ?? '';
  const res = sesionActual.resultado;
  const estado = res ? (res.campos[campo.id] ? 'campo--ok' : 'campo--mal') : '';
  const bloqueado = res ? 'disabled' : '';
  const correccion = res && !res.campos[campo.id]
    ? `<span class="campo__correccion">Correcta: <strong>${esc(campo.correcta)}</strong></span>` : '';

  if (campo.formato === 'opcion') {
    return `
      <fieldset class="campo campo--opciones ${estado}">
        <legend>${esc(campo.etiqueta)}</legend>
        <div class="chips">
          ${campo.opciones.map((o) => `
            <label class="chip-radio"><input type="radio" name="${esc(campo.id)}" value="${esc(o.valor)}" required ${bloqueado}
              ${valor === o.valor ? 'checked' : ''}><span>${esc(o.texto)}</span></label>`).join('')}
        </div>
        ${correccion}
      </fieldset>`;
  }

  const comunes = `name="${esc(campo.id)}" required autocomplete="off" autocapitalize="off" spellcheck="false" ${bloqueado}`;
  const control = campo.formato === 'salida'
    ? `<textarea ${comunes} rows="3" placeholder="${esc(campo.ayuda ?? '')}">${esc(valor)}</textarea>`
    : `<input ${comunes} value="${esc(valor)}" placeholder="${esc(campo.ayuda ?? '')}"
         inputmode="${campo.formato === 'bits' ? 'numeric' : 'text'}">`;
  return `
    <label class="campo ${estado}">
      <span>${esc(campo.etiqueta)}</span>
      ${control}
      ${correccion}
    </label>`;
}

function htmlEjercicio() {
  const { ejercicio: ej, resultado: res } = sesion;
  const tipo = tipoPorId(sesion.tipoId);
  const materia = datosMateria(tipo.materia);
  const variante = tipo.variantes.find((v) => v.id === sesion.variante);
  const xp = XP_POR_NIVEL[sesion.nivel];

  // Agrupamos los campos de opciones seguidos (las flags Z N C V) en una fila.
  const campos = [];
  for (const c of ej.campos) {
    const ultimo = campos.at(-1);
    if (c.formato === 'opcion' && Array.isArray(ultimo)) ultimo.push(c);
    else campos.push(c.formato === 'opcion' ? [c] : c);
  }

  return `
    <div class="pantalla entrenamiento" style="--color-materia:${materia.color};--acento:${materia.color}">
      <div class="entrenamiento__barra">
        <button type="button" class="boton boton--fantasma boton--chico" data-accion="salir">← Temas</button>
        <p class="entrenamiento__marcador">
          <span>Aciertos <strong>${sesion.aciertos}/${sesion.intentos}</strong></span>
          <span class="combo ${sesion.combo >= 3 ? 'combo--encendido' : ''}">${icono('llama')} x${sesion.combo}</span>
        </p>
      </div>

      <section class="panel ejercicio" aria-labelledby="titulo-ejercicio">
        <p class="ejercicio__supra">${esc(materia.nombre)} · ${esc(tipo.titulo)}${variante ? ` (${esc(variante.nombre)})` : ''} · ${NIVELES[sesion.nivel]}</p>
        <h1 class="ejercicio__titulo" id="titulo-ejercicio">${esc(ej.titulo)}</h1>
        <div class="md ejercicio__enunciado">${markdownAHTML(ej.enunciado)}</div>
        <form class="formulario ejercicio__form" novalidate>
          ${campos.map((c) => (Array.isArray(c)
            ? `<div class="fila-opciones">${c.map((x) => htmlCampo(x, sesion)).join('')}</div>`
            : htmlCampo(c, sesion))).join('')}
          ${res ? '' : `<button type="submit" class="boton boton--principal boton--grande">Comprobar <span class="xp-previa-chica">+${xp} XP</span></button>`}
        </form>
      </section>

      ${res ? `
        <section class="panel resultado ${res.correcto ? 'resultado--bien' : 'resultado--mal'}" aria-live="polite">
          <p class="resultado__titulo">${res.correcto ? `¡Correcto! +${xp} XP` : 'Casi. Mirá cómo se resuelve:'}</p>
          ${res.correcto
            ? `<details class="plegable"><summary>Ver la resolución</summary><div class="md">${markdownAHTML(ej.explicacion)}</div></details>`
            : `<div class="md">${markdownAHTML(ej.explicacion)}</div>`}
        </section>
        <button type="button" class="boton boton--principal boton--grande" data-accion="siguiente">Siguiente ejercicio →</button>` : ''}
    </div>`;
}

function conectarEjercicio(raiz) {
  const pantalla = raiz.querySelector('.pantalla');
  const form = pantalla.querySelector('.ejercicio__form');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (sesion.resultado) return;
    const datos = new FormData(form);
    sesion.respuestas = Object.fromEntries(sesion.ejercicio.campos.map((c) => [c.id, String(datos.get(c.id) ?? '')]));

    // Si falta completar algo, avisamos en vez de corregirlo como error.
    const vacio = sesion.ejercicio.campos.find((c) => !sesion.respuestas[c.id].trim());
    if (vacio) {
      const control = form.querySelector(`[name="${CSS.escape(vacio.id)}"]`);
      control.setCustomValidity?.('Completá este campo');
      control.reportValidity?.();
      control.setCustomValidity?.('');
      control.focus();
      return;
    }

    const resultado = corregir(sesion.ejercicio, sesion.respuestas);
    sesion.resultado = resultado;
    sesion.intentos++;
    sesion.combo = resultado.correcto ? sesion.combo + 1 : 0;
    if (resultado.correcto) sesion.aciertos++;
    sesion.enfocar = 'siguiente';
    // registrarEjercicio guarda, da la XP y dispara el redibujo (evento 'cambio').
    registrarEjercicio({
      tipo: sesion.tipoId,
      titulo: sesion.ejercicio.titulo,
      materia: sesion.ejercicio.materia,
      correcto: resultado.correcto,
      xp: XP_POR_NIVEL[sesion.nivel],
      combo: sesion.combo,
    });
  });

  pantalla.addEventListener('click', (e) => {
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    if (accion === 'salir') {
      sesion = null;
      renderEntrenamiento(raiz);
    }
    if (accion === 'siguiente') {
      nuevoEjercicio();
      renderEntrenamiento(raiz);
      window.scrollTo(0, 0);
    }
  });

  // Foco: al abrir un ejercicio, en el primer campo; al corregir, en "Siguiente".
  if (sesion.enfocar === 'campo') pantalla.querySelector('.ejercicio__form input, .ejercicio__form textarea')?.focus({ preventScroll: true });
  if (sesion.enfocar === 'siguiente') {
    pantalla.querySelector('[data-accion="siguiente"]')?.focus({ preventScroll: true });
    // En el celu el resultado queda abajo del formulario: lo traemos a la vista
    // (en el próximo cuadro, después de que main.js restaure el scroll).
    requestAnimationFrame(() => pantalla.querySelector('.resultado')?.scrollIntoView({ block: 'nearest' }));
  }
  sesion.enfocar = null;
}

/**
 * Parámetros de ruta: #/entrenar?tipo=oc-bases&nivel=2&variante=resta
 * (los usa el botón "Practicar" de las lecciones).
 */
export function renderEntrenamiento(raiz, parametros = new URLSearchParams()) {
  const tipoPedido = parametros.get('tipo');
  if (tipoPedido) {
    const semilla = parametros.has('semilla') ? Number(parametros.get('semilla')) : null;
    empezarSesion(tipoPedido, Number(parametros.get('nivel')) || 1, parametros.get('variante'), semilla);
    // Limpiamos los parámetros de la URL sin disparar otra navegación.
    history.replaceState(null, '', '#/entrenar');
  }

  if (sesion) {
    raiz.innerHTML = htmlEjercicio();
    conectarEjercicio(raiz);
  } else {
    raiz.innerHTML = htmlVestuario(perfilActual());
    conectarVestuario(raiz);
  }
}
