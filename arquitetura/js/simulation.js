/* =====================================================================
   Tocador de cenas (usado pela simulação, pelas regras e pelo documentário)
   e a simulação do pedido do início ao fim (24 etapas).
===================================================================== */
(function (P) {
  /* ---------------------------------------------------------------- tempo do mundo
     Uma só pausa e uma só velocidade para tudo: animações (GSAP), pessoas,
     esteiras de dados e as cenas. Quem quiser saber das mudanças se inscreve. */
  const ouvintes = [];
  P.tempo = {
    pausado: false, escala: 1, automatico: true,
    pausar() { this.pausado = true; gsap.globalTimeline.pause(); avisar(); },
    continuar() { this.pausado = false; gsap.globalTimeline.resume(); avisar(); },
    alternar() { this.pausado ? this.continuar() : this.pausar(); },
    velocidade(v) { this.escala = v; gsap.globalTimeline.timeScale(v); avisar(); },
    auto(v) { this.automatico = v; avisar(); },
    ouvir(fn) { ouvintes.push(fn); }
  };
  function avisar() { ouvintes.forEach(fn => fn(P.tempo)); }

  /* ---------------------------------------------------------------- tocador */
  P.Tocador = function (cenas, op) {
    op = op || {};
    let i = -1, espera = null;
    const agendar = () => {
      if (espera) espera.kill();
      espera = null;
      if (!P.tempo.automatico || i < 0) return;      // passo a passo: só avança quando mandarem
      espera = gsap.delayedCall(cenas[i].dur, () => {
        if (i + 1 < cenas.length) self.ir(i + 1);
        else op.aoFim && op.aoFim();
      });
    };
    const self = {
      get indice() { return i; },
      get total() { return cenas.length; },
      get pausado() { return P.tempo.pausado; },
      ir(n) {
        if (n < 0 || n >= cenas.length) return;
        if (P.tempo.pausado) P.tempo.continuar();
        i = n;
        cenas[i].entrar(i);
        op.aoMudar && op.aoMudar(i, cenas[i]);
        agendar();
      },
      reagendar: agendar,
      iniciar() { self.ir(0); },
      prox() { if (i + 1 < cenas.length) self.ir(i + 1); else op.aoFim && op.aoFim(); },
      ant() { self.ir(Math.max(0, i - 1)); },
      pausar() { P.tempo.pausar(); },
      continuar() { P.tempo.continuar(); },
      alternar() { P.tempo.alternar(); },
      parar() { if (espera) espera.kill(); espera = null; i = -1; }
    };
    return self;
  };
  P.velocidade = v => P.tempo.velocidade(v);

  /* ---------------------------------------------------------------- simulação */
  const S = (P.sim = {});
  const $ = id => document.getElementById(id);
  let tocador = null;

  /* tempo de cada etapa: o suficiente para ver a animação e ler o texto */
  const duracao = e => Math.min(8, Math.max(5, 3 + (e.t.length + e.x.length) * 0.022));

  S.cenas = function (aoEntrar) {
    const W = P.world;
    return P.ETAPAS.map((e, n) => ({
      dur: duracao(e),
      entrar() {
        W.estado(n);
        W.destacar(e.d);
        P.cam.focar(e.d, 1.5);
        W.comanda.mostrar(true);
        if (n === 0) W.comanda.por('salao');
        else W.comanda.irPara(e.d, 1.4);
        W.comanda.etiqueta(e.tag || '', e.st === 'entregue' ? 'verde' : '');
        if (S.efeito) S.efeito.kill();
        S.efeito = gsap.delayedCall(0.9, () => W.fx[e.fx] && W.fx[e.fx]());
        S.mostrarEtapa(n);
        aoEntrar && aoEntrar(n, e);
      }
    }));
  };

  S.mostrarEtapa = function (n) {
    const e = P.ETAPAS[n];
    $('simNum').textContent = `${n + 1} / ${P.ETAPAS.length}`;
    $('simComp').textContent = e.comp;
    $('simTit').textContent = e.t;
    $('simTxt').textContent = e.x;
    document.querySelectorAll('#simLinha button').forEach((b, k) => { b.classList.toggle('feito', k < n); b.classList.toggle('agora', k === n); });
    const st = $('cmStatus');
    const novo = P.STATUS[e.st] || e.st;
    if (st.textContent !== novo) {
      st.textContent = novo;
      st.classList.remove('pisca');
      void st.offsetWidth;
      st.classList.add('pisca');
    }
  };

  S.iniciar = function () {
    S.parar(true);
    $('sim').hidden = false;
    $('comanda').hidden = false;
    $('simPausa').textContent = 'Pausar';
    tocador = P.Tocador(S.cenas(), {
      aoFim: () => {
        $('simTit').textContent = 'Pedido entregue!';
        $('simTxt').textContent = 'Você viu o pedido atravessar o restaurante: site, Auth, funções, banco, Realtime, painéis, entregador e mapa. Toque em "Anterior" para rever uma etapa ou em "Encerrar" para explorar.';
        $('simPausa').textContent = 'Repetir';
        tocador.repetir = true;
      }
    });
    tocador.iniciar();
  };
  S.alternar = function () {
    if (!tocador) return;
    if (tocador.repetir) { S.iniciar(); return; }
    tocador.alternar();
  };
  S.prox = () => tocador && tocador.prox();
  S.ir = n => tocador && tocador.ir(n);
  S.reagendar = () => tocador && tocador.reagendar();
  /* linha do tempo: um botão por etapa, para pular direto */
  S.montarLinha = function () {
    const box = $('simLinha');
    P.ETAPAS.forEach((e, n) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.title = `${n + 1}. ${e.t}`;
      b.setAttribute('aria-label', `Etapa ${n + 1}: ${e.t}`);
      b.addEventListener('click', () => S.ir(n));
      box.appendChild(b);
    });
  };
  S.ant = () => tocador && tocador.ant();
  S.ativo = () => !!tocador;
  S.parar = function (silencioso) {
    if (tocador) tocador.parar();
    tocador = null;
    $('sim').hidden = true;
    $('comanda').hidden = true;
    if (!silencioso && P.world) { P.world.limpar(); P.world.destacar(null); }
  };
})(window.PNC3D);
