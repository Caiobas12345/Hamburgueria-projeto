/* =====================================================================
   Início: escolhe a qualidade dos gráficos, monta o restaurante e mostra
   a abertura. Sem WebGL (ou sem internet para o Three.js), abre o modo texto.
===================================================================== */
(function (P) {
  const $ = id => document.getElementById(id);

  function qualidadeInicial() {
    const url = new URLSearchParams(location.search).get('qualidade');
    if (url === 'leve' || url === 'alta') return url;
    try { const s = localStorage.getItem('pnc3d_qualidade'); if (s) return s; } catch (e) { }
    const fraco = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.hardwareConcurrency || 8) <= 4;
    return fraco ? 'leve' : 'alta';
  }

  function sumirCarregando() {
    const c = $('carregando');
    c.style.opacity = '0';
    setTimeout(() => { c.hidden = true; }, 650);
  }

  function falhou(msg) {
    sumirCarregando();
    P.ui.texto(msg, true);
  }

  /* se as bibliotecas do CDN não chegarem, avisa e oferece o modo texto */
  const vigia = setTimeout(() => {
    if (P.iniciado) return;
    $('carregandoMsg').textContent = 'O 3D está demorando para carregar. Verifique a internet ou continue em modo texto.';
    if (!document.getElementById('btnTextoCarregando')) {
      const b = document.createElement('button');
      b.className = 'btn linha';
      b.id = 'btnTextoCarregando';
      b.type = 'button';
      b.textContent = 'Ver em modo texto';
      b.style.marginTop = '14px';
      b.onclick = () => falhou('Modo texto: o 3D não carregou neste aparelho.');
      $('carregando').appendChild(b);
    }
  }, 15000);

  P.iniciar = function () {
    if (P.iniciado) return;
    P.iniciado = true;
    clearTimeout(vigia);
    P.ui.ligar();
    if (typeof gsap === 'undefined') { falhou('As animações não carregaram (sem internet?). Esta é a versão em texto.'); return; }
    const W = P.world;
    if (!W.webglDisponivel()) { falhou('Este aparelho não tem suporte a gráficos 3D (WebGL). Esta é a versão em texto, com o mesmo conteúdo.'); return; }
    const q = qualidadeInicial();
    $('qualidade').value = q;
    let ok = false;
    try { ok = W.init({ qualidade: q }); } catch (e) { console.error(e); ok = false; }
    if (!ok) { falhou('Não foi possível iniciar o 3D neste aparelho. Esta é a versão em texto, com o mesmo conteúdo.'); return; }

    P.ui.ligar3d();
    W.aoClicarSetor = id => P.ui.focar(id);
    W.aoMudarLocal = nome => { $('local').textContent = nome; };

    sumirCarregando();
    W.rotulos(false);
    W.fachada(1, 0);
    P.cam.passeio();
    $('abertura').hidden = false;
    gsap.timeline()
      .from('#ab1', { opacity: 0, y: 20, duration: 1.1, delay: 0.4 })
      .from('#ab2', { opacity: 0, y: 20, duration: 1.1 }, '+=0.4')
      .from('#ab3', { opacity: 0, y: 14, duration: 0.8 }, '+=0.2')
      .from('#ab4', { opacity: 0, duration: 0.8 }, '<');
  };

  /* modo texto direto pelo endereço: index.html?modo=texto */
  if (new URLSearchParams(location.search).get('modo') === 'texto') {
    document.addEventListener('DOMContentLoaded', () => { P.ui.ligar(); P.iniciado = true; clearTimeout(vigia); falhou('Versão em texto do restaurante digital.'); });
  }
})(window.PNC3D);
