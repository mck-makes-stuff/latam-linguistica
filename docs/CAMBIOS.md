# Registro de cambios

Cambios importantes del sitio, del más reciente al más antiguo. El detalle de cada uno está en el historial de git (`git log`).

## 9 de diciembre de 2026 · Reflexiones del equipo y partida guardada

- La sección «Reflexión» de `acerca.html` ya no es un marcador: tiene las reflexiones de Christian, Natalia, Elan y Gail, cada una con su nombre como subtítulo. El texto es el de cada persona, sin corregir.
- Juego: la partida se guarda en el navegador (`localStorage`, clave `juego-partida`) después de cada jugada. Cambiar de pestaña o volver otro día no la borra; sólo se empieza de cero con el botón «Reiniciar» (junto al marcador) o con «Jugar otra vez» al final. Si los datos cambian y la partida guardada ya no encaja, empieza una nueva.
- Orígenes: «De origen incierto» (del Wikcionario) pasa a «Origen incierto», con la misma forma que «Origen sin documentar». Se quitaron también restos de puntuación al final de algunas etimologías («. :.», «..»).
- Orígenes: 59 palabras «sin documentar» que son derivados, compuestos, acortamientos o vesre (*canchita*, *pajita*, *fiestón*, *huevón*, *gomía*…) tienen ahora su formación, tomada de la sección *Etymology* del Wiktionary en inglés y citada con la revisión exacta (`data/etimologias_manual.json`, `fuente: "Wiktionary"`; también en la bibliografía). Sólo se añadieron las que tienen fuente; el DLE no se pudo consultar (bloquea las consultas automáticas). Quedan 240 palabras sin documentar.
- Panel del concepto: se quitó el enlace «cómo se calcula», que llevaba a una sección que ya no explica el cálculo.
- Ya no se escribe «registro del equipo» en el sitio: se quitó la etiqueta junto a las palabras de la leyenda y los pies de página dicen «palabras que el equipo reunió de listas web, diccionarios y academias».
- Buscador (Mapa y Orígenes): ahora encuentra también las palabras del mapa, incluidas las que reunió el equipo (antes sólo buscaba en el Wikcionario y decía que *canchita* no figuraba). El panel lista, bajo «En el mapa», cada concepto donde aparece la palabra con sus países, y un botón abre ese concepto con la palabra elegida. El mapa pinta los países de las dos fuentes.

## 7 de diciembre de 2026 · Juego, palabras validadas por el equipo y encabezado nuevo

Trabajo hecho en la rama `juego-y-hoja-validada` (publicada desde esa rama mientras se revisaba) e incorporado a `main` por avance rápido (*fast-forward*, sin conflictos) en el commit `70e2979`. Después, la rama se borró y Pages volvió a publicarse sólo desde `main`.

| Commit | Cambio |
|---|---|
| `7b9cc2c` | Juego, palabras de la hoja validada y primer enlace de comentarios |
| `6985253` | Formulario de comentarios en el pie; corrección del juego |
| `c5cdb10` · `1b5f6bc` · `2fa4cdc` | Botones de concepto: grupos del mismo tamaño y puntuación en el panel |
| `c10c6d1` · `7ab52b5` | Encabezado que se va al bajar; subtítulo en una línea; índice con el estilo de Elan |
| `0188f2b` | Menú y botones de concepto con el estilo de Elan |
| `70e2979` | Pages vuelve a publicarse desde `main` |

### Nueva pestaña «Juego» (`juego.html`, `js/juego.js`, `css/juego.css`)

- Cinco rondas. En cada una salen un concepto y cuatro palabras al azar, que hay que llevar a **cualquier** país donde se usen (arrastrando la ficha, o tocándola y luego tocando el país).
- Acierto: +10 puntos, más un extra por racha. Fallo: −2 y el país parpadea en terracota. A los tres fallos la palabra se resuelve sola, sin puntos.
- Al terminar cada ronda se ven todos los países de cada palabra; al final, la puntuación y el récord (guardado en el navegador).
- Usa los mismos datos que el mapa: sólo palabras con 1–12 países, para que el juego tenga gracia.
- Corrección (`6985253`): la ficha arrastrada podía quedarse pegada en pantalla al acabar una ronda. Ahora el arrastre se escucha en toda la ventana y se limpia al cambiar el panel.

### Palabras validadas por el equipo

- La hoja del equipo (14 conceptos × 20 países) está en `data/equipo/hoja_validada.csv`. `scripts/importar_hoja.py` la incorpora a `data/registro_equipo.json` y a `data/conceptos_semilla.json`.
- Conceptos nuevos: **guapo, feo, comida, tonto/estúpido**. **Banana** pasa a publicarse. La columna «chulo» de la hoja contiene palabras para «¡genial!» y se cargó en ese concepto. La última palabra de cada celda (la palabra neutra: *cerveza*, *amigo*, *tonto*…) no se registra.
- Cita de cada palabra:
  - si aparece en una lista web del país, se cita esa lista (como antes);
  - si no, se cita con las obras que el equipo consultó para ese país (`data/fuentes_equipo.json`: academias, diccionarios nacionales, el *Diccionario de americanismos*, el DLE para España…). En el panel se lee «consultada por el equipo para [país]». **La atribución es por país, no comprobada palabra por palabra.** Esto cambia la regla anterior, que dejaba fuera del mapa las palabras del equipo sin fuente.
- Resultado: el mapa pasó de 342 a 927 pares palabra-país en los conceptos publicados; el registro del equipo tiene 1025 entradas (352 citadas con las obras consultadas).
- `scripts/revisiones.py` añade la revisión del Wikcionario de cada entrada citada nueva, y `scripts/bibliografia.py` añade las obras del equipo a la bibliografía de `acerca.html`.

### Comentarios del público

- Pie de todas las páginas: «¿Falta o sobra alguna palabra? ¿Tienes un comentario o una pregunta? Escríbenos», que abre en otra pestaña un formulario de Google abierto a cualquiera (sin correo ni inicio de sesión): https://docs.google.com/forms/d/e/1FAIpQLScUB8NN-H02_-CyDr2-QdbLg7bMb-0vGdOXLy9QY3nSw6zVhA/viewform
- Dos preguntas opcionales: palabras que faltan o sobran, y otros comentarios. Las respuestas se ven en la pestaña «Respuestas» del formulario (cuenta de Google de Abigail).
- `scripts/formulario_comentarios.gs` (Apps Script) recrea el formulario si hiciera falta.

### Botones de concepto (Mapa y Orígenes)

- Tres grupos («Distinguen mucho / bastante / poco») **del mismo tamaño**: se ordenan los conceptos por su poder distintivo y se reparten en tercios. Antes los cortes eran fijos y los grupos quedaban muy desiguales.
- Sin las barritas de cada botón. La puntuación («Poder para distinguir países: X/100») sigue en el panel del concepto.

### Encabezado (`js/encabezado.js`, todas las páginas)

- El subtítulo va en una sola línea, más grande y en color tinta (1.2rem, sin negrita; en móvil, 0.95rem y en varias líneas).
- Si el título en una línea y el menú no caben juntos (por debajo de 1260 px), el título se parte en dos líneas parejas y el menú sigue en la misma fila, centrado con el logo; por debajo de unos 975 px el menú pasa a una segunda fila.
- Al bajar desaparece todo el encabezado; al subir vuelve una barra translúcida con el logo pequeño y el menú; arriba del todo, el encabezado completo.
- El encabezado es fijo y su altura completa se reserva arriba (`--alto-encabezado`), así el contenido no salta. Lo que queda pegado (mapa, índice) usa `--alto-fijo`, la altura que tapa en cada momento.

### Estilo de Elan (rama `elan`)

Se tomaron de la rama `elan` (Elan Hao) sólo los estilos de botón; su encabezado no fijo no se incorporó porque choca con el comportamiento nuevo.

- Índice de «Reflexión y fuentes»: pastilla con rebote al pasar y al hacer clic.
- Enlaces del menú: pastilla con rebote; el relleno se compensa con margen negativo para que el texto quede exactamente donde estaba.
- Botones de concepto: se elevan al pasar y se encogen al hacer clic.
- Con «reducir movimiento» activado, sin desplazamientos.

### Publicación

- Mientras se revisaba, Pages se publicó desde la rama `juego-y-hoja-validada` (se añadió a las ramas permitidas del entorno `github-pages`). Tras la fusión, `.github/workflows/pages.yml` vuelve a dispararse sólo con `main`, la rama se quitó del entorno y se borró.
- `juego.html` se añadió a la lista de archivos que copia el flujo de publicación.
