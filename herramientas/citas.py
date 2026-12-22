"""Avisa de las citas «...» de los comentarios que no aparecen en la Biblia incluida.
Uso: citas.py biblia.json comentarios/"""
import json, pathlib, re, sys, unicodedata
def lim(s):
    s = unicodedata.normalize("NFD", s.lower()); s = "".join(c for c in s if not unicodedata.combining(c))
    return " ".join(re.findall(r"\w+", s))
B = json.load(open(sys.argv[1], encoding="utf-8"))
caps = {(b, c): " " + lim(" ".join(v[1] for v in vs)) + " " for b, cs in B.items() for c, vs in cs.items()}
todo = " | ".join(caps.values()); mal = tot = 0
for f in sorted(pathlib.Path(sys.argv[2]).glob("*.txt")):
    cap = None
    uso = {}
    for l in f.read_text(encoding="utf-8").splitlines():
        if l.startswith("#"): cap = l[1:].split(" ")[0]
        m = re.match(r"(\d+)(?:-(\d+))?\|", l)
        if m:
            fin = int(m[2] or m[1]); ult = int(re.findall(r"\d+", B[f.stem][cap][-1][0])[-1]); uso[cap] = max(uso.get(cap, 0), fin)
            if fin > ult: print("CITAS RANGO", f.stem, cap, "termina en", ult, "y se cita", fin)
        for q in re.findall(r"«([^»]+)»", l):
            for p in q.split("…"):
                t = lim(p)
                if len(t.split()) < 4: continue
                tot += 1
                if " " + t + " " in caps.get((f.stem, cap), "") : continue
                mal += 1; otro = " " + t + " " in todo; print("CITA", f.stem, cap, "OTRO" if otro else "NO", "|", p.strip())
                w = set(t.split()); cand = [(len(w & set(lim(v[1]).split())), v) for v in B.get(f.stem, {}).get(cap, [])]
                if otro: print("CITA   en", [k for k, x in caps.items() if " " + t + " " in x][:3])
                if cand and not otro: n, v = max(cand, key=lambda x: x[0]); print("CITA   ->", v[0], v[1])
    for c, u in uso.items():
        ult = int(re.findall(r"\d+", B[f.stem][c][-1][0])[-1])
        if u < ult: print("CITAS CORTO", f.stem, c, "termina en", ult, "y los comentarios en", u)
for k in ("38", "39", "40", "41"): print("CITAS JOB", k, len(B["JOB"][k]), B["JOB"][k][0], B["JOB"][k][-1])
print("CITAS revisadas", tot, "dudosas", mal)
