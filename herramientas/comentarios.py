"""Convierte comentarios/LIBRO.txt en com/LIBRO.json.
Formato: '#capítulo título', 'versículos|comentario', '?pregunta'.
Además suma padres/LIBRO.txt: 'autor|versículos|resumen|obra|enlace' (resúmenes de autores antiguos).
Uso: comentarios.py carpeta_txt carpeta_salida"""
import json, pathlib, re, sys
CAP = dict(p.split(":") for p in "GEN:50 EXO:40 LEV:27 NUM:36 DEU:34 JOS:24 JDG:21 RUT:4 1SA:31 2SA:24 1KI:22 2KI:25 1CH:29 2CH:36 EZR:10 NEH:13 EST:10 JOB:42 PSA:150 PRO:31 ECC:12 SNG:8 ISA:66 JER:52 LAM:5 EZK:48 DAN:12 HOS:14 JOL:3 AMO:9 OBA:1 JON:4 MIC:7 NAM:3 HAB:3 ZEP:3 HAG:2 ZEC:14 MAL:4 MAT:28 MRK:16 LUK:24 JHN:21 ACT:28 ROM:16 1CO:16 2CO:13 GAL:6 EPH:6 PHP:4 COL:4 1TH:5 2TH:3 1TI:6 2TI:4 TIT:3 PHM:1 HEB:13 JAS:5 1PE:5 2PE:3 1JN:5 2JN:1 3JN:1 JUD:1 REV:22".split())
ent, sal = map(pathlib.Path, sys.argv[1:3]); sal.mkdir(parents=True, exist_ok=True); n = 0
for f in sorted(ent.glob("*.txt")):
    o, c = {}, None
    for i, l in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
        if not l.strip(): continue
        if l[0] == "#":
            k, t = re.match(r"#(\d+) (.+)", l).groups(); assert k not in o, (f.name, i)
            c = o[k] = {"t": t, "c": [], "q": []}
        elif l[0] == "?" : c["q"].append(l[1:].strip())
        else:
            v, t = l.split("|", 1); assert re.fullmatch(r"\d+(-\d+)?", v), (f.name, i, l[:40]); c["c"].append([v, t.strip()])
    falta = [k for k in range(1, int(CAP[f.stem]) + 1) if str(k) not in o]
    assert len(o) + len(falta) == int(CAP[f.stem]), f.name
    assert all(x["c"] and x["q"] for x in o.values()), f.name
    r = ent.parent / "padres" / f.name; c = None
    for l in r.read_text(encoding="utf-8").splitlines() if r.exists() else []:
        if l[0] == "#": c = o[l[1:]].setdefault("p", {}); continue
        a, v, t, obra, url = l.split("|"); assert url.startswith("https://") and a not in c, (f.name, l[:40])
        c[a] = [t, obra, url, v]
    (sal / (f.stem + ".json")).write_text(json.dumps(o, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    n += len(o); print(f.stem, len(o), "capítulos", "faltan " + str(falta) if falta else "completo")
print(n, "de 1189 capítulos")
