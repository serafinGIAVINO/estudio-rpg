// Tests de los ejercicios de Organización de Computadoras.
// Correr con:  npm test   (o  node --test tests/)
//
// Idea: generamos muchos ejercicios con semillas distintas y verificamos la respuesta
// "correcta" con un cálculo INDEPENDIENTE del que usa el generador.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generarEjercicio, corregir, tipoPorId } from '../js/nucleo/ejercicios/index.js';
import { SISTEMAS } from '../js/nucleo/ejercicios/oc-representacion.js';

const SEMILLAS = Array.from({ length: 400 }, (_, i) => i + 1);

/** Las respuestas correctas, tal como las escribiría alguien. */
const respuestasCorrectas = (ej) => Object.fromEntries(ej.campos.map((c) => [c.id, c.correcta]));

test('la misma semilla genera el mismo ejercicio', () => {
  const a = generarEjercicio('oc-bases', { nivel: 2, semilla: 42 });
  const b = generarEjercicio('oc-bases', { nivel: 2, semilla: 42 });
  assert.deepEqual(a, b);
});

test('oc-bases: la conversión es correcta en todos los niveles', () => {
  for (const nivel of [1, 2, 3]) {
    for (const semilla of SEMILLAS) {
      const ej = generarEjercicio('oc-bases', { nivel, semilla });
      // Del enunciado sacamos el número y su base: "**2F₁₆** ... a **decimal**"
      const [, numero, sub] = ej.enunciado.match(/\*\*([0-9A-F]+)([₀-₉]+)\*\*/);
      const base = Number([...sub].map((c) => '₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).join(''));
      const destino = { binario: 2, octal: 8, decimal: 10, hexadecimal: 16 }[ej.enunciado.match(/a \*\*(\w+)\*\*/)[1]];
      assert.equal(parseInt(ej.campos[0].correcta, destino), parseInt(numero, base), ej.enunciado);
      assert.equal(corregir(ej, respuestasCorrectas(ej)).correcto, true);
    }
  }
});

test('oc-bases: acepta ceros a la izquierda, minúsculas y espacios', () => {
  const ej = { campos: [{ id: 'r', formato: 'numero-base', correcta: '2F' }] };
  assert.equal(corregir(ej, { r: ' 002f ' }).correcto, true);
  assert.equal(corregir(ej, { r: '0x2F' }).correcto, true);
  assert.equal(corregir(ej, { r: '2E' }).correcto, false);
  assert.equal(corregir(ej, { r: '' }).correcto, false);
});

test('oc-representacion: codificar y decodificar son inversos y respetan el rango', () => {
  for (const [id, s] of Object.entries(SISTEMAS)) {
    for (const n of [4, 8, 12]) {
      const [min, max] = s.rango(n);
      for (let v = min; v <= max; v++) {
        const bits = s.codificar(v, n);
        assert.equal(bits.length, n, `${id} ${v} en ${n} bits`);
        assert.equal(s.decodificar(bits) + 0, v, `${id}: ${v} → ${bits}`);
      }
    }
  }
  // Valores conocidos (de apunte), para no depender solo de la ida y vuelta:
  assert.equal(SISTEMAS.ca2.codificar(-1, 8), '11111111');
  assert.equal(SISTEMAS.ca2.codificar(-128, 8), '10000000');
  assert.equal(SISTEMAS.ca1.codificar(-5, 8), '11111010');
  assert.equal(SISTEMAS.bcs.codificar(-5, 8), '10000101');
  assert.equal(SISTEMAS.exc.codificar(-5, 8), '01111011');   // -5 + 128 = 123
  assert.equal(SISTEMAS.exc.decodificar('10000000'), 0);
});

test('oc-representacion: todos los ejercicios generados se corrigen bien', () => {
  const tipo = tipoPorId('oc-representacion');
  for (const variante of [null, ...tipo.variantes.map((v) => v.id)]) {
    for (const nivel of [1, 2, 3]) {
      for (const semilla of SEMILLAS) {
        const ej = generarEjercicio('oc-representacion', { nivel, semilla, variante });
        assert.equal(corregir(ej, respuestasCorrectas(ej)).correcto, true, ej.enunciado);
        if (ej.campos[0].formato === 'bits') {
          // Una cadena con un bit cambiado tiene que estar mal.
          const mal = ej.campos[0].correcta.replace(/.$/, (b) => (b === '0' ? '1' : '0'));
          assert.equal(corregir(ej, { [ej.campos[0].id]: mal }).correcto, false);
        }
      }
    }
  }
});

test('oc-aritmetica: resultado y flags coinciden con la aritmética común', () => {
  for (const variante of [null, 'suma', 'resta']) {
    for (const nivel of [1, 2, 3]) {
      for (const semilla of SEMILLAS) {
        const ej = generarEjercicio('oc-aritmetica', { nivel, semilla, variante });
        const [a, b] = [...ej.enunciado.matchAll(/^[ +−] ([01]+)$/gm)].map((m) => m[1]);
        const n = a.length;
        const suma = ej.enunciado.includes('+ ');
        const ua = parseInt(a, 2);
        const ub = parseInt(b, 2);
        const firmado = (x) => (x >= 2 ** (n - 1) ? x - 2 ** n : x);
        const exacto = suma ? ua + ub : ua - ub;
        const r = ((exacto % 2 ** n) + 2 ** n) % 2 ** n;
        const conSigno = suma ? firmado(ua) + firmado(ub) : firmado(ua) - firmado(ub);
        const esperado = {
          resultado: r.toString(2).padStart(n, '0'),
          Z: String(Number(r === 0)),
          N: String(Number(r >= 2 ** (n - 1))),
          C: String(Number(suma ? exacto >= 2 ** n : ua < ub)),
          V: String(Number(conSigno < -(2 ** (n - 1)) || conSigno > 2 ** (n - 1) - 1)),
        };
        for (const campo of ej.campos) assert.equal(campo.correcta, esperado[campo.id], `${campo.id} en ${a} ${suma ? '+' : '-'} ${b}`);
      }
    }
  }
});

test('nivel 3 de aritmética genera desbordes seguido', () => {
  const conV = SEMILLAS.filter((s) => generarEjercicio('oc-aritmetica', { nivel: 3, semilla: s }).campos.find((c) => c.id === 'V').correcta === '1');
  assert.ok(conV.length > SEMILLAS.length * 0.3, `solo ${conV.length} con V=1`);
});
