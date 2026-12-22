"""Convierte el archivo USFX de ebible.org en biblia.json. Uso: biblia.py entrada_usfx.zip salida.json [vpl.zip]"""
import html, json, re, sys, zipfile
LIBROS = "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV".split()
def limpia(t):
    t = re.sub(r"<(f|x|s|h|id|toc|rem|cl|cp)\b[^>]*(?<!/)>.*?</\1>", "", t, flags=re.S)
    t = re.sub(r"</?(p|q|b|l|tr|tc|table|milestone|d|r)\b[^>]*>", " ", t)
    t = re.sub(r"([¿¡(])\s+", r"\1", html.unescape(re.sub(r"<[^>]+>", "", t)))
    return re.sub(r"\s+([,.;:?!)])", r"\1", re.sub(r"\s+", " ", re.sub(r"[¶\[\]]", "", t))).strip()
z = zipfile.ZipFile(sys.argv[1])
x = max((z.read(n).decode("utf-8-sig", "replace") for n in z.namelist() if n.lower().endswith(".xml")), key=len)
sal = {}
for B in re.split(r"<book\b", x)[1:]:
    b = re.match(r'[^>]*\bid="(\w{3})"', B)
    if not b or b[1] not in LIBROS: continue
    for C in re.split(r"<c\b", B)[1:]:
        c = re.match(r'[^>]*\bid="(\d+)"', C)
        for V in re.split(r"<v\b", C)[1:]:
            m = re.match(r'[^>]*\bid="([\d-]+)"[^>]*>(.*)', V, re.S)
            t = limpia(re.split(r"<ve\b", m[2])[0])
            if t: sal.setdefault(b[1], {}).setdefault(c[1], []).append([m[1], t])
sal = {b: sal[b] for b in LIBROS if b in sal}
n = sum(len(v) for c in sal.values() for v in c.values()); nc = sum(len(c) for c in sal.values())
if len(sal) != 66 or nc != 1189 or n < 31000: sys.exit(f"Biblia incompleta: {len(sal)} libros, {nc} capítulos, {n} versículos")
json.dump(sal, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(sal), "libros,", nc, "capítulos,", n, "versículos")
# Avisos: marcas sobrantes, saltos de numeración y diferencias con el VPL
for b, cs in sal.items():
    for c, vs in cs.items():
        ids = [int(v[0].split("-")[0]) for v in vs]
        if ids != list(range(1, len(ids) + 1)): print("AVISO numeración", b, c, ids[:3], "...", ids[-3:], len(ids))
        for v, t in vs:
            if re.search(r"\b[1-3A-Z]{3} \d+:\d+|[<>{}\\]", t): print("AVISO marca", b, c, v, t[:90])
if len(sys.argv) > 3:
    z = zipfile.ZipFile(sys.argv[3]); y = max((z.read(n).decode("utf-8-sig", "replace") for n in z.namelist() if n.lower().endswith(".txt")), key=len)
    for l in y.splitlines():
        if re.match(r"\s*\w{3}\s+\d+:\d+\s+.*\b[1-3A-Z]{3} \d+:\d+", l): print("VPL desplazado", l.strip()[:70])
for r in (("JOB", "38", -1), ("JOB", "39", 0), ("JOB", "39", -1), ("JOB", "40", 0), ("JOB", "41", 0), ("PSA", "3", 0), ("JHN", "3", 15), ("REV", "22", -1)): print("MUESTRA", *r[:2], sal[r[0]][r[1]][r[2]])
