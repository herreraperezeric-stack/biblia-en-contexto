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
    for l in f.read_text(encoding="utf-8").splitlines():
        if l.startswith("#"): cap = l[1:].split(" ")[0]
        for q in re.findall(r"«([^»]+)»", l):
            for p in q.split("…"):
                t = lim(p)
                if len(t.split()) < 4: continue
                tot += 1
                if " " + t + " " in caps.get((f.stem, cap), "") : continue
                mal += 1; print("CITA", f.stem, cap, "OTRO" if " " + t + " " in todo else "NO", "|", p.strip())
print("CITAS revisadas", tot, "dudosas", mal)
