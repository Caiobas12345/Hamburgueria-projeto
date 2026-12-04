/* =====================================================================
   Câmera: abertura cinematográfica, visão geral e aproximação dos setores.
   Os movimentos usam GSAP; durante eles o controle manual fica pausado.
===================================================================== */
(function (P) {
  const C = (P.cam = {});
  let tl = null;

  const celular = () => window.innerWidth / window.innerHeight < 0.9;
  /* distância da câmera para cada setor (alguns pedem mais altura) */
  const OFFSET = {
    salao: [0, 14, 17], banco: [0, 12, 13], mapa: [-14, 24, 16], github: [12, 20, 16],
    admin: [-2, 11, 13], cozinha: [-3, 11, 13], entregas: [-3, 12, 14]
  };

  function voar(pos, alvo, dur, ease, depois) {
    const W = P.world;
    if (tl) tl.kill();
    W.controls.enabled = false;
    tl = gsap.timeline({
      onComplete: () => { W.controls.enabled = C.livre; depois && depois(); }
    });
    tl.to(W.camera.position, { x: pos[0], y: pos[1], z: pos[2], duration: dur, ease: ease || 'power2.inOut' }, 0);
    tl.to(W.controls.target, { x: alvo[0], y: alvo[1], z: alvo[2], duration: dur, ease: ease || 'power2.inOut' }, 0);
    return tl;
  }

  C.livre = false;  // o visitante pode girar/zoom quando true

  C.focar = function (id, dur, depois) {
    const c = P.world.centro(id);
    const o = (OFFSET[id] || [0, 11, 13]).slice();
    if (celular()) { o[1] *= 1.45; o[2] *= 1.45; }
    return voar([c.x + o[0], o[1], c.z + o[2]], [c.x, 1.2, c.z - (id === 'salao' ? 2 : 0)], dur == null ? 1.8 : dur, null, depois);
  };

  /* enquadra vários setores ao mesmo tempo (usado nas regras de segurança) */
  C.enquadrar = function (ids, dur) {
    const pts = ids.map(id => P.world.centro(id));
    const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length;
    const cz = pts.reduce((a, p) => a + p.z, 0) / pts.length;
    const raio = Math.max(10, ...pts.map(p => Math.hypot(p.x - cx, p.z - cz)));
    const k = celular() ? 2.1 : 1.35;
    return voar([cx, raio * k + 6, cz + raio * k + 8], [cx, 1, cz], dur == null ? 1.8 : dur);
  };

  C.geral = function (dur, depois) {
    const m = celular();
    return voar(m ? [0, 105, 98] : [0, 64, 62], [0, 0, -5], dur == null ? 2 : dur, null, depois);
  };

  /* abertura: rua → porta → dentro → visão geral */
  C.abertura = function (depois) {
    const W = P.world;
    W.camera.position.set(0, 4.5, 86);
    W.controls.target.set(0, 7, 22);
    W.fachada(1, 0);
    W.rotulos(false);
    if (tl) tl.kill();
    W.controls.enabled = false;
    tl = gsap.timeline();
    tl.to(W.camera.position, { z: 31, y: 4.2, duration: 5, ease: 'power1.inOut' })
      .to(W.controls.target, { y: 5, duration: 5, ease: 'power1.inOut' }, 0)
      .add(() => W.fachada(0, 1.6), '-=1.4')
      .to(W.camera.position, { z: 15, y: 9, duration: 3, ease: 'power1.inOut' })   // atravessa a porta e sobe
      .to(W.controls.target, { y: 2, z: -10, duration: 3, ease: 'power1.inOut' }, '<')
      .add(() => { W.rotulos(true); C.geral(3.2, depois); });
    return tl;
  };

  /* um passeio lento em volta do restaurante (fundo da tela inicial) */
  C.passeio = function () {
    const W = P.world;
    if (tl) tl.kill();
    const o = { a: 0 };
    W.controls.enabled = false;
    tl = gsap.to(o, {
      a: Math.PI * 2, duration: 90, repeat: -1, ease: 'none', onUpdate: () => {
        const r = celular() ? 120 : 82;
        W.camera.position.set(Math.sin(o.a) * r, 46, Math.cos(o.a) * r);
        W.controls.target.set(0, 0, -4);
      }
    });
  };

  /* clique duplo: aproxima a câmera do ponto clicado */
  C.irAte = function (p) {
    const W = P.world;
    const dir = W.camera.position.clone().sub(p).normalize();
    const dist = Math.min(18, W.camera.position.distanceTo(p) * 0.45);
    const alvo = p.clone().add(dir.multiplyScalar(dist));
    alvo.y = Math.max(alvo.y, p.y + 3);
    return voar([alvo.x, alvo.y, alvo.z], [p.x, p.y, p.z], 1.2);
  };

  /* voo de câmera: um passeio cinematográfico por dentro do restaurante */
  C.voo = function (aoFim) {
    const W = P.world, THREE = window.THREE;
    if (tl) tl.kill();
    W.controls.enabled = false;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const trilho = new THREE.CatmullRomCurve3([
      V(0, 9, 70), V(0, 5.5, 32), V(0, 4.5, 19), V(-12, 6, 6), V(-27, 6.5, 5), V(-27, 7, -10),
      V(-27, 8, -27), V(-9, 9, -31), V(-9, 7, -11), V(9, 7, -11), V(9, 8, -31), V(27, 8, -31),
      V(27, 6.5, -11), V(27, 6.5, 5), V(40, 7, -6), V(52, 14, -20), V(30, 40, 30), V(0, 64, 62)
    ], false, 'centripetal');
    const o = { t: 0 };
    tl = gsap.to(o, {
      t: 1, duration: 46, ease: 'sine.inOut',
      onUpdate: () => {
        const p = trilho.getPointAt(o.t);
        const olhar = trilho.getPointAt(Math.min(1, o.t + 0.035));
        W.camera.position.copy(p);
        W.controls.target.set(olhar.x, Math.max(0.5, olhar.y - 3.5), olhar.z);
        if (o.t > 0.94) W.controls.target.lerp(new THREE.Vector3(0, 0, -5), (o.t - 0.94) / 0.06);
      },
      onComplete: () => { W.controls.enabled = C.livre; aoFim && aoFim(); }
    });
    return tl;
  };

  C.parar = () => { if (tl) tl.kill(); };
  C.voando = () => !!(tl && tl.isActive && tl.isActive());
})(window.PNC3D);
