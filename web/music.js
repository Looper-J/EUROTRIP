// Música ambiental original generada en el navegador (Web Audio). No usa grabaciones.
// Cada ciudad tiene su modo, timbre y ritmo propios: Roma (campanas y coro), Florencia (laúd), Venecia (arpa y agua).
window.Music = (() => {
  let ctx = null, master = null, wet = null, timer = null, voice = null, muted = false, current = null;

  const STYLES = {
    roma:      { root: 50, mode: [0,2,3,5,7,9,10], pad: [0,7,15], lead: "bell",  every: [1.6, 3.4], gap: .35, choir: true },
    florencia: { root: 57, mode: [0,2,3,5,7,8,10], pad: [0,7,12], lead: "lute",  every: [.42, .9], gap: .15, choir: false },
    venecia:   { root: 52, mode: [0,1,3,5,7,8,10], pad: [0,7,13], lead: "harp",  every: [.9, 2.2], gap: .25, choir: true, water: true }
  };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const rnd = (a, b) => a + Math.random() * (b - a);

  function init() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp); comp.connect(ctx.destination);
    // reverb sintética
    const len = ctx.sampleRate * 4.5, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    const conv = ctx.createConvolver(); conv.buffer = ir;
    wet = ctx.createGain(); wet.gain.value = .9;
    wet.connect(conv); conv.connect(master);
  }

  function out(node, dry = .35) {
    const g = ctx.createGain(); g.gain.value = dry;
    node.connect(g); g.connect(master); node.connect(wet);
  }

  function startVoice(st) {
    const v = { nodes: [], bus: ctx.createGain(), st, step: 3, next: ctx.currentTime + .5 };
    v.bus.gain.value = 0; out(v.bus, .4);
    v.bus.gain.setTargetAtTime(1, ctx.currentTime, 1.5);
    // pad: osciladores levemente desafinados con filtro que respira
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 700; lp.Q.value = .7;
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.frequency.value = .06; lfoG.gain.value = 380;
    lfo.connect(lfoG); lfoG.connect(lp.frequency); lfo.start();
    const padG = ctx.createGain(); padG.gain.value = .05; lp.connect(padG); padG.connect(v.bus);
    v.nodes.push(lfo);
    st.pad.forEach(iv => [-6, 6].forEach(det => {
      const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = hz(st.root - 12 + iv); o.detune.value = det;
      o.connect(lp); o.start(); v.nodes.push(o);
    }));
    // coro: sierra filtrada por formantes de "a"
    if (st.choir) {
      const cg = ctx.createGain(); cg.gain.value = 0; cg.connect(v.bus);
      const sw = ctx.createOscillator(), swG = ctx.createGain(); sw.frequency.value = .045; swG.gain.value = .018;
      sw.connect(swG); swG.connect(cg.gain); sw.start(); v.nodes.push(sw);
      cg.gain.value = .02;
      [0, 12 + st.pad[1]].forEach(iv => {
        const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = hz(st.root + iv);
        const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 4.8; vg.gain.value = 3;
        vib.connect(vg); vg.connect(o.detune); vib.start(); v.nodes.push(vib);
        [[730, 8], [1090, 10], [2440, 14]].forEach(([f, q]) => {
          const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f; bp.Q.value = q;
          o.connect(bp); bp.connect(cg);
        });
        o.start(); v.nodes.push(o);
      });
    }
    // agua: ruido filtrado que sube y baja
    if (st.water) {
      const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = nb.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const n = ctx.createBufferSource(); n.buffer = nb; n.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 500; bp.Q.value = .8;
      const wg = ctx.createGain(); wg.gain.value = .012;
      const wl = ctx.createOscillator(), wlg = ctx.createGain(); wl.frequency.value = .11; wlg.gain.value = .01;
      wl.connect(wlg); wlg.connect(wg.gain); wl.start();
      n.connect(bp); bp.connect(wg); wg.connect(v.bus); n.start(); v.nodes.push(n, wl);
    }
    return v;
  }

  function note(v, t) {
    const st = v.st, m = st.mode;
    v.step = Math.max(0, Math.min(m.length * 2 - 1, v.step + [-2, -1, -1, 1, 1, 2, 0][Math.floor(Math.random() * 7)]));
    if (Math.random() < st.gap) return;
    const midi = st.root + 12 * Math.floor(v.step / m.length) + m[v.step % m.length];
    const f = hz(midi + (st.lead === "bell" ? 12 : 0));
    const g = ctx.createGain(); g.connect(v.bus);
    if (st.lead === "bell") {
      [[1, .12], [2.76, .04], [5.4, .02]].forEach(([r, a]) => {
        const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f * r;
        const e = ctx.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(a, t + .01); e.gain.exponentialRampToValueAtTime(.0001, t + 5 / r);
        o.connect(e); e.connect(g); o.start(t); o.stop(t + 5.5);
      });
    } else {
      // cuerda pulsada (Karplus-Strong precalculado)
      const dur = st.lead === "lute" ? 1.6 : 3, sr = ctx.sampleRate, N = Math.round(sr / f);
      const buf = ctx.createBuffer(1, Math.round(sr * dur), sr), d = buf.getChannelData(0), ring = new Float32Array(N);
      for (let i = 0; i < N; i++) ring[i] = Math.random() * 2 - 1;
      const damp = st.lead === "lute" ? .493 : .4985;
      for (let i = 0, p = 0; i < d.length; i++) { const nx = (p + 1) % N; d[i] = ring[p]; ring[p] = damp * (ring[p] + ring[nx]); p = nx; }
      const s = ctx.createBufferSource(); s.buffer = buf;
      const e = ctx.createGain(); e.gain.value = st.lead === "lute" ? .16 : .13;
      s.connect(e); e.connect(g); s.start(t);
      if (st.lead === "harp") { // eco suave
        const dl = ctx.createDelay(); dl.delayTime.value = .48; const fb = ctx.createGain(); fb.gain.value = .35;
        e.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(g);
        setTimeout(() => { try { dl.disconnect(); } catch {} }, 6000);
      }
    }
  }

  function tick() {
    if (!voice) return;
    const [a, b] = voice.st.every;
    while (voice.next < ctx.currentTime + .6) {
      note(voice, voice.next);
      // de vez en cuando, un "destello del Animus"
      if (Math.random() < .03) {
        const o = ctx.createOscillator(), e = ctx.createGain(), t = voice.next;
        o.frequency.setValueAtTime(1800, t); o.frequency.exponentialRampToValueAtTime(3600, t + 1.2);
        e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.012, t + .3); e.gain.linearRampToValueAtTime(0, t + 1.4);
        o.connect(e); e.connect(voice.bus); o.start(t); o.stop(t + 1.5);
      }
      voice.next += rnd(a, b);
    }
  }

  function fadeOutVoice(v) {
    if (!v) return;
    v.bus.gain.setTargetAtTime(0, ctx.currentTime, .6);
    setTimeout(() => { v.nodes.forEach(n => { try { n.stop(); } catch {} }); try { v.bus.disconnect(); } catch {} }, 3500);
  }

  // Música propia: si existe musica/<ciudad>.mp3, suena ese archivo en bucle en vez de la generada.
  let track = null;
  const custom = {};
  function tryFile(city) {
    if (custom[city] === false) return Promise.resolve(null);
    if (custom[city] instanceof Audio) return Promise.resolve(custom[city]);
    return new Promise(res => {
      const a = new Audio(); a.loop = true; a.preload = "auto"; a.volume = 0;
      a.oncanplaythrough = () => { a.oncanplaythrough = null; custom[city] = a; res(a); };
      a.onerror = () => { custom[city] = false; res(null); };
      a.src = "musica/" + city + ".mp3";
    });
  }
  function fadeTrack(a, to, done) {
    const id = a._fade = (a._fade || 0) + 1;
    const step = () => {
      if (a._fade !== id) return;
      const v = a.volume + (to > a.volume ? .05 : -.05); a.volume = Math.max(0, Math.min(1, v));
      if ((to > 0 && a.volume < to) || (to === 0 && a.volume > 0)) setTimeout(step, 60); else if (done) done();
    };
    step();
  }
  function stopTrack() { if (!track) return; const t = track; track = null; fadeTrack(t, 0, () => { if (track !== t) t.pause(); }); }

  return {
    get playing() { return !!voice || !!track; },
    get source() { return track ? "archivo" : voice ? "generada" : null; },
    get city() { return current; },
    get muted() { return muted; },
    play(city) {
      if (!STYLES[city]) return this.stop();
      if (current === city && (voice || track)) return;
      current = city;
      // el archivo se intenta primero; sin archivo, música generada
      const want = city;
      const pending = tryFile(city);
      if (custom[city] !== false) {
        // arrancar el contexto dentro del toque del usuario aunque luego se use el archivo
        try { init(); ctx.resume(); } catch {}
      }
      pending.then(a => {
        if (current !== want) { if (a) a.pause(); return; }
        if (a) {
          if (ctx) { fadeOutVoice(voice); voice = null; clearInterval(timer); }
          stopTrack(); track = a;
          a.play().then(() => fadeTrack(a, muted ? 0 : 1)).catch(() => {});
        } else {
          stopTrack();
          try { init(); ctx.resume(); } catch { return; }
          fadeOutVoice(voice); voice = startVoice(STYLES[city]);
          master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, .8);
          clearInterval(timer); timer = setInterval(tick, 200); tick();
        }
      });
    },
    // Sección Viaje: solo archivos propios (viaje-<ciudad>.mp3 o viaje.mp3); sin archivo, silencio.
    playViaje(city) {
      const key = "v:" + city;
      if (current === key && track) return Promise.resolve(true);
      if (ctx) { fadeOutVoice(voice); voice = null; clearInterval(timer); }
      current = key;
      return tryFile("viaje-" + city).then(a => a || tryFile("viaje")).then(a => {
        if (current !== key) return !!a;
        if (!a) { stopTrack(); return false; }
        if (a === track) return true;
        stopTrack(); track = a; a.currentTime = 0;
        a.play().then(() => fadeTrack(a, muted ? 0 : 1)).catch(() => {});
        return true;
      });
    },
    stop() {
      stopTrack(); current = null;
      if (!ctx) return;
      fadeOutVoice(voice); voice = null; clearInterval(timer);
    },
    setMuted(m) {
      muted = m;
      if (ctx) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, .3);
      if (track) fadeTrack(track, m ? 0 : 1);
    }
  };
})();
