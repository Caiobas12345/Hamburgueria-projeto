/* =====================================================================
   O restaurante 3D: cena, iluminação, prédio, setores, personagens,
   esteiras de dados (conexões) e os efeitos usados pela simulação.
   Tudo é desenhado com formas simples do Three.js (sem modelos externos),
   para carregar rápido e rodar bem até no celular.
===================================================================== */
(function (P) {
  const W = (P.world = {});
  let THREE, scene, camera, renderer, labels, controls, clock, qualidade = 'alta';
  const atualizar = [];            // funções chamadas a cada quadro: fn(dt, tempo)
  const setores = {};              // id -> { grupo, tapete, rotulo, cor }
  const telas = {};                // nome -> { desenhar(fn) }
  const mats = {};
  let particulas = null, curvas = [], destacado = null;

  /* ---------------------------------------------------------------- utilidades */
  const cor = c => new THREE.Color(c);
  function mat(c, o) {
    o = o || {};
    const k = [c, o.e || 0, o.ei || 0, o.r == null ? 0.7 : o.r, o.m || 0, o.op == null ? 1 : o.op].join('|');
    if (!o.unico && mats[k]) return mats[k];
    const m = new THREE.MeshStandardMaterial({
      color: c, roughness: o.r == null ? 0.7 : o.r, metalness: o.m || 0,
      emissive: o.e || 0x000000, emissiveIntensity: o.ei || 0,
      transparent: o.op != null && o.op < 1, opacity: o.op == null ? 1 : o.op
    });
    if (!o.unico) mats[k] = m;
    return m;
  }
  function malha(geo, m, pai, x, y, z, sombra) {
    const me = new THREE.Mesh(geo, m);
    me.position.set(x || 0, y || 0, z || 0);
    if (qualidade === 'alta' && sombra !== false) { me.castShadow = true; me.receiveShadow = true; }
    if (pai) pai.add(me);
    return me;
  }
  const caixa = (pai, w, h, d, c, x, y, z, o) => malha(new THREE.BoxGeometry(w, h, d), c && c.isMaterial ? c : mat(c, o), pai, x, y, z);
  const cilindro = (pai, rt, rb, h, c, x, y, z, o, seg) => malha(new THREE.CylinderGeometry(rt, rb, h, seg || 20), c && c.isMaterial ? c : mat(c, o), pai, x, y, z);
  const esfera = (pai, r, c, x, y, z, o) => malha(new THREE.SphereGeometry(r, 20, 14), c && c.isMaterial ? c : mat(c, o), pai, x, y, z);

  /* áreas sólidas (para não atravessar paredes e móveis ao caminhar) */
  W.solidos = [];
  function bloquear(pai, x, z, w, d) {
    const ox = pai && pai.position ? pai.position.x : 0, oz = pai && pai.position ? pai.position.z : 0;
    const cx = (pai === scene ? 0 : ox) + x, cz = (pai === scene ? 0 : oz) + z;
    W.solidos.push([cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2]);
  }
  W.bloqueado = function (x, z, r) {
    for (let i = 0; i < W.solidos.length; i++) {
      const b = W.solidos[i];
      if (x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r) return true;
    }
    return false;
  };
  /* tira um objeto da cena junto com as etiquetas HTML dele */
  function remover(obj) {
    obj.traverse(o => { if (o.element && o.element.parentNode) o.element.parentNode.removeChild(o.element); });
    if (obj.parent) obj.parent.remove(obj);
  }

  /* textura desenhada num canvas (telas, placas, etiquetas das tabelas) */
  function textura(w, h, desenhar) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const api = {
      tex, cv, ctx,
      desenhar(fn) { ctx.clearRect(0, 0, w, h); fn(ctx, w, h); tex.needsUpdate = true; }
    };
    if (desenhar) api.desenhar(desenhar);
    return api;
  }
  function placa(pai, w, h, px, desenhar, x, y, z, emissivo) {
    const t = textura(Math.round(w * px), Math.round(h * px), desenhar);
    const m = new THREE.MeshStandardMaterial({ map: t.tex, roughness: 0.6, emissive: 0xffffff, emissiveMap: t.tex, emissiveIntensity: emissivo == null ? 0.55 : emissivo });
    const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    me.position.set(x || 0, y || 0, z || 0);
    if (pai) pai.add(me);
    me.userData.tela = t;
    return me;
  }
  function texto(ctx, s, x, y, tam, corTexto, peso, alinhar, fonte) {
    ctx.font = `${peso || 700} ${tam}px ${fonte || 'Manrope, Arial, sans-serif'}`;
    ctx.fillStyle = corTexto || '#F6F2EA';
    ctx.textAlign = alinhar || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }
  function retArred(ctx, x, y, w, h, r, fill) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
  }

  /* pessoa estilizada (cliente, funcionário, entregador) */
  function pessoa(pai, x, z, o) {
    o = o || {};
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const corpo = malha(new THREE.CapsuleGeometry(0.34, 0.75, 4, 10), mat(o.roupa || 0x3b4a6b), g, 0, 0.95, 0);
    malha(new THREE.SphereGeometry(0.3, 18, 14), mat(o.pele || 0xd9a47a), g, 0, 1.72, 0);
    if (o.chef) { cilindro(g, 0.26, 0.22, 0.42, 0xffffff, 0, 2.12, 0); }
    if (o.bone) { cilindro(g, 0.32, 0.32, 0.14, o.bone, 0, 1.95, 0); caixa(g, 0.3, 0.04, 0.3, o.bone, 0, 1.9, 0.26); }
    if (o.gravata) caixa(g, 0.1, 0.38, 0.05, o.gravata, 0, 1.2, 0.33);
    if (o.capacete) esfera(g, 0.34, o.capacete, 0, 1.78, 0);
    if (o.sentado) { corpo.scale.y = 0.8; g.position.y = -0.25; }
    g.rotation.y = o.rot || 0;
    g.userData.fase = Math.random() * 6;
    pai.add(g);
    atualizar.push((dt, t) => { g.children[0].position.y = 0.95 + Math.sin(t * 2 + g.userData.fase) * 0.025; });
    return g;
  }

  function mesa(pai, x, z, ocupada) {
    cilindro(pai, 1.05, 1.05, 0.1, 0x6b4a2f, x, 1.0, z, { r: 0.5 });
    cilindro(pai, 0.1, 0.16, 1.0, 0x2a2420, x, 0.5, z);
    [[-1.5, 0], [1.5, 0]].forEach(([dx, dz], i) => {
      caixa(pai, 0.8, 0.12, 0.8, 0x7a1f1f, x + dx, 0.6, z + dz);
      caixa(pai, 0.8, 0.9, 0.12, 0x7a1f1f, x + dx * 1.25, 1.0, z + dz);
      if (ocupada && i === 0) pessoa(pai, x + dx, z + dz, { sentado: true, roupa: 0x2f6f5e, rot: Math.PI / 2 });
    });
    const burg = hamburguer(pai, x + 0.2, 1.08, z);
    burg.scale.setScalar(0.6);
  }

  function hamburguer(pai, x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    cilindro(g, 0.42, 0.4, 0.14, 0xd9a05b, 0, 0.07, 0);
    cilindro(g, 0.44, 0.44, 0.14, 0x5a3220, 0, 0.21, 0);
    caixa(g, 0.8, 0.04, 0.8, 0xf5b800, 0, 0.3, 0);
    const topo = malha(new THREE.SphereGeometry(0.43, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xd9a05b), g, 0, 0.32, 0);
    topo.scale.y = 0.75;
    pai.add(g);
    return g;
  }

  function moto(pai, x, z, corMoto) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    [-0.75, 0.75].forEach(dx => {
      malha(new THREE.TorusGeometry(0.38, 0.12, 8, 18), mat(0x151515), g, dx, 0.42, 0);
    });
    caixa(g, 1.4, 0.35, 0.4, corMoto || 0xd7261e, 0, 0.78, 0);
    caixa(g, 0.7, 0.5, 0.6, 0x7a1f1f, -0.55, 1.15, 0);                      // baú de entrega
    cilindro(g, 0.04, 0.04, 0.7, 0x888888, 0.7, 1.1, 0).rotation.x = Math.PI / 2;
    pai.add(g);
    return g;
  }

  /* ---------------------------------------------------------------- cena */
  W.init = function (opts) {
    THREE = window.THREE;
    qualidade = (opts && opts.qualidade) || 'alta';
    const alta = qualidade === 'alta';
    const el = document.getElementById('cena');

    try {
      renderer = new THREE.WebGLRenderer({ antialias: alta, powerPreference: 'high-performance' });
    } catch (e) {
      return false;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, alta ? 2 : 1));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = alta;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);

    labels = new P.libs.CSS2DRenderer();
    labels.setSize(window.innerWidth, window.innerHeight);
    labels.domElement.style.position = 'absolute';
    labels.domElement.style.inset = '0';
    labels.domElement.style.pointerEvents = 'none';
    el.appendChild(labels.domElement);

    scene = new THREE.Scene();
    scene.background = cor(0x0d0b10);
    scene.fog = new THREE.Fog(0x0d0b10, 110, 260);

    camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.3, 1800);
    camera.position.set(0, 5, 80);

    controls = new P.libs.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = 1.38;
    controls.minDistance = 7;
    controls.maxDistance = 170;
    controls.target.set(0, 5, 22);
    controls.screenSpacePanning = false;
    controls.zoomToCursor = true;          // a roda do mouse aproxima na direção do cursor
    controls.zoomSpeed = 1.2;
    controls.enabled = false;
    controls.addEventListener('change', () => { if (controls.target.y < 0) controls.target.y = 0; });

    luzes(alta);
    predio();
    P.DEPTS.forEach(construirSetor);
    conexoes(alta);
    criarComanda();
    W.limpar();

    clock = new THREE.Clock();
    window.addEventListener('resize', redimensionar);
    ligarCliques();
    renderer.setAnimationLoop(quadro);

    W.scene = scene; W.camera = camera; W.controls = controls; W.renderer = renderer;
    W.qualidade = qualidade;
    if (P.ambiente) P.ambiente.init(W, THREE);
    return true;
  };

  W.webglDisponivel = function () {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) { return false; }
  };

  function redimensionar() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    labels.setSize(window.innerWidth, window.innerHeight);
    if (W.composer) W.composer.setSize(window.innerWidth, window.innerHeight);
    if (W.bloom) W.bloom.setSize(window.innerWidth, window.innerHeight);
  }

  let ultimoLocal = 0, tempoMundo = 0;
  function quadro() {
    const real = Math.min(clock.getDelta(), 0.05);
    const tempo = P.tempo || { pausado: false, escala: 1 };
    const dt = tempo.pausado ? 0 : real * tempo.escala;
    tempoMundo += dt;
    if (W.antesDoQuadro) W.antesDoQuadro(real);           // caminhar em 1ª pessoa usa o tempo real
    if (!W.caminhando) controls.update();         // mantém a câmera olhando para o alvo (também durante os voos)
    for (let i = 0; i < atualizar.length; i++) atualizar[i](dt, tempoMundo);
    if (W.composer) W.composer.render(); else renderer.render(scene, camera);
    labels.render(scene, camera);
    if (clock.elapsedTime - ultimoLocal > 0.35) { ultimoLocal = clock.elapsedTime; verificarLocal(); }
  }
  W.aoAtualizar = fn => atualizar.push(fn);

  function luzes(alta) {
    const ceu = new THREE.HemisphereLight(0xfff1dd, 0x2a1d16, 0.7);
    scene.add(ceu);
    W.hemi = ceu;
    const sol = new THREE.DirectionalLight(0xffe2b8, 1.5);
    W.sol = sol;
    sol.position.set(35, 70, 30);
    if (alta) {
      sol.castShadow = true;
      sol.shadow.mapSize.set(2048, 2048);
      const s = sol.shadow.camera;
      s.left = -75; s.right = 75; s.top = 60; s.bottom = -60; s.near = 10; s.far = 200;
      sol.shadow.bias = -0.0004;
    }
    scene.add(sol);
    const luzFria = new THREE.DirectionalLight(0x9fb6ff, 0.35);
    luzFria.position.set(-40, 30, -40);
    scene.add(luzFria);
    W.luzFria = luzFria;
    if (alta) {
      const chapa = new THREE.PointLight(0xff7a2a, 30, 22, 2);
      chapa.position.set(27, 4, -5);
      scene.add(chapa);
      const letreiro = new THREE.PointLight(0xffc24a, 40, 30, 2);
      letreiro.position.set(0, 9, 27);
      scene.add(letreiro);
      W.luzLetreiro = letreiro;
      atualizar.push((dt, t) => { chapa.intensity = 26 + Math.sin(t * 13) * 2 + Math.sin(t * 7.3) * 2; });
    }
  }

  /* ---------------------------------------------------------------- prédio e rua */
  let fachada = null;
  function predio() {
    // rua e calçada
    W.chao = caixa(scene, 700, 0.2, 700, 0x16130f, 0, -0.2, 0, { r: 0.95, unico: true });
    W.chao.receiveShadow = true;
    caixa(scene, 200, 0.05, 16, 0x1f1b17, 0, -0.05, 40, { r: 0.9 });
    for (let x = -90; x <= 90; x += 8) caixa(scene, 3.5, 0.06, 0.35, 0xe8dfc8, x, 0, 40, { r: 0.8 });
    W.calcada = caixa(scene, 200, 0.18, 6, 0x3a332c, 0, 0.0, 29.5, { r: 0.9, unico: true });

    // piso interno (madeira desenhada)
    const madeira = textura(512, 512, (c, w, h) => {
      c.fillStyle = '#5b3f2a'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 16; i++) {
        c.fillStyle = i % 2 ? '#64462f' : '#553a26';
        c.fillRect(0, i * 32, w, 31);
        c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(((i * 137) % 512), i * 32, 2, 32);
      }
    });
    madeira.tex.wrapS = madeira.tex.wrapT = THREE.RepeatWrapping;
    madeira.tex.repeat.set(8, 6);
    const piso = malha(new THREE.PlaneGeometry(78, 54), new THREE.MeshStandardMaterial({ map: madeira.tex, roughness: 0.85 }), scene, 0, 0.02, -2);
    piso.rotation.x = -Math.PI / 2;

    // paredes (baixas, em corte, para enxergar por dentro)
    const parede = mat(0xe9dcc6, { r: 0.9 });
    caixa(scene, 78, 5, 0.6, parede, 0, 2.5, -29);
    bloquear(scene, 0, -29, 78.6, 0.8);
    [-39, 39].forEach(x => {   // paredes laterais com uma porta aberta (para o mapa e o GitHub)
      caixa(scene, 0.6, 5, 20, parede, x, 2.5, -19);
      caixa(scene, 0.6, 5, 28, parede, x, 2.5, 11);
      caixa(scene, 0.7, 1.4, 6.2, 0x7a1f1f, x, 4.3, -6);
      bloquear(scene, x, -19, 0.8, 20);
      bloquear(scene, x, 11, 0.8, 28);
    });
    bloquear(scene, -21.5, 22.5, 35, 1);   // fachada (a porta fica entre x = -4 e 4)
    bloquear(scene, 21.5, 22.5, 35, 1);
    caixa(scene, 78, 0.5, 0.7, 0x7a1f1f, 0, 5.1, -29);

    // fachada (fica translúcida quando a câmera entra)
    fachada = new THREE.Group();
    const fm = mat(0x7a1f1f, { r: 0.8, unico: true });
    const fm2 = mat(0xe9dcc6, { r: 0.9, unico: true });
    caixa(fachada, 35, 8, 0.8, fm, -21.5, 4, 22.5);
    caixa(fachada, 35, 8, 0.8, fm, 21.5, 4, 22.5);
    caixa(fachada, 8, 2.6, 0.8, fm, 0, 6.7, 22.5);
    caixa(fachada, 78, 0.6, 1.2, fm2, 0, 8.2, 22.6);
    // janelas iluminadas
    W.janelas = mat(0xffd690, { e: 0xffb74a, ei: 1.2, unico: true });
    [-28, -18, 18, 28].forEach(x => caixa(fachada, 7, 3.4, 0.2, W.janelas, x, 3.6, 23));
    // toldo listrado
    const listras = textura(256, 64, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#F6F2EA' : '#7a1f1f'; c.fillRect(i * 16, 0, 16, h); } });
    const toldo = new THREE.Mesh(new THREE.BoxGeometry(14, 0.2, 3.2), new THREE.MeshStandardMaterial({ map: listras.tex, roughness: 0.8, transparent: true }));
    toldo.position.set(0, 5.3, 24.2);
    toldo.rotation.x = 0.28;
    fachada.add(toldo);
    // letreiro
    const letreiro = placa(fachada, 22, 3.6, 40, (c, w, h) => {
      retArred(c, 0, 0, w, h, 26, '#0E0D0B');
      texto(c, 'PÃO NA CHAPA', w / 2, h * 0.5, h * 0.62, '#F5B800', 900, 'center', '"Big Shoulders Display", Impact, sans-serif');
    }, 0, 10.6, 23.2, 1.4);
    letreiro.material.transparent = true;
    W.letreiro = letreiro;
    caixa(fachada, 23, 4.2, 0.4, mat(0x1b1612, { unico: true }), 0, 10.6, 22.9);
    scene.add(fachada);
    atualizar.push((dt, t) => { letreiro.material.emissiveIntensity = (W.brilhoLetreiro == null ? 1.3 : W.brilhoLetreiro) + Math.sin(t * 2.2) * 0.12; });

    // postes de luz na calçada
    W.lampada = mat(0xffe2a8, { e: 0xffd27a, ei: 2, unico: true });
    [-30, -12, 12, 30].forEach(x => {
      cilindro(scene, 0.12, 0.16, 6, 0x222222, x, 3, 31.5);
      esfera(scene, 0.45, W.lampada, x, 6.2, 31.5);
    });

    // anexos externos: praça do mapa (direita) e arquivo do GitHub (esquerda)
    caixa(scene, 20, 0.1, 32, 0x24301f, 50, 0.0, -6, { r: 0.95 });
    caixa(scene, 20, 0.1, 32, 0x1f2229, -50, 0.0, -6, { r: 0.95 });
    caixa(scene, 10, 0.08, 4, 0x2c2621, 44, 0.02, -6);
    caixa(scene, 10, 0.08, 4, 0x2c2621, -44, 0.02, -6);
  }

  W.fachada = function (opacidade, dur) {
    W.fachadaVisivel = opacidade > 0;
    if (W.aoMudarFachada) W.aoMudarFachada(W.fachadaVisivel);
    if (opacidade > 0) fachada.visible = true;
    fachada.traverse(o => {
      if (!o.material) return;
      o.material.transparent = true;
      o.material.depthWrite = opacidade > 0.6;
      gsap.to(o.material, { opacity: opacidade, duration: dur == null ? 1.2 : dur, overwrite: true, onComplete: () => { if (opacidade === 0) fachada.visible = false; } });
    });
  };

  /* ---------------------------------------------------------------- setores */
  function construirSetor(d) {
    const g = new THREE.Group();
    g.position.set(d.pos[0], 0, d.pos[1]);
    scene.add(g);
    const [w, h] = d.tam;
    // tapete do setor (também é a área de clique)
    const tapete = malha(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: d.cor, roughness: 0.9, transparent: true, opacity: 0.16, emissive: d.cor, emissiveIntensity: 0.05 }), g, 0, 0.05, 0, false);
    tapete.rotation.x = -Math.PI / 2;
    tapete.receiveShadow = qualidade === 'alta';
    tapete.userData.setor = d.id;
    // moldura com faixa de luz na cor do setor
    const fm = new THREE.MeshStandardMaterial({ color: d.cor, emissive: d.cor, emissiveIntensity: 0.6 });
    [[w, 0.08, 0.12, 0, -h / 2], [w, 0.08, 0.12, 0, h / 2], [0.12, 0.08, h, -w / 2, 0], [0.12, 0.08, h, w / 2, 0]].forEach(([a, b, c2, x, z]) => malha(new THREE.BoxGeometry(a, b, c2), fm, g, x, 0.08, z, false));
    // rótulo clicável
    const div = document.createElement('div');
    div.className = 'rotulo';
    div.innerHTML = `<i style="background:#${cor(d.cor).getHexString()}"></i>${d.nome}<small>${d.tech}</small>`;
    div.style.pointerEvents = 'auto';
    div.addEventListener('click', ev => { ev.stopPropagation(); W.aoClicarSetor && W.aoClicarSetor(d.id); });
    const rot = new P.libs.CSS2DObject(div);
    rot.position.set(0, d.fora ? 7 : d.id === 'salao' ? 8.4 : 5.4, d.id === 'salao' ? -5.5 : -h / 2 + 1);
    g.add(rot);
    setores[d.id] = { grupo: g, tapete, rotulo: div, cor: d.cor, moldura: fm, d };
    (MOBILIA[d.id] || (() => { }))(g, d);
  }

  const MOBILIA = {
    salao(g) {
      mesa(g, -12, 2, true); mesa(g, -5, 3.5, true); mesa(g, 5, 3.5, false); mesa(g, 12, 2, true);
      // telão do site (navegador)
      caixa(g, 12.6, 7, 0.3, 0x111111, 0, 4, -5.6);
      bloquear(g, 0, -5.6, 12.8, 0.6);
      const tela = placa(g, 12, 6.4, 60, null, 0, 4, -5.4, 0.85);
      telas.site = tela.userData.tela;
      // cliente principal e o "carrinho" guardado no navegador
      W.cliente = pessoa(g, 7.5, -2.2, { roupa: 0xf26b1d, rot: -0.4 });
      const car = new THREE.Group();
      car.position.set(10, 0, -2.5);
      caixa(car, 1.4, 0.8, 0.9, 0x9aa4b2, 0, 1.1, 0, { m: 0.6, r: 0.35 });
      [[-0.55, 0.35], [0.55, 0.35], [-0.55, -0.35], [0.55, -0.35]].forEach(([x, z]) => esfera(car, 0.13, 0x222222, x, 0.35, z));
      cilindro(car, 0.04, 0.04, 1.1, 0x9aa4b2, 0.8, 1.2, 0, { m: 0.6 });
      W.carrinhoItem = hamburguer(car, 0, 1.45, 0);
      W.carrinhoItem.scale.setScalar(0.7);
      g.add(car);
      placa(g, 5, 1.4, 60, (c, w, h) => {
        retArred(c, 0, 0, w, h, 16, '#0E0D0B');
        texto(c, 'Publicado pela Vercel', 18, h * 0.34, 26, '#F6F2EA');
        texto(c, 'a partir do GitHub · sem framework', 18, h * 0.72, 20, '#a39b8f', 600);
      }, -12, 2.2, -5.3, 0.6);
      caixa(g, 5.2, 1.5, 0.12, 0x0E0D0B, -12, 2.2, -5.42);
    },
    recepcao(g) {
      caixa(g, 6, 1.2, 1.6, 0x7a1f1f, 0, 0.6, -1.5);
      bloquear(g, 0, -1.5, 6.2, 1.8);
      caixa(g, 6.2, 0.12, 1.8, 0xe9dcc6, 0, 1.25, -1.5);
      pessoa(g, 0, -3, { roupa: 0x1f3a5f });
      // catraca
      [-1.2, 1.2].forEach(x => caixa(g, 0.35, 1.3, 1.2, 0x3b3b3b, x, 0.65, 2.5, { m: 0.5 }));
      W.catraca = esfera(g, 0.22, 0x2fbf71, 0, 1.55, 2.5, { e: 0x2fbf71, ei: 1.4, unico: true });
      W.cracha = caixa(g, 1.1, 0.75, 0.06, 0x3b82c4, 0, 2.4, -1.5, { e: 0x3b82c4, ei: 0.5, unico: true });
      const cr = placa(null, 1.0, 0.65, 120, (c, w, h) => {
        retArred(c, 0, 0, w, h, 14, '#eaf2ff');
        c.fillStyle = '#3b82c4'; c.fillRect(0, 0, w, h * 0.3);
        texto(c, 'CRACHÁ · JWT', w / 2, h * 0.15, 15, '#fff', 800, 'center');
        texto(c, 'id: 8f2c…a91', w / 2, h * 0.55, 15, '#16324f', 700, 'center');
        texto(c, 'assinado pelo Auth', w / 2, h * 0.8, 12, '#3b5b7f', 600, 'center');
      }, 0, 0, 0.04, 0.4);
      W.cracha.add(cr);
      atualizar.push((dt, t) => { W.cracha.rotation.y = Math.sin(t * 0.9) * 0.5; W.cracha.position.y = 2.4 + Math.sin(t * 1.6) * 0.08; });
      placa(g, 5.4, 1.5, 60, (c, w, h) => {
        retArred(c, 0, 0, w, h, 16, '#0E0D0B');
        texto(c, 'E-mail e senha', 18, h * 0.34, 26, '#F6F2EA');
        texto(c, 'ou Google (OAuth)', 18, h * 0.72, 22, '#7fb6ff', 700);
      }, 0, 3.8, -5.5, 0.6);
      caixa(g, 5.6, 1.6, 0.1, 0x0E0D0B, 0, 3.8, -5.6);
      pessoa(g, -4.2, 3.5, { roupa: 0x5b4a8b, rot: 0.6 });
    },
    admin(g) {
      caixa(g, 7, 0.15, 2.4, 0x2a2420, 0, 1.15, -2.5);
      bloquear(g, 0, -2.6, 7.2, 2.6);
      [-3, 3].forEach(x => caixa(g, 0.15, 1.1, 2.2, 0x2a2420, x, 0.55, -2.5));
      const monitores = [];
      [-2.4, 0, 2.4].forEach((x, i) => {
        caixa(g, 2.2, 1.4, 0.1, 0x111111, x, 2.15, -3.2);
        const m = placa(g, 2.05, 1.25, 120, null, x, 2.15, -3.13, 0.9);
        monitores.push(m.userData.tela);
      });
      telas.admin = monitores;
      pessoa(g, 0, -1, { roupa: 0x5b3a8b, rot: Math.PI });
      // porta trancada (acesso restrito)
      caixa(g, 2.6, 4, 0.3, 0x3a2f4a, 5.5, 2, 4.8);
      W.leitorAdmin = esfera(g, 0.16, 0xf5b800, 4.5, 2.2, 4.6, { e: 0xf5b800, ei: 1.5, unico: true });
      placa(g, 3.6, 0.9, 80, (c, w, h) => { retArred(c, 0, 0, w, h, 12, '#1a1426'); texto(c, 'admins_autorizados', w / 2, h / 2, 26, '#c4b5fd', 800, 'center'); }, 5.5, 4.6, 4.96, 0.7);
    },
    rls(g) {
      // pórtico de segurança
      caixa(g, 0.6, 4.2, 0.6, 0x1f2a24, -2, 2.1, 0, { m: 0.4 });
      caixa(g, 0.6, 4.2, 0.6, 0x1f2a24, 2, 2.1, 0, { m: 0.4 });
      bloquear(g, -2, 0, 0.8, 0.8);
      bloquear(g, 2, 0, 0.8, 0.8);
      caixa(g, 4.6, 0.6, 0.6, 0x1f2a24, 0, 4.3, 0, { m: 0.4 });
      W.laser = malha(new THREE.PlaneGeometry(3.4, 3.9), new THREE.MeshBasicMaterial({ color: 0x2fbf71, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }), g, 0, 2.05, 0, false);
      atualizar.push((dt, t) => { W.laser.material.opacity = 0.14 + Math.abs(Math.sin(t * 2.5)) * 0.1; });
      // faixas: permitido e bloqueado
      const f1 = malha(new THREE.PlaneGeometry(1.4, 11), mat(0x2fbf71, { e: 0x2fbf71, ei: 0.4, op: 0.5 }), g, -0.8, 0.07, 0, false); f1.rotation.x = -Math.PI / 2;
      const f2 = malha(new THREE.PlaneGeometry(1.4, 5), mat(0xe5484d, { e: 0xe5484d, ei: 0.4, op: 0.5 }), g, 0.8, 0.07, 3, false); f2.rotation.x = -Math.PI / 2;
      pessoa(g, -4, 1, { roupa: 0x14532d, bone: 0x0b2e1a, rot: 0.5 });
      placa(g, 7.4, 1.5, 60, (c, w, h) => {
        retArred(c, 0, 0, w, h, 16, '#06140c');
        texto(c, 'pedidos: ver', 18, h * 0.32, 22, '#7ee2a8', 800);
        texto(c, 'usuario_id = auth.uid() OR eh_admin()', 18, h * 0.72, 22, '#F6F2EA', 600, 'left', 'ui-monospace, Menlo, monospace');
      }, 0, 5.6, -5.4, 0.7);
      caixa(g, 7.6, 1.6, 0.1, 0x06140c, 0, 5.6, -5.5);
    },
    gerencia(g) {
      caixa(g, 5, 0.15, 2.2, 0x6b4a2f, 0, 1.15, -1);
      bloquear(g, 0, -1, 5.2, 2.4);
      bloquear(g, 0, -5.6, 7.4, 0.5);
      [-2.2, 2.2].forEach(x => caixa(g, 0.15, 1.1, 2, 0x4a3322, x, 0.55, -1));
      W.gerente = pessoa(g, 0, -2.6, { roupa: 0x1a1a1a, gravata: 0xd7261e });
      // papéis e carimbo
      for (let i = 0; i < 5; i++) caixa(g, 0.9, 0.04, 1.2, 0xf6f2ea, -1.4, 1.26 + i * 0.05, -1);
      W.carimbo = new THREE.Group();
      W.carimbo.position.set(1.2, 1.25, -0.9);
      cilindro(W.carimbo, 0.32, 0.32, 0.16, 0xd7261e, 0, 0.08, 0);
      cilindro(W.carimbo, 0.08, 0.1, 0.5, 0x2a2420, 0, 0.4, 0);
      esfera(W.carimbo, 0.16, 0x2a2420, 0, 0.7, 0);
      g.add(W.carimbo);
      // quadro com as funções
      caixa(g, 7.2, 3.4, 0.12, 0x2a2420, 0, 3.2, -5.6);
      placa(g, 7, 3.2, 60, (c, w, h) => {
        c.fillStyle = '#1d2a22'; c.fillRect(0, 0, w, h);
        texto(c, 'FUNÇÕES NO SERVIDOR (RPC)', 20, 30, 24, '#F5B800', 800);
        ['criar_pedido()', 'mudar_status_pedido()', 'entregador_pegar()', 'entregador_confirmar()', 'cozinha_pedidos()'].forEach((s, i) => texto(c, s, 24, 72 + i * 30, 22, '#eaf5ec', 600, 'left', 'ui-monospace, Menlo, monospace'));
      }, 0, 3.2, -5.53, 0.55);
      // telinha de cálculo
      const calc = placa(g, 2.6, 1.3, 120, null, 3.6, 1.9, -1.7, 0.9);
      telas.calc = calc.userData.tela;
      caixa(g, 2.7, 1.4, 0.08, 0x111111, 3.6, 1.9, -1.76);
    },
    realtime(g) {
      cilindro(g, 0.25, 0.5, 6.5, 0x2b3640, 0, 3.25, -1, { m: 0.6, r: 0.3 });
      W.antena = esfera(g, 0.55, 0x06b6d4, 0, 6.8, -1, { e: 0x06b6d4, ei: 2, unico: true });
      const aneis = [];
      for (let i = 0; i < 3; i++) {
        const a = malha(new THREE.TorusGeometry(1, 0.05, 6, 40), new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0, depthWrite: false }), g, 0, 6.8, -1, false);
        a.userData.f = i / 3;
        aneis.push(a);
      }
      W.aneisVel = 0.35;
      atualizar.push((dt, t) => aneis.forEach(a => {
        a.userData.f = (a.userData.f + dt * W.aneisVel) % 1;
        const f = a.userData.f;
        a.scale.setScalar(0.5 + f * 6);
        a.material.opacity = (1 - f) * 0.55;
        a.rotation.x = Math.PI / 2;
      }));
      placa(g, 6, 1.4, 60, (c, w, h) => {
        retArred(c, 0, 0, w, h, 16, '#04161c');
        texto(c, 'WebSocket aberto', 18, h * 0.34, 24, '#67e8f9', 800);
        texto(c, 'tabelas: pedidos · notificacoes', 18, h * 0.72, 20, '#cbeff6', 600);
      }, 0, 2.2, 3.6, 0.7);
      caixa(g, 6.2, 1.5, 0.1, 0x04161c, 0, 2.2, 3.5);
      pessoa(g, 4, 2, { roupa: 0x0e4a57, rot: -0.7 });
    },
    cozinha(g) {
      // chapas
      [-3, 1.2].forEach(x => {
        caixa(g, 3.6, 1.1, 1.8, 0x2b2b2b, x, 0.55, -3.8, { m: 0.5, r: 0.4 });
        const ch = malha(new THREE.BoxGeometry(3.4, 0.08, 1.6), mat(0x1a1a1a, { e: 0xff5a1a, ei: 0.5, unico: true }), g, x, 1.14, -3.8);
        atualizar.push((dt, t) => { ch.material.emissiveIntensity = 0.45 + Math.sin(t * 9 + x) * 0.08; });
      });
      caixa(g, 9, 0.6, 2.4, 0x8a8f96, -1, 4.3, -3.8, { m: 0.6, r: 0.35 }); // coifa
      W.chapaHamb = hamburguer(g, 1.2, 1.18, -3.8);
      W.chapaHamb.children[3].visible = false; W.chapaHamb.children[2].visible = false;
      // bancada e caixa pronta
      caixa(g, 7, 1.1, 1.4, 0xe9dcc6, -1, 0.55, 1.2);
      bloquear(g, -1, 1.2, 7.2, 1.6);
      bloquear(g, -1, -3.8, 8.6, 2);
      W.caixaPronta = caixa(g, 1.1, 0.7, 1.1, 0x7a1f1f, 1.5, 1.45, 1.2, { unico: true });
      pessoa(g, -3, -2.2, { roupa: 0xf6f2ea, chef: true });
      W.cozinheiro = pessoa(g, 1.2, -2.2, { roupa: 0xf6f2ea, chef: true });
      pessoa(g, 4.8, 0.5, { roupa: 0xf6f2ea, chef: true, rot: -1.2 });
      // trilho de comandas (o que a cozinha vê)
      caixa(g, 4.4, 0.08, 0.08, 0x9a9a9a, 4, 3.2, 1.9, { m: 0.8 });
      const ticket = placa(g, 3.4, 2.3, 100, null, 4, 2.0, 1.95, 0.6);
      telas.ticket = ticket.userData.tela;
      W.ticketMesh = ticket;
    },
    storage(g) {
      [-4, 0, 4].forEach((x, i) => {
        caixa(g, 3.2, 4.4, 1.2, 0x3b4048, x, 2.2, -4, { m: 0.3 });
        bloquear(g, x, -4, 3.4, 1.4);
        for (let s = 0; s < 3; s++) caixa(g, 2.6, 0.8, 0.9, [0xc9a24b, 0x6b8fb5, 0xb5654a][i], x, 0.9 + s * 1.3, -3.6);
      });
      ['midia/produtos', 'midia/clientes/<id>', 'midia/entregadores/<id>'].forEach((s, i) => placa(g, 3.2, 0.7, 80, (c, w, h) => { retArred(c, 0, 0, w, h, 10, '#0E0D0B'); texto(c, s, w / 2, h / 2, 20, '#F6F2EA', 700, 'center'); }, -4 + i * 4, 4.9, -3.35, 0.7));
      W.fotoUpload = caixa(g, 1, 0.7, 0.1, 0xf6f2ea, 0, 1.6, 3, { unico: true });
      pessoa(g, -2, 2.5, { roupa: 0x475569, rot: 0.3 });
    },
    banco(g) {
      caixa(g, 15, 0.4, 11.4, 0x141a26, 0, 0.2, 0, { m: 0.4, r: 0.4 });
      bloquear(g, 0, 0, 15, 11.4);
      const blocos = {};
      const cols = 7;
      P.TABELAS.forEach((nome, i) => {
        const cx = (i % cols) - (cols - 1) / 2, cz = Math.floor(i / cols) - 1.5;
        const x = cx * 2.05, z = cz * 2.5 + 0.6;
        const b = caixa(g, 1.85, 0.8, 1.1, 0x1e3a78, x, 0.8, z, { e: 0x2f6fde, ei: 0.25, unico: true, r: 0.4 });
        const pl = placa(null, 1.8, 0.5, 140, (c, w, h) => {
          retArred(c, 0, 0, w, h, 8, '#0b1530');
          texto(c, nome, w / 2, h / 2, nome.length > 16 ? 19 : 22, '#dbe6ff', 700, 'center', 'ui-monospace, Menlo, monospace');
        }, 0, 0.41, 0, 0.9);
        pl.rotation.x = -Math.PI / 2;
        b.add(pl);
        blocos[nome] = b;
      });
      W.blocos = blocos;
      // auth.users (vem do Supabase Auth)
      const au = caixa(g, 2.4, 0.9, 1.1, 0x1d4e89, -6.2, 0.85, -5.0, { e: 0x3b82c4, ei: 0.5, unico: true });
      const pa = placa(null, 2.3, 0.6, 120, (c, w, h) => { retArred(c, 0, 0, w, h, 8, '#0e2a4d'); texto(c, 'auth.users', w / 2, h / 2, 24, '#bfdbfe', 800, 'center', 'ui-monospace, Menlo, monospace'); }, 0, 0.46, 0, 0.9);
      pa.rotation.x = -Math.PI / 2;
      au.add(pa);
      blocos['auth.users'] = au;
      // ligações reais entre as tabelas (arcos) com dados correndo
      const pts = [];
      const ligar = (a, b) => {
        const pa1 = blocos[a].position, pb1 = blocos[b].position;
        const meio = pa1.clone().add(pb1).multiplyScalar(0.5);
        meio.y = 2.2 + pa1.distanceTo(pb1) * 0.12;
        const curva = new THREE.QuadraticBezierCurve3(pa1.clone().setY(1.25), meio, pb1.clone().setY(1.25));
        const linha = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curva.getPoints(24)), new THREE.LineBasicMaterial({ color: 0x7aa7ff, transparent: true, opacity: 0.45 }));
        g.add(linha);
        pts.push({ curva, t: Math.random() });
      };
      P.LIGACOES.forEach(([a, b]) => ligar(a, b));
      P.LIGACOES_AUTH.forEach(b => ligar('auth.users', b));
      const geo = new THREE.BufferGeometry();
      const arr = new Float32Array(pts.length * 3);
      geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      const dados = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xbfe0ff, size: 0.35, transparent: true, depthWrite: false }));
      g.add(dados);
      atualizar.push(dt => {
        pts.forEach((p, i) => {
          p.t = (p.t + dt * 0.35) % 1;
          const v = p.curva.getPoint(p.t);
          arr[i * 3] = v.x; arr[i * 3 + 1] = v.y; arr[i * 3 + 2] = v.z;
        });
        geo.attributes.position.needsUpdate = true;
      });
      // cofre da chave secreta (regra 3)
      W.cofre = new THREE.Group();
      W.cofre.position.set(6.4, 0.4, -5.0);
      caixa(W.cofre, 1.6, 1.6, 1.4, 0x3a3f47, 0, 0.8, 0, { m: 0.8, r: 0.3, unico: true });
      esfera(W.cofre, 0.18, 0xc9a24b, 0, 0.8, 0.72, { m: 0.9, r: 0.2 });
      g.add(W.cofre);
    },
    notificacoes(g) {
      // sino
      const sino = new THREE.Group();
      sino.position.set(-3.5, 0, -2);
      cilindro(sino, 0.1, 0.1, 3, 0x2a2420, 0, 1.5, 0);
      const corpo = malha(new THREE.CylinderGeometry(0.4, 1.2, 1.6, 24, 1, true), mat(0xeab308, { m: 0.8, r: 0.3, e: 0x8a6500, ei: 0.3 }), sino, 0, 3.6, 0);
      corpo.material.side = THREE.DoubleSide;
      esfera(sino, 0.4, 0xeab308, 0, 4.4, 0, { m: 0.8, r: 0.3 });
      g.add(sino);
      W.sino = sino;
      // celular com a notificação
      W.celular = new THREE.Group();
      W.celular.position.set(2.5, 0, -2);
      caixa(W.celular, 1.6, 3, 0.2, 0x111111, 0, 2.5, 0, { m: 0.5 });
      const tel = placa(W.celular, 1.45, 2.8, 120, null, 0, 2.5, 0.11, 0.9);
      telas.celular = tel.userData.tela;
      g.add(W.celular);
      // interfone (webhook) e cabine da Edge Function (só acende quando chamada)
      caixa(g, 1.2, 1.6, 0.5, 0x2a2420, -0.2, 1.8, -5.4);
      W.botaoWebhook = esfera(g, 0.18, 0x553300, -0.2, 2.1, -5.1, { e: 0xf5b800, ei: 0, unico: true });
      caixa(g, 2.6, 3, 2.4, 0x1c1c22, 4.6, 1.5, 3.2, { m: 0.3 });
      bloquear(g, 4.6, 3.2, 2.8, 2.6);
      W.cabine = caixa(g, 2.2, 2.4, 0.06, 0x0c0c10, 4.6, 1.6, 4.45, { e: 0xf5b800, ei: 0, unico: true });
      placa(g, 3.6, 0.8, 80, (c, w, h) => { retArred(c, 0, 0, w, h, 10, '#0E0D0B'); texto(c, 'Edge Function · enviar-push', w / 2, h / 2, 20, '#fde68a', 800, 'center'); }, 4.6, 3.5, 4.5, 0.7);
      placa(g, 2.8, 0.7, 80, (c, w, h) => { retArred(c, 0, 0, w, h, 10, '#0E0D0B'); texto(c, 'Webhook', w / 2, h / 2, 26, '#fde68a', 800, 'center'); }, -0.2, 3.1, -5.1, 0.7);
      pessoa(g, 0.5, 3, { roupa: 0x6b5200, rot: 0.4 });
    },
    entregas(g) {
      W.motoGaragem = new THREE.Vector3(27 - 2, 0, -20 + 1.5);
      W.moto = moto(scene, W.motoGaragem.x, W.motoGaragem.z, 0xd7261e);
      moto(g, 3, 1.5, 0x2f6fde);
      W.entregador = pessoa(g, -3.6, 1.5, { roupa: 0xd7261e, capacete: 0xffffff, rot: 0.4 });
      pessoa(g, 4.5, -1, { roupa: 0x2f6fde, capacete: 0xffffff, rot: -0.8 });
      caixa(g, 7, 3.6, 0.12, 0x111111, 0, 3, -5.5);
      const q = placa(g, 6.8, 3.4, 70, null, 0, 3, -5.43, 0.85);
      telas.quadro = q.userData.tela;
    },
    mapa(g) {
      const mp = placa(g, 16, 26, 26, (c, w, h) => {
        c.fillStyle = '#eef0e6'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#cfe6c4'; c.fillRect(w * 0.55, h * 0.12, w * 0.3, h * 0.16);     // praça
        c.fillStyle = '#a9d3ee'; c.beginPath(); c.moveTo(0, h * 0.62); c.bezierCurveTo(w * 0.3, h * 0.55, w * 0.6, h * 0.75, w, h * 0.66); c.lineTo(w, h * 0.7); c.bezierCurveTo(w * 0.6, h * 0.8, w * 0.3, h * 0.6, 0, h * 0.67); c.fill();
        c.strokeStyle = '#ffffff'; c.lineWidth = 16;
        for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(i * w / 6, 0); c.lineTo(i * w / 6, h); c.stroke(); }
        for (let i = 1; i < 9; i++) { c.beginPath(); c.moveTo(0, i * h / 9); c.lineTo(w, i * h / 9); c.stroke(); }
        c.strokeStyle = '#f7d77a'; c.lineWidth = 22;
        c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke();
        texto(c, 'Mapa ilustrativo no estilo OpenStreetMap', 14, h - 18, 16, '#5b6b5b', 700);
      }, 0, 0.12, 0, 0.35);
      mp.rotation.x = -Math.PI / 2;
      // rota do restaurante até a casa do cliente
      const rota = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-9, 0.3, 0), new THREE.Vector3(-4, 0.3, 0), new THREE.Vector3(0, 0.3, -2),
        new THREE.Vector3(0, 0.3, 4.3), new THREE.Vector3(2.7, 0.3, 4.3), new THREE.Vector3(2.7, 0.3, 9)
      ].map(v => v.add(new THREE.Vector3(50, 0, -6))));
      W.rota = rota;
      const lr = new THREE.Line(new THREE.BufferGeometry().setFromPoints(rota.getPoints(60)), new THREE.LineDashedMaterial({ color: 0x16a34a, dashSize: 0.6, gapSize: 0.35 }));
      lr.computeLineDistances();
      lr.position.y = 0.05;
      scene.add(lr);
      // casa do cliente
      const casa = new THREE.Group();
      casa.position.set(2.7, 0, 11);
      caixa(casa, 3.2, 2.4, 2.6, 0xf6f2ea, 0, 1.2, 0);
      const tel = malha(new THREE.ConeGeometry(2.6, 1.4, 4), mat(0x7a1f1f), casa, 0, 3.1, 0);
      tel.rotation.y = Math.PI / 4;
      caixa(casa, 0.8, 1.4, 0.1, 0x4a3322, 0, 0.7, -1.31);
      W.clienteCasa = pessoa(casa, 0.9, -2, { roupa: 0xf26b1d, rot: Math.PI });
      g.add(casa);
      // pino do GPS
      W.pino = new THREE.Group();
      malha(new THREE.ConeGeometry(0.4, 1, 16), mat(0xe11d48, { e: 0xe11d48, ei: 0.6 }), W.pino, 0, 0.6, 0).rotation.x = Math.PI;
      esfera(W.pino, 0.45, 0xe11d48, 0, 1.25, 0, { e: 0xe11d48, ei: 0.6 });
      W.pinoAnel = malha(new THREE.RingGeometry(0.5, 0.7, 32), new THREE.MeshBasicMaterial({ color: 0xe11d48, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }), W.pino, 0, 0.08, 0, false);
      W.pinoAnel.rotation.x = -Math.PI / 2;
      scene.add(W.pino);
      atualizar.push((dt, t) => { const f = (t * 0.8) % 1; W.pinoAnel.scale.setScalar(1 + f * 3); W.pinoAnel.material.opacity = 0.6 * (1 - f); });
    },
    github(g) {
      caixa(g, 8, 5, 1.4, 0x2a2f38, 0, 2.5, -8, { m: 0.2 });
      bloquear(g, 0, -8, 8.2, 1.6);
      W.docs = [];
      for (let i = 0; i < 9; i++) {
        const n = String(i + 1).padStart(3, '0');
        const d = placa(g, 1.5, 1.9, 90, (c, w, h) => {
          retArred(c, 0, 0, w, h, 10, '#F6F2EA');
          c.fillStyle = '#94a3b8'; c.fillRect(0, 0, w, h * 0.24);
          texto(c, n, w / 2, h * 0.12, 26, '#0E0D0B', 900, 'center');
          for (let l = 0; l < 5; l++) { c.fillStyle = '#c9ced6'; c.fillRect(14, h * 0.36 + l * 18, w - 28 - (l % 2) * 30, 6); }
          texto(c, '.sql', w / 2, h * 0.9, 18, '#475569', 800, 'center');
        }, -3.4 + (i % 5) * 1.7, 3.8 - Math.floor(i / 5) * 2.2, -7.25, 0.5);
        d.userData.inicio = d.position.clone();
        W.docs.push(d);
      }
      placa(g, 8, 1.4, 60, (c, w, h) => { retArred(c, 0, 0, w, h, 14, '#0E0D0B'); texto(c, 'GitHub · código e migrações', w / 2, h / 2, 30, '#F6F2EA', 800, 'center'); }, 0, 5.9, -7.25, 0.7);
      // esteira até o prédio
      caixa(g, 2, 0.5, 14, 0x3a3a3a, 3, 0.25, 0, { m: 0.5 });
      for (let z = -6; z <= 6; z += 1.2) caixa(g, 2.05, 0.08, 0.12, 0x6b6b6b, 3, 0.52, z);
      pessoa(g, -3, 1, { roupa: 0x334155, rot: 0.6 });
    }
  };

  /* ---------------------------------------------------------------- esteiras de dados */
  function conexoes(alta) {
    const porConexao = alta ? 4 : 2;
    const lista = [];
    P.CONEXOES.forEach(([a, b]) => {
      const A = W.centro(a), B = W.centro(b);
      const meio = A.clone().add(B).multiplyScalar(0.5);
      meio.y = 5 + A.distanceTo(B) * 0.08;
      const curva = new THREE.QuadraticBezierCurve3(A.clone().setY(0.4), meio, B.clone().setY(0.4));
      curvas.push({ a, b, curva });
      const linha = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curva.getPoints(40)), new THREE.LineBasicMaterial({ color: P.dept(a).cor, transparent: true, opacity: 0.28 }));
      scene.add(linha);
      for (let i = 0; i < porConexao; i++) lista.push({ curva, t: i / porConexao + Math.random() * 0.1, v: 0.08 + Math.random() * 0.05 });
    });
    const geo = new THREE.BufferGeometry();
    const arr = new Float32Array(lista.length * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const sprite = textura(64, 64, (c, w) => { const gr = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.4, 'rgba(255,200,90,.8)'); gr.addColorStop(1, 'rgba(255,180,60,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, w); });
    particulas = new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.1, map: sprite.tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    scene.add(particulas);
    atualizar.push(dt => {
      lista.forEach((p, i) => {
        p.t = (p.t + dt * p.v) % 1;
        const v = p.curva.getPoint(p.t);
        arr[i * 3] = v.x; arr[i * 3 + 1] = v.y; arr[i * 3 + 2] = v.z;
      });
      geo.attributes.position.needsUpdate = true;
    });
  }

  /* um pacote de dados brilhante viajando entre dois setores */
  W.pacote = function (a, b, cor1, dur) {
    const A = W.centro(a), B = W.centro(b);
    const meio = A.clone().add(B).multiplyScalar(0.5);
    meio.y = 6 + A.distanceTo(B) * 0.09;
    const curva = new THREE.QuadraticBezierCurve3(A.clone().setY(1), meio, B.clone().setY(1));
    const s = esfera(scene, 0.45, cor1 || 0x67e8f9, 0, 0, 0, { e: cor1 || 0x67e8f9, ei: 2.5, unico: true });
    s.castShadow = false;
    const o = { t: 0 };
    gsap.to(o, { t: 1, duration: dur || 1.4, ease: 'power1.inOut', onUpdate: () => s.position.copy(curva.getPoint(o.t)), onComplete: () => { scene.remove(s); s.geometry.dispose(); } });
  };

  /* ---------------------------------------------------------------- comanda (o pedido que viaja) */
  let comanda = null, etiquetaEl = null, comandaSetor = 'salao';
  function criarComanda() {
    comanda = new THREE.Group();
    caixa(comanda, 1.3, 0.12, 1.7, 0xf6f2ea, 0, 0, 0, { e: 0xfff3d6, ei: 0.4, unico: true });
    const h = hamburguer(comanda, 0, 0.08, 0);
    h.scale.setScalar(0.75);
    const halo = malha(new THREE.RingGeometry(1.1, 1.35, 40), new THREE.MeshBasicMaterial({ color: 0xf5b800, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }), comanda, 0, -0.05, 0, false);
    halo.rotation.x = -Math.PI / 2;
    etiquetaEl = document.createElement('div');
    etiquetaEl.className = 'etiqueta';
    const tag = new P.libs.CSS2DObject(etiquetaEl);
    tag.position.set(0, 1.4, 0);
    comanda.add(tag);
    comanda.visible = false;
    scene.add(comanda);
    atualizar.push((dt, t) => { comanda.rotation.y += dt * 0.8; halo.material.opacity = 0.45 + Math.sin(t * 4) * 0.25; });
  }
  W.comanda = {
    mostrar(v) { comanda.visible = v; etiquetaEl.style.display = v ? '' : 'none'; },
    por(id, y) { comandaSetor = id; const c = W.centro(id); comanda.position.set(c.x, y == null ? 2.6 : y, c.z + (id === 'salao' ? -1 : 1)); },
    irPara(id, dur) {
      if (id === comandaSetor) { W.comanda.por(id); return; }
      const ini = comanda.position.clone();
      const c = W.centro(id);
      const fim = new THREE.Vector3(c.x, 2.6, c.z + (id === 'salao' ? -1 : 1));
      const meio = ini.clone().add(fim).multiplyScalar(0.5);
      meio.y = 7 + ini.distanceTo(fim) * 0.12;
      const curva = new THREE.QuadraticBezierCurve3(ini, meio, fim);
      const o = { t: 0 };
      comandaSetor = id;
      if (comanda.userData.tw) comanda.userData.tw.kill();
      comanda.userData.tw = gsap.to(o, { t: 1, duration: dur || 1.6, ease: 'power2.inOut', onUpdate: () => comanda.position.copy(curva.getPoint(o.t)) });
    },
    etiqueta(txt, classe) {
      etiquetaEl.textContent = txt || '';
      etiquetaEl.className = 'etiqueta' + (classe ? ' ' + classe : '');
      etiquetaEl.style.visibility = txt ? 'visible' : 'hidden';
    },
    bater() { gsap.fromTo(comanda.scale, { x: 1.5, y: 1.5, z: 1.5 }, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'back.out(3)' }); },
    recusar() {
      const p = comanda.position;
      gsap.fromTo(p, { x: p.x }, { x: p.x + 0.6, duration: 0.07, repeat: 5, yoyo: true });
    }
  };

  /* ---------------------------------------------------------------- consulta e destaque */
  W.centro = id => { const d = P.dept(id); return new THREE.Vector3(d.pos[0], 0, d.pos[1]); };
  W.destacar = function (id) {
    destacado = id;
    Object.values(setores).forEach(s => {
      const on = s.d.id === id;
      gsap.to(s.tapete.material, { opacity: on ? 0.42 : 0.16, emissiveIntensity: on ? 0.35 : 0.05, duration: 0.6 });
      gsap.to(s.moldura, { emissiveIntensity: on ? 2.2 : 0.6, duration: 0.6 });
      s.rotulo.classList.toggle('on', on);
    });
  };
  W.pulsar = function (id) {
    const s = setores[id];
    if (!s) return;
    gsap.fromTo(s.moldura, { emissiveIntensity: 4 }, { emissiveIntensity: destacado === id ? 2.2 : 0.6, duration: 1.2 });
  };
  W.setorPerto = function (x, z, raio) {
    let melhor = null, dist = raio;
    P.DEPTS.forEach(d => {
      const dx = Math.max(Math.abs(x - d.pos[0]) - d.tam[0] / 2, 0), dz = Math.max(Math.abs(z - d.pos[1]) - d.tam[1] / 2, 0);
      const dd = Math.hypot(dx, dz);
      if (dd < dist) { dist = dd; melhor = d; }
    });
    return melhor;
  };
  W.rotulos = on => document.getElementById('cena').classList.toggle('rotulos-off', !on);

  let localAtual = '';
  function verificarLocal() {
    if (W.caminhando) return;
    const t = controls.target;
    let melhor = null, dist = 1e9;
    P.DEPTS.forEach(d => {
      const dd = Math.hypot(d.pos[0] - t.x, d.pos[1] - t.z);
      if (dd < dist) { dist = dd; melhor = d; }
    });
    const nome = dist < 10 && camera.position.distanceTo(t) < 45 ? melhor.nome : 'Visão geral';
    if (nome !== localAtual) { localAtual = nome; W.aoMudarLocal && W.aoMudarLocal(nome); }
  }

  /* clique num setor (no chão) */
  function ligarCliques() {
    const ray = new THREE.Raycaster(), m = new THREE.Vector2();
    let ini = null;
    const tapetes = () => Object.values(setores).map(s => s.tapete);
    renderer.domElement.addEventListener('pointerdown', e => { ini = [e.clientX, e.clientY]; });
    renderer.domElement.addEventListener('pointerup', e => {
      if (!ini || Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 6 || !controls.enabled || W.caminhando) return;
      m.x = (e.clientX / window.innerWidth) * 2 - 1;
      m.y = -(e.clientY / window.innerHeight) * 2 + 1;
      ray.setFromCamera(m, camera);
      const hit = ray.intersectObjects(tapetes(), false)[0];
      if (hit && W.aoClicarSetor) W.aoClicarSetor(hit.object.userData.setor);
    });
    renderer.domElement.addEventListener('dblclick', e => {
      if (!controls.enabled || W.caminhando) return;
      m.x = (e.clientX / window.innerWidth) * 2 - 1;
      m.y = -(e.clientY / window.innerHeight) * 2 + 1;
      ray.setFromCamera(m, camera);
      const hit = ray.intersectObjects(scene.children, true).find(h => h.object.isMesh && h.object.visible);
      if (hit && W.aoDuploClique) W.aoDuploClique(hit.point);
    });
  }

  /* ---------------------------------------------------------------- telas desenhadas */
  const fundo = (c, w, h, cor1) => { c.fillStyle = cor1; c.fillRect(0, 0, w, h); };
  const DESENHO = {
    site(hash) {
      telas.site.desenhar((c, w, h) => {
        fundo(c, w, h, '#F6F2EA');
        c.fillStyle = '#e3dacb'; c.fillRect(0, 0, w, 54);
        ['#e5484d', '#f5b800', '#2fbf71'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.arc(26 + i * 24, 27, 8, 0, 7); c.fill(); });
        retArred(c, 110, 11, w - 140, 32, 16, '#fff');
        texto(c, 'paonachapa.vercel.app/', 128, 28, 20, '#5b544b', 600);
        texto(c, hash, 128 + c.measureText('paonachapa.vercel.app/').width + 2, 28, 20, '#d7261e', 800);
        c.fillStyle = '#0E0D0B'; c.fillRect(0, 54, w, 56);
        texto(c, 'PÃO NA CHAPA', 24, 82, 30, '#F5B800', 900, 'left', '"Big Shoulders Display", Impact, sans-serif');
        if (hash === '#cardapio' || hash === '#carrinho') {
          ['X-Burger', 'Duplo bacon', 'Fritas', 'Refri'].forEach((s, i) => {
            const x = 24 + i * ((w - 48) / 4);
            retArred(c, x, 130, (w - 48) / 4 - 14, 200, 12, i === 1 ? '#fff3cc' : '#fff');
            c.fillStyle = '#d9a05b'; c.beginPath(); c.arc(x + 70, 190, 38, 0, 7); c.fill();
            texto(c, s, x + 14, 258, 20, '#1a1714', 800);
            texto(c, 'preço vem do banco', x + 14, 288, 14, '#7c7366', 600);
          });
          if (hash === '#carrinho') { retArred(c, w - 300, 342, 276, 40, 20, '#F5B800'); texto(c, 'Carrinho (1) · no navegador', w - 162, 362, 17, '#1a1400', 800, 'center'); }
        } else if (hash === '#entrar') {
          retArred(c, w / 2 - 200, 140, 400, 220, 16, '#fff');
          texto(c, 'Entrar para finalizar', w / 2, 175, 22, '#1a1714', 800, 'center');
          retArred(c, w / 2 - 170, 205, 340, 36, 8, '#efe9de'); texto(c, 'e-mail', w / 2 - 155, 223, 16, '#8a8275', 600);
          retArred(c, w / 2 - 170, 250, 340, 36, 8, '#efe9de'); texto(c, 'senha', w / 2 - 155, 268, 16, '#8a8275', 600);
          retArred(c, w / 2 - 170, 300, 340, 40, 20, '#1a1714'); texto(c, 'Entrar com Google', w / 2, 320, 17, '#fff', 800, 'center');
        } else if (hash === '#checkout') {
          texto(c, 'Finalizar pedido', 24, 150, 28, '#1a1714', 800);
          ['Entrega · Centro', 'Pagamento: cartão na entrega', 'Total: calculado pelo banco'].forEach((s, i) => texto(c, '• ' + s, 30, 200 + i * 40, 22, '#3a332c', 600));
          retArred(c, 24, 330, 300, 44, 22, '#F5B800'); texto(c, 'Finalizar pedido', 174, 352, 20, '#1a1400', 800, 'center');
        } else {
          texto(c, 'Pedido #7F3A2C', 24, 150, 28, '#1a1714', 800);
          ['Confirmado', 'Em preparação', 'Saiu para entrega', 'Entregue'].forEach((s, i) => {
            c.fillStyle = '#d7261e'; c.beginPath(); c.arc(40, 200 + i * 42, 9, 0, 7); c.fill();
            texto(c, s, 62, 200 + i * 42, 20, '#3a332c', 700);
          });
          retArred(c, w - 260, 140, 230, 230, 12, '#dfe9d8');
          texto(c, 'mapa do entregador', w - 145, 350, 15, '#3d5b3a', 700, 'center');
          c.fillStyle = '#e11d48'; c.beginPath(); c.arc(w - 140, 240, 12, 0, 7); c.fill();
        }
      });
    },
    admin(estado) {
      const [m1, m2, m3] = telas.admin;
      m1.desenhar((c, w, h) => {
        fundo(c, w, h, '#120f1c');
        texto(c, 'PEDIDOS', 16, 22, 18, '#c4b5fd', 800);
        if (estado >= 1) { retArred(c, 12, 44, w - 24, 60, 8, estado === 1 ? '#f5b800' : '#2fbf71'); texto(c, '#7F3A2C · ' + (estado === 1 ? 'NOVO!' : 'Confirmado'), 22, 74, 18, '#111', 800); }
        else texto(c, 'aguardando pedidos...', 16, 74, 16, '#8b82a8', 600);
        texto(c, 'Realtime: conectado', 16, h - 18, 14, '#67e8f9', 700);
      });
      m2.desenhar((c, w, h) => {
        fundo(c, w, h, '#120f1c');
        texto(c, 'VENDAS · 7 DIAS', 16, 22, 16, '#c4b5fd', 800);
        [40, 62, 48, 80, 70, 96, 88].forEach((v, i) => { c.fillStyle = '#8b5cf6'; c.fillRect(20 + i * 32, h - 20 - v, 20, v); });
      });
      m3.desenhar((c, w, h) => {
        fundo(c, w, h, '#120f1c');
        texto(c, 'CONTROLE', 16, 22, 16, '#c4b5fd', 800);
        ['Cardápio', 'Cupons', 'Estoque', 'Usuários'].forEach((s, i) => texto(c, '▸ ' + s, 20, 54 + i * 24, 16, '#e9e5f5', 600));
      });
    },
    calc(modo) {
      telas.calc.desenhar((c, w, h) => {
        fundo(c, w, h, '#0b1210');
        if (modo === 'fraude') {
          texto(c, 'navegador mandou: R$ 0,01', 14, 34, 18, '#e5484d', 800);
          texto(c, 'IGNORADO', 14, 74, 28, '#e5484d', 900);
          texto(c, 'preço real (produtos): R$ 32,90', 14, 116, 17, '#7ee2a8', 700);
        } else if (modo === 'recalculo') {
          ['X-Burger duplo  R$ 28,90', '+ bacon        R$ 4,00', '+ taxa Centro  R$ 6,00'].forEach((s, i) => texto(c, s, 14, 26 + i * 28, 17, '#eaf5ec', 600, 'left', 'ui-monospace, Menlo, monospace'));
          texto(c, '= R$ 38,90', 14, 118, 24, '#F5B800', 900, 'left', 'ui-monospace, Menlo, monospace');
        } else if (modo === 'codigo') {
          texto(c, 'código informado: 4 8 2 7', 14, 40, 19, '#eaf5ec', 700);
          texto(c, 'CONFERE ✓', 14, 96, 30, '#2fbf71', 900);
        } else {
          texto(c, 'aguardando solicitação', 14, h / 2, 18, '#5f7a6c', 600);
        }
      });
    },
    ticket(on) {
      telas.ticket.desenhar((c, w, h) => {
        if (!on) { fundo(c, w, h, '#2a2a2a'); texto(c, 'sem comandas', w / 2, h / 2, 22, '#777', 700, 'center'); return; }
        fundo(c, w, h, '#fffdf6');
        texto(c, 'COMANDA #7F3A2C', 16, 26, 22, '#1a1714', 900);
        texto(c, '1× X-Burger duplo', 16, 66, 22, '#1a1714', 700);
        texto(c, '   + bacon · sem cebola', 16, 96, 18, '#5b544b', 600);
        ['telefone', 'endereço', 'valores'].forEach((s, i) => { texto(c, '✕ ' + s + ': não enviado', 16, 140 + i * 26, 17, '#d7261e', 700); });
      });
    },
    quadro(estado) {
      telas.quadro.desenhar((c, w, h) => {
        fundo(c, w, h, '#160b0e');
        texto(c, 'ENTREGAS DISPONÍVEIS', 20, 30, 24, '#fda4af', 900);
        if (estado <= 0) { texto(c, 'nenhuma entrega pronta', 20, 90, 20, '#9f7a80', 600); return; }
        retArred(c, 16, 56, w - 32, 70, 10, estado >= 2 ? '#2fbf71' : '#f5b800');
        texto(c, 'Pedido pronto · Bairro: Centro · cartão', 30, 80, 20, '#111', 800);
        texto(c, estado >= 2 ? 'Pego por: Ana (entregador_pegar)' : 'Toque em "Pegar entrega"', 30, 106, 17, '#222', 700);
        if (estado >= 3) {
          texto(c, 'LIBERADO PARA QUEM PEGOU:', 20, 160, 18, '#fda4af', 800);
          texto(c, 'Rua das Flores, 123 · Maria · (47) 9••••-••12', 20, 192, 18, '#fff', 600);
          texto(c, 'status: saiu_entrega', 20, 220, 16, '#7ee2a8', 700);
        } else texto(c, 'endereço e telefone: escondidos até alguém pegar', 20, 170, 17, '#c9a7ad', 600);
      });
    },
    celular(on) {
      telas.celular.desenhar((c, w, h) => {
        fundo(c, w, h, '#0f1115');
        texto(c, '09:41', w / 2, 30, 20, '#fff', 700, 'center');
        if (!on) return;
        retArred(c, 10, 70, w - 20, 120, 14, '#f6f2ea');
        texto(c, 'Pão na Chapa', 22, 96, 17, '#7a1f1f', 900);
        texto(c, 'Pedido #7F3A2C', 22, 126, 16, '#1a1714', 700);
        texto(c, on, 22, 156, 15, '#3a332c', 600);
      });
    }
  };

  /* ---------------------------------------------------------------- estado da simulação
     i = índice da etapa (0 a 23) ou -1 para o restaurante "em repouso" */
  W.estado = function (i) {
    const hash = i < 1 ? '#cardapio' : i < 2 ? '#carrinho' : i < 4 ? '#entrar' : i < 5 ? '#checkout' : i < 6 ? '#checkout' : '#pedido/7F3A2C';
    DESENHO.site(i < 0 ? '#cardapio' : hash);
    W.carrinhoItem.visible = i >= 1;
    DESENHO.admin(i >= 11 ? 2 : i >= 10 ? 1 : 0);
    DESENHO.ticket(i >= 12 && i <= 14);
    const naChapa = i === 12 || i === 13;
    W.chapaHamb.visible = naChapa;
    W.chapaHamb.children.forEach((ch, k) => { ch.visible = i === 13 || k < 2; });
    W.caixaPronta.visible = i === 14 || i === 15;
    DESENHO.quadro(i >= 17 ? 3 : i >= 16 ? 2 : i >= 15 ? 1 : 0);
    DESENHO.celular(i >= 22 ? 'Entregue! Bom apetite.' : i >= 17 ? 'Saiu para entrega' : i >= 11 ? 'Pedido confirmado' : '');
    DESENHO.calc(i === 7 ? 'recalculo' : i === 21 ? 'codigo' : '');
    // moto e pino do GPS
    const naRota = i >= 17;
    const prog = i >= 21 ? 1 : i >= 19 ? 0.55 : 0;
    if (naRota) { const p = W.rota.getPoint(prog); W.moto.position.set(p.x, 0, p.z); }
    else W.moto.position.copy(W.motoGaragem);
    W.pino.visible = i >= 18 && i <= 23;
    if (W.pino.visible) { const p = W.rota.getPoint(prog); W.pino.position.set(p.x, 0, p.z); }
    W.leitorAdmin.material.emissive.setHex(i === 11 ? 0x2fbf71 : 0xf5b800);
  };
  W.limpar = function () {
    W.estado(-1);
    W.catraca.material.emissive.setHex(0x2fbf71);
    W.catraca.material.color.setHex(0x2fbf71);
    W.laser.material.color.setHex(0x2fbf71);
    W.cabine.material.emissiveIntensity = 0;
    W.botaoWebhook.material.emissiveIntensity = 0;
    W.cofre.children[0].material.color.setHex(0x3a3f47);
    W.docs && W.docs.forEach(d => { d.position.copy(d.userData.inicio); d.visible = true; });
    W.fotoUpload.position.set(0, 1.6, 3);
    W.fotoUpload.visible = true;
    W.aneisVel = 0.35;
    if (W.chaves) { W.chaves.forEach(remover); W.chaves = null; }
    W.comanda && W.comanda.mostrar(false);
  };

  /* ---------------------------------------------------------------- efeitos de cada etapa */
  const som = () => P.som;
  const pulo = (obj, alt) => gsap.fromTo(obj.position, { y: obj.position.y }, { y: obj.position.y + (alt || 0.6), duration: 0.25, yoyo: true, repeat: 1, ease: 'power1.out' });
  function carimbar() {
    gsap.timeline()
      .to(W.carimbo.position, { y: 2.1, duration: 0.25, ease: 'power1.out' })
      .to(W.carimbo.position, { y: 1.25, duration: 0.12, ease: 'power3.in', onComplete: () => som().carimbo() });
  }
  function onda(alvos) {
    W.aneisVel = 1.4;
    gsap.delayedCall(2.2, () => { W.aneisVel = 0.35; });
    gsap.fromTo(W.antena.material, { emissiveIntensity: 5 }, { emissiveIntensity: 2, duration: 1.4 });
    (alvos || ['admin', 'cozinha', 'salao', 'entregas']).forEach((a, i) => gsap.delayedCall(0.15 * i, () => W.pacote('realtime', a, 0x67e8f9, 1.3)));
    som().pulso();
  }
  function tocarSino() {
    gsap.fromTo(W.sino.rotation, { z: 0.35 }, { z: 0, duration: 1.2, ease: 'elastic.out(1.2, 0.25)' });
    som().sino();
  }
  function edgeFunction() {
    gsap.timeline()
      .to(W.botaoWebhook.material, { emissiveIntensity: 3, duration: 0.15 })
      .add(() => W.pacote('notificacoes', 'notificacoes', 0xf5b800, 0.1))
      .to(W.cabine.material, { emissiveIntensity: 1.4, duration: 0.3 }, '+=0.3')
      .to(W.celular.position, { y: 0.4, duration: 0.2, yoyo: true, repeat: 3 })
      .to(W.cabine.material, { emissiveIntensity: 0, duration: 0.6 }, '+=0.6')
      .to(W.botaoWebhook.material, { emissiveIntensity: 0, duration: 0.4 }, '<');
  }
  function gps(de, ate, dur) {
    const o = { t: de };
    W.pino.visible = true;
    gsap.to(o, {
      t: ate, duration: dur, ease: 'none', onUpdate: () => {
        const p = W.rota.getPoint(o.t);
        W.moto.position.set(p.x, 0, p.z);
        W.pino.position.set(p.x, 0, p.z);
        const q = W.rota.getTangent(Math.min(o.t, 0.999));
        W.moto.rotation.y = Math.atan2(-q.z, q.x);
      }
    });
  }

  W.fx = {
    cardapio() { pulo(W.cliente); som().clique(); },
    carrinho() { W.carrinhoItem.visible = true; pulo(W.carrinhoItem, 0.8); som().clique(); },
    login() { gsap.fromTo(W.catraca.material, { emissiveIntensity: 4 }, { emissiveIntensity: 1.4, duration: 1 }); som().clique(); },
    cracha() { gsap.fromTo(W.cracha.scale, { x: 1.8, y: 1.8, z: 1.8 }, { x: 1, y: 1, z: 1, duration: 0.8, ease: 'back.out(2)' }); som().aprovado(); },
    checkout() { pulo(W.cliente); som().clique(); },
    envio() { W.pacote('salao', 'gerencia', 0xf5b800, 1.4); som().sopro(); },
    gerente() { pulo(W.gerente, 0.3); },
    recalculo() { carimbar(); },
    gravar() {
      ['pedidos', 'pedido_itens', 'pedido_eventos'].forEach((n, i) => {
        const b = W.blocos[n];
        gsap.delayedCall(i * 0.35, () => { gsap.fromTo(b.material, { emissiveIntensity: 2.4 }, { emissiveIntensity: 0.25, duration: 1.6 }); pulo(b, 0.5); });
      });
      som().aprovado();
    },
    onda() { onda(); gsap.delayedCall(0.5, () => { W.pacote('banco', 'notificacoes', 0xf5b800, 1); tocarSino(); }); },
    alerta() { som().sino(); W.pulsar('admin'); },
    aceitar() { carimbar(); W.pacote('admin', 'gerencia', 0x8b5cf6, 1.1); som().aprovado(); },
    comanda() { onda(['cozinha']); gsap.fromTo(W.ticketMesh.scale, { x: 0.2, y: 0.2 }, { x: 1, y: 1, duration: 0.7, ease: 'back.out(2)' }); },
    chapa() { som().chiado(); pulo(W.cozinheiro, 0.3); },
    pronto() { pulo(W.caixaPronta, 0.6); som().aprovado(); onda(['entregas', 'salao']); },
    quadro() { som().sino(); W.pulsar('entregas'); },
    pegar() { pulo(W.entregador, 0.5); som().aprovado(); },
    liberar() { som().clique(); gsap.to(W.moto.position, { x: W.rota.getPoint(0).x, z: W.rota.getPoint(0).z, duration: 1.2, ease: 'power1.inOut' }); },
    gps() { gps(0, 0.55, 3.2); W.pacote('mapa', 'gerencia', 0xe11d48, 1.2); },
    acompanhar() { onda(['salao']); gsap.delayedCall(0.4, () => edgeFunction()); },
    codigo() { gps(0.55, 1, 2.2); },
    validar() { DESENHO.calc('codigo'); carimbar(); W.pacote('mapa', 'gerencia', 0x2fbf71, 1.1); },
    concluir() { W.fx.gravar(); gsap.delayedCall(0.4, () => { tocarSino(); edgeFunction(); }); },
    apagar() { gsap.to(W.pino.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.8, onComplete: () => { W.pino.visible = false; W.pino.scale.setScalar(1); } }); som().sopro(); },

    /* regras de segurança */
    regraPreco() {
      DESENHO.calc('');
      W.comanda.mostrar(true);
      W.comanda.por('salao');
      W.comanda.etiqueta('R$ 0,01 · alterado no navegador', 'vermelha');
      gsap.delayedCall(1.0, () => W.comanda.irPara('gerencia', 1.6));
      gsap.delayedCall(2.8, () => { carimbar(); DESENHO.calc('fraude'); W.comanda.recusar(); som().negado(); });
      gsap.delayedCall(4.2, () => { W.comanda.etiqueta('R$ 32,90 · preço real da tabela produtos', 'verde'); W.comanda.bater(); som().aprovado(); });
    },
    regraRls() {
      W.comanda.mostrar(true);
      W.comanda.por('gerencia');
      W.comanda.etiqueta('Cliente A pede o pedido do Cliente B', 'vermelha');
      gsap.delayedCall(0.6, () => W.comanda.irPara('rls', 1.4));
      gsap.delayedCall(2.2, () => {
        W.laser.material.color.setHex(0xe5484d); W.catraca.material.color.setHex(0xe5484d);
        W.comanda.recusar(); som().negado(); W.comanda.etiqueta('BLOQUEADO pelo RLS', 'vermelha');
      });
      gsap.delayedCall(4.0, () => { W.laser.material.color.setHex(0x2fbf71); W.comanda.etiqueta('Cliente A pede o próprio pedido', 'azul'); });
      gsap.delayedCall(5.0, () => { W.comanda.irPara('banco', 1.4); som().aprovado(); });
      gsap.delayedCall(6.5, () => W.comanda.etiqueta('Liberado: só as linhas dele', 'verde'));
    },
    regraChaves() {
      W.comanda.mostrar(false);
      if (W.chaves) W.chaves.forEach(remover);
      const fazerChave = (corK, txt, classe) => {
        const k = new THREE.Group();
        malha(new THREE.TorusGeometry(0.35, 0.1, 8, 20), mat(corK, { m: 0.8, r: 0.25, e: corK, ei: 0.3, unico: true }), k, 0, 0, 0);
        caixa(k, 1.2, 0.16, 0.12, corK, 0.75, 0, 0, { m: 0.8, r: 0.25 });
        caixa(k, 0.12, 0.3, 0.12, corK, 1.2, -0.18, 0, { m: 0.8, r: 0.25 });
        const el = document.createElement('div');
        el.className = 'etiqueta ' + classe;
        el.textContent = txt;
        const tag = new P.libs.CSS2DObject(el);
        tag.position.set(0.5, 0.9, 0);
        k.add(tag);
        scene.add(k);
        return k;
      };
      const banco = W.centro('banco');
      const pub = fazerChave(0xf5b800, 'chave pública · js/config.js', '');
      const sec = fazerChave(0xe5484d, 'chave secreta (service_role) · só no servidor', 'vermelha');
      W.chaves = [pub, sec];
      pub.position.set(banco.x - 2, 3, banco.z);
      sec.position.set(banco.x + 6.4, 3, banco.z - 5);
      const sal = W.centro('salao');
      gsap.to(pub.position, { x: sal.x, z: sal.z - 3, y: 6, duration: 2.4, delay: 0.6, ease: 'power2.inOut' });
      gsap.to(pub.rotation, { y: Math.PI * 4, duration: 3, delay: 0.6 });
      gsap.to(sec.position, { y: 1.2, duration: 1.4, delay: 3.2, ease: 'power2.in', onComplete: () => { W.cofre.children[0].material.color.setHex(0x22262c); som().carimbo(); } });
    },

    /* demonstrações rápidas usadas no tour */
    demo(id) {
      const d = {
        salao: () => { DESENHO.site('#cardapio'); pulo(W.cliente); },
        recepcao: () => W.fx.cracha(),
        gerencia: () => { DESENHO.calc('recalculo'); carimbar(); },
        banco: () => W.fx.gravar(),
        rls: () => { gsap.fromTo(W.laser.material, { opacity: 0.6 }, { opacity: 0.18, duration: 1.4 }); },
        realtime: () => onda(),
        admin: () => { DESENHO.admin(1); som().sino(); },
        cozinha: () => { DESENHO.ticket(true); W.chapaHamb.visible = true; W.chapaHamb.children.forEach(c => (c.visible = true)); som().chiado(); },
        entregas: () => { DESENHO.quadro(1); pulo(W.entregador, 0.4); },
        mapa: () => { W.pino.visible = true; gps(0, 1, 4); },
        storage: () => { gsap.fromTo(W.fotoUpload.position, { y: 4, z: 3 }, { y: 2.2, z: -3.4, duration: 1.6, ease: 'power2.inOut' }); som().sopro(); },
        notificacoes: () => { tocarSino(); DESENHO.celular('Saiu para entrega'); edgeFunction(); },
        github: () => W.docs.forEach((doc, i) => gsap.to(doc.position, { x: 3 - 1.5 + (i % 2), y: 0.9, z: 6 + i * 0.1, duration: 0.8, delay: i * 0.25, ease: 'power2.inOut', onComplete: () => { gsap.to(doc.position, { x: 12, duration: 1.2, delay: 0.2, onComplete: () => { doc.visible = false; } }); } }))
      }[id];
      if (d) d();
    }
  };
})(window.PNC3D);
