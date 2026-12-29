// Diccionario Strong. Datos: rv/<LIBRO>.json (texto con enlaces), str/<G|H><n>.json (fichas), str/i.json (buscador), str/c.json (versículos por capítulo).
// En el texto, {amó|G25} es una palabra enlazada. Las letras sueltas (b, l, k, w, h, q, s, p, d) son partículas hebreas sin número Strong.
(() => {
  const $ = i => document.getElementById(i);
  const E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const mil = n => Number(n).toLocaleString('es');
  const PART = {
    b: ['בְּ', 'be-', 'en, con, por medio de'], l: ['לְ', 'le-', 'a, para, de'], k: ['כְּ', 'ke-', 'como, según'],
    w: ['וְ', 've-', 'y, pero, entonces'], h: ['הַ', 'ha-', 'el, la, los, las; artículo'], q: ['הֲ', 'ha-', 'convierte la frase en pregunta'],
    s: ['שֶׁ', 'she-', 'que, el cual'], p: ['', 'terminación', 'mi, tu, su, me, te, lo; indica de quién o a quién'], d: ['ה', '-ah', 'hacia; indica dirección']
  };
  const INICIO = [['H2617', 'amor fiel, misericordia'], ['H7965', 'paz, todo en su lugar'], ['G5485', 'gracia, favor inmerecido'], ['G25', 'amar buscando el bien'], ['G5368', 'amar con cariño'], ['G4102', 'fe, confianza'],
    ['H7307', 'espíritu, viento, aliento'], ['G3056', 'palabra, el Verbo'], ['H4899', 'ungido, Mesías'], ['H1350', 'redimir, rescatar'], ['G3875', 'Consolador, ayudador'], ['G3341', 'cambio de mente y de rumbo']];
  const LEMA = { H2617: 'חֵסֵד', H7965: 'שָׁלוֹם', G5485: 'χάρις', G25: 'ἀγαπάω', G5368: 'φιλέω', G4102: 'πίστις', H7307: 'רוּחַ', G3056: 'λόγος', H4899: 'מָשִׁיחַ', H1350: 'גָּאַל', G3875: 'παράκλητος', G3341: 'μετάνοια' };
  let api = {}, elegido = null, turno = 0, consulta = '';

  const cache = {};
  const trae = f => cache[f] ??= fetch(f).then(r => { if (!r.ok) throw Error(f); return r.json(); }).catch(e => { delete cache[f]; throw e; });
  const libro = b => trae(`rv/${b}.json`);
  const entrada = async k => +k.slice(1) > (k[0] === 'G' ? 5624 : 8674) ? null : (await trae(`str/${k[0]}${Math.floor(k.slice(1) / 500)}.json`))[k.slice(1)] || null;
  const idioma = k => k[0] === 'G' ? 'lang="grc"' : 'lang="he" dir="rtl"';

  // ---------- texto ----------
  const plano = t => t.replace(/\{([^|}]*)\|[^}]*\}/g, '$1');
  const html = (t, marca) => E(t).replace(/\{([^|}]*)\|([^}]*)\}/g, (m, w, c) => {
    const cs = c.split(','), n = cs.filter(x => x.length > 1).join(' ');
    return `<span class="pz${marca && cs.includes(marca) ? ' hit' : ''}" data-s="${c}"${n ? ` data-n="${n}"` : ''}>${w}</span>`;
  });

  // ---------- partes de una ficha ----------
  // lectura aproximada con letras españolas: chêçêd -> jesed, cháris -> járis
  function lectura(k, t) {
    if (k[0] === 'H') return t.normalize('NFC').replace(/ç/gi, 's').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z -]/g, '').replace(/ow/g, 'o').replace(/uw/g, 'u').replace(/iy/g, 'i').replace(/ey/g, 'ei').replace(/rua?ch$/, 'ruaj').replace(/kh|ch/g, 'j').replace(/ph/g, 'f').replace(/th/g, 't').replace(/q/g, 'k').replace(/w/g, 'v');
    return t.normalize('NFD').replace(/[\u0304\u0306]/g, '').replace(/[\u0302\u0303]/g, '\u0301').normalize('NFC').toLowerCase().replace(/ou/g, 'u').replace(/oú/g, 'ú').replace(/ý/g, 'ú').replace(/y/g, 'u').replace(/ch/g, 'j').replace(/ph/g, 'f');
  }
  const cabeza = (k, o, frase) => `<div class="cab">${frase ? `<p class="fra">«${E(frase)}» traduce:</p>` : ''}<span class="ori" ${idioma(k)}>${E(o.l)}</span><span class="tr">${E(o.t)}<b>${k}</b></span>${o.t ? `<p class="lee">Se lee, más o menos, «${E(lectura(k, o.t))}»</p>` : ''}</div>`;
  function significado(k, o) {
    if (o.d) {
      const i = o.d.search(/[;.]/), a = i < 0 ? o.d : o.d.slice(0, i), b = i < 0 ? '' : o.d.slice(i + 1).trim();
      return `<p class="sig"><b>${E(a)}</b>${b ? '. ' + E(b[0].toUpperCase() + b.slice(1)) : ''}${/[.!?]$/.test(o.d) ? '' : '.'}</p>`;
    }
    const v = (o.r || []).slice(0, 5).map(x => x[0]).join(', '), en = o.e ? `<details class="eng"><summary>Definición original de Strong, en inglés</summary><p lang="en">${E(o.e)}</p></details>` : '';
    return (v ? `<p class="sig"><b>${E(v[0].toUpperCase() + v.slice(1))}.</b> Así la traduce la Reina-Valera 1909.</p>` : o.e ? '' : '<p class="sig">Sin definición en el diccionario.</p>') + en;
  }
  const traducciones = (o, n) => {
    if (!o.r) return '';
    const r = o.r.slice(0, n), max = r[0][1], resto = (o.m || o.r.length) - r.length;
    return `<h3>Cómo la traduce la Reina-Valera 1909</h3><div class="tra">${r.map(x => `<div><span>${E(x[0])}</span><i style="width:${Math.max(2, x[1] / max * 100)}%"></i><span>${mil(x[1])}</span></div>`).join('')}</div>${resto > 0 ? `<p class="small" style="margin-top:8px">Y ${mil(resto)} ${resto === 1 ? 'forma' : 'formas'} más.</p>` : ''}`;
  };
  const parientes = o => o.x ? `<h3>Palabras relacionadas</h3><div class="chi">${o.x.slice(0, 8).map(x => `<a href="#strong-${x[0]}"><span class="ori" ${idioma(x[0])}>${E(x[1])}</span><small>${x[0]}</small></a>`).join('')}</div>` : '';

  // ---------- ficha al tocar una palabra ----------
  async function toca(el, i = 0) {
    const ks = el.dataset.s.split(','), n = ++turno, caja = $('ficC');
    elegido?.classList.remove('sel'); elegido = el; el.classList.add('sel');
    api.ls.set('toco', 1); $('fic').hidden = false; document.body.classList.add('conf');
    if (!caja.innerHTML) caja.innerHTML = '<p>Buscando la palabra…</p>';
    try {
      const os = await Promise.all(ks.map(k => k.length > 1 ? entrada(k) : null));
      if (n !== turno) return;
      const k = ks[i], frase = el.textContent;
      const chips = ks.length > 1 ? `<div class="chi" style="margin:0 56px 12px 0">${ks.map((x, j) => `<button data-i="${j}" aria-pressed="${j === i}"><span class="ori" ${idioma(x.length > 1 ? x : 'H')}>${E(x.length > 1 ? os[j]?.l : PART[x][0] || PART[x][1])}</span>${x.length > 1 ? `<small>${x}</small>` : ''}</button>`).join('')}</div>` : '';
      let c;
      if (k.length === 1) {
        const p = PART[k];
        c = `<div class="cab"><p class="fra">«${E(frase)}» traduce:</p>${p[0] ? `<span class="ori" lang="he" dir="rtl">${p[0]}</span>` : ''}<span class="tr">${p[1]}</span></div><p class="sig"><b>${p[2]}</b></p><p class="small">Partícula hebrea. Va pegada a otra palabra y no tiene número Strong.</p>`;
      } else {
        const o = os[i];
        c = o ? cabeza(k, o, frase) + significado(k, o) + traducciones(o, 5) + `<a class="ira" href="#strong-${k}">${o.n > 1 ? `Ver los ${mil(o.n)} versículos` : 'Ver en el diccionario'}</a>` : `<p class="sig">No hay ficha para ${k}.</p>`;
      }
      caja.innerHTML = chips + c + (el.closest('#lec') ? '<button class="subv" data-vers>Subrayar o anotar el versículo</button>' : ''); $('fic').scrollTop = 0; tapa(el);
    } catch { if (n === turno) { caja.innerHTML = '<p>No se pudo cargar la ficha. Revisa tu conexión.</p><button id="ficR">Reintentar</button>'; $('ficR').onclick = () => toca(el, i); } }
  }
  // que la ficha no tape la palabra en el celular
  function tapa(el) {
    if (innerWidth >= 1000) return;
    const f = $('fic').getBoundingClientRect().top, r = el.getBoundingClientRect();
    if (r.bottom > f - 24) scrollBy({ top: r.bottom - f + 60, behavior: 'smooth' });
  }
  function cierra(foco) {
    turno++; $('fic').hidden = true; $('ficC').innerHTML = ''; document.body.classList.remove('conf');
    const e = elegido; elegido = null; e?.classList.remove('sel');
    if (foco && e?.isConnected) { e.tabIndex = 0; e.focus({ preventScroll: true }); }
  }

  // ---------- buscador ----------
  const norma = s => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/ς/g, 'σ').trim();
  // iguala transliteraciones: chesed = jésed = hesed, shalowm = shalom
  const sonido = s => norma(s.normalize('NFC').replace(/ç/gi, 's')).replace(/[^a-z]/g, '').replace(/chr/g, 'kr').replace(/kh|ch|j/g, 'h').replace(/ph/g, 'f').replace(/th/g, 't').replace(/ow/g, 'o').replace(/uw/g, 'u').replace(/iy|ey/g, m => m[0]).replace(/y/g, 'i').replace(/[qc]/g, 'k').replace(/[vw]/g, 'b').replace(/(.)\1/g, '$1').replace(/h$/, '');
  let lista = null;
  async function indice() {
    if (lista) return lista;
    const x = await trae('str/i.json');
    return lista = x.d.map(l => { const [k, l1, t, g, n, w] = l.split('|'); return { k, l: l1, t, g, n: +n, w: w ? w.split(' ') : [], nl: norma(l1), gs: norma(g).split(/[^a-zñ]+/).filter(Boolean), so: sonido(t) }; });
  }
  function busca(L, q) {
    const m = q.trim().match(/^([gh]?)\s*0*(\d+)$/i);
    if (m) return L.filter(x => x.k.slice(1) === m[2] && (!m[1] || x.k[0] === m[1].toUpperCase()));
    const nq = norma(q); if (!nq) return [];
    if (/[\u0370-\u03ff\u1f00-\u1fff\u0590-\u05ff]/.test(q)) return L.filter(x => x.nl.includes(nq)).sort((a, b) => (b.nl === nq) - (a.nl === nq) || b.nl.startsWith(nq) - a.nl.startsWith(nq) || b.n - a.n);
    const ps = nq.split(/\s+/), so = sonido(q), r = [];
    for (const x of L) {
      let p = 0;
      if (so.length > 2 && x.so === so) p += 130 + Math.log2(x.n + 1) * 20; else if (so.length > 3 && x.so.startsWith(so)) p += 25;
      let todas = true, s = 0;
      for (const w of ps) {
        const g = x.gs.indexOf(w), i = x.w.indexOf(w); let v = 0;
        if (g >= 0) v += g ? 45 : 80;
        if (i >= 0) v += 55 - Math.min(i, 45);
        if (!v && w.length > 3 && (x.gs.some(y => y.startsWith(w)) || x.w.some(y => y.startsWith(w)))) v = 12;
        if (!v) todas = false; s += v;
      }
      if (todas) p += s / ps.length;
      if (p) r.push([p + Math.log2(x.n + 1) * 7, x]);
    }
    return r.sort((a, b) => b[0] - a[0]).map(x => x[1]);
  }
  const fila = x => `<a href="#strong-${x.k}"><span class="ori" ${idioma(x.k)}>${E(x.l)}</span><span><b>${E(x.g || x.t)}</b><small>${E(x.t)}</small></span><em>${x.k}<small>${x.n ? mil(x.n) + ' vers.' : ''}</small></em></a>`;
  async function resultados(q, cuantos = 20) {
    const n = ++turno, D = $('dic'); consulta = q; api.ls?.set('sq', q);
    if (!q.trim()) { inicio(); return; }
    if (!lista) D.innerHTML = '<p>Abriendo el diccionario…</p>';
    try {
      const r = busca(await indice(), q); if (n !== turno) return;
      D.innerHTML = `<h2>${r.length ? `${mil(r.length)} ${r.length === 1 ? 'palabra' : 'palabras'} para «${E(q.trim())}»` : `Nada para «${E(q.trim())}»`}</h2>${r.length ? `<div class="res">${r.slice(0, cuantos).map(fila).join('')}</div>${r.length > cuantos ? '<button id="mas" style="margin-top:16px">Ver más palabras</button>' : ''}` : '<p>Prueba con la palabra en español como sale en la Reina-Valera 1909, con el número (G26, H7965) o como suena (ágape, shalom).</p>'}`;
      if ($('mas')) $('mas').onclick = () => resultados(q, cuantos + 40);
    } catch { if (n === turno) falla(() => resultados(q, cuantos)); }
  }
  function falla(otra) { $('dic').innerHTML = '<p>No se pudo cargar el diccionario. Revisa tu conexión.</p><button id="otra">Reintentar</button>'; $('otra').onclick = otra; }
  function inicio() { $('dic').innerHTML = `<h2>Palabras para empezar</h2><div id="pal">${INICIO.map(x => `<a href="#strong-${x[0]}"><span class="ori" ${idioma(x[0])} style="text-align:left">${LEMA[x[0]]}</span><b>${x[1]}</b> <span class="small">${x[0]}</span></a>`).join('')}</div>`; }

  // ---------- entrada completa con sus versículos ----------
  async function lugares(o) { // índices de versículo -> [libro, capítulo, posición]
    if (!o.v) return [];
    const c = await trae('str/c.json'), out = []; let i = 0;
    const abs = o.v.split(',').map(d => i += parseInt(d, 36)); let j = 0, base = 0;
    for (const b in c) for (let k = 0; k < c[b].length; k++) { const fin = base + c[b][k]; while (j < abs.length && abs[j] < fin) out.push([b, k + 1, abs[j++] - base]); base = fin; }
    return out;
  }
  async function ver(k) {
    cierra(); $('heroD').classList.toggle('mini', !!k); $('q2').value = consulta || api.ls?.get('sq') || '';
    if (!k) { resultados($('q2').value); return; }
    const n = ++turno, D = $('dic'); D.innerHTML = '<p>Abriendo la palabra…</p>';
    try {
      const o = await entrada(k); if (n !== turno) return;
      if (!o) { D.innerHTML = `<h2>${E(k)} no existe</h2><p>Los números del hebreo llegan a H8674 y los del griego a G5624, y algunos quedaron sin usar.</p>`; return; }
      const L = await lugares(o); if (n !== turno) return;
      const por = {}; L.forEach(x => por[x[0]] = (por[x[0]] || 0) + 1);
      D.innerHTML = `<a class="vol" href="#diccionario">‹ Buscar otra palabra</a><div class="ent"><div>${cabeza(k, o)}${significado(k, o)}${traducciones(o, 14)}${parientes(o)}</div><div><h2>${L.length ? `Aparece en ${mil(L.length)} ${L.length === 1 ? 'versículo' : 'versículos'}` : 'No aparece en este texto'}</h2>${L.length > 1 ? `<div class="fil"><label for="fl">Libro</label><select id="fl"><option value="">Todos</option>${Object.keys(por).map(b => `<option value="${b}">${E(api.nombre(b))} (${por[b]})</option>`).join('')}</select></div>` : ''}<div class="vs" id="vs"></div><button id="mv" hidden>Ver más versículos</button></div></div>`;
      let sel = L, hay = 0;
      const mas = async () => {
        const t = sel.slice(hay, hay + 15), s = sel; $('mv').disabled = true;
        try {
          const bs = await Promise.all(t.map(x => libro(x[0]))); if (n !== turno || s !== sel) return;
          $('vs').insertAdjacentHTML('beforeend', t.map((x, i) => { const v = bs[i][x[1]][x[2]]; return `<article><a href="#leer-${x[0]}-${x[1]}-${v[0]}">${E(api.nombre(x[0]))} ${x[1]}:${v[0]}</a><p>${html(v[1], k)}</p></article>`; }).join(''));
          hay += t.length; $('mv').textContent = 'Ver más versículos'; $('mv').hidden = hay >= sel.length;
        } catch { if (n === turno) { $('mv').hidden = false; $('mv').textContent = 'No se pudieron cargar. Reintentar'; } }
        if (n === turno) $('mv').disabled = false;
      };
      $('mv').onclick = mas;
      if ($('fl')) $('fl').onchange = e => { sel = e.target.value ? L.filter(x => x[0] === e.target.value) : L.slice(); hay = 0; $('vs').innerHTML = ''; mas(); };
      if (L.length) mas();
    } catch { if (n === turno) falla(() => ver(k)); }
  }
  function ini(a) {
    api = a;
    document.addEventListener('click', e => {
      const w = e.target.closest('.pz');
      if (w && w.dataset.s && !getSelection().toString()) toca(w);
    });
    $('ficC').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b && elegido) toca(elegido, +b.dataset.i); else if (e.target.closest('[data-vers]') && elegido) { const p = elegido.closest('p'); cierra(); api.vers(p); } });
    $('ficX').onclick = () => cierra(true);
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && !$('fic').hidden) return cierra(true);
      const w = e.target.closest?.('#lec .pz'); if (!w) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toca(w); }
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
      const T = [...document.querySelectorAll('#lec .pz')], s = T[T.indexOf(w) + d]; if (s) { e.preventDefault(); w.tabIndex = -1; s.tabIndex = 0; s.focus(); }
    });
    $('nums').checked = !!a.ls.get('nums'); $('lec').classList.toggle('num', $('nums').checked);
    $('nums').onchange = e => { a.ls.set('nums', e.target.checked); $('lec').classList.toggle('num', e.target.checked); };
    $('fb').onsubmit = e => { e.preventDefault(); const q = $('q2').value; if (location.hash === '#diccionario') resultados(q); else { consulta = q; a.ls.set('sq', q); location.hash = 'diccionario'; } };
    let tm; $('q2').oninput = () => { clearTimeout(tm); if (location.hash === '#diccionario') tm = setTimeout(() => resultados($('q2').value), 260); };
  }
  // abre el diccionario con una búsqueda hecha en otra pantalla
  function pregunta(q) { consulta = q; api.ls.set('sq', q); location.hash = 'diccionario'; }
  window.Strong = { ini, pregunta, libro, html, plano, ver, cierra, busca, indice, lectura };
})();
