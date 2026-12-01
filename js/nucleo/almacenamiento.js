// Guardado en localStorage, separado por perfil.
//
// Claves que usamos:
//   "estudio-rpg:indice"        → { activo: idPerfil, perfiles: [{ id, nombre }] }
//   "estudio-rpg:perfil:<id>"   → todos los datos de ese jugador
//
// El índice es liviano: sirve para listar jugadores sin cargar los datos de todos.

import { nuevoId } from './util.js';

const PREFIJO = 'estudio-rpg';
const CLAVE_INDICE = `${PREFIJO}:indice`;
const clavePerfil = (id) => `${PREFIJO}:perfil:${id}`;

/**
 * Versión del formato de los datos. Cuando en la v2 agreguemos, por ejemplo,
 * mazos de flashcards, la subimos a 2 y escribimos una migración en `migrar()`.
 */
export const VERSION_DATOS = 2;

/** ¿Podemos usar localStorage? (en modo privado de algunos navegadores falla) */
export function almacenamientoDisponible() {
  try {
    const k = `${PREFIJO}:prueba`;
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

export function leerIndice() {
  try {
    const indice = JSON.parse(localStorage.getItem(CLAVE_INDICE));
    if (indice && Array.isArray(indice.perfiles)) return indice;
  } catch { /* datos corruptos o sin acceso: devolvemos uno vacío */ }
  return { activo: null, perfiles: [] };
}

export function guardarIndice(indice) {
  localStorage.setItem(CLAVE_INDICE, JSON.stringify(indice));
}

/** Estructura de un perfil nuevo. Es la "forma" de todos los datos de un jugador. */
export function crearPerfilVacio(nombre) {
  return {
    version: VERSION_DATOS,
    id: nuevoId('p-'),
    nombre,
    creado: Date.now(),
    plan: { nombre: '', inicio: null, fin: null }, // fechas del plan de estudio
    materias: [],   // { id, nombre, nombreLargo, color }
    quests: [],     // { id, materiaId, titulo, semanaDesde, semanaHasta, hecha, hechaEn, apunte }
    sesiones: [],   // { id, fecha, ts, materiaId, tema, minutos, origen: 'manual' | 'pomodoro' }
    jefes: [],      // { id, materiaId, nombre, fecha, vidaMax, creado, vencidoEn }
    xpLog: [],      // { id, ts, fecha, materiaId, cantidad, motivo, ref }  ← fuente de verdad de la XP
    logros: {},     // { idLogro: timestampDeDesbloqueo }
    ajustes: { pomodoro: { estudio: 25, descanso: 5 }, sonido: true },
    foco: null,     // estado del modo concentración en curso (ver pomodoro.js)
    rachaRecord: 0, // guardamos el récord por si algún día borrás sesiones viejas
    ...camposV2(),
  };
}

/** Campos que se agregaron en la versión 2 de los datos. */
function camposV2() {
  return {
    // Estadísticas del generador de ejercicios
    entrenamiento: { intentos: 0, aciertos: 0, mejorCombo: 0, porTipo: {} },
    // Flashcards: mazos creados por el jugador + progreso de cada carta (precargadas o propias)
    //   propios:  [{ id, nombre, materiaId, tarjetas: [{ id, frente, dorso }] }]
    //   progreso: { idCarta: { caja, proxima, aciertos, fallos } }
    flashcards: { propios: [], progreso: {} },
  };
}

/**
 * Completa los campos que falten (datos de una versión vieja, o un backup editado a mano)
 * y aplica las migraciones. Siempre devuelve un perfil con la forma correcta.
 */
export function normalizar(datos) {
  const base = crearPerfilVacio(datos.nombre ?? 'Jugador');
  const perfil = {
    ...base,
    ...datos,
    plan: { ...base.plan, ...(datos.plan ?? {}) },
    ajustes: {
      ...base.ajustes,
      ...(datos.ajustes ?? {}),
      pomodoro: { ...base.ajustes.pomodoro, ...(datos.ajustes?.pomodoro ?? {}) },
    },
  };
  for (const campo of ['materias', 'quests', 'sesiones', 'jefes', 'xpLog']) {
    if (!Array.isArray(perfil[campo])) perfil[campo] = [];
  }
  if (!perfil.logros || typeof perfil.logros !== 'object') perfil.logros = {};
  return migrar(perfil);
}

/**
 * Cambios de formato entre versiones. Cada bloque lleva un perfil de la versión N a la N+1,
 * y se aplican en orden: un perfil de la v1 pasa por todos los bloques que le faltan.
 */
function migrar(perfil) {
  const version = perfil.version ?? 1;

  // v1 → v2: llegan el entrenamiento y las flashcards.
  // (normalizar() ya completa los campos que faltan con los valores por defecto,
  //  pero acá también nos aseguramos de que las partes internas estén completas.)
  if (version < 2) {
    const nuevos = camposV2();
    perfil.entrenamiento = { ...nuevos.entrenamiento, ...(perfil.entrenamiento ?? {}) };
    perfil.flashcards = { ...nuevos.flashcards, ...(perfil.flashcards ?? {}) };
  }

  // v2 → v3: el día que cambie el formato otra vez, va acá un bloque `if (version < 3) { … }`.

  perfil.version = VERSION_DATOS;
  return perfil;
}

export function leerPerfil(id) {
  try {
    const crudo = localStorage.getItem(clavePerfil(id));
    return crudo ? normalizar(JSON.parse(crudo)) : null;
  } catch {
    return null;
  }
}

/** Puede lanzar un error si el navegador se queda sin espacio: quien llama lo maneja. */
export function guardarPerfil(perfil) {
  localStorage.setItem(clavePerfil(perfil.id), JSON.stringify(perfil));
}

export function borrarPerfilGuardado(id) {
  localStorage.removeItem(clavePerfil(id));
}

// ---------- Backup (exportar / importar JSON) ----------

/** Arma un objeto con TODOS los perfiles, listo para descargar como .json */
export function exportarTodo() {
  const indice = leerIndice();
  return {
    app: 'estudio-rpg',
    formato: 1,
    exportado: new Date().toISOString(),
    activo: indice.activo,
    perfiles: indice.perfiles.map(({ id }) => leerPerfil(id)).filter(Boolean),
  };
}

/** Revisa que el archivo tenga la forma esperada antes de pisar nada. */
export function validarBackup(obj) {
  if (!obj || obj.app !== 'estudio-rpg' || !Array.isArray(obj.perfiles)) {
    throw new Error('El archivo no es un backup de Estudio RPG.');
  }
  for (const p of obj.perfiles) {
    if (!p || typeof p.id !== 'string' || typeof p.nombre !== 'string') {
      throw new Error('El backup tiene un perfil sin id o sin nombre.');
    }
  }
}

/**
 * Importa un backup. Los perfiles con el mismo id se REEMPLAZAN; los nuevos se agregan.
 * Devuelve cuántos perfiles se importaron.
 */
export function importarBackup(obj) {
  validarBackup(obj);
  const indice = leerIndice();
  for (const datos of obj.perfiles) {
    const perfil = normalizar(datos);
    guardarPerfil(perfil);
    const existente = indice.perfiles.find((x) => x.id === perfil.id);
    if (existente) existente.nombre = perfil.nombre;
    else indice.perfiles.push({ id: perfil.id, nombre: perfil.nombre });
  }
  if (!indice.activo || !indice.perfiles.some((x) => x.id === indice.activo)) {
    indice.activo = obj.activo ?? indice.perfiles[0]?.id ?? null;
  }
  guardarIndice(indice);
  return obj.perfiles.length;
}
