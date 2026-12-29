// Responde preguntas escritas por la persona, en su propio dispositivo: sin IA, sin cuenta y sin servidor.
// Busca entre las preguntas ya preparadas y los comentarios de los 1.189 capítulos (res/i.json).
(raiz => {
  const TIL = { á: 'a', à: 'a', ä: 'a', â: 'a', é: 'e', è: 'e', ë: 'e', ê: 'e', í: 'i', ì: 'i', ï: 'i', î: 'i', ó: 'o', ò: 'o', ö: 'o', ô: 'o', ú: 'u', ù: 'u', ü: 'u', û: 'u' };
  const norma = s => s.normalize('NFC').toLowerCase().replace(/[áàäâéèëêíìïîóòöôúùüû]/g, x => TIL[x]);
  const VACIAS = new Set(`a al algo alguien algun alguna algunos aqui asi aun ante bien cada como con cual cuales cuando cuanto cuantos cuantas de del desde donde dos e el ella ellas ellos en entre era eran es esa ese eso esta estan estar este esto estos estas fue fueron ha haber habia hace hacer hacia hago han hasta hay he la las le les lo los mas me mi mis mucho mucha muchos muchas malo mala tengo tenia tenian tuvo estoy estamos dar da muy nada nadie ni no nos o otra otras otro otros para pero por porque pues que quien quienes quiere quiso se segun ser si sin sobre solo son soy su sus tal tambien tan tanto te tengo tiene tienen todo toda todos todas tu tus u un una uno unos unas va ya yo dice dicen decir dijo significa significado explicame explica saber quisiera quiero puedo puede pueden podemos podria debo debe deben realmente verdad biblia biblico biblica segun versiculo versiculos capitulo libro cristiano cristianos cristiana pecado`.split(' '));
  const DEBILES = new Set(['pecado', 'cristiano', 'cristianos', 'cristiana', 'biblia', 'verdad', 'dios']); // cuentan poco, pero cuentan si no hay otra cosa
  // palabras que la gente usa y su equivalente en los textos de la app
  const IGUAL = `satanas diablo demonio demonios lucifer|casar casarse caso casarme casamiento matrimonio esposa esposo marido boda novia novio|divorcio divorciar divorciarse divorciarme separarse separarme|infierno condenacion condenado condenados|orar oracion rezar rezo oro|diezmo diezmar diezmos ofrenda ofrendar|tatuaje tatuajes tatuar tatuarse tatuarme|vino alcohol beber cerveza tomar borracho emborracharse embriagarse licor|cerdo puerco jamon tocino|bautismo bautizar bautizarse bautizarme bautizado bautizo|ansiedad preocupacion preocupado angustia angustiado estres nervios ansioso depresion deprimido triste tristeza|morir morimos muerte muere muertos muerto fallecer fallecidos|regresar regreso volver volvera vuelve venida vendra viene vienen|sufrir sufrimiento sufre dolor mal males desgracias|sanar sana sanidad curar cura enfermedad enfermo enfermedades|perdonar perdon perdona perdonado perdonarme|imagenes imagen idolos idolo estatuas santos|extraterrestres ovnis|salvacion salvar salvo salvarme salvarse salva|jesus cristo jesucristo|nacer nacido nacio nacimiento|navidad diciembre|gigantes nefilim|elegir elige escoge escoger eleccion predestinacion predestinados|obras|fin mundo|666 bestia anticristo|juzgar juicio juzgues|angeles angel|lenguas|cena eucaristia comunion santa|arrebatamiento rapto|empezar empiezo comenzar comienzo leer lectura|canon apocrifos catolica|resucito resurreccion resucitar|fe creer creencia|gracia|muerto espiritus espiritista hablar`.split('|').map(g => g.split(' '));
  // raíz aproximada de una palabra en español
  const raizDe = w => { if (w.length < 5) return w; let r = w.replace(/s$/, ''); r = r.replace(/(?:amiento|imiento|aciones|acion|adora|ador|antes|ante|mente|iendo|ando|aron|ieron|aban|aba|ados|ado|ada|idos|ido|ida|amos|emos|imos|ar|er|ir|ia|an|en|on|io|a|e|o)$/, ''); return r.length < 3 ? w.slice(0, 4) : r; };
  const grupo = new Map(); IGUAL.forEach((g, i) => g.forEach(w => { if (!grupo.has(w)) grupo.set(w, '=' + i); }));
  const ideas = (s, todo) => (norma(s).match(/[a-zñ]+|\d{3}/g) || []).filter(w => todo || !VACIAS.has(w)).map(w => grupo.get(w) || raizDe(w));

  // señales de que la persona puede estar en peligro: primero la ayuda, no una lista de resultados
  const PELIGRO = /\b(suicid\w*|matarme|quitarme la vida|quitar(se)? la vida|(quiero|quisiera|deseo|ganas de|mejor) (ya )?(morir(me)?|desaparecer|no vivir)|no quiero (seguir )?(vivir|viviendo)|(hacerme|me hago|hacerme mucho|me quiero hacer) da[nñ]o|cortarme|acabar con (todo|mi vida)|mejor (estar )?muert[oa])\b/;
  const VIOLENCIA = /\b(me (pega|golpea|maltrata|viola|violo|abusa|abuso|amenaza|toca)|(esposo|marido|pareja|novio|padre|papa|esposa|mama) me (pega|golpea|maltrata|amenaza)|abus(o|an|aron) de mi)\b/;
  const alerta = q => { const n = norma(q); return PELIGRO.test(n) ? 'vida' : VIOLENCIA.test(n) ? 'violencia' : ''; };

  function prepara(I) {
    const E = [...I.p.map(x => ({ t: 'p', b: x[0], c: x[1], r: x[2], k: x[3], v: x[4], q: x[5], A: new Set(ideas(x[5], 1)), S: new Set(ideas(x[7] || '', 1)), B: new Set(ideas(x[6], 1)) })), ...I.c.map(x => ({ t: 'c', b: x[0], c: x[1], r: x[2], q: x[3], a: x[4], A: new Set(ideas(x[3], 1)), S: new Set(), B: new Set(ideas(x[4], 1)) }))];
    const df = new Map(); E.forEach(e => new Set([...e.A, ...e.S, ...e.B]).forEach(w => df.set(w, (df.get(w) || 0) + 1)));
    return { E, idf: w => Math.log(1 + E.length / (1 + (df.get(w) || 0))), hay: w => df.has(w) };
  }
  // lugar: [libro, capítulo] que se está leyendo; da un poco de ventaja a ese capítulo
  function busca(X, q, lugar, max = 4) {
    let Q = [...new Set(ideas(q))]; if (!Q.length) Q = [...new Set((norma(q).match(/[a-zñ]+/g) || []).filter(w => DEBILES.has(w)).map(raizDe))];
    if (!Q.length) return [];
    const P = Q.map(w => [w, X.idf(w)]), total = P.reduce((a, x) => a + x[1], 0), R = [];
    for (const e of X.E) {
      let s = 0, cub = 0, tit = 0; for (const [w, p] of P) { const a = e.A.has(w), o = !a && e.S.has(w), b = e.B.has(w); if (a || o || b) cub += p; if (a) tit = Math.max(tit, p); s += p * ((a ? (e.t === 'p' ? 2.7 : 1.4) : o ? 1.9 : 0) + (b ? (a || o ? .4 : 1) : 0)); }
      const co = cub / total; if (co < (e.t === 'p' || tit > 5 ? .45 : .65)) continue;
      s *= co * co * (e.t === 'p' ? 1.35 : 1) * (lugar && e.b === lugar[0] ? (e.c === lugar[1] ? 1.5 : 1.08) : 1);
      R.push([s, co, e]);
    }
    R.sort((a, b) => b[0] - a[0]); if (!R.length) return [];
    const top = R[0][0]; const ya = new Set(); return R.filter(x => x[0] > top * .42 && (x[2].t === 'p' || !ya.has(x[2].b + x[2].c)) && ya.add(x[2].b + x[2].c + (x[2].t === 'p' ? x[2].k + 'p' : ''))).slice(0, max).map(([s, co, e]) => ({ ...e, s, co }));
  }
  // palabras útiles de la pregunta, para seguir buscando en la Biblia
  const claves = q => { const o = q.normalize('NFC').match(/[a-záéíóúüñ]+/gi) || []; return [...new Set(o.filter(w => w.length > 2 && !VACIAS.has(norma(w))).map(w => w.toLowerCase()))].slice(0, 3); };
  raiz.Responde = { prepara, busca, claves, alerta };
})(typeof window === 'undefined' ? globalThis : window);
