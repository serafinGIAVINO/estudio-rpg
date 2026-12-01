// Lecciones: teoría corta + ejemplos resueltos + enlaces para practicar.
// El contenido vive en data/lecciones/<materia>.json (fácil de corregir y ampliar).
//
// Formato de cada lección:
//   {
//     id: 'oc-numeracion',
//     titulo: 'Sistemas de numeración y conversiones',
//     quests: ['Sistemas de numeración', ...],   // títulos de las quests que cubre
//     teoria: ['línea en markdown', ...],
//     ejemplos: [{ titulo, enunciado: [líneas], resolucion: [líneas] }],
//     practicar: [{ texto, tipo, nivel, variante? }],
//     mazo: 'oc-basico'                          // (opcional) mazo de flashcards relacionado
//   }

/** Un archivo por materia. Para sumar una materia: agregar su JSON y una línea acá. */
export const ARCHIVOS_LECCIONES = {
  oc: 'data/lecciones/oc.json',
  mate1: 'data/lecciones/mate1.json',
  cadp: 'data/lecciones/cadp.json',
};

const cache = new Map(); // materia → Promesa con la lista de lecciones (se descarga una sola vez)

export function cargarLecciones(materiaId) {
  const url = ARCHIVOS_LECCIONES[materiaId];
  if (!url) return Promise.resolve([]);
  if (!cache.has(materiaId)) {
    cache.set(materiaId, fetch(url)
      .then((r) => (r.ok ? r.json() : { lecciones: [] }))
      .then((datos) => datos.lecciones ?? [])
      .catch(() => []));
  }
  return cache.get(materiaId);
}

const normalizar = (s) => s.trim().toLowerCase();

/** Busca la lección de una quest: por su campo `leccion` (si tiene) o por el título. */
export function buscarLeccion(lecciones, quest) {
  return lecciones.find((l) => (quest.leccion && l.id === quest.leccion)
    || l.quests?.some((t) => normalizar(t) === normalizar(quest.titulo))) ?? null;
}

export async function leccionDeQuest(quest) {
  return buscarLeccion(await cargarLecciones(quest.materiaId), quest);
}

/** Arma el enlace al entrenamiento: #/entrenar?tipo=…&nivel=…&variante=… */
export function enlacePractica({ tipo, nivel = 1, variante = null }) {
  const p = new URLSearchParams({ tipo, nivel: String(nivel) });
  if (variante) p.set('variante', variante);
  return `#/entrenar?${p}`;
}
