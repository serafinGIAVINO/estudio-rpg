// Punto de entrada de los ejercicios.
//
// Cada archivo de tipo se registra solo al importarse (registrarTipo).
// PARA SUMAR UN TIPO NUEVO: creá el archivo y agregá su import acá.

import './oc-bases.js';
import './oc-representacion.js';
import './oc-aritmetica.js';

export {
  tiposDeEjercicio, tipoPorId, generarEjercicio, corregir, NIVELES, XP_POR_NIVEL,
} from './motor.js';
