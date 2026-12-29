// Versículos subrayados y notas. Se guardan en el dispositivo y, si la app se abre dentro de Claude, también en la cuenta.
// La clave usa siempre la numeración de la Reina-Valera 1909: "JHN-3-16". {c:color 1-5 o 0, n:nota, at:fecha, t:texto, s:versión}; borrado: {x:1, at}.
(() => {
  const $ = i => document.getElementById(i);
  const E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const COL = ['', 'Amarillo', 'Coral', 'Verde', 'Celeste', 'Lila'];
  let api = {}, M = {}, col = null, nube = false, punto = null, filtro = 'todo', orden = 'r', abierta = false;
  const limpia = o => { const c = Math.trunc(+o?.c) || 0, at = +o?.at || 0; return o?.x ? { x: 1, at } : { c: c > 0 && c < 6 ? c : 0, n: String(o?.n ?? ''), at, t: String(o?.t ?? ''), s: String(o?.s ?? '') }; };
  const viva = k => { const m = M[k]; return m && !m.x ? m : null; };
  const clave = (b, c, v) => `${b}-${Versiones.aRV(b, c, v).replace(':', '-')}`;
  const partes = k => { const [b, c, v] = k.split('-'); return [b, +c, +v]; };
  const cita = k => { const [b, c, v] = partes(k); return `${api.nombre(b)} ${c}:${v}`; };

  // ---------- guardar ----------
  const cola = {}, espera = {};
  // una escritura a la vez por versículo; las seguidas se juntan
  function sube(k, ya) { if (!col) return; clearTimeout(espera[k]); espera[k] = setTimeout(() => { cola[k] = (cola[k] || Promise.resolve()).then(() => col.doc(k).set(M[k])).catch(() => {}); }, ya ? 0 : 900); }
  function pon(k, d, ya) {
    const a = viva(k) || { c: 0, n: '', t: '', s: '' }, m = { ...a, ...d, at: Math.max(Date.now(), (M[k]?.at || 0) + 1) };
    M[k] = m.c || m.n.trim() ? m : { x: 1, at: m.at };
    api.ls.set('marcas', M); sube(k, ya); pinta();
  }
  function conecta(db, uid) {
    if (api.ls.get('marcas-u') && api.ls.get('marcas-u') !== uid) M = {}; // otra persona en el mismo dispositivo
    api.ls.set('marcas-u', uid);
    const c = db.collection(`data/users/${uid}/lists/versiculos`); let primera = true;
    c.onSnapshot(s => {
      const vistos = {}; let cambia = false;
      s.docs.forEach(d => { if (!/^[1-3A-Z]{3}-\d+-\d+$/.test(d.id)) return; const o = limpia(d.data()); vistos[d.id] = o.at; if (!M[d.id] || o.at > M[d.id].at) { M[d.id] = o; cambia = true; } });
      if (cambia) { api.ls.set('marcas', M); pinta(); if (!$('vG').hidden) lista(); }
      if (primera && !s.metadata.fromCache) { primera = false; nube = true; col = c; for (const k in M) if (!(vistos[k] >= M[k].at)) sube(k, true); if (!$('vG').hidden) lista(); }
    }, () => { col = null; nube = false; });
  }

  // ---------- en el texto ----------
  function pinta() {
    const p = api.lugar(); if (!p) return;
    document.querySelectorAll('#lec p[id]').forEach(e => {
      const v = e.querySelector('.nv').dataset.v, m = viva(clave(p[0], p[1], v)), nt = e.querySelector('.nt');
      if (m?.c) e.dataset.c = m.c; else delete e.dataset.c;
      if (m?.n.trim()) { if (!nt) e.insertAdjacentHTML('beforeend', `<button class="nt" aria-label="Ver tu nota del versículo ${E(v)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5H20V16.500H11L6.500 20.500V16.500H4ZM8 9H16M8 12.500H13"/></svg></button>`); } else nt?.remove();
    });
  }

  // ---------- en la hoja del versículo ----------
  function hoja(b, c, v, nota) {
    const k = clave(b, c, v); if (k !== punto) abierta = false; punto = k; if (nota) abierta = true;
    const m = viva(k);
    $('marC').innerHTML = `<div class="cols" role="group" aria-label="Subrayar con un color">${COL.slice(1).map((n, i) => `<button data-col="${i + 1}" aria-pressed="${m?.c === i + 1}" aria-label="${n}" title="${n}"></button>`).join('')}</div>
      <div class="acm"><button data-nota aria-expanded="${!!(abierta || m?.n)}"${abierta || m?.n ? ' hidden' : ''}>Escribir nota</button><button data-img>Compartir</button><button data-cop>Copiar</button>${m ? '<button data-qui>Quitar</button>' : ''}</div>
      <div id="notC"${abierta || m?.n ? '' : ' hidden'}><label for="notT">Tu nota</label><textarea id="notT" placeholder="Qué te dice este versículo">${E(m?.n || '')}</textarea></div>`;
    api.ls.set('tocov', 1);
    if (nota) { $('notT').focus(); }
  }
  const copia = async (b, t) => { const a = b.textContent; try { await navigator.clipboard.writeText(t); b.textContent = 'Copiado'; } catch { b.textContent = 'No se pudo copiar'; } setTimeout(() => { if (b.isConnected) b.textContent = a; }, 2000); };
  const foto = () => { const [b, c, v] = $('comp').dataset.v.split('|'), t = api.texto(b, +c, v); return t ? { t, s: Versiones.sigla() } : {}; };
  const denuevo = foco => { const [b, c, v] = $('comp').dataset.v.split('|'); hoja(b, +c, v); foco && $('marC').querySelector(foco)?.focus(); };

  // ---------- pantalla Guardados ----------
  const fecha = t => new Date(t).toLocaleDateString('es', { day: 'numeric', month: 'short', year: new Date(t).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
  const salida = k => { const [b, c, v] = partes(k); return `${b}-${Versiones.deRV(b, c, v).replace(':', '-')}`; };
  function lista() {
    const T = Object.keys(M).filter(viva), O = api.orden(), n = f => T.filter(f).length;
    const F = [['todo', 'Todos', () => true], ...COL.slice(1).map((x, i) => [String(i + 1), x, k => M[k].c === i + 1]), ['nota', 'Con nota', k => M[k].n.trim()]].filter(f => f[0] === 'todo' || n(f[2]));
    if (!F.some(f => f[0] === filtro)) filtro = 'todo';
    const L = T.filter(F.find(f => f[0] === filtro)[2]).sort((a, b) => { if (orden === 'r') return M[b].at - M[a].at; const x = partes(a), y = partes(b); return O.indexOf(x[0]) - O.indexOf(y[0]) || x[1] - y[1] || x[2] - y[2]; });
    const donde = `<p class="small">${nube ? 'Se guardan en este dispositivo y en tu cuenta.' : 'Se guardan en este dispositivo. No hace falta ninguna cuenta.'}</p>`;
    if (!T.length) { $('gua').innerHTML = `<h2>Todavía no has guardado versículos</h2><p>Abre un capítulo y toca el número de un versículo. Ahí puedes subrayarlo con un color o escribir una nota.</p><a class="ira" href="#leer-${api.ultimo()}">Abrir la Biblia</a><div style="margin-top:22px">${donde}</div>`; return; }
    $('gua').innerHTML = `<div class="fil"><div class="chi">${F.map(f => `<button data-f="${f[0]}" aria-pressed="${filtro === f[0]}"${+f[0] ? ` data-c="${f[0]}"` : ''}>${f[1]} <small>${n(f[2])}</small></button>`).join('')}</div></div>
      <div class="fil"><div class="seg"><button data-o="r" aria-pressed="${orden === 'r'}">Recientes</button><button data-o="b" aria-pressed="${orden === 'b'}">Orden de la Biblia</button></div><button data-todo>Copiar todo</button></div>
      <div class="gds">${L.map(k => { const m = M[k]; return `<article${m.c ? ` data-c="${m.c}"` : ''}><div class="gc"><a href="#leer-${salida(k)}">${E(cita(k))}</a><span class="small">${E(m.s)}${m.s ? ' · ' : ''}${fecha(m.at)}</span></div>${m.t ? `<p class="gt"><span class="tx">${E(m.t)}</span></p>` : ''}${m.n.trim() ? `<p class="gn">${E(m.n.trim())}</p>` : ''}<button data-ed="${k}">${m.n.trim() ? 'Editar' : 'Agregar nota'}</button></article>`; }).join('')}</div>${donde}`;
    $('gua').dataset.l = L.join(' ');
  }

  function ini(a) {
    api = a; const g = a.ls.get('marcas'); if (g && typeof g === 'object') for (const k in g) if (/^[1-3A-Z]{3}-\d+-\d+$/.test(k)) M[k] = limpia(g[k]);
    $('marC').onclick = e => {
      const b = e.target.closest('button'), d = b?.dataset; if (!b) return;
      if (d.col) { const c = +d.col, m = viva(punto); pon(punto, { c: m?.c === c ? 0 : c, ...foto() }, true); denuevo(`[data-col="${c}"]`); }
      else if ('nota' in d) { abierta = true; $('notC').hidden = false; b.hidden = true; $('notT').focus(); }
      else if ('img' in d) { const t = foto(), m = viva(punto), [bb, cc] = $('comp').dataset.v.split('|'); Imagen.abre({ t: t.t || m?.t || '', v: t.t ? Versiones.nombre() : m?.s || '', c: $('compT').textContent, dib: api.dibujo(bb, +cc) }); }
      else if ('cop' in d) { const t = foto(), m = viva(punto); copia(b, `«${t.t || m?.t || ''}»\n${$('compT').textContent} (${t.t ? t.s : m?.s || ''})`); }
      else if ('qui' in d) { if (viva(punto)?.n.trim() && !d.seguro) { d.seguro = 1; b.textContent = '¿Borrar también la nota? Toca otra vez'; return; } abierta = false; pon(punto, { c: 0, n: '' }, true); denuevo('[data-col]'); }
    };
    $('marC').oninput = e => { if (e.target.id !== 'notT') return; const antes = !!viva(punto); pon(punto, { n: e.target.value.slice(0, 20000), ...foto() }); if (antes !== !!viva(punto)) { const q = $('marC').querySelector('[data-qui]'); if (q) q.remove(); else $('marC').querySelector('.acm').insertAdjacentHTML('beforeend', '<button data-qui>Quitar</button>'); } };
    $('comp').addEventListener('close', () => { if (!$('vG').hidden) lista(); });
    $('gua').onclick = e => {
      const b = e.target.closest('button'), d = b?.dataset; if (!b) return;
      if (d.f) { filtro = d.f; lista(); $('gua').querySelector(`[data-f="${d.f}"]`)?.focus(); } else if (d.o) { orden = d.o; lista(); $('gua').querySelector(`[data-o="${d.o}"]`)?.focus(); }
      else if (d.ed) { const [bk, c, v] = salida(d.ed).split('-'); Versiones.compara(bk, +c, v, true); }
      else if ('todo' in d) copia(b, $('gua').dataset.l.split(' ').map(k => `${cita(k)}${M[k].s ? ` (${M[k].s})` : ''}\n${M[k].t}${M[k].n.trim() ? `\nNota: ${M[k].n.trim()}` : ''}`).join('\n\n'));
    };
  }
  window.Marcas = { ini, pinta, hoja, ver: lista, conecta };
})();
