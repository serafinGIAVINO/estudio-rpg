// Logros: estadísticas generales + la vitrina de insignias (desbloqueadas y pendientes).

import { perfilActual } from '../nucleo/estado.js';
import { LOGROS, calcularEstadisticas } from '../nucleo/logros.js';
import { formatoMinutos } from '../nucleo/fechas.js';
import { esc, enlaceAyuda } from '../ui/dom.js';
import { icono } from '../ui/iconos.js';
import { htmlBarra, animarBarras } from '../ui/barra.js';

/** Muestra el progreso con la unidad correcta ("2 h 10 min / 10 h", "3 / 7 días"). */
function textoProgreso(logro, actual, objetivo) {
  if (logro.unidad === 'min') return `${formatoMinutos(actual)} / ${formatoMinutos(objetivo)}`;
  return `${actual} / ${objetivo}${logro.unidad ? ` ${logro.unidad}` : ''}`;
}

const fechaCorta = (ts) => new Date(ts).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });

export function renderLogros(raiz) {
  const perfil = perfilActual();
  const e = calcularEstadisticas(perfil);
  const desbloqueados = LOGROS.filter((l) => perfil.logros[l.id]).length;

  const estadisticas = [
    ['Tiempo total', formatoMinutos(e.totalMinutos)],
    ['Sesiones', e.sesiones],
    ['Quests', e.questsHechas],
    ['Jefes vencidos', e.jefesVencidos],
    ['Racha récord', `${e.rachaMax} d`],
    ['Bloques de foco', e.pomodoros],
    ['Ejercicios acertados', e.ejerciciosAcertados],
    ['Cartas acertadas', e.cartasAcertadas],
  ];

  raiz.innerHTML = `
    <div class="pantalla">
      <header class="pantalla__cabecera">
        <h1 class="titulo-pantalla">Logros</h1>
        <p class="pantalla__bajada"><span class="numero-pixel">${desbloqueados}/${LOGROS.length}</span> insignias desbloqueadas</p>
        ${enlaceAyuda('Tus números y tus insignias, todo acá.', 'logros')}
      </header>

      <section class="estadisticas" aria-label="Estadísticas">
        ${estadisticas.map(([nombre, valor]) => `
          <div class="estadistica panel">
            <p class="estadistica__valor">${esc(valor)}</p>
            <p class="estadistica__nombre">${nombre}</p>
          </div>`).join('')}
      </section>

      <ul class="vitrina">
        ${LOGROS.map((logro) => {
          const ts = perfil.logros[logro.id];
          const { actual, objetivo } = logro.progreso(e);
          return `
            <li class="panel logro ${ts ? 'logro--desbloqueado' : 'logro--bloqueado'}">
              <div class="logro__icono">${icono(ts ? logro.icono : 'candado')}</div>
              <div class="logro__info">
                <h2 class="logro__titulo">${esc(logro.titulo)}</h2>
                <p class="logro__descripcion">${esc(logro.descripcion)}</p>
                ${ts
                  ? `<p class="logro__fecha">Desbloqueado el ${fechaCorta(ts)}</p>`
                  : `${htmlBarra({ clave: `logro:${logro.id}`, valor: actual / objetivo, tipo: 'logro', etiqueta: `Progreso de ${logro.titulo}`, actual, max: objetivo })}
                     <p class="logro__progreso">${textoProgreso(logro, actual, objetivo)}</p>`}
              </div>
            </li>`;
        }).join('')}
      </ul>
    </div>`;
  animarBarras(raiz.querySelector('.pantalla'));
}
