"""Crea la versión de Android a partir de web/index.html y de comentarios/."""
import pathlib, subprocess, sys
R = pathlib.Path(__file__).resolve().parent.parent; A = R / "app/src/main/assets"
h = (R / "web/index.html").read_text(encoding="utf-8")
def r(a, b):
    global h
    assert h.count(a) == 1, (h.count(a), a[:60]); h = h.replace(a, b)
r("</head>", "<style>#load,#s5,#bc,#btodos,#bpara,#ps,#autores button,header label,[data-go=s5]{display:none!important}#autores article:not(:has(p)){display:none}</style>\n</head>")
r("lee().then(b=>{if(b){biblia=b;if(pos)pintaTexto()}}).catch(()=>{});", "fetch('biblia.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(b=>{biblia=b;if(pos)pintaTexto()}).catch(()=>{});")
r("<p>${E(x?.[1])}</p></article>`).join(''):'';$('bc').hidden", "<p>${E(x?.[1])}</p></article>`).join(''):'<p>Todavía no hay comentarios incluidos para este capítulo.</p>';$('bc').hidden")
r("$('autores').innerHTML=[0,1].map(g=>", "$('autores').innerHTML=!Object.keys(V).length?'<p>Todavía no hay resúmenes de autores para este capítulo.</p>':[0,1].filter(g=>AUT.some(a=>a[3]===g&&V[a[0]])).map(g=>")
r("let lang=ls.get('lang')||'es'", "let lang='es'")
(A / "index.html").write_text(h, encoding="utf-8")
subprocess.run([sys.executable, str(R / "herramientas/comentarios.py"), str(R / "comentarios"), str(A / "com")], check=True)
