// Acciones del juego: todo lo que el jugador HACE (registrar sesión, tachar quest,
// crear jefe…) pasa por acá.
//
// Idea clave: la XP no se suma "a mano" en un número. Cada ganancia es una entrada
// en `perfil.xpLog` con una referencia (ref) a lo que la generó, por ejemplo
// "sesion:abc123". Ventajas:
//   - Si borrás la sesión, borramos su XP y todo queda coherente.
//   - Los jefes pueden calcular cuánta XP ganaste en una materia entre dos fechas.
//   - En la v2, las flashcards solo tienen que llamar a darXP con su propia ref.

import { cambiar, emit } from './estado.js';
import { nuevoId } from './util.js';
import { hoyISO } from './fechas.js';
import { XP_POR_MINUTO, XP_POR_QUEST, xpTotal, nivelDesdeXP } from './xp.js';
import { calcularRacha } from './racha.js';
import { estadoJefe } from './jefes.js';
import { logrosNuevos } from './logros.js';
import { siguienteEstado, XP_POR_CARTA } from './flashcards.js';

/** Agrega una entrada al registro de XP. */
export function darXP(perfil, { cantidad, materiaId = null, motivo, ref = null, fecha = hoyISO() }) {
  perfil.xpLog.push({ id: nuevoId('x-'), ts: Date.now(), fecha, materiaId, cantidad, motivo, ref });
}

/** Quita la XP asociada a una referencia (por ejemplo, al destildar una quest). */
function quitarXP(perfil, ref) {
  perfil.xpLog = perfil.xpLog.filter((e) => e.ref !== ref);
}

/**
 * Envoltorio para cualquier acción que pueda dar XP.
 * 1) Aplica el cambio y guarda (todo en un solo guardado).
 * 2) Revisa las consecuencias: ¿subió de nivel? ¿venció un jefe? ¿nuevo logro?
 * 3) Recién al final emite los eventos, para que la interfaz celebre.
 */
export function accionDeJuego(mutador, origen = null) {
  const eventos = [];
  cambiar((p) => {
    const xpAntes = xpTotal(p);
    const nivelAntes = nivelDesdeXP(xpAntes).nivel;

    mutador(p);

    const xpDespues = xpTotal(p);
    if (xpDespues > xpAntes) eventos.push(['xp', { cantidad: xpDespues - xpAntes, origen }]);

    const nivelDespues = nivelDesdeXP(xpDespues).nivel;
    if (nivelDespues > nivelAntes) eventos.push(['nivel', { nivel: nivelDespues, anterior: nivelAntes }]);

    p.rachaRecord = Math.max(p.rachaRecord ?? 0, calcularRacha(p.sesiones).record);

    // Primero los jefes (el logro "primer jefe" depende de esto) y después los logros.
    for (const j of p.jefes) {
      if (!j.vencidoEn && estadoJefe(p, j).estado === 'vencido') {
        j.vencidoEn = Date.now();
        eventos.push(['jefe-vencido', j]);
      }
    }
    for (const logro of logrosNuevos(p)) {
      p.logros[logro.id] = Date.now();
      eventos.push(['logro', logro]);
    }
  });
  for (const [nombre, datos] of eventos) emit(nombre, datos);
}

/** Revisa logros sin cambiar nada más (por ejemplo, después de escribir un apunte). */
export function revisarLogros() {
  accionDeJuego(() => {});
}

// ---------- Sesiones ----------

export function registrarSesion({ materiaId, tema, minutos, fecha = hoyISO(), origen = 'manual' }) {
  const id = nuevoId('s-');
  const temaLimpio = tema.trim() || 'Estudio libre';
  accionDeJuego((p) => {
    p.sesiones.push({ id, fecha, ts: Date.now(), materiaId, tema: temaLimpio, minutos, origen });
    darXP(p, {
      cantidad: minutos * XP_POR_MINUTO,
      materiaId,
      motivo: `Sesión: ${temaLimpio}`,
      ref: `sesion:${id}`,
      fecha,
    });
  }, origen);
  return id;
}

export function borrarSesion(id) {
  accionDeJuego((p) => {
    p.sesiones = p.sesiones.filter((s) => s.id !== id);
    quitarXP(p, `sesion:${id}`);
  });
}

// ---------- Entrenamiento (ejercicios generados) ----------

/**
 * Registra un ejercicio respondido. Si es correcto da XP en su materia
 * (si el jugador tiene esa materia; si no, la XP cuenta igual, pero sin materia).
 */
export function registrarEjercicio({ tipo, titulo, materia, correcto, xp, combo = 0 }) {
  accionDeJuego((p) => {
    const e = p.entrenamiento;
    const porTipo = (e.porTipo[tipo] ??= { intentos: 0, aciertos: 0 });
    e.intentos++;
    porTipo.intentos++;
    if (!correcto) return;
    e.aciertos++;
    porTipo.aciertos++;
    e.mejorCombo = Math.max(e.mejorCombo, combo);
    darXP(p, {
      cantidad: xp,
      materiaId: p.materias.some((m) => m.id === materia) ? materia : null,
      motivo: `Ejercicio: ${titulo}`,
      ref: `ejercicio:${nuevoId()}`,
    });
  }, 'entrenamiento');
}

// ---------- Flashcards ----------

/**
 * Registra la respuesta a una carta: mueve la carta de caja (Leitner) y, si acertaste, da XP.
 * `materiaId` es la materia del mazo (si el jugador la tiene, la XP también daña a sus jefes).
 */
export function responderCarta({ cartaId, acerto, materiaId = null, hoy = hoyISO() }) {
  accionDeJuego((p) => {
    p.flashcards.progreso[cartaId] = siguienteEstado(p.flashcards.progreso[cartaId] ?? null, acerto, hoy);
    if (acerto) {
      darXP(p, {
        cantidad: XP_POR_CARTA,
        materiaId: p.materias.some((m) => m.id === materiaId) ? materiaId : null,
        motivo: 'Flashcard',
        ref: `carta:${nuevoId()}`,
      });
    }
  }, 'flashcard');
}

export function crearMazo({ nombre, materiaId = null }) {
  const id = nuevoId('mz-');
  cambiar((p) => { p.flashcards.propios.push({ id, nombre, materiaId, tarjetas: [] }); });
  return id;
}

/** Agrega un mazo ya preparado (por ejemplo, uno importado desde JSON). */
export function agregarMazo(mazo) {
  cambiar((p) => { p.flashcards.propios.push(mazo); });
}

export function editarMazo(id, cambios) {
  cambiar((p) => {
    const m = p.flashcards.propios.find((x) => x.id === id);
    if (m) Object.assign(m, cambios);
  });
}

/** Borra el mazo y el progreso de sus cartas. La XP ganada se conserva. */
export function borrarMazo(id) {
  cambiar((p) => {
    const mazo = p.flashcards.propios.find((x) => x.id === id);
    for (const t of mazo?.tarjetas ?? []) delete p.flashcards.progreso[t.id];
    p.flashcards.propios = p.flashcards.propios.filter((x) => x.id !== id);
  });
}

export function agregarCarta(mazoId, { frente, dorso }) {
  cambiar((p) => {
    p.flashcards.propios.find((x) => x.id === mazoId)?.tarjetas.push({ id: nuevoId('c-'), frente, dorso });
  });
}

export function borrarCarta(mazoId, cartaId) {
  cambiar((p) => {
    const mazo = p.flashcards.propios.find((x) => x.id === mazoId);
    if (mazo) mazo.tarjetas = mazo.tarjetas.filter((t) => t.id !== cartaId);
    delete p.flashcards.progreso[cartaId];
  });
}

// ---------- Quests ----------

export function marcarQuest(questId, hecha) {
  accionDeJuego((p) => {
    const q = p.quests.find((x) => x.id === questId);
    if (!q || q.hecha === hecha) return;
    q.hecha = hecha;
    q.hechaEn = hecha ? Date.now() : null;
    if (hecha) {
      darXP(p, { cantidad: XP_POR_QUEST, materiaId: q.materiaId, motivo: `Quest: ${q.titulo}`, ref: `quest:${q.id}` });
    } else {
      quitarXP(p, `quest:${q.id}`); // destildar devuelve la XP: no se puede "farmear"
    }
  }, 'quest');
}

export function crearQuest({ materiaId, titulo, semanaDesde = null, semanaHasta = null }) {
  cambiar((p) => {
    p.quests.push({
      id: nuevoId('q-'), materiaId, titulo, semanaDesde, semanaHasta: semanaHasta ?? semanaDesde,
      hecha: false, hechaEn: null, apunte: '',
    });
  });
}

export function editarQuest(id, cambios) {
  cambiar((p) => {
    const q = p.quests.find((x) => x.id === id);
    if (q) Object.assign(q, cambios);
  });
}

/** Guarda el apunte sin redibujar la pantalla (se llama mientras escribís). */
export function guardarApunte(id, texto) {
  cambiar((p) => {
    const q = p.quests.find((x) => x.id === id);
    if (q) q.apunte = texto;
  }, { silencioso: true });
}

export function borrarQuest(id) {
  accionDeJuego((p) => {
    p.quests = p.quests.filter((q) => q.id !== id);
    quitarXP(p, `quest:${id}`);
  });
}

// ---------- Jefes ----------

export function crearJefe({ materiaId, nombre, fecha, vidaMax }) {
  accionDeJuego((p) => {
    p.jefes.push({ id: nuevoId('j-'), materiaId, nombre, fecha, vidaMax, creado: Date.now(), vencidoEn: null });
  });
}

export function editarJefe(id, cambios) {
  accionDeJuego((p) => {
    const j = p.jefes.find((x) => x.id === id);
    if (!j) return;
    Object.assign(j, cambios);
    // Si al editarlo (más vida, otra fecha) dejó de estar vencido, lo "revivimos".
    if (estadoJefe(p, j).estado !== 'vencido') j.vencidoEn = null;
  });
}

export function borrarJefe(id) {
  cambiar((p) => { p.jefes = p.jefes.filter((j) => j.id !== id); });
}

// ---------- Materias ----------

export function crearMateria({ nombre, nombreLargo = '', color }) {
  const id = nuevoId('m-');
  cambiar((p) => { p.materias.push({ id, nombre, nombreLargo, color }); });
  return id;
}

export function editarMateria(id, cambios) {
  cambiar((p) => {
    const m = p.materias.find((x) => x.id === id);
    if (m) Object.assign(m, cambios);
  });
}

/** Borra la materia con sus quests y jefes. Las sesiones y la XP ganada se conservan. */
export function borrarMateria(id) {
  cambiar((p) => {
    p.materias = p.materias.filter((m) => m.id !== id);
    p.quests = p.quests.filter((q) => q.materiaId !== id);
    p.jefes = p.jefes.filter((j) => j.materiaId !== id);
    if (p.foco?.materiaId === id) p.foco = null;
  });
}
