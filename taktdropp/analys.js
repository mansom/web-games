/* Hittar takten i en låt och gör om den till en bana.
   1. Dela upp ljudet i korta bitar och mät var det plötsligt kommer nytt ljud (anslag).
   2. Räkna ut tempot genom att se efter hur ofta anslagen upprepas.
   3. Lägg ut slagen (1, 2, 3, 4 ...) så att de träffar anslagen så bra som möjligt.
   4. Välj vilka anslag som blir droppar, olika många beroende på svårighetsgrad.
   Fungerar både i webbläsaren (window.Analys) och i Node. */
(function(root){
  'use strict';
  const N = 1024, HOP = 256, BAND = 36;

  /* FFT, bara storleken på varje frekvens */
  function skapaFFT(n){
    const bits = Math.log2(n), rev = new Uint16Array(n), co = new Float32Array(n / 2), si = new Float32Array(n / 2);
    for(let i = 0; i < n; i++){ let r = 0; for(let b = 0; b < bits; b++) if(i >> b & 1) r |= 1 << (bits - 1 - b); rev[i] = r; }
    for(let i = 0; i < n / 2; i++){ co[i] = Math.cos(2 * Math.PI * i / n); si[i] = Math.sin(2 * Math.PI * i / n); }
    const re = new Float32Array(n), im = new Float32Array(n), win = new Float32Array(n);
    for(let i = 0; i < n; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / n);
    return function(x, a, ut){
      for(let i = 0; i < n; i++){ const j = a + i; re[rev[i]] = (j >= 0 && j < x.length ? x[j] : 0) * win[i]; im[i] = 0; }
      for(let s = 2; s <= n; s <<= 1){
        const h = s >> 1, st = n / s;
        for(let i = 0; i < n; i += s) for(let k = 0, w = 0; k < h; k++, w += st){
          const p = i + k, q = p + h, c = co[w], d = si[w], tr = re[q] * c + im[q] * d, ti = im[q] * c - re[q] * d;
          re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
        }
      }
      for(let i = 0; i < n / 2; i++) ut[i] = Math.sqrt(re[i] * re[i] + im[i] * im[i]);
    };
  }

  /* Till mono i ungefär 22 kHz: räcker för takten och går fortare */
  function mono(kanaler, sr){
    const k = Math.max(1, Math.round(sr / 22050)), n = Math.floor(kanaler[0].length / k), ut = new Float32Array(n);
    kanaler.slice(0, 2).forEach(c => { for(let i = 0; i < n; i++){ let s = 0; for(let j = 0; j < k; j++) s += c[i * k + j]; ut[i] += s / k; } });
    return {x:ut, sr:sr / k};
  }
  const andas = () => new Promise(r => setTimeout(r, 0));

  async function anslag(x, sr, framsteg){
    const T = Math.floor(x.length / HOP) + 1, fft = skapaFFT(N), mag = new Float32Array(N / 2), bandAv = new Int16Array(N / 2).fill(-1);
    const fMin = 40, fMax = Math.min(10000, sr / 2 * .95), mitt = new Float32Array(BAND);
    for(let i = 1; i < N / 2; i++){ const f = i * sr / N; if(f >= fMin && f < fMax) bandAv[i] = Math.floor(BAND * Math.log(f / fMin) / Math.log(fMax / fMin)); }
    for(let b = 0; b < BAND; b++) mitt[b] = fMin * Math.pow(fMax / fMin, (b + .5) / BAND);
    let topp = 0; for(let i = 0; i < x.length; i += 7) topp = Math.max(topp, Math.abs(x[i]));
    const skala = topp ? 1 / topp : 1, L = new Float32Array(T * BAND), F = new Float32Array(T * BAND), odf = new Float32Array(T), energi = new Float32Array(T);
    for(let t = 0; t < T; t++){
      fft(x, t * HOP - N / 2, mag);
      let e = 0;
      for(let i = 1; i < N / 2; i++){ const b = bandAv[i]; if(b >= 0){ L[t * BAND + b] += mag[i]; e += mag[i]; } }
      energi[t] = e * skala;
      for(let b = 0; b < BAND; b++) L[t * BAND + b] = Math.log(1 + 3 * L[t * BAND + b] * skala);
      if(t >= 2) for(let b = 0; b < BAND; b++){
        const p = (t - 2) * BAND + b, fore = Math.max(L[p], b ? L[p - 1] : 0, b < BAND - 1 ? L[p + 1] : 0), d = L[t * BAND + b] - fore;
        if(d > 0){ F[t * BAND + b] = d; odf[t] += d; }
      }
      if(t % 1500 === 1499){ if(framsteg) framsteg(t / T); await andas(); }
    }
    // ta bort det som bara är "allmänt ljud" runt omkring, och jämna ut starka och svaga delar
    const w = Math.round(.35 * sr / HOP), W = Math.round(5 * sr / HOP), ut = new Float32Array(T), sum = new Float64Array(T + 1);
    for(let t = 0; t < T; t++) sum[t + 1] = sum[t] + odf[t];
    for(let t = 0; t < T; t++){ const a = Math.max(0, t - w), b = Math.min(T, t + w + 1); ut[t] = Math.max(0, odf[t] - 1.1 * (sum[b] - sum[a]) / (b - a)); }
    const kv = new Float64Array(T + 1); for(let t = 0; t < T; t++) kv[t + 1] = kv[t] + ut[t] * ut[t];
    const allt = Math.sqrt(kv[T] / T) || 1;
    for(let t = 0; t < T; t++){ const a = Math.max(0, t - W), b = Math.min(T, t + W + 1); odf[t] = ut[t] / (.4 * allt + .6 * Math.sqrt((kv[b] - kv[a]) / (b - a))); }
    return {odf, F, mitt, T, energi, fps:sr / HOP};
  }

  function tempo(odf, fps){
    const n = odf.length, maxLag = Math.min(n - 1, Math.ceil(fps * 60 / 45 * 4)), ac = new Float32Array(maxLag + 2);
    const mj = new Float32Array(n); for(let i = 0; i < n; i++) mj[i] = (i ? odf[i - 1] : 0) * .25 + odf[i] * .5 + (i < n - 1 ? odf[i + 1] : 0) * .25;
    for(let l = 1; l <= maxLag; l++){ let s = 0; for(let i = l; i < n; i++) s += mj[i] * mj[i - l]; ac[l] = s / (n - l); }
    const las = l => { const i = Math.floor(l), f = l - i; return i < maxLag ? ac[i] * (1 - f) + ac[i + 1] * f : 0; };
    let bast = 0, bb = 120;
    for(let bpm = 60; bpm <= 200; bpm += .25){
      const l = fps * 60 / bpm, prior = Math.exp(-.5 * Math.pow(Math.log2(bpm / 116) / .55, 2));
      const p = (las(l) + .7 * las(2 * l) + .35 * las(3 * l) + .7 * las(4 * l) + .5 * las(l / 2) + .25 * las(l / 4)) * prior;
      if(p > bast){ bast = p; bb = bpm; }
    }
    return bb;
  }

  /* Lägger ut slagen: bästa vägen genom låten som både träffar anslag och håller jämn takt */
  function hittaSlag(odf, fps, bpm){
    const n = odf.length, P = fps * 60 / bpm, kost = new Float32Array(n), fran = new Int32Array(n).fill(-1), a = Math.round(P * .6), b = Math.round(P * 1.6);
    for(let t = 0; t < n; t++){
      let m = 0, k = -1;
      for(let d = a; d <= b && d <= t; d++){ const q = Math.log(d / P), s = kost[t - d] - 90 * q * q; if(s > m){ m = s; k = t - d; } }
      const o = odf[t] * .5 + ((t ? odf[t - 1] : 0) + (t < n - 1 ? odf[t + 1] : 0)) * .25;
      kost[t] = o + m; fran[t] = k;
    }
    let t = n - 1, bast = -1;
    for(let i = Math.max(0, n - Math.round(P * 2)); i < n; i++) if(kost[i] > bast){ bast = kost[i]; t = i; }
    const ut = []; while(t >= 0){ ut.push(t); t = fran[t]; }
    ut.reverse();
    // finjustera mot anslagen och jämna ut lokalt med en rät linje genom de närmaste slagen
    const fin = ut.map(f => { const p = toppNara(odf, f, 3); return p ? {t:p.t, v:p.v + .05} : {t:f, v:.05}; });
    return ut.map((f, i) => {
      let sw = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
      for(let j = Math.max(0, i - 10); j <= Math.min(ut.length - 1, i + 10); j++){ const v = Math.min(fin[j].v, 3), X = j - i, Y = fin[j].t; sw += v; sx += v * X; sy += v * Y; sxx += v * X * X; sxy += v * X * Y; }
      const d = sw * sxx - sx * sx; return d > 1e-6 ? (sy * sxx - sx * sxy) / d : f;
    });
  }
  function toppNara(odf, f, r){
    let b = -1, v = 0; f = Math.round(f);
    for(let i = Math.max(1, f - r); i <= Math.min(odf.length - 2, f + r); i++) if(odf[i] > v){ v = odf[i]; b = i; }
    if(b < 0) return null;
    const l = odf[b - 1], m = odf[b], h = odf[b + 1], q = l - 2 * m + h, d = q < 0 ? .5 * (l - h) / q : 0;
    return {t:b + Math.max(-.5, Math.min(.5, d)), v:m, i:b};
  }

  /* Vilken ton spelas? Jämför ljudet strax före och strax efter anslaget, och letar efter
     den ton vars grundton och övertoner blev starkast. Bestämmer vilken bana droppen hamnar i. */
  function tonletare(x, sr){
    const M = 4096, fft = skapaFFT(M), fore = new Float32Array(M / 2), efter = new Float32Array(M / 2), LAG = 55, HOG = 91;
    const styrka = (m, f) => { const p = f * M / sr, i = Math.floor(p); return i + 1 < M / 2 ? Math.max(m[i], m[i + 1], m[i - 1] * .7) : 0; };
    return function(t){ // t i sekunder
      const i = Math.round(t * sr);
      fft(x, i - M + 200, fore); fft(x, i + 100, efter);
      for(let k = 0; k < M / 2; k++) efter[k] = Math.sqrt(Math.max(0, efter[k] - .8 * fore[k]));
      let bast = 0, ton = 0, sum = 0;
      for(let n = LAG; n <= HOG; n++){
        const f = 440 * Math.pow(2, (n - 69) / 12), g = styrka(efter, f);
        const v = g + .5 * Math.min(g, styrka(efter, 2 * f)) + .3 * Math.min(g, styrka(efter, 3 * f)) - .3 * styrka(efter, f / 2);
        sum += Math.max(0, v); if(v > bast){ bast = v; ton = n; }
      }
      return {ton, saker:sum ? bast * (HOG - LAG + 1) / sum : 0};
    };
  }

  const JUST = 0; // hur mycket mätningen brukar ligga fel, i bitar (HOP)
  async function analysera(kanaler, sr, framsteg){
    const m = mono(kanaler, sr), A = await anslag(m.x, m.sr, framsteg), fps = A.fps, odf = A.odf;
    const bpm0 = tempo(odf, fps), slag = hittaSlag(odf, fps, bpm0);
    if(slag.length < 8) return {ok:false, bpm:bpm0, slag:[], anslag:[]};
    const steg = slag.slice(1).map((s, i) => s - slag[i]).sort((a, b) => a - b), bpm = 60 * fps / steg[steg.length >> 1];
    // alla tydliga anslag
    const lista = [], tyst = Math.max(.02, .04 * [...A.energi].sort((a, b) => b - a)[Math.floor(A.T * .1)]);
    for(let i = 2; i < A.T - 2; i++){
      if(odf[i] < .35 || A.energi[Math.min(A.T - 1, i + 1)] < tyst) continue;
      let top = true; for(let d = 1; d <= 4; d++) if(odf[i - d] > odf[i] || odf[i + d] >= odf[i]) { top = false; break; }
      if(top){ const p = toppNara(odf, i, 0); lista.push({f:p.t, i, v:p.v}); }
    }
    // var i takten hamnar varje anslag? 0 = på slaget, 1 = mitt emellan, 2 = fjärdedelar (eller trioler)
    let j = 0; const tre = [0, 0];
    lista.forEach(o => {
      while(j < slag.length - 2 && slag[j + 1] <= o.f) j++;
      const P = slag[j + 1] - slag[j]; o.pos = j + (o.f - slag[j]) / P; o.P = P;
      const q = o.pos - Math.floor(o.pos);
      if(Math.min(Math.abs(q - 1 / 3), Math.abs(q - 2 / 3)) < .05) tre[1] += o.v;
      if(Math.min(Math.abs(q - .25), Math.abs(q - .5), Math.abs(q - .75)) < .05) tre[0] += o.v;
    });
    const triol = tre[1] > tre[0] * 1.5, del = triol ? 3 : 4;
    const bra = [];
    lista.forEach(o => {
      const g = Math.round(o.pos * del), fel = (o.pos - g / del) * o.P / fps; // sekunder från rutnätet
      if(Math.abs(fel) > .045) return;
      const u = ((g % del) + del) % del;
      const nod = {ruta:g, niva:u === 0 ? 0 : (triol || u === 2 ? 1 : 2), v:o.v, i:o.i,
        t:((Math.abs(fel) < .028 ? o.f - fel * fps : o.f) - JUST) / fps, ton:0, saker:0};
      const f = bra[bra.length - 1];
      if(f && f.ruta === g){ if(nod.v > f.v) bra[bra.length - 1] = nod; } else if(nod.t > .05) bra.push(nod);
    });
    // vilket slag är "ettan"? Den med mest nytt ljud, särskilt i basen
    const ettor = [0, 0, 0, 0];
    bra.forEach(o => { if(o.niva === 0){ let bas = 0; for(let b = 0; b < BAND; b++) if(A.mitt[b] < 160) bas += A.F[o.i * BAND + b]; ettor[(o.ruta / del) % 4] += o.v * .3 + bas; } });
    const etta = ettor.indexOf(Math.max(...ettor));
    bra.forEach(o => { o.taktslag = o.niva === 0 ? ((o.ruta / del - etta) % 4 + 4) % 4 : -1; o.takt = Math.floor((o.ruta / del - etta) / 4); });
    const leta = tonletare(m.x, m.sr);
    for(let i = 0; i < bra.length; i++){ Object.assign(bra[i], leta(bra[i].t)); if(i % 40 === 39) await andas(); }
    return {ok:bra.length > 12, bpm, triol, slag:slag.map(s => (s - JUST) / fps), anslag:bra};
  }

  /* Svårighetsgrader: hur många banor, hur tätt, och hur många droppar per sekund */
  const GRADER = {
    dugg:{banor:3, gap:.44, vikt:[1, .55, 0], persek:1.5},
    regn:{banor:4, gap:.27, vikt:[1, .6, 0], persek:2.2},
    os:{banor:4, gap:.15, vikt:[1, .85, .6], persek:3.7, dubbel:true}
  };
  function gorBana(an, grad){
    const G = GRADER[grad], valda = [], P = 60 / an.bpm, takter = {};
    an.anslag.forEach(o => {
      const p = G.vikt[o.niva] * o.v * (o.taktslag === 0 ? 1.3 : o.taktslag === 2 ? 1.1 : 1);
      if(p < .35) return;
      (takter[o.takt] = takter[o.takt] || []).push({o, p});
    });
    Object.keys(takter).forEach(k => {
      const min = G.gap, tagna = [], max = Math.max(2, Math.round(G.persek * P * 4));
      takter[k].sort((a, b) => b.p - a.p).forEach(c => {
        if(tagna.length < max && tagna.every(q => Math.abs(q.t - c.o.t) >= min)) tagna.push(c.o);
      });
      valda.push(...tagna);
    });
    valda.sort((a, b) => a.t - b.t);
    const rena = valda.filter((o, i) => !i || o.t - valda[i - 1].t >= G.gap * .7);
    // rytm: om många droppar i rad kommer exakt lika tätt tas den svagaste bort, så att det blir en liten paus
    const LANGST = {dugg:4, regn:6, os:12}[grad];
    for(let i = 2, lika = 1; i < rena.length; i++){
      const a = rena[i].t - rena[i - 1].t, b = rena[i - 1].t - rena[i - 2].t;
      lika = Math.abs(a - b) < .04 ? lika + 1 : 1;
      if(lika >= LANGST){
        let svag = i - 1; for(let j = i - LANGST + 2; j < i; j++) if(rena[j].v * (rena[j].taktslag === 0 ? 2 : 1) < rena[svag].v * (rena[svag].taktslag === 0 ? 2 : 1)) svag = j;
        rena.splice(svag, 1); i = Math.max(1, svag); lika = 1;
      }
    }
    // låga toner till vänster, höga till höger. Samma ton hamnar alltid i samma bana.
    const antal = {}, sakra = rena.filter(o => o.saker >= 2.5), noter = [];
    (sakra.length > 8 ? sakra : rena).forEach(o => { antal[o.ton] = (antal[o.ton] || 0) + 1; });
    const toner = Object.keys(antal).map(Number).sort((a, b) => a - b), tot = toner.reduce((s, n) => s + antal[n], 0), plats = {};
    let sum = 0; toner.forEach(n => { plats[n] = Math.min(G.banor - 1, Math.floor((sum + antal[n] / 2) / tot * G.banor)); sum += antal[n]; });
    const starka = rena.map(o => o.v).sort((a, b) => b - a)[Math.floor(rena.length * .35)] || 9;
    let forra = 1;
    rena.forEach(o => {
      let b = forra; // osäker ton (till exempel bara trummor): stanna kvar
      if(o.ton in plats) b = plats[o.ton];
      forra = b;
      noter.push({t:o.t, bana:b});
      if(G.dubbel && o.taktslag === 0 && o.v >= starka) noter.push({t:o.t, bana:(b + 2) % G.banor});
    });
    return {banor:G.banor, noter};
  }

  root.Analys = {analysera, gorBana, GRADER};
})(typeof window !== 'undefined' ? window : module.exports);
