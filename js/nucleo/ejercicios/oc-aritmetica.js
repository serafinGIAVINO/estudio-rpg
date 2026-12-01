// Organización de Computadoras: sumas y restas binarias con flags Z, N, C y V.
//
// Convención (la de la cátedra):
//   Z = 1 si el resultado es cero
//   N = bit más significativo del resultado (el "signo" en Ca2)
//   C = en la suma, el acarreo que sale de la última columna;
//       en la resta, el préstamo (borrow): indica que en BSS el resultado es incorrecto
//   V = desborde en Ca2 (el resultado no entra en el rango con signo)

import { registrarTipo } from './motor.js';
import { aBits, entreParentesis } from './formato.js';

/**
 * Suma o resta dos cadenas de bits del mismo largo, columna por columna
 * (de derecha a izquierda), como se hace a mano.
 */
export function operarBits(a, b, operacion) {
  const n = a.length;
  let resultado = '';
  let arrastre = 0;                         // acarreo (suma) o préstamo (resta)
  const arrastres = new Array(n).fill(0);   // el que ENTRA a cada columna (para la explicación)

  for (let i = n - 1; i >= 0; i--) {
    arrastres[i] = arrastre;
    const x = Number(a[i]);
    const y = Number(b[i]);
    if (operacion === 'suma') {
      const s = x + y + arrastre;
      resultado = (s % 2) + resultado;
      arrastre = s >= 2 ? 1 : 0;
    } else {
      let d = x - y - arrastre;
      arrastre = d < 0 ? 1 : 0;
      if (d < 0) d += 2;
      resultado = d + resultado;
    }
  }

  const [sa, sb, sr] = [a[0], b[0], resultado[0]];
  const desborde = operacion === 'suma'
    ? sa === sb && sr !== sa   // suma: operandos de igual signo y resultado de signo distinto
    : sa !== sb && sr !== sa;  // resta: operandos de distinto signo y resultado con signo distinto al minuendo
  return {
    resultado,
    arrastres,
    salida: arrastre,
    flags: { Z: /^0+$/.test(resultado) ? 1 : 0, N: Number(sr), C: arrastre, V: desborde ? 1 : 0 },
  };
}

const enCa2 = (bits) => parseInt(bits, 2) - (bits[0] === '1' ? 2 ** bits.length : 0);

function explicar(a, b, operacion, r) {
  const n = a.length;
  const simbolo = operacion === 'suma' ? '+' : '−';
  const { Z, N, C, V } = r.flags;
  const nombreArrastre = operacion === 'suma' ? 'acarreos' : 'préstamos';

  const ua = parseInt(a, 2);
  const ub = parseInt(b, 2);
  const ur = parseInt(r.resultado, 2);
  const sa = enCa2(a);
  const sb = enCa2(b);
  const sr = enCa2(r.resultado);
  const bssReal = operacion === 'suma' ? ua + ub : ua - ub;
  const ca2Real = operacion === 'suma' ? sa + sb : sa - sb;
  const [min, max] = [-(2 ** (n - 1)), 2 ** (n - 1) - 1];

  const lineasC = operacion === 'suma'
    ? `**C = ${C}**: es el acarreo que sale de la columna de más a la izquierda.`
    : `**C = ${C}**: es el préstamo que pide la columna de más a la izquierda. En la resta, C = 1 significa que en BSS el minuendo era menor que el sustraendo.`;
  const lineasV = operacion === 'suma'
    ? `**V = ${V}**: V vale 1 cuando los dos operandos tienen el **mismo signo** y el resultado tiene **signo distinto**. Acá A empieza con ${a[0]}, B con ${b[0]} y R con ${r.resultado[0]}.`
    : `**V = ${V}**: en la resta, V vale 1 cuando los operandos tienen **signo distinto** y el resultado tiene **signo distinto al de A**. Acá A empieza con ${a[0]}, B con ${b[0]} y R con ${r.resultado[0]}.`;

  return [
    `Operamos columna por columna, de derecha a izquierda. Arriba están los ${nombreArrastre} (el de más a la izquierda es el que "sale" y define C):`,
    '```',
    ` ${r.salida}${r.arrastres.join('')}   ← ${nombreArrastre}`,
    `  ${a}`,
    `${simbolo} ${b}`,
    `  ${'-'.repeat(n)}`,
    `  ${r.resultado}`,
    '```',
    `- **Z = ${Z}**: ${Z ? 'el resultado es todo ceros.' : 'el resultado no es cero.'}`,
    `- **N = ${N}**: es el bit de más a la izquierda del resultado.`,
    `- ${lineasC}`,
    `- ${lineasV}`,
    '',
    '**¿Qué significan?** Interpretamos la misma cuenta en los dos sistemas:',
    '',
    `- **Como BSS:** ${ua} ${simbolo} ${ub} = ${bssReal}. `
      + (bssReal === ur
        ? `Leído en BSS el resultado es ${ur}: correcto (C = 0).`
        : `Leído en BSS el resultado es ${ur}: **incorrecto**, y eso lo avisa C = 1.`),
    `- **Como Ca2:** ${sa} ${simbolo} ${entreParentesis(sb)} = ${ca2Real}. `
      + (ca2Real === sr
        ? `Leído en Ca2 el resultado es ${sr}: correcto (V = 0).`
        : `${ca2Real} no entra en [${min}, ${max}]; leído en Ca2 el resultado es ${sr}: **incorrecto**, y eso lo avisa V = 1.`),
  ].join('\n');
}

/** Opciones 0/1 para cada flag. */
const OPCIONES_FLAG = [{ valor: '0', texto: '0' }, { valor: '1', texto: '1' }];

registrarTipo({
  id: 'oc-aritmetica',
  materia: 'oc',
  titulo: 'Suma y resta con flags',
  descripcion: 'Operaciones binarias y las flags Z, N, C y V.',
  variantes: [
    { id: 'suma', nombre: 'Solo sumas', opciones: { operaciones: ['suma'] } },
    { id: 'resta', nombre: 'Solo restas', opciones: { operaciones: ['resta'] } },
  ],
  generar(nivel, azar, opciones) {
    const n = nivel === 1 ? 4 : 8;
    const operacion = azar.elegir(opciones.operaciones ?? (nivel === 1 ? ['suma'] : ['suma', 'resta']));
    const mitad = 2 ** (n - 1);

    let a;
    let b;
    if (nivel === 3 && azar.probabilidad(0.5)) {
      // Forzamos casos con desborde en Ca2 (los más traicioneros).
      const grandePositivo = () => azar.entero(mitad / 2, mitad - 1);                 // ej. 64..127
      const grandeNegativo = () => azar.entero(mitad, mitad + mitad / 2);             // ej. -128..-64 (en BSS 128..192)
      if (operacion === 'suma') {
        [a, b] = azar.probabilidad(0.5) ? [grandePositivo(), grandePositivo()] : [grandeNegativo(), grandeNegativo()];
      } else {
        [a, b] = azar.probabilidad(0.5) ? [grandePositivo(), grandeNegativo()] : [grandeNegativo(), grandePositivo()];
      }
    } else {
      a = azar.entero(0, 2 ** n - 1);
      b = azar.entero(0, 2 ** n - 1);
    }

    const bitsA = aBits(a, n);
    const bitsB = aBits(b, n);
    const r = operarBits(bitsA, bitsB, operacion);

    return {
      titulo: operacion === 'suma' ? 'Suma binaria' : 'Resta binaria',
      enunciado: [
        `Resolvé la ${operacion} en ${n} bits e indicá el valor de las flags.`,
        '```',
        `  ${bitsA}`,
        `${operacion === 'suma' ? '+' : '−'} ${bitsB}`,
        '```',
      ].join('\n'),
      campos: [
        { id: 'resultado', etiqueta: `Resultado (${n} bits)`, formato: 'bits', correcta: r.resultado, ayuda: '0'.repeat(n) },
        ...['Z', 'N', 'C', 'V'].map((f) => ({
          id: f, etiqueta: f, formato: 'opcion', correcta: String(r.flags[f]), opciones: OPCIONES_FLAG,
        })),
      ],
      explicacion: explicar(bitsA, bitsB, operacion, r),
    };
  },
});
