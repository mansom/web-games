/* Alla låtar. Pianolåtarna är gjorda i kod: kompet räknas ut till vanligt ljud (samples), och
   melodin är en lista med toner som spelaren själv spelar. Sex toner per låt, en burk för varje. */
(function(root){
  'use strict';
  let SR = 44100; // ändras till samma som enhetens ljud (oftast 48000), annars låter det burkigt på iPad
  const STEG = {C:0, D:2, E:4, F:5, G:7, A:9, B:11};
  function freq(n){ // "F#4" -> Hz
    const m = /^([A-G])(#?)(\d)$/.exec(n);
    return 440 * Math.pow(2, (STEG[m[1]] + (m[2] ? 1 : 0) + (+m[3] + 1) * 12 - 69) / 12);
  }
  /* "C4:1 -:.5 E4:.5" -> [{slag, namn, langd}], strecket är paus */
  function melodi(text, start){
    let p = start || 0; const ut = [];
    text.trim().split(/\s+/).forEach(tok => {
      if(tok === '|') return;
      const d = tok.split(':'), l = +d[1];
      if(d[0] !== '-') ut.push({slag:p, namn:d[0], langd:l});
      p += l;
    });
    return ut;
  }
  const ACKORD = {
    C:['C3','E4','G4','C5'], G:['G2','D4','G4','B4'], F:['F2','C4','F4','A4'], D:['D3','D4','F#4','A4'],
    Em:['E2','E4','G4','B4'], Am:['A2','C4','E4','A4'], Dm:['D3','D4','F4','A4'], E:['E2','E4','G#4','B4']
  };

  function Mixer(sek, bpm){
    const n = Math.ceil(sek * SR), L = new Float32Array(n), R = new Float32Array(n), eko = new Float32Array(n);
    let fro = 12345;
    const slump = () => { fro = (fro * 1103515245 + 12345) & 0x7fffffff; return fro / 0x40000000 - 1; };
    /* Samma ton låter likadant varje gång, så den räknas bara ut en gång (nyckel) och kopieras sedan in */
    const sparat = {};
    function lagg(nyckel, v, t, langd, pan, ekoniva, fn){
      let ljud = sparat[nyckel];
      if(!ljud){ const k = Math.ceil(langd * SR); ljud = sparat[nyckel] = new Float32Array(k); for(let i = 0; i < k; i++) ljud[i] = fn(i / SR); }
      const a = Math.round(t * SR), m = Math.min(n - a, ljud.length);
      const gl = Math.cos((pan + 1) * Math.PI / 4) * v, gr = Math.sin((pan + 1) * Math.PI / 4) * v, ge = ekoniva * v;
      for(let i = 0; i < m; i++){ const q = ljud[i]; L[a+i] += q * gl; R[a+i] += q * gr; if(ge) eko[a+i] += q * ge; }
    }
    const TAU = Math.PI * 2, slag = 60 / bpm;
    const M = {
      slag,
      bas(t, l, f, v){ let fas = 0, y = 0; const d = Math.min(l, .9);
        lagg('bas' + f.toFixed(2) + '/' + d.toFixed(3), v, t, d, 0, 0, s => { fas += f / SR; fas -= fas | 0; const saw = fas * 2 - 1; y += (saw - y) * (.05 + .12 * Math.exp(-s * 14));
          return (y * .7 + Math.sin(TAU * f * s) * .5) * Math.min(1, s * 300) * Math.min(1, (d - s) * 40) * Math.exp(-s * 1.5); }); },
      klink(t, f, v, pan){ // marimba-aktig
        lagg('klink' + f.toFixed(2), v, t, .7, pan || 0, .35, s => (Math.sin(TAU * f * s) * Math.exp(-s * 6) + .2 * Math.sin(TAU * f * 3.93 * s) * Math.exp(-s * 22) + .03 * Math.sin(TAU * f * 9.2 * s) * Math.exp(-s * 45)) * Math.min(1, s * 900)); },
      flojt(t, l, f, v, pan){ const d = l * .92 + .08;
        lagg('flojt' + f.toFixed(2) + '/' + d.toFixed(3), v, t, d, pan || 0, .3, s => { const vib = 1 + .004 * Math.sin(TAU * 5.2 * s) * Math.min(1, s * 3), x = TAU * f * vib * s;
          return (Math.sin(x) + .28 * Math.sin(2 * x) + .16 * Math.sin(3 * x)) * Math.min(1, s * 90) * Math.min(1, (d - s) * 14); }); },
      stick(t, l, f, v, pan){ let fas = 0, y = 0; const d = Math.min(l * .85, .5); // synt med mer bett
        lagg('stick' + f.toFixed(2) + '/' + d.toFixed(3), v, t, d, pan || 0, .25, s => { fas += f / SR; fas -= fas | 0; const sq = fas < .35 ? 1 : -.54; y += (sq - y) * (.12 + .3 * Math.exp(-s * 18));
          return y * Math.min(1, s * 500) * Math.min(1, (d - s) * 50) * Math.exp(-s * 2.5); }); },
      matta(t, l, namn, v){ namn.forEach((q, i) => { const f = freq(q);
        lagg('matta' + q + '/' + l.toFixed(3), v, t, l, (i - 1) * .5, .15, s => (Math.sin(TAU * f * s) + .3 * Math.sin(TAU * f * 2.003 * s)) * Math.min(1, s * 6) * Math.min(1, (l - s) * 6)); }); },
      kagge(t, v){ let fas = 0; lagg('kagge', v, t, .32, 0, 0, s => { fas += (62 + 130 * Math.exp(-s * 30)) / SR; return Math.sin(TAU * fas) * Math.exp(-s * 13) * Math.min(1, s * 800); }); },
      virvel(t, v){ let y = 0; lagg('virvel', v, t, .22, .1, .12, s => { const b = slump(); y += (b - y) * .55; return ((b - y) * .8 * Math.exp(-s * 20) + y * .35 * Math.exp(-s * 26) + Math.sin(TAU * 190 * s) * .5 * Math.exp(-s * 30)); }); },
      hatt(t, v, oppen){ let y = 0; lagg(oppen ? 'oppen' : 'hatt', v, t, oppen ? .2 : .06, .35, 0, s => { const b = slump(); y += (b - y) * .7; return (b - y) * Math.exp(-s * (oppen ? 16 : 70)); }); },
      cymbal(t, v){ let y = 0; lagg('cymbal', v, t, 1.6, -.3, .1, s => { const b = slump(); y += (b - y) * .6; return (b - y) * Math.exp(-s * 2.8); }); },
      klart(){
        // enkelt eko i takt (punkterad åttondel), studsar mellan sidorna
        const d = Math.round(slag * .75 * SR);
        for(let i = d; i < n; i++) eko[i] += eko[i-d] * .38;
        for(let i = d; i < n; i++){ L[i] += eko[i-d] * .55; if(i >= 2 * d) R[i] += eko[i-2*d] * .5; }
        // ta bort den djupaste basen, som små högtalare bara skorrar av, och skala utan att klippa
        [L, R].forEach(k => { for(let varv = 0; varv < 2; varv++){ const a = Math.exp(-TAU * 75 / SR); let x0 = 0, y0 = 0; for(let i = 0; i < n; i++){ const x = k[i]; y0 = a * (y0 + x - x0); x0 = x; k[i] = y0; } } });
        let top = 0; for(let i = 0; i < n; i++) top = Math.max(top, Math.abs(L[i]), Math.abs(R[i]));
        const g = .9 / (top || 1), ton = SR * 1.2;
        for(let i = 0; i < n; i++){ const u = g * Math.min(1, (n - i) / ton); L[i] *= u; R[i] *= u; }
        return {L, R, sr:SR};
      }
    };
    return M;
  }
  const paus = () => new Promise(r => setTimeout(r, 0));

  /* trummor per takt: strängar med 16 steg, x = slag, o = svagt */
  function trummor(M, t0, takt, k, s, h, v){
    const st = M.slag / 4; v = v || 1;
    for(let i = 0; i < 16; i++){
      const t = t0 + takt * M.slag * 4 + i * st;
      if(k[i] === 'x') M.kagge(t, .8 * v); else if(k[i] === 'o') M.kagge(t, .5 * v);
      if(s[i] === 'x') M.virvel(t, .5 * v); else if(s[i] === 'o') M.virvel(t, .2 * v);
      if(h[i] === 'x') M.hatt(t, .2 * v); else if(h[i] === 'o') M.hatt(t, .11 * v); else if(h[i] === 'O') M.hatt(t, .17 * v, true);
    }
  }

  /* Pianoton: grundton och övertoner som klingar av, de ljusa först. Två lätt ostämda strängar
     och en svag ton under ger värme, och lite rumsklang gör den mjukare. */
  function pianoton(namn){
    const f = freq(namn), n = Math.round(SR * 2.4), torr = new Float32Array(n), ut = new Float32Array(n), TAU = Math.PI * 2;
    const ton = (fk, a, d) => { for(let i = 0; i < n; i++){ const s = i / SR; torr[i] += a * Math.sin(TAU * fk * s) * (.6 * Math.exp(-s * d * 2.4) + .4 * Math.exp(-s * d * .6)); } };
    ton(f / 2, .16, 2.2);
    for(let k = 1; k <= 6; k++){
      const fk = f * k * Math.sqrt(1 + .0003 * k * k), a = Math.pow(k, -2) * .5, d = 1.2 + k * 1.1 + f / 900; if(fk > 7000) break;
      ton(fk * 1.0004, a, d); ton(fk * .9996, a, d);
    }
    let y = 0; const rum = [[.013, .16], [.029, .13], [.047, .1], [.071, .08], [.103, .05]].map(q => [Math.round(q[0] * SR), q[1]]), mjuk = 1 - Math.exp(-TAU * 1800 / SR), eko = new Float32Array(n);
    for(let i = 0; i < n; i++){ torr[i] *= .5 - .5 * Math.cos(Math.PI * Math.min(1, i / (SR * .005))); y += (torr[i] - y) * mjuk; eko[i] = y; }
    let top = 0;
    for(let i = 0; i < n; i++){ let v = torr[i]; rum.forEach(q => { if(i >= q[0]) v += eko[i - q[0]] * q[1]; }); ut[i] = v * Math.min(1, (n - i) / (SR * .2)); top = Math.max(top, Math.abs(ut[i])); }
    for(let i = 0; i < n; i++) ut[i] /= top;
    return {ljud:ut, sr:SR};
  }

  /* Gör melodin till droppar. Duggregn: lugnare tempo och bara de viktigaste tonerna, resten spelas av sig själv.
     Ösregn: lite snabbare, och ibland två burkar samtidigt. Toner på minst två slag håller man kvar. */
  function piano(toner, delar, grad, t0, S, jamna){
    const noter = [], spel = [];
    delar.forEach(d => melodi(d[1], d[0] * 4).forEach(n => {
      const bana = toner.indexOf(n.namn), t = t0 + n.slag * S; if(bana < 0) throw new Error('okänd ton ' + n.namn);
      const med = grad !== 'dugg' || n.langd >= 1 || n.slag % (jamna ? 2 : 4) === 0, o = {t, bana, langd:n.langd * S, hall:n.langd >= 2};
      (med ? noter : spel).push(o);
      if(grad === 'os' && n.slag % 4 === 0) noter.push({t, bana:bana > 3 ? bana - 2 : bana + 2, langd:o.langd, hall:o.hall});
    }));
    return {toner, noter, sjalv:spel};
  }
  const FART = {dugg:.83, regn:.95, os:1.06};
  const slagLista = (t0, S, n) => { const u = []; for(let i = 0; i < n; i++) u.push(t0 + i * S); return u; };

  /* ---- Blinka lilla stjärna (traditionell melodi) ---- */
  async function blinka(grad){
    const bpm = 104 * FART[grad], takter = 29, M = Mixer(.15 + takter * 4 * 60 / bpm + 2, bpm), t0 = .15, S = M.slag;
    const okt = t => t.replace(/([A-G]):/g, '$15:');
    const enkel = okt('C:1 C:1 G:1 G:1 | A:1 A:1 G:2 | F:1 F:1 E:1 E:1 | D:1 D:1 C:2 | G:1 G:1 F:1 F:1 | E:1 E:1 D:2 | G:1 G:1 F:1 F:1 | E:1 E:1 D:2 | C:1 C:1 G:1 G:1 | A:1 A:1 G:2 | F:1 F:1 E:1 E:1 | D:1 D:1 C:2');
    const pynt = okt('C:1 C:.5 E:.5 G:1 G:1 | A:.5 G:.5 A:1 G:2 | F:1 F:.5 G:.5 E:1 E:1 | D:.5 E:.5 D:1 C:2 | G:1 G:.5 A:.5 F:1 F:1 | E:.5 F:.5 E:1 D:2 | G:1 G:.5 A:.5 F:1 F:1 | E:.5 F:.5 E:1 D:2 | C:1 C:.5 E:.5 G:1 G:1 | A:.5 G:.5 A:1 G:2 | F:1 F:.5 G:.5 E:1 E:1 | D:.5 E:.5 D:1 C:2');
    const kompVers = (takt0, mer) => ['C C', 'F C', 'F C', 'G C', 'C F', 'C G', 'C F', 'C G', 'C C', 'F C', 'F C', 'G C'].forEach((r, i) => r.split(' ').forEach((c, h) => {
      const t = t0 + ((takt0 + i) * 4 + h * 2) * S, A = ACKORD[c]; M.bas(t, S * 1.6, freq(A[0]), .4);
      if(mer) M.bas(t + S * 1.5, S * .4, freq(A[0]) * 1.5, .24);
      M.matta(t, 2 * S, A.slice(1), .035); [1, 2, 3, 2].forEach((j, q) => M.klink(t + q * S / 2, freq(A[j]) / (mer ? 1 : 2), q ? .1 : .06, (q % 2) * .8 - .4)); }));
    const T = (a, b, k, s, h, v) => { for(let i = a; i < b; i++) trummor(M, t0, i, k, s, h, v); };
    T(0, 2, 'x.......x.......', '................', 'x...x...x...x...', .8); ['C', 'G'].forEach((c, i) => { M.bas(t0 + i * 4 * S, S * 3, freq(ACKORD[c][0]), .4); [1, 2, 3, 2, 1, 2, 3, 2].forEach((j, q) => M.klink(t0 + (i * 4 + q / 2) * S, freq(ACKORD[c][j]), .16, (q % 2) * .8 - .4)); });
    T(2, 14, 'x.......x.......', '....o.......o...', 'x...o...x...o...', .7); kompVers(2, false); await paus();
    T(14, 16, 'x...x...x...x...', '....o.......x.xx', 'x.x.x.x.x.x.x.x.', .8); ['C', 'G'].forEach((c, i) => { M.bas(t0 + (14 + i) * 4 * S, S * 3, freq(ACKORD[c][0]), .4); [1, 2, 3, 2, 1, 2, 3, 2].forEach((j, q) => M.klink(t0 + ((14 + i) * 4 + q / 2) * S, freq(ACKORD[c][j]), .16, (q % 2) * .8 - .4)); });
    M.cymbal(t0 + 16 * 4 * S, .14);
    T(16, 28, 'x.......x.x.....', '....x.......x...', 'x.o.x.o.x.o.x.o.', .8); kompVers(16, true);
    const t = t0 + 28 * 4 * S; M.kagge(t, .7); M.bas(t, 2, freq('C3'), .4); M.matta(t, 3 * S, ['E4', 'G4', 'C5'], .05);
    const ljud = M.klart(), delar = [[2, grad === 'os' ? pynt : enkel], [16, grad === 'dugg' ? enkel : pynt], [28, 'C5:3']];
    ljud.piano = piano(['C5', 'D5', 'E5', 'F5', 'G5', 'A5'], delar, grad, t0, S); ljud.piano.slag = slagLista(t0, S, takter * 4);
    return ljud;
  }

  /* ---- Pölhopp (egen låt) ---- bara toner som alltid låter bra ihop: C D E G A C */
  async function polhopp(grad){
    const bpm = 122 * FART[grad], takter = 39, M = Mixer(.15 + takter * 4 * 60 / bpm + 1.5, bpm), t0 = .15, S = M.slag;
    const A = 'E5:.5 G5:.5 C6:1 A5:.5 G5:.5 E5:1 | D5:.5 G5:.5 A5:1 G5:.5 D5:.5 G5:1 | C5:.5 E5:.5 A5:1 G5:.5 E5:.5 C5:1 | A5:.5 C6:.5 A5:.5 G5:.5 A5:2 ' +
      '| E5:.5 G5:.5 C6:1 A5:.5 G5:.5 E5:1 | D5:.5 G5:.5 A5:1 G5:.5 D5:.5 G5:1 | C5:.5 E5:.5 A5:1 C6:.5 A5:.5 G5:1 | A5:.5 G5:.5 E5:.5 C5:.5 D5:2';
    const B = 'C6:1.5 A5:.5 G5:1 E5:1 | A5:1.5 G5:.5 C5:2 | G5:1.5 E5:.5 C5:1 E5:1 | D5:.5 E5:.5 G5:.5 A5:.5 G5:2 ' +
      '| C6:1.5 A5:.5 G5:1 E5:1 | A5:1.5 G5:.5 A5:1 C6:1 | C6:.5 A5:.5 G5:1 E5:1 G5:1 | A5:.5 G5:.5 D5:.5 E5:.5 D5:2';
    const bro = 'E5:2 G5:2 | A5:2 C6:2 | G5:2 E5:2 | D5:4';
    const aA = ['C', 'G', 'Am', 'F', 'C', 'G', 'Am', 'F/G'], aB = ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G'];
    const komp = (takt, namn, stark) => {
      for(let i = 0; i < 4; i++){
        const c = namn.includes('/') ? namn.split('/')[i < 2 ? 0 : 1] : namn, ak = ACKORD[c], t = t0 + (takt * 4 + i) * S, b = freq(ak[0]);
        M.bas(t, S * .45, b, .45); M.bas(t + S / 2, S * .35, i % 2 ? b * 2 : b * 1.5, .28);
        [1, 2, 3].forEach(j => M.stick(t + S / 2, S * .35, freq(ak[j]), stark ? .06 : .04, (j - 2) * .6));
      }
    };
    const T = (a, b, k, s, h, v) => { for(let i = a; i < b; i++) trummor(M, t0, i, k, s, h, v); };
    const spelA = takt => aA.forEach((c, i) => komp(takt + i, c, true));
    const spelB = takt => aB.forEach((c, i) => { komp(takt + i, c, false); M.matta(t0 + (takt + i) * 4 * S, 4 * S, ACKORD[c].slice(1), .04); });
    komp(0, 'C', true); komp(1, 'G', true);
    T(0, 2, 'x...x...x...x...', '................', '..x...x...x...x.', .9);
    T(2, 10, 'x...x...x...x...', '....x.......x...', '..x...x...x...x.', .85); spelA(2); await paus();
    M.cymbal(t0 + 10 * 4 * S, .16);
    T(10, 18, 'x.....x.x.......', '....x.......x...', 'x.x.x.x.x.x.x.x.', .85); spelB(10); await paus();
    ['Am', 'F', 'C', 'G'].forEach((c, i) => { const ak = ACKORD[c]; M.bas(t0 + (18 + i) * 4 * S, S * 1.8, freq(ak[0]), .45); M.bas(t0 + ((18 + i) * 4 + 2) * S, S * 1.8, freq(ak[0]), .4);
      [1, 2, 3, 2, 1, 2, 3, 2].forEach((j, q) => M.klink(t0 + ((18 + i) * 4 + q / 2) * S, freq(ak[j]), .2, (q % 2) * .8 - .4)); });
    T(18, 21, 'x.......x.......', '................', '....x.......x...', .8); T(21, 22, 'x...x...x...x...', 'o.o.o.o.x.x.xxxx', '................', .7);
    M.cymbal(t0 + 22 * 4 * S, .18);
    T(22, 30, 'x...x...x...x..o', '....x.......x...', 'o.x.o.x.o.x.o.x.', .9); spelA(22); await paus();
    M.cymbal(t0 + 30 * 4 * S, .16);
    T(30, 38, 'x.....x.x..x....', '....x.......x..o', 'x.x.x.x.x.x.x.O.', .9); spelB(30);
    const t = t0 + 38 * 4 * S; M.kagge(t, .8); M.cymbal(t, .2); M.bas(t, 2, freq('C3'), .45); M.matta(t, 3 * S, ['E4', 'G4', 'C5'], .06);
    const ljud = M.klart(); ljud.piano = piano(['C5', 'D5', 'E5', 'G5', 'A5', 'C6'], [[2, A], [10, B], [18, bro], [22, A], [30, B], [38, 'C6:3']], grad, t0, S);
    ljud.piano.slag = slagLista(t0, S, takter * 4); return ljud;
  }

  /* ---- Åskväder (egen låt) ---- toner: A C D E G A */
  async function askvader(grad){
    const bpm = 144 * FART[grad], takter = 41, M = Mixer(.15 + takter * 4 * 60 / bpm + 1.5, bpm), t0 = .15, S = M.slag;
    const A = 'A4:.5 A4:.5 C5:.5 A4:.5 E5:.5 D5:.5 C5:1 | A4:.5 A4:.5 C5:.5 A4:.5 E5:.5 D5:.5 C5:.5 A4:.5 | E5:.5 E5:.5 G5:.5 E5:.5 D5:.5 C5:.5 E5:1 | D5:.5 D5:.5 E5:.5 D5:.5 G5:2 ' +
      '| A4:.5 A4:.5 C5:.5 A4:.5 E5:.5 D5:.5 C5:1 | A4:.5 A4:.5 C5:.5 A4:.5 E5:.5 D5:.5 C5:.5 A4:.5 | E5:.5 G5:.5 A5:.5 G5:.5 E5:.5 D5:.5 E5:1 | D5:.5 E5:.5 G5:.5 E5:.5 D5:2';
    const B = 'C5:2 A4:1 C5:1 | D5:2 G5:1 D5:1 | E5:2 C5:1 E5:1 | A5:1 G5:1 E5:2 | C5:2 A4:1 C5:1 | D5:2 G5:1 D5:1 | E5:1 G5:1 A5:2 | G5:.5 E5:.5 D5:.5 E5:.5 D5:2';
    const bro = 'A4:2 E5:2 | C5:2 A5:2 | G5:2 E5:2 | D5:4';
    const aA = ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G'], aB = ['F', 'G', 'Am', 'Am', 'F', 'G', 'Am', 'G'];
    const T = (a, b, k, s, h, v) => { for(let i = a; i < b; i++) trummor(M, t0, i, k, s, h, v); };
    const bas = (takt, c) => { for(let i = 0; i < 8; i++) M.bas(t0 + (takt * 4 + i / 2) * S, S * .42, freq(ACKORD[c][0]) * (i === 7 ? 2 : 1), i % 2 ? .34 : .46); };
    const arp = (takt, c, v) => { const ak = ACKORD[c]; for(let i = 0; i < 16; i++) M.klink(t0 + (takt * 4 + i / 4) * S, freq(ak[1 + [0, 1, 2, 1][i % 4]]), v * (i % 4 ? .7 : 1), i % 2 ? .5 : -.5); };
    const spelA = takt => aA.forEach((c, i) => { bas(takt + i, c); M.matta(t0 + (takt + i) * 4 * S, 4 * S, ACKORD[c].slice(1), .04); });
    const spelB = takt => aB.forEach((c, i) => { bas(takt + i, c); arp(takt + i, c, .12); });
    for(let i = 0; i < 4; i++){ bas(i, 'Am'); if(i > 1) arp(i, 'Am', .12); }
    T(0, 3, 'x...x...x...x...', '................', 'x.x.x.x.x.x.x.x.', .9); T(3, 4, 'x...x...x...x...', '........x.x.xxxx', '................', .8);
    M.cymbal(t0 + 16 * S, .18);
    T(4, 12, 'x.....x.x.x.....', '....x.......x...', 'x.x.x.x.x.x.x.x.', .9); spelA(4); await paus();
    M.cymbal(t0 + 48 * S, .18);
    T(12, 20, 'x.......x.x.....', '....x.......x...', 'x.x.x.x.x.x.x.O.', .9); spelB(12); await paus();
    M.cymbal(t0 + 80 * S, .16);
    T(20, 28, 'x.....x.x.x.....', '....x..o....x...', 'x.x.x.x.x.x.x.x.', .9); spelA(20); await paus();
    ['Am', 'F', 'C', 'G'].forEach((c, i) => { arp(28 + i, c, .2); M.bas(t0 + (28 + i) * 4 * S, S * 1.5, freq(ACKORD[c][0]), .5); M.bas(t0 + ((28 + i) * 4 + 2) * S, S * 1.5, freq(ACKORD[c][0]), .4); });
    T(28, 30, 'x.......x.......', '................', '....x.......x...', .9); T(30, 31, 'x...x...x...x...', '....x.......x...', '................', .9); T(31, 32, 'x...x...x...x...', 'o.o.o.o.xxxxxxxx', '................', .7);
    M.cymbal(t0 + 128 * S, .2);
    T(32, 40, 'x...x...x.x.x...', '....x.......x..o', 'x.x.x.x.x.x.x.O.', .95); spelA(32);
    const t = t0 + 160 * S; M.kagge(t, .9); M.cymbal(t, .24); M.bas(t, 2, freq('A2'), .5); M.matta(t, 3 * S, ['C4', 'E4', 'A4'], .06);
    const ljud = M.klart(); ljud.piano = piano(['A4', 'C5', 'D5', 'E5', 'G5', 'A5'], [[4, A], [12, B], [20, A], [28, bro], [32, A], [40, 'A5:3']], grad, t0, S, true);
    ljud.piano.slag = slagLista(t0, S, takter * 4); return ljud;
  }

  root.pianoton = pianoton;
  root.ljudfrekvens = hz => { SR = hz; };
  root.Latar = [
    // av = vem som gjort en inspelad låt. Den visas under "Om musiken", det kräver licensen (CC BY 4.0).
    {id:'blinka', namn:'Blinka lilla stjärna', info:'Lugn', gor:blinka},
    {id:'polhopp', namn:'Pölhopp', info:'Studsig', gor:polhopp},
    {id:'askvader', namn:'Åskväder', info:'Snabb', gor:askvader},
    {id:'jim', namn:'Sing Along with Jim', info:'Glad trumpet', av:'Kevin MacLeod (incompetech.com)', fil:'latar/sing-along-with-jim.mp3'},
    {id:'monday', namn:'Cheery Monday', info:'Handklapp och piano', av:'Kevin MacLeod (incompetech.com)', fil:'latar/cheery-monday.mp3'},
    {id:'duck', namn:'Fluffing a Duck', info:'Tokig', av:'Kevin MacLeod (incompetech.com)', fil:'latar/fluffing-a-duck.mp3'},
    {id:'forward', namn:'Move Forward', info:'Som ett tv-spel', av:'Kevin MacLeod (incompetech.com)', fil:'latar/move-forward.mp3'}
  ];
})(typeof window !== 'undefined' ? window : module.exports);
