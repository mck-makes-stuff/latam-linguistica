#!/usr/bin/env python3
"""
Incorpora la hoja de palabras validadas por el equipo (data/equipo/hoja_validada.csv)
a data/registro_equipo.json y a data/conceptos_semilla.json.

La hoja tiene una fila por país y una columna por concepto; cada celda es una lista
separada por «;». La última forma de cada celda es la palabra neutra de la columna
(cerveza, amigo…), que no se registra.

- Cada forma pasa a ser variante candidata del concepto (procesar.py la comprueba
  en el Wikcionario para todos los países).
- Cada par país-forma se añade al registro del equipo. Como el registro no es una
  fuente, procesar.py sólo lo usa si la palabra está en una lista web de ese país;
  aquí se busca también el singular («pochoclos» -> «pochoclo») y se anota como «lema».
- Las formas que no aparecen en ninguna lista del país se citan con las obras que el
  equipo consultó para ese país (data/fuentes_equipo.json, campo «fuentes» del registro).
  Si no hay ninguna obra para el país, se escriben en docs/analisis/hoja_sin_fuente.csv.

Uso:  python3 scripts/importar_hoja.py   y después   python3 scripts/procesar.py
"""
import csv, json, pathlib, unicodedata, collections

RAIZ = pathlib.Path(__file__).resolve().parent.parent
HOJA = RAIZ / "data/equipo/hoja_validada.csv"

PAISES = {"argentina": "ARG", "bolivia": "BOL", "puerto rico": "PRI", "chile": "CHL", "colombia": "COL",
          "costa rica": "CRI", "cuba": "CUB", "republica dominicana": "DOM", "ecuador": "ECU",
          "el salvador": "SLV", "guatemala": "GTM", "espana": "ESP", "honduras": "HND", "mexico": "MEX",
          "nicaragua": "NIC", "panama": "PAN", "paraguay": "PRY", "peru": "PER", "uruguay": "URY",
          "venezuela": "VEN"}

# columna de la hoja -> (id del concepto, palabras neutras que no se registran)
COLUMNAS = {
    "cerveza": ("cerveza", {"cerveza"}),
    "amigo": ("amigo", {"amigo"}),
    "dinero": ("dinero", {"dinero"}),
    "guapo": ("guapo", {"guapo"}),
    "feo": ("feo", {"feo"}),
    "comida": ("comida", {"comida"}),
    "nino/ joven": ("nino", {"nino", "joven"}),
    "chulo": ("genial", {"genial"}),
    "trabajo/empleo": ("trabajo", {"trabajo", "empleo"}),
    "autobus": ("autobus", {"autobus"}),
    "fiesta": ("fiesta", {"fiesta"}),
    "platano": ("banana", {"platano"}),
    "palomita": ("palomitas", {"palomitas de maiz"}),
    "estupido": ("estupido", {"tonto", "estupido"}),
}

# Conceptos que la hoja añade y aún no estaban en la semilla
NUEVOS = [
    {"id": "guapo", "concepto": "guapo, atractivo (coloquial)", "corto": "guapo", "campo": "personas",
     "definicion": "Persona de aspecto físico atractivo.",
     "glosas": ["guapo", "atractiv", "hermos", "bello", "bien parecid", "apuest", "buen mozo"]},
    {"id": "feo", "concepto": "feo (coloquial)", "corto": "feo", "campo": "personas",
     "definicion": "Persona o cosa de aspecto poco agradable.",
     "glosas": ["feo", "fea", "fealdad", "desagradable a la vista", "poco agraciad"]},
    {"id": "comida", "concepto": "comida (coloquial)", "corto": "comida", "campo": "comida",
     "definicion": "Lo que se come, en registro coloquial.",
     "glosas": ["comida", "alimento", "comer"]},
    {"id": "estupido", "concepto": "tonto, estúpido (coloquial)", "corto": "tonto", "campo": "valoración",
     "definicion": "Insulto para una persona torpe o de poca inteligencia.",
     "glosas": ["tonto", "estúpido", "bobo", "necio", "idiota", "imbécil", "poca inteligencia", "torpe", "lerdo"]},
]
PUBLICAR = {"banana": "banana"}  # conceptos existentes que la hoja completa y pasan a publicarse (id -> corto)


def norm(s):
    return "".join(c for c in unicodedata.normalize("NFD", s.lower().strip()) if unicodedata.category(c) != "Mn")


def singulares(f):
    out = [f]
    if f.endswith("es") and len(f) > 4:
        out.append(f[:-2])
    if f.endswith("s") and len(f) > 3:
        out.append(f[:-1])
    return out


def main():
    f_sem = RAIZ / "data/conceptos_semilla.json"
    f_reg = RAIZ / "data/registro_equipo.json"
    semilla = json.loads(f_sem.read_text())
    registro = json.loads(f_reg.read_text())
    web = json.loads((RAIZ / "data/procesado/lemas_web.json").read_text())["fuentes"]
    listas = collections.defaultdict(dict)  # país -> lema normalizado -> lema tal cual
    for f in web:
        for l in f["lemas"]:
            listas[f["pais"]].setdefault(norm(l), l)

    conceptos = {c["id"]: c for c in semilla["conceptos"]}
    for n in NUEVOS:
        if n["id"] not in conceptos:
            c = {k: n[k] for k in ("id", "concepto", "campo", "definicion", "glosas")} | {"variantes": [], "publicar": True, "corto": n["corto"]}
            semilla["conceptos"].append(c)
            conceptos[c["id"]] = c
    for i, corto in PUBLICAR.items():
        conceptos[i]["publicar"] = True
        conceptos[i].setdefault("corto", corto)

    obras = json.loads((RAIZ / "data/fuentes_equipo.json").read_text())["fuentes"]
    def obras_de(cid, iso):
        return [o["url"] for o in obras if o["paises"] and iso in o["paises"] and cid in o.get("conceptos", [cid])]

    hay = {(r["concepto"], r["pais"], norm(r["forma"])) for r in registro["registros"]}
    filas = list(csv.reader(HOJA.open(encoding="utf-8-sig")))
    cabecera = [norm(h) for h in filas[0][1:]]
    nuevos, sin_fuente = 0, []
    for fila in filas[1:]:
        iso = PAISES[norm(fila[0])]
        for col, celda in zip(cabecera, fila[1:]):
            cid, neutras = COLUMNAS[col]
            c = conceptos[cid]
            for forma in dict.fromkeys(x.strip().lower() for x in celda.split(";") if x.strip()):
                if norm(forma) in neutras:
                    continue
                cand = singulares(forma)
                semilla_norm = {norm(v): v for v in c["variantes"]}
                forma_reg = next((semilla_norm[norm(x)] for x in cand if norm(x) in semilla_norm), forma)
                if forma_reg not in c["variantes"]:
                    c["variantes"].append(forma_reg)
                lema = next((listas[iso][norm(x)] for x in [forma_reg] + cand if norm(x) in listas[iso]), None)
                if (cid, iso, norm(forma_reg)) in hay:
                    continue
                r = {"concepto": cid, "pais": iso, "forma": forma_reg}
                if lema is None:
                    r["fuentes"] = obras_de(cid, iso)
                    if not r["fuentes"]:
                        sin_fuente.append((cid, iso, forma))
                        continue
                elif norm(lema) != norm(forma_reg):
                    r["lema"] = lema
                registro["registros"].append(r)
                hay.add((cid, iso, norm(forma_reg)))
                nuevos += 1

    f_sem.write_text(json.dumps(semilla, ensure_ascii=False, indent=1) + "\n")
    # Un registro por línea, agrupados por concepto (como lo escribe el equipo a mano)
    grupos = collections.defaultdict(list)
    for r in registro["registros"]:
        grupos[r["concepto"]].append(json.dumps(r, ensure_ascii=False))
    cuerpo = ",\n\n".join(",\n".join("    " + x for x in g) for g in grupos.values())
    f_reg.write_text("{\n  \"_nota\": " + json.dumps(registro["_nota"], ensure_ascii=False)
                     + ",\n  \"registros\": [\n" + cuerpo + "\n  ]\n}\n")
    with (RAIZ / "docs/analisis/hoja_sin_fuente.csv").open("w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["concepto", "pais", "forma"])
        w.writerows(sin_fuente)
    print(f"registros nuevos: {nuevos} · sin ninguna fuente: {len(sin_fuente)} (docs/analisis/hoja_sin_fuente.csv)")


if __name__ == "__main__":
    main()
