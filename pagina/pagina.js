// Lo propio de la página web: instalarla en el iPhone, guardarla para usarla sin internet y recordar la lectura.
(() => {
  const $ = i => document.getElementById(i), ls = { get: k => { try { return localStorage.getItem('bc:' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('bc:' + k, v); } catch { /* sin memoria */ } } };
  const UA = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), android = /Android/.test(UA);
  const instalada = matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;

  // ---------- poner el ícono ----------
  if (!instalada && (ios || android) && !ls.get('insNo')) {
    const d = document.createElement('div'); d.className = 'avisa'; d.id = 'ins';
    d.innerHTML = ios ? '<span><small>Úsala como una app</small>Ponla en tu pantalla de inicio</span><button class="pri">Cómo</button><button class="x" aria-label="No mostrar más">×</button>'
      : '<span><small>Para tu Android</small>Hay una app con aviso diario</span><button class="pri">Descargar</button><button class="x" aria-label="No mostrar más">×</button>';
    $('p1').querySelector('.w').prepend(d);
    d.onclick = e => { if (e.target.closest('.x')) { ls.set('insNo', '1'); d.remove(); } else if (e.target.closest('.pri')) { if (ios) $('insD').showModal(); else location.href = $('nov').href; } };
    $('insD').onclick = e => { if (e.target === $('insD') || e.target.closest('[data-x]')) $('insD').close(); };
  }

  // ---------- recordatorio en el calendario ----------
  const H = Array.from({ length: 48 }, (_, i) => [i / 2 | 0, i % 2 * 30]), dos = n => String(n).padStart(2, '0');
  const dice = ([h, m]) => `${h % 12 || 12}:${dos(m)} ${h < 12 ? 'a. m.' : 'p. m.'}`, cual = () => /^\d{4}$/.test(ls.get('avS')) ? ls.get('avS') : '0800';
  const aviso = () => `<div class="avi"><label for="avS"><b>Recordatorio diario</b><span>Se agrega al calendario de tu celular, que te avisa cada día.</span></label><select id="avS">${H.map(x => { const v = dos(x[0]) + dos(x[1]); return `<option value="${v}"${v === cual() ? ' selected' : ''}>${dice(x)}</option>`; }).join('')}</select><a class="ira" id="avL" href="avisos/${cual()}.ics">Agregar al calendario</a><p class="small">Para quitarlo, bórralo en el calendario.${instalada && ios ? ' Si no se abre, entra a esta página desde Safari y agrégalo allí.' : ''}</p></div>`;
  document.addEventListener('change', e => { if (e.target.id === 'avS') { ls.set('avS', e.target.value); $('avL').href = `avisos/${e.target.value}.ics`; } });
  window.Pagina = { aviso, ios, instalada };

  // ---------- sin internet ----------
  const f = document.createElement('p'); f.className = 'small'; f.id = 'sinI'; f.setAttribute('role', 'status'); $('aju').querySelector('.in').append(f);
  const di = t => { f.textContent = t; };
  if (!('serviceWorker' in navigator)) { di('Este navegador necesita internet para abrir la app.'); return; }
  const pide = (w, m) => new Promise(s => { const c = new MessageChannel(); c.port1.onmessage = e => s(e.data); w.postMessage(m, [c.port2]); });
  let llenando = false;
  async function llena() {
    if (llenando) return; llenando = true;
    try {
      const r = await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) await new Promise(s => navigator.serviceWorker.addEventListener('controllerchange', s, { once: true }));
      const { falta, total } = await pide(r.active, { q: 'falta' }); let van = total - falta.length;
      if (falta.length && navigator.connection?.saveData) { di('Con el ahorro de datos activado, solo se guarda lo que abras.'); return; }
      const uno = async () => { while (falta.length) { const p = falta.shift(), x = await fetch(p); if (!x.ok) throw 0; await x.arrayBuffer(); van++; di(`Guardando para usarla sin internet: ${Math.round(van / total * 100)} %`); } };
      await Promise.all([uno(), uno(), uno()]); di('Lista para usar sin internet.'); navigator.storage?.persist?.();
    } catch { di(navigator.onLine ? 'Se seguirá guardando la próxima vez que la abras.' : 'Sin conexión. Se seguirá guardando cuando vuelva.'); } finally { llenando = false; }
  }
  addEventListener('online', llena);
  let pedida = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (pedida) location.reload(); });
  function nueva(w) {
    if (!w || !navigator.serviceWorker.controller || $('act')) return;
    const d = document.createElement('div'); d.id = 'act'; d.setAttribute('role', 'status'); d.innerHTML = 'Hay una versión nueva de la app. <button>Actualizar</button>'; $('nov').after(d);
    d.querySelector('button').onclick = () => { pedida = true; w.postMessage({ q: 'ya' }); };
  }
  addEventListener('load', async () => {
    try {
      const r = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
      if (r.waiting) nueva(r.waiting);
      r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') nueva(w); }); });
      let ult = Date.now(); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - ult > 36e5) { ult = Date.now(); r.update().catch(() => {}); } });
      setTimeout(llena, 1500);
    } catch { di('No se pudo preparar el uso sin internet.'); }
  });
})();
