/* =====================================================================
   Ambiente: céu, nuvens, sol, ciclo dia → pôr do sol → noite e o
   acabamento de cinema (brilho suave nas luzes e bordas lisas).
===================================================================== */
(function (P) {
  const A = (P.ambiente = {});
  let THREE, W, ceu, nuvens, solDisco, dia = 1;

  /* três "fotos" do clima; o ciclo mistura de uma para a outra */
  const NOITE = {
    topo: 0x05060d, horizonte: 0x1a1426, nevoa: 0x0d0b10, chao: 0x16130f, calcada: 0x3a332c,
    hemiCeu: 0xfff1dd, hemiChao: 0x2a1d16, hemi: 0.55, sol: 0.45, solCor: 0x9fb6ff, fria: 0.35,
    janelas: 1.2, lampada: 2.2, letreiro: 1.4, luzLetreiro: 40, exposicao: 1.0, bloom: 0.75, limiar: 0.72, nuvem: 0.0, solDisco: 0
  };
  const POR_DO_SOL = {
    topo: 0x2b3f73, horizonte: 0xf2a65a, nevoa: 0xd99a6c, chao: 0x3f4a2c, calcada: 0x8a7f72,
    hemiCeu: 0xffd2a8, hemiChao: 0x4a3426, hemi: 0.75, sol: 1.7, solCor: 0xffa860, fria: 0.25,
    janelas: 0.7, lampada: 1.2, letreiro: 1.1, luzLetreiro: 25, exposicao: 1.0, bloom: 0.45, limiar: 0.82, nuvem: 0.75, solDisco: 1
  };
  const DIA = {
    topo: 0x3d7fd6, horizonte: 0xcfe6f7, nevoa: 0xcfe0ee, chao: 0x5d7a43, calcada: 0xb9b0a3,
    hemiCeu: 0xe3f0ff, hemiChao: 0x7a6a55, hemi: 1.15, sol: 2.8, solCor: 0xfff1dc, fria: 0.3,
    janelas: 0.0, lampada: 0.0, letreiro: 0.6, luzLetreiro: 0, exposicao: 1.0, bloom: 0.18, limiar: 0.95, nuvem: 0.95, solDisco: 1
  };

  const misturaCor = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
  const mistura = (a, b, t) => a + (b - a) * t;

  /* ---------------------------------------------------------------- céu e nuvens */
  function criarCeu() {
    const geo = new THREE.SphereGeometry(900, 32, 16);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { topo: { value: new THREE.Color(DIA.topo) }, horizonte: { value: new THREE.Color(DIA.horizonte) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 topo; uniform vec3 horizonte; varying vec3 vP; void main(){ float h = clamp(vP.y * 1.6, 0.0, 1.0); gl_FragColor = vec4(mix(horizonte, topo, pow(h, 0.7)), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }'
    });
    ceu = new THREE.Mesh(geo, mat);
    ceu.renderOrder = -1;
    W.scene.add(ceu);

    // disco do sol
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const c = cv.getContext('2d');
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,250,235,1)'); g.addColorStop(0.25, 'rgba(255,236,190,.9)'); g.addColorStop(1, 'rgba(255,220,160,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(cv);
    solDisco = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
    solDisco.scale.setScalar(90);
    W.scene.add(solDisco);

    // nuvens: grupos de esferas achatadas que passam devagar
    nuvens = new THREE.Group();
    const mn = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.9, emissive: 0xffffff, emissiveIntensity: 0.25 });
    for (let i = 0; i < 16; i++) {
      const n = new THREE.Group();
      const partes = 4 + Math.floor(Math.random() * 3);
      for (let k = 0; k < partes; k++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(6 + Math.random() * 5, 12, 8), mn);
        s.position.set(k * 7 - partes * 3.5, Math.random() * 3, Math.random() * 6 - 3);
        s.scale.y = 0.55;
        n.add(s);
      }
      const ang = Math.random() * Math.PI * 2, r = 150 + Math.random() * 250;
      n.position.set(Math.cos(ang) * r, 70 + Math.random() * 40, Math.sin(ang) * r);
      n.userData.v = 1.5 + Math.random() * 2;
      nuvens.add(n);
    }
    nuvens.userData.mat = mn;
    W.scene.add(nuvens);
    W.aoAtualizar(dt => nuvens.children.forEach(n => { n.position.x += n.userData.v * dt; if (n.position.x > 420) n.position.x = -420; }));
  }

  /* ---------------------------------------------------------------- pós-processamento */
  function criarCinema() {
    const L = P.libs;
    if (!L.EffectComposer || W.qualidade !== 'alta') return;
    const r = W.renderer;
    const tam = new THREE.Vector2();
    r.getDrawingBufferSize(tam);
    const alvo = new THREE.WebGLRenderTarget(tam.x, tam.y, { type: THREE.HalfFloatType, samples: 4 });
    const comp = new L.EffectComposer(r, alvo);
    comp.addPass(new L.RenderPass(W.scene, W.camera));
    W.bloom = new L.UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.2, 0.55, 0.9);
    comp.addPass(W.bloom);
    comp.addPass(new L.OutputPass());
    W.composer = comp;
  }

  /* ---------------------------------------------------------------- aplicar o clima */
  function aplicar(t) {
    // t: 0 = noite, 0.5 = pôr do sol, 1 = dia
    const a = t < 0.5 ? NOITE : POR_DO_SOL, b = t < 0.5 ? POR_DO_SOL : DIA, k = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    const cor = n => misturaCor(a[n], b[n], k);
    const num = n => mistura(a[n], b[n], k);
    ceu.material.uniforms.topo.value.copy(cor('topo'));
    ceu.material.uniforms.horizonte.value.copy(cor('horizonte'));
    W.scene.background = cor('nevoa');
    W.scene.fog.color.copy(cor('nevoa'));
    W.scene.fog.near = mistura(110, 160, t);
    W.scene.fog.far = mistura(260, 700, t);
    W.chao.material.color.copy(cor('chao'));
    W.calcada.material.color.copy(cor('calcada'));
    W.hemi.color.copy(cor('hemiCeu'));
    W.hemi.groundColor.copy(cor('hemiChao'));
    W.hemi.intensity = num('hemi');
    W.sol.intensity = num('sol');
    W.sol.color.copy(cor('solCor'));
    // o sol nasce baixo (pôr do sol) e sobe ao meio-dia
    const alt = mistura(8, 95, Math.max(0, t - 0.35) / 0.65), ang = mistura(-0.2, 0.5, t);
    W.sol.position.set(Math.cos(ang) * 70, t < 0.35 ? 60 : alt, Math.sin(ang) * 70 + 20);
    solDisco.position.copy(W.sol.position).normalize().multiplyScalar(820);
    solDisco.material.opacity = num('solDisco') * (t < 0.3 ? 0 : 1);
    W.luzFria.intensity = num('fria');
    W.janelas.emissiveIntensity = num('janelas');
    W.lampada.emissiveIntensity = num('lampada');
    W.brilhoLetreiro = num('letreiro');
    if (W.luzLetreiro) W.luzLetreiro.intensity = num('luzLetreiro');
    W.renderer.toneMappingExposure = num('exposicao');
    nuvens.userData.mat.opacity = num('nuvem');
    nuvens.visible = num('nuvem') > 0.02;
    if (W.bloom) { W.bloom.strength = num('bloom'); W.bloom.threshold = num('limiar'); }
  }

  A.init = function (mundo, three) {
    W = mundo; THREE = three;
    criarCeu();
    criarCinema();
    aplicar(dia);
  };

  /* troca animada: dia → pôr do sol → noite (e de volta) */
  let destino = 1, transicao = null;
  A.ehDia = () => destino === 1;
  A.alternar = function (dur) {
    destino = destino === 1 ? 0 : 1;           // decide pelo destino, mesmo no meio de uma transição
    if (transicao) transicao.kill();
    const o = { t: dia };
    transicao = gsap.to(o, { t: destino, duration: dur == null ? 4 : dur, ease: 'sine.inOut', onUpdate: () => { dia = o.t; aplicar(dia); } });
    return destino === 1;
  };
  A.definir = function (ehDia) { if (transicao) transicao.kill(); destino = dia = ehDia ? 1 : 0; aplicar(dia); };
})(window.PNC3D);
