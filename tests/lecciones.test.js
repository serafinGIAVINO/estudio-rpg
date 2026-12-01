// Tests del contenido de las lecciones (data/lecciones/*.json).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ARCHIVOS_LECCIONES, buscarLeccion } from '../js/nucleo/lecciones.js';
import { tipoPorId } from '../js/nucleo/ejercicios/index.js';
import { operarBits } from '../js/nucleo/ejercicios/oc-aritmetica.js';

const leer = (ruta) => JSON.parse(fs.readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8'));
const LECCIONES = Object.fromEntries(Object.entries(ARCHIVOS_LECCIONES).map(([m, ruta]) => [m, leer(ruta).lecciones]));

test('cada lección tiene los campos obligatorios y un id único', () => {
  const ids = new Set();
  for (const [materia, lista] of Object.entries(LECCIONES)) {
    for (const l of lista) {
      assert.ok(l.id && l.titulo && Array.isArray(l.teoria) && l.teoria.length, `${materia}: lección incompleta ${l.id}`);
      assert.ok(Array.isArray(l.quests) && l.quests.length, `${l.id}: sin quests`);
      assert.ok(!ids.has(l.id), `id repetido: ${l.id}`);
      ids.add(l.id);
      for (const e of l.ejemplos ?? []) assert.ok(e.titulo && e.enunciado?.length && e.resolucion?.length, `${l.id}: ejemplo incompleto`);
      // Los bloques de código tienen que estar cerrados (cantidad par de ```).
      for (const bloque of [l.teoria, ...(l.ejemplos ?? []).flatMap((e) => [e.enunciado, e.resolucion])]) {
        assert.equal(bloque.filter((x) => x.trim().startsWith('```')).length % 2, 0, `${l.id}: bloque de código sin cerrar`);
      }
    }
  }
});

test('todas las quests del plan de Serafín tienen lección', () => {
  const plan = leer('data/plan-serafin.json');
  for (const materia of plan.materias) {
    for (const q of materia.quests) {
      const leccion = buscarLeccion(LECCIONES[materia.id] ?? [], { titulo: q.titulo, materiaId: materia.id });
      assert.ok(leccion, `"${q.titulo}" (${materia.id}) no tiene lección`);
    }
  }
});

test('los botones "Practicar" apuntan a tipos, niveles y variantes que existen', () => {
  for (const lista of Object.values(LECCIONES)) {
    for (const l of lista) {
      for (const p of l.practicar ?? []) {
        const tipo = tipoPorId(p.tipo);
        assert.ok(tipo, `${l.id}: el tipo ${p.tipo} no existe`);
        assert.ok(tipo.niveles.includes(p.nivel), `${l.id}: nivel ${p.nivel} inválido`);
        if (p.variante) assert.ok(tipo.variantes.some((v) => v.id === p.variante), `${l.id}: variante ${p.variante} inválida`);
        assert.ok(p.texto, `${l.id}: botón sin texto`);
      }
    }
  }
});

test('los ejemplos de aritmética de la lección coinciden con el generador', () => {
  const suma = operarBits('01101001', '00110111', 'suma');
  assert.equal(suma.resultado, '10100000');
  assert.equal(`${suma.salida}${suma.arrastres.join('')}`, '011111110');
  // Y que la lección muestre esa misma fila de acarreos:
  const leccion = LECCIONES.oc.find((l) => l.id === 'oc-aritmetica');
  assert.ok(leccion.ejemplos[0].resolucion.some((linea) => linea.startsWith(' 011111110')));
  assert.deepEqual(suma.flags, { Z: 0, N: 1, C: 0, V: 1 });
  const resta = operarBits('00111000', '10011111', 'resta');
  assert.equal(resta.resultado, '10011001');
  assert.deepEqual(resta.flags, { Z: 0, N: 1, C: 1, V: 1 });
});
