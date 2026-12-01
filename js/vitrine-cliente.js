/* =====================================================================
   PÃO NA CHAPA · Vitrine nas telas do cliente
   Em Minha conta (todas as abas), no acompanhamento do pedido e no
   carrinho aparece, no fim da página, uma seção com produtos da loja
   (os mais pedidos; se ainda não houver vendas, os destaques).
   Fica fora do <main>, então as atualizações automáticas dessas telas
   não apagam a seção.
===================================================================== */
(function () {
  const PNC = (window.PNC = window.PNC || {});
  const ROTAS = { conta: 1, pedido: 1, carrinho: 1 };
  const MAX = 4;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SETA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  function caixa() {
    let s = document.getElementById('vitrineCliente');
    if (!s) {
      const app = document.getElementById('app');
      if (!app) return null;
      s = document.createElement('section');
      s.id = 'vitrineCliente';
      s.className = 'secao vitrine-cliente';
      s.setAttribute('aria-labelledby', 't-vitrine');
      s.hidden = true;
      app.after(s);
    }
    return s;
  }

  function escolher() {
    const E = PNC.estado || {};
    const noCarrinho = new Set((PNC.carrinho ? PNC.carrinho.itens() : []).map(i => Number(i.produto_id || i.id)));
    const base = (E.maisPedidos || []).length
      ? E.maisPedidos.map(id => PNC.produto && PNC.produto(id)).filter(Boolean)
      : (E.produtos || []).filter(p => p.destaque);
    const extra = (E.produtos || []).filter(p => !base.includes(p));
    return base.concat(extra).filter(p => p && p.disponivel && !noCarrinho.has(Number(p.id))).slice(0, MAX);
  }

  function montar(nome) {
    const s = caixa();
    if (!s) return;
    if (!ROTAS[nome] || !PNC.cartaoProduto) { s.hidden = true; s.innerHTML = ''; return; }
    const lista = escolher();
    if (!lista.length) { s.hidden = true; s.innerHTML = ''; return; }
    const titulo = nome === 'carrinho' ? 'Aproveite e peça também' : 'Mais pedidos';
    s.innerHTML = `<div class="caixa"><div class="sec-cab"><div><p class="sobre">Do nosso cardápio</p><h2 id="t-vitrine">${esc(titulo)}</h2></div><a class="link-seta" href="#cardapio">Cardápio completo ${SETA}</a></div>
      <div class="grade">${lista.map(PNC.cartaoProduto).join('')}</div></div>`;
    s.hidden = false;
  }

  document.addEventListener('pnc:pagina', e => montar((e.detail && e.detail.nome) || ''));
  // a conta abre primeiro com "Carregando..." e só depois monta a tela, sem trocar de página:
  // quando o conteúdo principal é trocado, confere de novo (no máximo uma vez por quadro)
  let pendente = 0, rotaVista = '';
  const app = document.getElementById('app');
  if (app && 'MutationObserver' in window) new MutationObserver(() => {
    const r = document.body.dataset.rota || '';
    const s = document.getElementById('vitrineCliente');
    if (pendente || (r === rotaVista && s && !s.hidden) || (!ROTAS[r] && (!s || s.hidden))) return;
    pendente = requestAnimationFrame(() => { pendente = 0; rotaVista = r; montar(r); });
  }).observe(app, { childList: true });
  // no carrinho, a lista muda quando o cliente adiciona algo (o item some da vitrine)
  addEventListener('storage', () => montar(document.body.dataset.rota || ''));
  document.addEventListener('click', e => {
    if (e.target.closest('#vitrineCliente [data-add-rapido]')) setTimeout(() => { if (document.body.dataset.rota === 'carrinho') montar('carrinho'); }, 400);
  });
  PNC.vitrineCliente = montar;
})();
