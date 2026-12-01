// Punto de entrada de los ejercicios.
//
// Cada archivo de tipo se registra solo al importarse (registrarTipo).
// PARA SUMAR UN TIPO NUEVO: creá el archivo y agregá su import acá.

import './oc-bases.js';
import './oc-representacion.js';
import './oc-aritmetica.js';
import './mate-logica.js';
import './mate-conjuntos.js';
import './cadp-programas.js';

/**
 * Materias que tienen ejercicios. El id coincide con el de las materias del plan
 * (data/plan-serafin.json), así la XP del ejercicio también daña a los jefes de esa materia.
 * El color y el nombre se usan si el jugador no tiene esa materia cargada.
 */
export const MATERIAS_DE_EJERCICIOS = [
  { id: 'oc', nombre: 'Org. de Computadoras', color: '#ffd23e' },
  { id: 'mate1', nombre: 'Matemática 1', color: '#ff5fd2' },
  { id: 'cadp', nombre: 'CADP', color: '#4dff9a' },
];

export {
  tiposDeEjercicio, tipoPorId, generarEjercicio, corregir, NIVELES, XP_POR_NIVEL,
} from './motor.js';
