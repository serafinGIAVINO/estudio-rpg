# Estudio RPG

App web para estudiar todos los días como si fuera un juego de rol.
Cada minuto de estudio da **XP**, con XP subís de **nivel**, tus materias son **misiones**,
cada tema del plan es una **quest** y los parciales son **jefes** a los que les bajás la vida estudiando.
Lo más importante: la **racha** de días seguidos.

Hecha con HTML, CSS y JavaScript puro (módulos ES), sin frameworks ni herramientas de build.
Los datos se guardan en el navegador (`localStorage`).

## Cómo usarla

### Correrla en la compu

Los módulos ES y la carga del plan (`fetch`) **no funcionan abriendo `index.html` con doble clic** (`file://`).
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
| **Inicio** | Tu nivel y XP, la racha (actual y récord), el botón **Registrar sesión**, los temas de esta semana, el próximo jefe y el calendario de racha (tocá un día para ver qué estudiaste). |
| **Misiones** | El plan por materia y por semana. Tachá un tema para ganar XP extra. El lápiz abre tus **apuntes** del tema (con formato tipo markdown). |
| **Foco** | Modo concentración (Pomodoro): 25 min de estudio y 5 de descanso, configurable. Al terminar el bloque, la sesión se registra sola. |
| **Jefes** | Cargá tus parciales (materia, nombre, fecha y vida) y mirá cómo les bajás la vida. |
| **Logros** | Estadísticas e insignias desbloqueadas y por desbloquear. |
| **Ajustes** | Jugadores (perfiles), materias, fechas del plan, ajustes del Pomodoro y **backup**. |

## Reglas del juego

- **XP:** 1 minuto de estudio = 10 XP. Completar una quest = 150 XP (si la destildás, se descuenta).
- **Niveles:** pasar del nivel *n* al siguiente cuesta `400 · n^1.25` XP (redondeado). Cada nivel pide un poco más.
  Con unos 90 minutos por día, al final del verano se llega más o menos al nivel 15.
- **Rangos y avatar:** Novato (1), Aprendiz (3, bufanda), Estudioso (5, libro), Erudito (8, capa),
  Maestro (12, corona) y Leyenda (20, aura).
- **Racha:** días seguidos con al menos una sesión. Si hoy todavía no estudiaste, la racha sigue viva
  hasta medianoche (y la app te avisa). Si un día no estudiás, se corta.
- **Jefes:** la vida baja con la XP que ganás **en esa materia** hasta la fecha del parcial (1 XP = 1 de daño).
  Si una materia tiene dos parciales, el segundo solo recibe la XP ganada después del primero.
  Si lo invocás después de haber estudiado, ya arranca con daño: esa XP también cuenta.

## Tus datos y el backup

Todo se guarda **solo en este navegador**, separado por jugador. Si borrás los datos de navegación,
o si usás otro navegador o celular, no vas a ver tus datos.

En **Ajustes → Backup**:

- **Exportar backup:** descarga un `.json` con todos los jugadores. Guardalo en Drive, por ejemplo una vez por semana.
- **Importar backup:** carga ese archivo. Los jugadores con el mismo id se reemplazan por la versión del archivo.

Así también podés pasar tus datos de la compu al celu.

## Planes de estudio (JSON)

El plan inicial está en [`data/plan-serafin.json`](data/plan-serafin.json). Se puede editar a mano o
copiar para armar otro, por ejemplo uno de Economía, e importarlo desde **Ajustes → Importar plan**.

```json
{
  "nombre": "Primer cuatrimestre",
  "inicio": "2027-03-15",
  "fin": "2027-07-10",
  "materias": [
    {
      "id": "micro",
      "nombre": "Microeconomía",
      "nombreLargo": "Microeconomía I",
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
- Si una materia con el mismo `id` ya existe, se reutiliza y no se duplican sus temas.
- Para ofrecer el plan al crear un jugador, agregalo a `PLANTILLAS` en `js/nucleo/plan.js`.

## Cómo está organizado el código

```
index.html               Esqueleto: barra superior, navegación y <main id="vista">
css/estilos.css          Todo el diseño (variables, componentes, pantallas, animaciones)
data/plan-serafin.json   Plan de estudio precargado
js/
  main.js                Arranque, ruteo por #hash, eventos del juego → efectos, reloj del Pomodoro
  nucleo/                REGLAS DEL JUEGO (no tocan el HTML; se pueden probar con Node)
    estado.js            Perfil activo + eventos (on/emit) + cambiar(): única forma de modificar datos
    almacenamiento.js    localStorage por perfil, versión de datos, migraciones, backup
    juego.js             Acciones del jugador; la XP entra SOLO por acá (darXP → xpLog)
    xp.js                XP por minuto/quest, curva de niveles, rangos
    racha.js             Racha actual y récord (se calculan a partir de las sesiones)
    jefes.js             Daño y estado de cada jefe
    logros.js            Lista de logros y estadísticas
    pomodoro.js          Modo concentración con hora real (finTs) y fases
    plan.js              Cargar/aplicar planes JSON, semanas del plan
    perfiles.js          Crear, renombrar y borrar jugadores
    consultas.js         Consultas de solo lectura (materia por id, quests de la semana…)
    fechas.js, util.js   Fechas en hora local ("AAAA-MM-DD") y utilidades
  ui/                    PIEZAS VISUALES reutilizables
    pixeles.js           Mini motor de pixel art: sprites escritos como texto → SVG
    avatar.js, iconos.js Avatar por rango, íconos 8x8, llama de la racha, sprite de jefe
    barra.js             Barras de progreso animadas
    fx.js                +XP flotante, toasts, celebraciones (en cola)
    sonido.js            Campana suave con Web Audio (programada por adelantado)
    markdown.js          Markdown → HTML (escapando primero, para que sea seguro)
    dom.js               esc(), diálogos, confirmar, descargar/leer JSON
  vistas/                UNA PANTALLA POR ARCHIVO: render(raiz) arma el HTML y conecta eventos
```

### Ideas clave

1. **Separar reglas de pantalla.** `nucleo/` no conoce el HTML: avisa con eventos (`'xp'`, `'nivel'`, `'logro'`…)
   y `main.js` decide qué animación mostrar.
2. **Un solo lugar para modificar datos:** `cambiar(fn)` guarda en localStorage y avisa que hay que redibujar.
3. **La XP es un registro, no un número.** Cada ganancia es una entrada en `xpLog` con una referencia a lo que la generó.
   Por eso borrar una sesión descuenta su XP, y por eso los jefes pueden calcular la XP de una materia entre dos fechas.
4. **Todo lo que escribe el usuario pasa por `esc()`** antes de entrar al HTML.
5. **El Pomodoro usa la hora real:** se guarda cuándo termina el bloque (`finTs`), no se cuentan segundos.

### Cómo sumar cosas (v2 y v3)

- **Una pantalla nueva:** crear `js/vistas/combates.js` con `renderCombates(raiz)` y agregar una línea en `VISTAS` de `main.js`.
  La navegación se arma sola.
- **Una nueva fuente de XP** (flashcards, ejercicios, simulacros): llamar a `accionDeJuego(p => darXP(p, {...}))`
  de `nucleo/juego.js`. Nivel, logros y jefes se actualizan solos.
- **Datos nuevos en el perfil** (por ejemplo, mazos de flashcards): subir `VERSION_DATOS` en `almacenamiento.js`
  y agregar la migración en `migrar()`.
- **Un logro nuevo:** agregar un objeto a `LOGROS` en `nucleo/logros.js`.

## Publicar en GitHub Pages

1. Crear un repo en GitHub y subir el código (rama `main`).
2. En el repo: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, rama `main`, carpeta `/ (root)`.
3. En unos minutos queda en `https://<tu-usuario>.github.io/<nombre-del-repo>/`.

Todas las rutas del proyecto son relativas (`css/…`, `js/…`, `data/…`), así que funciona dentro de la subcarpeta del repo.
El archivo `.nojekyll` le indica a GitHub que sirva los archivos tal cual.

## Accesibilidad

- Funciona con teclado (foco visible, diálogos nativos `<dialog>`, botones reales).
- Si el sistema tiene activado **reducir movimiento** (`prefers-reduced-motion`), se apagan las animaciones.
- Textos largos con "Chakra Petch" a 17 px; la tipografía pixel se usa solo en títulos y números.
