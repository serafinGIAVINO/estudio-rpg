// Organización de Computadoras: conversiones entre bases (2, 8, 10 y 16).

import { registrarTipo } from './motor.js';
import { subindice, superindice, NOMBRE_BASE, enBase } from './formato.js';

/** Decimal → base b, con divisiones sucesivas. */
function explicarDesdeDecimal(n, base) {
  const filas = [];
  let cociente = n;
  const ancho = String(n).length;
  while (cociente > 0) {
    const resto = cociente % base;
    const siguiente = Math.floor(cociente / base);
    const letra = resto > 9 ? `  (${resto} = ${enBase(resto, 16)})` : '';
    filas.push(`${String(cociente).padStart(ancho)} ÷ ${base} = ${String(siguiente).padStart(ancho)}   resto ${resto}${letra}`);
    cociente = siguiente;
  }
  return [
    `**Divisiones sucesivas por ${base}:** dividimos y anotamos el resto, hasta que el cociente sea 0.`,
    '```', ...filas, '```',
    `Leemos los restos **de abajo hacia arriba**: **${enBase(n, base)}${subindice(base)}**`,
  ].join('\n');
}

/** Base b → decimal, sumando potencias. */
function explicarHaciaDecimal(texto, base) {
  const k = texto.length;
  const digitos = [...texto].map((d, i) => ({ d, valor: parseInt(d, base), pos: k - 1 - i }));
  // En binario solo mostramos los 1 (los 0 no suman nada).
  const usados = base === 2 ? digitos.filter((x) => x.valor) : digitos;
  const terminos = usados.map((x) => (base === 2 ? `2${superindice(x.pos)}` : `${x.valor}·${base}${superindice(x.pos)}`));
  const valores = usados.map((x) => x.valor * base ** x.pos);
  const total = valores.reduce((a, b) => a + b, 0);
  return [
    `**Suma de potencias:** cada dígito se multiplica por ${base} elevado a su posición (la de la derecha es la posición 0).`
      + (base === 16 ? ' En hexa: A=10, B=11, C=12, D=13, E=14, F=15.' : '')
      + (base === 2 ? ' En binario alcanza con sumar las potencias donde hay un 1.' : ''),
    '```', terminos.join(' + '), `= ${valores.join(' + ')}`, `= ${total}`, '```',
    `Resultado: **${total}**`,
  ].join('\n');
}

const BITS_POR_DIGITO = { 8: 3, 16: 4 };

/** Binario → octal/hexa, agrupando bits. */
function explicarAgrupando(bits, base) {
  const tam = BITS_POR_DIGITO[base];
  const relleno = bits.padStart(Math.ceil(bits.length / tam) * tam, '0');
  const grupos = relleno.match(new RegExp(`.{${tam}}`, 'g'));
  const digitos = grupos.map((g) => enBase(parseInt(g, 2), base));
  const centrar = (d) => d.padStart(Math.ceil((tam + 1) / 2)).padEnd(tam);
  const resultado = digitos.join('').replace(/^0+(?=.)/, '');
  return [
    `Como ${base} = 2${superindice(tam)}, **cada dígito ${NOMBRE_BASE[base]} son ${tam} bits**. Agrupamos de a ${tam} desde la derecha (completando con ceros a la izquierda) y convertimos cada grupo:`,
    '```', grupos.join('  '), digitos.map(centrar).join('  '), '```',
    `Resultado: **${resultado}${subindice(base)}**`,
  ].join('\n');
}

/** Octal/hexa → binario, expandiendo cada dígito. */
function explicarExpandiendo(texto, base) {
  const tam = BITS_POR_DIGITO[base];
  const grupos = [...texto].map((d) => parseInt(d, base).toString(2).padStart(tam, '0'));
  const centrar = (d) => d.padStart(Math.ceil((tam + 1) / 2)).padEnd(tam);
  const resultado = grupos.join('').replace(/^0+(?=.)/, '');
  return [
    `Cada dígito ${NOMBRE_BASE[base]} se reemplaza por sus **${tam} bits**:`,
    '```', [...texto].map(centrar).join('  '), grupos.join('  '), '```',
    `Juntamos (y sacamos los ceros de la izquierda): **${resultado}${subindice(2)}**`,
  ].join('\n');
}

// Qué conversiones aparecen en cada nivel: [base origen, base destino]
const PARES = {
  1: [[10, 2], [2, 10]],
  2: [[10, 8], [10, 16], [2, 8], [2, 16], [8, 10], [16, 10], [8, 2], [16, 2]],
  3: [[10, 2], [10, 8], [10, 16], [2, 10], [8, 10], [16, 10], [2, 16], [16, 2], [2, 8], [8, 2], [8, 16], [16, 8]],
};
const RANGOS = { 1: [5, 63], 2: [20, 1023], 3: [100, 4095] };

registrarTipo({
  id: 'oc-bases',
  materia: 'oc',
  titulo: 'Conversiones entre bases',
  descripcion: 'Decimal, binario, octal y hexadecimal.',
  generar(nivel, azar) {
    const [desde, hacia] = azar.elegir(PARES[nivel]);
    const n = azar.entero(...RANGOS[nivel]);
    const origen = enBase(n, desde);
    const destino = enBase(n, hacia);

    let explicacion;
    if (desde === 10) explicacion = explicarDesdeDecimal(n, hacia);
    else if (hacia === 10) explicacion = explicarHaciaDecimal(origen, desde);
    else if (desde === 2) explicacion = explicarAgrupando(origen, hacia);
    else if (hacia === 2) explicacion = explicarExpandiendo(origen, desde);
    else {
      explicacion = `Entre octal y hexa no hay atajo directo: **pasamos por binario**.\n\n${
        explicarExpandiendo(origen, desde)}\n\n${explicarAgrupando(n.toString(2), hacia)}`;
    }
    if (desde !== 10 && hacia !== 10) {
      explicacion += `\n\nComprobación: ${origen}${subindice(desde)} = ${n}${subindice(10)} = ${destino}${subindice(hacia)}`;
    }

    return {
      titulo: 'Conversión entre bases',
      enunciado: `Convertí **${origen}${subindice(desde)}** (${NOMBRE_BASE[desde]}) a **${NOMBRE_BASE[hacia]}**.`,
      campos: [{
        id: 'resultado',
        etiqueta: `Resultado en ${NOMBRE_BASE[hacia]}`,
        formato: hacia === 10 ? 'entero' : 'numero-base',
        correcta: destino,
        ayuda: hacia === 16 ? 'Ej: 2F' : hacia === 2 ? 'Ej: 101101' : '',
      }],
      explicacion,
    };
  },
});
