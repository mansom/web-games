/* Delat för alla spel i Kappys spelhörna: Kappy-bilden, namn/inställningar och ljud. */
(function(){
  /* Visar fel på skärmen, så att man kan se vad som gick snett på en surfplatta */
  function showError(msg){
    const add = () => {
      let box = document.getElementById('kappyErr');
      if(!box){
        box = document.createElement('div'); box.id = 'kappyErr';
        box.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;background:#fff;color:#b00020;border:3px solid #b00020;border-radius:14px;padding:8px 12px;font:14px/1.35 system-ui,sans-serif;max-height:40%;overflow:auto;-webkit-user-select:text;user-select:text';
        box.addEventListener('click', () => box.remove());
        document.body.appendChild(box);
      }
      const line = document.createElement('div'); line.textContent = msg; box.appendChild(line);
    };
    if(document.body) add(); else document.addEventListener('DOMContentLoaded', add);
  }
  window.addEventListener('error', e => showError('Fel: ' + (e.message || e) + (e.filename ? ' (' + e.filename.split('/').pop() + ':' + e.lineno + ')' : '')));
  window.addEventListener('unhandledrejection', e => showError('Fel: ' + (e.reason && e.reason.message || e.reason)));

  const KEY = 'kappy-settings-v1';
  const settings = {player:'', capy:'Kappy', sound:true};
  try{
    const d = JSON.parse(localStorage.getItem(KEY));
    if(d) Object.assign(settings, d);
    else {
      // flytta över namn från första versionen av fruktpusslet
      const old = JSON.parse(localStorage.getItem('kapy-fruktpussel-v1'));
      if(old){ ['player','capy','sound'].forEach(k => { if(k in old) settings[k] = old[k]; }); }
    }
  }catch(e){}
  const saveSettings = () => { try{ localStorage.setItem(KEY, JSON.stringify(settings)); }catch(e){} };

  /* Kappy. extra = extra SVG som ritas ovanpå (hatt, servett ...). */
  function svg(id, extra){
    return `<svg ${id?`id="${id}"`:''} viewBox="0 -60 240 240" overflow="visible" aria-label="Kapybara">
  <ellipse cx="120" cy="178" rx="108" ry="60" fill="#a8673a"/>
  <ellipse cx="120" cy="172" rx="86" ry="40" fill="#b87645"/>
  <ellipse cx="74" cy="44" rx="16" ry="14" fill="#8b5230"/>
  <ellipse cx="166" cy="44" rx="16" ry="14" fill="#8b5230"/>
  <ellipse cx="75" cy="46" rx="8" ry="7" fill="#6a3a1f"/>
  <ellipse cx="165" cy="46" rx="8" ry="7" fill="#6a3a1f"/>
  <rect x="64" y="34" width="112" height="128" rx="50" fill="#b87645"/>
  <path d="M100 42q4-6 8 0M116 38q4-6 8 0M132 42q4-6 8 0" stroke="#975a31" stroke-width="3" fill="none" stroke-linecap="round"/>
  <rect x="80" y="100" width="80" height="60" rx="30" fill="#cf9566"/>
  <rect x="97" y="106" width="46" height="22" rx="11" fill="#4a2a17"/>
  <ellipse cx="111" cy="115" rx="4" ry="2.6" fill="#7a4a2c"/>
  <ellipse cx="129" cy="115" rx="4" ry="2.6" fill="#7a4a2c"/>
  <g class="mouth"><path d="M120 128v8M108 138q12 9 24 0" stroke="#4a2a17" stroke-width="3.2" fill="none" stroke-linecap="round"/></g>
  <g class="mouthOpen"><path d="M120 128v6"  stroke="#4a2a17" stroke-width="3.2" stroke-linecap="round"/><ellipse cx="120" cy="143" rx="13" ry="10" fill="#4a2a17"/><ellipse cx="120" cy="147" rx="8" ry="4.5" fill="#ff8a8a"/><rect x="114" y="133" width="12" height="7" rx="2" fill="#fff"/></g>
  <ellipse cx="84" cy="106" rx="10" ry="7" fill="#ff8a8a" opacity=".5"/>
  <ellipse cx="156" cy="106" rx="10" ry="7" fill="#ff8a8a" opacity=".5"/>
  <g class="eyes"><circle cx="93" cy="76" r="7.5" fill="#2b1a10"/><circle cx="147" cy="76" r="7.5" fill="#2b1a10"/><circle cx="95.5" cy="73.5" r="2.6" fill="#fff"/><circle cx="149.5" cy="73.5" r="2.6" fill="#fff"/></g>
  <g class="eyesHappy" stroke="#2b1a10" stroke-width="4.5" fill="none" stroke-linecap="round"><path d="M85 79q8-10 16 0M139 79q8-10 16 0"/></g>
  <g class="eyesSad" stroke="#2b1a10" stroke-width="4.5" fill="none" stroke-linecap="round"><path d="M85 74q8 9 16 0M139 74q8 9 16 0"/></g>
  ${extra || ''}
  <g class="head"></g>
</svg>`;
  }
  const CSS = `svg .eyesHappy,svg .eyesSad,svg .mouthOpen{display:none}
.happy svg .eyesHappy{display:inline}.happy svg .eyes{display:none}
.sad svg .eyesSad{display:inline}.sad svg .eyes{display:none}
.chew svg .mouthOpen{display:inline}.chew svg .mouth{display:none}
svg .eyes{animation:kappyBlink 5s infinite;transform-origin:120px 76px;transform-box:view-box}
@keyframes kappyBlink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}
@media (prefers-reduced-motion:reduce){svg .eyes{animation:none}}`;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  /* Kocklmössa och servett, används i pizzaspelet */
  const CHEF_HAT = `<g><path d="M72 46c-14-4-18-26-2-32 4-16 26-20 34-8 8-14 32-14 38 0 10-12 32-6 32 10 14 6 10 28-4 30z" fill="#fff" stroke="#e6dcd2" stroke-width="3"/><rect x="74" y="34" width="94" height="20" rx="6" fill="#fff" stroke="#e6dcd2" stroke-width="3"/></g>`;
  const NAPKIN = `<g><path d="M84 158l36 26 36-26z" fill="#fff" stroke="#e6dcd2" stroke-width="3"/><path d="M96 166h48M106 174h28" stroke="#ff6b6b" stroke-width="3" stroke-linecap="round"/><circle cx="120" cy="158" r="5" fill="#ff6b6b"/></g>`;

  /* Ljud gjorda med Web Audio. Måste låsas upp med ett tryck på iPad. */
  let ac = null;
  function unlock(){
    try{
      if(!ac){ const C = window.AudioContext || window.webkitAudioContext; if(C) ac = new C(); }
      if(ac && ac.state !== 'running') ac.resume();
      if(ac && !ac._primed){ const b = ac.createBuffer(1,1,22050), s = ac.createBufferSource(); s.buffer=b; s.connect(ac.destination); s.start(0); ac._primed=1; }
    }catch(e){}
  }
  ['touchstart','touchend','pointerdown','mousedown','keydown'].forEach(ev => document.addEventListener(ev, unlock, {passive:true, capture:true}));
  function tone(f, dur, o){
    o = o || {};
    if(!settings.sound || !ac || ac.state!=='running') return;
    const type = o.type || 'sine', vol = o.vol == null ? .18 : o.vol, delay = o.delay || 0, attack = o.attack || .005;
    const t = ac.currentTime + delay, osc = ac.createOscillator(), g = ac.createGain();
    osc.type = type; osc.frequency.setValueAtTime(f, t);
    if(o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t+dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t+attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
    osc.connect(g); g.connect(ac.destination); osc.start(t); osc.stop(t+dur+.02);
  }
  /* brus, t.ex. för sås och ugn */
  function noise(dur, o){
    o = o || {};
    if(!settings.sound || !ac || ac.state!=='running') return;
    const len = Math.floor(ac.sampleRate*dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for(let i=0;i<len;i++) d[i] = Math.random()*2-1;
    const s = ac.createBufferSource(); s.buffer = buf;
    const f = ac.createBiquadFilter(); f.type = o.filter || 'lowpass'; f.frequency.value = o.freq || 1200;
    const g = ac.createGain(), t = ac.currentTime + (o.delay||0), vol = o.vol == null ? .08 : o.vol;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t+.02); g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
    s.connect(f); f.connect(g); g.connect(ac.destination); s.start(t); s.stop(t+dur+.02);
  }
  const squeak = () => { tone(700,.12,{to:1100,vol:.12}); tone(900,.14,{to:1400,vol:.1,delay:.13}); };

  /* Stoppa nyp-zoom på iPad (dubbeltryck-zoom stängs av med touch-action i CSS) */
  document.addEventListener('gesturestart', e => e.preventDefault());

  /* Som app på hemskärmen: länkar till våra egna sidor öppnas i appen, inte i webbläsaren */
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if(!a || a.target || a.origin !== location.origin || e.defaultPrevented) return;
    e.preventDefault();
    location.href = a.href;
  });
  /* Service worker: gör spelen installerbara och spelbara utan internet */
  if('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && /\/kappy\//.test(location.pathname)){
    try{ navigator.serviceWorker.register('sw.js').catch(() => {}); }catch(e){}
  }

  window.Kappy = {
    settings, saveSettings, svg, CHEF_HAT, NAPKIN, unlock, tone, noise, squeak,
    name: () => settings.capy || 'Kappy',
    player: () => settings.player || 'kompis',
  };
})();
