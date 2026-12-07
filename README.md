# ¿Cómo se dice…?

Un mapa de las diferencias léxicas en el mundo hispanohablante.

Mapa interactivo de la variación léxica del español en los diecinueve países hispanohablantes de América Latina (más Puerto Rico). Todo el sitio está en español.

**Sitio:** https://mck-makes-stuff.github.io/latam-linguistica/

## Objetivo

Hacer visible la diversidad del español: un mismo concepto (las *palomitas*, la *pajita*, el *autobús*) se nombra de formas distintas según el país, y ninguna de ellas es «más correcta» que otra.

## Páginas

| Pestaña | Archivo | Qué hace |
|---|---|---|
| Inicio | `index.html` · `js/relato.js` | Apertura y relato: una palabra, luego todas, luego su origen |
| Mapa | `mapa.html` · `js/main.js` | Explorador: un concepto, las palabras de cada país y sus fuentes |
| Orígenes | `origenes.html` · `js/main.js` | El mismo explorador, coloreado por el origen de cada palabra |
| Cuestionario | `quiz.html` · `js/quiz.js` | Adivina el país por las palabras que eliges |
| Juego | `juego.html` · `js/juego.js` | Lleva cada palabra a un país donde se usa y suma puntos |
| Reflexión y fuentes | `acerca.html` | Reflexión del equipo, método, límites y bibliografía |

Todas comparten `css/estilo.css` y `js/encabezado.js` (encabezado que se va al bajar y vuelve al subir). El pie de cada página enlaza al [formulario de comentarios](https://docs.google.com/forms/d/e/1FAIpQLScUB8NN-H02_-CyDr2-QdbLg7bMb-0vGdOXLy9QY3nSw6zVhA/viewform).

## Cómo ver el sitio en local

```bash
python3 -m http.server 8766
```

Luego abre http://localhost:8766. (Los módulos de JavaScript no funcionan abriendo `index.html` directamente.)

## Cómo actualizar los datos

```bash
python3 scripts/cosechar_wikcionario.py   # descarga categorías y apéndices del Wikcionario (lento: respeta la API)
python3 scripts/importar_hoja.py          # hoja del equipo (data/equipo/hoja_validada.csv) -> registro y semilla
python3 scripts/procesar.py               # cruza conceptos_semilla.json con lo descargado -> data/procesado/
python3 scripts/revisiones.py             # revisión del Wikcionario de cada entrada citada nueva
python3 scripts/bibliografia.py           # reescribe la bibliografía de acerca.html
python3 scripts/analizar.py               # estadísticas para la investigación -> docs/analisis/
python3 scripts/preparar_geo.py           # sólo si cambia la geometría
```

Para añadir palabras del equipo, edita la hoja (o `data/registro_equipo.json`) y las obras consultadas en `data/fuentes_equipo.json`, y vuelve a ejecutar desde `importar_hoja.py`.

## Publicación

GitHub Actions (`.github/workflows/pages.yml`) publica el sitio en cada push a `main`. Para cambios grandes, trabaja en una rama y fusiónala en `main` cuando esté revisada. Los cambios importantes se anotan en [`docs/CAMBIOS.md`](docs/CAMBIOS.md).

## Estructura

Ver [`docs/PLAN.md`](docs/PLAN.md) (plan de investigación, programación y diseño), [`docs/INVESTIGACION.md`](docs/INVESTIGACION.md) (fuentes anotadas y hallazgos), [`docs/FUENTES.md`](docs/FUENTES.md) (enlaces y número de palabras por fuente) y [`docs/CAMBIOS.md`](docs/CAMBIOS.md) (registro de cambios).

## Licencias

- Código: MIT.
- Datos léxicos derivados del [Wikcionario](https://es.wiktionary.org/) bajo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.es); los archivos en `data/` heredan esa licencia.
- Geometría: Natural Earth (dominio público) vía [world-atlas](https://github.com/topojson/world-atlas).
