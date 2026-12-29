// Versiones de la Biblia. La app trae la Reina-Valera 1909 (rv/, con Strong). Las demás se descargan de ver/<ID>.json
// solo cuando la persona lo pide y se guardan en su dispositivo (IndexedDB), un registro por libro: "VBL/JHN".
(() => {
  const $ = i => document.getElementById(i);
  const E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const CC = { sa: ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/deed.es'], by: ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/deed.es'] };
  const LISTA = [
    { id: 'RV', s: 'RV1909', n: 'Reina-Valera 1909', d: 'La clásica. Es la única en la que tocas una palabra y ves su original y su número Strong.', c: 'Dominio público.' },
    { id: 'VBL', s: 'VBL', n: 'Versión Biblia Libre', d: 'Español actual y natural, fácil de seguir.', c: '© Jonathan Gallagher y Shelly Barrios de Avila.', l: 'sa', u: 'https://ebible.org/find/details.php?id=spavbl', b: 4406645 },
    { id: 'BES', s: 'BES', n: 'La Biblia en Español Sencillo', d: 'Frases simples, en español de México y Latinoamérica.', c: '© 2018, 2019 AudioBiblia.org / Irma Flores.', l: 'by', u: 'https://ebible.org/details.php?id=spabes', b: 4375188 },
    { id: 'PDT', s: 'PdDpt', n: 'Palabra de Dios para ti', d: 'Traducción latinoamericana. Llama a Dios «Yavé» y «ʼElohim».', c: '© 2020 Asociación Bíblica Latinoamericana.', l: 'by', u: 'https://www.ebible.org/details.php?id=spapddpt', b: 4013751 },
    { id: 'BLM', s: 'BLM', n: 'Santa Biblia libre para el mundo', d: 'Español de España. Sus autores la siguen revisando, así que puede cambiar.', c: 'Dominio público.', u: 'https://github.com/kahunapule/spablm', b: 4215526 },
    { id: 'RV65', s: 'RV1865', n: 'Reina-Valera 1865', d: 'Castellano antiguo, anterior a la 1909, con la ortografía puesta al día.', c: 'Dominio público.', b: 4134488 }
  ];
  // con derechos reservados: no se incluyen; se abre el mismo capítulo en YouVersion, donde están autorizadas
  const FUERA = [['Dios Habla Hoy', 'DHH', 'Lenguaje sencillo y popular.', '© Sociedades Bíblicas Unidas.', 52, 'DHH94I'], ['Reina-Valera 1960', 'RVR1960', 'La más usada en las iglesias evangélicas.', '© Sociedades Bíblicas en América Latina.', 149, 'RVR1960'], ['Nueva Versión Internacional', 'NVI', 'Español actual y cuidado.', '© Biblica, Inc.', 128, 'NVI'], ['Nueva Traducción Viviente', 'NTV', 'Español natural y directo.', '© Tyndale House Foundation.', 127, 'NTV']];
  const de = id => LISTA.find(v => v.id === id);
  const MB = b => (b / 1e6).toLocaleString('es', { maximumFractionDigits: 1 }) + ' MB';
  let api = {}, tengo = new Set(['RV']), bajando = {}, errores = {};
  const memoria = {}; // libros ya leídos, o la versión entera si el dispositivo no deja guardar

  // ---------- almacén del dispositivo ----------
  let base = null;
  const abreBase = () => base ??= new Promise((s, n) => { const q = indexedDB.open('bc-versiones', 1); q.onupgradeneeded = () => q.result.createObjectStore('s'); q.onsuccess = () => s(q.result); q.onerror = () => n(q.error); q.onblocked = () => n(Error('bloqueada')); }).catch(e => { base = null; throw e; });
  const pide = r => new Promise((s, n) => { r.onsuccess = () => s(r.result); r.onerror = () => n(r.error); });
  const listo = t => new Promise((s, n) => { t.oncomplete = s; t.onerror = t.onabort = () => n(t.error || Error('no se guardó')); });
  async function guarda(id, B) {
    const t = (await abreBase()).transaction('s', 'readwrite'), o = t.objectStore('s');
    for (const b in B) o.put(B[b], `${id}/${b}`);
    o.put({ fecha: Date.now() }, id); // la marca va al final: sin ella, la versión no cuenta como descargada
    await listo(t);
  }
  const inicio = (async () => { try { const k = await pide((await abreBase()).transaction('s').objectStore('s').getAllKeys()); k.forEach(x => de(x) && tengo.add(x)); } catch { /* sin almacén: solo la incluida */ } })();

  // ---------- leer ----------
  const actual = () => { const id = api.ls?.get('ver') || 'RV'; return de(id) ? id : 'RV'; };
  async function libro(id, b) {
    await inicio;
    if (memoria[id]?.[b]) return memoria[id][b];
    if (!tengo.has(id)) return null;
    const x = await pide((await abreBase()).transaction('s').objectStore('s').get(`${id}/${b}`));
    if (x) (memoria[id] ??= {})[b] = x;
    return x || null;
  }
  // la versión entera, para el buscador
  async function todo(id) {
    await inicio; if (!tengo.has(id)) return null;
    try {
      const o = (await abreBase()).transaction('s').objectStore('s'), r = IDBKeyRange.bound(id + '/', id + '/\uffff'), [k, v] = await Promise.all([pide(o.getAllKeys(r)), pide(o.getAll(r))]);
      if (k.length) return Object.fromEntries(k.map((x, i) => [x.split('/')[1], v[i]]));
    } catch { /* quizá está solo en memoria */ }
    return memoria[id] && Object.keys(memoria[id]).length === 66 ? memoria[id] : null;
  }
  function elige(id) { api.ls.set('ver', id); $('vers').close(); etiqueta(); api.cambia(); }
  function etiqueta() { document.querySelectorAll('[data-sigla]').forEach(e => e.textContent = de(actual()).s); }

  // ---------- descargar y borrar ----------
  async function descarga(id) {
    const v = de(id), ac = new AbortController(); bajando[id] = { ac, p: 0 }; delete errores[id]; pinta();
    try {
      const r = await fetch(`${location.hostname === 'appassets.androidplatform.net' ? 'https://raw.githubusercontent.com/herreraperezeric-stack/biblia-en-contexto/main/web/' : ''}ver/${id}.json`, { signal: ac.signal }); if (!r.ok) throw Error('red');
      const lee = r.body.getReader(), T = new TextDecoder(); let n = 0, t = '', x;
      while (!(x = await lee.read()).done) { n += x.value.length; t += T.decode(x.value, { stream: true }); avance(id, Math.min(.97, n / v.b)); }
      const B = JSON.parse(t + T.decode()); if (Object.keys(B).length !== 66) throw Error('incompleta');
      try { await guarda(id, B); navigator.storage?.persist?.().catch(() => {}); } catch { memoria[id] = B; errores[id] = 'Este dispositivo no dejó guardarla. Puedes leerla ahora, pero habrá que descargarla otra vez al volver.'; }
      tengo.add(id); avisa(`${v.n}: descargada`);
    } catch (e) { if (e.name !== 'AbortError') { errores[id] = 'No se pudo descargar. Revisa tu conexión e inténtalo otra vez.'; } }
    delete bajando[id]; pinta();
  }
  function avance(id, p) { bajando[id].p = p; const e = document.querySelector(`[data-ba="${id}"]`); if (e) { e.firstChild.style.width = p * 100 + '%'; e.nextElementSibling.textContent = Math.round(p * 100) + ' %'; } }
  async function borra(id) {
    delete memoria[id]; delete errores[id]; tengo.delete(id);
    try { const t = (await abreBase()).transaction('s', 'readwrite'); t.objectStore('s').delete(IDBKeyRange.bound(id + '/', id + '/\uffff')); t.objectStore('s').delete(id); await listo(t); } catch { errores[id] = 'No se pudo borrar. Inténtalo otra vez.'; tengo.add(id); }
    if (!tengo.has(id) && actual() === id) { api.ls.set('ver', 'RV'); etiqueta(); api.cambia(); }
    pinta(); avisa(`${de(id).n}: borrada`);
  }
  const avisa = t => { $('versA').textContent = t; };

  // ---------- pantalla Versiones ----------
  function pinta() {
    const ya = actual();
    $('versL').innerHTML = LISTA.map(v => {
      const b = bajando[v.id], hay = tengo.has(v.id), act = ya === v.id, l = CC[v.l];
      const acc = b ? `<div class="ba" data-ba="${v.id}"><i style="width:${b.p * 100}%"></i></div><span class="pc">${Math.round(b.p * 100)} %</span><button data-can="${v.id}">Cancelar</button>`
        : hay ? `<button class="pri" data-lee="${v.id}"${act ? ' disabled' : ''}>${act ? 'La estás leyendo' : 'Leer esta'}</button>${v.id === 'RV' ? '<span class="small">Incluida en la app</span>' : `<button data-bor="${v.id}">Borrar</button>`}`
          : `<button class="des" data-des="${v.id}">Descargar <span>${MB(v.b)}</span></button>`;
      return `<article class="ve${act ? ' act' : ''}"><h3>${E(v.n)} <small>${E(v.s)}</small></h3><p>${E(v.d)}</p><div class="acc">${acc}</div>${errores[v.id] ? `<p class="err">${errores[v.id]}</p>` : ''}<p class="small">${E(v.c)}${l ? ` Licencia <a href="${l[1]}">${l[0]}</a>.` : ''}${v.u ? ` <a href="${v.u}">Fuente</a>` : ''}</p></article>`;
    }).join('');
    const [b, c] = api.lugar(), cc = haciaEst(b, `${c}:1`)[0].split(':')[0];
    $('versF').innerHTML = FUERA.map(v => `<article class="ve"><h3>${E(v[0])} <small>${v[1]}</small></h3><p>${E(v[2])}</p><a class="ira" target="_blank" rel="noopener" href="https://www.bible.com/bible/${v[4]}/${b}.${cc}.${v[5]}">Abrir ${E(api.nombre(b))} ${cc}</a><p class="small">${E(v[3])}</p></article>`).join('');
  }
  async function abre() { $('comp').open && $('comp').close(); pinta(); $('vers').showModal(); await inicio; pinta(); }

  // ---------- comparar un versículo ----------
  // La RV1909 numera distinto algunos capítulos: "2:1" de Jonás en la 1909 es "1:17" en las demás.
  const NUM = {"NUM":{"30:16":["30:15","30:16"],"30:15":["30:14"],"30:14":["30:13"],"30:13":["30:12"],"30:12":["30:11"],"30:11":["30:10"],"30:10":["30:9"],"30:9":["30:8"],"30:8":["30:7"],"30:7":["30:6"],"30:6":["30:5"],"30:5":["30:4"],"30:4":["30:3"],"30:3":["30:2"],"30:2":["30:1"],"30:1":["29:40"],"13:33":["13:32","13:33"],"13:32":["13:31"],"13:31":["13:30"],"13:30":["13:29"],"13:29":["13:28"],"13:28":["13:27"],"13:27":["13:26"],"13:26":["13:25"],"13:25":["13:24"],"13:24":["13:23"],"13:23":["13:22"],"13:22":["13:21"],"13:21":["13:20"],"13:20":["13:19"],"13:19":["13:18"],"13:18":["13:17"],"13:17":["13:16"],"13:16":["13:15"],"13:15":["13:14"],"13:14":["13:13"],"13:13":["13:12"],"13:12":["13:11"],"13:11":["13:10"],"13:10":["13:9"],"13:9":["13:8"],"13:8":["13:7"],"13:7":["13:6"],"13:6":["13:5"],"13:5":["13:4"],"13:4":["13:3"],"13:3":["13:2"],"13:2":["13:1"],"13:1":["12:16"]},"JDG":{"14:20":["14:19","14:20"],"14:19":["14:18"]},"1SA":{"24:22":["24:21","24:22"],"24:21":["24:20"],"24:20":["24:19"],"24:19":["24:18"],"24:18":["24:17"],"24:17":["24:16"],"24:16":["24:15"],"24:15":["24:14"],"24:14":["24:13"],"24:13":["24:12"],"24:12":["24:11"],"24:11":["24:10"],"24:10":["24:9"],"24:9":["24:8"],"24:8":["24:7"],"24:7":["24:6"],"24:6":["24:5"],"24:5":["24:4"],"24:4":["24:3"],"24:3":["24:2"],"24:2":["24:1"],"24:1":["23:29"]},"2SA":{"20:25":["20:25","20:26"]},"1KI":{"22:53":["22:52","22:53"],"22:52":["22:51"],"22:51":["22:50"],"22:50":["22:49"],"22:49":["22:48"],"22:48":["22:47"],"22:47":["22:46"],"22:46":["22:45"],"22:45":["22:44"],"22:44":["22:43"]},"1CH":{"21:30":["21:29","21:30"],"21:29":["21:28"],"21:28":["21:27"],"21:27":["21:26"],"21:26":["21:25"],"21:25":["21:24"],"21:24":["21:23"],"21:23":["21:22"],"21:22":["21:21"],"21:21":["21:20"],"21:20":["21:19"],"21:19":["21:18"],"21:18":["21:17"],"21:17":["21:16"],"21:16":["21:15"]},"JOB":{"40:19":["40:24"],"40:18":["40:23"],"40:17":["40:22"],"40:16":["40:21"],"40:15":["40:20"],"40:14":["40:19"],"40:13":["40:18"],"40:12":["40:17"],"40:11":["40:16"],"40:10":["40:15"],"40:9":["40:14"],"40:8":["40:13"],"40:7":["40:12"],"40:6":["40:11"],"40:5":["40:10"],"40:4":["40:9"],"40:3":["40:8"],"40:2":["40:7"],"40:1":["40:6"],"39:30":["39:27","39:28","39:29","39:30","40:1","40:2","40:3","40:4","40:5"],"39:29":["39:26"],"39:28":["39:25"],"39:27":["39:24"],"39:26":["39:23"],"39:25":["39:22"],"39:24":["39:21"],"39:23":["39:20"],"39:22":["39:19"],"39:21":["39:18"],"39:20":["39:17"],"39:19":["39:16"],"39:18":["39:15"],"39:17":["39:14"],"39:16":["39:13"],"39:15":["39:12"],"39:14":["39:11"],"39:13":["39:10"],"39:12":["39:9"],"39:11":["39:8"],"39:10":["39:7"],"39:9":["39:6"],"39:8":["39:5"],"39:7":["39:4"],"39:6":["39:3"],"39:5":["39:2"],"39:4":["39:1"],"39:3":["38:41"],"39:2":["38:40"],"39:1":["38:39"],"35:15":["35:15","35:16"]},"HOS":{"12:14":["12:13","12:14"],"12:13":["12:12"],"12:12":["12:11"],"12:11":["12:10"],"12:10":["12:9"],"12:9":["12:8"],"12:8":["12:7"],"12:7":["12:6"],"12:6":["12:5"],"12:5":["12:4"],"12:4":["12:3"],"12:3":["12:2"],"12:2":["12:1"],"12:1":["11:12"]},"JON":{"2:10":["2:9","2:10"],"2:9":["2:8"],"2:8":["2:7"],"2:7":["2:6"],"2:6":["2:5"],"2:5":["2:4"],"2:4":["2:3"],"2:3":["2:2"],"2:2":["2:1"],"2:1":["1:17"]},"ACT":{"19:40":["19:40","19:41"]},"2CO":{"13:13":["13:14"],"13:12":["13:12","13:13"]}};
  const haciaEst = (b, r) => NUM[b]?.[r] || [r]; // de la 1909 a las demás
  const haciaRV = (b, r) => { const X = NUM[b] || {}; return [...Object.keys(X).filter(k => X[k].includes(r)), ...(X[r] && !X[r].includes(r) ? [] : [r])].filter((x, i, a) => a.indexOf(x) === i); };
  const ref = (c, v) => `${c}:${parseInt(v)}`;
  // el mismo versículo en la numeración de la 1909 (para guardar) y en la de la versión que se lee (para abrir)
  const aRV = (b, c, v) => actual() === 'RV' ? ref(c, v) : haciaRV(b, ref(c, v))[0] || ref(c, v);
  const deRV = (b, c, v) => actual() === 'RV' ? ref(c, v) : haciaEst(b, ref(c, v))[0];
  const dentro = (n, v) => { const [a, z] = String(n).split('-').map(Number); return v >= a && v <= (z || a); };
  let punto = null, turno = 0;
  async function compara(b, c, v, nota) {
    punto = [b, c, v]; const n = ++turno, id = actual();
    $('compT').textContent = `${api.nombre(b)} ${c}:${v}`; $('comp').dataset.v = [b, c, v].join('|'); $('compL').innerHTML = '<p>Abriendo…</p>'; if (!$('comp').open) $('comp').showModal(); $('comp').scrollTop = 0; api.hoja(b, c, v, nota); Contexto.conectados(b, c, v);
    const L = api.numeros(), i = L.findIndex(x => String(x) === String(v)); $('compA').disabled = i < 1; $('compS').disabled = i < 0 || i === L.length - 1; $('compA').onclick = () => compara(b, c, L[i - 1]); $('compS').onclick = () => compara(b, c, L[i + 1]);
    try {
      await inicio; const rv = await Strong.libro(b), v0 = parseInt(v), est = id === 'RV' ? haciaEst(b, ref(c, v)) : [ref(c, v)], enRV = id === 'RV' ? [ref(c, v)] : haciaRV(b, est[0]);
      const filas = [];
      for (const V of LISTA.filter(x => tengo.has(x.id))) {
        const B = V.id === 'RV' ? null : await libro(V.id, b), L0 = r => { const [cc, vv] = r.split(':').map(Number); return (V.id === 'RV' ? rv[cc] : B?.[cc - 1])?.find(y => dentro(y[0], vv)); }, refs = (V.id === 'RV' ? enRV : est).filter(L0);
        const t = refs.map(r => V.id === 'RV' ? Strong.plano(L0(r)[1]) : L0(r)[1]).filter((x, i, a) => a.indexOf(x) === i);
        const otra = refs.join() !== `${c}:${v0}` && refs.length ? `<small>${refs[0]}${refs.length > 1 ? ' a ' + refs.at(-1) : ''}</small>` : '';
        filas.push(`<article class="co${V.id === id ? ' act' : ''}"><h3>${E(V.n)} ${otra}</h3><p>${t.length ? E(t.join(' ')) : '<span class="small">Esta versión no trae este versículo aquí. Suele deberse a diferencias entre los manuscritos antiguos.</span>'}</p></article>`);
      }
      if (n !== turno) return;
      $('compL').innerHTML = filas.join('') + `<button id="compM" class="${tengo.size > 1 ? '' : 'pri'}">${tengo.size > 1 ? 'Descargar otra versión' : 'Descarga otra versión para comparar'}</button>`; $('compM').onclick = abre;
    } catch { if (n === turno) { $('compL').innerHTML = '<p>No se pudo abrir la comparación. Revisa tu conexión.</p><button id="compR">Reintentar</button>'; $('compR').onclick = () => compara(...punto); } }
  }

  function ini(a) {
    api = a; etiqueta();
    document.querySelectorAll('[data-abre-ver]').forEach(b => b.onclick = () => { $('aju').open && $('aju').close(); abre(); });
    $('versL').onclick = e => {
      const b = e.target.closest('button'), d = b?.dataset; if (!d) return;
      if (d.des) descarga(d.des); else if (d.can) bajando[d.can]?.ac.abort(); else if (d.lee) elige(d.lee);
      else if (d.bor) { if (d.seguro) borra(d.bor); else { d.seguro = 1; b.textContent = '¿Borrar? Toca otra vez'; } }
    };
  }
  window.Versiones = { ini, etiqueta, actual, libro, todo, abre, compara, aRV, deRV, sigla: () => de(actual()).s, nombre: () => de(actual()).n };
})();
