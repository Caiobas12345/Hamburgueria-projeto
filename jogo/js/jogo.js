/* =====================================================================
   PÃO NA CHAPA · Monte o hambúrguer
   Ingredientes caem sobre o balcão; o jogador move a tábua e pega
   cada um na ordem da comanda (de baixo para cima).
   Tudo é desenhado com formas low poly do Three.js — sem modelos nem áudios.
===================================================================== */
(function () {
  'use strict';
  const J = (window.JOGO = window.JOGO || {});
  const $ = id => document.getElementById(id);
  const aleat = (a, b) => a + Math.random() * (b - a);
  const sortear = lista => lista[Math.floor(Math.random() * lista.length)];
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

  let T, renderer, scene, camera, composer, alta;
  let tabua, pilha, neon, fumacas = [];
  const camBase = { x: 0, y: 0, z: 0, olharY: 2.3 };

  /* posições do mundo (unidades ≈ palmos; o tampo do balcão fica em y = 0) */
  const cfg = { limite: 5, nasceY: 8, zJogo: 0.6, tabuaTopo: 0.15, raioPega: 1.05 };

  /* ================================================================ áudio
     sons sintetizados com WebAudio, nada para baixar */
  const som = { ligado: true, ctx: null };
  function tom(freq, dur, tipo, vol, atraso, freqFim) {
    if (!som.ligado) return;
    try {
      som.ctx = som.ctx || new (window.AudioContext || window.webkitAudioContext)();
      const c = som.ctx, t = c.currentTime + (atraso || 0);
      const o = c.createOscillator(), g = c.createGain();
      o.type = tipo || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (freqFim) o.frequency.exponentialRampToValueAtTime(freqFim, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + dur + 0.03);
    } catch (e) { /* sem áudio neste navegador: o jogo segue mudo */ }
  }
  const sons = {
    pega: n => { tom(330 + n * 45, 0.12, 'triangle', 0.2, 0, 520 + n * 45); },
    erro: () => { tom(180, 0.28, 'sawtooth', 0.12, 0, 90); tom(120, 0.3, 'square', 0.05, 0.04); },
    caiu: () => { tom(140, 0.08, 'sine', 0.06, 0, 70); },
    entregue: () => [523, 659, 784, 1047].forEach((f, i) => tom(f, 0.18, 'triangle', 0.16, i * 0.08)),
    tique: () => tom(880, 0.05, 'square', 0.04),
    fim: () => [392, 330, 262, 196].forEach((f, i) => tom(f, 0.34, 'triangle', 0.15, i * 0.2)),
  };

  /* ================================================================ peças low poly */
  const mats = {};
  function mat(cor, o) {
    o = o || {};
    const k = cor + JSON.stringify(o);
    if (!mats[k]) {
      mats[k] = new T.MeshStandardMaterial({
        color: cor, roughness: o.r == null ? 0.7 : o.r, metalness: o.m || 0,
        emissive: o.e || 0x000000, emissiveIntensity: o.ei || 0, flatShading: true,
      });
    }
    return mats[k];
  }
  function malha(geo, m, pai, x, y, z, sombra) {
    const me = new T.Mesh(geo, m);
    me.position.set(x || 0, y || 0, z || 0);
    me.castShadow = alta && sombra !== false;
    me.receiveShadow = alta;
    pai.add(me);
    return me;
  }
  const caixa = (pai, w, h, d, cor, x, y, z, o) =>
    malha(new T.BoxGeometry(w, h, d), cor.isMaterial ? cor : mat(cor, o), pai, x, y, z);
  const cilindro = (pai, rt, rb, h, cor, x, y, z, seg, o) =>
    malha(new T.CylinderGeometry(rt, rb, h, seg || 10), cor.isMaterial ? cor : mat(cor, o), pai, x, y, z);

  /* ruído determinístico: vértices repetidos na costura recebem o mesmo deslocamento */
  function ruido(a, b, s) {
    const n = Math.sin(a * 12.9898 + b * 78.233 + s * 37.719) * 43758.5453;
    return (n - Math.floor(n)) * 2 - 1;
  }
  /* deixa a borda de um cilindro ondulada (alface, carne) */
  function ondularBorda(geo, ampY, ampR, semente) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      if (Math.hypot(x, z) < 0.2) continue;
      const k = ruido(Math.round(Math.atan2(z, x) * 40), 0, semente);
      const s = 1 + k * ampR;
      p.setXYZ(i, x * s, p.getY(i) + k * ampY, z * s);
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  }

  function texturaCanvas(w, h, desenhar) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    desenhar(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  /* ================================================================ ingredientes
     cada um nasce com a base em y = 0; h é a altura que ocupa na pilha */
  const ING = {
    paoBase: {
      nome: 'Pão de baixo', cor: '#d98a3a', h: 0.42,
      criar: g => {
        cilindro(g, 0.95, 0.86, 0.38, 0xd98a3a, 0, 0.19, 0, 12, { r: 0.55 });
        cilindro(g, 0.9, 0.9, 0.04, 0xf3d9a4, 0, 0.39, 0, 12);
      },
    },
    carne: {
      nome: 'Carne', cor: '#5a2c16', h: 0.32,
      criar: g => {
        const m = cilindro(g, 1.0, 1.0, 0.3, 0x4a2412, 0, 0.15, 0, 11, { r: 0.8 });
        ondularBorda(m.geometry, 0.025, 0.05, 1);
      },
    },
    queijo: {
      nome: 'Queijo', cor: '#f5b800', h: 0.08,
      criar: g => {
        const geo = new T.BoxGeometry(1.95, 0.07, 1.95, 2, 1, 2);
        const p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const cx = Math.abs(p.getX(i)) > 0.5, cz = Math.abs(p.getZ(i)) > 0.5;
          if (cx && cz) p.setY(i, p.getY(i) - 0.26);       // pontas caídas
          else if (cx || cz) p.setY(i, p.getY(i) - 0.05);
        }
        geo.computeVertexNormals();
        malha(geo, mat(0xf5b800, { r: 0.35 }), g, 0, 0.04, 0).rotation.y = Math.PI / 4;
      },
    },
    alface: {
      nome: 'Alface', cor: '#4caf2e', h: 0.13,
      criar: g => {
        const m = cilindro(g, 1.14, 1.12, 0.1, 0x4caf2e, 0, 0.06, 0, 16, { r: 0.5 });
        ondularBorda(m.geometry, 0.08, 0.07, 2);
      },
    },
    tomate: {
      nome: 'Tomate', cor: '#d8281c', h: 0.13,
      criar: g => {
        for (const x of [-0.46, 0.46]) {
          cilindro(g, 0.48, 0.48, 0.12, 0xd8281c, x, 0.06, 0, 9, { r: 0.35 });
          cilindro(g, 0.3, 0.3, 0.13, 0xf0644a, x, 0.065, 0, 7, { r: 0.4 });
        }
      },
    },
    cebola: {
      nome: 'Cebola', cor: '#d9b8e0', h: 0.11,
      criar: g => {
        [[-0.42, 0.12, 0.42], [0.38, -0.18, 0.38], [0.02, 0.45, 0.32], [0.1, -0.5, 0.28]].forEach(([x, z, r]) => {
          const t = malha(new T.TorusGeometry(r, 0.075, 4, 10), mat(0xe2c6ea, { r: 0.4 }), g, x, 0.06, z);
          t.rotation.x = Math.PI / 2;
        });
      },
    },
    bacon: {
      nome: 'Bacon', cor: '#a8432f', h: 0.14,
      criar: g => {
        for (const z of [-0.26, 0.26]) {
          const geo = new T.BoxGeometry(2.0, 0.07, 0.38, 10, 1, 1);
          const p = geo.attributes.position;
          for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.sin(p.getX(i) * 4 + z * 6) * 0.05);
          geo.computeVertexNormals();
          const m = malha(geo, mat(0xa8432f, { r: 0.5 }), g, 0, 0.08, z);
          m.rotation.y = z * 0.35;
          const faixa = malha(new T.BoxGeometry(1.9, 0.075, 0.1, 10, 1, 1), mat(0xf1c7a8, { r: 0.6 }), g, 0, 0.085, z, false);
          faixa.rotation.y = z * 0.35;
          const pf = faixa.geometry.attributes.position;
          for (let i = 0; i < pf.count; i++) pf.setY(i, pf.getY(i) + Math.sin(pf.getX(i) * 4 + z * 6) * 0.05);
        }
      },
    },
    paoTopo: {
      nome: 'Pão de cima', cor: '#e39a45', h: 0.62,
      criar: g => {
        const cupula = malha(new T.SphereGeometry(0.97, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xd98a3a, { r: 0.55 }), g);
        cupula.scale.y = 0.68;
        malha(new T.CircleGeometry(0.97, 12), mat(0xf3d9a4), g, 0, 0.005, 0).rotation.x = Math.PI / 2;
        const gergelim = mat(0xfbf1d6, { r: 0.5 });
        for (let i = 0; i < 16; i++) {
          const fi = aleat(0.2, 1.15), te = aleat(0, Math.PI * 2), r = 0.975;
          const s = malha(new T.IcosahedronGeometry(0.055, 0), gergelim, g,
            r * Math.sin(fi) * Math.cos(te), r * 0.68 * Math.cos(fi), r * Math.sin(fi) * Math.sin(te), false);
          s.scale.set(1, 0.45, 0.6);
          s.rotation.set(aleat(0, 3), aleat(0, 3), aleat(0, 3));
        }
      },
    },
  };
  const RECHEIOS = ['carne', 'queijo', 'alface', 'tomate', 'cebola', 'bacon'];
  const TODOS = Object.keys(ING);
  const CLIENTES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fábio', 'Gabi', 'Heitor', 'Iara', 'João', 'Lia', 'Marcos', 'Nina', 'Otávio', 'Paula', 'Rafa', 'Sofia', 'Téo'];

  let materialDestaque;
  function criarIngrediente(tipo) {
    const g = new T.Group();
    ING[tipo].criar(g);
    g.userData.tipo = tipo;
    return g;
  }
  function anelDestaque(g) {
    const a = new T.Mesh(new T.RingGeometry(1.2, 1.36, 28), materialDestaque);
    a.rotation.x = -Math.PI / 2;
    a.position.y = 0.02;
    a.renderOrder = 2;
    g.add(a);
    return a;
  }
  function descartar(obj) {
    if (obj.parent) obj.parent.remove(obj);
    obj.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  }

  /* ================================================================ cenário */
  function montarCenario() {
    scene.background = new T.Color(0x0d0b10);
    scene.fog = new T.Fog(0x0d0b10, 24, 48);

    /* luzes: céu quente, uma luz de cima (faz a sombra que ajuda a mirar) e pendentes */
    scene.add(new T.HemisphereLight(0xffe7cc, 0x2a1d16, 0.75));
    const sol = new T.DirectionalLight(0xffd9a8, 1.5);
    sol.position.set(1.5, 14, 5);
    sol.target.position.set(0, 0, cfg.zJogo);
    sol.castShadow = alta;
    if (alta) {
      sol.shadow.mapSize.set(2048, 2048);
      Object.assign(sol.shadow.camera, { left: -11, right: 11, top: 8, bottom: -8, near: 2, far: 30 });
      sol.shadow.bias = -0.0005;
    }
    scene.add(sol, sol.target);

    /* parede: azulejo creme embaixo, bordô em cima */
    const azulejo = texturaCanvas(256, 256, (c, w, h) => {
      c.fillStyle = '#e9dcc6'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#c9b99d';
      for (let i = 0; i <= 4; i++) { c.fillRect(i * 64 - 2, 0, 4, h); c.fillRect(0, i * 64 - 2, w, 4); }
    });
    azulejo.wrapS = azulejo.wrapT = T.RepeatWrapping;
    azulejo.repeat.set(12, 1);
    malha(new T.PlaneGeometry(48, 3.4), new T.MeshStandardMaterial({ map: azulejo, roughness: 0.45 }), scene, 0, 1.5, -4.5, false);
    caixa(scene, 48, 0.22, 0.2, 0x7a1f1f, 0, 3.2, -4.45);
    malha(new T.PlaneGeometry(48, 14), mat(0x5e2219, { r: 0.92 }), scene, 0, 10.2, -4.55, false);

    /* letreiro neon */
    const texNeon = texturaCanvas(1024, 240, (c, w, h) => {
      c.font = '900 150px "Big Shoulders Display", Impact, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.shadowColor = '#ff7a1a'; c.shadowBlur = 28;
      c.fillStyle = '#ffd38a';
      c.fillText('PÃO NA CHAPA', w / 2, h / 2 + 8);
      c.shadowBlur = 0; c.fillStyle = '#fff3dc';
      c.fillText('PÃO NA CHAPA', w / 2, h / 2 + 8);
    });
    neon = new T.Mesh(new T.PlaneGeometry(8.5, 2), new T.MeshBasicMaterial({ map: texNeon, transparent: true, toneMapped: false, color: 0xffffff }));
    neon.position.set(0, 4.85, -4.4);
    scene.add(neon);
    const luzNeon = new T.PointLight(0xff8a3a, 30, 14, 1.6);
    luzNeon.position.set(0, 4.8, -3.2);
    scene.add(luzNeon);

    /* quadro de cardápio (preços fictícios) */
    const texMenu = texturaCanvas(512, 400, (c, w, h) => {
      c.fillStyle = '#16120f'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#8a5a33'; c.lineWidth = 16; c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = '#f5b800'; c.font = '900 56px "Big Shoulders Display", Impact, sans-serif';
      c.textAlign = 'center'; c.fillText('CARDÁPIO', w / 2, 82);
      c.font = '700 34px Manrope, sans-serif'; c.textAlign = 'left';
      [['X-Burger', '24'], ['X-Salada', '26'], ['X-Bacon', '29'], ['Batata', '14']].forEach(([n, p], i) => {
        c.fillStyle = '#efe6d6'; c.fillText(n, 50, 160 + i * 58);
        c.textAlign = 'right'; c.fillStyle = '#f26b1d'; c.fillText(p, w - 50, 160 + i * 58); c.textAlign = 'left';
      });
    });
    malha(new T.PlaneGeometry(3.6, 2.8), new T.MeshStandardMaterial({ map: texMenu, roughness: 0.8, emissive: 0xffffff, emissiveMap: texMenu, emissiveIntensity: 0.35 }), scene, -8.6, 4.75, -4.4, false);

    /* trilho de comandas à direita */
    caixa(scene, 3.6, 0.1, 0.1, 0xb8b2aa, 8.6, 5.35, -4.35, { m: 0.9, r: 0.3 });
    [-1.1, 0, 1.05].forEach((dx, i) => {
      const p = caixa(scene, 0.9, 1.3, 0.02, 0xf6f2ea, 8.6 + dx, 4.65, -4.3, { r: 0.9 });
      p.rotation.z = (i - 1) * 0.08;
      for (let l = 0; l < 4; l++) caixa(p, 0.6 - (l % 2) * 0.2, 0.05, 0.01, 0x8a8174, -0.05, 0.4 - l * 0.22, 0.015);
    });

    /* prateleira do fundo com potes */
    caixa(scene, 26, 0.14, 0.7, 0x8a5a33, 0, 2.2, -4.1, { r: 0.6 });
    [[-11, 0xd8281c], [-10.2, 0xf5b800], [-9.4, 0x2fbf71], [9.4, 0xf26b1d], [10.2, 0xe9dcc6], [11, 0x7a1f1f]].forEach(([x, cor]) => {
      cilindro(scene, 0.28, 0.3, 0.7, cor, x, 2.62, -4.1, 8, { r: 0.3 });
      cilindro(scene, 0.3, 0.3, 0.12, 0x2a2420, x, 3.03, -4.1, 8);
    });

    /* balcão: tampo de madeira, corpo bordô com ripas (como a cena do Blender) */
    caixa(scene, 22, 0.3, 3.8, 0x8a5a33, 0, -0.15, 0.4, { r: 0.5 });
    caixa(scene, 21.6, 4.2, 3.4, 0x7a1f1f, 0, -2.4, 0.4, { r: 0.6 });
    for (let x = -10; x <= 10.01; x += 1.25) caixa(scene, 0.62, 3.2, 0.12, 0xb07a45, x, -2.35, 2.15, { r: 0.6 });
    caixa(scene, 21.6, 0.08, 0.1, 0xd0cbc4, 0, -0.52, 2.16, { m: 1, r: 0.3 });

    /* bisnagas e porta-guardanapo à esquerda */
    [[-7.5, 0xc81e14], [-6.8, 0xf0b400]].forEach(([x, cor]) => {
      cilindro(scene, 0.22, 0.25, 1.0, cor, x, 0.5, -0.3, 8, { r: 0.3 });
      cilindro(scene, 0.16, 0.2, 0.18, 0xf6f2ea, x, 1.09, -0.3, 8);
      cilindro(scene, 0.02, 0.09, 0.32, 0xf6f2ea, x, 1.34, -0.3, 6);
    });
    caixa(scene, 1.0, 0.08, 0.5, 0xb8b2aa, -8.8, 0.04, 0.2, { m: 0.9, r: 0.3 });
    caixa(scene, 0.9, 0.55, 0.42, 0xf6f2ea, -8.8, 0.34, 0.2, { r: 0.9 });

    /* chapa à direita, com carnes chiando e fumaça */
    caixa(scene, 3, 0.18, 2, 0x2a2420, 7.9, 0.09, 0.1, { m: 0.6, r: 0.4 });
    caixa(scene, 3, 0.35, 0.12, 0x2a2420, 7.9, 0.27, -0.85, { m: 0.6, r: 0.4 });
    [[7.2, 0.2], [8.5, 0.0]].forEach(([x, z]) => {
      const c = criarIngrediente('carne');
      c.position.set(x, 0.18, z);
      c.scale.setScalar(0.62);
      scene.add(c);
    });
    const luzChapa = new T.PointLight(0xff6a1a, 12, 5, 1.8);
    luzChapa.position.set(7.9, 0.6, 0.4);
    scene.add(luzChapa);
    const matFumaca = new T.MeshBasicMaterial({ color: 0xd9cfbf, transparent: true, opacity: 0.18, depthWrite: false });
    for (let i = 0; i < 9; i++) {
      const f = new T.Mesh(new T.IcosahedronGeometry(0.22, 0), matFumaca);
      f.userData.fase = i / 9;
      scene.add(f);
      fumacas.push(f);
    }

    /* luminárias pendentes (luz quente) */
    W.lampadas = mat(0xffe2a8, { e: 0xffb85a, ei: 1.4 });
    for (const x of [-6.6, 6.6]) {
      cilindro(scene, 0.03, 0.03, 6.6, 0x111111, x, 9.0, -0.6, 6);
      cilindro(scene, 0.22, 0.95, 0.75, 0x161210, x, 5.7, -0.6, 10, { r: 0.4, m: 0.5 });
      malha(new T.IcosahedronGeometry(0.26, 0), W.lampadas, scene, x, 5.32, -0.6, false);
      const l = new T.PointLight(0xffa45a, 42, 16, 1.5);
      l.position.set(x, 5.1, -0.4);
      scene.add(l);
    }

    /* tábua do jogador + grupo da pilha */
    tabua = new T.Group();
    tabua.position.set(0, 0, cfg.zJogo);
    caixa(tabua, 2.7, 0.15, 1.8, 0xb07a45, 0, 0.075, 0, { r: 0.6 });
    caixa(tabua, 0.55, 0.15, 0.55, 0xb07a45, 1.6, 0.075, 0, { r: 0.6 });
    cilindro(tabua, 0.12, 0.12, 0.16, 0x6b4a2f, 1.68, 0.08, 0, 8);
    scene.add(tabua);
    pilha = new T.Group();
    pilha.position.y = cfg.tabuaTopo;
    tabua.add(pilha);

    materialDestaque = new T.MeshBasicMaterial({ color: 0xf5b800, transparent: true, opacity: 0.6, side: T.DoubleSide, depthWrite: false, toneMapped: false });
    faiscaGeo = new T.TetrahedronGeometry(0.09, 0);
    faiscaMat = new T.MeshBasicMaterial({ color: 0xffd27a, toneMapped: false });
  }
  const W = {};
  let faiscaGeo, faiscaMat;

  /* ================================================================ estado do jogo */
  const E = {
    fase: 'abertura', pausado: false,
    pontos: 0, recorde: 0, vidas: 3, combo: 0, nivel: 1,
    pedidoN: 0, pedido: [], indice: 0, cliente: '',
    tempo: 0, tempoTotal: 1, ultimoTique: 0,
    caindo: [], soltos: [], proxQueda: 0, semProximo: 0,
    alturaPilha: 0, ocupado: false,
    alvoX: 0, teclas: { esq: false, dir: false }, destacar: true,
  };
  try { E.recorde = +localStorage.getItem('pnc_monte_recorde') || 0; } catch (e) { }
  J.estado = E; // útil para depurar pelo console

  const proximo = () => E.pedido[E.indice];

  function novoPedido() {
    E.pedidoN++;
    const n = Math.min(2 + Math.floor((E.nivel - 1) * 0.7), 7);
    const meio = [];
    for (let i = 0; i < n; i++) meio.push(i === 0 && Math.random() < 0.7 ? 'carne' : sortear(RECHEIOS));
    E.pedido = ['paoBase', ...meio, 'paoTopo'];
    E.indice = 0;
    E.cliente = sortear(CLIENTES);
    E.tempoTotal = (10 + E.pedido.length * 3.4) * Math.max(0.72, 1 - (E.nivel - 1) * 0.03);
    E.tempo = E.tempoTotal;
    E.semProximo = 0;
    const cm = $('comanda');
    cm.classList.remove('nova'); void cm.offsetWidth; cm.classList.add('nova');
    desenharComanda();
  }

  function sortearTipo() {
    if (E.fase !== 'jogando') return sortear(TODOS);
    const chance = Math.max(0.3, 0.52 - (E.nivel - 1) * 0.02);
    if (E.semProximo >= 3 || Math.random() < chance) { E.semProximo = 0; return proximo(); }
    const t = sortear(TODOS);
    if (t === proximo()) E.semProximo = 0; else E.semProximo++;
    return t;
  }

  function soltarIngrediente() {
    const tipo = sortearTipo();
    const g = criarIngrediente(tipo);
    const x = aleat(-cfg.limite + 0.2, cfg.limite - 0.2);
    g.position.set(x, cfg.nasceY, cfg.zJogo);
    g.rotation.set(aleat(0.4, 0.65), aleat(0, Math.PI * 2), aleat(-0.25, 0.25));
    scene.add(g);
    const vel = Math.min(6.2, 2.5 + (E.nivel - 1) * 0.28);
    E.caindo.push({ g, tipo, vy: -vel, giro: aleat(-1.2, 1.2), anel: anelDestaque(g) });
  }

  /* ---------------------------------------------------------------- pegar e errar */
  function pegar(it, dx) {
    if (it.tipo !== proximo()) { errar(it); return; }
    descartar(it.anel);
    pilha.add(it.g);
    it.g.position.set(limitar(dx * 0.22, -0.16, 0.16), E.alturaPilha, 0);
    it.g.rotation.set(0, it.g.rotation.y, 0);
    gsap.fromTo(it.g.scale, { x: 1.18, y: 0.55, z: 1.18 }, { x: 1, y: 1, z: 1, duration: 0.4, ease: 'back.out(3)' });
    E.alturaPilha += ING[it.tipo].h;
    E.indice++;
    E.combo++;
    const mult = 1 + Math.floor(E.combo / 5);
    const ganho = 10 * mult;
    E.pontos += ganho;
    sons.pega(E.indice);
    const pos = new T.Vector3();
    it.g.getWorldPosition(pos);
    faiscas(pos, 8);
    pop('+' + ganho, pos);
    atualizarPlacar(true);
    desenharComanda();
    if (E.indice >= E.pedido.length) entregar();
  }

  function errar(it) {
    descartar(it.anel);
    E.combo = 0;
    const dir = Math.sign(it.g.position.x - tabua.position.x) || 1;
    E.soltos.push({ g: it.g, modo: 'voar', vx: dir * 3.5, vy: 5, vr: dir * 7, t: 0 });
    sons.erro();
    gsap.fromTo(tabua.rotation, { z: 0.08 * dir }, { z: 0, duration: 0.5, ease: 'elastic.out(1.2, 0.3)' });
    perderVida('Não era ' + ING[it.tipo].nome.toLowerCase() + '!');
  }

  function perderVida(msg) {
    E.vidas--;
    aviso(msg, 'ruim');
    const d = $('dano');
    d.classList.remove('on'); void d.offsetWidth; d.classList.add('on');
    atualizarPlacar();
    if (E.vidas <= 0) fimDeJogo();
  }

  /* espalha a pilha (tempo esgotado ou fim de jogo) */
  function derrubarPilha() {
    [...pilha.children].forEach(c => {
      scene.attach(c);
      E.soltos.push({ g: c, modo: 'voar', vx: aleat(-3.5, 3.5), vy: aleat(3, 6), vr: aleat(-8, 8), t: 0 });
    });
    E.alturaPilha = 0;
  }

  function entregar() {
    E.ocupado = true;
    const bonus = Math.ceil(E.tempo) * 5;
    const ganho = 50 + bonus;
    E.pontos += ganho;
    sons.entregue();
    aviso('Pedido entregue! +' + ganho, 'bom');
    atualizarPlacar(true);
    const pos = new T.Vector3();
    pilha.getWorldPosition(pos);
    pos.y += E.alturaPilha / 2;
    faiscas(pos, 22);
    E.entrega = gsap.timeline()
      .to(pilha.position, { y: cfg.tabuaTopo + 0.7, duration: 0.35, ease: 'power2.out' })
      .to(pilha.rotation, { y: Math.PI * 2, duration: 0.7, ease: 'power1.inOut' }, '<')
      .to(pilha.position, { x: 14, duration: 0.55, ease: 'power2.in' }, '+=0.1')
      .add(() => {
        [...pilha.children].forEach(descartar);
        pilha.position.set(0, cfg.tabuaTopo, 0);
        pilha.rotation.set(0, 0, 0);
        E.alturaPilha = 0;
        if (E.fase !== 'jogando') return;
        E.nivel++;
        E.ocupado = false;
        novoPedido();
        if (E.nivel % 3 === 0) setTimeout(() => aviso('Nível ' + E.nivel + ': mais rápido!', 'bom'), 500);
      });
  }

  function tempoEsgotado() {
    derrubarPilha();
    perderVida('O tempo acabou!');
    E.combo = 0;
    if (E.vidas > 0) novoPedido();
  }

  function fimDeJogo() {
    E.fase = 'fim';
    document.body.classList.remove('jogando');
    derrubarPilha();
    sons.fim();
    const novo = E.pontos > E.recorde;
    if (novo) {
      E.recorde = E.pontos;
      try { localStorage.setItem('pnc_monte_recorde', String(E.recorde)); } catch (e) { }
    }
    const entregues = E.nivel - 1;
    $('fimTxt').innerHTML = `Você fez <strong>${E.pontos} pontos</strong> e entregou <strong>${entregues} ${entregues === 1 ? 'pedido' : 'pedidos'}</strong>.<br>` +
      (novo ? '<strong>Novo recorde da casa!</strong>' : `Recorde: ${E.recorde} pontos.`);
    setTimeout(() => { if (E.fase === 'fim') { $('fim').hidden = false; $('comanda').hidden = true; } }, 900);
    atualizarPlacar();
  }

  /* ---------------------------------------------------------------- efeitos */
  function faiscas(pos, n) {
    for (let i = 0; i < n; i++) {
      const f = new T.Mesh(faiscaGeo, faiscaMat);
      f.position.copy(pos);
      scene.add(f);
      const a = aleat(0, Math.PI * 2);
      E.soltos.push({ g: f, modo: 'faisca', vx: Math.cos(a) * aleat(1.5, 4), vy: aleat(2, 6), vz: Math.sin(a) * aleat(0.5, 2), vr: aleat(-10, 10), t: 0 });
    }
  }

  const vTela = { v: null };
  function pop(texto, pos) {
    vTela.v = vTela.v || new T.Vector3();
    vTela.v.copy(pos).project(camera);
    const el = document.createElement('div');
    el.className = 'pop';
    el.textContent = texto;
    el.style.left = ((vTela.v.x + 1) / 2 * innerWidth) + 'px';
    el.style.top = ((1 - vTela.v.y) / 2 * innerHeight - 30) + 'px';
    $('pops').appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  function aviso(msg, tipo) {
    const a = $('aviso');
    a.textContent = msg;
    a.className = 'aviso ' + (tipo || '');
    void a.offsetWidth;
    a.classList.add('mostra');
  }

  /* ---------------------------------------------------------------- interface */
  function atualizarPlacar(pulo) {
    $('pontos').textContent = E.pontos;
    const mult = 1 + Math.floor(E.combo / 5);
    $('combo').textContent = '×' + mult;
    $('combo').classList.toggle('quente', mult > 1);
    $('recorde').textContent = Math.max(E.recorde, E.pontos);
    if (pulo) { const p = $('pontos'); p.classList.remove('pulo'); void p.offsetWidth; p.classList.add('pulo'); }
    const v = $('vidas');
    v.innerHTML = [0, 1, 2].map(i => `<span class="vida${i >= E.vidas ? ' perdida' : ''}"></span>`).join('');
    v.setAttribute('aria-label', Math.max(0, E.vidas) + (E.vidas === 1 ? ' vida' : ' vidas'));
  }

  function desenharComanda() {
    $('cmNum').textContent = '#' + String(E.pedidoN).padStart(3, '0');
    $('cmCliente').textContent = 'Cliente: ' + E.cliente + ' · nível ' + E.nivel;
    $('cmLista').innerHTML = E.pedido.map((t, i) =>
      `<li class="${i < E.indice ? 'ok' : i === E.indice ? 'agora' : ''}"><i style="background:${ING[t].cor}"></i>${ING[t].nome}</li>`).join('');
    $('cmProx').textContent = E.indice < E.pedido.length ? ING[proximo()].nome : 'Saindo!';
  }

  function comecar() {
    [...E.caindo.map(c => c.g), ...E.soltos.map(s => s.g), ...pilha.children].forEach(descartar);
    if (E.entrega) E.entrega.kill();
    gsap.killTweensOf(pilha.position); gsap.killTweensOf(pilha.rotation);
    gsap.globalTimeline.resume();
    pilha.position.set(0, cfg.tabuaTopo, 0);
    pilha.rotation.set(0, 0, 0);
    Object.assign(E, {
      fase: 'jogando', pausado: false, pontos: 0, vidas: 3, combo: 0, nivel: 1, pedidoN: 0,
      caindo: [], soltos: [], proxQueda: 0.8, alturaPilha: 0, ocupado: false, alvoX: 0,
    });
    ['abertura', 'fim', 'pausa'].forEach(id => { $(id).hidden = true; });
    $('topo').hidden = false;
    $('comanda').hidden = false;
    document.body.classList.add('jogando');
    novoPedido();
    atualizarPlacar();
    aviso('Comece pelo pão de baixo', 'bom');
  }

  function pausar(forcar) {
    if (E.fase !== 'jogando') return;
    E.pausado = forcar == null ? !E.pausado : forcar;
    $('pausa').hidden = !E.pausado;
    if (E.pausado) gsap.globalTimeline.pause(); else gsap.globalTimeline.resume();
  }

  function alternarSom() {
    som.ligado = !som.ligado;
    $('btnSom').textContent = 'Som: ' + (som.ligado ? 'ligado' : 'desligado');
    $('btnSom').setAttribute('aria-pressed', String(som.ligado));
  }

  function ligarInterface() {
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-acao]');
      if (!b) return;
      const acao = b.dataset.acao;
      if (acao === 'jogar') comecar();
      else if (acao === 'pausa') pausar();
      else if (acao === 'som') alternarSom();
      else if (acao === 'destaque') {
        E.destacar = !E.destacar;
        b.textContent = 'Ajuda: ' + (E.destacar ? 'ligada' : 'desligada');
        b.setAttribute('aria-pressed', String(E.destacar));
      }
      b.blur();
    });

    const tecla = (e, valor) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') { E.teclas.esq = valor; e.preventDefault(); }
      if (k === 'arrowright' || k === 'd') { E.teclas.dir = valor; e.preventDefault(); }
    };
    addEventListener('keydown', e => {
      tecla(e, true);
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === 'p' || k === 'escape') pausar();
      else if (k === 'm') alternarSom();
      else if ((k === 'enter' || k === ' ') && E.fase !== 'jogando') { e.preventDefault(); comecar(); }
    });
    addEventListener('keyup', e => tecla(e, false));

    /* mouse e dedo: a tábua vai para onde o ponteiro aponta, na altura do balcão */
    const ray = new T.Raycaster(), ndc = new T.Vector2(), ponto = new T.Vector3();
    const plano = new T.Plane(new T.Vector3(0, 0, 1), -cfg.zJogo);
    addEventListener('pointermove', e => {
      if (E.fase !== 'jogando' || E.pausado) return;
      ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(plano, ponto)) E.alvoX = limitar(ponto.x, -cfg.limite, cfg.limite);
    });

    document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(true); });
    addEventListener('resize', enquadrar);
  }

  /* ================================================================ câmera e tela */
  function enquadrar() {
    const asp = innerWidth / innerHeight;
    camera.aspect = asp;
    const tv = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    const d = limitar(6.8 / (tv * asp), 10.6, 24);           // afasta em telas estreitas
    camBase.x = 0; camBase.y = 2.3 + d * 0.28; camBase.z = d;
    camBase.olharY = 2.4 + (d - 10.6) * 0.06;
    cfg.limite = limitar(tv * asp * d - 1.6, 2.2, 5);
    /* nasce logo acima da borda de cima da tela, na profundidade da tábua */
    const inclinacao = Math.atan((camBase.y - camBase.olharY) / d);
    const dz = d - cfg.zJogo;
    cfg.nasceY = camBase.y + dz * Math.tan(T.MathUtils.degToRad(camera.fov / 2) - inclinacao) + 1.4;
    E.alvoX = limitar(E.alvoX, -cfg.limite, cfg.limite);
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    if (composer) composer.setSize(innerWidth, innerHeight);
  }

  /* ================================================================ laço principal */
  let tAnterior = 0, tempoTotal = 0;
  function quadro(agora) {
    const dt = Math.min(0.05, (agora - (tAnterior || agora)) / 1000);
    tAnterior = agora;
    if (!E.pausado) atualizar(dt);
    if (composer) composer.render(); else renderer.render(scene, camera);
  }

  function atualizar(dt) {
    tempoTotal += dt;
    const t = tempoTotal;

    /* câmera "respirando" de leve */
    camera.position.set(camBase.x + Math.sin(t * 0.25) * 0.15, camBase.y + Math.sin(t * 0.33) * 0.06, camBase.z);
    camera.lookAt(0, camBase.olharY, 0);

    /* neon com uma tremida de vez em quando, fumaça da chapa */
    neon.material.color.setScalar(Math.random() < 0.012 ? 0.55 : 1);
    fumacas.forEach(f => {
      const p = (f.userData.fase + t * 0.22) % 1;
      f.position.set(7.9 + Math.sin(p * 9 + f.userData.fase * 20) * 0.5, 0.4 + p * 3.2, 0.1 + Math.cos(p * 7) * 0.3);
      f.scale.setScalar(0.5 + p * 1.6);
      f.rotation.set(p * 3, p * 5, 0);
    });

    /* tábua: teclado soma ao alvo; a tábua persegue o alvo suavemente */
    const xAntes = tabua.position.x;
    if (E.fase === 'jogando') {
      E.alvoX = limitar(E.alvoX + ((E.teclas.dir ? 1 : 0) - (E.teclas.esq ? 1 : 0)) * 10 * dt, -cfg.limite, cfg.limite);
    } else if (E.fase === 'abertura') {
      E.alvoX = Math.sin(t * 0.7) * 2.5;
    }
    tabua.position.x += (E.alvoX - tabua.position.x) * Math.min(1, dt * 14);
    const vel = (tabua.position.x - xAntes) / Math.max(dt, 1e-4);
    if (!E.ocupado) pilha.rotation.z += (limitar(-vel * 0.003 * E.alturaPilha, -0.12, 0.12) - pilha.rotation.z) * Math.min(1, dt * 8);

    /* novos ingredientes */
    E.proxQueda -= dt;
    if (E.proxQueda <= 0 && E.fase !== 'fim') {
      soltarIngrediente();
      E.proxQueda = E.fase === 'jogando' ? Math.max(0.5, 1.15 - E.nivel * 0.06) * aleat(0.8, 1.2) : 0.9;
    }

    /* tempo do pedido */
    if (E.fase === 'jogando' && !E.ocupado) {
      E.tempo -= dt;
      const frac = Math.max(0, E.tempo / E.tempoTotal);
      const barra = $('cmTempo');
      barra.style.width = (frac * 100).toFixed(1) + '%';
      barra.classList.toggle('pouco', frac < 0.3);
      if (frac < 0.3 && Math.ceil(E.tempo) !== E.ultimoTique) { E.ultimoTique = Math.ceil(E.tempo); sons.tique(); }
      if (E.tempo <= 0) tempoEsgotado();
    }

    /* ingredientes caindo */
    const topo = cfg.tabuaTopo + E.alturaPilha;
    for (let i = E.caindo.length - 1; i >= 0; i--) {
      const it = E.caindo[i], g = it.g;
      const yAntes = g.position.y;
      g.position.y += it.vy * dt;
      g.rotation.y += it.giro * dt;
      /* no alto, o ingrediente vem inclinado para a câmera (fica fácil de reconhecer);
         perto da pilha, endireita para encaixar */
      const inclinar = g.position.y - topo > 1.6 ? 0.55 : 0;
      g.rotation.x += (inclinar - g.rotation.x) * Math.min(1, dt * 5);
      g.rotation.z *= 1 - Math.min(1, dt * 2);
      const ehProximo = E.fase === 'jogando' && !E.ocupado && it.tipo === proximo();
      it.anel.visible = E.destacar && ehProximo;
      if (it.anel.visible) it.anel.scale.setScalar(1 + Math.sin(t * 8) * 0.06);

      const dx = g.position.x - tabua.position.x;
      if (E.fase === 'jogando' && !E.ocupado && yAntes > topo && g.position.y <= topo && Math.abs(dx) < cfg.raioPega) {
        E.caindo.splice(i, 1);
        pegar(it, dx);
        continue;
      }
      if (g.position.y <= 0) {
        g.position.y = 0;
        g.rotation.x = g.rotation.z = 0;
        descartar(it.anel);
        E.caindo.splice(i, 1);
        E.soltos.push({ g, modo: 'sumir', t: 0 });
        if (E.fase === 'jogando') sons.caiu();
      }
    }

    /* peças soltas: voando (erro), sumindo no balcão ou faíscas */
    for (let i = E.soltos.length - 1; i >= 0; i--) {
      const s = E.soltos[i], g = s.g;
      s.t += dt;
      let fim = false;
      if (s.modo === 'voar') {
        s.vy -= 16 * dt;
        g.position.x += s.vx * dt;
        g.position.y += s.vy * dt;
        g.rotation.z += s.vr * dt;
        fim = g.position.y < -6;
      } else if (s.modo === 'sumir') {
        if (s.t > 0.6) g.scale.setScalar(Math.max(0, 1 - (s.t - 0.6) / 0.3));
        fim = s.t > 0.9;
      } else {
        s.vy -= 14 * dt;
        g.position.x += s.vx * dt;
        g.position.y += s.vy * dt;
        g.position.z += s.vz * dt;
        g.rotation.x += s.vr * dt;
        g.scale.setScalar(Math.max(0, 1 - s.t / 0.6));
        fim = s.t > 0.6;
      }
      if (fim) {
        if (s.modo === 'faisca') scene.remove(g); else descartar(g);
        E.soltos.splice(i, 1);
      }
    }
  }

  /* ================================================================ início */
  function webglOk() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) { return false; }
  }

  function falhou(msg) {
    $('carregandoMsg').textContent = msg;
    document.querySelector('#carregando .chapa').style.animation = 'none';
  }

  const vigia = setTimeout(() => {
    if (!J.iniciado) falhou('O 3D está demorando para carregar. Verifique a internet: o Three.js e o GSAP vêm do CDN jsDelivr.');
  }, 15000);

  J.iniciar = async function () {
    if (J.iniciado) return;
    J.iniciado = true;
    clearTimeout(vigia);
    if (typeof gsap === 'undefined') { falhou('As animações (GSAP) não carregaram. Verifique a internet e recarregue.'); return; }
    if (!webglOk()) { falhou('Este aparelho não tem suporte a gráficos 3D (WebGL).'); return; }
    T = window.THREE;

    /* espera as fontes para o letreiro e o cardápio saírem certos (no máximo 2,5 s) */
    try {
      await Promise.race([
        Promise.all([document.fonts.load('900 150px "Big Shoulders Display"'), document.fonts.load('700 34px Manrope')]),
        new Promise(r => setTimeout(r, 2500)),
      ]);
    } catch (e) { }

    alta = !(/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.hardwareConcurrency || 8) <= 4);
    renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, alta ? 2 : 1.5));
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = alta;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    $('cena').appendChild(renderer.domElement);

    scene = new T.Scene();
    camera = new T.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 80);
    montarCenario();

    if (alta && J.libs) {
      const L = J.libs;
      composer = new L.EffectComposer(renderer);
      composer.addPass(new L.RenderPass(scene, camera));
      composer.addPass(new L.UnrealBloomPass(new T.Vector2(innerWidth, innerHeight), 0.4, 0.5, 0.9));
      composer.addPass(new L.OutputPass());
    }
    enquadrar();
    ligarInterface();
    atualizarPlacar();
    if (E.recorde) $('abRecorde').textContent = 'Recorde da casa: ' + E.recorde + ' pontos';

    renderer.setAnimationLoop(quadro);
    const c = $('carregando');
    c.style.opacity = '0';
    setTimeout(() => { c.hidden = true; }, 650);
    $('abertura').hidden = false;
    gsap.from('#abertura > *', { opacity: 0, y: 18, duration: 0.8, stagger: 0.12, delay: 0.2 });
  };
})();
