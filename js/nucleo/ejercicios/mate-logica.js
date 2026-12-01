// Matemática 1: tablas de verdad (tautología, contradicción o contingencia).
//
// Las fórmulas se guardan como ÁRBOLES:
//   p → (q ∧ ¬p)  es  { op: 'imp', a: {var:'p'}, b: { op: 'y', a: {var:'q'}, b: { op: 'no', a: {var:'p'} } } }
// Con el árbol podemos imprimir la fórmula, evaluarla y listar sus subfórmulas.

import { registrarTipo } from './motor.js';

// ---------- Construir fórmulas ----------
const v = (nombre) => ({ var: nombre });
const no = (a) => ({ op: 'no', a });
const y = (a, b) => ({ op: 'y', a, b });
const o = (a, b) => ({ op: 'o', a, b });
const imp = (a, b) => ({ op: 'imp', a, b });
const bic = (a, b) => ({ op: 'bic', a, b });

const SIMBOLO = { y: '∧', o: '∨', imp: '→', bic: '↔' };

/** Fórmula → texto, con los paréntesis necesarios. */
export function texto(f) {
  if (f.var) return f.var;
  const envolver = (x) => (x.var || x.op === 'no' ? texto(x) : `(${texto(x)})`);
  if (f.op === 'no') return `¬${envolver(f.a)}`;
  return `${envolver(f.a)} ${SIMBOLO[f.op]} ${envolver(f.b)}`;
}

/** Evalúa la fórmula con valores { p: true, q: false, … }. */
export function evaluar(f, valores) {
  switch (f.op) {
    case undefined: return valores[f.var];
    case 'no': return !evaluar(f.a, valores);
    case 'y': return evaluar(f.a, valores) && evaluar(f.b, valores);
    case 'o': return evaluar(f.a, valores) || evaluar(f.b, valores);
    case 'imp': return !evaluar(f.a, valores) || evaluar(f.b, valores); // solo es F si V → F
    case 'bic': return evaluar(f.a, valores) === evaluar(f.b, valores);
    default: throw new Error(`Operador desconocido: ${f.op}`);
  }
}

/** Variables que aparecen, en orden alfabético. */
function variables(f, conjunto = new Set()) {
  if (f.var) conjunto.add(f.var);
  if (f.a) variables(f.a, conjunto);
  if (f.b) variables(f.b, conjunto);
  return [...conjunto].sort();
}

/** Subfórmulas (sin las variables), de las más chicas a la más grande, sin repetir. */
function subformulas(f, lista = []) {
  if (f.var) return lista;
  if (f.a) subformulas(f.a, lista);
  if (f.b) subformulas(f.b, lista);
  if (!lista.some((x) => texto(x) === texto(f))) lista.push(f);
  return lista;
}

/** Filas de la tabla en el orden de la cursada: empieza con todo V. */
function filas(vars) {
  const k = vars.length;
  return Array.from({ length: 2 ** k }, (_, i) => Object.fromEntries(vars.map((x, j) => [x, !((i >> (k - 1 - j)) & 1)])));
}

const VF = (b) => (b ? 'V' : 'F');

export function clasificar(f) {
  const valores = filas(variables(f)).map((fila) => evaluar(f, fila));
  if (valores.every(Boolean)) return 'tautologia';
  if (!valores.some(Boolean)) return 'contradiccion';
  return 'contingencia';
}

// ---------- Generar ----------

// Esquemas que SIEMPRE son tautologías, sin importar qué fórmulas pongas en A, B y C.
const TAUTOLOGIAS = [
  (A) => o(A, no(A)),                                    // tercero excluido
  (A, B) => imp(y(A, B), A),                             // simplificación
  (A, B) => imp(A, o(A, B)),                             // adición
  (A, B) => bic(imp(A, B), imp(no(B), no(A))),           // contrarrecíproco
  (A, B) => bic(no(y(A, B)), o(no(A), no(B))),           // De Morgan
  (A, B) => bic(no(o(A, B)), y(no(A), no(B))),           // De Morgan
  (A, B) => imp(y(imp(A, B), A), B),                     // modus ponens
  (A, B) => imp(y(imp(A, B), no(B)), no(A)),             // modus tollens
  (A, B) => bic(imp(A, B), o(no(A), B)),                 // el condicional como disyunción
  (A, B, C) => imp(y(imp(A, B), imp(B, C)), imp(A, C)),  // silogismo hipotético
];
const CONTRADICCIONES = [
  (A) => y(A, no(A)),
  (A, B) => y(y(A, imp(A, B)), no(B)),
  (A, B) => y(no(o(A, B)), A),
];

function aleatoria(azar, profundidad, vars) {
  if (profundidad === 0 || azar.probabilidad(0.2)) {
    const hoja = v(azar.elegir(vars));
    return azar.probabilidad(0.25) ? no(hoja) : hoja;
  }
  const op = azar.elegir(['y', 'o', 'imp', 'imp', 'bic', 'no']);
  if (op === 'no') return no(aleatoria(azar, profundidad - 1, vars));
  return { op, a: aleatoria(azar, profundidad - 1, vars), b: aleatoria(azar, profundidad - 1, vars) };
}

/** Qué se pone en A, B, C de los esquemas según el nivel. */
function relleno(azar, nivel, vars) {
  if (nivel === 1) return v(azar.elegir(vars));
  if (nivel === 2) return azar.probabilidad(0.4) ? no(v(azar.elegir(vars))) : v(azar.elegir(vars));
  return azar.probabilidad(0.5) ? aleatoria(azar, 1, vars) : v(azar.elegir(vars));
}

/** Cantidad de conectivos binarios (∧ ∨ → ↔) de la fórmula. */
const operadores = (f) => (f.var ? 0 : (f.op === 'no' ? 0 : 1) + operadores(f.a) + (f.b ? operadores(f.b) : 0));

function generarFormula(nivel, azar) {
  const vars = nivel === 3 ? ['p', 'q', 'r'] : ['p', 'q'];
  const tipo = azar.elegir(['tautologia', 'contradiccion', 'otra']);
  if (tipo === 'otra') {
    // Las fórmulas al azar a veces salen triviales (como "¬p"): reintentamos hasta que tengan
    // suficientes conectivos y al menos dos variables.
    const minimo = nivel + 1;
    let f;
    for (let intento = 0; intento < 50; intento++) {
      f = aleatoria(azar, nivel === 1 ? 2 : 3, vars);
      if (operadores(f) >= minimo && operadores(f) <= minimo + 3 && variables(f).length >= 2) break;
    }
    return f;
  }
  const esquema = azar.elegir(tipo === 'tautologia' ? TAUTOLOGIAS : CONTRADICCIONES);
  // Las metavariables distintas reciben variables distintas cuando se puede (si no, queda trivial).
  const mezcladas = azar.mezclar(vars);
  const args = Array.from({ length: esquema.length }, (_, i) => (nivel === 1 ? v(mezcladas[i % vars.length]) : relleno(azar, nivel, vars)));
  return esquema(...args);
}

const NOMBRES = { tautologia: 'tautología', contradiccion: 'contradicción', contingencia: 'contingencia' };

function explicar(f) {
  const vars = variables(f);
  const subs = subformulas(f);
  const tabla = filas(vars);
  const columnas = [...vars, ...subs.map(texto)];
  const lineas = [
    'Armamos la tabla **de adentro hacia afuera**: primero las variables, después cada subfórmula, hasta llegar a la fórmula completa (la última columna).',
    '',
    `| ${columnas.join(' | ')} |`,
    `|${columnas.map(() => '---').join('|')}|`,
    ...tabla.map((fila) => `| ${[...vars.map((x) => VF(fila[x])), ...subs.map((s) => VF(evaluar(s, fila)))].join(' | ')} |`),
    '',
    'Recordá: **p → q es F solo cuando p es V y q es F**; **p ↔ q es V cuando los dos valen lo mismo**.',
    '',
  ];
  const clase = clasificar(f);
  const columna = tabla.map((fila) => VF(evaluar(f, fila))).join('');
  if (clase === 'tautologia') lineas.push(`La última columna es **${columna}**: todo V → es una **tautología**.`);
  else if (clase === 'contradiccion') lineas.push(`La última columna es **${columna}**: todo F → es una **contradicción**.`);
  else lineas.push(`La última columna es **${columna}**: tiene V y F → es una **contingencia**.`);
  return lineas.join('\n');
}

registrarTipo({
  id: 'mate-tablas',
  materia: 'mate1',
  titulo: 'Tablas de verdad',
  descripcion: '¿Tautología, contradicción o contingencia?',
  generar(nivel, azar) {
    const f = generarFormula(nivel, azar);
    const vars = variables(f);
    const tabla = filas(vars);
    return {
      titulo: 'Tabla de verdad',
      enunciado: [
        `Completá la última columna de la tabla de verdad de **${texto(f)}** y decí qué es.`,
        '',
        `| ${vars.join(' | ')} | resultado |`,
        `|${vars.map(() => '---').join('|')}|---|`,
        ...tabla.map((fila) => `| ${vars.map((x) => VF(fila[x])).join(' | ')} | ? |`),
      ].join('\n'),
      campos: [
        {
          id: 'columna', etiqueta: 'Columna del resultado (de arriba hacia abajo)', formato: 'vf',
          correcta: tabla.map((fila) => VF(evaluar(f, fila))).join(''), ayuda: `Ej: ${'VF'.repeat(tabla.length / 2)}`,
        },
        {
          id: 'clase', etiqueta: 'La fórmula es una…', formato: 'opcion', correcta: clasificar(f),
          opciones: Object.entries(NOMBRES).map(([valor, nombre]) => ({ valor, texto: nombre })),
        },
      ],
      explicacion: explicar(f),
    };
  },
});
