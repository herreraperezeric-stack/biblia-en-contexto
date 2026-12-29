// Escuchar un capítulo. En la app de Android habla el sistema (window.Android); en el navegador, speechSynthesis.
(() => {
  const $ = i => document.getElementById(i);
  const VEL = [.8, 1, 1.25, 1.5]; const nat = () => window.Android?.habla ? window.Android : null, syn = window.speechSynthesis;
  let api = {}, P = [], hablando = null, i = 0, suena = false, turno = 0, clave = '', manual = 0;
  const vel = () => VEL.includes(api.ls.get('vel')) ? api.ls.get('vel') : 1;
  // «JEHOVÁ» se leería letra por letra; las frases largas se parten porque algunos navegadores las cortan
  const limpia = t => t.replace(/[A-ZÁÉÍÓÚÑ]{2,}/g, (m, k) => m[0] + m.slice(1).toLowerCase()).replace(/[ʼ[\]]/g, '').replace(/\s+/g, ' ').trim();
  function trozos(t) { const o = []; for (const f of limpia(t).match(/[^.;:!?]+[.;:!?]*["»)]*/g) || []) { let r = f.trim(); while (r.length > 190) { let k = r.lastIndexOf(',', 190); if (k < 60) k = r.lastIndexOf(' ', 190); if (k < 1) k = 190; o.push(r.slice(0, k + 1).trim()); r = r.slice(k + 1).trim(); } if (/[\p{L}\d]/u.test(r)) o.push(r); } return o; }
  function voces() { const V = syn?.getVoices() || [], e = V.filter(v => /^es/i.test(v.lang)); return { hay: V.length, v: ['es-MX', 'es-US', 'es-419', 'es-ES'].map(l => e.find(v => v.lang.replace('_', '-') === l && v.localService) || e.find(v => v.lang.replace('_', '-') === l)).find(Boolean) || e[0] }; }

  function marca() {
    document.querySelectorAll('#lec .oye').forEach(e => e.classList.remove('oye'));
    const p = P[i] && $('v' + parseInt(P[i].v)); if (!p) return; p.classList.add('oye');
    const r = p.getBoundingClientRect(); if (!$('p1').hidden && Date.now() - manual > 5000 && (r.top < 130 || r.bottom > innerHeight - 170)) p.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    $('vozT').textContent = `${api.cita()}:${P[i].v}`;
  }
  const boton = () => { $('vozP').setAttribute('aria-label', suena ? 'Pausar' : 'Seguir'); $('vozP').classList.toggle('son', suena); };
  function dice(n) {
    if (n !== turno || !suena) return; if (i >= P.length) return acaba();
    marca(); const u = new SpeechSynthesisUtterance(P[i].t), { v } = voces(); u.lang = v?.lang || 'es-MX'; if (v) u.voice = v; u.rate = vel();
    u.onend = () => { if (n === turno && suena) { i++; dice(n); } }; u.onerror = e => { if (n === turno && !/interrupted|canceled/.test(e.error)) falla(e.error === 'not-allowed' ? 'El navegador no dejó empezar. Toca otra vez.' : 'No se pudo leer en voz alta en este dispositivo.'); };
    hablando = u; syn.speak(u); // se guarda la referencia: si no, Safari puede perder el aviso de que terminó
  }
  function calla() { turno++; suena = false; if (nat()) nat().calla(); else syn?.cancel(); boton(); }
  function sigue() { const n = ++turno; suena = true; boton(); if (nat()) { marca(); nat().habla(JSON.stringify(P.map(x => x.t)), i, vel()); } else if (syn.speaking || syn.pending) { syn.cancel(); setTimeout(() => dice(n), 60); } else dice(n); }
  function falla(m) { calla(); $('vozT').textContent = m; $('barV').classList.add('fin'); $('vozN').hidden = true; }
  function acaba() { calla(); document.querySelectorAll('#lec .oye').forEach(e => e.classList.remove('oye')); $('vozT').textContent = `Terminó ${api.cita()}`; const s = api.sigue(); $('barV').classList.add('fin'); $('vozN').hidden = !s; $('vozN').textContent = s ? `Escuchar ${s}` : ''; }
  function cierra() { calla(); $('barV').hidden = true; document.body.classList.remove('oyendo'); document.querySelectorAll('#lec .oye').forEach(e => e.classList.remove('oye')); P = []; clave = ''; }
  function empieza(desde1) {
    if (!nat() && !syn) { $('barV').hidden = false; return falla('Este navegador no puede leer en voz alta.'); }
    const L = api.hoja(); if (!L.length) return;
    Strong.cierra(); P = L.flatMap(([v, t]) => trozos(t).map(x => ({ v, t: x }))); clave = api.clave();
    // empieza en el primer versículo que se ve en pantalla
    const y = [...document.querySelectorAll('#lec p[id]')].find(p => p.getBoundingClientRect().bottom > 150)?.querySelector('.nv').dataset.v; i = !desde1 && scrollY > 400 && y ? Math.max(0, P.findIndex(x => String(x.v) === y)) : 0;
    $('barV').hidden = false; $('barV').classList.remove('fin'); $('vozN').hidden = true; document.body.classList.add('oyendo'); manual = 0;
    if (!nat()) { const { hay, v } = voces(); if (hay && !v) return falla('Este dispositivo no tiene una voz en español instalada.'); }
    sigue();
  }
  const salta = d => { const v = P[i]?.v; let k = i; if (d > 0) { while (k < P.length && P[k].v === v) k++; } else { while (k > 0 && P[k - 1].v === v) k--; if (k === i || P[i - 1]?.v !== v) { k = Math.max(0, k - 1); const w = P[k].v; while (k > 0 && P[k - 1].v === w) k--; } } if (k >= P.length) return acaba(); i = k; marca(); if (suena) sigue(); };
  function ini(a) {
    api = a; const et = () => $('vozV').textContent = String(vel()).replace('.', ',') + '×'; et(); syn?.getVoices();
    $('bEsc').onclick = () => { if (!$('barV').hidden && clave === api.clave() && P.length) cierra(); else empieza(false); };
    $('vozP').onclick = () => suena ? calla() : sigue(); $('vozA').onclick = () => salta(-1); $('vozS').onclick = () => salta(1); $('vozX').onclick = cierra;
    $('vozV').onclick = () => { api.ls.set('vel', VEL[(VEL.indexOf(vel()) + 1) % VEL.length]); et(); if (suena) sigue(); };
    $('vozN').onclick = () => { seguir = true; api.avanza(); };
    for (const e of ['wheel', 'touchmove']) addEventListener(e, () => manual = Date.now(), { passive: true });
    addEventListener('pagehide', () => suena && !nat() && calla());
  }
  // al cambiar de capítulo o de versión se calla; si se pidió seguir, empieza el nuevo
  let seguir = false;
  function cambia() { if (P.length || !$('barV').hidden) cierra(); if (seguir) { seguir = false; setTimeout(() => empieza(true), 250); } }
  window.Voz = { ini, cambia, cierra, va: k => { if (suena) { i = k; marca(); } }, acaba: () => suena && acaba(), falla: () => falla('No hay una voz en español lista en este celular. Instálala en Ajustes, en «Salida de texto a voz».'), trozos };
})();
