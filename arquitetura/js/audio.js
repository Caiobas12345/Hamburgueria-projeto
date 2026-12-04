/* =====================================================================
   Som (opcional, começa desligado). Tudo é sintetizado com Web Audio:
   não há arquivos de áudio para baixar. Nenhuma informação depende do som.
===================================================================== */
(function (P) {
  let ctx = null, master = null, ambiente = null, ligado = false, volume = 0.6;

  function criar() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
  }

  /* trilha ambiente: dois tons graves e suaves, com leve ondulação */
  function iniciarAmbiente() {
    if (!ctx || ambiente) return;
    const g = ctx.createGain();
    g.gain.value = 0.05;
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.value = 520;
    const notas = [110, 164.81, 220.5];
    const oscs = notas.map((f, i) => {
      const o = ctx.createOscillator();
      o.type = i === 2 ? 'sine' : 'triangle';
      o.frequency.value = f;
      o.detune.value = (i - 1) * 6;
      o.connect(filtro);
      o.start();
      return o;
    });
    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoG.gain.value = 0.025;
    lfo.connect(lfoG);
    lfoG.connect(g.gain);
    lfo.start();
    filtro.connect(g);
    g.connect(master);
    ambiente = { g, oscs, lfo };
  }

  function env(no, t0, pico, dur) {
    no.gain.setValueAtTime(0.0001, t0);
    no.gain.exponentialRampToValueAtTime(pico, t0 + 0.015);
    no.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  }

  function tom(freq, dur, tipo, pico, atraso) {
    if (!ctx || !ligado) return;
    const t0 = ctx.currentTime + (atraso || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    env(g, t0, pico || 0.2, dur);
    o.connect(g);
    g.connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  function ruido(dur, freq, pico) {
    if (!ctx || !ligado) return;
    const n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf;
    f.type = 'bandpass';
    f.frequency.value = freq || 3000;
    f.Q.value = 0.8;
    g.gain.value = pico || 0.12;
    s.connect(f);
    f.connect(g);
    g.connect(master);
    s.start();
  }

  P.som = {
    get ligado() { return ligado; },
    alternar() {
      criar();
      if (!ctx) return false;
      ligado = !ligado;
      if (ctx.state === 'suspended') ctx.resume();
      iniciarAmbiente();
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.linearRampToValueAtTime(ligado ? volume : 0, ctx.currentTime + 0.4);
      return ligado;
    },
    volume(v) {
      volume = Math.max(0, Math.min(1, v));
      if (ctx && ligado) master.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.1);
    },
    clique() { tom(880, 0.06, 'triangle', 0.08); },
    sino() { tom(1318.5, 0.5, 'sine', 0.18); tom(1760, 0.6, 'sine', 0.12, 0.12); },
    carimbo() { tom(90, 0.18, 'sine', 0.4); ruido(0.08, 900, 0.1); },
    negado() { tom(150, 0.22, 'square', 0.08); tom(120, 0.3, 'square', 0.08, 0.16); },
    aprovado() { tom(660, 0.12, 'sine', 0.14); tom(990, 0.2, 'sine', 0.14, 0.1); },
    chiado() { ruido(1.2, 4200, 0.06); },
    sopro() { ruido(0.5, 1200, 0.07); },
    pulso() { tom(440, 0.15, 'sine', 0.1); tom(660, 0.15, 'sine', 0.08, 0.08); }
  };
})(window.PNC3D);
