/* =====================================================================
   As 3 regras de segurança, cada uma com uma animação no restaurante.
   Nenhuma chave verdadeira aparece: só os nomes e onde cada uma fica.
===================================================================== */
(function (P) {
  const R = (P.regras = {});
  const $ = id => document.getElementById(id);
  const ENQUADRAR = { 1: ['salao', 'gerencia'], 2: ['gerencia', 'rls', 'banco'], 3: ['banco', 'salao'] };
  let tocador = null;

  R.cenas = function (aoEntrar) {
    const W = P.world;
    return P.REGRAS.map(r => ({
      dur: 9.5,
      entrar() {
        W.limpar();
        W.destacar(r.d);
        P.cam.enquadrar(ENQUADRAR[r.n], 1.6);
        if (R.efeito) R.efeito.kill();
        R.efeito = gsap.delayedCall(1.2, () => W.fx[r.fx]());
        aoEntrar && aoEntrar(r);
      }
    }));
  };

  function mostrar(r) {
    $('regraNum').textContent = `Regra ${r.n} de 3`;
    $('regraTit').textContent = r.t;
    $('regraTxt').textContent = r.x;
    $('regraProx').textContent = r.n === 3 ? 'Concluir' : 'Próxima ›';
  }

  R.iniciar = function () {
    R.parar(true);
    $('regra').hidden = false;
    tocador = P.Tocador(R.cenas(mostrar), { aoFim: () => { $('regraProx').textContent = 'Concluir'; } });
    tocador.iniciar();
  };
  R.prox = function () {
    if (!tocador) return;
    if (tocador.indice >= P.REGRAS.length - 1) { P.ui.modo('explorar'); return; }
    tocador.prox();
  };
  R.ant = () => tocador && tocador.ant();
  R.parar = function (silencioso) {
    if (tocador) tocador.parar();
    tocador = null;
    $('regra').hidden = true;
    if (!silencioso && P.world) { P.world.limpar(); P.world.destacar(null); }
  };
})(window.PNC3D);
