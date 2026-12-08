/* =====================================================================
   PÃO NA CHAPA · Chapinha 3D solto no site
   - fica num cantinho, sem fundo, olhando para onde o mouse (ou o dedo) vai
   - tocar nele abre um balãozinho: falar pelo microfone, conversar, dar uma volta, guardar
   - de vez em quando aponta para algo útil e fala ("pra subir a página, clica aqui!")
   - passeio (só quando pedem): escada na lateral que acompanha a rolagem; quando a rolagem
     para, ele pula nos cards e títulos e anda por eles (o card levanta, as letras pulam)
   É o mesmo boneco do vídeo, montado em código com three.js. Este arquivo é gerado a partir
   de chap3d/src/chapinha3d.js e só é baixado quando o Chapinha é ligado no site.
===================================================================== */
import {
  WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, Group, Mesh,
  MeshStandardMaterial, MeshBasicMaterial, SphereGeometry, CylinderGeometry, CapsuleGeometry,
  CircleGeometry, ACESFilmicToneMapping, SRGBColorSpace
} from '../lib/three.module.js';
import { RoundedBoxGeometry } from '../lib/RoundedBoxGeometry.js';

const PNC = window.PNC || (window.PNC = {});
const reduz = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const suave = (atual, alvo, dt, vel) => lerp(atual, alvo, 1 - Math.exp(-dt * vel));
const espera = ms => new Promise(ok => setTimeout(ok, ms));
const agora = () => performance.now();
const IMG = 'assets/img/chapinha/';

/* ---------------------------------------------------------------------
   O BONECO (mesmas peças e cores do vídeo)
--------------------------------------------------------------------- */
const mats = {};
function M(cor, o = {}) {
  const k = cor + JSON.stringify(o);
  if (!mats[k]) mats[k] = new MeshStandardMaterial(Object.assign({ color: cor, roughness: .55, metalness: 0 }, o));
  return mats[k];
}
function malha(geo, mat, pai, x = 0, y = 0, z = 0) { const m = new Mesh(geo, mat); m.position.set(x, y, z); if (pai) pai.add(m); return m; }
const caixa = (w, h, d, r = .06) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001));
const esfera = (r, ws = 32, hs = 24) => new SphereGeometry(r, ws, hs);
const cil = (rt, rb, h, s = 32) => new CylinderGeometry(rt, rb, h, s);
const capsula = (r, l) => new CapsuleGeometry(r, l, 8, 20);
function grupo(pai, x = 0, y = 0, z = 0) { const g = new Group(); g.position.set(x, y, z); if (pai) pai.add(g); return g; }

function montarChapinha() {
  const o = { pele: '#f2c6a0', camisa: '#ffffff', calca: '#2b2b33', avental: '#F5B800', cabelo: '#4a2c1a', sapato: '#3a2a20' };
  const raiz = grupo(null);
  const corpo = grupo(raiz);
  const quadril = grupo(corpo, 0, .78, 0);
  const pernas = [-1, 1].map(l => {
    const p = grupo(quadril, .17 * l, 0, 0);
    malha(capsula(.13, .5), M(o.calca), p, 0, -.36, 0);
    malha(caixa(.24, .14, .36, .06), M(o.sapato), p, 0, -.72, .06);
    return p;
  });
  const tronco = grupo(quadril, 0, 0, 0);
  malha(caixa(.62, .7, .4, .18), M(o.camisa), tronco, 0, .36, 0);
  malha(caixa(.5, .62, .05, .04), M(o.avental), tronco, 0, .3, .2);
  const bracos = [-1, 1].map(l => {
    const b = grupo(tronco, .38 * l, .62, 0);
    malha(capsula(.1, .4), M(o.camisa), b, 0, -.24, 0);
    malha(esfera(.11), M(o.pele), b, 0, -.52, 0);
    return b;
  });
  const pescoco = grupo(tronco, 0, .74, 0);
  const cabeca = grupo(pescoco, 0, .38, 0);
  malha(esfera(.44, 48, 36), M(o.pele, { roughness: .6 }), cabeca).scale.set(1, .96, .94);
  malha(esfera(.09), M(o.pele), cabeca, 0, -.02, .43).scale.set(1, .85, .8);
  [-1, 1].forEach(l => malha(esfera(.075), M(o.pele), cabeca, .43 * l, -.02, 0));
  const olhos = [-1, 1].map(l => {
    const g = grupo(cabeca, .15 * l, .07, .38);
    malha(esfera(.065), M('#1b1410', { roughness: .2 }), g).scale.set(1, 1.15, .6);
    malha(esfera(.02), M('#ffffff', { emissive: '#ffffff', emissiveIntensity: .6 }), g, .02, .03, .035);
    g.userData.x0 = g.position.x; g.userData.y0 = g.position.y;
    return g;
  });
  [-1, 1].forEach(l => { const s = malha(caixa(.14, .035, .03, .015), M(o.cabelo), cabeca, .15 * l, .2, .39); s.rotation.z = -.12 * l; });
  [-1, 1].forEach(l => { const b = malha(esfera(.06), M('#f29a9a', { transparent: true, opacity: .55 }), cabeca, .25 * l, -.1, .33); b.scale.set(1, .6, .3); });
  const bocaG = grupo(cabeca, 0, -.19, .39);
  const bocaM = malha(esfera(.07), M('#5a1f1f', { roughness: .8 }), bocaG);
  bocaM.scale.set(1.2, .25, .4);
  malha(caixa(.26, .07, .06, .03), M(o.cabelo), cabeca, 0, -.11, .41); // bigode
  malha(cil(.36, .36, .18), M('#ffffff', { roughness: .7 }), cabeca, 0, .36, 0); // chapéu de chef
  [[-.18, .58, 0], [.18, .58, 0], [0, .62, .14], [0, .62, -.14], [0, .72, 0]].forEach(p => malha(esfera(.24), M('#ffffff', { roughness: .7 }), cabeca, ...p));
  const sombra = new Mesh(new CircleGeometry(.45, 32), new MeshBasicMaterial({ color: '#3b2f66', transparent: true, opacity: .16, depthWrite: false }));
  sombra.rotation.x = -Math.PI / 2; sombra.position.y = .012; raiz.add(sombra);
  return { raiz, corpo, quadril, pernas, tronco, bracos, cabeca, olhos, bocaM, sombra };
}

/* ---------------------------------------------------------------------
   PALCO: um canvas pequeno e transparente que anda pela tela
--------------------------------------------------------------------- */
const caixaEl = document.createElement('div');
caixaEl.className = 'c3';
caixaEl.hidden = true;
caixaEl.innerHTML = `
  <div class="c3-fala" aria-live="polite" hidden></div>
  <div class="c3-balao" role="menu" aria-label="O que o Chapinha faz?" hidden>
    <button type="button" role="menuitem" data-c3="ouvir"><span aria-hidden="true">🎤</span> Falar com ele</button>
    <button type="button" role="menuitem" data-c3="conversar"><span aria-hidden="true">💬</span> Conversar</button>
    <button type="button" role="menuitem" data-c3="passeio"><span aria-hidden="true">🚶</span> Dar uma volta</button>
    <button type="button" role="menuitem" data-c3="sumir" class="c3-sec">Guardar o Chapinha</button>
  </div>
  <button type="button" class="c3-corpo" aria-label="Chapinha. Toque para ver o que ele faz" aria-haspopup="menu" aria-expanded="false"></button>`;
document.body.appendChild(caixaEl);
const escada = document.createElement('div');
escada.className = 'c3-escada';
escada.setAttribute('aria-hidden', 'true');
document.body.appendChild(escada);

const botao = caixaEl.querySelector('.c3-corpo');
const balao = caixaEl.querySelector('.c3-balao');
const falaEl = caixaEl.querySelector('.c3-fala');

let W = 130, H = 180, PE = .935;      // tamanho do canvas (px) e altura dos pés dentro dele (fração)
const OMBRO = .52, CABECA = .37;       // alturas (fração do canvas, de cima) do ombro e da cabeça
let gl = null, cena, camera, U;
try {
  const cv = document.createElement('canvas');
  gl = new WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' });
  gl.setClearColor(0x000000, 0);
  gl.toneMapping = ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.05;
  gl.outputColorSpace = SRGBColorSpace;
  cena = new Scene();
  cena.add(new HemisphereLight('#ffffff', '#b7a6e6', 1.55));
  const sol = new DirectionalLight('#fff6ea', 2.3); sol.position.set(3, 8, 6); cena.add(sol);
  const luz2 = new DirectionalLight('#d9d0ff', .6); luz2.position.set(-8, 5, 6); cena.add(luz2);
  camera = new PerspectiveCamera(28, W / H, .1, 50);
  U = montarChapinha();
  cena.add(U.raiz);
  botao.appendChild(cv);
} catch (e) {
  gl = null;   // aparelho sem 3D: fica a imagem parada do Chapinha
  botao.innerHTML = `<img src="${IMG}corpo-fechada.webp" alt="" draggable="false">`;
  caixaEl.classList.add('sem-3d');
}

function medir() {
  const pequeno = innerWidth <= 600;
  W = pequeno ? 92 : 128; H = pequeno ? 128 : 178;
  caixaEl.style.setProperty('--c3w', W + 'px');
  caixaEl.style.setProperty('--c3h', H + 'px');
  if (gl) {
    gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    gl.setSize(W, H, false);
    gl.domElement.style.width = W + 'px'; gl.domElement.style.height = H + 'px';
    camera.aspect = W / H;
    camera.position.set(0, 1.5, 6.9);
    camera.lookAt(0, 1.48, 0);
    camera.updateProjectionMatrix();
  }
}
medir();

/* ---------------------------------------------------------------------
   ESTADO
--------------------------------------------------------------------- */
const E = {
  modo: 'oculto',            // oculto | canto | passeio
  x: 0, y: 0,                // posição dos PÉS na tela (px)
  acao: 'parado',            // parado | andar | correr | pular | escada | assustado | apontar | acenar | joinha
  face: 0,                   // para onde o corpo vira (rad): 0 = de frente, ± = de lado, PI = de costas
  passo: 0,                  // fase da caminhada / escalada
  pulo: 0,                   // 0..1 durante um pulo
  falando: false,
  apontar: null,             // ângulo do braço (rad) quando aponta
  olhar: { x: 0, y: 0 },     // para onde a cabeça vira (-1..1)
  susto: 0,
  naEscada: false,
  t: 0
};
let ponteiro = null, ultPonteiro = 0;
addEventListener('pointermove', e => { ponteiro = { x: e.clientX, y: e.clientY }; ultPonteiro = agora(); }, { passive: true });
addEventListener('pointerdown', e => { ponteiro = { x: e.clientX, y: e.clientY }; ultPonteiro = agora(); }, { passive: true });

const pequeno = () => innerWidth <= 900;
function topoTela() { const t = document.getElementById('topo'); const r = t ? t.getBoundingClientRect() : null; return r && r.bottom > 0 ? r.bottom : 0; }
function cantoPos() {
  const barra = document.querySelector('.barra');
  const temBarra = barra && getComputedStyle(barra).display !== 'none';
  const c = { x: innerWidth - W / 2 - (pequeno() ? 4 : 14), y: innerHeight - (temBarra ? 66 : 8) };
  // se o botão de voltar ao topo estiver embaixo dele, ele sobe e fica em pé em cima do botão
  const sub = document.querySelector('.subir-topo.on');
  const r = sub ? sub.getBoundingClientRect() : null;
  if (r && r.width && r.right > c.x - W * .25 && r.left < c.x + W * .25) { c.x = r.left + r.width / 2; c.y = r.top + 2; }
  return c;
}
function escadaX() { return innerWidth - (pequeno() ? 19 : 27); }
function escadaY() { return Math.round(innerHeight * .58); }
function posicionar() {
  caixaEl.style.transform = `translate3d(${Math.round(E.x - W / 2)}px, ${Math.round(E.y - H * PE)}px, 0)`;
  caixaEl.classList.toggle('fala-esq', E.x > innerWidth * .5);
  caixaEl.classList.toggle('fala-baixo', E.y - H < 150);
}

/* ---------------------------------------------------------------------
   POSE DE CADA QUADRO
--------------------------------------------------------------------- */
let rotY = 0, cabY = 0, cabX = 0;
function pose(dt) {
  const u = U, t = (E.t += dt);
  const [esq, dir] = u.bracos;
  const quieto = reduz.matches;
  // vira o corpo devagar
  rotY = suave(rotY, E.face, dt, 10);
  u.raiz.rotation.y = rotY;
  // respiração
  u.corpo.position.y = quieto ? 0 : .012 * Math.sin(t * 2.8);
  u.tronco.rotation.set(0, 0, quieto ? 0 : .02 * Math.sin(t * 1.9));
  u.quadril.rotation.set(0, 0, 0);
  esq.rotation.set(0, 0, .12); dir.rotation.set(0, 0, -.12);
  u.pernas.forEach(p => p.rotation.set(0, 0, 0));
  let alvoCabY = E.olhar.x * .75, alvoCabX = E.olhar.y * .45, cabZ = 0;
  const a = E.acao;

  if (a === 'andar' || a === 'correr') {
    const forte = a === 'correr' ? 1 : .55;
    const s = Math.sin(E.passo);
    u.pernas[0].rotation.x = .9 * forte * s; u.pernas[1].rotation.x = -.9 * forte * s;
    esq.rotation.x = -.8 * forte * s; dir.rotation.x = .8 * forte * s;
    u.corpo.position.y = .07 * forte * Math.abs(Math.cos(E.passo));
    u.tronco.rotation.x = .12 * forte;
    alvoCabY = 0; alvoCabX = -.05;
  } else if (a === 'escada') {
    const s = Math.sin(E.passo);
    esq.rotation.z = 2.55 + .35 * s; dir.rotation.z = -2.55 + .35 * s;
    u.pernas[0].rotation.x = -.55 * Math.max(0, s); u.pernas[1].rotation.x = -.55 * Math.max(0, -s);
    u.corpo.position.y = .05 * Math.abs(s);
    alvoCabY = .15 * Math.sin(t * .8); alvoCabX = -.15;
  } else if (a === 'pular') {
    const k = E.pulo;
    if (k < .18) {            // agacha
      const g = k / .18;
      u.corpo.position.y = -.14 * g; u.pernas.forEach(p => (p.rotation.x = -.35 * g)); u.tronco.rotation.x = .15 * g;
      esq.rotation.z = .12 + .4 * g; dir.rotation.z = -.12 - .4 * g;
    } else if (k < .88) {     // no ar
      u.pernas[0].rotation.x = -.7; u.pernas[1].rotation.x = .25;
      esq.rotation.z = 2.1; dir.rotation.z = -2.1;
    } else {                  // aterrissa
      const g = 1 - (k - .88) / .12;
      u.corpo.position.y = -.1 * g; u.pernas.forEach(p => (p.rotation.x = -.3 * g));
    }
  } else if (a === 'assustado') {
    alvoCabY = .8 * Math.sin(t * 10); alvoCabX = -.1;
    esq.rotation.z = 1.2; dir.rotation.z = -1.2; esq.rotation.x = -.5; dir.rotation.x = -.5;
    u.corpo.position.y = .03 * Math.abs(Math.sin(t * 20));
  } else if (a === 'acenar') {
    dir.rotation.z = -2.6 + .35 * Math.sin(t * 11); cabZ = .06 * Math.sin(t * 5);
  } else if (a === 'joinha') {
    dir.rotation.x = -1.3; dir.rotation.z = -.3; cabZ = .08;
  } else if (a === 'olharVolta') {
    alvoCabY = .7 * Math.sin(t * 2.2); alvoCabX = .1;
  }
  // apontar: o braço do lado do alvo vira na direção dele
  if (E.apontar != null) {
    // ângulo na tela: 0 = para baixo, PI/2 = direita, PI = para cima.
    // O braço parado aponta pra baixo; girar no eixo z por esse ângulo leva a mão até o alvo.
    const ang = E.apontar;
    const braco = Math.sin(ang) > 0 ? u.bracos[1] : u.bracos[0];   // usa o braço do lado do alvo
    braco.rotation.set(-.15, 0, ang);
    alvoCabY = Math.sin(ang) * .6; alvoCabX = Math.cos(ang) * .4;
  }
  cabY = suave(cabY, quieto ? 0 : alvoCabY, dt, 8);
  cabX = suave(cabX, quieto ? 0 : alvoCabX, dt, 8);
  u.cabeca.rotation.set(cabX + (E.falando ? .05 * Math.sin(t * 9) : 0), cabY, cabZ);
  // olhos vão um pouquinho junto
  u.olhos.forEach(g => { g.position.x = g.userData.x0 + cabY * .04; g.position.y = g.userData.y0 - cabX * .04; });
  // piscar a cada ~3.6 s
  const ciclo = t % 3.6, pis = ciclo < .12 ? 1 - Math.abs(ciclo - .06) / .06 : 0;
  u.olhos.forEach(g => (g.scale.y = 1 - pis * .9));
  // boca
  const f = E.falando ? Math.abs(Math.sin(t * 13)) * (.6 + .4 * Math.sin(t * 3.1)) : (a === 'assustado' ? .7 : 0);
  u.bocaM.scale.set(1.15 - f * .15, .22 + f * 1.3, .45);
  u.sombra.visible = !(a === 'pular' && E.pulo > .18 && E.pulo < .88) && a !== 'escada';
}

/* olhar para o ponteiro (no cantinho) ou ao redor */
function atualizarOlhar() {
  if (E.apontar != null) return;
  if (E.modo === 'canto' && ponteiro && agora() - ultPonteiro < 5000) {
    const cx = E.x, cy = E.y - H * (PE - CABECA);
    E.olhar.x = clamp((ponteiro.x - cx) / 380, -1, 1);
    E.olhar.y = clamp((ponteiro.y - cy) / 380, -1, 1);
  } else if (E.acao === 'parado') {
    E.olhar.x = .25 * Math.sin(E.t * .4); E.olhar.y = .1 * Math.sin(E.t * .27);
  }
}

/* ---------------------------------------------------------------------
   LAÇO DE DESENHO (pausa quando escondido ou com a aba em segundo plano)
--------------------------------------------------------------------- */
let quadro = 0, antes = 0;
function laco(ts) {
  quadro = 0;
  if (E.modo === 'oculto' || document.hidden) return;
  const dt = Math.min(.05, (ts - (antes || ts)) / 1000); antes = ts;
  tickMovimento(dt);
  atualizarOlhar();
  if (gl) { pose(dt); gl.render(cena, camera); }
  posicionar();
  quadro = requestAnimationFrame(laco);
}
function rodar() { if (!quadro && E.modo !== 'oculto') { antes = 0; quadro = requestAnimationFrame(laco); } }
document.addEventListener('visibilitychange', rodar);

/* ---------------------------------------------------------------------
   MOVIMENTOS (andar, correr, pular) — cada um devolve uma promessa.
   Se a pessoa rolar a página no meio, o movimento é cancelado (devolve false).
--------------------------------------------------------------------- */
let mov = null;   // { tipo, x0, y0, x1, y1, dur, t, ok, gen }
let geracao = 0;  // muda quando algo interrompe tudo (rolagem, voltar ao canto...)
function tickMovimento(dt) {
  if (!mov) return;
  mov.t += dt;
  const k = clamp(mov.t / mov.dur, 0, 1);
  if (mov.tipo === 'pular') {
    E.pulo = k;
    const kk = clamp((k - .18) / .7, 0, 1);          // só se move enquanto está no ar
    E.x = lerp(mov.x0, mov.x1, kk);
    E.y = lerp(mov.y0, mov.y1, kk) - Math.sin(kk * Math.PI) * mov.alto;
  } else {
    E.x = lerp(mov.x0, mov.x1, k); E.y = lerp(mov.y0, mov.y1, k);
    E.passo += dt * (mov.tipo === 'correr' ? 17 : 10);
    if (mov.cadaPasso) mov.cadaPasso(E.x);
  }
  if (k >= 1) { const m = mov; mov = null; E.pulo = 0; m.ok(true); }
}
function mover(tipo, x1, y1, velOuDur) {
  if (mov) { mov.ok(false); mov = null; }
  if (document.hidden || E.modo === 'oculto') { E.x = x1; E.y = y1; return Promise.resolve(true); }
  rodar();
  return new Promise(ok => {
    const x0 = E.x, y0 = E.y, dist = Math.hypot(x1 - x0, y1 - y0);
    let dur;
    if (tipo === 'pular') dur = clamp(.55 + dist / 1400, .55, 1.0);
    else dur = Math.max(.12, dist / (velOuDur || 140));
    if (reduz.matches) dur = Math.min(dur, .2);
    if (tipo !== 'pular' && Math.abs(x1 - x0) > 4) E.face = x1 > x0 ? 1.3 : -1.3;
    E.acao = tipo;
    mov = { tipo, x0, y0, x1, y1, dur, t: 0, ok, alto: Math.max(46, Math.min(160, dist * .35 + Math.max(0, y0 - y1) * .3)) };
  });
}

/* ---------------------------------------------------------------------
   FALA (balão + voz do Nikolas pelo chapinha.js)
--------------------------------------------------------------------- */
let timerFala = 0, idFala = 0;
async function dizer(texto, { voz = true, min = 2600 } = {}) {
  const id = ++idFala;
  clearTimeout(timerFala);
  falaEl.textContent = texto;
  falaEl.hidden = false;
  E.falando = true;
  const ler = Math.max(min, texto.length * 65);
  const fim = espera(ler);
  const fala = voz && PNC.chapinha && PNC.chapinha.dizer ? PNC.chapinha.dizer(texto).catch(() => {}) : Promise.resolve();
  // a boca mexe enquanto a voz toca (ou pelo tempo de leitura, se estiver mudo)
  await Promise.race([Promise.all([fala, espera(600)]), espera(ler + 6000)]);
  if (id === idFala) E.falando = false;
  await fim;
  if (id === idFala) timerFala = setTimeout(() => { falaEl.hidden = true; }, 600);
}
function calar() { idFala++; E.falando = false; falaEl.hidden = true; }

/* ---------------------------------------------------------------------
   CANTINHO: parado, olhando o mouse; às vezes acena, faz joinha ou aponta
--------------------------------------------------------------------- */
let proxGesto = 0, proxApontar = 0, apontadas = 0, ultimoAlvo = '';
const vis = el => {
  if (!el || !el.isConnected) return null;
  const r = el.getBoundingClientRect();
  if (r.width < 8 || r.height < 8 || r.bottom < topoTela() + 4 || r.top > innerHeight - 4 || r.right < 0 || r.left > innerWidth) return null;
  const st = getComputedStyle(el);
  if (st.visibility === 'hidden' || st.display === 'none' || Number(st.opacity) < .2) return null;
  return r;
};
function alvosParaApontar() {
  const lista = [];
  const subir = document.querySelector('.subir-topo.on');
  if (subir && vis(subir)) lista.push({ id: 'topo', el: subir, texto: 'Pra subir a página, clica aqui!' });
  const qtd = PNC.carrinho && PNC.carrinho.itens ? PNC.carrinho.itens().length : 0;
  const sacola = [...document.querySelectorAll('a[href="#carrinho"]')].find(vis);
  if (qtd && sacola && document.body.dataset.rota !== 'carrinho') lista.push({ id: 'carrinho', el: sacola, texto: 'Seu carrinho tá te esperando! Clica aqui pra finalizar.' });
  const logado = PNC.sessao && PNC.sessao.user;
  const conta = [...document.querySelectorAll('.ic-perfil, a[href="#conta"]')].find(vis);
  if (!logado && conta) lista.push({ id: 'conta', el: conta, texto: 'Já tem conta? Clica aqui pra entrar!' });
  const chip = [...document.querySelectorAll('.chips-cat .chip, .cat')].find(vis);
  if (chip) {
    const nome = (chip.querySelector('strong') || chip).textContent.trim().split('\n')[0].slice(0, 30);
    lista.push({ id: 'cat:' + nome, el: chip, texto: `Bateu a fome? Clica aqui pra ver ${nome ? nome.toLowerCase() : 'o cardápio'}!` });
  }
  const prod = [...document.querySelectorAll('.pc')].find(vis);
  if (prod) lista.push({ id: 'prod', el: prod, texto: 'Esse aqui tá com uma cara ótima! Clica nele.' });
  return lista;
}
async function apontarPara(alvo, gen) {
  const r = vis(alvo.el);
  if (!r) return;
  const ox = E.x, oy = E.y - H * (PE - OMBRO);
  const tx = clamp(r.left + r.width / 2, 0, innerWidth), ty = clamp(r.top + r.height / 2, 0, innerHeight);
  E.face = clamp((tx - ox) / 900, -.5, .5);
  E.acao = 'apontar';
  E.apontar = Math.atan2(tx - ox, ty - oy);
  alvo.el.classList.add('c3-alvo');
  await dizer(alvo.texto);
  alvo.el.classList.remove('c3-alvo');
  if (gen !== geracao) return;
  E.apontar = null; E.acao = 'parado'; E.face = 0;
}
async function vidaCanto() {
  const gen = geracao;
  proxGesto = agora() + 9000 + Math.random() * 8000;
  if (!proxApontar) proxApontar = agora() + 25000;
  while (gen === geracao && E.modo === 'canto') {
    await espera(500);
    if (gen !== geracao || E.modo !== 'canto') return;
    if (document.hidden || !balao.hidden || painelAberto()) continue;
    if (!mov && E.acao !== 'apontar') {
      const c = cantoPos();
      if (Math.hypot(c.x - E.x, c.y - E.y) > 6) { await mover('pular', c.x, c.y); if (gen !== geracao) return; E.acao = 'parado'; E.face = 0; continue; }
    }
    if (reduz.matches) continue;
    const t = agora();
    if (t > proxApontar && apontadas < 4 && t - ultPonteiro > 1500) {
      const lista = alvosParaApontar().filter(a => a.id !== ultimoAlvo);
      proxApontar = t + 90000 + Math.random() * 60000;
      if (lista.length) {
        const a = lista[0]; ultimoAlvo = a.id; apontadas++;
        await apontarPara(a, gen);
        proxGesto = agora() + 12000;
        continue;
      }
    }
    if (t > proxGesto) {
      const g = ['acenar', 'joinha', 'olharVolta', 'pulinho'][Math.floor(Math.random() * 4)];
      proxGesto = t + 14000 + Math.random() * 16000;
      if (g === 'pulinho') { const c = cantoPos(); await mover('pular', c.x, c.y); E.acao = 'parado'; }
      else { E.acao = g; await espera(g === 'olharVolta' ? 2600 : 1700); if (gen === geracao && E.modo === 'canto') E.acao = 'parado'; }
    }
  }
}

/* ---------------------------------------------------------------------
   PASSEIO: escada + cards + títulos
--------------------------------------------------------------------- */
let ultimoY = scrollY, ultimaRolagem = 0, ultimaMexida = 0;
const ALVOS = '.pc, .cat, .sec-cab h2, .titulo-pag h1, .cat-topo-txt h1, main h1, main h2, #app h1, #app h2, .chips-cat .chip, .rodape';
let pisado = null, visitados = [];

function limiteDoElemento(el) {
  // títulos: só a largura do texto (o h2 ocupa a linha toda, o texto não)
  if (/^H[1-6]$/.test(el.tagName)) {
    const rg = document.createRange(); rg.selectNodeContents(el);
    const r = rg.getBoundingClientRect();
    if (r.width > 20) return r;
  }
  return el.getBoundingClientRect();
}
function escolherAlvo() {
  const topo = topoTela() + H * .7, ex = escadaX();
  const fim = scrollY + innerHeight >= document.documentElement.scrollHeight - 8;
  const vistos = new Set();
  const cands = [];
  document.querySelectorAll(ALVOS).forEach(el => {
    if (vistos.has(el) || el.closest('.topo, .barra, .chp, .c3, .menu-cel, .janela, .opc, .aviso, .busca')) return;
    vistos.add(el);
    const r = limiteDoElemento(el);
    if (r.width < 70 || r.top < topo || r.top > innerHeight - 24 || r.left > ex - 60 || r.right < 30) return;
    const st = getComputedStyle(el);
    if (st.visibility === 'hidden' || st.display === 'none') return;
    const x1 = Math.min(r.right - 18, ex - 46), x0 = Math.max(r.left + 18, 12);
    if (x1 - x0 < 30) return;
    const pertoX = Math.abs(E.x - x1), pertoY = Math.abs(E.y - r.top);
    let nota = pertoX * .6 + pertoY + Math.random() * 120;
    if (visitados.includes(el)) nota += 900;
    if (fim && el.classList.contains('rodape')) nota -= 2000;   // no fim da página ele vai pro rodapé
    cands.push({ el, x0, x1, y: r.top, nota });
  });
  cands.sort((a, b) => a.nota - b.nota);
  return cands[0] || null;
}
const rolouAgora = () => agora() - ultimaRolagem < 650;
let animPiso = null;
function pisar(el) {
  if (pisado === el) return;
  if (animPiso) { const a = animPiso; a.onfinish = () => a.cancel(); try { a.reverse(); } catch (e) { a.cancel(); } animPiso = null; }
  pisado = el;
  if (el && el.animate && !reduz.matches && el.classList.contains('rodape') === false) {
    try { animPiso = el.animate([{ translate: '0 0' }, { translate: '0 -6px' }], { duration: 280, easing: 'cubic-bezier(.3,1.6,.5,1)', fill: 'forwards' }); } catch (e) { animPiso = null; }
  }
}
/* letras do título: vira cada letra num <span> só enquanto ele anda por cima */
let letrasDe = null;
function separarLetras(el) {
  if (!/^H[1-6]$/.test(el.tagName) || el.childElementCount || el.dataset.c3Txt != null) return null;
  const txt = el.textContent;
  if (!txt.trim() || txt.length > 60) return null;
  el.dataset.c3Txt = txt;
  el.setAttribute('aria-label', txt.trim());
  el.innerHTML = txt.split('').map(c => c === ' ' ? ' ' : `<span class="c3-letra" aria-hidden="true">${c.replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[m])}</span>`).join('');
  return { el, letras: [...el.querySelectorAll('.c3-letra')] };
}
function juntarLetras() {
  if (!letrasDe) return;
  const { el } = letrasDe; letrasDe = null;
  if (el.isConnected && el.dataset.c3Txt != null) { el.textContent = el.dataset.c3Txt; el.removeAttribute('aria-label'); }
  delete el.dataset.c3Txt;
}
function pularLetras(x) {
  if (!letrasDe) return;
  letrasDe.letras.forEach(s => {
    if (s.classList.contains('pula')) return;
    const r = s.getBoundingClientRect();
    if (Math.abs(r.left + r.width / 2 - x) < 12) { s.classList.add('pula'); setTimeout(() => s.classList.remove('pula'), 600); }
  });
}

async function irParaEscada(gen) {
  const x = escadaX(), y = escadaY();
  juntarLetras(); pisar(null);
  if (Math.hypot(E.x - x, E.y - y) > 8) {
    const p = mover(Math.abs(E.y - y) > 40 ? 'pular' : 'correr', x, y, 420);
    if (mov) mov.paraEscada = true;
    const ok = await p;
    if (!ok || gen !== geracao) return false;
  }
  E.naEscada = true; E.acao = 'escada'; E.face = Math.PI;
  return true;
}
async function andarNoElemento(alvo, gen) {
  // pula do lugar atual pro canto do elemento mais perto dele e anda até a outra ponta
  const comecaDir = Math.abs(E.x - alvo.x1) < Math.abs(E.x - alvo.x0);
  const xi = comecaDir ? alvo.x1 : alvo.x0, xf = comecaDir ? alvo.x0 : alvo.x1;
  E.naEscada = false;
  const ySobe = alvo.el.classList.contains('rodape') ? 0 : 6;     // o card sobe 6px quando ele pisa
  let ok = await mover('pular', xi, alvo.y - ySobe);
  if (!ok || gen !== geracao) return false;
  pisar(alvo.el);
  letrasDe = separarLetras(alvo.el);
  visitados = [alvo.el, ...visitados].slice(0, 4);
  E.acao = 'parado'; E.face = 0;
  await espera(260);
  if (gen !== geracao || rolouAgora()) return false;
  // anda até a outra ponta (no máximo ~320 px por vez)
  const destino = comecaDir ? Math.max(xf, xi - 320) : Math.min(xf, xi + 320);
  const p = mover('andar', destino, alvo.y - ySobe, 95);
  mov && (mov.cadaPasso = pularLetras);
  ok = await p;
  if (!ok || gen !== geracao) return false;
  E.acao = Math.random() < .5 ? 'olharVolta' : (Math.random() < .5 ? 'acenar' : 'joinha'); E.face = 0;
  await espera(1300 + Math.random() * 900);
  if (rolouAgora()) return false;
  juntarLetras();
  return gen === geracao;
}
async function cerebroPasseio() {
  const gen = ++geracao;
  E.modo = 'passeio';
  escada.classList.add('on'); atualizarEscada();
  if (!(await irParaEscada(gen))) return;
  ultimaMexida = agora();
  ultimaRolagem = agora() + 900;      // fica um pouquinho na escada antes de sair andando
  while (gen === geracao && E.modo === 'passeio') {
    await espera(120);
    if (gen !== geracao) return;
    const t = agora();
    if (t - ultimaMexida > 120000) { dizer('Ufa, cansei! Vou voltar pro meu cantinho.'); return voltarCanto(); }
    if (document.hidden || painelAberto()) continue;
    if (t - ultimaRolagem < 650) {
      if (!E.naEscada) { await assustarEVoltar(gen); }
      continue;
    }
    // a página parou: sai da escada (ou vai pro próximo) e passeia pelos elementos
    const alvo = escolherAlvo();
    if (!alvo) {
      if (!E.naEscada) await irParaEscada(gen);
      await espera(500); continue;
    }
    await andarNoElemento(alvo, gen);
  }
}
async function assustarEVoltar(gen) {
  if (mov) { mov.ok(false); mov = null; }
  juntarLetras();
  E.acao = 'assustado'; E.face = 0;
  await espera(reduz.matches ? 50 : 420);
  if (gen !== geracao) return;
  pisar(null);
  await irParaEscada(gen);
}
function atualizarEscada() {
  escada.style.setProperty('--c3-degraus', -Math.round(scrollY) + 'px');
}
addEventListener('scroll', () => {
  const dy = scrollY - ultimoY; ultimoY = scrollY;
  if (E.modo !== 'passeio') return;
  ultimaRolagem = agora(); ultimaMexida = ultimaRolagem;
  atualizarEscada();
  if (E.naEscada) {
    E.acao = 'escada';
    E.passo += dy * .045;                       // sobe ou desce no ritmo da rolagem
  } else if (!(mov && mov.paraEscada)) {
    if (mov) { mov.ok(false); mov = null; E.pulo = 0; }   // estava andando ou pulando: para na hora
    E.y -= dy;                                   // fica "grudado" no elemento enquanto se assusta
    E.acao = 'assustado'; E.face = 0;
  }
}, { passive: true });
addEventListener('pointerdown', () => { ultimaMexida = agora(); }, { passive: true });

/* ---------------------------------------------------------------------
   AÇÕES PÚBLICAS
--------------------------------------------------------------------- */
const EQUIPE = { admin: 1, cozinha: 1, entregador: 1 };
function painelAberto() { return !!(PNC.chapinha && PNC.chapinha.aberto && PNC.chapinha.aberto()); }
function rotaDeEquipe() { return !!EQUIPE[document.body.dataset.rota || '']; }

function mostrar() {
  if (rotaDeEquipe()) return false;
  medir();
  if (E.modo === 'oculto') { const c = cantoPos(); E.x = c.x; E.y = c.y; E.modo = 'canto'; }
  caixaEl.hidden = false;
  requestAnimationFrame(() => caixaEl.classList.add('on'));
  rodar();
  return true;
}
async function aparecer({ silencioso } = {}) {
  geracao++;
  fecharBalao();
  const estava = E.modo;
  if (!mostrar()) return;
  if (estava === 'oculto') E.modo = 'canto';
  if (E.modo === 'passeio') return voltarCanto();
  E.modo = 'canto'; E.acao = 'parado'; E.face = 0;
  if (estava === 'oculto' && !silencioso) {
    const c = cantoPos(); E.y = c.y + 40;                 // entra pulando de baixo
    await mover('pular', c.x, c.y); E.acao = 'acenar';
    setTimeout(() => { if (E.acao === 'acenar') E.acao = 'parado'; }, 1600);
  }
  vidaCanto();
}
async function voltarCanto() {
  const gen = ++geracao;
  calar(); juntarLetras(); pisar(null);
  escada.classList.remove('on');
  E.naEscada = false; E.apontar = null;
  E.modo = 'canto';
  const c = cantoPos();
  await mover(Math.abs(E.y - c.y) > 40 ? 'pular' : 'correr', c.x, c.y, 380);
  if (gen !== geracao) return;
  E.acao = 'parado'; E.face = 0;
  vidaCanto();
}
async function passeio() {
  if (!mostrar()) return;
  fecharBalao();
  if (reduz.matches || !gl) {
    E.modo = 'canto'; vidaCanto();
    return dizer(gl ? 'Com as animações reduzidas eu fico quietinho aqui no canto.' : 'Neste aparelho eu não consigo passear, mas fico aqui no cantinho!');
  }
  if (document.activeElement === botao) botao.blur();
  dizer('Bora dar uma volta! Rola a página que eu vou junto.');
  cerebroPasseio();
}
function sumir() {
  geracao++;
  calar(); juntarLetras(); pisar(null); fecharBalao();
  if (mov) { mov.ok(false); mov = null; }
  escada.classList.remove('on');
  caixaEl.classList.remove('on');
  E.modo = 'oculto'; E.naEscada = false; E.apontar = null;
  setTimeout(() => { if (E.modo === 'oculto') caixaEl.hidden = true; }, 250);
}

/* ---------------------------------------------------------------------
   BALÃOZINHO (tocar no Chapinha)
--------------------------------------------------------------------- */
function abrirBalao() {
  balao.hidden = false;
  botao.setAttribute('aria-expanded', 'true');
  balao.querySelector('[data-c3="passeio"]').innerHTML = E.modo === 'passeio'
    ? '<span aria-hidden="true">🏠</span> Voltar pro cantinho' : '<span aria-hidden="true">🚶</span> Dar uma volta';
  if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) balao.querySelector('[data-c3="ouvir"]').hidden = true;
  const b = balao.querySelector('button:not([hidden])'); if (b) b.focus({ preventScroll: true });
  if (E.modo === 'canto') { E.acao = 'acenar'; setTimeout(() => { if (E.acao === 'acenar') E.acao = 'parado'; }, 1200); }
}
function fecharBalao(foco) {
  if (balao.hidden) return;
  balao.hidden = true;
  botao.setAttribute('aria-expanded', 'false');
  if (foco) botao.focus({ preventScroll: true });
}
botao.addEventListener('click', () => { ultimaMexida = agora(); if (balao.hidden) abrirBalao(); else fecharBalao(); });
balao.addEventListener('click', e => {
  const b = e.target.closest('[data-c3]'); if (!b) return;
  const a = b.dataset.c3;
  fecharBalao();
  if (a === 'ouvir' && PNC.chapinha) PNC.chapinha.ouvir();
  if (a === 'conversar' && PNC.chapinha) PNC.chapinha.abrir();
  if (a === 'passeio') E.modo === 'passeio' ? voltarCanto() : passeio();
  if (a === 'sumir') { if (PNC.chap3d) PNC.chap3d.acao('sumir'); else sumir(); }
});
document.addEventListener('pointerdown', e => { if (!balao.hidden && !caixaEl.contains(e.target)) fecharBalao(); });
caixaEl.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !balao.hidden) { e.stopPropagation(); fecharBalao(true); }
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !balao.hidden) {
    const bs = [...balao.querySelectorAll('button:not([hidden])')], i = bs.indexOf(document.activeElement);
    if (i >= 0) { e.preventDefault(); bs[(i + (e.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length].focus(); }
  }
});

/* o painel do Chapinha aberto: ele "entra" na conversa e some do canto */
document.addEventListener('chapinha:painel', e => {
  if (E.modo === 'oculto') return;
  caixaEl.classList.toggle('no-painel', !!e.detail);
});
addEventListener('resize', () => {
  medir();
  if (E.modo === 'canto' && !mov) { const c = cantoPos(); E.x = c.x; E.y = c.y; }
  if (E.modo === 'passeio' && E.naEscada) { E.x = escadaX(); E.y = escadaY(); }
});
addEventListener('hashchange', () => {
  setTimeout(() => {
    if (rotaDeEquipe()) { if (E.modo !== 'oculto') { caixaEl.hidden = true; } return; }
    if (E.modo !== 'oculto') caixaEl.hidden = false;
    if (E.modo === 'passeio') { pisar(null); juntarLetras(); const g = geracao; irParaEscada(g); }
  }, 120);
});

window.Chapinha3D = {
  acao(nome, o) {
    if (o && o.texto && (nome === 'aparecer' || nome === 'voltar')) setTimeout(() => dizer(o.texto), 350);
    if (nome === 'aparecer') return aparecer(o);
    if (nome === 'passeio') return passeio();
    if (nome === 'voltar') return E.modo === 'oculto' ? aparecer(o) : voltarCanto();
    if (nome === 'sumir') return sumir();
  },
  dizer,
  // para testar no console: Chapinha3D.apontarAgora() faz ele apontar já
  apontarAgora: () => { const l = alvosParaApontar(); if (l.length && E.modo === 'canto') apontarPara(l[0], geracao); return l.map(a => a.id); },
  estado: () => ({ modo: E.modo, acao: E.acao, x: Math.round(E.x), y: Math.round(E.y), naEscada: E.naEscada, temGL: !!gl })
};
