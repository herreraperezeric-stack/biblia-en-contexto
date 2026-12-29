// Un versículo como imagen, con el diseño de la app. Se dibuja en el dispositivo; en Android se comparte con el menú del sistema.
(() => {
  const $ = i => document.getElementById(i), W = 1080, H = 1350;
  const EST = { g: { n: 'Granate', f: '#8a1538', o: ['#b93458', '#93203f', '#7a1230'], t: '#fff', r: '#ffd3dc', a: 1 }, c: { n: 'Claro', f: '#fff', o: ['#f8e4e9', '#f3d3db', '#ecc0cb'], t: '#25101a', r: '#a3133d', a: .95 }, t: { n: 'Verde azulado', f: '#00616f', o: ['#1b8594', '#0b7080', '#00525e'], t: '#fff', r: '#bdf1f7', a: 1 } };
  // la 1909 abre cada capítulo en mayúsculas y pone el título del salmo dentro del versículo 1
  const baja = t => t.replace(/^([¡¿(]*)((?:A )?)([A-ZÁÉÍÓÚÑ])([A-ZÁÉÍÓÚÑ]+)(?=[ ,](?![A-ZÁÉÍÓÚÑ]{2}))/, (m, s, a, p, r) => s + a + (a && p === 'T' ? 't' : p) + r.toLowerCase());
  const limpia = (t, c) => { if (/^Salmos? \d+:1$/.test(c)) { const k = t.search(/[.:)?!] [¡¿(]*(?:A )?[A-ZÁÉÍÓÚÑ]{2}/); if (k > 0) t = t.slice(k + 2); } return baja(t); };
  let api = {}, x = null, blob = null, n = 0;
  const carga = u => new Promise((s, e) => { const i = new Image(); i.onload = () => s(i); i.onerror = e; i.src = u; });
  function parte(g, t, w) { const L = []; let l = ''; for (const p of t.split(' ')) { const m = l ? l + ' ' + p : p; if (g.measureText(m).width > w && l) { L.push(l); l = p; } else l = m; } L.push(l); return L; }
  async function dibuja() {
    const k = ++n, e = EST[api.ls.get('imgE')] || EST.g, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    try { await Promise.all(['500 60px Literata', '700 44px Onest', '500 30px Onest'].map(f => document.fonts.load(f, 'Jesús'))); } catch { /* letra del sistema */ }
    g.fillStyle = e.f; g.fillRect(0, 0, W, H);
    // las mismas lomas del encabezado, en la parte de abajo
    const lomas = ['M0 74C180 14 330 40 520 52S880 6 1200 62V180H0Z', 'M0 116C300 78 720 104 1200 104V180H0Z', 'M0 154C400 138 800 146 1200 150V180H0Z'];
    g.save(); g.translate(0, H - 300); g.scale(W / 1200, 300 / 180); lomas.forEach((p, i) => { g.fillStyle = e.o[i]; g.fill(new Path2D(p)); }); g.restore();
    let alto = 150;
    if (x.dib) try { const s = x.dib.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" '), i = await carga('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s)); if (e === EST.c) { g.fillStyle = '#8a1538'; g.beginPath(); g.arc(W / 2, 252, 143, 0, 7); g.fill(); } g.globalAlpha = e.a; g.drawImage(i, (W - 330) / 2, 84, 330, 330); g.globalAlpha = 1; alto = 450; } catch { /* sin dibujo */ }
    const t = `«${x.t.replace(/[\s,;:.]+$/, '')}»`; let z = 84, L; const hueco = H - 350 - alto; // el texto ocupa lo que haya, sin pasarse
    do { z -= 2; g.font = `500 ${z}px Literata, Georgia, serif`; L = parte(g, t, W - 180); } while (z > 28 && L.length * z * 1.36 > hueco);
    g.fillStyle = e.t; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; let y = alto + (hueco - L.length * z * 1.36) / 2 + z; for (const l of L) { g.fillText(l, W / 2, y); y += z * 1.36; }
    g.fillStyle = e.r; g.font = '700 46px Onest, sans-serif'; g.fillText(x.c, W / 2, H - 262);
    g.fillStyle = e === EST.c ? '#7a2a42' : '#fff'; g.font = '500 28px Onest, sans-serif'; g.fillText(`${x.v}  ·  Biblia en contexto`, W / 2, H - 52);
    if (k !== n) return; blob = await new Promise(s => c.toBlob(s, 'image/png')); const u = c.toDataURL('image/png'); if (k !== n) return;
    $('imgV').src = u; $('imgV').alt = `${x.c}: ${x.t}`; $('imgE').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', EST[b.dataset.e] === e)); $('imgS').disabled = false;
  }
  const archivo = () => new File([blob], x.c.replace(/[^\p{L}\d]+/gu, '-') + '.png', { type: 'image/png' });
  function abre(d) {
    x = { ...d, t: limpia(d.t, d.c) }; $('imgS').disabled = true; $('imgM').textContent = ''; $('imgV').removeAttribute('src'); $('imgD').showModal(); dibuja();
    let puede = !!window.Android?.comparte; if (!puede) try { puede = !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] }); } catch { /* no */ }
    $('imgS').hidden = !puede; $('imgH').hidden = false; $('imgH').textContent = puede ? 'También puedes mantener presionada la imagen para guardarla.' : 'Mantén presionada la imagen para guardarla o compartirla. En la computadora, haz clic derecho.';
  }
  function ini(a) {
    api = a; $('imgE').innerHTML = Object.entries(EST).map(([k, e]) => `<button data-e="${k}" aria-label="${e.n}" title="${e.n}" style="background:${e.f}"></button>`).join('');
    $('imgE').onclick = e => { const k = e.target.dataset.e; if (k) { api.ls.set('imgE', k); dibuja(); } };
    $('imgS').onclick = async () => {
      if (window.Android?.comparte) { window.Android.comparte($('imgV').src.split(',')[1], `${x.c} (${x.v})`); return; }
      try { await navigator.share({ files: [archivo()], text: x.c }); } catch (e) { if (e.name !== 'AbortError') { $('imgS').hidden = true; $('imgH').textContent = 'Aquí no se puede compartir directamente. Mantén presionada la imagen para guardarla.'; } }
    };
  }
  window.Imagen = { ini, abre, limpia };
})();
