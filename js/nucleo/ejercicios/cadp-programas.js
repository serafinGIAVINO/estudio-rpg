// CADP: "¿Qué imprime este programa?" con fragmentos cortos de Pascal.
//
// Cada PLANTILLA arma un programa con números al azar y, al mismo tiempo,
// calcula lo que imprimiría (simulándolo en JavaScript) y escribe la TRAZA:
// la tabla de valores que harías a mano en el parcial.
//
//   { id, nivel, grupo, generar(azar) → { codigo: [líneas], salida: [líneas], traza: 'markdown' } }
//
// Para sumar un programa nuevo: agregar una plantilla a CONTROL o a MODULOS.

import { registrarTipo } from './motor.js';

const bloque = (lineas) => ['```', ...lineas, '```'].join('\n');
const tablaMd = (titulos, filas) => [
  `| ${titulos.join(' | ')} |`,
  `|${titulos.map(() => '---').join('|')}|`,
  ...filas.map((f) => `| ${f.join(' | ')} |`),
].join('\n');

// ======================= Estructuras de control =======================

const CONTROL = [
  {
    id: 'if-else', nivel: 1, grupo: 'decision',
    generar(azar) {
      const a = azar.entero(1, 20);
      const b = azar.probabilidad(0.2) ? a : azar.entero(1, 20);
      const codigo = [
        'program Decision;', 'var', '  a, b: integer;', 'begin',
        `  a := ${a};`, `  b := ${b};`,
        '  if a > b then', '    writeln(a - b)',
        '  else if a = b then', '    writeln(0)',
        '  else', '    writeln(b * 2);',
        'end.',
      ];
      let salida;
      let traza = `Con a = ${a} y b = ${b}:\n\n1. ¿a > b? ${a} > ${b} es **${a > b ? 'verdadero' : 'falso'}**.`;
      if (a > b) { salida = [String(a - b)]; traza += ` Entonces se ejecuta writeln(a - b) → **${a - b}**.`; }
      else {
        traza += `\n2. ¿a = b? ${a} = ${b} es **${a === b ? 'verdadero' : 'falso'}**.`;
        if (a === b) { salida = ['0']; traza += ' Se ejecuta writeln(0) → **0**.'; }
        else { salida = [String(b * 2)]; traza += `\n3. Se ejecuta el último else: writeln(b * 2) → **${b * 2}**.`; }
      }
      traza += '\n\nEn un if / else if / else se ejecuta **una sola** rama: la primera cuya condición es verdadera.';
      return { codigo, salida, traza };
    },
  },
  {
    id: 'case', nivel: 2, grupo: 'decision',
    generar(azar) {
      const x = azar.entero(3, 40);
      const codigo = [
        'program Selector;', 'var', '  x: integer;', 'begin',
        `  x := ${x};`,
        '  case x mod 4 of',
        "    0: writeln('cero');",
        '    1, 2: writeln(x * 2);',
        '  else',
        '    writeln(x div 4);',
        '  end;',
        'end.',
      ];
      const resto = x % 4;
      let salida;
      let rama;
      if (resto === 0) { salida = ['cero']; rama = "la opción **0** → writeln('cero') imprime **cero** (sin comillas)"; }
      else if (resto <= 2) { salida = [String(x * 2)]; rama = `la opción **1, 2** → writeln(x * 2) = **${x * 2}**`; }
      else { salida = [String(Math.floor(x / 4))]; rama = `ninguna opción coincide → se ejecuta el **else**: x div 4 = **${Math.floor(x / 4)}** (div es la división entera)`; }
      return {
        codigo, salida,
        traza: `x = ${x}, así que x mod 4 = ${resto} (mod es el resto de la división entera).\n\nEl case elige ${rama}.`,
      };
    },
  },
  {
    id: 'while', nivel: 1, grupo: 'iteracion',
    generar(azar) {
      const inicio = azar.entero(0, 5);
      const paso = azar.entero(2, 4);
      const tope = inicio + paso * azar.entero(2, 4) + azar.entero(0, paso - 1);
      const codigo = [
        'program Mientras;', 'var', '  i: integer;', 'begin',
        `  i := ${inicio};`,
        `  while i < ${tope} do begin`,
        "    write(i, ' ');",
        `    i := i + ${paso};`,
        '  end;',
        '  writeln;',
        '  writeln(i);',
        'end.',
      ];
      const impresos = [];
      const filas = [];
      let i = inicio;
      while (i < tope) {
        filas.push([String(i), `${i} < ${tope}: V`, `imprime ${i}`]);
        impresos.push(i);
        i += paso;
      }
      filas.push([String(i), `${i} < ${tope}: **F**`, 'sale del while']);
      return {
        codigo,
        salida: [impresos.join(' '), String(i)],
        traza: `${tablaMd(['i', '¿i < ' + tope + '?', 'acción'], filas)}\n\nEl while **pregunta antes** de cada vuelta. Al salir, i vale ${i} y el último writeln lo imprime.`,
      };
    },
  },
  {
    id: 'repeat-div', nivel: 2, grupo: 'iteracion',
    generar(azar) {
      const n = azar.entero(5, 100);
      const codigo = [
        'program Mitades;', 'var', '  n, cont: integer;', 'begin',
        `  n := ${n};`, '  cont := 0;',
        '  repeat',
        '    n := n div 2;',
        '    cont := cont + 1;',
        '  until n = 0;',
        '  writeln(cont);',
        'end.',
      ];
      const filas = [];
      let x = n;
      let cont = 0;
      do {
        x = Math.floor(x / 2);
        cont++;
        filas.push([String(x), String(cont), x === 0 ? '**V** → termina' : 'F']);
      } while (x !== 0);
      return {
        codigo,
        salida: [String(cont)],
        traza: `${tablaMd(['n', 'cont', '¿n = 0?'], filas)}\n\nEl repeat **pregunta al final** (se repite *hasta que* la condición sea verdadera). Cuenta cuántas veces se puede dividir ${n} por 2: **${cont}**.`,
      };
    },
  },
  {
    id: 'repeat-una-vez', nivel: 2, grupo: 'iteracion',
    generar(azar) {
      const limite = azar.entero(3, 10);
      // La mitad de las veces la condición ya es verdadera desde el principio: igual entra una vez.
      const x0 = azar.probabilidad(0.5) ? azar.entero(0, limite - 1) : limite + azar.entero(4, 12);
      const resta = azar.entero(2, 5);
      const codigo = [
        'program AlMenosUna;', 'var', '  x: integer;', 'begin',
        `  x := ${x0};`,
        '  repeat',
        "    write(x, ' ');",
        `    x := x - ${resta};`,
        `  until x < ${limite};`,
        '  writeln;',
        'end.',
      ];
      const impresos = [];
      const filas = [];
      let x = x0;
      do {
        impresos.push(x);
        const antes = x;
        x -= resta;
        filas.push([String(antes), String(x), x < limite ? '**V** → termina' : 'F']);
      } while (!(x < limite));
      const nota = x0 < limite
        ? `\n\nOjo: x empieza en ${x0}, que ya es menor que ${limite}, pero el repeat **siempre ejecuta al menos una vez** porque pregunta al final.`
        : '';
      return {
        codigo,
        salida: [impresos.join(' ')],
        traza: `${tablaMd(['imprime x', 'x nuevo', `¿x < ${limite}?`], filas)}${nota}`,
      };
    },
  },
  {
    id: 'for-suma', nivel: 1, grupo: 'iteracion',
    generar(azar) {
      const n = azar.entero(3, 6);
      const k = azar.entero(2, 5);
      const codigo = [
        'program Acumulador;', 'var', '  i, suma: integer;', 'begin',
        '  suma := 0;',
        `  for i := 1 to ${n} do`,
        `    suma := suma + i * ${k};`,
        '  writeln(suma);',
        'end.',
      ];
      const filas = [];
      let suma = 0;
      for (let i = 1; i <= n; i++) {
        suma += i * k;
        filas.push([String(i), `${suma - i * k} + ${i}·${k}`, String(suma)]);
      }
      return {
        codigo,
        salida: [String(suma)],
        traza: `${tablaMd(['i', 'cuenta', 'suma'], filas)}\n\nComo no hay begin/end, el for repite **solo** la asignación; el writeln se ejecuta una vez al final: **${suma}**.`,
      };
    },
  },
  {
    id: 'for-downto', nivel: 2, grupo: 'iteracion',
    generar(azar) {
      const n = azar.entero(8, 15);
      const m = azar.entero(2, 4);
      const codigo = [
        'program Cuenta;', 'var', '  i: integer;', 'begin',
        `  for i := ${n} downto 1 do`,
        `    if i mod ${m} = 0 then`,
        "      write(i, ' ');",
        '  writeln;',
        'end.',
      ];
      const impresos = [];
      for (let i = n; i >= 1; i--) if (i % m === 0) impresos.push(i);
      return {
        codigo,
        salida: [impresos.join(' ')],
        traza: `downto recorre **de mayor a menor**: i = ${n}, ${n - 1}, …, 1. Solo se imprimen los múltiplos de ${m} (resto 0): **${impresos.join(' ')}**.`,
      };
    },
  },
  {
    id: 'for-anidados', nivel: 3, grupo: 'iteracion',
    generar(azar) {
      const a = azar.entero(2, 4);
      const b = azar.entero(a, a + 3);
      const codigo = [
        'program Anidados;', 'var', '  i, j, cont: integer;', 'begin',
        '  cont := 0;',
        `  for i := 1 to ${a} do`,
        `    for j := i to ${b} do`,
        '      cont := cont + 1;',
        '  writeln(cont);',
        'end.',
      ];
      const filas = [];
      let cont = 0;
      for (let i = 1; i <= a; i++) {
        const vueltas = Math.max(0, b - i + 1);
        cont += vueltas;
        filas.push([String(i), `${i} .. ${b}`, String(vueltas), String(cont)]);
      }
      return {
        codigo,
        salida: [String(cont)],
        traza: `El for de adentro **arranca en i**, así que da menos vueltas cada vez:\n\n${tablaMd(['i', 'j va de', 'vueltas de j', 'cont'], filas)}\n\nResultado: **${cont}**.`,
      };
    },
  },
  {
    id: 'vector-maximo', nivel: 3, grupo: 'vectores',
    generar(azar) {
      const v = Array.from({ length: 5 }, () => azar.entero(1, 9));
      if (azar.probabilidad(0.4)) v[azar.entero(2, 4)] = Math.max(...v); // un empate en el máximo
      const codigo = [
        'program Maximo;', 'type', '  vector = array[1..5] of integer;', 'var',
        '  v: vector;', '  i, max, pos: integer;', 'begin',
        ...v.map((x, i) => `  v[${i + 1}] := ${x};`),
        '  max := v[1];', '  pos := 1;',
        '  for i := 2 to 5 do',
        '    if v[i] > max then begin',
        '      max := v[i];',
        '      pos := i;',
        '    end;',
        "  writeln(max, ' ', pos);",
        'end.',
      ];
      const filas = [['inicio', '—', String(v[0]), '1']];
      let max = v[0];
      let pos = 1;
      for (let i = 2; i <= 5; i++) {
        const anterior = max; // el máximo ANTES de comparar
        const mayor = v[i - 1] > anterior;
        if (mayor) { max = v[i - 1]; pos = i; }
        filas.push([String(i), `${v[i - 1]} > ${anterior}: ${mayor ? 'V' : 'F'}`, String(max), String(pos)]);
      }
      return {
        codigo,
        salida: [`${max} ${pos}`],
        traza: `${tablaMd(['i', '¿v[i] > max?', 'max', 'pos'], filas)}\n\nComo la comparación es **>** (estricta), si el máximo aparece repetido se queda con la **primera** posición.`,
      };
    },
  },
  {
    id: 'vector-pares', nivel: 3, grupo: 'vectores',
    generar(azar) {
      const v = Array.from({ length: 6 }, () => azar.entero(1, 12));
      const codigo = [
        'program Posiciones;', 'type', '  vector = array[1..6] of integer;', 'var',
        '  v: vector;', '  i, suma: integer;', 'begin',
        ...v.map((x, i) => `  v[${i + 1}] := ${x};`),
        '  suma := 0;',
        '  for i := 1 to 6 do',
        '    if i mod 2 = 0 then',
        '      suma := suma + v[i];',
        '  writeln(suma);',
        'end.',
      ];
      const usados = v.filter((_, i) => (i + 1) % 2 === 0);
      const suma = usados.reduce((a, b) => a + b, 0);
      return {
        codigo,
        salida: [String(suma)],
        traza: `La condición mira **i** (la posición), no v[i] (el valor). Se suman las posiciones pares 2, 4 y 6: ${usados.join(' + ')} = **${suma}**.`,
      };
    },
  },
];

// ======================= Modularización =======================

const MODULOS = [
  {
    id: 'por-valor', nivel: 1,
    generar(azar) {
      const a = azar.entero(2, 15);
      const k = azar.entero(2, 4);
      const codigo = [
        'program PorValor;', 'var', '  a: integer;', '',
        'procedure multiplicar(x: integer);', 'begin', `  x := x * ${k};`, '  writeln(x);', 'end;', '',
        'begin', `  a := ${a};`, '  multiplicar(a);', '  writeln(a);', 'end.',
      ];
      return {
        codigo,
        salida: [String(a * k), String(a)],
        traza: `x es un parámetro **por valor**: recibe una **copia** de a (${a}).\n\n1. Dentro del procedimiento x pasa a ${a * k} y se imprime **${a * k}**.\n2. Al volver, a **no cambió** (se modificó la copia): se imprime **${a}**.`,
      };
    },
  },
  {
    id: 'por-referencia', nivel: 1,
    generar(azar) {
      const a = azar.entero(2, 15);
      const s = azar.entero(3, 9);
      const codigo = [
        'program PorReferencia;', 'var', '  a: integer;', '',
        'procedure sumar(var x: integer);', 'begin', `  x := x + ${s};`, '  writeln(x);', 'end;', '',
        'begin', `  a := ${a};`, '  sumar(a);', '  writeln(a);', 'end.',
      ];
      return {
        codigo,
        salida: [String(a + s), String(a + s)],
        traza: `x es un parámetro **por referencia** (var): x y a son **la misma variable**.\n\n1. x := x + ${s} cambia a a ${a + s}; se imprime **${a + s}**.\n2. Al volver, a ya vale ${a + s}: se imprime **${a + s}**.`,
      };
    },
  },
  {
    id: 'mixto', nivel: 2,
    generar(azar) {
      const a = azar.entero(1, 9);
      const b = azar.entero(1, 9);
      const d = azar.entero(2, 6);
      const k = azar.entero(2, 3);
      const codigo = [
        'program Mixto;', 'var', '  a, b: integer;', '',
        'procedure cambiar(x: integer; var y: integer);', 'begin',
        `  x := x + ${d};`, `  y := y * ${k};`, "  writeln(x, ' ', y);", 'end;', '',
        'begin', `  a := ${a};`, `  b := ${b};`, '  cambiar(a, b);', "  writeln(a, ' ', b);", 'end.',
      ];
      return {
        codigo,
        salida: [`${a + d} ${b * k}`, `${a} ${b * k}`],
        traza: tablaMd(['momento', 'x', 'y (= b)', 'a', 'b'], [
          ['al llamar', `${a} (copia de a)`, String(b), String(a), String(b)],
          ['después de las asignaciones', String(a + d), String(b * k), String(a), String(b * k)],
          ['al volver', '—', '—', String(a), String(b * k)],
        ]) + `\n\nx es **por valor** (copia: a no cambia) e y es **por referencia** (y es b: b cambia). Se imprime **${a + d} ${b * k}** adentro y **${a} ${b * k}** afuera.`,
      };
    },
  },
  {
    id: 'funcion', nivel: 2,
    generar(azar) {
      const n = azar.entero(3, 7);
      const resta = azar.entero(1, 5);
      const suma = (n * (n + 1)) / 2;
      const codigo = [
        'program Funcion;', '',
        'function sumaHasta(n: integer): integer;', 'var', '  i, s: integer;', 'begin',
        '  s := 0;', '  for i := 1 to n do', '    s := s + i;', '  sumaHasta := s;', 'end;', '',
        'begin', `  writeln(sumaHasta(${n}) - ${resta});`, 'end.',
      ];
      return {
        codigo,
        salida: [String(suma - resta)],
        traza: `La función suma 1 + 2 + … + ${n} = ${suma} y lo **devuelve** asignándolo a su nombre (sumaHasta := s).\n\nEl programa imprime ${suma} − ${resta} = **${suma - resta}**.`,
      };
    },
  },
  {
    id: 'variable-local', nivel: 2,
    generar(azar) {
      const global = azar.entero(1, 20);
      const local = azar.entero(21, 60);
      const codigo = [
        'program Alcance;', 'var', '  n: integer;', '',
        'procedure p;', 'var', '  n: integer;', 'begin', `  n := ${local};`, '  writeln(n);', 'end;', '',
        'begin', `  n := ${global};`, '  p;', '  writeln(n);', 'end.',
      ];
      return {
        codigo,
        salida: [String(local), String(global)],
        traza: `El procedimiento declara su **propia** variable n (local), que **tapa** a la global mientras dura p.\n\n1. Dentro de p se asigna e imprime la local: **${local}**.\n2. Al volver, la global sigue valiendo **${global}**.`,
      };
    },
  },
  {
    id: 'funcion-var', nivel: 3,
    generar(azar) {
      const x = azar.entero(1, 10);
      const k = azar.entero(2, 6);
      const codigo = [
        'program Efecto;', 'var', '  x, y: integer;', '',
        'function f(var n: integer): integer;', 'begin', `  n := n + ${k};`, '  f := n * 2;', 'end;', '',
        'begin', `  x := ${x};`, '  y := f(x);', "  writeln(x, ' ', y);", 'end.',
      ];
      return {
        codigo,
        salida: [`${x + k} ${(x + k) * 2}`],
        traza: `n es **por referencia**: al hacer n := n + ${k}, **x pasa a valer ${x + k}** (efecto lateral). La función devuelve n * 2 = ${(x + k) * 2}, que se guarda en y.\n\nSe imprime **${x + k} ${(x + k) * 2}**.`,
      };
    },
  },
  {
    id: 'alias', nivel: 3,
    generar(azar) {
      const a = azar.entero(2, 9);
      const codigo = [
        'program Alias;', 'var', '  a: integer;', '',
        'procedure p(x: integer; var y: integer);', 'begin',
        '  y := y + x;', '  x := x * 10;', "  writeln(x, ' ', y);", 'end;', '',
        'begin', `  a := ${a};`, '  p(a, a);', '  writeln(a);', 'end.',
      ];
      return {
        codigo,
        salida: [`${a * 10} ${a * 2}`, String(a * 2)],
        traza: `Se pasa **a** dos veces: x recibe una **copia** (${a}) e y **es** a.\n\n`
          + tablaMd(['instrucción', 'x', 'y = a'], [
            ['al llamar', String(a), String(a)],
            ['y := y + x', String(a), `${a} + ${a} = ${a * 2}`],
            ['x := x * 10', String(a * 10), String(a * 2)],
          ])
          + `\n\nAdentro se imprime **${a * 10} ${a * 2}**; afuera, a quedó en **${a * 2}** (cambiar x no la afecta).`,
      };
    },
  },
];

// ======================= Registro de los dos tipos =======================

/** Elige una plantilla según el nivel (y el grupo de la variante, si hay). */
function elegirPlantilla(lista, nivel, azar, grupos = null) {
  const delGrupo = grupos ? lista.filter((p) => grupos.includes(p.grupo)) : lista;
  const hastaNivel = delGrupo.filter((p) => p.nivel <= nivel);
  // En niveles altos priorizamos las plantillas de ese nivel, pero mezclamos con las anteriores.
  const delNivel = hastaNivel.filter((p) => p.nivel === nivel);
  const candidatas = delNivel.length && azar.probabilidad(0.6) ? delNivel : hastaNivel.length ? hastaNivel : delGrupo;
  return azar.elegir(candidatas);
}

function armarEjercicio(plantilla, azar) {
  const { codigo, salida, traza } = plantilla.generar(azar);
  return {
    titulo: '¿Qué imprime?',
    enunciado: `¿Qué imprime este programa?\n\n${bloque(codigo)}`,
    campos: [{
      id: 'salida', etiqueta: 'Salida del programa', formato: 'salida', correcta: salida.join('\n'),
      ayuda: 'Escribí lo que se ve en pantalla (podés separar con espacios o con enter)',
    }],
    explicacion: `${traza}\n\nSalida completa:\n\n${bloque(salida)}`,
  };
}

registrarTipo({
  id: 'cadp-control',
  materia: 'cadp',
  titulo: '¿Qué imprime? Control',
  descripcion: 'if, case, while, repeat, for y vectores en Pascal.',
  variantes: [
    { id: 'decision', nombre: 'Decisión: if y case', opciones: { grupos: ['decision'] } },
    { id: 'iteracion', nombre: 'Iteración: while, repeat y for', opciones: { grupos: ['iteracion'] } },
    { id: 'vectores', nombre: 'Vectores', opciones: { grupos: ['vectores'] } },
  ],
  generar: (nivel, azar, opciones) => armarEjercicio(elegirPlantilla(CONTROL, nivel, azar, opciones.grupos), azar),
});

registrarTipo({
  id: 'cadp-modulos',
  materia: 'cadp',
  titulo: '¿Qué imprime? Módulos',
  descripcion: 'Procedimientos, funciones, parámetros por valor y por referencia, alcance.',
  generar: (nivel, azar) => armarEjercicio(elegirPlantilla(MODULOS, nivel, azar), azar),
});

// Para los tests: todas las plantillas.
export const PLANTILLAS_CADP = { CONTROL, MODULOS };
