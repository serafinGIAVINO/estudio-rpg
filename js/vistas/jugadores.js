// Jugadores: EL lugar para cambiar de jugador, crear, renombrar y borrar.
// Se abre tocando el chip con tu nombre (arriba a la derecha).

import { perfilActual, activarPerfil } from '../nucleo/estado.js';
import { listaJugadores, renombrarJugador, borrarJugador } from '../nucleo/perfiles.js';
import { abrirDialogo, confirmar, esc } from '../ui/dom.js';
import { icono } from '../ui/iconos.js';
import { toast } from '../ui/fx.js';
import { abrirNuevoJugador } from './bienvenida.js';

function htmlJugadores() {
  const actual = perfilActual();
  return `
    <h2 class="dialogo__titulo">Jugadores</h2>
    <ul class="lista-filas">
      ${listaJugadores().map((j) => `
        <li class="fila">
          <span class="fila__nombre">${icono('jugador')} ${esc(j.nombre)}</span>
          ${j.id === actual.id
            ? '<span class="insignia">Jugando</span>'
            : `<button type="button" class="boton boton--secundario boton--chico" data-usar="${esc(j.id)}">Jugar</button>`}
          <button type="button" class="boton-icono" data-borrar="${esc(j.id)}" aria-label="Borrar a ${esc(j.nombre)}">${icono('basura')}</button>
        </li>`).join('')}
    </ul>

    <form class="fila-form" data-form="nombre">
      <label class="campo"><span>Tu nombre</span><input name="nombre" value="${esc(actual.nombre)}" required maxlength="30"></label>
      <button type="submit" class="boton boton--fantasma">Renombrar</button>
    </form>

    <div class="dialogo__acciones">
      <button type="button" class="boton boton--secundario" data-accion="nuevo">${icono('mas')} Nuevo jugador</button>
      <button type="button" class="boton boton--fantasma" data-cerrar>Cerrar</button>
    </div>`;
}

export function abrirJugadores() {
  abrirDialogo({
    etiqueta: 'Jugadores',
    html: htmlJugadores(),
    alAbrir: (dialogo) => {
      const cuerpo = dialogo.querySelector('.dialogo__cuerpo');
      const redibujar = () => { cuerpo.innerHTML = htmlJugadores(); };

      cuerpo.addEventListener('submit', (e) => {
        e.preventDefault();
        renombrarJugador(e.target.nombre.value.trim());
        toast('Nombre guardado.', { tipo: 'exito' });
        redibujar();
      });

      cuerpo.addEventListener('click', async (e) => {
        const usar = e.target.closest('[data-usar]');
        if (usar) {
          dialogo.close();
          activarPerfil(usar.dataset.usar);
          return;
        }
        if (e.target.closest('[data-accion="nuevo"]')) {
          dialogo.close();
          abrirNuevoJugador();
          return;
        }
        const borrar = e.target.closest('[data-borrar]');
        if (borrar) {
          const j = listaJugadores().find((x) => x.id === borrar.dataset.borrar);
          const ok = await confirmar(`Se borran TODOS los datos de ${j.nombre} en este navegador. Si los querés conservar, exportá un backup antes (en Ajustes).`,
            { titulo: `¿Borrar a ${j.nombre}?`, aceptar: 'Borrar jugador', peligro: true });
          if (!ok) return;
          const eraActual = j.id === perfilActual()?.id;
          borrarJugador(j.id);
          if (eraActual || !perfilActual()) dialogo.close();
          else redibujar();
        }
      });
    },
  });
}
