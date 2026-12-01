// Cartas ("combates"): flashcards con repaso espaciado.
//
// Dos estados, igual que el entrenamiento:
//   - sin combate → lista de mazos (precargados y propios) con sus números
//   - con combate → una carta por vez: Ver respuesta → La sabía / No la sabía
// Teclado en el combate: Espacio = dar vuelta, 1 = no la sabía, 2 = la sabía.

import { perfilActual } from '../nucleo/estado.js';
import {
  todosLosMazos, resumenMazo, armarSesion, prepararMazoImportado, INTERVALOS, XP_POR_CARTA,
} from '../nucleo/flashcards.js';
import {
  responderCarta, crearMazo, agregarMazo, editarMazo, borrarMazo, agregarCarta, borrarCarta,
} from '../nucleo/juego.js';
import { materiaPorId } from '../nucleo/consultas.js';
import { hoyISO } from '../nucleo/fechas.js';
import {
  esc, colorSeguro, abrirDialogo, confirmar, leerArchivoJSON, opcionesMaterias,
} from '../ui/dom.js';
import { icono, jefeSVG } from '../ui/iconos.js';
import { htmlBarra, animarBarras } from '../ui/barra.js';
import { markdownAHTML } from '../ui/markdown.js';
import { toast } from '../ui/fx.js';
import { MATERIAS_DE_EJERCICIOS } from '../nucleo/ejercicios/index.js';

let combate = null;      // { titulo, color, cola, indice, volteada, aciertos, fallos, xp, vidaMax, repasadas }
let mazosCache = null;   // última lista de mazos cargada (para dibujar sin esperar)

/** Color y nombre de la materia de un mazo (si el jugador no la tiene, usa los de los ejercicios). */
function materiaDeMazo(perfil, mazo) {
  if (!mazo.materiaId) return { nombre: 'Sin materia', color: '#8f5bff' };
  const delJugador = perfil.materias.find((m) => m.id === mazo.materiaId);
  const base = MATERIAS_DE_EJERCICIOS.find((m) => m.id === mazo.materiaId);
  const m = delJugador ?? base ?? materiaPorId(perfil, mazo.materiaId);
  return { nombre: m.nombre, color: colorSeguro(m.color) };
}

// ---------- Empezar un combate ----------

function empezarCombate(mazos, titulo, { incluirNuevas = true } = {}) {
  const perfil = perfilActual();
  const cola = armarSesion(perfil, mazos, hoyISO(), { incluirNuevas });
  if (!cola.length) {
    toast('No hay cartas para repasar ahora. ¡Volvé mañana!', { icono: 'cartas' });
    return false;
  }
  combate = {
    titulo,
    color: mazos.length === 1 ? materiaDeMazo(perfil, mazos[0]).color : 'var(--violeta)',
    cola: cola.map((x) => ({ ...x, repaso: false })),
    indice: 0,
    volteada: false,
    aciertos: 0,
    fallos: 0,
    xp: 0,
    vidaMax: cola.length,
  };
  return true;
}

// ---------- Lista de mazos ----------

function htmlLista(perfil, mazos) {
  const hoy = hoyISO();
  const resumenes = mazos.map((m) => ({ mazo: m, r: resumenMazo(perfil, m, hoy) }));
  const totalHoy = resumenes.reduce((s, x) => s + x.r.paraHoy, 0);

  return `
    <div class="pantalla">
      <header class="pantalla__cabecera">
        <h1 class="titulo-pantalla">Cartas</h1>
        <p class="pantalla__bajada">Flashcards con <strong>repaso espaciado</strong>: si sabés una carta, sube de caja y vuelve más tarde
          (${INTERVALOS.map((d, i) => `caja ${i + 1}: ${d} ${d === 1 ? 'día' : 'días'}`).join(' · ')}); si no, vuelve a la caja 1.
          Cada acierto da <strong>${XP_POR_CARTA} XP</strong>.</p>
      </header>

      <section class="panel panel--hoy" aria-labelledby="titulo-hoy">
        <h2 class="titulo-seccion" id="titulo-hoy">Para hoy</h2>
        <p class="hoy__numero"><span class="numero-pixel">${totalHoy}</span> ${totalHoy === 1 ? 'carta toca' : 'cartas tocan'} repaso hoy</p>
        <button type="button" class="boton boton--principal" data-accion="repasar-hoy" ${totalHoy ? '' : 'disabled'}>${icono('cartas')} Repasar lo de hoy</button>
        ${totalHoy ? '' : '<p class="nota">Elegí un mazo de abajo para aprender cartas nuevas.</p>'}
      </section>

      <div class="fila-botones">
        <button type="button" class="boton boton--secundario boton--chico" data-accion="nuevo-mazo">${icono('mas')} Nuevo mazo</button>
        <button type="button" class="boton boton--fantasma boton--chico" data-accion="importar">Importar mazo (.json)</button>
        <input type="file" accept=".json,application/json" data-archivo="mazo" hidden>
      </div>

      <div class="lista-mazos">
        ${resumenes.map(({ mazo, r }) => {
          const m = materiaDeMazo(perfil, mazo);
          return `
            <article class="panel mazo" style="--acento:${m.color};--color-materia:${m.color}">
              <p class="mazo__materia">${esc(m.nombre)}${mazo.origen === 'propio' ? ' · tu mazo' : ''}</p>
              <h2 class="mazo__nombre">${esc(mazo.nombre)}</h2>
              ${mazo.descripcion ? `<p class="nota">${esc(mazo.descripcion)}</p>` : ''}
              <div class="mazo__cajas" role="img" aria-label="Cartas por caja: ${r.porCaja.map((n, i) => `${i === 0 ? 'nuevas' : `caja ${i}`} ${n}`).join(', ')}">
                ${r.porCaja.map((n, i) => `<span class="mazo__caja mazo__caja--${i}" style="flex-grow:${n}" title="${i === 0 ? 'Nuevas' : `Caja ${i}`}: ${n}"></span>`).join('')}
              </div>
              <p class="mazo__numeros">
                <span><strong>${r.paraHoy}</strong> para hoy</span>
                <span><strong>${r.nuevas}</strong> nuevas</span>
                <span><strong>${r.dominadas}</strong>/${r.total} dominadas</span>
              </p>
              <div class="fila-botones">
                <button type="button" class="boton boton--principal boton--chico" data-combatir="${esc(mazo.id)}" ${r.paraHoy + r.nuevas ? '' : 'disabled'}>${icono('espada')} Combatir</button>
                ${mazo.origen === 'propio' ? `<button type="button" class="boton boton--fantasma boton--chico" data-editar-mazo="${esc(mazo.id)}">Editar cartas</button>` : ''}
              </div>
            </article>`;
        }).join('')}
      </div>
    </div>`;
}

function conectarLista(raiz, mazos) {
  const pantalla = raiz.querySelector('.pantalla');
  pantalla.addEventListener('click', (e) => {
    const el = e.target.closest('button');
    if (!el) return;
    if (el.dataset.accion === 'repasar-hoy' && empezarCombate(mazos, 'Repaso de hoy', { incluirNuevas: false })) dibujar(raiz);
    if (el.dataset.accion === 'nuevo-mazo') abrirNuevoMazo();
    if (el.dataset.accion === 'importar') pantalla.querySelector('[data-archivo="mazo"]').click();
    if (el.dataset.combatir) {
      const mazo = mazos.find((m) => m.id === el.dataset.combatir);
      if (mazo && empezarCombate([mazo], mazo.nombre)) dibujar(raiz);
    }
    if (el.dataset.editarMazo) abrirEditorMazo(el.dataset.editarMazo);
  });
  pantalla.querySelector('[data-archivo="mazo"]').addEventListener('change', async (e) => {
    const archivo = e.target.files[0];
    e.target.value = '';
    if (!archivo) return;
    try {
      const mazo = prepararMazoImportado(await leerArchivoJSON(archivo), perfilActual().materias);
      agregarMazo(mazo);
      toast(`Mazo "${mazo.nombre}" importado con ${mazo.tarjetas.length} cartas.`, { tipo: 'exito' });
    } catch (error) {
      toast(error.message, { tipo: 'error', duracion: 6000 });
    }
  });
  animarBarras(pantalla);
}

// ---------- Combate ----------

function htmlCombate() {
  const c = combate;
  const actual = c.cola[c.indice];
  const terminado = !actual;
  const vida = c.vidaMax - c.aciertos;

  if (terminado) {
    return `
      <div class="pantalla combate" style="--color-materia:${c.color};--acento:${c.color}">
        <section class="panel combate__fin">
          <div class="combate__guardian combate__guardian--vencido">${jefeSVG(c.color, { vencido: vida === 0 })}</div>
          <p class="combate__fin-titulo">${vida === 0 ? '¡Guardián vencido!' : 'Combate terminado'}</p>
          <p>Acertaste <strong>${c.aciertos}</strong> de ${c.vidaMax} ${c.vidaMax === 1 ? 'carta' : 'cartas'} y ganaste <strong>${c.xp} XP</strong>.</p>
          ${c.fallos ? '<p class="nota">Las que fallaste vuelven mañana (caja 1). Las que sabías, más adelante.</p>' : '<p class="nota">Todas las cartas subieron de caja.</p>'}
          <button type="button" class="boton boton--principal boton--grande" data-accion="salir">Volver a los mazos</button>
        </section>
      </div>`;
  }

  return `
    <div class="pantalla combate" style="--color-materia:${c.color};--acento:${c.color}">
      <div class="entrenamiento__barra">
        <button type="button" class="boton boton--fantasma boton--chico" data-accion="salir">← Mazos</button>
        <p class="entrenamiento__marcador"><span>Carta <strong>${c.indice + 1}/${c.cola.length}</strong></span><span>+${c.xp} XP</span></p>
      </div>

      <section class="panel combate__enemigo" aria-label="Guardián del mazo">
        <div class="combate__guardian">${jefeSVG(c.color)}</div>
        <div class="combate__vida">
          <p class="combate__titulo">Guardián: ${esc(c.titulo)}</p>
          ${htmlBarra({ clave: 'guardian', valor: vida / c.vidaMax, tipo: 'vida', etiqueta: 'Vida del guardián', actual: vida, max: c.vidaMax })}
        </div>
      </section>

      <section class="panel carta ${c.volteada ? 'carta--volteada' : ''}" aria-live="polite">
        ${actual.repaso ? '<p class="carta__aviso">Repaso de una que fallaste (no da XP)</p>' : ''}
        <div class="carta__cara md">${markdownAHTML(actual.carta.frente)}</div>
        ${c.volteada ? `<div class="carta__dorso md">${markdownAHTML(actual.carta.dorso)}</div>` : ''}
      </section>

      ${c.volteada ? `
        <div class="combate__respuestas">
          <button type="button" class="boton boton--peligro boton--grande" data-respuesta="no">No la sabía <kbd>1</kbd></button>
          <button type="button" class="boton boton--principal boton--grande" data-respuesta="si">La sabía <kbd>2</kbd></button>
        </div>` : `
        <button type="button" class="boton boton--secundario boton--grande" data-accion="voltear">Ver respuesta <kbd>Espacio</kbd></button>`}
    </div>`;
}

function responder(acerto, raiz) {
  const c = combate;
  const item = c.cola[c.indice];
  if (!item || !c.volteada) return;
  c.indice++;
  c.volteada = false;
  if (item.repaso) {
    dibujar(raiz); // la segunda vuelta es solo práctica
    return;
  }
  if (acerto) {
    c.aciertos++;
    c.xp += XP_POR_CARTA;
  } else {
    c.fallos++;
    c.cola.push({ ...item, repaso: true }); // vuelve al final del combate
  }
  // responderCarta guarda, da la XP y dispara el redibujo (evento 'cambio').
  responderCarta({ cartaId: item.carta.id, acerto, materiaId: item.mazo.materiaId });
}

function conectarCombate(raiz) {
  const pantalla = raiz.querySelector('.pantalla');
  pantalla.addEventListener('click', (e) => {
    const el = e.target.closest('button');
    if (!el) return;
    if (el.dataset.accion === 'salir') { combate = null; dibujar(raiz); }
    if (el.dataset.accion === 'voltear') { combate.volteada = true; dibujar(raiz); }
    if (el.dataset.respuesta) responder(el.dataset.respuesta === 'si', raiz);
  });

  // Foco en el botón principal, así se puede jugar con Enter o con las teclas.
  pantalla.querySelector('[data-accion="voltear"], [data-respuesta="si"], .combate__fin .boton')?.focus({ preventScroll: true });
  animarBarras(pantalla);

  const teclado = (e) => {
    if (!combate || e.target.closest?.('input, textarea, select') || document.querySelector('dialog[open]')) return;
    if (e.key === ' ' && !combate.volteada && combate.cola[combate.indice]) {
      e.preventDefault();
      combate.volteada = true;
      dibujar(raiz);
    } else if (combate.volteada && (e.key === '1' || e.key === '2')) {
      responder(e.key === '2', raiz);
    }
  };
  document.addEventListener('keydown', teclado);
  return () => document.removeEventListener('keydown', teclado); // main.js lo llama al redibujar/salir
}

// ---------- Editor de mazos propios ----------

function abrirNuevoMazo() {
  const perfil = perfilActual();
  abrirDialogo({
    etiqueta: 'Nuevo mazo',
    html: `
      <form class="formulario">
        <h2 class="dialogo__titulo">Nuevo mazo</h2>
        <label class="campo"><span>Nombre</span><input name="nombre" required maxlength="60" placeholder="Ej: Fórmulas de micro"></label>
        <label class="campo"><span>Materia</span>
          <select name="materia"><option value="">Sin materia</option>${opcionesMaterias(perfil.materias)}</select>
        </label>
        <div class="dialogo__acciones">
          <button type="button" class="boton boton--fantasma" data-cerrar>Cancelar</button>
          <button type="submit" class="boton boton--principal">Crear y agregar cartas</button>
        </div>
      </form>`,
    alAbrir: (dialogo) => {
      dialogo.querySelector('form').addEventListener('submit', (e) => {
        e.preventDefault();
        const form = e.target;
        const id = crearMazo({ nombre: form.nombre.value.trim(), materiaId: form.materia.value || null });
        dialogo.close('ok');
        abrirEditorMazo(id);
      });
    },
  });
}

function htmlEditor(mazo, perfil) {
  return `
    <h2 class="dialogo__titulo">Editar mazo</h2>
    <form class="formulario" data-form="datos">
      <label class="campo"><span>Nombre</span><input name="nombre" required maxlength="60" value="${esc(mazo.nombre)}"></label>
      <label class="campo"><span>Materia</span>
        <select name="materia"><option value="">Sin materia</option>${opcionesMaterias(perfil.materias, mazo.materiaId)}</select>
      </label>
      <button type="submit" class="boton boton--secundario boton--chico">Guardar nombre y materia</button>
    </form>

    <p class="leccion__subtitulo">Cartas (${mazo.tarjetas.length})</p>
    <ul class="lista-filas lista-cartas">
      ${mazo.tarjetas.map((t) => `
        <li class="fila">
          <span class="fila__nombre"><span><strong>${esc(t.frente)}</strong><br><span class="nota">${esc(t.dorso)}</span></span></span>
          <button type="button" class="boton-icono" data-borrar-carta="${esc(t.id)}" aria-label="Borrar carta ${esc(t.frente)}">${icono('basura')}</button>
        </li>`).join('') || '<li class="nota">Todavía no tiene cartas.</li>'}
    </ul>

    <form class="formulario panel-interno" data-form="carta">
      <label class="campo"><span>Frente (pregunta)</span><textarea name="frente" rows="2" required maxlength="500"></textarea></label>
      <label class="campo"><span>Dorso (respuesta)</span><textarea name="dorso" rows="3" required maxlength="1000"></textarea></label>
      <p class="nota">Podés usar formato: **negrita**, \`código\`, listas con -.</p>
      <button type="submit" class="boton boton--principal boton--chico">${icono('mas')} Agregar carta</button>
    </form>

    <div class="dialogo__acciones">
      <button type="button" class="boton boton--peligro boton--chico" data-accion="borrar-mazo">${icono('basura')} Borrar mazo</button>
      <button type="button" class="boton boton--fantasma" data-cerrar>Listo</button>
    </div>`;
}

function abrirEditorMazo(id) {
  const buscar = () => perfilActual().flashcards.propios.find((m) => m.id === id);
  if (!buscar()) return;
  abrirDialogo({
    clase: 'dialogo--ancho',
    etiqueta: 'Editar mazo',
    html: htmlEditor(buscar(), perfilActual()),
    alAbrir: (dialogo) => {
      const cuerpo = dialogo.querySelector('.dialogo__cuerpo');
      const redibujar = (enfocarFrente = false) => {
        const mazo = buscar();
        if (!mazo) { dialogo.close(); return; }
        cuerpo.innerHTML = htmlEditor(mazo, perfilActual());
        if (enfocarFrente) cuerpo.querySelector('[name="frente"]').focus();
      };
      cuerpo.addEventListener('submit', (e) => {
        e.preventDefault();
        const form = e.target;
        if (form.dataset.form === 'datos') {
          editarMazo(id, { nombre: form.nombre.value.trim(), materiaId: form.materia.value || null });
          toast('Mazo guardado.', { tipo: 'exito' });
          redibujar();
        }
        if (form.dataset.form === 'carta') {
          agregarCarta(id, { frente: form.frente.value.trim(), dorso: form.dorso.value.trim() });
          redibujar(true); // listo para escribir la siguiente
        }
      });
      cuerpo.addEventListener('click', async (e) => {
        const borrar = e.target.closest('[data-borrar-carta]');
        if (borrar) {
          borrarCarta(id, borrar.dataset.borrarCarta);
          redibujar();
        }
        if (e.target.closest('[data-accion="borrar-mazo"]')) {
          const mazo = buscar();
          if (await confirmar(`Se borra "${mazo.nombre}" con sus ${mazo.tarjetas.length} cartas y su progreso. La XP ganada se conserva.`,
            { titulo: '¿Borrar mazo?', aceptar: 'Borrar', peligro: true })) {
            borrarMazo(id);
            dialogo.close();
          }
        }
      });
    },
  });
}

// ---------- Dibujo ----------

function dibujar(raiz) {
  limpiarTeclado?.();
  limpiarTeclado = null;
  if (combate) {
    raiz.innerHTML = htmlCombate();
    limpiarTeclado = conectarCombate(raiz);
  } else if (mazosCache) {
    raiz.innerHTML = htmlLista(perfilActual(), mazosCache);
    conectarLista(raiz, mazosCache);
  } else {
    raiz.innerHTML = '<div class="pantalla"><h1 class="titulo-pantalla">Cartas</h1><p class="nota">Cargando mazos…</p></div>';
  }
}
let limpiarTeclado = null;

/**
 * Parámetros: #/cartas?mazo=oc-basico → arranca un combate con ese mazo
 * (lo usa el botón "Repasar con flashcards" de las lecciones).
 */
export function renderCartas(raiz, parametros = new URLSearchParams()) {
  const perfil = perfilActual();
  const pedido = parametros.get('mazo');
  if (pedido) history.replaceState(null, '', '#/cartas');

  // Los mazos precargados llegan con fetch: dibujamos con lo que haya y redibujamos al llegar.
  dibujar(raiz);
  todosLosMazos(perfil).then((mazos) => {
    if (perfilActual() !== perfil || !raiz.isConnected) return;
    mazosCache = mazos;
    if (pedido) {
      const mazo = mazos.find((m) => m.id === pedido);
      if (mazo) empezarCombate([mazo], mazo.nombre);
    }
    // Si mientras tanto el usuario se fue a otra pantalla, no dibujamos encima.
    if (location.hash.startsWith('#/cartas')) dibujar(raiz);
  });
  return () => { limpiarTeclado?.(); limpiarTeclado = null; };
}
