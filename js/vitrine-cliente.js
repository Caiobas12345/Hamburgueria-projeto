/* =====================================================================
   PÃO NA CHAPA · Vitrine nas telas do cliente
   Em Minha conta (todas as abas), no acompanhamento do pedido e no
   carrinho aparece, no fim da página, o cardápio completo (todas as
   categorias, como na página Cardápio).
   Também põe o botão de minimizar/mostrar na lista "Meus pedidos".
   Fica fora do <main>, então as atualizações automáticas dessas telas
   não apagam a seção.
===================================================================== */
// PAPEL NO PROJETO: mostra o cardápio no fim das telas do cliente, usando os dados já carregados (PNC.estado).
(function () {
  const PNC = (window.PNC = window.PNC || {});
  const ROTAS = { conta: 1, pedido: 1, carrinho: 1 };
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

  function secoes() {
    const E = PNC.estado || {};
    return (E.categorias || []).map(c => ({ c, lista: PNC.produtosDaCategoria ? PNC.produtosDaCategoria(c.slug) : [] })).filter(x => x.lista.length);
  }

  function montar(nome) {
    const s = caixa();
    if (!s) return;
    if (!ROTAS[nome] || !PNC.cartaoProduto) { s.hidden = true; s.innerHTML = ''; return; }
    const lista = secoes();
    if (!lista.length) { s.hidden = true; s.innerHTML = ''; return; }
    const titulo = nome === 'carrinho' ? 'Aproveite e peça também' : 'Nosso cardápio';
    s.innerHTML = `<div class="caixa"><div class="sec-cab"><div><p class="sobre">Peça online</p><h2 id="t-vitrine">${esc(titulo)}</h2></div><a class="link-seta" href="#cardapio">Abrir cardápio ${SETA}</a></div>
      <nav class="vc-chips" aria-label="Categorias">${lista.map(x => `<a class="chip" href="#vc-${esc(x.c.slug)}">${esc(x.c.nome)}</a>`).join('')}</nav></div>
      ${lista.map(x => `<div class="vc-cat" id="vc-${esc(x.c.slug)}"><div class="caixa"><div class="sec-cab"><div><h2>${esc(x.c.nome)}</h2></div><a class="link-seta" href="#categoria/${esc(x.c.slug)}">Ver categoria ${SETA}</a></div>
        <div class="grade">${x.lista.map(PNC.cartaoProduto).join('')}</div></div></div>`).join('')}`;
    s.hidden = false;
  }

  /* atalhos das categorias: rola até a categoria sem trocar de página (o site usa o # para as páginas) */
  document.addEventListener('click', e => {
    const a = e.target.closest('.vc-chips a');
    if (!a) return;
    e.preventDefault();
    const alvo = document.getElementById(a.getAttribute('href').slice(1));
    if (alvo) alvo.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });

  /* ---------- Meus pedidos: minimizar / mostrar ---------- */
  const CHAVE_MIN = 'pnc_pedidos_min';
  function recolher() {
    const lista = document.querySelector('#app .lista-pedidos');
    if (!lista || lista.dataset.recolher) return;
    lista.dataset.recolher = '1';
    if (!lista.id) lista.id = 'listaPedidos';
    const n = lista.querySelectorAll('.lp-item').length;
    let min = false;
    try { min = localStorage.getItem(CHAVE_MIN) === '1'; } catch (e) { /* ignora */ }
    const barra = document.createElement('div');
    barra.className = 'lp-barra';
    barra.innerHTML = `<span>${n} ${n === 1 ? 'pedido' : 'pedidos'}</span><button type="button" class="lp-recolher" aria-controls="${lista.id}"></button>`;
    lista.before(barra);
    const btn = barra.querySelector('button');
    const aplicar = () => {
      lista.hidden = min;
      btn.setAttribute('aria-expanded', String(!min));
      btn.innerHTML = min
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg> Mostrar pedidos'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg> Minimizar pedidos';
    };
    btn.addEventListener('click', () => {
      min = !min;
      try { localStorage.setItem(CHAVE_MIN, min ? '1' : '0'); } catch (e) { /* ignora */ }
      aplicar();
    });
    aplicar();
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
  // a lista de pedidos chega depois (busca no banco) e é refeita quando um pedido muda
  if (app && 'MutationObserver' in window) new MutationObserver(() => {
    if (document.body.dataset.rota === 'conta') recolher();
  }).observe(app, { childList: true, subtree: true });
  /* ---------- botão voltar ao topo (todas as telas, menos as da equipe) ---------- */
  const EQUIPE = { admin: 1, cozinha: 1, entregador: 1 };
  const subir = document.createElement('button');
  subir.type = 'button';
  subir.className = 'subir-topo';
  subir.setAttribute('aria-label', 'Voltar ao topo da página');
  subir.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';
  subir.tabIndex = -1;
  document.body.appendChild(subir);
  let quadro = 0;
  const conferir = () => {
    quadro = 0;
    const ver = scrollY > Math.max(500, innerHeight * .8) && !EQUIPE[document.body.dataset.rota || ''];
    subir.classList.toggle('on', ver);
    subir.tabIndex = ver ? 0 : -1;
  };
  addEventListener('scroll', () => { if (!quadro) quadro = requestAnimationFrame(conferir); }, { passive: true });
  addEventListener('hashchange', () => setTimeout(conferir, 300));
  subir.addEventListener('click', () => {
    scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const app = document.getElementById('app');
    if (app) app.focus({ preventScroll: true });
  });

  /* ---------- abas que rolam para o lado (Minha conta, menu do painel no celular) ----------
     a aba ativa às vezes ficava cortada fora da tela: centraliza ela na faixa */
  let quadroAba = 0;
  function centralizarAbas() {
    quadroAba = 0;
    document.querySelectorAll('#app .abas-in, #app .adm-menu nav').forEach(faixa => {
      if (faixa.scrollWidth <= faixa.clientWidth + 2) return;
      const ativa = faixa.querySelector('a.on, a[aria-current]');
      if (!ativa || faixa.dataset.centrada === ativa.getAttribute('href')) return;
      faixa.dataset.centrada = ativa.getAttribute('href');
      const alvo = faixa.scrollLeft + (ativa.getBoundingClientRect().left - faixa.getBoundingClientRect().left) - (faixa.clientWidth - ativa.offsetWidth) / 2;
      faixa.scrollLeft = Math.max(0, alvo);
    });
  }
  const appAbas = document.getElementById('app');
  if (appAbas && 'MutationObserver' in window) new MutationObserver(() => {
    if (!quadroAba) quadroAba = requestAnimationFrame(centralizarAbas);
  }).observe(appAbas, { childList: true, subtree: true });

  PNC.vitrineCliente = montar;
})();
