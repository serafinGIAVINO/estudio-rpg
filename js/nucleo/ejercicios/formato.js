// Ayudas para escribir números en los enunciados y explicaciones.

const SUBINDICES = '₀₁₂₃₄₅₆₇₈₉';
const SUPERINDICES = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** 16 → "₁₆" (para escribir la base: 101₂) */
export const subindice = (n) => [...String(n)].map((d) => SUBINDICES[d]).join('');

/** 5 → "⁵" (para potencias: 2⁵) */
export const superindice = (n) => [...String(n)].map((d) => SUPERINDICES[d]).join('');

export const NOMBRE_BASE = { 2: 'binario', 8: 'octal', 10: 'decimal', 16: 'hexadecimal' };

/** Un número en la base indicada, con letras mayúsculas (hexa). */
export const enBase = (n, base) => n.toString(base).toUpperCase();

/** "10110101" → "1011 0101" (agrupa desde la derecha para leer mejor) */
export function agrupar(bits, cada = 4) {
  if (bits.length <= cada) return bits;
  const grupos = [];
  for (let fin = bits.length; fin > 0; fin -= cada) grupos.unshift(bits.slice(Math.max(0, fin - cada), fin));
  return grupos.join(' ');
}

/** Entero → cadena de n bits (con ceros a la izquierda). */
export const aBits = (valor, n) => valor.toString(2).padStart(n, '0');

/** Invierte cada bit: "0110" → "1001". */
export const invertir = (bits) => [...bits].map((b) => (b === '0' ? '1' : '0')).join('');

/** Muestra negativos entre paréntesis dentro de una cuenta: 5 − (−3) */
export const entreParentesis = (n) => (n < 0 ? `(${n})` : String(n));

/** Suma de potencias de 2 de los bits en 1: "2⁷ + 2⁰ = 128 + 1 = 129" */
export function sumaDePotencias(bits) {
  const n = bits.length;
  const posiciones = [...bits].map((b, i) => (b === '1' ? n - 1 - i : null)).filter((p) => p !== null);
  if (!posiciones.length) return 'Todos los bits están en 0 → vale **0**.';
  const total = posiciones.reduce((s, p) => s + 2 ** p, 0);
  return `${posiciones.map((p) => `2${superindice(p)}`).join(' + ')} = ${posiciones.map((p) => 2 ** p).join(' + ')} = **${total}**`;
}
