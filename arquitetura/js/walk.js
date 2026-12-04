/* =====================================================================
   Caminhar em 1ª pessoa: WASD/setas andam, o mouse olha, Shift corre,
   E abre o setor mais próximo, 1–0 teletransportam, Esc solta o mouse.
   Não atravessa paredes nem os móveis grandes (W.solidos).
===================================================================== */
(function (P) {
  const A = (P.andar = {});
  const $ = id => document.getElementById(id);
  const teclas = {};
  let plc = null, passo = 0, ultimoPerto = 0, perto = null;
  const OLHO = 1.7, RAIO = 0.38;

  A.ativo = false;

  function criar() {
    if (plc) return;
    plc = new P.libs.PointerLockControls(P.world.camera, document.body);
    plc.addEventListener('lock', () => { $('andarPausa').hidden = true; });
    plc.addEventListener('unlock', () => { if (A.ativo) $('andarPausa').hidden = false; });
  }

  function frente() {
    const W = P.world, THREE = window.THREE;
    const v = new THREE.Vector3();
    W.camera.getWorldDirection(v);
    v.y = 0;
    if (v.lengthSq() < 1e-6) v.set(0, 0, -1);
    return v.normalize();
  }

  function mover(dx, dz) {
    const W = P.world, p = W.camera.position;
    const nx = p.x + dx, nz = p.z + dz;
    if (Math.abs(nx) < 140 && !W.bloqueado(nx, p.z, RAIO)) p.x = nx;
    if (Math.abs(nz) < 140 && !W.bloqueado(p.x, nz, RAIO)) p.z = nz;
  }

  function aCadaQuadro(dt) {
    if (!A.ativo || !plc || !plc.isLocked) return;
    const W = P.world;
    const f = frente();
    const dir = { x: 0, z: 0 };
    const r = { x: -f.z, z: f.x };   // direita
    if (teclas.KeyW || teclas.ArrowUp) { dir.x += f.x; dir.z += f.z; }
    if (teclas.KeyS || teclas.ArrowDown) { dir.x -= f.x; dir.z -= f.z; }
    if (teclas.KeyD || teclas.ArrowRight) { dir.x += r.x; dir.z += r.z; }
    if (teclas.KeyA || teclas.ArrowLeft) { dir.x -= r.x; dir.z -= r.z; }
    const len = Math.hypot(dir.x, dir.z);
    const vel = (teclas.ShiftLeft || teclas.ShiftRight ? 11 : 5) * dt;
    if (len > 0) {
      mover(dir.x / len * vel, dir.z / len * vel);
      passo += dt * (teclas.ShiftLeft || teclas.ShiftRight ? 14 : 9);
    }
    W.camera.position.y = OLHO + (len > 0 ? Math.sin(passo) * 0.045 : 0);
    // setor por perto
    ultimoPerto += dt;
    if (ultimoPerto > 0.2) {
      ultimoPerto = 0;
      const d = W.setorPerto(W.camera.position.x, W.camera.position.z, 2.2);
      if ((d && d.id) !== (perto && perto.id)) {
        perto = d;
        $('perto').hidden = !d;
        if (d) { $('pertoNome').textContent = d.nome; $('local').textContent = d.nome; W.destacar(d.id); }
        else { $('local').textContent = 'Corredor'; W.destacar(null); }
      }
    }
  }

  A.entrar = function (onde) {
    const W = P.world;
    criar();
    P.cam.parar();
    A.ativo = true;
    W.caminhando = true;
    W.controls.enabled = false;
    W.fachada(0, 0.3);
    W.camera.near = 0.08;
    W.camera.updateProjectionMatrix();
    if (onde) A.irPara(onde);
    else { W.camera.position.set(0, OLHO, 18.5); W.camera.lookAt(0, OLHO, 0); }
    $('andarHud').hidden = false;
    $('andarPausa').hidden = false;
    $('btnAndar').textContent = 'Sair da caminhada';
    $('btnAndar').setAttribute('aria-pressed', 'true');
    P.ui.fecharInfo();
    perto = null;
  };

  A.sair = function () {
    if (!A.ativo) return;
    const W = P.world;
    A.ativo = false;
    W.caminhando = false;
    if (plc && plc.isLocked) plc.unlock();
    $('andarHud').hidden = true;
    $('andarPausa').hidden = true;
    $('perto').hidden = true;
    $('btnAndar').textContent = 'Caminhar';
    $('btnAndar').setAttribute('aria-pressed', 'false');
    W.camera.near = 0.3;
    W.camera.updateProjectionMatrix();
    // a órbita continua de onde a pessoa estava, olhando para a frente
    const f = frente();
    W.controls.target.set(W.camera.position.x + f.x * 10, 0.5, W.camera.position.z + f.z * 10);
    W.camera.position.y = Math.max(W.camera.position.y, 6);
    W.controls.enabled = P.cam.livre;
  };

  A.alternar = () => (A.ativo ? A.sair() : A.entrar());

  /* teletransporte para a frente de um setor, olhando para ele */
  A.irPara = function (id) {
    const W = P.world, d = P.dept(id);
    if (!d) return;
    let x = d.pos[0], z = d.pos[1] + d.tam[1] / 2 + 1.8;
    if (W.bloqueado(x, z, RAIO)) z += 2;
    W.camera.position.set(x, OLHO, z);
    W.camera.lookAt(d.pos[0], 1.2, d.pos[1]);
  };

  A.abrirPerto = function () { if (perto) P.ui.abrirInfo(perto.id); };

  A.ligar = function () {
    document.addEventListener('keydown', e => { if (A.ativo) teclas[e.code] = true; });
    document.addEventListener('keyup', e => { teclas[e.code] = false; });
    window.addEventListener('blur', () => Object.keys(teclas).forEach(k => (teclas[k] = false)));
    $('andarPausa').addEventListener('click', () => { criar(); plc.lock(); });
    P.world.antesDoQuadro = aCadaQuadro;
  };
})(window.PNC3D);
