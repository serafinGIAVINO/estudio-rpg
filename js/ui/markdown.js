// Mini conversor de Markdown → HTML para los apuntes.
//
// Soporta:  # títulos (hasta ###), **negrita**, *cursiva*, `código`,
//           listas con "- " o "1. ", citas con "> ", bloques ``` de código
//           y enlaces [texto](https://...).
//
// SEGURIDAD: primero escapamos TODO el texto (los < pasan a &lt;) y recién después
// agregamos nuestras propias etiquetas. Así es imposible que un apunte inyecte HTML.

import { esc } from './dom.js';

/** Formato dentro de una línea. El texto ya viene escapado. */
function enLinea(texto) {
  // Separamos los `fragmentos de código` para no aplicarles negrita/cursiva adentro.
  return texto.split(/(`[^`]+`)/g).map((parte, i) => {
    if (i % 2 === 1) return `<code>${parte.slice(1, -1)}</code>`;
    return parte
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  }).join('');
}

export function markdownAHTML(texto) {
  const lineas = esc(texto).split(/\r?\n/);
  let html = '';
  let parrafo = [];
  let lista = null;          // 'ul' | 'ol' | null
  let codigo = null;         // líneas del bloque de código abierto, o null

  const cerrarParrafo = () => {
    if (parrafo.length) html += `<p>${parrafo.map(enLinea).join('<br>')}</p>`;
    parrafo = [];
  };
  const cerrarLista = () => {
    if (lista) html += `</${lista}>`;
    lista = null;
  };
  const abrirLista = (tipo) => {
    if (lista !== tipo) {
      cerrarLista();
      html += `<${tipo}>`;
      lista = tipo;
    }
  };

  for (const linea of lineas) {
    // Bloques de código: todo lo que esté entre ``` se muestra tal cual.
    if (linea.trim().startsWith('```')) {
      if (codigo) {
        html += `<pre><code>${codigo.join('\n')}</code></pre>`;
        codigo = null;
      } else {
        cerrarParrafo();
        cerrarLista();
        codigo = [];
      }
      continue;
    }
    if (codigo) {
      codigo.push(linea);
      continue;
    }

    let m;
    if ((m = linea.match(/^(#{1,3})\s+(.*)$/))) {
      cerrarParrafo(); cerrarLista();
      const nivel = m[1].length + 2; // # → <h3>, para no competir con los títulos de la app
      html += `<h${nivel}>${enLinea(m[2])}</h${nivel}>`;
    } else if ((m = linea.match(/^\s*[-*]\s+(.*)$/))) {
      cerrarParrafo(); abrirLista('ul');
      html += `<li>${enLinea(m[1])}</li>`;
    } else if ((m = linea.match(/^\s*\d+[.)]\s+(.*)$/))) {
      cerrarParrafo(); abrirLista('ol');
      html += `<li>${enLinea(m[1])}</li>`;
    } else if ((m = linea.match(/^&gt;\s?(.*)$/))) { // ">" ya escapado
      cerrarParrafo(); cerrarLista();
      html += `<blockquote>${enLinea(m[1])}</blockquote>`;
    } else if (!linea.trim()) {
      cerrarParrafo(); cerrarLista();
    } else {
      cerrarLista();
      parrafo.push(linea);
    }
  }
  if (codigo) html += `<pre><code>${codigo.join('\n')}</code></pre>`;
  cerrarParrafo();
  cerrarLista();
  return html;
}
