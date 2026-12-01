// Tests de las flashcards (sistema Leitner) y de los mazos precargados.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  siguienteEstado, armarSesion, resumenMazo, prepararMazoImportado, ARCHIVOS_MAZOS, NUEVAS_POR_SESION,
} from '../js/nucleo/flashcards.js';
import { crearPerfilVacio } from '../js/nucleo/almacenamiento.js';

const HOY = '2026-12-10';

test('Leitner: acertar sube de caja y espacia; errar vuelve a la caja 1', () => {
  let e = siguienteEstado(null, true, HOY);               // nueva y acertada
  assert.deepEqual(e, { caja: 2, proxima: '2026-12-12', aciertos: 1, fallos: 0 });
  e = siguienteEstado(e, true, '2026-12-12');
  assert.equal(e.caja, 3);
  assert.equal(e.proxima, '2026-12-16');                   // caja 3 → 4 días
  e = siguienteEstado(e, false, '2026-12-16');
  assert.deepEqual(e, { caja: 1, proxima: '2026-12-17', aciertos: 2, fallos: 1 });
  // En la caja 5 se queda en la 5, cada 16 días.
  e = siguienteEstado({ caja: 5, proxima: HOY, aciertos: 9, fallos: 0 }, true, HOY);
  assert.equal(e.caja, 5);
  assert.equal(e.proxima, '2026-12-26');
});

test('una sesión trae primero las pendientes (cajas bajas antes) y después algunas nuevas', () => {
  const p = crearPerfilVacio('Test');
  const tarjetas = Array.from({ length: 40 }, (_, i) => ({ id: `t${i}`, frente: 'f', dorso: 'd' }));
  const mazo = { id: 'm', tarjetas };
  p.flashcards.progreso = {
    t0: { caja: 3, proxima: '2026-12-09' },   // pendiente
    t1: { caja: 1, proxima: HOY },            // pendiente
    t2: { caja: 4, proxima: '2026-12-20' },   // todavía no
  };
  const cola = armarSesion(p, [mazo], HOY, { azar: () => 0.5 });
  assert.deepEqual(cola.slice(0, 2).map((x) => x.carta.id), ['t1', 't0']);
  assert.ok(!cola.some((x) => x.carta.id === 't2'));
  assert.equal(cola.length, 2 + NUEVAS_POR_SESION);
  assert.equal(armarSesion(p, [mazo], HOY, { incluirNuevas: false }).length, 2);

  const r = resumenMazo(p, mazo, HOY);
  assert.equal(r.paraHoy, 2);
  assert.equal(r.nuevas, 37);
  assert.deepEqual(r.porCaja, [37, 1, 0, 1, 1, 0]);
});

test('importar un mazo valida el formato y genera ids nuevos', () => {
  const m = prepararMazoImportado({ nombre: 'Micro', materia: 'micro', tarjetas: [{ frente: 'a', dorso: 'b' }, { frente: '', dorso: 'x' }] }, [{ id: 'micro' }]);
  assert.equal(m.tarjetas.length, 1);
  assert.equal(m.materiaId, 'micro');
  assert.match(m.tarjetas[0].id, /^c-/);
  assert.throws(() => prepararMazoImportado({ tarjetas: [] }, []), /nombre/);
  assert.throws(() => prepararMazoImportado({ nombre: 'x', tarjetas: [{ frente: 'a' }] }, []), /tarjetas válidas/);
});

test('mazos precargados: formato correcto e ids únicos entre todos los mazos', () => {
  const ids = new Set();
  const idsMazos = new Set();
  for (const ruta of ARCHIVOS_MAZOS) {
    const mazo = JSON.parse(fs.readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8'));
    assert.ok(mazo.id && mazo.nombre && mazo.materia && mazo.tarjetas.length >= 20, ruta);
    assert.ok(!idsMazos.has(mazo.id));
    idsMazos.add(mazo.id);
    for (const t of mazo.tarjetas) {
      assert.ok(t.id && t.frente.trim() && t.dorso.trim(), `${ruta}: carta incompleta`);
      assert.ok(!ids.has(t.id), `id de carta repetido: ${t.id}`);
      ids.add(t.id);
    }
  }
});

test('las lecciones apuntan a mazos que existen', () => {
  const idsMazos = ARCHIVOS_MAZOS.map((r) => JSON.parse(fs.readFileSync(new URL(`../${r}`, import.meta.url), 'utf8')).id);
  for (const archivo of ['oc', 'mate1', 'cadp']) {
    const { lecciones } = JSON.parse(fs.readFileSync(new URL(`../data/lecciones/${archivo}.json`, import.meta.url), 'utf8'));
    for (const l of lecciones) if (l.mazo) assert.ok(idsMazos.includes(l.mazo), `${l.id}: mazo ${l.mazo} no existe`);
  }
});
