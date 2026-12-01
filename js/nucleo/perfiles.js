// Gestión de jugadores (perfiles): crear, renombrar, borrar, listar.

import {
  crearPerfilVacio, guardarPerfil, leerIndice, guardarIndice, borrarPerfilGuardado,
} from './almacenamiento.js';
import { activarPerfil, cerrarPerfil, perfilActual, cambiar } from './estado.js';
import { cargarPlantilla, aplicarPlan } from './plan.js';

export function listaJugadores() {
  return leerIndice().perfiles;
}

/** Crea un jugador nuevo (opcionalmente con un plan precargado) y lo deja activo. */
export async function crearJugador(nombre, urlPlantilla = null) {
  const perfil = crearPerfilVacio(nombre);
  if (urlPlantilla) aplicarPlan(perfil, await cargarPlantilla(urlPlantilla));
  guardarPerfil(perfil);
  const indice = leerIndice();
  indice.perfiles.push({ id: perfil.id, nombre });
  guardarIndice(indice);
  activarPerfil(perfil.id);
}

export function renombrarJugador(nombre) {
  const id = perfilActual().id;
  const indice = leerIndice();
  const entrada = indice.perfiles.find((x) => x.id === id);
  if (entrada) {
    entrada.nombre = nombre;
    guardarIndice(indice); // primero el índice, así al redibujar la lista ya está bien
  }
  cambiar((p) => { p.nombre = nombre; });
}

/** Borra un jugador. Si era el activo, pasa al siguiente (o a la pantalla de bienvenida). */
export function borrarJugador(id) {
  borrarPerfilGuardado(id);
  const indice = leerIndice();
  indice.perfiles = indice.perfiles.filter((x) => x.id !== id);
  const eraActivo = indice.activo === id;
  if (eraActivo) indice.activo = indice.perfiles[0]?.id ?? null;
  guardarIndice(indice);
  if (eraActivo) {
    if (indice.activo) activarPerfil(indice.activo);
    else cerrarPerfil();
  }
}
