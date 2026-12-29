// Plan de lectura: avanza al ritmo de cada persona (nunca «atrasado») y, en la app de Android, avisa una vez al día.
(() => {
  const $ = i => document.getElementById(i);
  const E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const HIST = 'GEN1 GEN3 GEN7 GEN12 GEN22 GEN28 GEN37 GEN45 EXO3 EXO12 EXO14 EXO20 NUM14 JOS6 JDG7 RUT1 1SA17 2SA7 2SA12 PSA51 1KI18 ISA53 JER31 2KI25 DAN6 NEH8 LUK2 MAT5 MRK4 LUK15 JHN3 JHN11 MAT26 LUK23 JHN20 ACT2 ACT9 ROM8 1CO13 REV21'.split(' ').map(x => [x.slice(0, 3), +x.slice(3)]);
  const PLANES = [
    { id: 'juan', n: 'Juan en 21 días', d: 'Un capítulo al día para conocer a Jesús. Ideal para empezar.', t: 21, l: ['JHN'] },
    { id: 'historia', n: 'La historia de la Biblia en 40 días', d: 'Cuarenta capítulos clave, de la creación al cielo nuevo.', t: 40, c: HIST },
    { id: 'evangelios', n: 'Los cuatro Evangelios en 30 días', d: 'Mateo, Marcos, Lucas y Juan, unos tres capítulos al día.', t: 30, l: ['MAT', 'MRK', 'LUK', 'JHN'] },
    { id: 'salmos', n: 'Salmos y Proverbios en 60 días', d: 'Oración y sabiduría para cada día.', t: 60, l: ['PSA', 'PRO'] },
    { id: 'nt', n: 'El Nuevo Testamento en 90 días', d: 'De Mateo a Apocalipsis, unos tres capítulos al día.', t: 90, r: [39, 66] },
    { id: 'ano', n: 'Toda la Biblia en un año', d: 'De Génesis a Apocalipsis, unos tres o cuatro capítulos al día.', t: 365, r: [0, 66] }
  ];
  let api = {}, W = null; const dias = {};
  const de = id => PLANES.find(p => p.id === id), S = () => { const s = api.ls.get('q-plan'); return s && de(s.id) ? { p: {}, ...s } : { ...(s || {}), id: '', p: s?.p || {} }; };
  const hoy = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const cl = ([b, c]) => `${b}-${c}`, cita = ([b, c]) => `${api.nombre(b)} ${c}`;
  // agrupa los de un mismo libro: «Mateo 5 a 7»
  const junta = D => { const o = []; for (const [b, c] of D) { const u = o.at(-1); if (u && u[0] === b && u[2] === c - 1) u[2] = c; else o.push([b, c, c]); } return o.map(([b, a, z]) => `${api.nombre(b)} ${a}${z > a ? (z === a + 1 ? ' y ' : ' a ') + z : ''}`).join(', '); };
  async function reparto(id) {
    if (dias[id]) return dias[id]; const p = de(id); W ??= await (await api.trae('str/c.json')).json();
    const O = api.orden(), L = p.c || (p.l || O.slice(...p.r)).flatMap(b => W[b].map((_, k) => [b, k + 1])); if (L.length === p.t) return dias[id] = L.map(x => [x]);
    // reparte por cantidad de versículos, para que los días cuesten parecido
    const w = L.map(([b, c]) => W[b][c - 1]), T = w.reduce((a, x) => a + x, 0), D = []; let k = 0, ac = 0;
    for (let i = 1; i <= p.t; i++) { const d = []; do { d.push(L[k]); ac += w[k++]; } while (k < L.length - (p.t - i) && (i === p.t || ac + w[k] / 2 <= T * i / p.t)); D.push(d); }
    return dias[id] = D;
  }
  // el estado del plan: día que toca, si lo de hoy ya está y qué viene después
  async function estado() {
    const s = S(); if (!s.id) return null; const D = await reparto(s.id), h = s.p[s.id] || {}, lleno = d => d.every(x => h[cl(x)]), n = D.findIndex(d => !lleno(d)), ult = n < 0 ? D.length - 1 : n - 1;
    const cuando = ult >= 0 ? Math.max(...D[ult].map(x => h[cl(x)])) : 0, listo = n < 0 || (cuando && hoy(cuando) === hoy() && !D[n].some(x => h[cl(x)]));
    return { s, p: de(s.id), D, h, n, listo, fin: n < 0, falta: n < 0 ? null : D[n].find(x => !h[cl(x)]) };
  }
  function guarda(s) { s.at = Date.now(); api.ls.set('q-plan', s); api.sube('q-plan', s); }
  async function avisa() { // deja programado en Android el aviso con la lectura que toca
    const A = window.Android; if (!A?.aviso) return; const e = await estado().catch(() => null), a = S().av;
    if (!e || e.fin || !a) A.sinAviso(); else A.aviso(a[0], a[1], `Día ${e.n + 1}: ${junta(e.D[e.n])}`, `leer-${cl(e.falta)}`, e.listo ? hoy() : '');
  }
  async function lee(x, si) { const s = S(); if (!s.id) return; const h = s.p[s.id] ??= {}; if (si) h[cl(x)] = Date.now(); else delete h[cl(x)]; guarda(s); avisa(); await pinta(); }

  // ---------- en el lector ----------
  let n = 0;
  async function pinta() {
    const k = ++n, l = api.lugar(); if (!l) { if (!$('vP').hidden) ver(); return; }
    const e = await estado().catch(() => null); if (k !== n || !api.lugar()) return;
    const dia = e ? e.D.findIndex(d => d.some(x => cl(x) === cl(l))) : -1, esHoy = e && !e.fin && dia === e.n, ya = e && !!e.h[cl(l)];
    $('hoyC').hidden = !e || e.listo || esHoy; if (!$('hoyC').hidden) $('hoyC').innerHTML = `<span><small>Día ${e.n + 1} de ${e.D.length}</small>Hoy te toca ${E(cita(e.falta))}</span><i>Leer</i>`, $('hoyC').href = `#leer-${cl(e.falta)}`;
    if (dia < 0) { $('planF').innerHTML = ''; return; }
    const sig = ya && !e.listo && dia === e.n ? e.falta : null;
    $('planF').innerHTML = `<p><b>${ya ? 'Capítulo leído' : esHoy ? 'Lectura de hoy' : `Día ${dia + 1} de tu plan`}</b><span>${E(e.p.n)}</span></p>${ya ? `<button data-no>Desmarcar</button>${sig ? `<a class="ira" href="#leer-${cl(sig)}">Sigue ${E(cita(sig))}</a>` : e.fin ? '<a class="ira" href="#plan">¡Terminaste el plan!</a>' : e.listo ? '<a class="ira" href="#plan">Listo por hoy</a>' : ''}` : '<button class="pri" data-si>Marcar como leído</button>'}`;
  }

  // ---------- pantalla del plan ----------
  let adelanta = '', elige = false;
  async function ver() {
    let e; try { e = await estado(); } catch { $('pla').innerHTML = '<p>No se pudo abrir el plan. Revisa tu conexión.</p>'; return; }
    if (!e || elige) { const p = S().p; $('pla').innerHTML = `<h2>Elige un plan</h2><p>Vas a tu ritmo: si un día no puedes, el plan te espera.</p><div class="pls">${PLANES.map(x => { const k = Object.keys(p[x.id] || {}).length; return `<article><h3>${E(x.n)}</h3><p>${E(x.d)}</p><button class="pri" data-pl="${x.id}">${k ? 'Seguir' : 'Empezar'}</button></article>`; }).join('')}</div>${e ? '<button data-vuelve>Volver a mi plan</button>' : ''}`; return; }
    const N = e.D.length, hechos = e.fin ? N : e.n, pct = Math.round(hechos / N * 100), tarde = e.listo && !e.fin && adelanta !== hoy(), d = e.fin ? [] : e.D[e.n], av = e.s.av, And = !!window.Android?.aviso;
    const fila = x => `<li><button class="tic" data-m="${cl(x)}" aria-pressed="${!!e.h[cl(x)]}" aria-label="${E(cita(x))} leído"></button><a href="#leer-${cl(x)}">${E(cita(x))}</a></li>`;
    $('pla').innerHTML = `<h2>${E(e.p.n)}</h2><div class="pbar" role="img" aria-label="${hechos} de ${N} días"><i style="width:${pct}%"></i></div><p class="small">${hechos} de ${N} días completos</p>
      <div class="hoy">${e.fin ? '<h3>¡Terminaste el plan!</h3><p>Llegaste hasta el final. Puedes empezar otro cuando quieras.</p>' : tarde ? `<h3>Listo por hoy</h3><p>Mañana te toca ${E(junta(d))}.</p><button data-ade>Leerlo ahora</button>` : `<h3>Día ${e.n + 1}</h3><ul>${d.map(fila).join('')}</ul>`}</div>
      ${And ? `<div class="avi"><label for="avH"><b>Aviso diario</b><span>Te recuerda la lectura en el celular.</span></label><input type="time" id="avH" value="${av ? av.map(y => String(y).padStart(2, '0')).join(':') : '08:00'}"><button data-av aria-pressed="${!!av}">${av ? 'Quitar aviso' : 'Activar aviso'}</button><p class="small" id="avE" role="status">${!av ? '' : window.Android.puede?.() === false ? 'Falta tu permiso: en los ajustes del celular, permite las notificaciones de esta app.' : 'Aviso activado.'}</p></div>` : window.Pagina?.aviso?.() ?? '<p class="small">El aviso diario funciona en la app de Android.</p>'}
      <details class="tod"><summary>Ver todos los días</summary><ol>${e.D.map((x, i) => `<li${i < hechos || x.every(y => e.h[cl(y)]) ? ' class="ok"' : ''}><a href="#leer-${cl(x.find(y => !e.h[cl(y)]) || x[0])}"><small>Día ${i + 1}</small>${E(junta(x))}</a></li>`).join('')}</ol></details>
      <div class="acm"><button data-otro>Cambiar de plan</button><button data-cero>Empezar de cero</button></div>`;
  }
  function ini(a) {
    api = a;
    $('planF').onclick = e => { const l = api.lugar(); if ('si' in e.target.dataset) lee(l, true); else if ('no' in e.target.dataset) lee(l, false); };
    $('bPla').onclick = () => location.hash = 'plan';
    $('pla').onclick = e => {
      const b = e.target.closest('button'), d = b?.dataset; if (!d) return; const s = S();
      if (d.pl) { s.id = d.pl; s.p[d.pl] ??= {}; elige = false; guarda(s); avisa(); ver(); scrollTo(0, 0); }
      else if (d.m) { const [k, c] = d.m.split('-'); lee([k, +c], b.getAttribute('aria-pressed') !== 'true').then(() => $('pla').querySelector(`[data-m="${d.m}"]`)?.focus()); }
      else if ('ade' in d) { adelanta = hoy(); ver(); } else if ('otro' in d) { elige = true; ver(); scrollTo(0, 0); } else if ('vuelve' in d) { elige = false; ver(); }
      else if ('cero' in d) { if (!d.seguro) { d.seguro = 1; b.textContent = '¿Borrar lo marcado? Toca otra vez'; return; } s.p[s.id] = {}; guarda(s); avisa(); ver(); }
      else if ('av' in d) { if (s.av) { s.av = null; guarda(s); avisa(); ver(); } else { const [h, m] = $('avH').value.split(':').map(Number); if (!(h >= 0)) return; s.av = [h, m]; guarda(s); window.Android.permiso(); avisa().then(ver); } }
    };
    $('pla').onchange = e => { if (e.target.id !== 'avH') return; const s = S(); if (!s.av || !e.target.value) return; s.av = e.target.value.split(':').map(Number); guarda(s); avisa(); };
    avisa();
  }
  window.Plan = { ini, pinta, ver: () => { elige = false; ver(); }, reparto, PLANES };
})();
