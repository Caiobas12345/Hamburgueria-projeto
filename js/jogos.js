/* =====================================================================
   PÃO NA CHAPA · Página "Jogos" (#jogos)
   - Lista os jogos do site. Cada jogo mora na sua própria pasta
     (ex.: jogo/ = "Monte o hambúrguer") e abre numa página só dele.
   - O botão "Jogos" fica no menu de Opções (js/opcoes.js).
   Depende de js/app.js expor PNC.paginas.
===================================================================== */
// PAPEL NO PROJETO: só conteúdo. Não lê nem grava nada no banco.
(function () {
  const PNC = (window.PNC = window.PNC || {});
  const esc = PNC.esc || (s => String(s == null ? '' : s));

  /* para acrescentar um jogo: uma linha aqui e a pasta dele na raiz do site */
  const JOGOS = [
    {
      nome: 'Monte o hambúrguer',
      endereco: 'jogo/',
      resumo: 'Os ingredientes caem sobre o balcão. Mova a tábua e monte o lanche na ordem da comanda, antes que o tempo acabe.',
      detalhes: ['3D', 'Computador e celular', 'Recorde salvo no aparelho']
    }
  ];

  /* ilustração do card: um hambúrguer em camadas, feito só com CSS */
  const ilustracao = `<div class="jg-arte" aria-hidden="true">
      <span class="jg-luz"></span>
      <div class="jg-burger">
        <i class="jg-pao-cima"></i><i class="jg-alface"></i><i class="jg-queijo"></i><i class="jg-carne"></i><i class="jg-pao-baixo"></i>
      </div>
      <span class="jg-cai jg-c1"></span><span class="jg-cai jg-c2"></span><span class="jg-cai jg-c3"></span>
      <span class="jg-tabua"></span>
    </div>`;

  function pagina() {
    const app = document.getElementById('app');
    app.innerHTML = `
      <section class="titulo-pag claro"><div class="caixa">
        <p class="sobre">Para passar o tempo</p>
        <h1>Jogos</h1>
        <p class="sub">Enquanto o seu lanche fica pronto, que tal montar outro?</p>
      </div></section>

      <section class="secao curta jg"><div class="caixa">
        <ul class="jg-lista">${JOGOS.map(j => `
          <li class="jg-card">
            <a class="jg-link" href="${esc(j.endereco)}" aria-label="Jogar ${esc(j.nome)}">${ilustracao}</a>
            <div class="jg-txt">
              <h2>${esc(j.nome)}</h2>
              <p>${esc(j.resumo)}</p>
              <ul class="jg-tags">${j.detalhes.map(d => `<li>${esc(d)}</li>`).join('')}</ul>
              <a class="btn amarelo" href="${esc(j.endereco)}">Jogar agora</a>
            </div>
          </li>`).join('')}
        </ul>
      </div></section>`;
  }

  document.addEventListener('pnc:pagina', e => {
    if (e.detail && e.detail.nome === 'jogos') setTimeout(() => { document.title = 'Jogos · Pão na Chapa'; });
  });

  if (PNC.paginas) PNC.paginas.jogos = pagina;

  // se o site já montou a página antes deste arquivo carregar (link direto), monta de novo
  const rota = (location.hash.replace(/^#\/?/, '').split('/')[0] || '');
  if (rota === 'jogos' && document.body.dataset.rota !== rota && PNC.render) PNC.render();
})();
