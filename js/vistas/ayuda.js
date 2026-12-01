// "Cómo funciona": las reglas del juego en un solo lugar.
//
// Las demás pantallas muestran una línea corta y un enlace a la sección que les toca:
//   #/ayuda?seccion=cartas
// Los números (XP, días de cada caja…) se leen de las mismas constantes que usa el juego,
// así esta pantalla nunca queda desactualizada si se cambia una regla.

import { XP_POR_MINUTO, XP_POR_QUEST, RANGOS, xpParaSubir } from '../nucleo/xp.js';
import { XP_POR_NIVEL, NIVELES } from '../nucleo/ejercicios/index.js';
import { INTERVALOS, XP_POR_CARTA, NUEVAS_POR_SESION } from '../nucleo/flashcards.js';
import { markdownAHTML } from '../ui/markdown.js';

const miles = (n) => n.toLocaleString('es-AR'); // 7110 → "7.110"

const SECCIONES = [
  {
    id: 'xp',
    titulo: 'XP y niveles',
    texto: () => [
      'Todo lo que hacés para estudiar te da **XP**:',
      '',
      '| Qué | XP |',
      '|---|---|',
      `| 1 minuto de estudio registrado | ${XP_POR_MINUTO} |`,
      `| Tachar un tema del plan | ${XP_POR_QUEST} |`,
      `| Ejercicio bien resuelto | ${Object.entries(XP_POR_NIVEL).map(([n, xp]) => `${xp} (${NIVELES[n].toLowerCase()})`).join(' · ')} |`,
      `| Flashcard acertada | ${XP_POR_CARTA} |`,
      '',
      `Cada nivel pide un poco más que el anterior: para pasar del nivel 1 al 2 hacen falta **${miles(xpParaSubir(1))} XP**; del 5 al 6, **${miles(xpParaSubir(5))}**; del 10 al 11, **${miles(xpParaSubir(10))}**.`,
      '',
      `Al llegar a ciertos niveles cambia tu **rango** y tu personaje consigue equipo nuevo: ${RANGOS.map((r) => `${r.nombre} (${r.desde})`).join(', ')}.`,
    ],
  },
  {
    id: 'racha',
    titulo: 'La racha',
    texto: () => [
      'La racha cuenta los **días seguidos** en los que registraste al menos una sesión de estudio (con **Registrar sesión** o con el **modo Foco**).',
      '',
      '- Si hoy todavía no estudiaste, la racha **sigue viva hasta medianoche**: Inicio te avisa.',
      '- Si un día no estudiás, se corta. El récord queda guardado.',
      '- Los ejercicios y las cartas dan XP, pero **no cuentan para la racha**: la racha mide tiempo de estudio.',
      '- En el calendario de Inicio cada cuadradito es un día; cuanto más fuerte el color, más minutos. Tocalo para ver qué estudiaste.',
    ],
  },
  {
    id: 'misiones',
    titulo: 'Misiones y lecciones',
    texto: () => [
      'Cada materia es una **misión** y cada tema del plan es una **quest**, ordenadas por semana. La semana en curso aparece marcada como **Ahora**.',
      '',
      `- Tachá un tema cuando lo termines: **+${XP_POR_QUEST} XP**. Si lo destildás, se descuenta.`,
      '- El **lápiz** de cada tema abre la **lección** (teoría y ejemplos resueltos), **tus apuntes** y los botones para **practicar** ese tema.',
      '- Los temas y las fechas del plan se cambian en **Ajustes**.',
    ],
  },
  {
    id: 'foco',
    titulo: 'Modo concentración (Foco)',
    texto: () => [
      'Se abre desde **Inicio**. Elegís materia y tema, y arranca un bloque de estudio seguido de un descanso (por defecto 25 + 5 minutos; se cambia en el mismo formulario).',
      '',
      '- Al terminar el bloque, la **sesión se registra sola** y ganás la XP.',
      '- Podés cambiar de pestaña: el tiempo se calcula con la hora real. Si el celu suspende el navegador, el bloque se registra cuando vuelvas.',
      '- Mientras hay un bloque en curso, el tiempo se ve arriba; tocalo para volver a Foco.',
      '- **Terminar y guardar** registra los minutos que llevás; **Abandonar** no registra nada.',
    ],
  },
  {
    id: 'entrenar',
    titulo: 'Entrenamiento',
    texto: () => [
      'Ejercicios generados al azar de Orga, Mate 1 y CADP, corregidos al instante.',
      '',
      '- Elegí el **nivel** arriba y tocá un tema para empezar. Algunos temas tienen partes para practicar por separado (por ejemplo, "Solo Ca1 y Ca2").',
      '- Si te equivocás, ves la **resolución paso a paso**. Si acertás, sumás XP y **combo** (aciertos seguidos).',
      '- Con el teclado: **Enter** comprueba y **Enter** otra vez pasa al siguiente.',
      '- La XP del ejercicio cuenta para la materia, así que también le baja vida a sus jefes.',
    ],
  },
  {
    id: 'cartas',
    titulo: 'Cartas (flashcards)',
    texto: () => [
      'Las cartas usan **repaso espaciado** (sistema Leitner): cada carta está en una caja, y cuanto mejor la sabés, más tarda en volver.',
      '',
      '| Caja | Vuelve en |',
      '|---|---|',
      ...INTERVALOS.map((d, i) => `| ${i + 1} | ${d} ${d === 1 ? 'día' : 'días'} |`),
      '',
      '- Si la sabías, sube una caja. Si no, vuelve a la caja 1 y se repite al final del combate (esa segunda vez no da XP).',
      `- **Repasar lo de hoy** aparece cuando tenés cartas que te tocan. **Combatir** en un mazo suma también hasta ${NUEVAS_POR_SESION} cartas nuevas.`,
      `- Cada acierto da **${XP_POR_CARTA} XP**. Teclado: **Espacio** da vuelta la carta, **1** = no la sabía, **2** = la sabía.`,
      '- Podés crear tus propios mazos o importarlos desde un archivo JSON.',
    ],
  },
  {
    id: 'jefes',
    titulo: 'Jefes (parciales)',
    texto: () => [
      'Cada parcial es un **jefe** con una barra de vida. La vida baja con **toda la XP que ganás en esa materia** hasta la fecha del parcial: sesiones, temas, ejercicios y cartas.',
      '',
      `- 1 XP = 1 de daño. Como 1 minuto da ${XP_POR_MINUTO} XP, un jefe de 6.000 de vida pide unas 10 horas de esa materia.`,
      '- Si una materia tiene dos parciales, el segundo solo recibe la XP ganada después del primero.',
      '- Si llega la fecha y le queda vida, el jefe **escapa**.',
      '- El próximo jefe aparece en Inicio; tocalo para ver todos.',
    ],
  },
  {
    id: 'logros',
    titulo: 'Logros y estadísticas',
    texto: () => [
      'En **Logros** están todas tus estadísticas (tiempo total, sesiones, ejercicios, cartas…) y las insignias: las desbloqueadas y cuánto te falta para las demás.',
    ],
  },
  {
    id: 'datos',
    titulo: 'Tus datos y los jugadores',
    texto: () => [
      'Todo se guarda **solo en este navegador**. Si borrás los datos de navegación o cambiás de celular, se pierden: **exportá un backup** cada tanto desde **Ajustes**.',
      '',
      '- Pueden jugar varias personas en el mismo navegador, cada una con sus datos. Para cambiar de jugador, crear uno nuevo o cambiarte el nombre, **tocá tu nombre arriba**.',
      '- Las materias, el plan y el backup se manejan en **Ajustes**.',
    ],
  },
];

export function renderAyuda(raiz, parametros = new URLSearchParams()) {
  raiz.innerHTML = `
    <div class="pantalla ayuda">
      <header class="pantalla__cabecera">
        <h1 class="titulo-pantalla">Cómo funciona</h1>
        <div class="chips" role="navigation" aria-label="Secciones de la ayuda">
          ${SECCIONES.map((s) => `<button type="button" class="chip" data-ir="${s.id}">${s.titulo}</button>`).join('')}
        </div>
      </header>
      ${SECCIONES.map((s) => `
        <section class="panel ayuda__seccion" id="ayuda-${s.id}" aria-labelledby="ayuda-titulo-${s.id}">
          <h2 class="titulo-seccion" id="ayuda-titulo-${s.id}">${s.titulo}</h2>
          <div class="md">${markdownAHTML(s.texto().join('\n'))}</div>
        </section>`).join('')}
    </div>`;

  const pantalla = raiz.querySelector('.pantalla');
  // Va a la sección y la resalta un momento (sirve también para la última, que no puede quedar arriba de todo).
  const ir = (id) => {
    const seccion = pantalla.querySelector(`#ayuda-${CSS.escape(id)}`);
    if (!seccion) return;
    seccion.scrollIntoView({ block: 'start' });
    for (const s of pantalla.querySelectorAll('.ayuda__seccion--destacada')) s.classList.remove('ayuda__seccion--destacada');
    seccion.classList.add('ayuda__seccion--destacada');
  };
  pantalla.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-ir]');
    if (chip) ir(chip.dataset.ir);
  });

  // Si venimos de "Cómo funciona →" de otra pantalla, vamos directo a su sección.
  const seccion = parametros.get('seccion');
  if (seccion) {
    history.replaceState(null, '', '#/ayuda');
    requestAnimationFrame(() => ir(seccion)); // después de que main.js haga scroll arriba
  }
}
