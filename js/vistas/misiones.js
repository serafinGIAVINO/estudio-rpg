// Misiones: el plan de estudio. Cada materia es una misión y cada tema una quest,
// agrupadas por semana del plan.

import { perfilActual } from '../nucleo/estado.js';
import { hoyISO, formatoCorto, formatoLargo, diferenciaDias } from '../nucleo/fechas.js';
import { semanaDelPlan, totalSemanas, rangoDeSemana } from '../nucleo/plan.js';
import { XP_POR_QUEST } from '../nucleo/xp.js';
import { esc, colorSeguro } from '../ui/dom.js';
import { icono } from '../ui/iconos.js';
import { htmlBarra, animarBarras } from '../ui/barra.js';
import { htmlQuest, conectarQuests, abrirNuevaQuest } from './quest.js';

let filtro = 'todas'; // materia elegida en los chips (se recuerda al volver)

function tituloGrupo(plan, desde, hasta) {
  if (desde == null) return 'Sin semana asignada';
  const nombre = desde === hasta ? `Semana ${desde}` : `Semanas ${desde}–${hasta}`;
  if (!plan.inicio) return nombre;
  return `${nombre} <span class="semana__fechas">${formatoCorto(rangoDeSemana(plan, desde).desde)} → ${formatoCorto(rangoDeSemana(plan, hasta).hasta)}</span>`;
}

function htmlMateria(perfil, materia, semanaActual) {
  const quests = perfil.quests.filter((q) => q.materiaId === materia.id);
  const hechas = quests.filter((q) => q.hecha).length;
  const color = colorSeguro(materia.color);

  // Agrupamos por rango de semanas: "1-2", "3-4"…
  const grupos = new Map();
  for (const q of quests) {
    const clave = `${q.semanaDesde ?? 'x'}-${q.semanaHasta ?? 'x'}`;
    if (!grupos.has(clave)) grupos.set(clave, { desde: q.semanaDesde, hasta: q.semanaHasta ?? q.semanaDesde, quests: [] });
    grupos.get(clave).quests.push(q);
  }
  const ordenados = [...grupos.values()].sort((a, b) => (a.desde ?? 999) - (b.desde ?? 999) || (a.hasta ?? 999) - (b.hasta ?? 999));

  return `
    <section class="panel mision" style="--acento:${color};--color-materia:${color}" aria-labelledby="mision-${esc(materia.id)}">
      <header class="mision__cabecera">
        <div>
          <h2 class="mision__titulo" id="mision-${esc(materia.id)}">${esc(materia.nombre)}</h2>
          ${materia.nombreLargo && materia.nombreLargo !== materia.nombre ? `<p class="mision__subtitulo">${esc(materia.nombreLargo)}</p>` : ''}
        </div>
        <p class="mision__conteo numero-pixel" aria-label="${hechas} de ${quests.length} completadas">${hechas}/${quests.length}</p>
      </header>
      ${htmlBarra({ clave: `mision:${materia.id}`, valor: quests.length ? hechas / quests.length : 0, tipo: 'materia', etiqueta: `Progreso de ${materia.nombre}`, actual: hechas, max: quests.length })}

      ${ordenados.map((g) => {
        const esActual = semanaActual != null && g.desde != null && g.desde <= semanaActual && semanaActual <= g.hasta;
        return `
          <div class="semana ${esActual ? 'semana--actual' : ''}">
            <h3 class="semana__titulo">${tituloGrupo(perfil.plan, g.desde, g.hasta)} ${esActual ? '<span class="insignia">Ahora</span>' : ''}</h3>
            <ul class="lista-quests">${g.quests.map((q) => htmlQuest(perfil, q)).join('')}</ul>
          </div>`;
      }).join('')}

      ${quests.length ? '' : '<p class="nota">Esta materia todavía no tiene quests.</p>'}
      <button type="button" class="boton boton--fantasma boton--chico" data-nueva-quest="${esc(materia.id)}">${icono('mas')} Agregar quest</button>
    </section>`;
}

function htmlPlan(perfil, hoy, semana) {
  const { plan } = perfil;
  if (!plan.inicio) {
    return '<p class="nota">Sin fechas de plan. Podés ponerlas en <a href="#/ajustes">Ajustes</a> para ver las semanas.</p>';
  }
  const total = totalSemanas(plan);
  let texto;
  let valor = 0;
  if (semana < 1) {
    const faltan = diferenciaDias(hoy, plan.inicio);
    texto = `Arranca el ${formatoLargo(plan.inicio)} (en ${faltan} ${faltan === 1 ? 'día' : 'días'})`;
  } else if (total && semana > total) {
    texto = 'Plan terminado';
    valor = 1;
  } else {
    texto = `Semana ${semana}${total ? ` de ${total}` : ''}`;
    valor = total ? semana / total : 0;
  }
  return `
    <div class="panel plan-resumen">
      <p class="plan-resumen__nombre">${esc(plan.nombre || 'Plan de estudio')}</p>
      <p class="plan-resumen__semana">${texto}</p>
      ${total ? htmlBarra({ clave: 'plan', valor, tipo: 'plan', etiqueta: 'Avance del plan', actual: Math.max(0, Math.min(semana, total)), max: total }) : ''}
      <p class="nota">Cada tema tachado da <strong>+${XP_POR_QUEST} XP</strong>. El lápiz abre la lección del tema, tus apuntes y el botón para practicar.</p>
    </div>`;
}

export function renderMisiones(raiz) {
  const perfil = perfilActual();
  const hoy = hoyISO();
  const semana = semanaDelPlan(perfil.plan, hoy);
  if (filtro !== 'todas' && !perfil.materias.some((m) => m.id === filtro)) filtro = 'todas';
  const visibles = filtro === 'todas' ? perfil.materias : perfil.materias.filter((m) => m.id === filtro);

  raiz.innerHTML = `
    <div class="pantalla">
      <header class="pantalla__cabecera">
        <h1 class="titulo-pantalla">Misiones</h1>
      </header>
      ${htmlPlan(perfil, hoy, semana)}
      ${perfil.materias.length > 1 ? `
        <div class="chips chips--filtro" role="group" aria-label="Filtrar por materia">
          <button type="button" class="chip ${filtro === 'todas' ? 'chip--activo' : ''}" data-filtro="todas" aria-pressed="${filtro === 'todas'}">Todas</button>
          ${perfil.materias.map((m) => `
            <button type="button" class="chip ${filtro === m.id ? 'chip--activo' : ''}" data-filtro="${esc(m.id)}" aria-pressed="${filtro === m.id}" style="--color-materia:${colorSeguro(m.color)}">${esc(m.nombre)}</button>`).join('')}
        </div>` : ''}
      ${perfil.materias.length
        ? visibles.map((m) => htmlMateria(perfil, m, semana)).join('')
        : '<div class="panel"><p>Todavía no tenés materias. <a href="#/ajustes">Agregalas en Ajustes</a>.</p></div>'}
    </div>`;

  const pantalla = raiz.querySelector('.pantalla');
  conectarQuests(pantalla);
  pantalla.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-filtro]');
    if (chip) {
      filtro = chip.dataset.filtro;
      renderMisiones(raiz);
      raiz.querySelector(`[data-filtro="${CSS.escape(filtro)}"]`)?.focus(); // no perder el foco del teclado
      return;
    }
    const nueva = e.target.closest('[data-nueva-quest]');
    if (nueva) abrirNuevaQuest(nueva.dataset.nuevaQuest, semana >= 1 ? semana : null);
  });
  animarBarras(pantalla);
}
