/* Låtar gjorda i kod. Varje låt räknas ut till vanligt ljud (samples), så inga ljudfiler behövs.
   Fungerar både i webbläsaren (window.Latar) och i Node (för att testa analysen). */
(function(root){
  'use strict';
  const SR = 44100;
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
    const handelser = []; // facit: när varje ljud börjar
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
      slag, handelser,
      bas(t, l, f, v){ let fas = 0, y = 0; const d = Math.min(l, .9);
        lagg('bas' + f.toFixed(2) + '/' + d.toFixed(3), v, t, d, 0, 0, s => { fas += f / SR; fas -= fas | 0; const saw = fas * 2 - 1; y += (saw - y) * (.05 + .12 * Math.exp(-s * 14));
          return (y * .7 + Math.sin(TAU * f * s) * .5) * Math.min(1, s * 300) * Math.min(1, (d - s) * 40) * Math.exp(-s * 1.5); });
        handelser.push({t, typ:'bas'}); },
      klink(t, f, v, pan){ // marimba-aktig
        lagg('klink' + f.toFixed(2), v, t, .7, pan || 0, .35, s => (Math.sin(TAU * f * s) * Math.exp(-s * 6) + .35 * Math.sin(TAU * f * 3.93 * s) * Math.exp(-s * 22) + .12 * Math.sin(TAU * f * 9.2 * s) * Math.exp(-s * 45)) * Math.min(1, s * 900));
        handelser.push({t, typ:'melodi', f}); },
      flojt(t, l, f, v, pan){ const d = l * .92 + .08;
        lagg('flojt' + f.toFixed(2) + '/' + d.toFixed(3), v, t, d, pan || 0, .3, s => { const vib = 1 + .004 * Math.sin(TAU * 5.2 * s) * Math.min(1, s * 3), x = TAU * f * vib * s;
          return (Math.sin(x) + .28 * Math.sin(2 * x) + .16 * Math.sin(3 * x)) * Math.min(1, s * 90) * Math.min(1, (d - s) * 14); });
        handelser.push({t, typ:'melodi', f}); },
      stick(t, l, f, v, pan){ let fas = 0, y = 0; const d = Math.min(l * .85, .5); // synt med mer bett
        lagg('stick' + f.toFixed(2) + '/' + d.toFixed(3), v, t, d, pan || 0, .25, s => { fas += f / SR; fas -= fas | 0; const sq = fas < .35 ? 1 : -.54; y += (sq - y) * (.12 + .3 * Math.exp(-s * 18));
          return y * Math.min(1, s * 500) * Math.min(1, (d - s) * 50) * Math.exp(-s * 2.5); });
        handelser.push({t, typ:'melodi', f}); },
      matta(t, l, namn, v){ namn.forEach((q, i) => { const f = freq(q);
        lagg('matta' + q + '/' + l.toFixed(3), v, t, l, (i - 1) * .5, .15, s => (Math.sin(TAU * f * s) + .3 * Math.sin(TAU * f * 2.003 * s)) * Math.min(1, s * 6) * Math.min(1, (l - s) * 6)); }); },
      kagge(t, v){ let fas = 0; lagg('kagge', v, t, .32, 0, 0, s => { fas += (46 + 130 * Math.exp(-s * 32)) / SR; return Math.sin(TAU * fas) * Math.exp(-s * 11) + (s < .004 ? slump() * .25 : 0); });
        handelser.push({t, typ:'kagge'}); },
      virvel(t, v){ let y = 0; lagg('virvel', v, t, .22, .1, .12, s => { const b = slump(); y += (b - y) * .55; return ((b - y) * .8 * Math.exp(-s * 20) + y * .35 * Math.exp(-s * 26) + Math.sin(TAU * 190 * s) * .5 * Math.exp(-s * 30)); });
        handelser.push({t, typ:'virvel'}); },
      hatt(t, v, oppen){ let y = 0; lagg(oppen ? 'oppen' : 'hatt', v, t, oppen ? .2 : .06, .35, 0, s => { const b = slump(); y += (b - y) * .7; return (b - y) * Math.exp(-s * (oppen ? 16 : 70)); });
        handelser.push({t, typ:'hatt'}); },
      cymbal(t, v){ let y = 0; lagg('cymbal', v, t, 1.6, -.3, .1, s => { const b = slump(); y += (b - y) * .6; return (b - y) * Math.exp(-s * 2.8); }); },
      klart(){
        // enkelt eko i takt (punkterad åttondel), studsar mellan sidorna
        const d = Math.round(slag * .75 * SR);
        for(let i = d; i < n; i++) eko[i] += eko[i-d] * .38;
        for(let i = d; i < n; i++){ L[i] += eko[i-d] * .55; if(i >= 2 * d) R[i] += eko[i-2*d] * .5; }
        let top = 0;
        for(let i = 0; i < n; i++){ L[i] = Math.tanh(L[i] * 1.1); R[i] = Math.tanh(R[i] * 1.1); top = Math.max(top, Math.abs(L[i]), Math.abs(R[i])); }
        const g = .85 / (top || 1), ton = SR * 1.2;
        for(let i = 0; i < n; i++){ const u = g * Math.min(1, (n - i) / ton); L[i] *= u; R[i] *= u; }
        return {L, R, sr:SR, facit:{bpm, slag, handelser:handelser.sort((a, b) => a.t - b.t)}};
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

  /* ---- Blinka lilla stjärna (traditionell melodi) ---- */
  async function blinka(){
    const bpm = 104, takter = 32, M = Mixer(.15 + takter * 4 * 60 / bpm + 2, bpm), t0 = .15, S = M.slag;
    const fras = ['C C G G A A G2', 'F F E E D D C2', 'G G F F E E D2', 'G G F F E E D2', 'C C G G A A G2', 'F F E E D D C2'];
    const ack = ['C C C C F F C C', 'F F C C G G C C', 'C C F F C C G G', 'C C F F C C G G', 'C C C C F F C C', 'F F C C G G C C'];
    const vers = (takt0, okt, pynt) => fras.forEach((f, fi) => {
      let p = (takt0 + fi * 2) * 4;
      f.split(' ').forEach(q => {
        const l = q[1] ? 2 : 1, F = freq(q[0] + okt), t = t0 + p * S;
        M.klink(t, F, .42, -.1); M.klink(t, F * 2, .1, .3);
        if(pynt){ M.flojt(t, l, F / 2, .09, .3); if(l === 2){ M.klink(t + S, F * 1.5, .22, .3); M.klink(t + S * 1.5, F * 2, .22, -.3); } }
        p += l;
      });
      ack[fi].split(' ').forEach((c, i) => {
        const t = t0 + ((takt0 + fi * 2) * 4 + i) * S, A = ACKORD[c];
        if(i % 2 === 0) M.bas(t, S * .9, freq(A[0]), .42); else if(pynt) M.bas(t, S * .5, freq(A[0]) * 1.5, .26);
        [1, 2, 3].forEach(j => { const f = freq(A[j]); M.klink(t + S / 2, f, .07, .5); });
      });
    });
    const T = (a, b, k, s, h, v) => { for(let i = a; i < b; i++) trummor(M, t0, i, k, s, h, v); };
    T(0, 2, 'x.......x.......', '................', 'x...x...x...x...', .8);
    T(2, 14, 'x.......x.......', '....x.......x...', 'x...o...x...o...', .75); vers(2, 5, false);
    await paus();
    T(14, 16, 'x...x...x...x...', '....o.......x.xx', 'x.x.x.x.x.x.x.x.', .8);
    M.cymbal(t0 + 16 * 4 * S, .16);
    T(16, 28, 'x.......x.x.....', '....x.......x...', 'x.o.x.o.x.o.x.o.', .9); vers(16, 5, true);
    // avslutning: sista raden en gång till
    let p = 28 * 4; fras[5].split(' ').forEach(q => { const l = q[1] ? 2 : 1, F = freq(q[0] + '5'); M.klink(t0 + p * S, F, .42, 0); M.klink(t0 + p * S, F / 2, .2, .2); p += l; });
    ack[5].split(' ').forEach((c, i) => { if(i % 2 === 0) M.bas(t0 + (112 + i) * S, S * 1.6, freq(ACKORD[c][0]), .42); });
    T(28, 30, 'x.......x.......', '....x.......x...', 'x...x...x...x...', .8);
    ['C5', 'E5', 'G5', 'C6'].forEach((q, i) => M.klink(t0 + (120 + i) * S, freq(q), .4, 0));
    M.kagge(t0 + 124 * S, .7); M.bas(t0 + 124 * S, 2, freq('C3'), .4); M.klink(t0 + 124 * S, freq('C6'), .4, 0); M.klink(t0 + 124 * S, freq('E5'), .3, 0);
    return M.klart();
  }

  /* ---- Pölhopp (egen låt) ---- */
  async function polhopp(){
    const bpm = 122, takter = 39, M = Mixer(.15 + takter * 4 * 60 / bpm + 1.5, bpm), t0 = .15, S = M.slag;
    const A = 'B4:.5 D5:.5 G5:1 D5:.5 B4:.5 D5:1 | A4:.5 D5:.5 F#5:1 D5:.5 A4:.5 D5:1 | B4:.5 E5:.5 G5:1 E5:.5 B4:.5 E5:1 | E5:.5 G5:.5 E5:.5 D5:.5 C5:1 -:1 ' +
      '| B4:.5 D5:.5 G5:1 D5:.5 B4:.5 D5:1 | A4:.5 D5:.5 F#5:1 D5:.5 A4:.5 D5:1 | B4:.5 E5:.5 G5:1 E5:.5 B4:.5 E5:1 | E5:.5 G5:.5 E5:.5 C5:.5 D5:.5 F#5:.5 A5:1';
    const B = 'G5:1.5 F#5:.5 E5:1 B4:1 | E5:1.5 D5:.5 C5:1 G4:1 | D5:1.5 E5:.5 D5:1 B4:1 | A4:.5 B4:.5 C5:.5 D5:.5 F#5:2 ' +
      '| G5:1.5 F#5:.5 E5:1 B4:1 | E5:1.5 D5:.5 C5:1 E5:1 | D5:.5 E5:.5 G5:1 B5:1 G5:1 | A5:.5 G5:.5 F#5:.5 E5:.5 D5:2';
    const aA = ['G', 'D', 'Em', 'C', 'G', 'D', 'Em', 'C/D'], aB = ['Em', 'C', 'G', 'D', 'Em', 'C', 'G', 'D'];
    const komp = (takt, namn, stark) => {
      for(let i = 0; i < 4; i++){
        const c = namn.includes('/') ? namn.split('/')[i < 2 ? 0 : 1] : namn, ak = ACKORD[c], t = t0 + (takt * 4 + i) * S, b = freq(ak[0]);
        M.bas(t, S * .45, b, .45); M.bas(t + S / 2, S * .35, i % 2 ? b * 2 : b * 1.5, .28);
        if(stark) [1, 2, 3].forEach(j => M.stick(t + S / 2, S * .35, freq(ak[j]), .045, (j - 2) * .6));
      }
    };
    const T = (a, b, k, s, h, v) => { for(let i = a; i < b; i++) trummor(M, t0, i, k, s, h, v); };
    const spelA = (takt, okt) => { melodi(A, takt * 4).forEach(n => { const f = freq(n.namn); M.klink(t0 + n.slag * S, f, .4, -.15); if(okt) M.stick(t0 + n.slag * S, n.langd * S, f / 2, .08, .3); });
      aA.forEach((c, i) => komp(takt + i, c, true)); };
    const spelB = takt => { melodi(B, takt * 4).forEach(n => { const f = freq(n.namn); M.flojt(t0 + n.slag * S, n.langd * S, f, .2, .1); M.klink(t0 + n.slag * S, f, .2, -.2); });
      aB.forEach((c, i) => { komp(takt + i, c, false); M.matta(t0 + (takt + i) * 4 * S, 4 * S, ACKORD[c].slice(1), .035); }); };
    komp(0, 'G', true); komp(1, 'D', true);
    T(0, 2, 'x...x...x...x...', '................', '..x...x...x...x.', .9);
    T(2, 10, 'x...x...x...x...', '....x.......x...', '..x...x...x...x.', .9); spelA(2, false); await paus();
    M.cymbal(t0 + 10 * 4 * S, .16);
    T(10, 18, 'x.....x.x.......', '....x.......x...', 'x.x.x.x.x.x.x.x.', .9); spelB(10); await paus();
    // mellanspel: glesare, trummorna bygger upp
    ['Em', 'C', 'G', 'D'].forEach((c, i) => { const ak = ACKORD[c]; M.bas(t0 + (18 + i) * 4 * S, S * 1.8, freq(ak[0]), .45); M.bas(t0 + ((18 + i) * 4 + 2) * S, S * 1.8, freq(ak[0]), .4);
      [1, 2, 3, 2, 1, 2, 3, 2].forEach((j, q) => M.klink(t0 + ((18 + i) * 4 + q / 2) * S, freq(ak[j]) * 2, .24, (q % 2) * .6 - .3)); });
    T(18, 21, 'x.......x.......', '................', '....x.......x...', .8); T(21, 22, 'x...x...x...x...', 'o.o.o.o.x.x.xxxx', '................', .8);
    M.cymbal(t0 + 22 * 4 * S, .18);
    T(22, 30, 'x...x...x...x..o', '....x.......x...', 'o.x.o.x.o.x.o.x.', 1); spelA(22, true); await paus();
    M.cymbal(t0 + 30 * 4 * S, .16);
    T(30, 38, 'x.....x.x..x....', '....x.......x..o', 'x.x.x.x.x.x.x.O.', 1); spelB(30);
    const t = t0 + 38 * 4 * S; M.kagge(t, .8); M.cymbal(t, .2); M.bas(t, 2, freq('G2'), .45); ['G4', 'B4', 'D5', 'G5'].forEach(q => M.klink(t, freq(q), .25, 0));
    return M.klart();
  }

  /* ---- Åskväder (egen låt) ---- */
  async function askvader(){
    const bpm = 144, takter = 41, M = Mixer(.15 + takter * 4 * 60 / bpm + 1.5, bpm), t0 = .15, S = M.slag;
    const A = 'A4:.5 A4:.5 C5:.5 A4:.5 E5:.5 D5:.5 C5:.5 D5:.5 | A4:.5 A4:.5 C5:.5 A4:.5 F5:.5 E5:.5 C5:1 | G4:.5 G4:.5 C5:.5 G4:.5 E5:.5 D5:.5 C5:.5 E5:.5 | D5:.5 D5:.5 B4:.5 G4:.5 D5:1 B4:1 ' +
      '| A4:.5 A4:.5 C5:.5 A4:.5 E5:.5 D5:.5 C5:.5 D5:.5 | A4:.5 A4:.5 C5:.5 A4:.5 F5:.5 E5:.5 C5:1 | D5:.5 F5:.5 A5:.5 F5:.5 D5:.5 E5:.5 F5:1 | E5:.5 E5:.5 G#5:.5 E5:.5 B5:1 -:1';
    const B = 'C5:2 A4:1 C5:1 | D5:2 B4:1 D5:1 | E5:2 C5:1 E5:1 | A5:1 G5:1 E5:2 | C5:2 A4:1 C5:1 | D5:2 B4:1 D5:1 | E5:1 G#5:1 B5:2 | B5:.5 G#5:.5 E5:.5 D5:.5 E5:2';
    const aA = ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'E'], aB = ['F', 'G', 'Am', 'Am', 'F', 'G', 'E', 'E'];
    const T = (a, b, k, s, h, v) => { for(let i = a; i < b; i++) trummor(M, t0, i, k, s, h, v); };
    const bas = (takt, c) => { for(let i = 0; i < 8; i++) M.bas(t0 + (takt * 4 + i / 2) * S, S * .42, freq(ACKORD[c][0]) * (i === 7 ? 2 : 1), i % 2 ? .34 : .46); };
    const arp = (takt, c, v) => { const ak = ACKORD[c]; for(let i = 0; i < 16; i++) M.klink(t0 + (takt * 4 + i / 4) * S, freq(ak[1 + [0, 1, 2, 1][i % 4]]) * 2, v * (i % 4 ? .7 : 1), i % 2 ? .5 : -.5); };
    const spelA = (takt, extra) => { melodi(A, takt * 4).forEach(n => { const f = freq(n.namn); M.stick(t0 + n.slag * S, n.langd * S, f, .24, -.1); if(extra) M.klink(t0 + n.slag * S, f * 2, .14, .3); });
      aA.forEach((c, i) => { bas(takt + i, c); if(extra) M.matta(t0 + (takt + i) * 4 * S, 4 * S, ACKORD[c].slice(1), .03); }); };
    const spelB = takt => { melodi(B, takt * 4).forEach(n => { const f = freq(n.namn); M.flojt(t0 + n.slag * S, n.langd * S, f, .2, 0); M.stick(t0 + n.slag * S, n.langd * S, f, .08, .2); });
      aB.forEach((c, i) => { bas(takt + i, c); arp(takt + i, c, .1); }); };
    for(let i = 0; i < 4; i++){ bas(i, 'Am'); if(i > 1) arp(i, 'Am', .1); }
    T(0, 3, 'x...x...x...x...', '................', 'x.x.x.x.x.x.x.x.', .9); T(3, 4, 'x...x...x...x...', '........x.x.xxxx', '................', .9);
    M.cymbal(t0 + 16 * S, .18);
    T(4, 12, 'x.....x.x.x.....', '....x.......x...', 'x.x.x.x.x.x.x.x.', 1); spelA(4, false); await paus();
    M.cymbal(t0 + 48 * S, .18);
    T(12, 20, 'x.......x.x.....', '....x.......x...', 'x.x.x.x.x.x.x.O.', 1); spelB(12); await paus();
    M.cymbal(t0 + 80 * S, .16);
    T(20, 28, 'x.....x.x.x.....', '....x..o....x...', 'x.x.x.x.x.x.x.x.', 1); spelA(20, true); await paus();
    ['Am', 'F', 'Dm', 'E'].forEach((c, i) => { arp(28 + i, c, .24); M.bas(t0 + (28 + i) * 4 * S, S * 1.5, freq(ACKORD[c][0]), .5); M.bas(t0 + ((28 + i) * 4 + 2) * S, S * 1.5, freq(ACKORD[c][0]), .4); });
    T(28, 30, 'x.......x.......', '................', '....x.......x...', .9); T(30, 31, 'x...x...x...x...', '....x.......x...', '................', .9); T(31, 32, 'x...x...x...x...', 'o.o.o.o.xxxxxxxx', '................', .9);
    M.cymbal(t0 + 128 * S, .2);
    T(32, 40, 'x...x...x.x.x...', '....x.......x..o', 'x.x.x.x.x.x.x.O.', 1.05); spelA(32, true);
    const t = t0 + 160 * S; M.kagge(t, .9); M.cymbal(t, .24); M.bas(t, 2, freq('A2'), .5); ['A4', 'C5', 'E5', 'A5'].forEach(q => M.klink(t, freq(q), .25, 0));
    return M.klart();
  }

  root.Latar = [
    // av = vem som gjort en inspelad låt. Den visas under "Om musiken", det kräver licensen (CC BY 4.0).
    {id:'blinka', namn:'Blinka lilla stjärna', info:'Lugn', gor:blinka},
    {id:'jim', namn:'Sing Along with Jim', info:'Glad trumpet', av:'Kevin MacLeod (incompetech.com)', fil:'latar/sing-along-with-jim.mp3'},
    {id:'monday', namn:'Cheery Monday', info:'Handklapp och piano', av:'Kevin MacLeod (incompetech.com)', fil:'latar/cheery-monday.mp3'},
    {id:'duck', namn:'Fluffing a Duck', info:'Tokig', av:'Kevin MacLeod (incompetech.com)', fil:'latar/fluffing-a-duck.mp3'},
    {id:'forward', namn:'Move Forward', info:'Som ett tv-spel', av:'Kevin MacLeod (incompetech.com)', fil:'latar/move-forward.mp3'},
    {id:'polhopp', namn:'Pölhopp', info:'Studsig', gor:polhopp},
    {id:'askvader', namn:'Åskväder', info:'Snabb', gor:askvader}
  ];
})(typeof window !== 'undefined' ? window : module.exports);
