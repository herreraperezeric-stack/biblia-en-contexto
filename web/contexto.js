// Versículos conectados (con/<LIBRO>.json, numeración de la 1909) y portada de cada libro (libros.json).
(() => {
  const $ = i => document.getElementById(i);
  const E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  let api = {}, L = null, turno = 0; const con = {};
  const dato = async f => (await api.trae(f)).json();

  async function conectados(b, c, v) {
    const n = ++turno, k = Versiones.aRV(b, c, v).split(':'), caja = $('conC'); caja.innerHTML = '';
    try {
      const X = con[b] ??= await dato(`con/${b}.json`), R = X[k[0]]?.[k[1]] || []; if (n !== turno || !R.length) return;
      caja.innerHTML = `<h3 class="otv">Versículos conectados</h3><div class="chi">${R.map(r => { const [p, z] = r.split('-'), [B, C, V] = p.split('.'); return `<button data-ci="${B}|${C}|${V}|${z || ''}">${E(api.nombre(B))} ${C}:${V}${z ? '-' + z : ''}</button>`; }).join('')}</div>`;
    } catch { if (n === turno) caja.innerHTML = '<h3 class="otv">Versículos conectados</h3><p class="small">No se pudieron abrir. Revisa tu conexión.</p>'; }
  }

  const libros = async () => L ??= await dato('libros.json');
  const tramo = (n, a, z) => `${n} ${a}${z > a ? '-' + z : ''}`;
  async function libro(b) {
    const n = api.nombre(b), d = $('libD'); $('libT').textContent = n; $('libC').innerHTML = '<p>Abriendo…</p>'; if (!d.open) d.showModal(); d.scrollTop = 0;
    try {
      const [t, autor, para, cuando, pasaba, P, [c, v, tx]] = (await libros())[b], u = P.length === 1 && P[0][1] === 1, aqui = api.lugar();
      $('libC').innerHTML = `<p class="lema">${E(t)}</p>
        <dl class="dat"><div><dt>Quién lo escribió</dt><dd>${E(autor)}</dd></div><div><dt>Para quién</dt><dd>${E(para)}</dd></div><div><dt>Cuándo</dt><dd>${E(cuando)}</dd></div></dl>
        <h3>Qué estaba pasando</h3><p class="lee">${E(pasaba)}</p>
        <button class="clv" data-ci="${b}|${c}|${v}|"><span>${E(tx.replace(/\b([A-ZÁÉÍÓÚÑ])([A-ZÁÉÍÓÚÑ]+)\b/g, (m, a, r) => a + r.toLowerCase()))}</span><small>${E(n)} ${c}:${v}</small></button>
        ${u ? '' : `<h3>Cómo está organizado</h3><ol class="par">${P.map(([a, z, s]) => `<li><a href="#leer-${b}-${a}"${aqui && aqui[0] === b && aqui[1] >= a && aqui[1] <= z ? ' aria-current="true"' : ''}><small>${tramo('', a, z)}</small>${E(s)}</a></li>`).join('')}</ol>`}
        <p class="small">Fechas y autores: donde los estudiosos no están de acuerdo, se dice. Escrito con ayuda de IA.</p>`;
    } catch { $('libC').innerHTML = '<p>No se pudo abrir. Revisa tu conexión.</p>'; }
  }
  // en el capítulo 1, una invitación a conocer el libro antes de leerlo
  async function invita(b, c) {
    $('invC').hidden = true; if (c !== 1) return;
    try { const x = (await libros())[b], l = api.lugar(); if (!l || l[0] !== b || l[1] !== 1) return; $('invC').innerHTML = `<span><small>Antes de empezar ${E(api.nombre(b))}</small>${E(x[0])}</span><i>Ver</i>`; $('invC').hidden = false; } catch { /* sin conexión: no se invita */ }
  }
  function ini(a) {
    api = a;
    const abre = e => { const x = e.target.closest('[data-ci]'); if (x) { const [b, c, v, z] = x.dataset.ci.split('|'); Preguntas.cita(b, +c, +v, +z); } };
    $('conC').onclick = abre; $('libC').onclick = e => { if (e.target.closest('a')) $('libD').close(); else abre(e); };
    $('invC').onclick = $('bLib').onclick = () => libro(api.lugar()[0]);
  }
  window.Contexto = { ini, conectados, libro, invita };
})();
