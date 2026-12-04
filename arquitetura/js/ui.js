/* =====================================================================
   Interface: modos (abertura, explorar, simulação, regras, documentário,
   texto), caminhar, voo, pausa geral, clima, menu, painel de explicação,
   atalhos de teclado e passador de slides.
===================================================================== */
(function (P) {
  const U = (P.ui = {});
  const $ = id => document.getElementById(id);
  let modo = 'inicio';

  /* ---------------------------------------------------------------- modos */
  U.modo = function (novo) {
    const W = P.world;
    if (P.andar && P.andar.ativo && novo !== 'explorar') P.andar.sair();
    pararVoo();
    if (modo === 'sim' && novo !== 'sim') P.sim.parar();
    if (modo === 'regras' && novo !== 'regras') P.regras.parar();
    if (modo === 'doc' && novo !== 'doc') P.doc.parar();
    modo = novo;
    document.body.dataset.modo = novo;
    $('abertura').hidden = true;
    $('topo').hidden = novo === 'doc' || novo === 'texto';
    if (novo !== 'explorar') $('dicaToque').hidden = true;
    U.fecharInfo();
    U.menu(false);
    P.cam.livre = novo === 'explorar';
    if (W) W.controls.enabled = P.cam.livre;
    if (novo === 'explorar') {
      if (!$('dicaToque').dataset.visto) {
        $('dicaToque').dataset.visto = '1';
        $('dicaToque').hidden = false;
        $('dicaToque').style.opacity = '1';
        setTimeout(() => { $('dicaToque').style.opacity = '0'; }, 9000);
        setTimeout(() => { $('dicaToque').hidden = true; }, 9800);
      }
      if (window.innerWidth > 860) U.menu(true);
      P.cam.geral(1.6);
      W.destacar(null);
    }
    if (novo === 'sim') P.sim.iniciar();
    if (novo === 'regras') P.regras.iniciar();
    if (novo === 'doc') P.doc.iniciar();
  };
  U.modoAtual = () => modo;

  /* ---------------------------------------------------------------- setores */
  U.focar = function (id) {
    if (modo === 'inicio' || modo === 'doc' || modo === 'texto') return;
    if (modo === 'sim' || modo === 'regras') { U.abrirInfo(id); return; }
    pararVoo();
    P.som.clique();
    if (P.andar.ativo) { P.andar.irPara(id); U.abrirInfo(id); return; }
    P.world.destacar(id);
    P.cam.focar(id);
    U.abrirInfo(id);
    $('local').textContent = P.dept(id).nome;
    if (window.innerWidth <= 860) U.menu(false);
  };

  /* próximo/anterior setor na ordem do tour (passador de slides no modo explorar) */
  let tourIdx = -1;
  U.tour = function (passo) {
    tourIdx = (tourIdx + passo + P.ORDEM_TOUR.length) % P.ORDEM_TOUR.length;
    U.focar(P.ORDEM_TOUR[tourIdx]);
  };

  U.abrirInfo = function (id) {
    const d = P.dept(id);
    if (!d) return;
    $('infoTech').textContent = d.tech;
    $('infoNome').textContent = d.nome;
    $('infoOque').textContent = d.oque;
    $('infoItens').innerHTML = '';
    d.itens.forEach(t => { const li = document.createElement('li'); li.textContent = t; $('infoItens').appendChild(li); });
    $('infoAnalogia').textContent = d.analogia;
    $('infoFrase').textContent = d.frase;
    $('info').hidden = false;
    $('info').scrollTop = 0;
    document.querySelectorAll('#menuLista button').forEach(b => b.classList.toggle('on', b.dataset.setor === id));
    gsap.fromTo('#info', { opacity: 0, x: 20 }, { opacity: 1, x: 0, duration: 0.4 });
  };
  U.fecharInfo = function () {
    $('info').hidden = true;
    document.querySelectorAll('#menuLista button').forEach(b => b.classList.remove('on'));
  };

  U.menu = function (abrir) {
    $('menu').hidden = !abrir;
    $('btnMenu').setAttribute('aria-expanded', abrir ? 'true' : 'false');
  };

  function montarMenu() {
    const ul = $('menuLista');
    const hex = c => '#' + c.toString(16).padStart(6, '0');
    P.DEPTS.forEach((d, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.setor = d.id;
      b.title = d.tech;
      b.innerHTML = `<i style="background:${hex(d.cor)}"></i><span></span><kbd></kbd>`;
      b.querySelector('span').textContent = d.nome;
      b.querySelector('kbd').textContent = i < 10 ? String((i + 1) % 10) : '';
      b.addEventListener('click', () => U.focar(d.id));
      li.appendChild(b);
      ul.appendChild(li);
    });
  }

  /* ---------------------------------------------------------------- voo, tempo e clima */
  function pararVoo() {
    if (!$('btnVoo') || $('btnVoo').getAttribute('aria-pressed') !== 'true') return;
    P.cam.parar();
    $('btnVoo').setAttribute('aria-pressed', 'false');
    $('btnVoo').textContent = 'Voo pelo restaurante';
    P.world.controls.enabled = P.cam.livre;
  }
  function voo() {
    if ($('btnVoo').getAttribute('aria-pressed') === 'true') { pararVoo(); return; }
    if (modo !== 'explorar') U.modo('explorar');
    if (P.andar.ativo) P.andar.sair();
    U.fecharInfo();
    P.world.destacar(null);
    P.world.fachada(1, 0.2);
    gsap.delayedCall(2.5, () => P.world.fachada(0, 1.4));
    $('btnVoo').setAttribute('aria-pressed', 'true');
    $('btnVoo').textContent = 'Parar voo';
    P.cam.voo(() => pararVoo());
  }

  function atualizarTempo(t) {
    $('btnPausaGeral').textContent = t.pausado ? 'Continuar' : 'Pausar tudo';
    $('btnPausaGeral').setAttribute('aria-pressed', t.pausado ? 'true' : 'false');
    $('avisoPausa').hidden = !t.pausado;
    if (!$('sim').hidden && $('simPausa').textContent !== 'Repetir') $('simPausa').textContent = t.pausado ? 'Continuar' : 'Pausar';
    if (!$('doc').hidden && $('docPausa').textContent !== 'Repetir') $('docPausa').textContent = t.pausado ? 'Continuar' : 'Pausar';
    $('velGeral').value = String(t.escala);
    $('docVel').value = String(t.escala);
    $('chkAuto').checked = t.automatico;
  }

  function clima() {
    const dia = P.ambiente.alternar();
    $('btnClima').textContent = dia ? 'Noite' : 'Dia';
    P.som.clique();
  }

  function telaCheia() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => { });
  }

  /* ---------------------------------------------------------------- modo texto (sem 3D) */
  U.texto = function (aviso, semVolta) {
    $('texto').hidden = false;
    $('textoAviso').textContent = aviso || '';
    $('voltar3d').hidden = !!semVolta;
    if ($('textoCorpo').childElementCount) return;
    const corpo = $('textoCorpo');
    const h2 = t => { const h = document.createElement('h2'); h.textContent = t; corpo.appendChild(h); };
    h2('Os setores do restaurante');
    const cards = document.createElement('div');
    cards.className = 'cards';
    P.DEPTS.forEach(d => {
      const c = document.createElement('article');
      c.className = 'card';
      const add = (tag, txt, cls) => { const e = document.createElement(tag); e.textContent = txt; if (cls) e.className = cls; c.appendChild(e); return e; };
      add('p', d.tech, 'info-tech');
      add('h3', d.nome);
      add('p', d.oque);
      const ul = document.createElement('ul');
      d.itens.forEach(t => { const li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
      c.appendChild(ul);
      add('p', d.frase, 'info-frase');
      cards.appendChild(c);
    });
    corpo.appendChild(cards);
    h2('Um pedido do início ao fim');
    const ol = document.createElement('ol');
    ol.className = 'passos';
    P.ETAPAS.forEach(e => {
      const li = document.createElement('li');
      const b = document.createElement('strong'); b.textContent = e.t + ' ';
      const code = document.createElement('code'); code.textContent = e.comp;
      li.append(b, code, document.createTextNode(' — ' + e.x));
      ol.appendChild(li);
    });
    corpo.appendChild(ol);
    h2('As 3 regras de segurança');
    const ol2 = document.createElement('ol');
    ol2.className = 'passos';
    P.REGRAS.forEach(r => { const li = document.createElement('li'); const b = document.createElement('strong'); b.textContent = r.t + ' '; li.append(b, document.createTextNode(r.x)); ol2.appendChild(li); });
    corpo.appendChild(ol2);
  };

  /* ---------------------------------------------------------------- botões */
  const ACOES = {
    explorar() {
      P.som.clique();
      $('abertura').hidden = true;
      P.cam.abertura(() => U.modo('explorar'));
    },
    documentario() { P.som.clique(); U.modo('doc'); },
    geral() { pararVoo(); if (P.andar.ativo) P.andar.sair(); U.fecharInfo(); P.world.destacar(null); P.cam.geral(); $('local').textContent = 'Visão geral'; },
    andar() { pararVoo(); if (modo !== 'explorar') U.modo('explorar'); P.andar.alternar(); },
    voo,
    simular() { U.modo('sim'); },
    regras() { U.modo('regras'); },
    pausaGeral() { P.tempo.alternar(); },
    fachada() { P.som.clique(); P.world.fachada(P.world.fachadaVisivel ? 0 : 1, 1.2); },
    clima,
    menu() { U.menu($('menu').hidden); },
    som() {
      const on = P.som.alternar();
      $('btnSom').textContent = on ? 'Som: ligado' : 'Som: desligado';
      $('btnSom').setAttribute('aria-pressed', on ? 'true' : 'false');
    },
    mais() {
      const a = $('ajustes');
      a.hidden = !a.hidden;
      $('btnMais').setAttribute('aria-expanded', a.hidden ? 'false' : 'true');
    },
    telaCheia,
    limpo() { document.body.classList.toggle('limpo'); },
    atalhos() { $('atalhos').hidden = !$('atalhos').hidden; },
    reiniciar() { location.reload(); },
    texto() { U.texto('Versão em texto do restaurante digital.'); },
    voltar3d() { $('texto').hidden = true; },
    fecharInfo() { U.fecharInfo(); },
    simAnt() { P.sim.ant(); },
    simProx() { P.sim.prox(); },
    simPausa() { P.sim.alternar(); },
    simParar() { U.modo('explorar'); },
    regraAnt() { P.regras.ant(); },
    regraProx() { P.regras.prox(); },
    regraFechar() { U.modo('explorar'); },
    docAnt() { P.doc.ant(); },
    docProx() { P.doc.prox(); },
    docPausa() { P.doc.alternar(); },
    docReiniciar() { P.doc.iniciar(); },
    docSair() { U.modo('explorar'); }
  };

  /* ---------------------------------------------------------------- teclado e passador de slides */
  function proximo(passo) {
    if (modo === 'sim') passo > 0 ? P.sim.prox() : P.sim.ant();
    else if (modo === 'regras') passo > 0 ? P.regras.prox() : P.regras.ant();
    else if (modo === 'doc') passo > 0 ? P.doc.prox() : P.doc.ant();
    else if (modo === 'explorar' && !P.andar.ativo) U.tour(passo);
  }

  function tecla(e) {
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (modo === 'inicio' || modo === 'texto') return;
    const k = e.key;
    const andando = P.andar.ativo;
    if (k === 'PageDown' || (!andando && k === 'ArrowRight')) { e.preventDefault(); proximo(1); return; }
    if (k === 'PageUp' || (!andando && k === 'ArrowLeft')) { e.preventDefault(); proximo(-1); return; }
    if (k === ' ' && !andando) {
      e.preventDefault();
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      if (modo === 'doc') P.doc.alternar(); else if (modo === 'sim') P.sim.alternar(); else P.tempo.alternar();
      return;
    }
    if (k === 'Escape') {
      if (!$('atalhos').hidden) { $('atalhos').hidden = true; return; }
      if (!$('info').hidden) { U.fecharInfo(); return; }
      if (modo === 'doc' || modo === 'sim' || modo === 'regras') U.modo('explorar');
      return;
    }
    const c = k.toLowerCase();
    if (/^[0-9]$/.test(k)) {
      const i = k === '0' ? 9 : Number(k) - 1;
      if (P.DEPTS[i] && modo === 'explorar') U.focar(P.DEPTS[i].id);
      return;
    }
    if (c === 'p') P.tempo.alternar();
    else if (c === 'n') clima();
    else if (c === 'g') ACOES.fachada();
    else if (c === 'f') telaCheia();
    else if (c === 'h') ACOES.limpo();
    else if (k === '?' || c === 'k') ACOES.atalhos();
    else if (modo === 'explorar' || modo === 'sim' || modo === 'regras') {
      if (c === 'v') ACOES.geral();
      else if (c === 'c') ACOES.andar();
      else if (c === 'b') voo();
      else if (c === 'e' && andando) P.andar.abrirPerto();
    }
  }

  U.ligar = function () {
    montarMenu();
    if (P.sim.montarLinha) P.sim.montarLinha();
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-acao]');
      if (b && ACOES[b.dataset.acao]) ACOES[b.dataset.acao]();
    });
    $('volume').addEventListener('input', e => P.som.volume(e.target.value / 100));
    $('docVel').addEventListener('change', e => P.tempo.velocidade(Number(e.target.value)));
    $('velGeral').addEventListener('change', e => P.tempo.velocidade(Number(e.target.value)));
    $('chkAuto').addEventListener('change', e => { P.tempo.auto(e.target.checked); P.sim.reagendar(); P.doc.reagendar(); });
    $('chkProjetor').addEventListener('change', e => {
      document.body.classList.toggle('projetor', e.target.checked);
      try { localStorage.setItem('pnc3d_projetor', e.target.checked ? '1' : ''); } catch (er) { }
    });
    try { if (localStorage.getItem('pnc3d_projetor')) { $('chkProjetor').checked = true; document.body.classList.add('projetor'); } } catch (er) { }
    $('qualidade').addEventListener('change', e => {
      try { localStorage.setItem('pnc3d_qualidade', e.target.value); } catch (er) { }
      location.reload();
    });
    document.addEventListener('keydown', tecla);
    P.tempo.ouvir(atualizarTempo);
    // os painéis ficam logo abaixo da barra superior, qualquer que seja a altura dela
    const medir = () => { const t = $('topo'); document.documentElement.style.setProperty('--topo-alto', (t.hidden ? 70 : t.offsetHeight) + 'px'); };
    window.addEventListener('resize', medir);
    new MutationObserver(medir).observe($('topo'), { attributes: true, attributeFilter: ['hidden'] });
    medir();
  };

  /* chamado depois que o 3D existe */
  U.ligar3d = function () {
    P.andar.ligar();
    // o botão acompanha a fachada, inclusive quando ela some sozinha (entrar, caminhar, voo, documentário)
    P.world.aoMudarFachada = vis => {
      $('btnFachada').textContent = vis ? 'Tirar fachada' : 'Pôr fachada';
      $('btnFachada').setAttribute('aria-pressed', vis ? 'true' : 'false');
    };
    P.world.aoMudarFachada(!!P.world.fachadaVisivel);
    P.world.aoDuploClique = p => { if (modo === 'explorar' && !P.andar.ativo) { pararVoo(); P.cam.irAte(p); } };
  };
})(window.PNC3D);
