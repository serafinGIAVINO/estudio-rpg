// Motor de ejercicios: registro de tipos, generación y corrección.
//
// Un TIPO de ejercicio es un objeto así:
//   {
//     id: 'oc-bases',                  // único
//     materia: 'oc',                   // id de materia (para la XP y los jefes)
//     titulo: 'Conversiones entre bases',
//     descripcion: 'Decimal, binario, octal y hexa',
//     niveles: [1, 2, 3],
//     variantes: [{ id, nombre, opciones }],   // opcional: sub-temas
//     generar(nivel, azar, opciones) → EJERCICIO
//   }
//
// Un EJERCICIO es solo datos (sin funciones), así se puede guardar o mezclar:
//   {
//     titulo, enunciado (markdown),
//     campos: [{ id, etiqueta, formato, correcta, aceptadas?, opciones?, ayuda? }],
//     explicacion (markdown, paso a paso)
//   }

import { crearAzar } from './azar.js';

export const NIVELES = { 1: 'Fácil', 2: 'Medio', 3: 'Difícil' };
export const XP_POR_NIVEL = { 1: 15, 2: 25, 3: 40 };

const TIPOS = new Map();

export function registrarTipo(tipo) {
  for (const campo of ['id', 'materia', 'titulo', 'generar']) {
    if (!tipo[campo]) throw new Error(`Tipo de ejercicio incompleto: falta "${campo}"`);
  }
  TIPOS.set(tipo.id, { niveles: [1, 2, 3], variantes: [], descripcion: '', ...tipo });
}

/** Todos los tipos, o solo los de una materia. */
export function tiposDeEjercicio(materia = null) {
  return [...TIPOS.values()].filter((t) => !materia || t.materia === materia);
}

export function tipoPorId(id) {
  return TIPOS.get(id) ?? null;
}

/** Genera un ejercicio. Si no pasás semilla, se elige una al azar. */
export function generarEjercicio(tipoId, { nivel = 1, variante = null, semilla = null } = {}) {
  const tipo = TIPOS.get(tipoId);
  if (!tipo) throw new Error(`No existe el tipo de ejercicio "${tipoId}"`);
  const semillaFinal = semilla ?? Math.floor(Math.random() * 2 ** 32);
  const opciones = tipo.variantes.find((v) => v.id === variante)?.opciones ?? {};
  const ejercicio = tipo.generar(nivel, crearAzar(semillaFinal), opciones);
  return { tipo: tipoId, materia: tipo.materia, nivel, variante, semilla: semillaFinal, ...ejercicio };
}

// ---------- Normalizadores ----------
// Llevan la respuesta a una forma "canónica" para comparar sin ser quisquillosos
// con espacios, mayúsculas o ceros a la izquierda.

export const NORMALIZADORES = {
  texto: (s) => s.trim().toLowerCase().replace(/\s+/g, ' '),

  /** Número en cualquier base: sin espacios, en mayúsculas, sin "0x" ni ceros a la izquierda. */
  'numero-base': (s) => {
    const t = s.trim().toUpperCase().replace(/[\s_]/g, '').replace(/^0X/, '');
    return t.replace(/^0+(?=.)/, '');
  },

  /** Cadena de bits de largo fijo: los ceros a la izquierda SÍ importan. */
  bits: (s) => s.replace(/[\s_]/g, ''),

  /** Entero decimal: acepta "+5", " -12 ". "-0" cuenta como 0. */
  entero: (s) => {
    const t = s.trim().replace(/\s/g, '').replace(/^\+/, '').replace(/^−/, '-');
    return /^-?\d+$/.test(t) ? String(Number(t) + 0) : t; // + 0 convierte -0 en 0
  },

  opcion: (s) => s.trim(),

  /** Columna de una tabla de verdad: acepta V/F, 1/0, T/F, con o sin separadores. */
  vf: (s) => s.toUpperCase().replace(/[\s,;|-]/g, '').replace(/1|T/g, 'V').replace(/0/g, 'F'),

  /** Conjunto de enteros: "{3, 1, 2}", "1 2 3" o "∅" → "{1,2,3}" / "{}" */
  conjunto: (s) => {
    const t = s.trim();
    if (!t) return '';
    if (/^(∅|\{\s*\}|vac[ií]o)$/i.test(t)) return '{}';
    const elementos = t.replace(/[{}]/g, '').split(/[\s,;]+/).filter(Boolean).map(Number);
    if (elementos.some(Number.isNaN)) return t;
    return `{${[...new Set(elementos)].sort((a, b) => a - b).join(',')}}`;
  },

  /** Salida de un programa: compara las "palabras" en orden, sin importar espacios ni saltos de línea. */
  salida: (s) => s.split(/\s+/).filter(Boolean).join(' '),
};

/**
 * Corrige un ejercicio. `respuestas` es { idCampo: 'texto escrito' }.
 * Devuelve { correcto, campos: { idCampo: true/false } }.
 */
export function corregir(ejercicio, respuestas) {
  const campos = {};
  let correcto = true;
  for (const campo of ejercicio.campos) {
    const normalizar = NORMALIZADORES[campo.formato] ?? NORMALIZADORES.texto;
    const dada = normalizar(String(respuestas[campo.id] ?? ''));
    const validas = [campo.correcta, ...(campo.aceptadas ?? [])].map((x) => normalizar(String(x)));
    campos[campo.id] = dada !== '' && validas.includes(dada);
    if (!campos[campo.id]) correcto = false;
  }
  return { correcto, campos };
}
