// Tests del núcleo: racha, niveles, jefes y migración de datos.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularRacha } from '../js/nucleo/racha.js';
import { nivelDesdeXP, xpParaSubir } from '../js/nucleo/xp.js';
import { estadoJefe } from '../js/nucleo/jefes.js';
import { crearPerfilVacio, normalizar, VERSION_DATOS } from '../js/nucleo/almacenamiento.js';
import { sumarDias, diferenciaDias } from '../js/nucleo/fechas.js';

const s = (fecha, minutos = 30) => ({ fecha, minutos });

test('racha: sigue viva si hoy todavía no estudiaste', () => {
  const r = calcularRacha([s('2026-11-28'), s('2026-11-29'), s('2026-11-30')], '2026-12-01');
  assert.equal(r.actual, 3);
  assert.equal(r.estudioHoy, false);
});

test('racha: se corta si faltó un día, pero queda el récord', () => {
  const r = calcularRacha([s('2026-11-28'), s('2026-11-29')], '2026-12-01');
  assert.equal(r.actual, 0);
  assert.equal(r.record, 2);
});

test('fechas: cruzan bien el cambio de año', () => {
  assert.equal(sumarDias('2026-12-31', 1), '2027-01-01');
  assert.equal(diferenciaDias('2026-12-08', '2027-03-06'), 88);
});

test('niveles: la curva empieza en 400 XP', () => {
  assert.equal(xpParaSubir(1), 400);
  assert.equal(nivelDesdeXP(399).nivel, 1);
  assert.equal(nivelDesdeXP(400).nivel, 2);
});

test('jefes: el segundo parcial solo recibe XP posterior al primero', () => {
  const p = crearPerfilVacio('Test');
  p.jefes = [
    { id: 'a', materiaId: 'oc', fecha: '2027-01-10', vidaMax: 1000 },
    { id: 'b', materiaId: 'oc', fecha: '2027-02-10', vidaMax: 1000 },
  ];
  p.xpLog = [
    { materiaId: 'oc', fecha: '2027-01-05', cantidad: 600 },
    { materiaId: 'oc', fecha: '2027-01-20', cantidad: 300 },
    { materiaId: 'cadp', fecha: '2027-01-20', cantidad: 999 },
  ];
  assert.equal(estadoJefe(p, p.jefes[0], '2027-01-08').vida, 400);
  assert.equal(estadoJefe(p, p.jefes[1], '2027-01-25').vida, 700);
  assert.equal(estadoJefe(p, p.jefes[0], '2027-01-25').estado, 'escapo');
});

test('migración: un perfil de la v1 pasa a la versión actual sin perder datos', () => {
  const v1 = {
    version: 1, id: 'p-viejo', nombre: 'Serafín',
    sesiones: [{ id: 's1', fecha: '2026-12-01', minutos: 60, materiaId: 'cadp', tema: 'x' }],
    xpLog: [{ cantidad: 600 }], ajustes: { pomodoro: { estudio: 50 } },
  };
  const p = normalizar(structuredClone(v1));
  assert.equal(p.version, VERSION_DATOS);
  assert.equal(p.sesiones.length, 1);
  assert.equal(p.ajustes.pomodoro.estudio, 50);
  assert.equal(p.ajustes.pomodoro.descanso, 5);
  assert.deepEqual(p.entrenamiento, { intentos: 0, aciertos: 0, mejorCombo: 0, porTipo: {} });
  assert.deepEqual(p.flashcards, { propios: [], progreso: {} });
});
