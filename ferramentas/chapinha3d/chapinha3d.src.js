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
  CircleGeometry, TorusGeometry, DoubleSide, ACESFilmicToneMapping, SRGBColorSpace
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
  const matCamisa = new MeshStandardMaterial({ color: o.camisa, roughness: .55 });
  const matAvental = new MeshStandardMaterial({ color: o.avental, roughness: .55 });
  malha(caixa(.62, .7, .4, .18), matCamisa, tronco, 0, .36, 0);
  malha(caixa(.5, .62, .05, .04), matAvental, tronco, 0, .3, .2);
  const bracos = [-1, 1].map(l => {
    const b = grupo(tronco, .38 * l, .62, 0);
    malha(capsula(.1, .4), matCamisa, b, 0, -.24, 0);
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
  const chapeu = grupo(cabeca);                                                    // chapéu de chef
  malha(cil(.36, .36, .18), M('#ffffff', { roughness: .7 }), chapeu, 0, .36, 0);
  [[-.18, .58, 0], [.18, .58, 0], [0, .62, .14], [0, .62, -.14], [0, .72, 0]].forEach(p => malha(esfera(.24), M('#ffffff', { roughness: .7 }), chapeu, ...p));
  // touca de dormir (tema escuro)
  // touca de dormir: cobre o alto da cabeça, faixa branca e a ponta caída pro lado com pompom
  const touca = grupo(cabeca);
  const azul = M('#3b5bdb', { roughness: .85 }), branco = M('#ffffff', { roughness: .95 });
  const domo = malha(new SphereGeometry(.47, 40, 20, 0, Math.PI * 2, 0, Math.PI * .5), azul, touca, 0, .1, -.01);
  domo.rotation.x = -.18; domo.scale.set(1, 1.05, 1);
  const faixa = malha(new TorusGeometry(.455, .065, 12, 48), branco, touca, 0, .12, -.01); faixa.rotation.x = Math.PI / 2 - .18;
  const ponta = grupo(touca, .05, .5, -.06);
  const p1 = grupo(ponta); p1.rotation.z = -.55;
  malha(cil(.12, .3, .34, 24), azul, p1, 0, .15, 0);
  const p2 = grupo(p1, 0, .3, 0); p2.rotation.z = -1.55;
  malha(cil(.04, .12, .36, 20), azul, p2, 0, .17, 0);
  malha(esfera(.09), branco, p2, 0, .38, 0);
  touca.visible = false;
  // gorro de Papai Noel (mesmo formato da touca, vermelho)
  const gorro = touca.clone(true);
  const vermelho = new MeshStandardMaterial({ color: '#d62828', roughness: .85 });
  gorro.traverse(m => { if (m.isMesh && m.material === azul) m.material = vermelho; });
  cabeca.add(gorro); gorro.visible = false;
  // chapéu de festa (aniversário da loja, ano novo)
  const festa = grupo(cabeca, .05, .42, 0); festa.rotation.z = -.15;
  const coneFesta = malha(cil(.01, .26, .6, 24), M('#e63c8c', { roughness: .5 }), festa, 0, .3, 0);
  [.12, .3, .46].forEach((y, i) => malha(cil(.235 - y * .37, .25 - y * .37, .05, 24), M(['#F5B800', '#3bb4e6', '#7ad35a'][i], { roughness: .5 }), festa, 0, y, 0));
  malha(esfera(.08), M('#F5B800', { roughness: .6 }), festa, 0, .62, 0);
  void coneFesta;
  festa.visible = false;
  // guarda-chuva (dia de chuva): segurado pela mão do lado direito da tela
  // fica ao lado da cabeça (o cabo sai da mão levantada) e a lona por cima do chapéu
  const guarda = grupo(raiz, .55, 1.8, .12); guarda.rotation.set(.38, 0, .2);   // inclinado pra frente: dá pra ver a lona
  malha(cil(.025, .025, 1.0, 10), M('#2b2b33'), guarda, 0, .5, 0);
  const lona = malha(new SphereGeometry(.8, 32, 12, 0, Math.PI * 2, 0, Math.PI * .42), M('#D7261E', { roughness: .6, side: DoubleSide }), guarda, 0, .85, 0);
  lona.scale.set(1, .42, 1);
  [0, 1, 2, 3].forEach(i => { const f = malha(new SphereGeometry(.805, 8, 12, i * Math.PI / 2, .35, 0, Math.PI * .42), M('#ffffff', { roughness: .6, side: DoubleSide }), guarda, 0, .85, 0); f.scale.set(1, .42, 1); });
  const gotas = [];
  for (let i = 0; i < 7; i++) { const g = malha(capsula(.03, .16), M('#7fb3ff', { transparent: true, opacity: .75 }), raiz, 0, 0, .3); g.userData.f = i / 7; gotas.push(g); }
  guarda.visible = false; gotas.forEach(g => (g.visible = false));
  // capacete (entrega)
  const capacete = grupo(cabeca, 0, .04, 0);
  const casco = malha(new SphereGeometry(.5, 40, 20, 0, Math.PI * 2, 0, Math.PI * .5), M('#F5B800', { roughness: .35 }), capacete, 0, .02, -.04);
  casco.rotation.x = -.42;   // inclinado pra trás: deixa os olhos à mostra
  const viseira = malha(caixa(.6, .07, .1, .03), M('#1b1b22', { roughness: .15, metalness: .3 }), capacete, 0, .3, .38); viseira.rotation.x = -.75;   // aba acima dos olhos
  capacete.visible = false;
  // espátula na mão (preparando)
  const espatula = grupo(bracos[1], 0, -.55, .02);
  const cabo = malha(cil(.03, .03, .42, 12), M('#3a2618'), espatula, 0, -.05, .2); cabo.rotation.x = 1.25;
  malha(caixa(.22, .02, .2, .01), M('#c9ccd3', { roughness: .25, metalness: .7 }), espatula, 0, -.1, .48);
  espatula.visible = false;
  // chapinha com hambúrguer na frente dele (preparando)
  const chapa = grupo(raiz, 0, .92, .62);
  malha(caixa(1.0, .1, .5, .03), M('#2a2a30', { roughness: .4, metalness: .5 }), chapa);
  const carneChapa = malha(cil(.17, .17, .07, 24), M('#5a3420', { roughness: .8 }), chapa, .15, .09, 0);
  chapa.visible = false;
  // sacola de entrega (pronto)
  const sacola = grupo(raiz, 0, .95, .5);
  malha(caixa(.48, .5, .28, .03), M('#c8a06a', { roughness: .9 }), sacola, 0, .25, 0);
  malha(caixa(.49, .1, .285, .01), M('#F5B800'), sacola, 0, .3, 0);
  sacola.visible = false;
  // motinha (saiu para entrega): montada ao longo do eixo z (vira de lado junto com ele)
  const moto = grupo(raiz);
  malha(caixa(.34, .3, 1.0, .1), M('#D7261E', { roughness: .4 }), moto, 0, .45, 0);
  malha(caixa(.3, .1, .45, .05), M('#17171c'), moto, 0, .64, -.18);
  malha(caixa(.36, .34, .34, .05), M('#c8a06a', { roughness: .9 }), moto, 0, .82, -.42);   // baú
  const guidao = malha(caixa(.6, .05, .05, .02), M('#17171c'), moto, 0, .95, .38);
  malha(cil(.03, .03, .45, 10), M('#17171c'), moto, 0, .72, .4).rotation.x = .3;
  const rodas = [.45, -.42].map(z => {
    const r = grupo(moto, 0, .22, z);
    malha(cil(.21, .21, .12, 24), M('#17171c', { roughness: .6 }), r).rotation.z = Math.PI / 2;
    malha(cil(.08, .08, .13, 12), M('#c9ccd3', { metalness: .6, roughness: .3 }), r).rotation.z = Math.PI / 2;
    return r;
  });
  void guidao;
  moto.visible = false;
  // lanche que ele monta (na janela do produto)
  const lanche = grupo(raiz, 0, .9, .52);
  lanche.scale.setScalar(.85);
  lanche.visible = false;
  const sombra = new Mesh(new CircleGeometry(.45, 32), new MeshBasicMaterial({ color: '#3b2f66', transparent: true, opacity: .16, depthWrite: false }));
  sombra.rotation.x = -Math.PI / 2; sombra.position.y = .012; raiz.add(sombra);
  return { raiz, corpo, quadril, pernas, tronco, bracos, cabeca, olhos, bocaM, sombra, chapeu, touca, capacete, espatula, chapa, carneChapa, sacola, moto, rodas, lanche, gorro, festa, guarda, gotas, matCamisa, matAvental };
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

let W = 130, H = 180, PE = .917;      // tamanho do canvas (px) e altura dos pés dentro dele (fração)
const OMBRO = .55, CABECA = .42;       // alturas (fração do canvas, de cima) do ombro e da cabeça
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
  camera = new PerspectiveCamera(31, W / H, .1, 50);   // um pouco de espaço em cima (guarda-chuva, chapéus)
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
    camera.position.set(0, 1.62, 6.9);
    camera.lookAt(0, 1.6, 0);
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
  papel: null,               // espera | chapa | sacola | moto | triste | lanche
  chuva: false,              // tá chovendo na cidade da loja: guarda-chuva
  escondido: null,           // esconde-esconde: o card atrás do qual ele está
  vx: 0,                     // velocidade de lado (arrastar, moto)
  t: 0
};
let ponteiro = null, ultPonteiro = 0;
addEventListener('pointermove', e => { ponteiro = { x: e.clientX, y: e.clientY }; ultPonteiro = agora(); }, { passive: true });
addEventListener('pointerdown', e => { ponteiro = { x: e.clientX, y: e.clientY }; ultPonteiro = agora(); }, { passive: true });

const pequeno = () => innerWidth <= 900;
function topoTela() { const t = document.getElementById('topo'); const r = t ? t.getBoundingClientRect() : null; return r && r.bottom > 0 ? r.bottom : 0; }
function cantoPos() {
  if (E.naJanela) { const l = lugarNaJanela(); if (l) return l; }
  if (posLivre) return { x: posLivre.x, y: posLivre.y };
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
let escala = 1;
function posicionar() {
  if (E.escondido) posEsconderijo(1 / 60);
  // na janela do produto ele fica maior, pra dar pra ver o lanche que ele monta
  escala = suave(escala, E.naJanela ? (innerWidth <= 600 ? 1.25 : 1.55) : 1, 1 / 60, 8);
  caixaEl.style.transform = `translate3d(${Math.round(E.x - W / 2)}px, ${Math.round(E.y - H * PE)}px, 0) scale(${escala.toFixed(3)})`;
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
  abrirBoca = 0; olhoFixo = 1; papelCab = null;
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
  } else if (a === 'comemorar') {
    esq.rotation.z = 2.7 - .25 * Math.sin(t * 14); dir.rotation.z = -2.7 + .25 * Math.sin(t * 14 + 1);
    u.corpo.position.y = .16 * Math.abs(Math.sin(t * 7)); alvoCabX = -.15; abrirBoca = .8;
  } else if (a === 'tonto') {
    cabZ = .28 * Math.cos(t * 9); alvoCabX = .25 * Math.sin(t * 9); alvoCabY = 0;
    u.tronco.rotation.z = .12 * Math.sin(t * 4.5); u.chapeu.rotation.y += dt * 14; olhoFixo = .35; abrirBoca = .5;
    esq.rotation.z = .5 + .2 * Math.sin(t * 6); dir.rotation.z = -.5 - .2 * Math.sin(t * 6);
  } else if (a === 'bocejo') {
    dir.rotation.set(-2.25, 0, .55); alvoCabX = -.25; alvoCabY = 0; olhoFixo = .3; abrirBoca = 1.25;
  } else if (a === 'espreguicar') {
    esq.rotation.z = 2.95; dir.rotation.z = -2.95; u.corpo.position.y = .04; alvoCabX = -.25; olhoFixo = .15; abrirBoca = .6;
    u.tronco.rotation.z = .06 * Math.sin(t * 3);
  } else if (a === 'pendurado') {
    const v = clamp(E.vx / 900, -1, 1);
    esq.rotation.z = 2.5 + .3 * Math.sin(t * 13); dir.rotation.z = -2.5 + .3 * Math.sin(t * 13 + 2);
    u.pernas[0].rotation.x = .5 * Math.sin(t * 9) - v * .6; u.pernas[1].rotation.x = -.5 * Math.sin(t * 9) - v * .6;
    u.raiz.rotation.z = -v * .35; alvoCabX = .15; abrirBoca = .9; alvoCabY = 0;
  } else if (a === 'cair') {
    esq.rotation.z = 2.3; dir.rotation.z = -2.3; u.pernas[0].rotation.x = -.4; u.pernas[1].rotation.x = .3; abrirBoca = .9;
  } else if (a === 'triste') {
    alvoCabX = .45; alvoCabY = 0; esq.rotation.z = .05; dir.rotation.z = -.05; u.corpo.position.y = -.02; olhoFixo = .6;
  } else if (a === 'parado') {
    papelPose(u, t, dt);
  }
  // de moto ele fica SEMPRE sentado dirigindo (parado ou andando), nunca com as pernas de caminhar
  if (E.papel === 'moto' && (a === 'andar' || a === 'correr')) papelPose(u, t, dt);
  if (u.guarda.visible) {
    if (a === 'parado' || a === 'andar') dir.rotation.set(0, 0, 2.82);   // braço levantado segurando o cabo
    u.gotas.forEach(g => {
      const k = (t * .9 + g.userData.f) % 1;
      g.position.set(Math.sin(g.userData.f * 40) * .9, 3.1 - k * 3.1, .2 + Math.cos(g.userData.f * 23) * .3);
    });
  }
  if (a !== 'pendurado') u.raiz.rotation.z = suave(u.raiz.rotation.z, 0, dt, 10);
  if (a !== 'tonto') u.chapeu.rotation.y = suave(u.chapeu.rotation.y % (Math.PI * 2), 0, dt, 6);
  // apontar: o braço do lado do alvo vira na direção dele
  if (E.apontar != null) {
    // ângulo na tela: 0 = para baixo, PI/2 = direita, PI = para cima.
    // O braço parado aponta pra baixo; girar no eixo z por esse ângulo leva a mão até o alvo.
    const ang = E.apontar;
    const braco = Math.sin(ang) > 0 ? u.bracos[1] : u.bracos[0];   // usa o braço do lado do alvo
    braco.rotation.set(-.15, 0, ang);
    alvoCabY = Math.sin(ang) * .6; alvoCabX = Math.cos(ang) * .4;
  }
  if (papelCab) { alvoCabX = papelCab.x; alvoCabY = papelCab.y; }
  cabY = suave(cabY, quieto ? 0 : alvoCabY, dt, 8);
  cabX = suave(cabX, quieto ? 0 : alvoCabX, dt, 8);
  u.cabeca.rotation.set(cabX + (E.falando ? .05 * Math.sin(t * 9) : 0), cabY, cabZ);
  // olhos vão um pouquinho junto
  u.olhos.forEach(g => { g.position.x = g.userData.x0 + cabY * .04; g.position.y = g.userData.y0 - cabX * .04; });
  // piscar a cada ~3.6 s
  const ciclo = t % 3.6, pis = ciclo < .12 ? 1 - Math.abs(ciclo - .06) / .06 : 0;
  u.olhos.forEach(g => (g.scale.y = Math.min(olhoFixo, 1 - pis * .9)));
  // boca
  const f = E.falando ? Math.abs(Math.sin(t * 13)) * (.6 + .4 * Math.sin(t * 3.1)) : (a === 'assustado' ? .7 : abrirBoca);
  u.bocaM.scale.set(1.15 - f * .15, .22 + f * 1.3, .45);
  u.sombra.visible = !(a === 'pular' && E.pulo > .18 && E.pulo < .88) && a !== 'escada' && a !== 'pendurado' && a !== 'cair';
  vestir(u);
  animarLanche(dt);
}

/* papel do momento (pedido, lanche...): pose quando ele está parado */
let abrirBoca = 0, olhoFixo = 1, papelCab = null, flip = 0;
function papelPose(u, t, dt) {
  const [esq, dir] = u.bracos, p = E.papel;
  if (p === 'espera') {
    esq.rotation.set(.3, 0, .6); dir.rotation.set(.3, 0, -.6);
    u.pernas[1].rotation.x = -.28 * Math.max(0, Math.sin(t * 8));
  } else if (p === 'chapa') {
    dir.rotation.set(-.95 + .3 * Math.sin(t * 7), 0, -.15); esq.rotation.set(-.55, 0, .2);
    papelCab = { x: .32, y: .1 * Math.sin(t * 1.3) };
    flip = (flip + dt) % 1.8;
    const k = clamp(flip / .45, 0, 1);
    u.carneChapa.rotation.x = k < 1 ? k * Math.PI : 0;
    u.carneChapa.position.y = .09 + Math.sin(k * Math.PI) * .25;
  } else if (p === 'sacola' || p === 'lanche') {
    esq.rotation.set(-.75, 0, .22); dir.rotation.set(-.75, 0, -.22);
    if (p === 'lanche') papelCab = { x: .22, y: .05 * Math.sin(t * .9) };
  } else if (p === 'moto') {
    const andando = Math.abs(E.vx) > 5;
    u.pernas.forEach(pe => pe.rotation.set(-1.45, 0, 0));            // sentado no banco, pés pra frente
    u.corpo.position.y = -.06 + (andando ? .012 * Math.sin(t * 26) : .004 * Math.sin(t * 6));   // motor vibrando
    esq.rotation.set(-1.2, 0, .25); dir.rotation.set(-1.2, 0, -.25);  // mãos no guidão
    u.tronco.rotation.set(andando ? .2 : .1, 0, 0);
    papelCab = { x: -.05, y: 0 };
    u.rodas.forEach(r => (r.rotation.x += dt * (andando ? 14 : 0)));
  } else if (p === 'triste') {
    papelCab = { x: .45, y: 0 }; esq.rotation.z = .05; dir.rotation.z = -.05;
    u.corpo.position.y = -.02;
  }
}
/* o que ele veste e segura depende do papel e do tema */
function vestir(u) {
  const p = E.papel, escuro = document.documentElement.dataset.tema === 'escuro', data = dataEspecial();
  u.capacete.visible = p === 'moto';
  u.gorro.visible = data === 'natal' && !u.capacete.visible;
  u.festa.visible = data === 'festa' && !u.capacete.visible;
  u.touca.visible = escuro && !u.capacete.visible && !u.gorro.visible && !u.festa.visible;
  u.chapeu.visible = !u.capacete.visible && !u.touca.visible && !u.gorro.visible && !u.festa.visible;
  const brasil = data === 'brasil';
  u.matCamisa.color.set(brasil ? '#FEDD00' : '#ffffff');
  u.matAvental.color.set(brasil ? '#009C3B' : '#F5B800');
  const chuva = E.chuva && !p && !E.naJanela && E.modo === 'canto' && !E.escondido;
  u.guarda.visible = chuva;
  u.gotas.forEach(g => (g.visible = chuva));
  u.espatula.visible = u.chapa.visible = p === 'chapa';
  u.sacola.visible = p === 'sacola';
  u.moto.visible = p === 'moto';
  u.lanche.visible = p === 'lanche';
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
let xAntes = 0;
function tickMovimento(dt) {
  if (!arrastando) { E.vx = dt ? suave(E.vx, (E.x - xAntes) / dt, dt, 12) : 0; }
  xAntes = E.x;
  if (!mov) return;
  if (mov.tipo === 'cair') {
    mov.vy += 2600 * dt; E.y += mov.vy * dt;
    if (E.y >= mov.chao) {
      E.y = mov.chao;
      if (mov.vy > 380 && !mov.quicou) { mov.vy = -mov.vy * .35; mov.quicou = true; }
      else { const m = mov; mov = null; m.ok(true); }
    }
    return;
  }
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
async function dizer(texto, { voz = true, min = 2000 } = {}) {
  const id = ++idFala;
  clearTimeout(timerFala);
  falaEl.textContent = texto;
  falaEl.hidden = false;
  E.falando = true;
  const ler = Math.max(min, texto.length * 52);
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
  const fixo = el.closest('.topo, .aviso, .barra');      // cabeçalho e barra do celular sempre contam como visíveis
  if (r.width < 8 || r.height < 8 || (!fixo && r.bottom < topoTela() + 4) || r.bottom < 0 || r.top > innerHeight - 4 || r.right < 0 || r.left > innerWidth) return null;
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
  const el = alvo.el, clicou = () => gesto('comemorar', 1900, 'Isso aí! Boa!');
  el.addEventListener('click', clicou, { once: true });
  setTimeout(() => el.removeEventListener('click', clicou), 15000);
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
    if (E.escondido) continue;
    if (!mov && E.acao !== 'apontar' && !arrastando && E.papel !== 'moto') {
      const c = cantoPos();
      if (Math.hypot(c.x - E.x, c.y - E.y) > 6) { await mover('pular', c.x, c.y); if (gen !== geracao) return; E.acao = 'parado'; E.face = 0; continue; }
    }
    if (reduz.matches || E.papel || E.naJanela || arrastando) { if (E.papel === 'moto' && !mov && !reduz.matches) await passearDeMoto(gen); continue; }
    const t = agora();
    // no pedido e no checkout ele não aponta nem se esconde (a pessoa está acompanhando/finalizando)
    const rotaCalma = /^(pedido|checkout)$/.test(document.body.dataset.rota || '');
    if (t > proxApontar && apontadas < 4 && t - ultPonteiro > 1500 && !rotaCalma) {
      const lista = alvosParaApontar().filter(a => a.id !== ultimoAlvo);
      proxApontar = t + 90000 + Math.random() * 60000;
      if (lista.length) {
        const a = lista[0]; ultimoAlvo = a.id; apontadas++;
        await apontarPara(a, gen);
        proxGesto = agora() + 12000;
        continue;
      }
    }
    if (!proxEsconde) proxEsconde = t + 70000 + Math.random() * 40000;
    if (t > proxEsconde && esconderijos < 2 && !posLivre && t - ultPonteiro > 2500 && !rotaCalma) {
      proxEsconde = t + 240000 + Math.random() * 120000;
      if (await esconder(gen)) continue;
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
  aoChegar();
  if (estava === 'oculto' && !silencioso) {
    const c = cantoPos(); E.y = c.y + 40;                 // entra pulando de baixo
    await mover('pular', c.x, c.y); E.acao = 'acenar';
    setTimeout(() => { if (E.acao === 'acenar') E.acao = 'parado'; }, 1600);
  }
  vidaCanto();
}
async function voltarCanto() {
  const gen = ++geracao;
  desesconder();
  posLivre = null;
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
  posLivre = null; desesconder();
  dizer('Bora dar uma volta! Rola a página que eu vou junto.');
  cerebroPasseio();
}
function sumir() {
  geracao++;
  desesconder();
  calar(); juntarLetras(); pisar(null); fecharBalao();
  if (mov) { mov.ok(false); mov = null; }
  escada.classList.remove('on');
  caixaEl.classList.remove('on');
  E.modo = 'oculto'; E.naEscada = false; E.apontar = null;
  setTimeout(() => { if (E.modo === 'oculto') caixaEl.hidden = true; }, 250);
}

/* ---------------------------------------------------------------------
   REAÇÕES AO SITE
--------------------------------------------------------------------- */
const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const sorteia = l => l[Math.floor(Math.random() * l.length)];
const jaFalou = new Set();    // a voz de cada frase sai uma vez por visita; depois só o balão
function falarUmaVez(texto) { const voz = !jaFalou.has(texto); jaFalou.add(texto); return dizer(texto, { voz }); }

/* gesto rápido (só quando está no canto e parado) */
function gesto(nome, ms, texto, tentativa = 0) {
  if (E.modo === 'oculto' || arrastando) return;
  if (texto) falarUmaVez(texto);
  // ainda está pulando de volta pro canto: espera terminar (até ~2 s)
  if (mov && E.modo === 'canto' && tentativa < 14) { setTimeout(() => gesto(nome, ms, null, tentativa + 1), 150); return; }
  if (E.modo !== 'canto' || mov || reduz.matches) return;
  E.acao = nome;
  setTimeout(() => { if (E.acao === nome) E.acao = 'parado'; }, ms);
}

/* adicionou ao carrinho: comemora (se estava montando o lanche, comemora quando voltar) */
let comemorarDepois = false;
document.addEventListener('pnc:adicionado', () => {
  if (E.modo === 'oculto') return;
  const frase = sorteia(['Boa escolha!', 'Hmm, esse é dos bons!', 'Já tô esquentando a chapa!', 'Isso vai ficar uma delícia!']);
  if (E.naJanela) { comemorarDepois = frase; return; }
  gesto('comemorar', 1800, frase);
});

/* tema escuro: boceja e põe a touca; tema claro: se espreguiça */
let temaAntes = document.documentElement.dataset.tema;
new MutationObserver(() => {
  const t = document.documentElement.dataset.tema;
  if (t === temaAntes) return;
  temaAntes = t;
  if (E.modo === 'oculto') return;
  if (t === 'escuro') gesto('bocejo', 2000, 'Aaahh... tá ficando escuro, hora da soneca!');
  else gesto('espreguicar', 1800, 'Bom dia! Que soneca boa.');
}).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] });

/* acompanhar o pedido: muda de papel conforme o status */
const PAPEL_STATUS = {
  aguardando_confirmacao: ['espera', 'Opa, seu pedido chegou aqui na loja! Já já a gente confirma!'],
  aguardando_pagamento: ['espera', 'Assim que o pagamento cair, eu já esquento a chapa!'],
  pagamento_aprovado: [null, 'Pagamento aprovado! Bora pra chapa!', 'joinha'],
  confirmado: [null, 'Pedido confirmado! Bora pra chapa!', 'joinha'],
  em_preparo: ['chapa', 'Olha o barulhinho da chapa! Tô preparando seu pedido!'],
  pronto: ['sacola', 'Prontinho! Seu pedido tá saindo quentinho!'],
  aguardando_entregador: ['sacola', 'Tá pronto! O entregador já tá vindo buscar!'],
  saiu_entrega: ['moto', 'Vrum vrum! Saí pra entrega, já tô a caminho!'],
  entregue: [null, 'Chegou! Bom apetite, aproveita!', 'comemorar'],
  cancelado: ['triste', 'Poxa, esse pedido foi cancelado.']
};
let pedidoVisto = '';
document.addEventListener('pnc:pedido', e => {
  const d = e.detail || {};
  const chave = d.id + ':' + d.status;
  if (chave === pedidoVisto) return;
  pedidoVisto = chave;
  const info = PAPEL_STATUS[d.status];
  if (!info || E.modo === 'oculto') return;
  let [papel, texto, g] = info;
  if (d.tipo === 'retirada' && d.status === 'pronto') texto = 'Seu pedido tá prontinho! Pode vir buscar.';
  if (d.tipo === 'retirada' && d.status === 'entregue') texto = 'Retirado! Bom apetite!';
  if (E.modo === 'passeio') voltarCanto();
  E.papel = papel;
  if (g) { E.acao = 'parado'; setTimeout(() => gesto(g, g === 'comemorar' ? 2600 : 1600), 300); }
  let primeiro = '';
  try { primeiro = sessionStorage.getItem('pnc_primeiro_pedido') || ''; } catch (er) { /* */ }
  if (primeiro && primeiro === String(d.id)) {
    try { sessionStorage.removeItem('pnc_primeiro_pedido'); } catch (er) { /* */ }
    confete(); setTimeout(() => gesto('comemorar', 2600), 300);
    texto = 'Seu primeiro pedido! Que festa! ' + texto;
  }
  falarUmaVez(texto);
  if (d.status === 'entregue') pedirNota();
});
function saiuDoPedido() {
  if (document.body.dataset.rota !== 'pedido' && E.papel && E.papel !== 'lanche') {
    E.papel = null; pedidoVisto = '';
    if (E.modo === 'canto' && !mov) { E.acao = 'parado'; E.face = 0; }
  }
}
document.addEventListener('pnc:pagina', () => setTimeout(saiuDoPedido, 50));

/* de motinha: vai e volta na parte de baixo da tela */
let ladoMoto = -1;
async function passearDeMoto(gen) {
  const c = cantoPos();
  const longe = Math.min(320, innerWidth * .45);
  const x = clamp(ladoMoto < 0 ? c.x - longe : c.x, W / 2, innerWidth - W / 2);
  ladoMoto = -ladoMoto;
  E.y = c.y;                                                  // de moto não pula: só encaixa na altura
  await mover('andar', x, c.y, 150);                          // dirige de lado até a ponta
  if (gen !== geracao || E.papel !== 'moto') return;
  E.acao = 'parado'; E.face = 0;                              // para e vira de frente, ainda sentado na moto
  await espera(1800);
}

/* ---------- montar o lanche na janela do produto ---------- */
let formLanche = null, fotoLanche = null;
function lugarNaJanela() {
  const r = fotoLanche && fotoLanche.isConnected ? fotoLanche.getBoundingClientRect() : null;
  if (!r || !r.width) return null;
  return { x: clamp(r.right - W * .38, W / 2, innerWidth - W / 2), y: clamp(r.bottom - 6, H, innerHeight - 6) };
}
const ehLanche = (p, cat) => {
  const c = norm(cat ? cat.nome + ' ' + cat.slug : '');
  if (/bebida|sobremesa|porc|doce|sorvete/.test(c)) return false;
  return /hamb|burg|lanche|sandu|combo/.test(c) || /hamb|burg|x-|cheddar|carne|bacon/.test(norm(p.nome));
};
function camadasDoLanche(p, adds, rems) {
  const txt = norm([p.nome, p.descricao, ...(p.ingredientes || [])].join(' '));
  const n = { carne: /tripl|3 carnes/.test(txt) ? 3 : /dupl|duas carnes|2 carnes|double/.test(txt) ? 2 : 1,
    queijo: /queijo|cheddar|mussarela|prato|cheese/.test(txt) ? 1 : 0, bacon: /bacon/.test(txt) ? 1 : 0,
    ovo: /\bovo\b|egg/.test(txt) ? 1 : 0, cebola: /cebola|onion/.test(txt) ? 1 : 0,
    tomate: /tomate|salada/.test(txt) ? 1 : 0, alface: /alface|salada/.test(txt) ? 1 : 0 };
  if (!n.queijo && !n.bacon && !n.alface && !n.tomate) n.queijo = 1;
  adds.forEach(a => {
    a = norm(a);
    if (/carne|hamb|burg|blend|smash/.test(a)) n.carne = Math.min(4, n.carne + 1);
    else if (/queijo|cheddar|mussarela|cheese/.test(a)) n.queijo = Math.min(3, n.queijo + 1);
    else if (/bacon/.test(a)) n.bacon = Math.min(3, n.bacon + 1);
    else if (/ovo/.test(a)) n.ovo = 1;
    else if (/cebola|onion/.test(a)) n.cebola = Math.min(2, n.cebola + 1);
    else if (/salada/.test(a)) { n.alface = 1; n.tomate = 1; }
    else if (/alface/.test(a)) n.alface = 1;
    else if (/tomate/.test(a)) n.tomate = 1;
  });
  rems.forEach(r => {
    r = norm(r);
    ['queijo', 'bacon', 'ovo', 'cebola', 'tomate', 'alface'].forEach(k => { if (r.includes(k) || (k === 'queijo' && /cheddar|mussarela/.test(r))) n[k] = 0; });
    if (r.includes('salada')) { n.alface = 0; n.tomate = 0; }
  });
  const l = ['paoBaixo'];
  for (let i = 0; i < n.carne; i++) { l.push('carne'); if (i < n.queijo) l.push('queijo'); }
  for (let i = n.carne; i < n.queijo; i++) l.push('queijo');
  for (let i = 0; i < n.bacon; i++) l.push('bacon');
  if (n.ovo) l.push('ovo');
  for (let i = 0; i < n.cebola; i++) l.push('cebola');
  if (n.tomate) l.push('tomate');
  if (n.alface) l.push('alface');
  l.push('paoCima');
  return l;
}
const ALTURA = { paoBaixo: .13, carne: .11, queijo: .035, bacon: .04, ovo: .06, cebola: .035, tomate: .045, alface: .04, paoCima: .26 };
function pecaLanche(tipo) {
  const g = new Group();
  if (tipo === 'paoBaixo') malha(cil(.33, .3, .13, 32), M('#d9984a', { roughness: .8 }), g, 0, .065, 0);
  if (tipo === 'carne') malha(cil(.35, .35, .11, 32), M('#5a3420', { roughness: .85 }), g, 0, .055, 0);
  if (tipo === 'queijo') { const q = malha(caixa(.62, .035, .62, .01), M('#f6c22c', { roughness: .5 }), g, 0, .018, 0); q.rotation.y = Math.PI / 4; }
  if (tipo === 'bacon') [-.1, .1].forEach((z, i) => { const b = malha(caixa(.66, .03, .1, .015), M('#b0463a', { roughness: .7 }), g, 0, .02, z); b.rotation.y = i ? .2 : -.15; });
  if (tipo === 'ovo') { malha(cil(.31, .31, .04, 32), M('#fbfbf5', { roughness: .6 }), g, 0, .02, 0); malha(esfera(.11), M('#f7b31b', { roughness: .4 }), g, .03, .05, .03).scale.set(1, .45, 1); }
  if (tipo === 'cebola') malha(cil(.3, .3, .035, 32), M('#e4d0ea', { roughness: .6 }), g, 0, .018, 0);
  if (tipo === 'tomate') malha(cil(.29, .29, .045, 32), M('#d6402e', { roughness: .45 }), g, 0, .022, 0);
  if (tipo === 'alface') { const a = malha(cil(.38, .36, .04, 14), M('#5bb33b', { roughness: .7 }), g, 0, .02, 0); a.rotation.y = .3; }
  if (tipo === 'paoCima') {
    malha(new SphereGeometry(.34, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), M('#e0a050', { roughness: .7 }), g).scale.set(1, .72, 1);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .12 + (i % 3) * .06; malha(esfera(.022, 8, 6), M('#fff6dc'), g, Math.cos(a) * r, .2 - r * .25, Math.sin(a) * r).scale.set(1.4, .6, 1); }
  }
  return g;
}
let pecas = [];   // { tipo, g, y, alvo, sai }
function atualizarLanche(lista, devagar) {
  const sobra = pecas.slice(), novas = [];
  lista.forEach(tipo => {
    const i = sobra.findIndex(p => p.tipo === tipo && !p.sai);
    if (i >= 0) novas.push(sobra.splice(i, 1)[0]);
    else { const g = pecaLanche(tipo); U.lanche.add(g); novas.push({ tipo, g, y: 1.4 + novas.length * .05, alvo: 0, atraso: devagar ? novas.length * .22 : 0 }); }
  });
  sobra.forEach(p => { p.sai = true; });
  let y = 0;
  novas.forEach(p => { p.alvo = y; y += ALTURA[p.tipo]; });
  pecas = novas.concat(sobra);
}
function animarLanche(dt) {
  if (!pecas.length) return;
  pecas = pecas.filter(p => {
    if (p.sai) { const s = p.g.scale.x - dt * 5; if (s <= 0) { U.lanche.remove(p.g); return false; } p.g.scale.setScalar(s); p.g.position.x += dt * 1.5; return true; }
    if (p.atraso > 0) { p.atraso -= dt; p.g.visible = false; return true; }
    p.g.visible = true;
    p.vy = (p.vy || 0) - 9 * dt;                       // cai com gravidade e quica um pouquinho
    p.y += p.vy * dt;
    if (p.y < p.alvo) { p.y = p.alvo; p.vy = Math.abs(p.vy) > .6 ? -p.vy * .3 : 0; }
    if (p.y > p.alvo + 1.6) p.y = p.alvo + 1.6;
    p.g.position.y = p.y;
    return true;
  });
}
function lerFormLanche(p) {
  const adds = formLanche ? [...formLanche.querySelectorAll('[name=add]:checked')].map(i => (i.closest('label') || i).textContent) : [];
  const rems = formLanche ? [...formLanche.querySelectorAll('[name=rem]:checked')].map(i => i.value) : [];
  return camadasDoLanche(p, adds, rems);
}
let produtoLanche = null;
const quandoMudaForm = e => {
  if (!produtoLanche || !e.target.matches('[name=add], [name=rem]')) return;
  atualizarLanche(lerFormLanche(produtoLanche));
  if (e.target.checked) {
    const nome = norm(e.target.name === 'rem' ? e.target.value : (e.target.closest('label') || e.target).textContent);
    const frase = e.target.name === 'rem' ? `Tirei ${e.target.value.toLowerCase()}!` : /bacon/.test(nome) ? 'Mais bacon? Ótima ideia!' : /queijo|cheddar/.test(nome) ? 'Queijo extra, derretendo!' : /carne|hamb|burg/.test(nome) ? 'Mais uma carne na chapa!' : 'Coloquei pra você!';
    dizer(frase, { voz: false, min: 1600 });
  }
};
document.addEventListener('pnc:produto-aberto', e => {
  if (E.modo === 'oculto' || rotaDeEquipe()) return;
  const d = e.detail || {};
  desesconder();
  if (E.modo === 'passeio') { geracao++; escada.classList.remove('on'); juntarLetras(); pisar(null); E.naEscada = false; E.modo = 'canto'; vidaCanto(); }
  fotoLanche = d.caixa && d.caixa.querySelector('.prod-foto');
  formLanche = d.caixa && d.caixa.querySelector('#formProduto');
  E.naJanela = true; posLivreAntes = posLivre;
  caixaEl.classList.add('na-janela');
  fecharBalao();
  if (d.produto && ehLanche(d.produto, d.categoria) && gl) {
    produtoLanche = d.produto;
    E.papel = 'lanche';
    pecas.forEach(p => U.lanche.remove(p.g)); pecas = [];
    setTimeout(() => { if (produtoLanche === d.produto) atualizarLanche(lerFormLanche(d.produto), true); }, 450);
    if (formLanche) formLanche.addEventListener('change', quandoMudaForm);
    falarUmaVez('Deixa que eu monto esse pra você!');
  } else {
    produtoLanche = null;
    setTimeout(() => gesto('joinha', 1600, 'Hmm, boa pedida!'), 500);
  }
});
let posLivreAntes = null;
document.addEventListener('pnc:janela-fechada', () => {
  if (!E.naJanela) return;
  E.naJanela = false; produtoLanche = null; fotoLanche = null;
  if (formLanche) formLanche.removeEventListener('change', quandoMudaForm);
  formLanche = null;
  if (E.papel === 'lanche') E.papel = null;
  pecas.forEach(p => { p.sai = true; });
  caixaEl.classList.remove('na-janela');
  posLivre = posLivreAntes;
  if (comemorarDepois) { const f = comemorarDepois; comemorarDepois = false; setTimeout(() => gesto('comemorar', 1800, f), 700); }
});

/* ---------------------------------------------------------------------
   ROUPA ESPECIAL: só quando a pessoa escolhe (configurações do Chapinha ou
   "Chapinha, modo Natal"). '' = chapeiro, 'natal' = gorro de Papai Noel,
   'festa' = chapéu de festa, 'brasil' = camisa amarela e verde.
--------------------------------------------------------------------- */
let roupaAtual = '';
try { roupaAtual = localStorage.getItem('pnc_c3_roupa') || ''; } catch (e) { /* sem armazenamento */ }
document.addEventListener('chapinha:roupa', e => {
  roupaAtual = e.detail || '';
  if (E.modo === 'canto' && roupaAtual) gesto(roupaAtual === 'natal' ? 'acenar' : 'comemorar', 1800);
});
const dataEspecial = () => roupaAtual;

/* ---------------------------------------------------------------------
   CHUVA: previsão do tempo da cidade da loja (Open-Meteo, grátis, sem chave)
   Não pede a localização de ninguém: usa a cidade abaixo.
--------------------------------------------------------------------- */
const CIDADE_LOJA = { nome: 'Florianópolis', lat: -27.5954, lon: -48.548 };
async function verChuva() {
  try {
    const guardado = JSON.parse(sessionStorage.getItem('pnc_c3_chuva') || 'null');
    if (guardado && Date.now() - guardado.t < 30 * 60000) return guardado.chuva;
  } catch (e) { /* sem armazenamento */ }
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${CIDADE_LOJA.lat}&longitude=${CIDADE_LOJA.lon}&current=precipitation,weather_code&timezone=auto`, { signal: AbortSignal.timeout(6000) });
    const j = await r.json();
    const c = j && j.current ? Number(j.current.weather_code) : 0;
    const chuva = (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95 || Number(j.current && j.current.precipitation) > .2;
    try { sessionStorage.setItem('pnc_c3_chuva', JSON.stringify({ t: Date.now(), chuva })); } catch (e) { /* sem armazenamento */ }
    return chuva;
  } catch (e) { return false; }
}

/* ---------------------------------------------------------------------
   CHEGADA: data especial, chuva e carrinho esperando (uma vez por visita)
--------------------------------------------------------------------- */
let chegou = false;
async function aoChegar() {
  if (chegou) return; chegou = true;
  const ultima = Number(localStorage.getItem('pnc_c3_visita') || 0);
  const marcar = () => { try { localStorage.setItem('pnc_c3_visita', String(Date.now())); } catch (e) { /* sem armazenamento */ } };
  addEventListener('pagehide', marcar);
  document.addEventListener('visibilitychange', () => { if (document.hidden) marcar(); });
  E.chuva = await verChuva();
  await espera(2500);
  if (E.modo !== 'canto') return;
  const hoje = new Date().toDateString();
  const jaHoje = localStorage.getItem('pnc_c3_saudou') === hoje;
  if (!jaHoje && E.chuva) { try { localStorage.setItem('pnc_c3_saudou', hoje); } catch (e) { /* */ } gesto('joinha', 1500, 'Dia de chuva pede hambúrguer em casa!'); await espera(4200); }
  // carrinho esperando: tem item e a última visita foi há mais de 20 minutos
  const qtd = PNC.carrinho && PNC.carrinho.itens ? PNC.carrinho.itens().length : 0;
  if (qtd && ultima && Date.now() - ultima > 20 * 60000 && E.modo === 'canto' && !E.papel) {
    const sacola = [...document.querySelectorAll('a[href="#carrinho"]')].find(vis);
    if (sacola) { ultimoAlvo = 'carrinho'; apontadas++; await apontarPara({ id: 'carrinho', el: sacola, texto: 'Seu lanche ainda tá te esperando! Clica aqui.' }, geracao); }
    else falarUmaVez('Seu lanche ainda tá te esperando no carrinho!');
  }
}

/* ---------------------------------------------------------------------
   ESCONDE-ESCONDE: ele some do canto e fica atrás de um card, só com a
   pontinha do chapéu aparecendo. Quem clicar nele ganha um elogio (e um
   cupom, se PNC.chap3d.cupomEsconde tiver um código).
--------------------------------------------------------------------- */
let proxEsconde = 0, esconderijos = 0, timerEsconde = 0;
function desesconder() {
  if (!E.escondido) return;
  E.escondido = null; clearTimeout(timerEsconde);
  caixaEl.classList.remove('escondido'); caixaEl.style.clipPath = '';
  botao.setAttribute('aria-label', 'Chapinha. Toque para ver o que ele faz');
}
const PEEK = .27;                                           // quanto aparece (fração da altura): só o chapéu
function cardParaEsconder() {
  const topo = topoTela() + 70;
  const cards = [...document.querySelectorAll('.pc, .cat')].filter(el => {
    if (el.closest('.janela, .chp, .menu-cel, .opc')) return false;
    const r = el.getBoundingClientRect();
    return r.width > W * 1.1 && r.top > topo + H * PEEK && r.top < innerHeight - 140 && r.left > 4 && r.right < innerWidth - 40;
  });
  return cards.length ? cards[Math.floor(Math.random() * cards.length)] : null;
}
async function esconder(gen) {
  const el = cardParaEsconder();
  if (!el) return false;
  esconderijos++;
  caixaEl.classList.add('some');                            // some do canto sem ninguém ver
  await espera(260);
  if (gen !== geracao || E.modo !== 'canto') { caixaEl.classList.remove('some'); return false; }
  const r = el.getBoundingClientRect();
  E.escondido = { el, x: r.left + r.width * (.25 + Math.random() * .5), sobe: 0 };
  E.acao = 'parado'; E.face = 0; E.olhar.x = 0; E.olhar.y = 0;
  caixaEl.classList.add('escondido');
  caixaEl.classList.remove('some');
  botao.setAttribute('aria-label', 'Achou o Chapinha! Toque nele');
  clearTimeout(timerEsconde);
  timerEsconde = setTimeout(() => sairDoEsconderijo(false), 25000);
  return true;
}
function posEsconderijo(dt) {
  const z = E.escondido;
  if (!z.el.isConnected) return sairDoEsconderijo(false);
  const r = z.el.getBoundingClientRect();
  if (r.bottom < topoTela() || r.top > innerHeight) return sairDoEsconderijo(false);
  z.sobe = Math.min(1, z.sobe + dt * 1.2);                 // vai subindo devagar até aparecer o chapéu
  E.x = z.x;
  E.y = r.top + H * PE - H * PEEK * z.sobe;
  // corta tudo que está abaixo da borda de cima do card
  const corte = Math.max(0, (E.y - H * PE + H) - r.top);
  caixaEl.style.clipPath = `inset(0 0 ${Math.round(corte)}px 0)`;
  if (gl) { E.olhar.x = .5 * Math.sin(E.t * 1.3); E.olhar.y = -.2; }
}
async function sairDoEsconderijo(achou) {
  if (!E.escondido) return;
  clearTimeout(timerEsconde);
  const el = E.escondido.el;
  E.escondido = null;
  caixaEl.classList.remove('escondido');
  caixaEl.style.clipPath = '';
  botao.setAttribute('aria-label', 'Chapinha. Toque para ver o que ele faz');
  const gen = ++geracao;
  if (achou && el.isConnected) {
    const r = el.getBoundingClientRect();
    await mover('pular', E.x, r.top);
    if (gen !== geracao) return;
    E.acao = 'comemorar';
    const cupom = PNC.chap3d && PNC.chap3d.cupomEsconde;
    dizer(cupom ? `Achou! Você tem olho de águia! Ganhou o cupom ${cupom}.` : sorteia(['Achou! Você tem olho de águia!', 'Opa, me pegou! Você é bom nisso!', 'Ahh, achou! Ninguém me engana assim não!']), { min: 3200 });
    await espera(2600);
    if (gen !== geracao) return;
  } else {
    dizer('Ninguém me achou... voltei!', { voz: false, min: 1800 });
  }
  E.acao = 'parado';
  const c = cantoPos();
  await mover('pular', c.x, c.y);
  if (gen !== geracao) return;
  E.acao = 'parado'; E.face = 0;
  vidaCanto();
}

/* ---------------------------------------------------------------------
   CONFETE (primeiro pedido)
--------------------------------------------------------------------- */
function confete() {
  if (reduz.matches) return;
  const cv = document.createElement('canvas');
  cv.className = 'c3-confete'; cv.setAttribute('aria-hidden', 'true');
  cv.width = innerWidth; cv.height = innerHeight;
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const cores = ['#F5B800', '#D7261E', '#3bb4e6', '#7ad35a', '#e63c8c', '#ffffff'];
  const ps = Array.from({ length: 160 }, () => ({ x: innerWidth * Math.random(), y: -20 - innerHeight * .6 * Math.random(), vx: (Math.random() - .5) * 120, vy: 120 + Math.random() * 220, r: Math.random() * 6, vr: (Math.random() - .5) * 10, w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, c: cores[Math.floor(Math.random() * cores.length)] }));
  let ant = performance.now(); const fim = ant + 3800;
  (function q(ts) {
    const dt = Math.min(.05, (ts - ant) / 1000); ant = ts;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ps.forEach(p => { p.vy += 120 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 1.7))); ctx.restore(); });
    if (ts < fim) requestAnimationFrame(q); else cv.remove();
  })(ant);
}

/* ---------------------------------------------------------------------
   AVALIAÇÃO: depois da entrega ele pede a nota e reage às estrelas
--------------------------------------------------------------------- */
async function pedirNota() {
  await espera(3200);
  const form = document.getElementById('formAval');
  if (!form || E.modo !== 'canto' || E.papel) return;
  const alvo = form.querySelector('.estrelas-in') || form;
  if (!vis(alvo)) { falarUmaVez('Que tal dar uma nota pro seu pedido? É rapidinho!'); return; }
  await apontarPara({ id: 'nota', el: alvo, texto: 'Que tal dar uma nota pro seu pedido? É rapidinho!' }, geracao);
}
document.addEventListener('change', e => {
  if (!e.target.matches('#formAval input[name="nota"]') || E.modo === 'oculto') return;
  const v = Number(e.target.value);
  if (v >= 4) gesto('comemorar', 2000, v === 5 ? 'Cinco estrelas! Valeu demais, fico muito feliz!' : 'Valeu! Que bom que você curtiu!');
  else if (v === 3) gesto('joinha', 1600, 'Valeu! Vamos caprichar ainda mais.');
  else gesto('triste', 2400, 'Poxa... desculpa. Vamos fazer melhor da próxima vez.');
});

/* ---------- cliques nele e arrastar ---------- */
let posLivre = null;          // onde ele ficou depois de ser arrastado
let arrastando = false, arrastou = false, inicioToque = null, cliques = [], timerBalao = 0;
botao.addEventListener('pointerdown', e => {
  if (e.button !== 0 || E.modo === 'oculto') return;
  inicioToque = { x: e.clientX, y: e.clientY, id: e.pointerId };
});
addEventListener('pointermove', e => {
  if (!inicioToque || e.pointerId !== inicioToque.id) return;
  if (!arrastando) {
    if (Math.hypot(e.clientX - inicioToque.x, e.clientY - inicioToque.y) < 9 || E.naJanela || E.escondido) return;
    arrastando = true; arrastou = true;
    try { botao.setPointerCapture(e.pointerId); } catch (er) { /* sem captura */ }
    fecharBalao(); calar();
    if (mov) { mov.ok(false); mov = null; }
    if (E.modo === 'passeio') { geracao++; escada.classList.remove('on'); juntarLetras(); pisar(null); E.naEscada = false; E.modo = 'canto'; }
    geracao++;
    E.acao = 'pendurado'; E.face = 0; E.apontar = null;
    caixaEl.classList.add('arrastando');
  }
  const nx = clamp(e.clientX, W * .3, innerWidth - W * .3);
  const dt = Math.max(.008, (e.timeStamp - (inicioToque.ts || e.timeStamp - 16)) / 1000);
  E.vx = lerp(E.vx, (nx - E.x) / dt, .3);
  inicioToque.ts = e.timeStamp;
  E.x = nx;
  E.y = clamp(e.clientY + H * (PE - .14), H * .6, innerHeight + H * .3);   // segura ele pelo chapéu
}, { passive: true });
async function soltar() {
  arrastando = false; inicioToque = null;
  caixaEl.classList.remove('arrastando');
  // procura onde cair: o topo de um card/título embaixo dele, ou o chão da tela
  const base = (() => { const p = posLivre; posLivre = null; const c = cantoPos(); posLivre = p; return c.y; })();
  let chao = base, preso = false;
  document.querySelectorAll(ALVOS + ', .subir-topo.on').forEach(el => {
    if (el.closest('.topo, .barra, .chp, .c3, .menu-cel, .janela, .opc')) return;
    const r = limiteDoElemento(el);
    if (r.width < 40 || E.x < r.left + 8 || E.x > r.right - 8) return;
    if (r.top >= E.y - 4 && r.top < chao && r.top > topoTela() + 30) { chao = r.top; preso = !el.classList.contains('subir-topo'); }
  });
  const gen = ++geracao;
  E.acao = 'cair';
  await new Promise(ok => { mov = { tipo: 'cair', vy: 0, chao, ok }; rodar(); });
  if (gen !== geracao) return;
  posLivre = { x: E.x, y: E.y, preso, sy: scrollY };
  E.acao = 'parado'; E.face = 0;
  gesto('joinha', 900);
  dizer(sorteia(['Ufa! Cheguei inteiro.', 'Opa! Aterrissagem perfeita.', 'Eita! Aqui tá bom também.']), { voz: false, min: 1800 });
  vidaCanto();
}
addEventListener('pointerup', e => { if (inicioToque && e.pointerId === inicioToque.id) { if (arrastando) soltar(); else inicioToque = null; } });
addEventListener('pointercancel', () => { if (arrastando) soltar(); inicioToque = null; });
addEventListener('scroll', () => {
  if (!posLivre || !posLivre.preso || E.modo !== 'canto' || arrastando) return;
  const dy = scrollY - (posLivre.sy == null ? scrollY : posLivre.sy);
  posLivre.sy = scrollY;
  posLivre.y -= dy;
  if (!mov) E.y = posLivre.y;
  if (posLivre.y < topoTela() || posLivre.y > innerHeight + H) posLivre = null;   // sumiu da tela: volta pro canto
}, { passive: true });

/* ---------------------------------------------------------------------
   BALÃOZINHO (tocar no Chapinha)
--------------------------------------------------------------------- */
function abrirBalao() {
  balao.hidden = false;
  botao.setAttribute('aria-expanded', 'true');
  balao.querySelector('[data-c3="passeio"]').innerHTML = E.modo === 'passeio' || posLivre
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
botao.addEventListener('click', () => {
  ultimaMexida = agora();
  if (arrastou) { arrastou = false; return; }           // foi arrastar, não clicar
  if (E.escondido) { sairDoEsconderijo(true); return; }   // achou ele!
  const t = agora();
  cliques = cliques.filter(c => t - c < 1300).concat(t);
  clearTimeout(timerBalao);
  if (cliques.length >= 4) {                             // cutucou demais: fica tonto
    cliques = []; fecharBalao();
    if (E.modo === 'canto' && !mov && !E.naJanela) gesto('tonto', 2300, 'Ei, para! Tô ficando tonto!');
    return;
  }
  if (!balao.hidden) { fecharBalao(); return; }
  timerBalao = setTimeout(abrirBalao, 260);          // espera um pouquinho: podem vir mais cliques
});
balao.addEventListener('click', e => {
  const b = e.target.closest('[data-c3]'); if (!b) return;
  const a = b.dataset.c3;
  fecharBalao();
  if (a === 'ouvir' && PNC.chapinha) PNC.chapinha.ouvir();
  if (a === 'conversar' && PNC.chapinha) PNC.chapinha.abrir();
  if (a === 'passeio') { if (E.modo === 'passeio' || posLivre) { posLivre = null; voltarCanto(); } else passeio(); }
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
  esconderAgora: () => esconder(geracao),
  apontarAgora: () => { const l = alvosParaApontar(); if (l.length && E.modo === 'canto') apontarPara(l[0], geracao); return l.map(a => a.id); },
  estado: () => ({ modo: E.modo, acao: E.acao, x: Math.round(E.x), y: Math.round(E.y), naEscada: E.naEscada, temGL: !!gl, chuva: E.chuva, escondido: !!E.escondido })
};
