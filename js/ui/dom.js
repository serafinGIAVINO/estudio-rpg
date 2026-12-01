// Ayudas para trabajar con el HTML (el "DOM").

/**
 * Escapa texto para meterlo dentro de HTML sin riesgo.
 * Todo lo que escribe el usuario (nombres, temas, apuntes) pasa por acá antes de
 * mostrarse. Si no, alguien podría escribir "<img onerror=...>" y ejecutar código.
 */
export function esc(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

/**
 * Valida que un color sea "#rgb" o "#rrggbb". Los colores pueden venir de un JSON
 * importado, así que no los metemos en el HTML sin revisar.
 */
export function colorSeguro(color, porDefecto = '#3ef0ff') {
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color ?? '') ? color : porDefecto;
}

/**
 * Línea corta de ayuda con enlace a "Cómo funciona" (a la sección indicada).
 * `texto` es fijo (escrito en el código), no viene del usuario.
 */
export function enlaceAyuda(texto, seccion) {
  return `<p class="ayuda-corta">${texto} <a href="#/ayuda?seccion=${encodeURIComponent(seccion)}">Cómo funciona →</a></p>`;
}

/** <option> para elegir materia. */
export function opcionesMaterias(materias, seleccionada = null) {
  return materias.map((m) => `<option value="${esc(m.id)}" ${m.id === seleccionada ? 'selected' : ''}>${esc(m.nombre)}</option>`).join('');
}

/**
 * Abre un <dialog> modal con el HTML dado. Se crea en el momento y se borra al cerrarse.
 * <dialog> nativo nos da gratis: foco atrapado adentro, cerrar con Escape y fondo oscuro.
 */
export function abrirDialogo({ html, clase = '', etiqueta = '', alAbrir, alCerrar } = {}) {
  const dialogo = document.createElement('dialog');
  dialogo.className = `dialogo ${clase}`;
  if (etiqueta) dialogo.setAttribute('aria-label', etiqueta);
  dialogo.innerHTML = `<div class="dialogo__cuerpo panel">${html}</div>`;
  document.body.append(dialogo);

  // Tocar el fondo oscuro (fuera del panel) cierra el diálogo.
  dialogo.addEventListener('click', (e) => {
    if (e.target === dialogo) dialogo.close('fondo');
  });
  // Botones con data-cerrar cierran sin enviar nada.
  dialogo.addEventListener('click', (e) => {
    if (e.target.closest('[data-cerrar]')) dialogo.close('cancelar');
  });
  dialogo.addEventListener('close', () => {
    alCerrar?.(dialogo.returnValue);
    dialogo.remove();
  });

  dialogo.showModal();
  alAbrir?.(dialogo);
  return dialogo;
}

/** Reemplazo lindo de confirm(): devuelve una Promesa con true/false. */
export function confirmar(mensaje, { titulo = '¿Seguro?', aceptar = 'Sí', peligro = false } = {}) {
  return new Promise((resolver) => {
    abrirDialogo({
      etiqueta: titulo,
      html: `
        <h2 class="dialogo__titulo">${esc(titulo)}</h2>
        <p>${esc(mensaje)}</p>
        <form method="dialog" class="dialogo__acciones">
          <button class="boton boton--fantasma" value="no">Cancelar</button>
          <button class="boton ${peligro ? 'boton--peligro' : 'boton--principal'}" value="si">${esc(aceptar)}</button>
        </form>`,
      alCerrar: (valor) => resolver(valor === 'si'),
    });
  });
}

/** Descarga un objeto como archivo .json (se usa para el backup). */
export function descargarJSON(objeto, nombreArchivo) {
  const blob = new Blob([JSON.stringify(objeto, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: nombreArchivo });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Lee un archivo elegido con <input type="file"> y lo interpreta como JSON. */
export async function leerArchivoJSON(archivo) {
  const texto = await archivo.text();
  try {
    return JSON.parse(texto);
  } catch {
    throw new Error('El archivo no es un JSON válido.');
  }
}
