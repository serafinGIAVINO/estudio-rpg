// Íconos pixelados de 8x8, la llama grande de la racha y el sprite de los jefes.
// Todo dibujado a mano para esta app. '#' se pinta con "currentColor",
// o sea, toma el color del texto donde esté el ícono (se adapta solo).

import { spriteSVG } from './pixeles.js';

const ICONOS = {
  casa: [
    '...##...',
    '..####..',
    '.######.',
    '########',
    '.#....#.',
    '.#.##.#.',
    '.#.##.#.',
    '.######.',
  ],
  bandera: [
    '.#......',
    '.#####..',
    '.######.',
    '.#####..',
    '.#......',
    '.#......',
    '.#......',
    '###.....',
  ],
  reloj: [ // reloj de arena
    '########',
    '.#....#.',
    '..#..#..',
    '...##...',
    '...##...',
    '..#..#..',
    '.#.##.#.',
    '########',
  ],
  calavera: [
    '.######.',
    '########',
    '#..##..#',
    '#..##..#',
    '########',
    '.##..##.',
    '..####..',
    '..#.#.#.',
  ],
  trofeo: [
    '########',
    '#.####.#',
    '#.####.#',
    '.######.',
    '..####..',
    '...##...',
    '..####..',
    '.######.',
  ],
  engranaje: [
    '...##...',
    '.######.',
    '.##..##.',
    '###..###',
    '###..###',
    '.##..##.',
    '.######.',
    '...##...',
  ],
  llama: [
    '...#....',
    '...##...',
    '..###.#.',
    '..#####.',
    '.###.##.',
    '.##..##.',
    '.##..##.',
    '..####..',
  ],
  estrella: [
    '...##...',
    '...##...',
    '########',
    '.######.',
    '..####..',
    '.##..##.',
    '.#....#.',
    '........',
  ],
  libro: [
    '##....##',
    '#.#..#.#',
    '#..##..#',
    '#..##..#',
    '#..##..#',
    '#..##..#',
    '#.####.#',
    '###..###',
  ],
  pluma: [
    '......##',
    '.....###',
    '....###.',
    '...###..',
    '..###...',
    '..##....',
    '.#......',
    '#.......',
  ],
  mas: [
    '...##...',
    '...##...',
    '...##...',
    '########',
    '########',
    '...##...',
    '...##...',
    '...##...',
  ],
  jugador: [
    '..####..',
    '..####..',
    '..####..',
    '...##...',
    '.######.',
    '########',
    '########',
    '########',
  ],
  basura: [
    '...##...',
    '########',
    '.######.',
    '.#.##.#.',
    '.#.##.#.',
    '.#.##.#.',
    '.#.##.#.',
    '.######.',
  ],
  espada: [
    '......##',
    '.....###',
    '....###.',
    '.#.###..',
    '..###...',
    '..##....',
    '.#..#...',
    '#.......',
  ],
  cartas: [
    '.#####..',
    '.#...#..',
    '.#.####.',
    '.#.#..#.',
    '.###..#.',
    '...#..#.',
    '...####.',
    '........',
  ],
  puntos: [ // "más"
    '........',
    '........',
    '........',
    '##.##.##',
    '##.##.##',
    '........',
    '........',
    '........',
  ],
  candado: [
    '..####..',
    '.#....#.',
    '.#....#.',
    '########',
    '###..###',
    '###..###',
    '########',
    '########',
  ],
};

/** Devuelve el SVG de un ícono. Si `etiqueta` está vacía, el ícono es decorativo. */
export function icono(nombre, { clase = '', etiqueta = '' } = {}) {
  const filas = ICONOS[nombre] ?? ICONOS.estrella;
  return spriteSVG(filas, { '#': 'currentColor' }, { clase: `icono ${clase}`, etiqueta });
}

// Llama grande de la racha (12x14), con tres tonos: r = borde, n = naranja, a = amarillo.
const LLAMA_GRANDE = [
  '.....r......',
  '.....rr.....',
  '....rrr.....',
  '....rrrr..r.',
  '...rrnrrr.r.',
  '..rrrnnrrrr.',
  '..rrnnnrrrr.',
  '.rrnnaannrrr',
  '.rrnnaaannrr',
  '.rrnaaaaanrr',
  '.rrnnaaannrr',
  '..rrnnannrr.',
  '...rrnnnrr..',
  '.....rrr....',
];

export function llamaSVG({ apagada = false } = {}) {
  const paleta = apagada
    ? { r: '#3a3f5c', n: '#4b5175', a: '#5d6490' }  // gris: racha en 0
    : { r: '#ff3e6c', n: '#ff9a3e', a: '#ffe45e' };
  return spriteSVG(LLAMA_GRANDE, paleta, { clase: 'llama' });
}

// Jefe: un monstruo-bloque original (12x12). b = cuerpo (color de la materia).
const JEFE = [
  '....oooo....',
  '..oobbbboo..',
  '.obbbbbbbbo.',
  '.obwwbbwwbo.',
  '.obwrbbwrbo.',
  'obbbbbbbbbbo',
  'obbttttttbbo',
  'obbtwtwtwtbo',
  '.obbbbbbbbo.',
  '.obbbbbbbbo.',
  '.obo.obo.obo',
  '.ooo.ooo.ooo',
];
// Ojos en cruz cuando está vencido.
const JEFE_VENCIDO_OJOS = {
  3: '.obrwbbrwbo.',
  4: '.obwrbbwrbo.',
};

export function jefeSVG(color, { vencido = false, etiqueta = '' } = {}) {
  const filas = vencido ? JEFE.map((f, i) => JEFE_VENCIDO_OJOS[i] ?? f) : JEFE;
  const paleta = {
    o: '#05060c', b: vencido ? '#4b5175' : color, w: '#f4f6ff',
    r: vencido ? '#05060c' : '#ff2d55', t: '#1a0d1f',
  };
  return spriteSVG(filas, paleta, { clase: `jefe-sprite ${vencido ? 'jefe-sprite--vencido' : ''}`, etiqueta });
}
