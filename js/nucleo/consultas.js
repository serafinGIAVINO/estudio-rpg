// Consultas de solo lectura sobre los datos de un perfil.
// Funciones "puras": reciben datos y devuelven datos, sin modificar nada.

/** Busca una materia. Si fue borrada, devuelve una "fantasma" para no romper la pantalla. */
export function materiaPorId(perfil, id) {
  return perfil.materias.find((m) => m.id === id)
    ?? { id, nombre: 'Materia borrada', nombreLargo: '', color: '#6b7090', borrada: true };
}

/** Quests que caen en una semana del plan (una quest puede abarcar varias semanas). */
export function questsDeSemana(perfil, semana) {
  if (semana == null) return [];
  return perfil.quests.filter((q) => q.semanaDesde != null
    && q.semanaDesde <= semana && semana <= (q.semanaHasta ?? q.semanaDesde));
}

/** Sesiones de un día, ordenadas por hora de registro. */
export function sesionesDelDia(perfil, fecha) {
  return perfil.sesiones.filter((s) => s.fecha === fecha).sort((a, b) => a.ts - b.ts);
}

/** Sugerencias de temas para una materia: sus quests + los últimos temas que registraste. */
export function temasSugeridos(perfil, materiaId) {
  const deQuests = perfil.quests.filter((q) => q.materiaId === materiaId).map((q) => q.titulo);
  const recientes = perfil.sesiones
    .filter((s) => s.materiaId === materiaId)
    .slice(-20)
    .reverse()
    .map((s) => s.tema);
  return [...new Set([...recientes, ...deQuests])]; // Set elimina repetidos
}
