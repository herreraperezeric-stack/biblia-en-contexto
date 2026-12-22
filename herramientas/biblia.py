"""Convierte el archivo VPL de ebible.org en biblia.json. Uso: biblia.py entrada.zip salida.json"""
import io, json, re, sys, zipfile
LIBROS = "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV".split()
LINEA = re.compile(r"^\s*(\w{3})\s+(\d+):(\d+)\s+(.+?)\s*$", re.M)
z = zipfile.ZipFile(sys.argv[1])
mejor = max((LINEA.findall(z.read(n).decode("utf-8-sig", "replace")) for n in z.namelist() if n.lower().endswith(".txt")), key=len)
orden = list(dict.fromkeys(m[0].upper() for m in mejor))
if len(orden) != 66 or len(mejor) < 31000:
    sys.exit(f"Biblia incompleta: {len(orden)} libros, {len(mejor)} versículos")
sal = {}
for b, c, v, t in mejor:
    t = re.sub(r"\s+", " ", re.sub(r"[¶\[\]]", "", t)).strip()
    sal.setdefault(LIBROS[orden.index(b.upper())], {}).setdefault(c, []).append([v, t])
json.dump(sal, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(orden), "libros,", len(mejor), "versículos")
for b, c, v in (("GEN", "1", 0), ("SNG", "1", 0), ("JHN", "3", 15), ("JAS", "1", 0), ("REV", "22", -1)):
    print(b, c, sal[b][c][v])
