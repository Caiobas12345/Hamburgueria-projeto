/* =====================================================================
   PÃO NA CHAPA · Página "Como cuidamos do seu pedido" (#como-funciona)
   - Explica em texto o caminho do pedido: do carrinho até a porta.
   - Botão para assistir ao vídeo ilustrativo (assets/video/como-funciona.mp4),
     que só é baixado quando a pessoa aperta o play.
   - "Por trás das telas": a tecnologia explicada de um jeito simples.
   Depende de js/app.js expor PNC.paginas e PNC.abrirJanela.
===================================================================== */
// PAPEL NO PROJETO: só conteúdo. Não lê nem grava nada no banco.
(function () {
  const PNC = (window.PNC = window.PNC || {});
  const esc = PNC.esc || (s => String(s == null ? '' : s));

  const ic = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const ICONES = {
    carrinho: ic('<path d="M5 8h14l-1.2 12.2H6.2z"/><path d="M9 8V7a3 3 0 016 0v1"/>'),
    escudo: ic('<path d="M12 3l8 3v6c0 5-3.4 8-8 9-4.6-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'),
    chapa: ic('<path d="M4 15h16M6 15v3M18 15v3"/><path d="M8 11c0-2 2-2 2-4M12 11c0-2 2-2 2-4M16 11c0-2 2-2 2-4"/>'),
    moto: ic('<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M9 17h6l-2-6h-4M13 11l2-4h3"/>'),
    qr: ic('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>'),
    estrela: ic('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'),
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/></svg>'
  };

  const PASSOS = [
    ['carrinho', 'Você monta o pedido', 'Escolha o lanche, tire ou acrescente ingredientes, use seu cupom e escolha entrega ou retirada. Ao tocar em "Fazer pedido", ele chega na loja na mesma hora.'],
    ['escudo', 'Seu pedido fica protegido', 'O pedido é guardado no nosso banco de dados com regras de segurança: só você e a equipe da loja conseguem ver os seus dados. Nem outros clientes, nem ninguém de fora.'],
    ['chapa', 'A cozinha prepara na hora', 'O celular da cozinha toca, o cozinheiro aceita e o seu lanche vai para a chapa. Na sua tela, o status muda sozinho: confirmado, em preparo, pronto. Não precisa atualizar a página.'],
    ['moto', 'Você acompanha a entrega', 'Quando o pedido sai, o entregador recebe o aviso no celular dele e você vê a moto andando no mapa, com o tempo estimado de chegada.'],
    ['qr', 'Entrega confirmada com QR code', 'Na porta, você mostra o QR code do pedido e o entregador lê com o celular. Assim a entrega é confirmada e não tem como o seu lanche ir para a casa errada.'],
    ['estrela', 'Você avalia e ganha pontos', 'Depois de comer, conte o que achou. A sua avaliação ajuda a loja a melhorar, e cada pedido soma pontos para você trocar por benefícios.']
  ];

  const TECNOLOGIA = [
    ['Site', 'Feito em HTML, CSS e JavaScript e publicado na Vercel, que entrega o site rápido em qualquer aparelho.'],
    ['Banco de dados', 'Os pedidos, o cardápio e as contas ficam no Supabase, um banco de dados PostgreSQL na nuvem.'],
    ['Login', 'Entrada com e-mail e senha ou com a conta Google. A senha fica criptografada: nem a loja consegue vê-la.'],
    ['Regras de segurança (RLS)', 'O próprio banco confere quem está pedindo cada informação. Cada cliente só enxerga o que é dele, e cada pessoa da equipe só vê o que a sua função precisa.'],
    ['Tempo real', 'Quando o pedido muda de etapa, o banco avisa na hora todas as telas ligadas a ele: a sua, a da cozinha, a do entregador e a da gerência.'],
    ['Notificações', 'Se você permitir, o site manda avisos para o seu celular mesmo com a página fechada.']
  ];

  function pagina() {
    const app = document.getElementById('app');
    app.innerHTML = `
      <section class="titulo-pag claro"><div class="caixa">
        <p class="sobre">Por dentro do Pão na Chapa</p>
        <h1>Como cuidamos do seu pedido</h1>
        <p class="sub">Do toque em "Fazer pedido" até o lanche na sua mão: veja tudo o que acontece no caminho.</p>
      </div></section>

      <section class="secao curta cf"><div class="caixa">
        <button type="button" class="cf-video" data-cf-video aria-label="Assistir ao vídeo: a vida de um pedido">
          <img src="assets/img/como-funciona.jpg" alt="" width="1280" height="720" loading="lazy">
          <span class="cf-play">${ICONES.play}</span>
          <span class="cf-video-txt"><b>Assista: a vida de um pedido</b><small>Vídeo ilustrativo · 1 min 41 s · com som</small></span>
        </button>

        <h2 class="cf-titulo">Passo a passo</h2>
        <ol class="cf-passos">${PASSOS.map((p, i) => `<li><span class="cf-ic">${ICONES[p[0]]}</span>
          <div><small>${i + 1}</small><h3>${esc(p[1])}</h3><p>${esc(p[2])}</p></div></li>`).join('')}</ol>

        <details class="cf-tec">
          <summary>Por trás das telas: a tecnologia do site</summary>
          <dl>${TECNOLOGIA.map(t => `<div><dt>${esc(t[0])}</dt><dd>${esc(t[1])}</dd></div>`).join('')}</dl>
        </details>

        <div class="cf-fim">
          <p>Pronto para pedir?</p>
          <a class="btn amarelo" href="#cardapio">Ver o cardápio</a>
          <button type="button" class="btn linha" data-cf-video>${ICONES.play} Ver o vídeo</button>
        </div>
      </div></section>`;
  }

  function abrirVideo() {
    if (!PNC.abrirJanela) return;
    PNC.abrirJanela(`<button class="j-fechar" type="button" data-fechar-janela aria-label="Fechar vídeo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <video class="cf-player" src="assets/video/como-funciona.mp4" poster="assets/img/como-funciona.jpg" controls playsinline preload="metadata" data-a11y-livre data-foco>
        Seu navegador não conseguiu abrir o vídeo.
      </video>
      <p class="cf-aviso">Vídeo ilustrativo: os personagens são fictícios e as telas representam o site.</p>`, 'janela-video');
    const v = document.querySelector('.cf-player');
    if (v) { const p = v.play(); if (p && p.catch) p.catch(() => { /* o navegador pode pedir um toque no play */ }); }
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-cf-video]')) abrirVideo(); });

  document.addEventListener('pnc:pagina', e => {
    if (e.detail && e.detail.nome === 'como-funciona') setTimeout(() => { document.title = 'Como cuidamos do seu pedido · Pão na Chapa'; });
  });

  if (PNC.paginas) PNC.paginas['como-funciona'] = pagina;

  // se o site já montou a página antes deste arquivo carregar (link direto), monta de novo
  const rota = (location.hash.replace(/^#\/?/, '').split('/')[0] || '');
  if (rota === 'como-funciona' && document.body.dataset.rota !== rota && PNC.render) PNC.render();
})();
