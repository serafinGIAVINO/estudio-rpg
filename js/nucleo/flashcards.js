// Flashcards con repaso espaciado (sistema Leitner).
//
// Cada carta está en una de 5 CAJAS. Si la acertás sube una caja y tarda más en volver;
// si la errás vuelve a la caja 1. Así repasás seguido lo difícil y espaciado lo que ya sabés.
//
//   caja:      1   2   3   4   5
//   vuelve en: 1d  2d  4d  8d  16d
//
// Los mazos precargados viven en data/mazos/*.json (no se copian al perfil).
// En el perfil se guarda solo el progreso de cada carta y los mazos propios:
//   perfil.flashcards.progreso[idCarta] = { caja, proxima: 'AAAA-MM-DD', aciertos, fallos }
//   perfil.flashcards.propios = [{ id, nombre, materiaId, tarjetas: [{ id, frente, dorso }] }]

import { sumarDias } from './fechas.js';
import { nuevoId } from './util.js';

export const INTERVALOS = [1, 2, 4, 8, 16]; // días de espera según la caja (1 a 5)
export const NUEVAS_POR_SESION = 12;        // cartas nunca vistas que entran en cada combate
export const MAXIMO_POR_SESION = 30;
export const XP_POR_CARTA = 10;

/** Mazos precargados. Para sumar uno: agregar el JSON en data/mazos y su ruta acá. */
export const ARCHIVOS_MAZOS = ['data/mazos/oc.json', 'data/mazos/mate1.json', 'data/mazos/cadp.json'];

let cachePrecargados = null;
export function cargarMazosPrecargados() {
  cachePrecargados ??= Promise.all(ARCHIVOS_MAZOS.map((url) => fetch(url)
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)))
    .then((lista) => lista.filter(Boolean).map((m) => ({ ...m, materiaId: m.materia, origen: 'precargado' })));
  return cachePrecargados;
}

/** Precargados + propios del jugador, en una sola lista. */
export async function todosLosMazos(perfil) {
  const precargados = await cargarMazosPrecargados();
  const propios = perfil.flashcards.propios.map((m) => ({ ...m, origen: 'propio' }));
  return [...precargados, ...propios];
}

/** Progreso de una carta, o null si nunca la viste. */
export function estadoCarta(perfil, idCarta) {
  return perfil.flashcards.progreso[idCarta] ?? null;
}

/** El estado de una carta después de responderla. */
export function siguienteEstado(estado, acerto, hoy) {
  const cajaActual = estado?.caja ?? 0; // 0 = nueva
  const caja = acerto ? Math.min(5, Math.max(1, cajaActual) + 1) : 1;
  return {
    caja,
    proxima: sumarDias(hoy, INTERVALOS[caja - 1]),
    aciertos: (estado?.aciertos ?? 0) + (acerto ? 1 : 0),
    fallos: (estado?.fallos ?? 0) + (acerto ? 0 : 1),
  };
}

/** Números de un mazo: cuántas tocan hoy, cuántas son nuevas, cuántas por caja. */
export function resumenMazo(perfil, mazo, hoy) {
  const porCaja = [0, 0, 0, 0, 0, 0]; // índice 0 = nuevas
  let paraHoy = 0;
  for (const carta of mazo.tarjetas) {
    const e = estadoCarta(perfil, carta.id);
    porCaja[e?.caja ?? 0]++;
    if (e && e.proxima <= hoy) paraHoy++;
  }
  return { total: mazo.tarjetas.length, nuevas: porCaja[0], paraHoy, dominadas: porCaja[5], porCaja };
}

/**
 * Arma la cola de un combate: primero las que tocan hoy (las de cajas más bajas antes),
 * después algunas nuevas. `azar` es una función que devuelve un número entre 0 y 1.
 */
export function armarSesion(perfil, mazos, hoy, { incluirNuevas = true, azar = Math.random } = {}) {
  const pendientes = [];
  const nuevas = [];
  for (const mazo of mazos) {
    for (const carta of mazo.tarjetas) {
      const e = estadoCarta(perfil, carta.id);
      if (!e) nuevas.push({ carta, mazo });
      else if (e.proxima <= hoy) pendientes.push({ carta, mazo, caja: e.caja });
    }
  }
  pendientes.sort((a, b) => a.caja - b.caja || azar() - 0.5);
  const cola = [...pendientes, ...(incluirNuevas ? nuevas.slice(0, NUEVAS_POR_SESION) : [])];
  return cola.slice(0, MAXIMO_POR_SESION);
}

// ---------- Mazos propios ----------

/** Revisa un mazo importado y lo deja con ids nuevos (para que no choquen con otros). */
export function prepararMazoImportado(datos, materiasDelJugador) {
  if (!datos || typeof datos.nombre !== 'string' || !Array.isArray(datos.tarjetas)) {
    throw new Error('El archivo no es un mazo: le falta "nombre" o la lista "tarjetas".');
  }
  const tarjetas = datos.tarjetas
    .filter((t) => t && typeof t.frente === 'string' && typeof t.dorso === 'string' && t.frente.trim() && t.dorso.trim())
    .map((t) => ({ id: nuevoId('c-'), frente: t.frente.trim(), dorso: t.dorso.trim() }));
  if (!tarjetas.length) throw new Error('El mazo no tiene tarjetas válidas (cada una necesita "frente" y "dorso").');
  const materia = datos.materia ?? datos.materiaId ?? null;
  return {
    id: nuevoId('mz-'),
    nombre: datos.nombre.trim().slice(0, 60),
    materiaId: materiasDelJugador.some((m) => m.id === materia) ? materia : null,
    tarjetas,
  };
}
