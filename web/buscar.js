// Buscador de toda la Biblia, en la versión que se está leyendo. El texto se trae solo al buscar por primera vez:
// la 1909 de rv/t.json y las demás de lo ya descargado en el dispositivo.
(() => {
  const $ = i => document.getElementById(i);
  const E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const mil = n => Number(n).toLocaleString('es');
  const TIL = { á: 'a', à: 'a', ä: 'a', â: 'a', é: 'e', è: 'e', ë: 'e', ê: 'e', í: 'i', ì: 'i', ï: 'i', î: 'i', ó: 'o', ò: 'o', ö: 'o', ô: 'o', ú: 'u', ù: 'u', ü: 'u', û: 'u' };
  // quita tildes sin cambiar el largo, para poder resaltar en el texto original
  const norma = s => s.toLowerCase().replace(/[áàäâéèëêíìïîóòöôúùüû]/g, x => TIL[x]);
  const PAL = /[a-zñ0-9]+(?:-[a-zñ]+)*/g;
  // iguala la ortografía de 1909 con la actual: Jerusalem = Jerusalén, Ephraim = Efraín, Ezechías = Ezequías
  const pliega = w => w.replace(/-/g, '').replace(/th/g, 't').replace(/ph/g, 'f').replace(/ch(?=[ei])/g, 'qu').replace(/ch/g, 'c').replace(/ms/g, 'ns').replace(/m$/, 'n').replace(/([gpstmn])\1/g, '$1');
  const EQ = { belen: 'bethlehem', ageo: 'haggeo', betsabe: 'bathsheba', santiago: 'jacobo', isabel: 'elisabet', yave: 'jehova', yahve: 'jehova', jehova: 'yave' };
  const IDEAS = ['no temas', 'pan de vida', 'buen pastor', 'paz', 'perdón', 'Espíritu Santo', 'esperanza', 'temor de Jehová'];
  const NT = 39; // el Nuevo Testamento empieza en el libro 40
  let api = {}, ind = null, turno = 0, ult = null, yS = 0;

  async function indice(id) {
    if (ind?.id === id) return ind;
    let B;
    if (id === 'RV') { const r = await fetch('rv/t.json'); if (!r.ok) throw Error('red'); B = await r.json(); } else B = await Versiones.todo(id);
    if (!B) throw Error('falta');
    await new Promise(r => setTimeout(r, 20));
    const V = [], W = new Map(), forma = new Map(), F = new Map(), orden = api.orden();
    for (const b of orden) (B[b] || []).forEach((c, k) => c.forEach(x => {
      const t = x[1].normalize('NFC'), n = norma(t), i = V.length; V.push([b, k + 1, x[0], t, n]);
      for (const m of n.matchAll(PAL)) {
        const w = m[0], l = W.get(w), f = forma.get(w);
        if (!l) W.set(w, [i]); else if (l[l.length - 1] !== i) l.push(i);
        if (!f || (f[0] !== f[0].toLowerCase() && t[m.index] === t[m.index].toLowerCase())) forma.set(w, t.substr(m.index, w.length));
      }
    }));
    for (const w of W.keys()) { const p = pliega(w); F.has(p) ? F.get(p).push(w) : F.set(p, [w]); }
    return ind = { id, V, W, F, forma, orden };
  }
  const formas = (I, w) => { const a = I.F.get(pliega(w)) || []; return a.length || !EQ[w] ? a : I.F.get(pliega(EQ[w])) || []; };
  const une = ls => ls.length === 1 ? ls[0] : [...new Set(ls.flat())].sort((a, b) => a - b);

  function busca(I, q) {
    const exacta = /^\s*[«"“].+[»"”]\s*$/.test(q), ps = norma(q.normalize('NFC')).match(PAL) || [];
    if (!ps.length) return null;
    const S = ps.map(w => new Set(formas(I, w))), faltan = ps.filter((w, i) => !S[i].size);
    let r = [], fr = 0;
    if (!faltan.length) {
      const L = S.map(s => une([...s].map(w => I.W.get(w)))).sort((a, b) => a.length - b.length);
      r = L.slice(1).reduce((a, l) => { const s = new Set(l); return a.filter(i => s.has(i)); }, L[0]);
      if (ps.length > 1) { const si = r.filter(i => frase(I.V[i][4], S)), no = exacta ? [] : r.filter(i => !si.includes(i)); fr = si.length; r = [...si, ...no]; }
    }
    return { q, ps, S, faltan, r, fr };
  }
  function frase(n, S) {
    const T = [...n.matchAll(PAL)];
    for (let i = 0; i + S.length <= T.length; i++) if (S.every((s, j) => s.has(T[i + j][0]))) return [T[i].index, T[i + S.length - 1].index + T[i + S.length - 1][0].length];
    return null;
  }
  function marca([, , , t, n], x) {
    const f = x.ps.length > 1 && frase(n, x.S), largas = x.ps.some(w => w.length > 3), z = f ? [f] : [];
    if (!f) for (const m of n.matchAll(PAL)) if (x.S.some((s, i) => s.has(m[0]) && (x.ps.length === 1 || !largas || x.ps[i].length > 3))) z.push([m.index, m.index + m[0].length]);
    let o = '', p = 0; for (const [a, b] of z) { o += E(t.slice(p, a)) + '<mark>' + E(t.slice(a, b)) + '</mark>'; p = b; } return o + E(t.slice(p));
  }
  // otras palabras de la misma familia: perdón -> perdona, perdonado
  function parecidas(I, x) {
    const w = x.ps[0]; if (x.ps.length > 1 || w.length < 4) return [];
    const r = w.replace(/(?:ar|er|ir|os|as|es|o|a|e)$/, ''), raiz = r.length > 4 ? r : w, ya = x.S[0];
    return [...I.W].filter(([k]) => k.startsWith(raiz) && !ya.has(k) && k.length < raiz.length + 6).sort((a, b) => b[1].length - a[1].length).slice(0, 8).map(([k, l]) => [I.forma.get(k), l.length]);
  }
  function dist(a, b, tope) {
    let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const c = [i]; let m = i; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); m = Math.min(m, c[j]); } if (m > tope) return 9; p = c; }
    return p[b.length];
  }
  function cercanas(I, w) {
    const t = w.length < 5 ? 1 : 2;
    return [...I.W].filter(([k]) => Math.abs(k.length - w.length) <= t).map(([k, l]) => [k, l.length, dist(w, k, t)]).filter(x => x[2] <= t).sort((a, b) => a[2] - b[2] || b[1] - a[1]).slice(0, 5).map(x => [I.forma.get(x[0]), x[1]]);
  }

  // ---------- pantalla ----------
  const fichas = (L, h) => L.length ? `<h3>${h}</h3><div class="chi">${L.map(x => `<button data-q="${E(x[0])}">${E(x[0])}${x[1] ? ` <small>${mil(x[1])}</small>` : ''}</button>`).join('')}</div>` : '';
  const version = () => `<p class="enq">En la ${E(Versiones.nombre())}. <button data-ver>Cambiar</button></p>`;
  function portada() {
    ult = null; $('heroS').classList.remove('mini');
    const R = api.ls.get('busqs') || [];
    $('bus').innerHTML = version() + fichas(R.map(x => [x]), 'Tus últimas búsquedas') + fichas(IDEAS.map(x => [x]), 'Para empezar');
  }
  async function corre(q) {
    q = q.trim(); const n = ++turno; api.ls.set('busq', q); if (!q) return portada();
    const id = Versiones.actual(); $('heroS').classList.add('mini');
    if (ind?.id !== id) $('bus').innerHTML = '<h2>Abriendo la Biblia…</h2><p>La primera búsqueda tarda un poco más.</p>';
    try {
      const I = await indice(id); if (n !== turno) return;
      const x = busca(I, q); if (!x) return portada();
      ult = { ...x, id, t: 0, b: '', hay: 30 }; if (x.r.length) api.ls.set('busqs', [q, ...(api.ls.get('busqs') || []).filter(y => norma(y) !== norma(q))].slice(0, 6));
      pinta();
    } catch (e) {
      if (n !== turno) return;
      if (e.message === 'falta') { api.ls.set('ver', 'RV'); Versiones.etiqueta(); return corre(q); }
      $('bus').innerHTML = '<h2>No se pudo buscar</h2><p>Revisa tu conexión e inténtalo otra vez.</p><button data-otra>Reintentar</button>';
    }
  }
  function pinta() {
    const I = ind, x = ult, cita = api.cita(x.q), ir = cita ? `<a class="ira" href="#leer-${cita[0]}">Ir a ${E(cita[1])}</a>` : '';
    if (!x.r.length) {
      const w = x.faltan[0], cer = w ? cercanas(I, w) : [];
      $('bus').innerHTML = `<h2 role="status">Nada para «${E(x.q)}»</h2>${version()}${ir}` + (cita ? '' : w ? `<p>La palabra «${E(w)}» no aparece en esta versión.${x.id === 'RV' && !cer.length ? ' La 1909 usa palabras antiguas; en una versión actual puede salir.' : ''}</p>${fichas(cer, '¿Buscabas alguna de estas?')}` : `<p>Ningún versículo tiene todas esas palabras. Prueba con menos.</p>${fichas(x.ps.filter(p => p.length > 3).map(p => [p, une([...x.S[x.ps.indexOf(p)]].map(k => I.W.get(k))).length]), 'Por separado')}`);
      return;
    }
    const lib = i => I.orden.indexOf(I.V[i][0]), por = {}, cu = [x.r.length, 0, 0]; x.r.forEach(i => { const b = I.V[i][0]; por[b] = (por[b] || 0) + 1; cu[lib(i) < NT ? 1 : 2]++; });
    const L = x.r.filter(i => x.b ? I.V[i][0] === x.b : !x.t || (lib(i) < NT ? 1 : 2) === x.t);
    x.L = L;
    $('bus').innerHTML = `<h2 role="status">${mil(x.r.length)} ${x.r.length === 1 ? 'versículo' : 'versículos'} con «${E(x.q.replace(/^\s*[«"“]|[»"”]\s*$/g, ''))}»</h2>${version()}${ir}
      ${x.fr && x.fr < x.r.length ? `<p class="small">${x.fr === 1 ? 'Uno trae la frase tal cual y sale primero.' : `${mil(x.fr)} traen la frase tal cual y salen primero.`}</p>` : ''}
      ${x.r.length > 1 ? `<div class="fil"><div class="seg">${['Todo', 'Antiguo', 'Nuevo'].map((t, i) => `<button data-t="${i}" aria-pressed="${!x.b && x.t === i}"${cu[i] ? '' : ' disabled'}>${t} <small>${mil(cu[i])}</small></button>`).join('')}</div><select id="busL" aria-label="Libro"><option value="">Todos los libros</option>${I.orden.filter(b => por[b]).map(b => `<option value="${b}"${x.b === b ? ' selected' : ''}>${E(api.nombre(b))} (${por[b]})</option>`).join('')}</select></div>` : ''}
      <div id="busR">${L.slice(0, x.hay).map(fila).join('')}</div><button id="busM"${L.length > x.hay ? '' : ' hidden'}>Ver más versículos</button>
      ${fichas(parecidas(I, x), 'Palabras que empiezan igual')}${x.ps.length === 1 ? `<p class="dst"><button data-dic="${E(x.q)}">Ver «${E(x.q)}» en el diccionario Strong</button></p>` : ''}`;
  }
  const fila = i => { const v = ind.V[i]; return `<a class="rs" href="#leer-${v[0]}-${v[1]}-${parseInt(v[2])}"><b>${E(api.nombre(v[0]))} ${v[1]}:${v[2]}</b><span>${marca(v, ult)}</span></a>`; };

  function ver() {
    const q = api.ls.get('busq') || ''; $('q3').value = q;
    if (q && ult && ult.q === q.trim() && ult.id === Versiones.actual() && ind) { $('heroS').classList.add('mini'); pinta(); const y = yS; yS = 0; if (y) requestAnimationFrame(() => scrollTo(0, y)); } else { yS = 0; corre(q); }
    if (!q && matchMedia('(pointer:fine)').matches) $('q3').focus({ preventScroll: true });
  }
  function ini(a) {
    api = a; let tm;
    $('fs').onsubmit = e => { e.preventDefault(); clearTimeout(tm); corre($('q3').value); if (matchMedia('(pointer:coarse)').matches) $('q3').blur(); scrollTo(0, 0); };
    // al borrar la casilla vuelve la portada; con el texto ya abierto, busca mientras se escribe
    $('q3').oninput = () => { clearTimeout(tm); const q = $('q3').value; if (!q.trim()) corre(''); else if (ind?.id === Versiones.actual() && q.trim().length > 2) tm = setTimeout(() => corre(q), 350); };
    $('bus').onclick = e => {
      if (e.target.closest('.rs')) { yS = scrollY; return; }
      const b = e.target.closest('button'), d = b?.dataset; if (!b) return;
      if (d.q) { $('q3').value = d.q; corre(d.q); scrollTo(0, 0); } else if (d.t) { ult.t = +d.t; ult.b = ''; ult.hay = 30; pinta(); } else if ('ver' in d) Versiones.abre(); else if ('otra' in d) corre($('q3').value); else if (d.dic) Strong.pregunta(d.dic);
      else if (b.id === 'busM') { const h = ult.hay; ult.hay += 40; $('busR').insertAdjacentHTML('beforeend', ult.L.slice(h, ult.hay).map(fila).join('')); b.hidden = ult.L.length <= ult.hay; $('busR').children[h]?.focus({ preventScroll: true }); }
    };
    $('bus').onchange = e => { if (e.target.id === 'busL') { ult.b = e.target.value; ult.t = 0; ult.hay = 30; pinta(); $('busL').focus(); } };
  }
  window.Buscar = { ini, ver, con: q => { api.ls.set('busq', q); ult = null; location.hash = 'buscar'; }, otra: () => corre($('q3').value), prueba: async (id, q) => { const I = await indice(id), x = busca(I, q); return x && { n: x.r.length, fr: x.fr, v: x.r.slice(0, 5).map(i => I.V[i].slice(0, 3).join(' ')), pa: parecidas(I, x), ce: x.faltan.length ? cercanas(I, x.faltan[0]) : [] }; } };
})();
