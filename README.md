# Estudio RPG

App web para estudiar todos los días como si fuera un juego de rol.
Cada minuto de estudio da **XP**, con XP subís de **nivel**, tus materias son **misiones**,
cada tema del plan es una **quest** y los parciales son **jefes** a los que les bajás la vida estudiando.
Lo más importante: la **racha** de días seguidos.

Además de registrar lo que estudiás, adentro hay material para estudiar:

- **Entrenamiento:** ejercicios generados al azar y corregidos al instante, con la resolución paso a paso.
- **Lecciones:** teoría corta y ejemplos resueltos dentro de cada quest del plan.
- **Cartas:** flashcards con repaso espaciado (sistema Leitner).

Hecha con HTML, CSS y JavaScript puro (módulos ES), sin frameworks ni herramientas de build.
Los datos se guardan en el navegador (`localStorage`).

## Cómo usarla

### Correrla en la compu

Los módulos ES y la carga de los JSON (`fetch`) **no funcionan abriendo `index.html` con doble clic** (`file://`).
Hace falta un servidor local; Python trae uno:

```bash
cd estudio-rpg
python -m http.server 8000
```

y abrí <http://localhost:8000>.

### Desde el celular

Una vez publicada en GitHub Pages, abrila en el navegador del celu y usá
"Agregar a la pantalla de inicio" para tenerla como una app más.

### Qué podés hacer

| Pantalla | Para qué |
|---|---|
| **Inicio** | Tu nivel y XP, la racha (actual y récord), los dos botones para estudiar (**Registrar sesión** y **Modo concentración**), los temas de esta semana, el próximo jefe (tocalo para ver todos) y el calendario de racha (tocá un día para ver qué estudiaste). |
| **Misiones** | El plan por materia y por semana. Tachá un tema para ganar XP extra. El lápiz abre la **lección** del tema, tus **apuntes** y los botones para **practicar**. |
| **Entrenar** | Ejercicios al azar de Orga, Mate 1 y CADP. Elegí el nivel arriba y tocá un tema. Si te equivocás, ves la resolución paso a paso. |
| **Cartas** | Flashcards con repaso espaciado. Mazos precargados de las 3 materias y los tuyos propios. |
| **Foco** | Se abre desde Inicio. Modo concentración (Pomodoro): 25 min de estudio y 5 de descanso, configurable en el mismo formulario. Al terminar el bloque, la sesión se registra sola. Mientras corre, el tiempo se ve arriba. |
| **Jefes** | Cargá tus parciales (materia, nombre, fecha y vida) y mirá cómo les bajás la vida. |
| **Logros** | **Todas tus estadísticas** e insignias desbloqueadas y por desbloquear. |
| **Cómo funciona** | Las reglas del juego en un solo lugar. Cada pantalla tiene una línea corta con un enlace a su sección. |
| **Ajustes** | Materias, fechas del plan y **backup**. |

- En el celu la barra de abajo tiene **Inicio · Misiones · Entrenar · Cartas · Más**; en **Más** están Jefes, Logros, Cómo funciona y Ajustes.
- **Jugadores:** tocá tu nombre (arriba a la derecha) para cambiar de jugador, crear uno nuevo, renombrarte o borrar.

## Reglas del juego

- **XP:** 1 minuto de estudio = 10 XP. Completar una quest = 150 XP (si la destildás, se descuenta).
  Ejercicio bien resuelto: 15 / 25 / 40 XP (fácil / medio / difícil). Flashcard acertada: 10 XP.
- **Niveles:** pasar del nivel *n* al siguiente cuesta `400 · n^1.25` XP (redondeado). Cada nivel pide un poco más.
- **Rangos y avatar:** Novato (1), Aprendiz (3, bufanda), Estudioso (5, libro), Erudito (8, capa),
  Maestro (12, corona) y Leyenda (20, aura).
- **Racha:** días seguidos con al menos una sesión registrada. Si hoy todavía no estudiaste, la racha sigue viva
  hasta medianoche (y la app te avisa). Los ejercicios y las cartas dan XP, pero **no cuentan para la racha**:
  para eso registrá la sesión (o usá el modo Foco).
- **Jefes:** la vida baja con **toda** la XP que ganás en esa materia hasta la fecha del parcial (1 XP = 1 de daño),
  incluida la de ejercicios y cartas. Si una materia tiene dos parciales, el segundo solo recibe la XP ganada después del primero.

## Entrenamiento

| Materia | Tipos de ejercicio |
|---|---|
| Org. de Computadoras | Conversiones entre bases · Representación en BSS, BCS, Ca1, Ca2 y exceso (codificar, decodificar, rangos) · Suma y resta con flags Z, N, C y V |
| Matemática 1 | Tablas de verdad (tautología, contradicción o contingencia) · Operaciones entre conjuntos |
| CADP | ¿Qué imprime? con estructuras de control y vectores · ¿Qué imprime? con procedimientos, funciones y parámetros |

- El **nivel** se elige una sola vez arriba y vale para todos los temas.
- Algunos temas tienen **partes** para practicar por separado (por ejemplo, "Solo Ca1 y Ca2" o "Solo restas"): cada una es un botón.
- Con el teclado: **Enter** comprueba y **Enter** otra vez pasa al siguiente.
- Para las flags se usa la convención de la cátedra: en la resta, **C indica préstamo (borrow)**.
- Se puede abrir un ejercicio exacto con la URL: `#/entrenar?tipo=oc-aritmetica&nivel=2&variante=resta&semilla=123`.
  La misma semilla genera siempre el mismo ejercicio (sirve para compartirlo).

## Cartas (flashcards)

Cada carta está en una de 5 **cajas**. Si la sabés sube de caja y vuelve más tarde; si no, vuelve a la caja 1.

| Caja | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Vuelve en | 1 día | 2 días | 4 días | 8 días | 16 días |

- **Repasar lo de hoy** (aparece solo cuando te tocan cartas) junta las pendientes de todos los mazos. **Combatir** en un mazo suma también algunas cartas nuevas.
- Las que fallás vuelven al final del combate (esa segunda vez es práctica y no da XP).
- Teclado: **Espacio** da vuelta la carta, **1** = no la sabía, **2** = la sabía.
- Podés crear tus mazos o importarlos desde un JSON:

```json
{
  "nombre": "Microeconomía",
  "materia": "micro",
  "tarjetas": [
    { "frente": "¿Qué es la elasticidad precio?", "dorso": "La variación % de la cantidad ante una variación % del precio." }
  ]
}
```

## Tus datos y el backup

Todo se guarda **solo en este navegador**, separado por jugador. Si borrás los datos de navegación,
o si usás otro navegador o celular, no vas a ver tus datos.

En **Ajustes → Backup**:

- **Exportar backup:** descarga un `.json` con todos los jugadores. Guardalo en Drive, por ejemplo una vez por semana.
- **Importar backup:** carga ese archivo. Los jugadores con el mismo id se reemplazan por la versión del archivo.

Los datos tienen una **versión** (`VERSION_DATOS`, hoy 2). Al abrir la app, los perfiles de versiones anteriores
se actualizan solos (ver `migrar()` en `js/nucleo/almacenamiento.js`), así que un backup viejo también se puede importar.

## Contenido editable (JSON)

| Archivo | Qué es |
|---|---|
| `data/plan-serafin.json` | Plan de estudio precargado (materias, quests por semana y fechas). |
| `data/lecciones/<materia>.json` | Lecciones: teoría, ejemplos resueltos y botones para practicar. |
| `data/mazos/<materia>.json` | Mazos de flashcards precargados. |

### Plan de estudio

Se puede copiar para armar otro (por ejemplo, uno de Economía) e importarlo desde **Ajustes → Importar plan**.

```json
{
  "nombre": "Primer cuatrimestre",
  "inicio": "2027-03-15",
  "fin": "2027-07-10",
  "materias": [
    {
      "id": "micro",
      "nombre": "Microeconomía",
      "color": "#5b9dff",
      "quests": [
        { "semanas": [1, 2], "titulo": "Oferta y demanda" },
        { "semanas": [3, 3], "titulo": "Elasticidad" }
      ]
    }
  ]
}
```

- `semanas: [desde, hasta]`: la semana 1 es la que arranca en `inicio`.
- Para ofrecer el plan al crear un jugador, agregalo a `PLANTILLAS` en `js/nucleo/plan.js`.

### Lecciones

```json
{
  "id": "oc-exceso",
  "mazo": "oc-basico",
  "titulo": "Enteros: exceso",
  "quests": ["Enteros: exceso"],
  "teoria": ["línea en markdown", "otra línea"],
  "ejemplos": [{ "titulo": "…", "enunciado": ["…"], "resolucion": ["…"] }],
  "practicar": [{ "texto": "Exceso (medio)", "tipo": "oc-representacion", "nivel": 2, "variante": "exceso" }]
}
```

- Una lección se muestra en las quests cuyo **título** coincide con alguno de `quests`.
- La teoría se escribe como una **lista de líneas** (en JSON no se pueden poner saltos de línea dentro de un texto).
- El markdown admite `# títulos`, `**negrita**`, `*cursiva*`, `` `código` ``, listas, citas, bloques de código y tablas.

## Cómo está organizado el código

```
index.html               Esqueleto: barra superior, navegación y <main id="vista">
css/estilos.css          Todo el diseño (variables, componentes, pantallas, animaciones)
data/                    Contenido editable: plan, lecciones y mazos (JSON)
tests/                   Tests automáticos (node:test)
js/
  main.js                Arranque, ruteo por #hash (con parámetros), eventos del juego → efectos, reloj del Pomodoro
  nucleo/                REGLAS DEL JUEGO (no tocan el HTML; se prueban con Node)
    estado.js            Perfil activo + eventos (on/emit) + cambiar(): única forma de modificar datos
    almacenamiento.js    localStorage por perfil, versión de datos, migraciones, backup
    juego.js             Acciones del jugador; la XP entra SOLO por acá (darXP → xpLog)
    xp.js, racha.js      XP, niveles, rangos y racha
    jefes.js, logros.js  Daño a jefes; lista de logros y estadísticas
    pomodoro.js          Modo concentración con hora real (finTs) y fases
    plan.js, perfiles.js Planes JSON y semanas; jugadores
    lecciones.js         Carga de lecciones y búsqueda por quest
    flashcards.js        Sistema Leitner: cajas, sesiones, mazos
    ejercicios/          GENERADORES DE EJERCICIOS
      motor.js           Registro de tipos, generación con semilla y corrección (normalizadores)
      azar.js            Números al azar con semilla (mulberry32)
      formato.js         Bits, bases, superíndices
      oc-*.js            Orga: bases, representación, aritmética y flags
      mate-*.js          Mate 1: tablas de verdad y conjuntos
      cadp-programas.js  CADP: plantillas de programas Pascal con su salida y su traza
      index.js           Importa todos los tipos (acá se agrega uno nuevo)
  ui/                    PIEZAS VISUALES reutilizables (pixel art, avatar, íconos, barras, efectos, sonido, markdown, diálogos)
  vistas/                UNA PANTALLA POR ARCHIVO: render(raiz, parametros) arma el HTML y conecta eventos
    ayuda.js             "Cómo funciona": las reglas, con los números leídos de las constantes del juego
    jugadores.js         Diálogo de jugadores (se abre desde el chip con tu nombre)
```

### Ideas clave

1. **Separar reglas de pantalla.** `nucleo/` no conoce el HTML: avisa con eventos (`'xp'`, `'nivel'`, `'logro'`…)
   y `main.js` decide qué animación mostrar.
2. **Un solo lugar para modificar datos:** `cambiar(fn)` guarda en localStorage y avisa que hay que redibujar.
3. **La XP es un registro, no un número.** Cada ganancia es una entrada en `xpLog` con su materia y una referencia
   a lo que la generó. Ejercicios, cartas, sesiones y quests usan la misma puerta (`accionDeJuego` + `darXP`).
4. **Los ejercicios son solo datos** (enunciado, campos con su respuesta y explicación), generados a partir de una **semilla**.
   La corrección es genérica: normaliza lo que escribiste (espacios, mayúsculas, ceros a la izquierda) y compara.
5. **Contenido separado del código:** lecciones, mazos y plan son JSON que se pueden corregir sin programar.
6. **Todo lo que escribe el usuario pasa por `esc()`** antes de entrar al HTML; el markdown escapa primero y formatea después.

### Cómo sumar cosas

- **Un tipo de ejercicio nuevo:** crear `js/nucleo/ejercicios/mi-tipo.js` con `registrarTipo({ id, materia, titulo, descripcion, variantes, generar(nivel, azar, opciones) })`
  e importarlo en `ejercicios/index.js`. La pantalla de Entrenamiento lo muestra sola. `generar` devuelve
  `{ titulo, enunciado, campos: [{ id, etiqueta, formato, correcta }], explicacion }`; los formatos disponibles
  están en `NORMALIZADORES` (`motor.js`). Sumá un test en `tests/`.
- **Un programa Pascal nuevo** para "¿Qué imprime?": agregar una plantilla a `CONTROL` o `MODULOS` en `cadp-programas.js`.
- **Una pantalla nueva:** crear `js/vistas/algo.js` con `render(raiz, parametros)` y agregar una línea en `VISTAS` de `main.js`.
- **Datos nuevos en el perfil:** subir `VERSION_DATOS` en `almacenamiento.js` y agregar un bloque `if (version < N)` en `migrar()`.
- **Un logro nuevo:** agregar un objeto a `LOGROS` en `nucleo/logros.js`.

## Tests

```bash
npm test
```

No hace falta instalar nada: usa `node:test`, que viene con Node (18 o más). Los tests:

- generan miles de ejercicios con semillas distintas y verifican cada respuesta con un **cálculo independiente**;
- fijan la salida de cada programa Pascal (revisada a mano) para detectar cambios;
- revisan que todas las quests del plan tengan lección, que los botones "Practicar" apunten a ejercicios que existen
  y que los ejemplos resueltos coincidan con los cálculos;
- prueban el sistema Leitner, la racha, los jefes y la migración de datos v1 → v2.

## Publicar en GitHub Pages

1. Crear un repo en GitHub y subir el código (rama `main`).
2. En el repo: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, rama `main`, carpeta `/ (root)`.
3. En unos minutos queda en `https://<tu-usuario>.github.io/<nombre-del-repo>/`.

Todas las rutas del proyecto son relativas (`css/…`, `js/…`, `data/…`), así que funciona dentro de la subcarpeta del repo.
El archivo `.nojekyll` le indica a GitHub que sirva los archivos tal cual.

## Accesibilidad

- Funciona con teclado (foco visible, diálogos nativos `<dialog>`, botones reales, atajos en ejercicios y cartas).
- Si el sistema tiene activado **reducir movimiento** (`prefers-reduced-motion`), se apagan las animaciones.
- Textos largos con "Chakra Petch" a 17 px; la tipografía pixel se usa solo en títulos y números.
