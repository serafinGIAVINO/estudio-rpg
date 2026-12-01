// Estado de la app: qué perfil está activo + un sistema de eventos muy simple.
//
// Patrón "publicar / suscribir": las reglas del juego hacen emit('nivel', …)
// y cualquier parte de la interfaz puede escuchar con on('nivel', …).
// Así el núcleo no necesita saber nada de animaciones ni de HTML.
//
// Eventos que usamos:
//   'perfil'        → cambió el perfil activo (o null si no hay)
//   'cambio'        → cambiaron los datos (la vista se vuelve a dibujar)
//   'xp'            → { cantidad, origen }
//   'nivel'         → { nivel, anterior }
//   'logro'         → el logro desbloqueado
//   'jefe-vencido'  → el jefe
//   'foco'          → cambió el estado del modo concentración
//   'foco-transicion' → terminó un bloque de estudio o de descanso
//   'error-guardado'  → no se pudo escribir en localStorage

import { leerIndice, guardarIndice, leerPerfil, guardarPerfil } from './almacenamiento.js';

const oyentes = new Map(); // nombreEvento → Set de funciones

/** Se suscribe a un evento. Devuelve una función para desuscribirse. */
export function on(evento, fn) {
  if (!oyentes.has(evento)) oyentes.set(evento, new Set());
  oyentes.get(evento).add(fn);
  return () => oyentes.get(evento).delete(fn);
}

/** Avisa a todos los suscriptos. Si uno falla, los demás igual se ejecutan. */
export function emit(evento, datos) {
  for (const fn of oyentes.get(evento) ?? []) {
    try {
      fn(datos);
    } catch (error) {
      console.error(`Error atendiendo el evento "${evento}":`, error);
    }
  }
}

let perfil = null;

/** El perfil (jugador) activo, con todos sus datos. */
export function perfilActual() {
  return perfil;
}

/** Carga un perfil desde localStorage y lo deja activo. */
export function activarPerfil(id) {
  const datos = leerPerfil(id);
  if (!datos) return false;
  perfil = datos;
  const indice = leerIndice();
  indice.activo = id;
  guardarIndice(indice);
  emit('perfil', perfil);
  return true;
}

/** Deja la app sin perfil activo (por ejemplo, después de borrar el último). */
export function cerrarPerfil() {
  perfil = null;
  emit('perfil', null);
}

/**
 * ÚNICA forma de modificar los datos: le pasás una función que cambia el perfil,
 * y esto se encarga de guardar y avisar. Con `silencioso: true` guarda sin
 * redibujar la pantalla (útil mientras escribís un apunte).
 */
export function cambiar(mutador, { silencioso = false } = {}) {
  if (!perfil) return;
  mutador(perfil);
  try {
    guardarPerfil(perfil);
  } catch (error) {
    emit('error-guardado', error);
  }
  if (!silencioso) emit('cambio', perfil);
}
