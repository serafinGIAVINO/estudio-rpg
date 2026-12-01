// Matemática 1: operaciones entre conjuntos (∪, ∩, −, △ y complemento).
// Igual que en lógica, las expresiones son árboles: (A ∪ B)ᶜ = { op: 'comp', a: { op: 'u', a: A, b: B } }

import { registrarTipo } from './motor.js';

const SIMBOLO = { u: '∪', i: '∩', d: '−', s: '△' };
const NOMBRE_OP = { u: 'unión', i: 'intersección', d: 'diferencia', s: 'diferencia simétrica' };

export function texto(e) {
  if (e.set) return e.set;
  const envolver = (x) => (x.set || x.op === 'comp' ? texto(x) : `(${texto(x)})`);
  if (e.op === 'comp') return `${envolver(e.a)}ᶜ`;
  return `${envolver(e.a)} ${SIMBOLO[e.op]} ${envolver(e.b)}`;
}

/** Evalúa la expresión. `conjuntos` = { A: Set, B: Set, …, U: Set } */
export function evaluar(e, conjuntos) {
  if (e.set) return conjuntos[e.set];
  const a = evaluar(e.a, conjuntos);
  if (e.op === 'comp') return new Set([...conjuntos.U].filter((x) => !a.has(x)));
  const b = evaluar(e.b, conjuntos);
  switch (e.op) {
    case 'u': return new Set([...a, ...b]);
    case 'i': return new Set([...a].filter((x) => b.has(x)));
    case 'd': return new Set([...a].filter((x) => !b.has(x)));
    case 's': return new Set([...[...a].filter((x) => !b.has(x)), ...[...b].filter((x) => !a.has(x))]);
    default: throw new Error(`Operación desconocida: ${e.op}`);
  }
}

/** Set → "{1, 3, 5}" (ordenado) o "∅". */
export const mostrar = (conjunto) => (conjunto.size ? `{${[...conjunto].sort((a, b) => a - b).join(', ')}}` : '∅');

/** Sub-expresiones de la más chica a la más grande, sin repetir. */
function pasos(e, lista = []) {
  if (e.set) return lista;
  pasos(e.a, lista);
  if (e.b) pasos(e.b, lista);
  if (!lista.some((x) => texto(x) === texto(e))) lista.push(e);
  return lista;
}

function explicarPaso(e, conjuntos) {
  const r = mostrar(evaluar(e, conjuntos));
  const a = mostrar(evaluar(e.a, conjuntos));
  if (e.op === 'comp') return `- **${texto(e)}** = U − ${texto(e.a)}: los de U que **no** están en ${a} → **${r}**`;
  const b = mostrar(evaluar(e.b, conjuntos));
  const como = {
    u: 'los que están en **alguno** de los dos',
    i: 'los que están en **los dos**',
    d: `los de ${texto(e.a)} que **no** están en ${texto(e.b)}`,
    s: 'los que están en **uno solo** de los dos',
  }[e.op];
  return `- **${texto(e)}** (${NOMBRE_OP[e.op]}): ${a} ${SIMBOLO[e.op]} ${b}, ${como} → **${r}**`;
}

const conj = (nombre) => ({ set: nombre });

function expresionAleatoria(azar, nivel, nombres) {
  const ops1 = nivel === 1 ? ['u', 'i', 'd'] : ['u', 'i', 'd', 's'];
  const hoja = () => conj(azar.elegir(nombres));
  const binaria = (a, b) => ({ op: azar.elegir(ops1), a, b });
  if (nivel === 1) {
    const [x, y2] = azar.mezclar(nombres);
    return binaria(conj(x), conj(y2));
  }
  if (nivel === 2) {
    const [x, y2] = azar.mezclar(nombres);
    return azar.elegir([
      () => ({ op: azar.elegir(['u', 'i', 'd', 's']), a: conj(x), b: conj(y2) }),
      () => ({ op: 'comp', a: binaria(conj(x), conj(y2)) }),
      () => binaria({ op: 'comp', a: conj(x) }, conj(y2)),
    ])();
  }
  // nivel 3: tres conjuntos y dos o tres operaciones
  const [x, y2, z] = azar.mezclar(nombres);
  return azar.elegir([
    () => binaria(binaria(conj(x), conj(y2)), conj(z)),
    () => binaria(conj(x), binaria(conj(y2), conj(z))),
    () => binaria(binaria(conj(x), conj(y2)), { op: 'comp', a: conj(z) }),
    () => ({ op: 'comp', a: binaria(binaria(conj(x), conj(y2)), hoja()) }),
  ])();
}

registrarTipo({
  id: 'mate-conjuntos',
  materia: 'mate1',
  titulo: 'Operaciones entre conjuntos',
  descripcion: 'Unión, intersección, diferencia, diferencia simétrica y complemento.',
  generar(nivel, azar) {
    const tamU = nivel === 1 ? 8 : 10;
    const U = new Set(Array.from({ length: tamU }, (_, i) => i + 1));
    const nombres = nivel === 3 ? ['A', 'B', 'C'] : ['A', 'B'];
    const conjuntos = { U };
    for (const n of nombres) {
      let s;
      do { s = new Set([...U].filter(() => azar.probabilidad(0.45))); } while (s.size === 0 || s.size === tamU);
      conjuntos[n] = s;
    }
    const e = expresionAleatoria(azar, nivel, nombres);
    const resultado = evaluar(e, conjuntos);

    return {
      titulo: 'Conjuntos',
      enunciado: [
        `Con **U = ${mostrar(U)}** y`,
        '',
        ...nombres.map((n) => `- **${n} = ${mostrar(conjuntos[n])}**`),
        '',
        `calculá **${texto(e)}**.`,
      ].join('\n'),
      campos: [{
        id: 'conjunto', etiqueta: 'Resultado', formato: 'conjunto', correcta: mostrar(resultado),
        ayuda: 'Ej: {1, 4, 7}  (si es vacío: ∅ o {})',
      }],
      explicacion: [
        'Resolvemos de adentro hacia afuera:',
        '',
        ...pasos(e).map((p) => explicarPaso(p, conjuntos)),
        '',
        `Resultado: **${mostrar(resultado)}**`,
      ].join('\n'),
    };
  },
});
