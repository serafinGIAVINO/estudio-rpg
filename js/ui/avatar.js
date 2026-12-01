// El avatar: un estudiante encapuchado de 16x16 píxeles, original de esta app.
// Con cada RANGO (ver nucleo/xp.js) cambia de colores y suma equipo:
//   Novato → Aprendiz (bufanda) → Estudioso (libro) → Erudito (capa)
//   → Maestro (corona) → Leyenda (aura brillante y ojos de neón)

import { spriteSVG, superponer } from './pixeles.js';
import { rangoDeNivel } from '../nucleo/xp.js';

// o = contorno, h = capucha, s = piel, e = ojos, b = túnica, l = piernas
const BASE = [
  '................',
  '.....oooooo.....',
  '....ohhhhhho....',
  '...ohhhhhhhho...',
  '...ohssssssho...',
  '...ohsessesho...',
  '...ohssssssho...',
  '....ohssssho....',
  '....obbbbbbo....',
  '...obbbbbbbbo...',
  '..osbbbbbbbbso..',
  '...obbbbbbbbo...',
  '...obbbbbbbbo...',
  '....oll..llo....',
  '....oll..llo....',
  '....ooo..ooo....',
];

// Capas de equipo. '.' = no cambia nada en ese píxel.
const CAPAS = {
  bufanda: {
    modo: 'encima',
    filas: [
      '', '', '', '', '', '', '', '',
      '....offffffo....',
      '.....f..........',
    ],
  },
  libro: {
    modo: 'encima',
    filas: [
      '', '', '', '', '', '', '', '', '',
      '.............kk.',
      '.............kk.',
      '.............kk.',
    ],
  },
  capa: {
    modo: 'detras', // solo se ve por detrás del cuerpo
    filas: [
      '', '', '', '', '', '', '', '', '',
      '..c..........c..',
      '.c............c.',
      '.cc..........cc.',
      '.cc..........cc.',
      '.ccc........ccc.',
      '.cc..........cc.',
    ],
  },
  corona: {
    modo: 'encima',
    filas: [
      '.....g.gg.g.....',
      '.....gggggg.....',
    ],
  },
};

// Un "equipo" por rango, en el mismo orden que RANGOS.
const EQUIPOS = [
  { capucha: '#5b6aa8', tunica: '#2f3d78', capas: [] },
  { capucha: '#2fd8e8', tunica: '#1f4f80', capas: ['bufanda'] },
  { capucha: '#8f5bff', tunica: '#3a2a80', capas: ['bufanda', 'libro'] },
  { capucha: '#ff4fb3', tunica: '#5a1f6e', capas: ['capa', 'bufanda', 'libro'], capa: '#3a1f8f' },
  { capucha: '#ff9a3e', tunica: '#6e1f4a', capas: ['capa', 'bufanda', 'libro', 'corona'], capa: '#c0265a' },
  { capucha: '#3ef0ff', tunica: '#14204a', capas: ['capa', 'bufanda', 'libro', 'corona'], capa: '#7a3eff', aura: true, ojos: '#3ef0ff' },
];

export function avatarSVG(nivel, { clase = '' } = {}) {
  const rango = rangoDeNivel(nivel);
  const equipo = EQUIPOS[rango.indice];

  let filas = BASE;
  for (const nombre of equipo.capas) {
    filas = superponer(filas, CAPAS[nombre].filas, CAPAS[nombre].modo);
  }

  const paleta = {
    o: '#05060c', s: '#f0c8a0', l: '#2b2f4a',
    h: equipo.capucha, b: equipo.tunica, e: equipo.ojos ?? '#0a0c16',
    f: '#ff3ea5', k: '#ffd23e', c: equipo.capa ?? '#7a3eff', g: '#ffe45e',
  };
  const svg = spriteSVG(filas, paleta, { etiqueta: `Avatar ${rango.nombre}, nivel ${nivel}` });
  return `<div class="avatar ${equipo.aura ? 'avatar--aura' : ''} ${clase}">${svg}</div>`;
}
