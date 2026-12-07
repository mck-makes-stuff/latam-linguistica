#!/usr/bin/env python3
"""
Completa data/procesado/wikcionario_revisiones.json con la revisión actual de cada entrada
del Wikcionario que cita el mapa (conceptos publicados) y que aún no tiene revisión anotada.
Las ya anotadas no se tocan. Uso:  python3 scripts/revisiones.py  (después, scripts/bibliografia.py)
"""
import json, pathlib, time, urllib.parse, urllib.request

RAIZ = pathlib.Path(__file__).resolve().parent.parent
API = "https://es.wiktionary.org/w/api.php"
UA = {"User-Agent": "latam-linguistica/0.1 (proyecto educativo; GitHub mck-makes-stuff/latam-linguistica)"}


def main():
    f = RAIZ / "data/procesado/wikcionario_revisiones.json"
    rev = json.loads(f.read_text())
    conceptos = json.loads((RAIZ / "data/procesado/conceptos.json").read_text())["conceptos"]
    citadas = {v["forma"] for c in conceptos if c["publicar"] for v in c["variantes"]
               if v["paises"] and any(e["fuente"] == "Wikcionario" for e in v["evidencia"])}
    faltan = sorted(citadas - set(rev))
    for i in range(0, len(faltan), 50):
        lote = faltan[i:i + 50]
        q = urllib.parse.urlencode({"action": "query", "prop": "revisions", "rvprop": "ids|timestamp", "titles": "|".join(lote),
                                    "redirects": 1, "format": "json", "formatversion": 2})
        with urllib.request.urlopen(urllib.request.Request(f"{API}?{q}", headers=UA), timeout=60) as r:
            d = json.load(r)["query"]
        alias = {x["from"]: x["to"] for k in ("normalized", "redirects") for x in d.get(k, [])}
        paginas = {p["title"]: p for p in d["pages"]}
        for t in lote:
            p = paginas.get(alias.get(alias.get(t, t), alias.get(t, t)), {})
            r0 = (p.get("revisions") or [{}])[0]
            rev[t] = {"titulo": p.get("title", t), "revid": r0.get("revid"), "fecha": r0.get("timestamp"), "falta": "missing" in p}
        time.sleep(2)
    f.write_text(json.dumps(rev, ensure_ascii=False, indent=1))
    print(f"{len(faltan)} revisiones nuevas · {len(rev)} en total")


if __name__ == "__main__":
    main()
