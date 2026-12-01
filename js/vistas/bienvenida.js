// Bienvenida (primera vez, sin jugadores) y diálogo "Nuevo jugador".

import { crearJugador } from '../nucleo/perfiles.js';
import { PLANTILLAS } from '../nucleo/plan.js';
import { importarBackup, leerIndice } from '../nucleo/almacenamiento.js';
import { activarPerfil } from '../nucleo/estado.js';
import { abrirDialogo, esc, leerArchivoJSON } from '../ui/dom.js';
import { avatarSVG } from '../ui/avatar.js';
import { toast } from '../ui/fx.js';

/** Importa un backup desde un archivo (lo usan esta pantalla y Ajustes). */
export async function importarBackupDesdeArchivo(archivo) {
  try {
    const datos = await leerArchivoJSON(archivo);
    const cantidad = importarBackup(datos);
    toast(`Backup importado: ${cantidad} ${cantidad === 1 ? 'jugador' : 'jugadores'}.`, { tipo: 'exito' });
    activarPerfil(leerIndice().activo); // recarga los datos en pantalla
  } catch (error) {
    toast(error.message, { tipo: 'error', duracion: 6000 });
  }
}

/** Campos comunes: nombre + plantilla de plan. */
function camposJugador(plantillaPorDefecto) {
  return `
    <label class="campo"><span>Nombre del jugador</span><input name="nombre" required maxlength="30" autocomplete="nickname" placeholder="Ej: Sera"></label>
    <fieldset class="campo">
      <legend>Plan de estudio inicial</legend>
      ${PLANTILLAS.map((p) => `
        <label class="opcion">
          <input type="radio" name="plantilla" value="${esc(p.id)}" ${p.id === plantillaPorDefecto ? 'checked' : ''}>
          <span>${esc(p.nombre)}</span>
        </label>`).join('')}
    </fieldset>`;
}

/** Crea el jugador. Si el plan no se puede descargar, lo crea vacío y avisa. */
async function enviarJugador(form) {
  const nombre = form.nombre.value.trim();
  const plantilla = PLANTILLAS.find((p) => p.id === form.plantilla.value);
  const boton = form.querySelector('[type="submit"]');
  boton.disabled = true;
  try {
    await crearJugador(nombre, plantilla?.url ?? null);
  } catch (error) {
    console.warn(error);
    await crearJugador(nombre, null);
    toast('No se pudo cargar el plan (¿abriste el archivo sin servidor?). Se creó el jugador vacío; podés importar el plan desde Ajustes.', { tipo: 'error', duracion: 9000 });
  }
}

export function renderBienvenida(raiz) {
  raiz.innerHTML = `
    <div class="bienvenida">
      <div class="panel bienvenida__panel">
        ${avatarSVG(1, { clase: 'avatar--grande' })}
        <h1 class="bienvenida__titulo">Estudio<br>RPG</h1>
        <p class="bienvenida__texto">Cada minuto de estudio te da XP. Mantené tu racha, completá las misiones de tu plan y vencé a los jefes: tus parciales.</p>
        <form class="formulario">
          ${camposJugador('serafin')}
          <button type="submit" class="boton boton--principal boton--grande">Empezar la aventura</button>
        </form>
        <p class="nota">¿Ya tenés un backup? <button type="button" class="boton-texto" data-accion="importar">Importalo acá</button></p>
        <input type="file" accept=".json,application/json" hidden>
      </div>
    </div>`;

  const panel = raiz.querySelector('.bienvenida');
  panel.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    enviarJugador(e.target);
  });
  const archivo = panel.querySelector('input[type="file"]');
  panel.querySelector('[data-accion="importar"]').addEventListener('click', () => archivo.click());
  archivo.addEventListener('change', () => {
    if (archivo.files[0]) importarBackupDesdeArchivo(archivo.files[0]);
  });
}

export function abrirNuevoJugador() {
  abrirDialogo({
    etiqueta: 'Nuevo jugador',
    html: `
      <form class="formulario">
        <h2 class="dialogo__titulo">Nuevo jugador</h2>
        <p class="nota">Cada jugador tiene sus propios datos, materias y racha.</p>
        ${camposJugador('vacio')}
        <div class="dialogo__acciones">
          <button type="button" class="boton boton--fantasma" data-cerrar>Cancelar</button>
          <button type="submit" class="boton boton--principal">Crear</button>
        </div>
      </form>`,
    alAbrir: (dialogo) => {
      dialogo.querySelector('form').addEventListener('submit', async (e) => {
        e.preventDefault();
        await enviarJugador(e.target);
        dialogo.close('ok');
      });
    },
  });
}
