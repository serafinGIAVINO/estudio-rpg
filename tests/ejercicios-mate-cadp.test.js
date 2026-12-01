// Tests de los ejercicios de Matemática 1 y CADP.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generarEjercicio, corregir, tiposDeEjercicio, tipoPorId } from '../js/nucleo/ejercicios/index.js';
import { PLANTILLAS_CADP } from '../js/nucleo/ejercicios/cadp-programas.js';
import { crearAzar } from '../js/nucleo/ejercicios/azar.js';

const SEMILLAS = Array.from({ length: 300 }, (_, i) => i + 1);
const correctas = (ej) => Object.fromEntries(ej.campos.map((c) => [c.id, c.correcta]));

test('todos los tipos, niveles y variantes generan ejercicios bien formados', () => {
  for (const tipo of tiposDeEjercicio()) {
    for (const variante of [null, ...tipo.variantes.map((v) => v.id)]) {
      for (const nivel of tipo.niveles) {
        for (const semilla of SEMILLAS.slice(0, 80)) {
          const ej = generarEjercicio(tipo.id, { nivel, semilla, variante });
          assert.ok(ej.enunciado && ej.explicacion && ej.campos.length, `${tipo.id} incompleto`);
          for (const c of ej.campos) assert.ok(String(c.correcta).trim() !== '', `${tipo.id}: respuesta vacía`);
          assert.equal(corregir(ej, correctas(ej)).correcto, true, `${tipo.id} n${nivel} s${semilla}`);
        }
      }
    }
  }
});

test('mate-tablas: la columna tiene 2^k filas y coincide con la clasificación', () => {
  for (const nivel of [1, 2, 3]) {
    for (const semilla of SEMILLAS) {
      const ej = generarEjercicio('mate-tablas', { nivel, semilla });
      const columna = ej.campos.find((c) => c.id === 'columna').correcta;
      const clase = ej.campos.find((c) => c.id === 'clase').correcta;
      assert.ok([2, 4, 8].includes(columna.length));
      const esperada = /^V+$/.test(columna) ? 'tautologia' : /^F+$/.test(columna) ? 'contradiccion' : 'contingencia';
      assert.equal(clase, esperada);
      if (nivel >= 2) assert.ok(!/\*\*¬?[pqr]\*\*/.test(ej.enunciado), `fórmula trivial: ${ej.enunciado.split('\n')[0]}`);
    }
  }
  // Variedad: aparecen las tres clases.
  const clases = new Set(SEMILLAS.map((s) => generarEjercicio('mate-tablas', { nivel: 2, semilla: s }).campos[1].correcta));
  assert.deepEqual([...clases].sort(), ['contingencia', 'contradiccion', 'tautologia']);
});

test('mate-tablas: acepta 1/0 y separadores en la columna', () => {
  const ej = { campos: [{ id: 'c', formato: 'vf', correcta: 'VFFV' }] };
  assert.equal(corregir(ej, { c: '1 0 0 1' }).correcto, true);
  assert.equal(corregir(ej, { c: 'v,f,f,v' }).correcto, true);
  assert.equal(corregir(ej, { c: 'VFVV' }).correcto, false);
});

test('mate-conjuntos: nivel 1 coincide con un cálculo independiente', () => {
  const leer = (texto, nombre) => {
    const m = texto.match(new RegExp(`\\*\\*${nombre} = (\\{[^}]*\\}|∅)\\*\\*`));
    return new Set(m[1] === '∅' ? [] : m[1].replace(/[{}]/g, '').split(',').map(Number));
  };
  for (const semilla of SEMILLAS) {
    const ej = generarEjercicio('mate-conjuntos', { nivel: 1, semilla });
    const A = leer(ej.enunciado, 'A');
    const B = leer(ej.enunciado, 'B');
    const [, x, op, y] = ej.enunciado.match(/calculá \*\*([AB]) (.) ([AB])\*\*/);
    const S = { A, B };
    const r = { '∪': [...S[x], ...S[y]], '∩': [...S[x]].filter((e) => S[y].has(e)), '−': [...S[x]].filter((e) => !S[y].has(e)) }[op];
    const texto = r.length ? `{${[...new Set(r)].sort((a, b) => a - b).join(', ')}}` : '∅';
    assert.equal(ej.campos[0].correcta, texto, ej.enunciado);
  }
});

test('mate-conjuntos: acepta distintas formas de escribir un conjunto', () => {
  const ej = { campos: [{ id: 'c', formato: 'conjunto', correcta: '{1, 4, 7}' }] };
  assert.equal(corregir(ej, { c: '7,1,4' }).correcto, true);
  assert.equal(corregir(ej, { c: '{ 1 4 4 7 }' }).correcto, true);
  const vacio = { campos: [{ id: 'c', formato: 'conjunto', correcta: '∅' }] };
  assert.equal(corregir(vacio, { c: '{}' }).correcto, true);
  assert.equal(corregir(vacio, { c: 'vacío' }).correcto, true);
});

test('cadp: salidas verificadas a mano (regresión) con la semilla 9', () => {
  // Estas salidas se revisaron una por una leyendo el programa en Pascal.
  const esperadas = {
    'if-else': '1', case: '20', while: '1 5 9 | 13', 'repeat-div': '5', 'repeat-una-vez': '9 4',
    'for-suma': '30', 'for-downto': '8 4', 'for-anidados': '9', 'vector-maximo': '8 2', 'vector-pares': '30',
    'por-valor': '16 | 4', 'por-referencia': '12 | 12', mixto: '4 24 | 2 24', funcion: '1',
    'variable-local': '55 | 4', 'funcion-var': '8 16', alias: '30 6 | 6',
  };
  for (const p of [...PLANTILLAS_CADP.CONTROL, ...PLANTILLAS_CADP.MODULOS]) {
    assert.equal(p.generar(crearAzar(9)).salida.join(' | '), esperadas[p.id], p.id);
  }
});

test('cadp: la salida no depende de espacios ni saltos de línea', () => {
  const ej = generarEjercicio('cadp-modulos', { nivel: 1, semilla: 3 });
  const tokens = ej.campos[0].correcta.split(/\s+/);
  assert.equal(corregir(ej, { salida: tokens.join('   ') }).correcto, true);
  assert.equal(corregir(ej, { salida: `${tokens.join('\n')}\n\n` }).correcto, true);
  assert.equal(corregir(ej, { salida: tokens.reverse().join(' ') + ' 0' }).correcto, false);
});

test('cadp: las variantes solo usan plantillas de su grupo', () => {
  const tipo = tipoPorId('cadp-control');
  for (const v of tipo.variantes) {
    for (const semilla of SEMILLAS.slice(0, 60)) {
      const ej = generarEjercicio('cadp-control', { nivel: 3, semilla, variante: v.id });
      if (v.id === 'vectores') assert.match(ej.enunciado, /array/);
      if (v.id === 'decision') assert.match(ej.enunciado, /\b(if|case)\b/);
      if (v.id === 'iteracion') assert.match(ej.enunciado, /\b(while|repeat|for)\b/);
    }
  }
});
