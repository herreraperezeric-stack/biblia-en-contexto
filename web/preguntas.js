// Preguntas de cada capítulo. La lista viene con el capítulo; las respuestas están en res/<LIBRO>-<cap>.json,
// se descargan al tocar la primera y quedan guardadas en el dispositivo. La persona también puede escribir su pregunta:
// responde.js busca la respuesta entre todo lo que trae la app, sin IA ni cuenta.
(() => {
  const $ = i => document.getElementById(i);
  const E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const SV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  const ABRE = SV + '<path d="M6 9.500L12 15.500L18 9.500"/></svg>', BAJA = SV + '<path d="M12 4V14.500M7.500 10.500L12 15L16.500 10.500M5 19.500H19"/></svg>';
  let api = {}, L = [], H = [], ultima = '', X = null, lugar = null, pv = 0, abiertas = {}, NOM = null, REF = null;
  const mem = {}; // "GEN-3" -> {v, r:[[párrafos]…]}

  // ---------- respuestas guardadas en el dispositivo ----------
  let base = null;
  const abreBase = () => base ??= new Promise((s, n) => { const q = indexedDB.open('bc-respuestas', 1); q.onupgradeneeded = () => q.result.createObjectStore('s'); q.onsuccess = () => s(q.result); q.onerror = q.onblocked = () => n(q.error || Error('bloqueada')); }).catch(e => { base = null; throw e; });
  const pide = r => new Promise((s, n) => { r.onsuccess = () => s(r.result); r.onerror = () => n(r.error); });
  async function guardada(k, v) {
    if (mem[k]?.v === v) return mem[k].r;
    try { const x = await pide((await abreBase()).transaction('s').objectStore('s').get(k)); if (x?.v === v) { mem[k] = x; return x.r; } } catch { /* sin almacén */ }
    return null;
  }
  async function respuestas(k, v) {
    const g = await guardada(k, v); if (g) return g;
    const f = await api.trae(`res/${k}.json`);
    const x = mem[k] = { v, r: await f.json() };
    try { (await abreBase()).transaction('s', 'readwrite').objectStore('s').put(x, k); } catch { /* se queda en memoria */ }
    return x.r;
  }

  // ---------- texto de una respuesta: palabras con Strong y citas que se tocan ----------
  function rico(t, b) {
    if (!REF) { NOM = { ...Object.fromEntries(api.LB.map(l => [l[1], l[0]])), Salmo: 'PSA' }; REF = new RegExp(`(?:(${Object.keys(NOM).sort((a, z) => z.length - a.length).join('|')}) (\\d{1,3})(?::(\\d{1,3})(?:-(\\d{1,3}))?)?|\\b(\\d{1,3}):(\\d{1,3})(?:-(\\d{1,3}))?)(?![\\d:])`, 'g'); }
    return E(t).replace(REF, (m, n, c, v, z, c2, v2, z2) => { const l = api.LB.find(x => x[0] === (n ? NOM[n] : b)), cc = +(c || c2); return l && cc && cc <= l[2] ? `<a class="ci" href="#leer-${l[0]}-${cc}${v || v2 ? '-' + (v || v2) : ''}" data-ci="${l[0]}|${cc}|${v || v2 || ''}|${z || z2 || ''}">${m}</a>` : m; })
      .replace(/\{([^|}]*)\|([^}]*)\}/g, '<button class="pz" data-s="$2">$1</button>');
  }
  const parrafos = (P, b) => P.map(p => { const d = p.startsWith('Se discute: '); return `<p${d ? ' class="dis"' : ''}>${d ? '<b>Se discute.</b> ' + rico(p[12].toUpperCase() + p.slice(13), b) : rico(p, b)}</p>`; }).join('');

  // ---------- lista ----------
  const rango = r => !r ? 'Todo el capítulo' : /-/.test(r) ? `Versículos ${r.replace('-', ' al ')}` : `Versículo ${r}`;
  const clave = () => lugar.join('-');
  const tarjeta = (id, et, q, icono) => { const a = !!abiertas[clave()]?.has(id); return `<article class="pr"><button data-p="${id}" aria-expanded="${a}"><span><small>${E(et)}</small>${E(q)}</span><i>${icono}</i></button><div class="pa"${a ? '' : ' hidden'}></div></article>`; };
  function pinta(b, c, x) {
    const antes = lugar && clave(); lugar = [b, c]; pv = x.pv || 0; if (antes !== clave()) { $('fqT').value = ''; ultima = ''; H = []; $('mias').innerHTML = ''; }
    // los capítulos que aún no tienen preguntas propias muestran su comentario en forma de pregunta
    L = [...(x.pr || []).map((p, i) => ({ r: p[0], q: p[1], k: i })), ...(x.pr && !x.pm ? [] : x.c.map(p => ({ r: p[0], q: /-/.test(p[0]) ? `¿Qué dicen los versículos ${p[0].replace('-', ' al ')}?` : `¿Qué dice el versículo ${p[0]}?`, a: [p[1]] })))];
    const k = clave();
    $('cc').innerHTML = L.map((p, i) => tarjeta(String(i), rango(p.r), p.q, p.a || mem[k]?.v === pv ? ABRE : BAJA)).join('');
    pintaAntes();
    $('cc').querySelectorAll('[aria-expanded=true]').forEach(llena);
    if (L[0]?.k === 0 && mem[k]?.v !== pv) guardada(k, pv).then(g => { if (g && lugar && clave() === k) $('cc').querySelectorAll('.pr i').forEach(i => i.innerHTML = ABRE); });
  }
  // preguntas que ya escribió, para repetirlas con un toque
  function pintaAntes() { const P = (api.ls.get('preguntas') || []).slice(0, 6); $('fqA').innerHTML = P.length ? `<p class="small">Tus preguntas anteriores</p><div class="chi">${P.map(q => `<button type="button" data-otra="${E(q)}">${E(q)}</button>`).join('')}<button type="button" data-olvida>Borrar</button></div>` : ''; }
  async function llena(btn) {
    const id = btn.dataset.p, k = clave(), caja = btn.nextElementSibling, b = lugar[0]; let P;
    const h = id[0] === 'h' ? H[+id.slice(1)] : null, p = h || L[+id], kk = h ? `${h.b}-${h.c}` : k, vv = h ? h.v : pv, bb = h ? h.b : b;
    try {
      P = h?.t === 'c' ? [h.a] : p.a; if (!P) { if (mem[kk]?.v !== vv) caja.innerHTML = '<p class="small" role="status">Descargando la respuesta…</p>'; P = (await respuestas(kk, vv))[p.k]; if (!P) throw Error('falta'); }
      if (!btn.isConnected) return;
      caja.innerHTML = parrafos(P, bb) + `<div class="pf">${h ? `<a class="ira" href="#leer-${h.b}-${h.c}${h.r ? '-' + parseInt(h.r) : ''}" data-leer>Leer ${E(api.nombre(h.b))} ${h.c}</a>` : '<button data-mas>Tengo otra pregunta</button>'}</div>`;
      if (!h) $('cc').querySelectorAll('.pr i').forEach(i => i.innerHTML = ABRE);
    } catch { if (btn.isConnected) caja.innerHTML = '<p>No se pudo descargar. Revisa tu conexión.</p><button data-re>Reintentar</button>'; }
  }
  function abreCierra(btn) {
    const a = btn.getAttribute('aria-expanded') !== 'true', s = abiertas[clave()] ??= new Set(), id = btn.dataset.p;
    btn.setAttribute('aria-expanded', a); btn.nextElementSibling.hidden = !a; a ? s.add(id) : s.delete(id); if (a) llena(btn);
  }

  // ---------- pregunta propia ----------
  const AYUDA = {
    vida: ['Lo que sientes importa, y no tienes que pasarlo a solas', 'Si estás pensando en hacerte daño o en quitarte la vida, habla ahora con alguien. En Estados Unidos marca 988 y oprime 2, o envía la palabra AYUDA al 988. Atienden en español a cualquier hora.', 'En otros países, <a href="https://findahelpline.com">findahelpline.com</a> (en inglés) tiene la línea de ayuda del tuyo. Si estás en peligro ahora mismo, llama al número de emergencias o pide a alguien de confianza que se quede contigo.', 'Dios no se aleja de quien está quebrantado: «Cercano está Jehová á los quebrantados de corazón» (Salmos 34:18).'],
    violencia: ['Lo que te pasa no es tu culpa', 'Nadie tiene derecho a hacerte daño, y ningún texto de la Biblia te obliga a quedarte en peligro.', 'Si es urgente, llama al número de emergencias de tu país. Cuéntaselo hoy a una persona de confianza. En Estados Unidos, la Línea Nacional contra la Violencia Doméstica atiende a cualquier hora, y puedes pedir hablar en español: 1-800-799-7233. En otros países, <a href="https://findahelpline.com">findahelpline.com</a> (en inglés) tiene líneas de ayuda.', 'Dios está de parte de quien sufre violencia: «De engaño y de violencia redimirá sus almas» (Salmos 72:14).']
  };
  const tarjetaAyuda = a => { const [t, ...P] = AYUDA[a]; return `<section class="ayu" role="alert"><h3>${t}</h3>${P.map((p, i) => i === P.length - 1 ? `<p>${rico(p, 'PSA')}</p>` : `<p>${p}</p>`).join('')}</section>`; };
  let ocupada = false;
  async function pregunta() {
    const q = $('fqT').value.trim().slice(0, 300); if (!q || ocupada) return;
    ocupada = true; $('fqB').disabled = true; const k = clave(), al = Responde.alerta(q); ultima = q;
    // las preguntas delicadas no se guardan en la lista
    if (!al) { api.ls.set('preguntas', [q, ...(api.ls.get('preguntas') || []).filter(x => x !== q)].slice(0, 12)); pintaAntes(); }
    try {
      if (!X) { $('mias').innerHTML = '<p role="status">Buscando…</p>'; X = Responde.prepara(await (await api.trae('res/i.json')).json()); }
      if (!lugar || clave() !== k) return;
      H = al ? [] : Responde.busca(X, q, lugar); muestra(q, al);
    } catch { if (al) muestra(q, al); else $('mias').innerHTML = '<p>No se pudo buscar. Revisa tu conexión e inténtalo otra vez.</p>'; }
    finally { ocupada = false; $('fqB').disabled = false; }
  }
  function muestra(q, al) {
    const s = abiertas[clave()] ??= new Set(); for (const x of [...s]) if (x[0] === 'h') s.delete(x);
    const buena = H[0]?.t === 'p' && H[0].co > .7, w = Responde.claves(q); if (buena) s.add('h0');
    $('mias').innerHTML = al ? tarjetaAyuda(al) : `<h3 role="status">${H.length ? (buena ? 'Esto responde a tu pregunta' : 'Esto es lo más cercano que tengo') : 'Todavía no tengo una respuesta para eso'}</h3>${H.length ? '' : '<p>Prueba con otras palabras, o busca en la Biblia:</p>'}${H.map((h, i) => tarjeta('h' + i, `${api.nombre(h.b)} ${h.c}${h.r ? ':' + h.r : ''}`, h.q, ABRE)).join('')}${w.length ? `<p class="dst"><button data-bib="${E(w.join(' '))}">Buscar «${E(w.join(' '))}» en toda la Biblia</button></p>` : ''}`;
    $('mias').querySelectorAll('[aria-expanded=true]').forEach(llena); $('mias').scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  // ---------- una cita, sin salir de la pregunta ----------
  async function cita(b, c, v, z) {
    const n = api.nombre(b), d = $('citD'); $('citT').textContent = `${n} ${c}${v ? ':' + v : ''}${z ? '-' + z : ''}`; $('citC').innerHTML = '<p>Abriendo…</p>'; d.showModal(); d.scrollTop = 0;
    try {
      const [cc, vv] = v ? Versiones.deRV(b, c, v).split(':').map(Number) : [c, 0], V = await api.capitulo(b, cc), hasta = z ? vv + (z - v) : vv;
      const T = v ? V.filter(x => { const [p, q] = String(x[0]).split('-').map(Number); return (q || p) >= vv && p <= hasta; }) : V;
      $('citC').innerHTML = (T.length ? T.map(x => `<p><sup>${E(x[0])}</sup>${E(x[1])}</p>`).join('') : '<p>Esta versión no trae ese versículo.</p>') + `<div class="pf"><span class="small">${E(Versiones.nombre())}</span><a class="ira" href="#leer-${b}-${cc}${vv ? '-' + vv : ''}">Abrir el capítulo</a></div>`;
    } catch { $('citC').innerHTML = '<p>No se pudo abrir. Revisa tu conexión.</p>'; }
  }

  function ini(a) {
    api = a;
    $('p2').addEventListener('click', e => {
      const b = e.target.closest('button,[data-ci]'), d = b?.dataset; if (!b || !lugar) return;
      if (d.ci) { e.preventDefault(); const [k, c, v, z] = d.ci.split('|'); cita(k, +c, +v, +z); }
      else if (d.p) abreCierra(b); else if ('re' in d) llena(b.closest('.pr').firstElementChild);
      else if ('mas' in d) { $('fq').scrollIntoView({ block: 'center', behavior: 'smooth' }); $('fqT').focus({ preventScroll: true }); }
      else if (d.otra) { $('fqT').value = d.otra; pregunta(); }
      else if ('olvida' in d) { api.ls.set('preguntas', []); pintaAntes(); $('fqT').focus(); }
      else if (d.bib) Buscar.con(d.bib);
    });
    $('fq').onsubmit = e => { e.preventDefault(); pregunta(); };
    $('citC').onclick = e => { if (e.target.closest('a')) for (const d of document.querySelectorAll('dialog[open]')) d.close(); };
  }
  window.Preguntas = { ini, pinta, cita };
})();
