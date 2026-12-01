// Organización de Computadoras: representación de enteros en BSS, BCS, Ca1, Ca2 y exceso.
//
// Cada sistema sabe: su rango con n bits, codificar (valor → bits),
// decodificar (bits → valor) y explicar ambas cosas paso a paso.

import { registrarTipo } from './motor.js';
import {
  agrupar, aBits, invertir, superindice, sumaDePotencias,
} from './formato.js';

const exceso = (n) => 2 ** (n - 1);

export const SISTEMAS = {
  bss: {
    nombre: () => 'BSS',
    rango: (n) => [0, 2 ** n - 1],
    codificar: (v, n) => aBits(v, n),
    decodificar: (s) => parseInt(s, 2),
    explicarCodificar: (v, n) => `En **BSS** (binario sin signo) todos los bits son magnitud.\n\n`
      + `${v} en binario es ${v.toString(2)}; completamos con ceros a la izquierda hasta tener ${n} bits: **${agrupar(aBits(v, n))}**`,
    explicarDecodificar: (s) => `En **BSS** el valor es la suma de las potencias de 2 donde hay un 1:\n\n${sumaDePotencias(s)}`,
  },

  bcs: {
    nombre: () => 'BCS',
    rango: (n) => [-(2 ** (n - 1) - 1), 2 ** (n - 1) - 1],
    codificar: (v, n) => (v < 0 ? '1' : '0') + aBits(Math.abs(v), n - 1),
    decodificar: (s) => (s[0] === '1' ? -1 : 1) * parseInt(s.slice(1), 2),
    explicarCodificar: (v, n) => {
      const signo = v < 0 ? '1' : '0';
      return `En **BCS** (signo y magnitud) el bit de la izquierda es el **signo** (0 = positivo, 1 = negativo) `
        + `y los otros ${n - 1} bits son la **magnitud** en binario.\n\n`
        + `- Signo: ${v < 0 ? 'negativo' : 'positivo'} → **${signo}**\n`
        + `- Magnitud: |${v}| = ${Math.abs(v)} → en ${n - 1} bits: **${aBits(Math.abs(v), n - 1)}**\n\n`
        + `Resultado: **${agrupar(signo + aBits(Math.abs(v), n - 1))}**`;
    },
    explicarDecodificar: (s) => {
      const magnitud = parseInt(s.slice(1), 2);
      const negativo = s[0] === '1';
      return `El bit de signo es **${s[0]}** → ${negativo ? 'negativo' : 'positivo'}.\n\n`
        + `La magnitud son los otros bits: ${s.slice(1)} = ${magnitud}.\n\nValor: **${negativo ? '−' : ''}${magnitud}**`;
    },
  },

  ca1: {
    nombre: () => 'Ca1',
    rango: (n) => [-(2 ** (n - 1) - 1), 2 ** (n - 1) - 1],
    codificar: (v, n) => (v >= 0 ? aBits(v, n) : invertir(aBits(-v, n))),
    decodificar: (s) => (s[0] === '0' ? parseInt(s, 2) : -parseInt(invertir(s), 2)),
    explicarCodificar: (v, n) => {
      if (v >= 0) return `En **Ca1** los positivos se escriben igual que en BSS (con el bit de la izquierda en 0): **${agrupar(aBits(v, n))}**`;
      return `En **Ca1**, para un número negativo:\n\n`
        + `1. Escribimos la magnitud |${v}| = ${-v} en ${n} bits: ${agrupar(aBits(-v, n))}\n`
        + `2. **Invertimos todos los bits** (los 0 pasan a 1 y los 1 a 0): **${agrupar(invertir(aBits(-v, n)))}**`;
    },
    explicarDecodificar: (s) => {
      if (s[0] === '0') return `Empieza con 0 → es **positivo** y se lee como en BSS:\n\n${sumaDePotencias(s)}`;
      const magnitud = parseInt(invertir(s), 2);
      return `Empieza con 1 → es **negativo**. Para conocer la magnitud invertimos todos los bits:\n\n`
        + `${agrupar(s)} → ${agrupar(invertir(s))} = ${magnitud}\n\nValor: **−${magnitud}**`;
    },
  },

  ca2: {
    nombre: () => 'Ca2',
    rango: (n) => [-(2 ** (n - 1)), 2 ** (n - 1) - 1],
    codificar: (v, n) => aBits(v >= 0 ? v : 2 ** n + v, n),
    decodificar: (s) => parseInt(s, 2) - (s[0] === '1' ? 2 ** s.length : 0),
    explicarCodificar: (v, n) => {
      if (v >= 0) return `En **Ca2** los positivos se escriben igual que en BSS (con el bit de la izquierda en 0): **${agrupar(aBits(v, n))}**`;
      const magnitud = aBits(-v, n);
      return `En **Ca2**, para un número negativo:\n\n`
        + `1. Escribimos la magnitud |${v}| = ${-v} en ${n} bits: ${agrupar(magnitud)}\n`
        + `2. Invertimos todos los bits: ${agrupar(invertir(magnitud))}\n`
        + `3. **Sumamos 1**: **${agrupar(aBits(2 ** n + v, n))}**\n\n`
        + `Atajo: 2${superindice(n)} + (${v}) = ${2 ** n + v}, escrito en BSS de ${n} bits, da lo mismo.`;
    },
    explicarDecodificar: (s) => {
      const n = s.length;
      if (s[0] === '0') return `Empieza con 0 → es **positivo** y se lee como en BSS:\n\n${sumaDePotencias(s)}`;
      const resto = parseInt(s.slice(1), 2);
      const valor = resto - 2 ** (n - 1);
      return `Empieza con 1 → es **negativo**. En Ca2 el bit de la izquierda **pesa −2${superindice(n - 1)}** `
        + `y los demás suman como siempre:\n\n−${2 ** (n - 1)} + ${resto} = **${valor}**\n\n`
        + `(Otra forma: invertir y sumar 1 da la magnitud: ${agrupar(invertir(s))} + 1 = ${-valor}, así que vale ${valor}.)`;
    },
  },

  exc: {
    nombre: (n) => `Exceso ${exceso(n)}`,
    rango: (n) => [-(2 ** (n - 1)), 2 ** (n - 1) - 1],
    codificar: (v, n) => aBits(v + exceso(n), n),
    decodificar: (s) => parseInt(s, 2) - exceso(s.length),
    explicarCodificar: (v, n) => `En **exceso 2${superindice(n - 1)}** (= ${exceso(n)}) se guarda el número **más el exceso**, escrito en BSS:\n\n`
      + `${v} + ${exceso(n)} = ${v + exceso(n)} → en ${n} bits: **${agrupar(aBits(v + exceso(n), n))}**`,
    explicarDecodificar: (s) => `Leemos la cadena como BSS: ${parseInt(s, 2)}. Le restamos el exceso 2${superindice(s.length - 1)} = ${exceso(s.length)}:\n\n`
      + `${parseInt(s, 2)} − ${exceso(s.length)} = **${parseInt(s, 2) - exceso(s.length)}**`,
  },
};

const EXPLICACION_RANGOS = (n) => [
  `Rangos con **n = ${n}** bits:`,
  '',
  '| Sistema | Mínimo | Máximo |',
  '|---|---|---|',
  `| BSS | 0 | 2${superindice(n)} − 1 = ${2 ** n - 1} |`,
  `| BCS y Ca1 | −(2${superindice(n - 1)} − 1) = ${-(2 ** (n - 1) - 1)} | 2${superindice(n - 1)} − 1 = ${2 ** (n - 1) - 1} |`,
  `| Ca2 y exceso | −2${superindice(n - 1)} = ${-(2 ** (n - 1))} | 2${superindice(n - 1)} − 1 = ${2 ** (n - 1) - 1} |`,
  '',
  'BCS y Ca1 tienen **dos ceros** (+0 y −0), por eso les "falta" un número negativo.',
].join('\n');

registrarTipo({
  id: 'oc-representacion',
  materia: 'oc',
  titulo: 'Representación de enteros',
  descripcion: 'BSS, BCS, Ca1, Ca2 y exceso: codificar, decodificar y rangos.',
  variantes: [
    { id: 'signo', nombre: 'Solo BSS y BCS', opciones: { sistemas: ['bss', 'bcs'] } },
    { id: 'complementos', nombre: 'Solo Ca1 y Ca2', opciones: { sistemas: ['ca1', 'ca2'] } },
    { id: 'exceso', nombre: 'Solo exceso', opciones: { sistemas: ['exc'] } },
  ],
  generar(nivel, azar, opciones) {
    const sistemas = opciones.sistemas ?? (nivel === 1 ? ['bss', 'bcs'] : Object.keys(SISTEMAS));
    const n = nivel === 3 ? azar.elegir([4, 6, 10, 12, 16]) : 8;
    const id = azar.elegir(sistemas);
    const sistema = SISTEMAS[id];
    const nombre = `${sistema.nombre(n)} de ${n} bits`;
    const [min, max] = sistema.rango(n);

    // A veces (niveles 2 y 3) preguntamos el rango del sistema.
    if (nivel >= 2 && azar.probabilidad(nivel === 3 ? 0.25 : 0.1)) {
      return {
        titulo: 'Rango de representación',
        enunciado: `¿Cuál es el **rango** de números que se pueden representar en **${nombre}**?`,
        campos: [
          { id: 'min', etiqueta: 'Mínimo', formato: 'entero', correcta: String(min) },
          { id: 'max', etiqueta: 'Máximo', formato: 'entero', correcta: String(max) },
        ],
        explicacion: EXPLICACION_RANGOS(n),
      };
    }

    // Elegimos un valor distinto de 0 dentro del rango (60 % negativos si el sistema los admite).
    const valor = min < 0 && azar.probabilidad(0.6) ? azar.entero(min, -1) : azar.entero(1, max);
    const bits = sistema.codificar(valor, n);

    if (azar.probabilidad(0.5)) {
      return {
        titulo: 'Codificar',
        enunciado: `Representá el número **${valor}** en **${nombre}**.`,
        campos: [{ id: 'bits', etiqueta: `Cadena de ${n} bits`, formato: 'bits', correcta: bits, ayuda: '0'.repeat(n) }],
        explicacion: sistema.explicarCodificar(valor, n),
      };
    }
    return {
      titulo: 'Decodificar',
      enunciado: `¿Qué número decimal representa **${agrupar(bits)}** interpretado en **${nombre}**?`,
      campos: [{ id: 'valor', etiqueta: 'Valor decimal', formato: 'entero', correcta: String(valor), ayuda: 'Ej: -37' }],
      explicacion: sistema.explicarDecodificar(bits),
    };
  },
});
