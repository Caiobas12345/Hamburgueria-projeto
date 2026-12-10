/* =====================================================================
   PÃO NA CHAPA · Menu de opções + Políticas e termos
   - Botão no topo (à esquerda do logo, no computador) que abre um menu
     lateral: conta, pedidos, endereços, favoritos, políticas, jogos, WhatsApp, sair.
     No celular, o botão ☰ abre este mesmo menu, com uma parte "Navegar" a mais.
   - Páginas #politicas/privacidade, /termos, /entrega e /cancelamento,
     montadas com os dados reais do painel (Configurações e Entrega e taxas).
   - Coluna "Políticas" no rodapé.
   Depende de js/app.js expor PNC.paginas (as páginas do site).
===================================================================== */
// PAPEL NO PROJETO: menu de opções e páginas de políticas. Acrescenta páginas em PNC.paginas (o mesmo P do app.js).
(function () {
  const PNC = (window.PNC = window.PNC || {});
  const E = PNC.estado || {};
  const esc = PNC.esc || (s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const brl = PNC.brl || (n => Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));

  /* ---------- dados da empresa (informados pelo dono) ---------- */
  const EMPRESA = {
    documento: 'CPF 139.522.***.**',
    email: 'rafatomasi214@gmail.com',
    versao: '1',
    atualizado: '1 de dezembro de 2026'
  };
  // o que ainda falta a empresa informar aparece destacado na própria página
  const falta = t => `<mark class="pol-falta">A preencher pela empresa: ${esc(t)}</mark>`;

  const I = {
    menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="6" r="1.6"/><circle cx="5" cy="12" r="1.6"/><circle cx="5" cy="18" r="1.6"/><path d="M10 6h10M10 12h10M10 18h7"/></svg>',
    fechar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    conta: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4-6.5 8-6.5s7 2 8 6.5"/></svg>',
    pedidos: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>',
    casa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-8 9 8M5 9.5V21h14V9.5"/></svg>',
    coracao: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/></svg>',
    escudo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.4 8-8 9-4.6-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>',
    doc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/></svg>',
    moto: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M9 17h6l-2-6h-4M13 11l2-4h3"/></svg>',
    volta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 108-8H6"/><path d="M8 1L5 4l3 3"/></svg>',
    whats: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-4A8 8 0 1112 20a8 8 0 01-4-1z"/><path d="M9 9c0 3 3 6 6 6l1-1.5-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2z"/></svg>',
    email: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    sair: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/></svg>',
    lua: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 119.5 4a6.5 6.5 0 0010.5 10.5z"/></svg>',
    inicio: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-8 9 8M5 9.5V21h5v-6h4v6h5V9.5"/></svg>',
    cardapio: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
    combo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11h11a0 0 0 010 0 5.5 5.5 0 01-11 0zM6 11a4.5 4.5 0 019 0M17 8h3l-1 12h-3"/></svg>',
    promo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/></svg>',
    novo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.4 5.6L20 9l-4.4 3.9L17 19l-5-3-5 3 1.4-6.1L4 9l5.6-.4z"/></svg>',
    sacola: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1.2 12.2H6.2z"/><path d="M9 8V7a3 3 0 016 0v1"/></svg>',
    jogo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8h10a4 4 0 014 4.5l-.6 3.6a2.5 2.5 0 01-4.3 1.2L14.5 15h-5l-1.6 2.3a2.5 2.5 0 01-4.3-1.2L3 12.5A4 4 0 017 8z"/><path d="M8 11v3M6.5 12.5h3M15.5 12h.01M17.5 13.5h.01"/></svg>',
    trocar: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.3-5.5 6.5-5.5 1.4 0 2.6.3 3.6 1M15 13h7M19 10l3 3-3 3M22 20h-7M18 17l-3 3 3 3"/></svg>'
  };

  const DOCS = [
    ['privacidade', 'Política de privacidade', I.escudo],
    ['termos', 'Termos de uso', I.doc],
    ['entrega', 'Política de entrega', I.moto],
    ['cancelamento', 'Cancelamento e reembolso', I.volta],
    ['acessibilidade', 'Acessibilidade', '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.5" r="2"/><path d="M4 8.5l8 1.5 8-1.5M12 10v5l-3.5 6.5M12 15l3.5 6.5"/></svg>']
  ];

  const logado = () => !!(PNC.sessao && PNC.sessao.user);
  const escolhaTema = () => (PNC.tema && PNC.tema.escolha ? PNC.tema.escolha() : 'claro');

  /* ---------- ajustes: tema e trocar de conta ---------- */
  // seletor de tema com 3 opções. Fica no menu de opções e em Minha conta > Ajustes.
  const OPCOES_TEMA = [['claro', 'Claro'], ['escuro', 'Escuro'], ['auto', 'Automático']];
  const seletorTema = cls => `<div class="tema-sel ${cls || ''}">${I.lua}<span class="tema-sel-rot" id="temaRot${cls ? '-' + cls.split(' ')[0] : ''}">Tema</span>
    <div class="tema-ops" role="radiogroup" aria-label="Tema do site">${OPCOES_TEMA.map(o => `<button type="button" role="radio" aria-checked="${escolhaTema() === o[0]}" data-tema-op="${o[0]}">${o[1]}</button>`).join('')}</div></div>`;
  const botaoTrocar = cls => `<button type="button" class="${cls}" data-trocar-conta>${I.trocar}<span>Trocar de conta</span></button>`;

  // trocar de conta = sair desta conta e abrir a tela de entrar (o Google mostra a lista de contas)
  async function trocarConta() {
    const sb = PNC.sb;
    if (!sb) return;
    try { if (PNC.notif && PNC.notif.antesDeSair) await PNC.notif.antesDeSair(); } catch (e) { /* segue */ }
    await sb.auth.signOut();
    if (PNC.toast) PNC.toast('Você saiu. Agora entre com a outra conta.');
    location.hash = 'entrar';
  }

  function escolherTema(op) {
    if (!PNC.tema) return;
    PNC.tema.definir(op);
    document.querySelectorAll('[data-tema-op]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.temaOp === op)));
    if (PNC.anunciar) PNC.anunciar(op === 'auto' ? 'Tema automático: segue o seu aparelho.' : op === 'escuro' ? 'Tema escuro ligado.' : 'Tema claro ligado.');
  }

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-tema-op]');
    if (t) escolherTema(t.dataset.temaOp);
    else if (e.target.closest('[data-trocar-conta]')) trocarConta();
  });

  // Minha conta > Ajustes (aba da página #conta, montada pelo app.js)
  PNC.ajustesConta = () => `<div class="conta-ajustes">
      <div class="painel-ajuste"><h3>Aparência</h3>${seletorTema('aj-tema')}
        <p class="sm">"Automático" segue o modo claro ou escuro do seu celular.</p></div>
      <div class="painel-ajuste"><h3>Conta</h3>
        <button type="button" class="btn linha" data-trocar-conta>${I.trocar} Trocar de conta</button>
        <button type="button" class="btn-texto" data-sair>${I.sair} Sair da conta</button></div>
      <div class="painel-ajuste"><h3>Acessibilidade</h3>
        <p class="sm">Tamanho do texto, alto contraste, parar animações e mais: use o botão azul de acessibilidade no canto da tela.</p>
        <a class="link-seta" href="#politicas/acessibilidade">Saiba mais</a></div>
    </div>`;
  const zap = (txt) => {
    const n = (E.config || {}).whatsapp;
    return n && PNC.linkWhats ? PNC.linkWhats(n, txt || 'Olá! Vim pelo site do Pão na Chapa.') : '';
  };

  /* =====================================================================
     MENU LATERAL
  ===================================================================== */
  const topoIn = document.querySelector('.topo-in');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'ic ic-opcoes';
  btn.id = 'btnOpcoes';
  btn.setAttribute('aria-label', 'Abrir opções');
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-controls', 'opcoes');
  btn.innerHTML = I.menu;
  if (topoIn) { topoIn.prepend(btn); topoIn.classList.add('com-opcoes'); }

  const gaveta = document.createElement('div');
  gaveta.className = 'opc';
  gaveta.id = 'opcoes';
  gaveta.hidden = true;
  gaveta.innerHTML = `<div class="opc-fundo" data-fechar-opcoes></div>
    <aside class="opc-caixa" role="dialog" aria-modal="true" aria-labelledby="opcTitulo">
      <div class="opc-topo"><h2 id="opcTitulo">Opções</h2><button type="button" class="ic opc-x" data-fechar-opcoes aria-label="Fechar opções">${I.fechar}</button></div>
      <div class="opc-corpo" id="opcCorpo"></div>
    </aside>`;
  document.body.appendChild(gaveta);

  function itens() {
    const z = zap();
    const conta = logado()
      ? [['#conta', 'Minha conta', I.conta], ['#conta/pedidos', 'Meus pedidos', I.pedidos], ['#conta/enderecos', 'Endereços', I.casa], ['#conta/favoritos', 'Favoritos', I.coracao]]
      : [['#entrar', 'Entrar', I.conta], ['#criar-conta', 'Criar conta', I.conta]];
    const link = x => `<a class="opc-item" href="${x[0]}">${x[2]}<span>${esc(x[1])}</span></a>`;
    const navegar = [['#inicio', 'Início', I.inicio], ['#cardapio', 'Cardápio', I.cardapio], ['#categoria/combos', 'Combos', I.combo], ['#categoria/promocoes', 'Promoções', I.promo], ['#novidades', 'Novidades', I.novo], ['#carrinho', 'Carrinho', I.sacola]];
    return `<nav aria-label="Navegar" class="opc-so-cel"><p class="opc-sec">Navegar</p>${navegar.map(link).join('')}</nav>
      <nav aria-label="Conta"><p class="opc-sec">Sua conta</p>${conta.map(link).join('')}</nav>
      <nav aria-label="Políticas e termos"><p class="opc-sec">Privacidade, termos e acessibilidade</p>${DOCS.map(d => link(['#politicas/' + d[0], d[1], d[2]])).join('')}</nav>
      ${PNC.ehAdmin && PNC.ehAdmin() ? `<nav aria-label="Equipe"><p class="opc-sec">Equipe</p><a class="opc-item" href="#admin/visao">${I.doc}<span>Painel administrativo</span></a><a class="opc-item" href="#docs">${I.doc}<span>Documentação técnica</span></a></nav>` : ''}
      <nav aria-label="Diversão"><p class="opc-sec">Diversão</p><a class="opc-item" href="#jogos">${I.jogo}<span>Jogos</span></a></nav>
      <nav aria-label="Atendimento"><p class="opc-sec">Atendimento</p><a class="opc-item" href="#como-funciona">${I.pedidos}<span>Como cuidamos do seu pedido</span></a>${z ? `<a class="opc-item" href="${z}" target="_blank" rel="noopener">${I.whats}<span>Falar no WhatsApp</span></a>` : ''}
        <a class="opc-item" href="mailto:${EMPRESA.email}">${I.email}<span>${esc(EMPRESA.email)}</span></a></nav>
      <nav aria-label="Ajustes"><p class="opc-sec">Ajustes</p>${seletorTema('opc-tema')}${logado() ? botaoTrocar('opc-item') : ''}</nav>
      ${logado() ? `<button type="button" class="opc-item opc-sair" data-sair>${I.sair}<span>Sair da conta</span></button>` : ''}`;
  }

  let voltarFoco = null;
  function abrir() {
    document.getElementById('opcCorpo').innerHTML = itens();
    voltarFoco = document.activeElement;
    gaveta.hidden = false;
    document.body.classList.add('travado');
    btn.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => {
      gaveta.classList.add('on');
      const p = gaveta.querySelector('.opc-item');
      if (p) p.focus();
    });
  }
  function fechar() {
    if (gaveta.hidden) return;
    gaveta.classList.remove('on');
    btn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('travado');
    setTimeout(() => { gaveta.hidden = true; }, 260);
    if (voltarFoco && voltarFoco.focus) voltarFoco.focus({ preventScroll: true });
  }
  btn.addEventListener('click', () => (gaveta.hidden ? abrir() : fechar()));
  gaveta.addEventListener('click', e => {
    if (e.target.closest('[data-fechar-opcoes]') || e.target.closest('a.opc-item') || e.target.closest('[data-sair]') || e.target.closest('[data-trocar-conta]')) fechar();
  });
  document.addEventListener('keydown', e => {
    if (gaveta.hidden) return;
    if (e.key === 'Escape') fechar();
    if (e.key === 'Tab') { // mantém o foco dentro do menu
      const f = [...gaveta.querySelectorAll('a,button')];
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  addEventListener('hashchange', fechar);

  /* no celular: o botão ☰ abre esta mesma gaveta (um menu só, em vez de dois).
     Escuta antes do app.js (fase de captura) e impede o menu antigo de abrir. */
  const celular = window.matchMedia('(max-width: 900px)');
  document.addEventListener('click', e => {
    if (!e.target.closest('#btnMenu') || !celular.matches) return;
    e.preventDefault(); e.stopPropagation();
    if (gaveta.hidden) abrir(); else fechar();
  }, true);

  /* =====================================================================
     RODAPÉ: coluna "Políticas" (o rodapé é refeito a cada página)
  ===================================================================== */
  const rodape = document.getElementById('rodape');
  function colunaRodape() {
    const cols = rodape && rodape.querySelector('.rodape-cols');
    if (!cols || cols.querySelector('.rd-politicas')) return;
    const d = document.createElement('div');
    d.className = 'rd-politicas';
    d.innerHTML = `<h3>Políticas</h3>${DOCS.map(x => `<a href="#politicas/${x[0]}">${esc(x[1])}</a>`).join('')}`;
    cols.appendChild(d);
    cols.classList.add('com-politicas');
  }
  if (rodape && 'MutationObserver' in window) new MutationObserver(colunaRodape).observe(rodape, { childList: true });
  colunaRodape();

  /* =====================================================================
     PÁGINAS DE POLÍTICAS
  ===================================================================== */
  function horarios() {
    const h = (E.config || {}).horarios || [];
    if (!h.length || !PNC.DIAS) return '';
    return `<ul>${PNC.DIAS.map((d, i) => {
      const t = h.filter(x => +x.dia === i).map(x => esc(x.abre) + ' às ' + esc(x.fecha));
      return `<li><b>${esc(d)}:</b> ${t.length ? t.join(', ') : 'fechado'}</li>`;
    }).join('')}</ul>`;
  }

  function pagamentos() {
    const p = (E.config || {}).pagamentos || {};
    const nomes = { pix: 'PIX (pela chave da loja)', dinheiro: 'dinheiro na entrega ou retirada', cartao: 'cartão na entrega ou retirada (na maquininha)' };
    const l = Object.keys(nomes).filter(k => p[k]).map(k => nomes[k]);
    return l.length ? l.join('; ') : 'as formas mostradas na hora de finalizar o pedido';
  }

  function contato() {
    const z = zap('Olá! Tenho uma dúvida sobre meus dados / meu pedido.');
    return `<ul class="pol-contato">
      <li><b>E-mail:</b> <a href="mailto:${EMPRESA.email}">${esc(EMPRESA.email)}</a></li>
      ${z ? `<li><b>WhatsApp:</b> <a href="${z}" target="_blank" rel="noopener">falar com o atendimento</a></li>` : ''}
    </ul>`;
  }

  const TEXTOS = {
    privacidade() {
      const c = E.config || {};
      return `<p class="pol-intro">Esta política explica quais dados o ${esc(c.nome_loja || 'Pão na Chapa')} usa quando você pede pelo site, por quê, com quem eles são compartilhados e como você controla tudo isso, conforme a Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018).</p>

      <h2>1. Quem cuida dos seus dados</h2>
      <p><b>${esc(c.nome_loja || 'Pão na Chapa')}</b> · ${esc(EMPRESA.documento)}${c.endereco ? ' · ' + esc(c.endereco) : ''}</p>
      <p>Responsável pelo tratamento dos dados (encarregado): ${falta('nome do responsável')}</p>
      ${contato()}

      <h2>2. Quais dados usamos</h2>
      <ul>
        <li><b>Cadastro:</b> nome, e-mail e telefone. A senha fica guardada de forma criptografada pelo serviço de login; ninguém da loja consegue vê-la.</li>
        <li><b>Entrar com Google (se você escolher):</b> nome, e-mail e foto da sua conta Google.</li>
        <li><b>Endereços de entrega:</b> rua, número, bairro, complemento e referência que você cadastrar.</li>
        <li><b>Pedidos:</b> itens, observações, valores, forma de pagamento, tipo (entrega ou retirada) e o andamento de cada pedido.</li>
        <li><b>Opcionais:</b> foto de perfil, favoritos, avaliações, pontos de fidelidade e indicações de amigos.</li>
        <li><b>Avisos no aparelho:</b> se você permitir as notificações, guardamos o registro do seu aparelho para enviar os avisos do pedido.</li>
        <li><b>No seu navegador:</b> a sessão de login, o carrinho e as preferências do site ficam salvos no próprio navegador.</li>
      </ul>
      <p><b>Localização:</b> o site não pede a sua localização. Durante a entrega, mostramos a você a localização do entregador (com a autorização dele) para você acompanhar o pedido.</p>
      <p><b>Pagamento:</b> aceitamos ${esc(pagamentos())}. O site não recebe nem guarda dados de cartão ou de conta bancária.</p>

      <h2>3. Para que usamos</h2>
      <ul>
        <li>Receber, preparar, entregar ou separar para retirada os seus pedidos.</li>
        <li>Falar com você sobre o pedido (por exemplo, pelo telefone ou WhatsApp informado).</li>
        <li>Manter sua conta, seu histórico de pedidos, endereços, favoritos, pontos e indicações.</li>
        <li>Mostrar avisos sobre o andamento do pedido no site e, se você permitir, no aparelho.</li>
        <li>Proteger a conta e o site contra uso indevido.</li>
      </ul>

      <h2>4. Com quem compartilhamos</h2>
      <p>Não vendemos seus dados. Eles passam apenas por quem é necessário para o site funcionar:</p>
      <ul>
        <li><b>Equipe da loja:</b> cozinha e entregadores veem só o necessário para o pedido (nome, telefone, endereço e itens).</li>
        <li><b>Supabase:</b> banco de dados e login do site.</li>
        <li><b>Vercel:</b> hospedagem do site.</li>
        <li><b>Google:</b> login com Google (se você escolher) e as fontes de letra do site.</li>
        <li><b>jsDelivr:</b> entrega de uma biblioteca usada pelo site.</li>
        <li><b>WhatsApp:</b> só quando você mesmo abre uma conversa com a loja.</li>
        <li><b>VLibras (Governo Federal):</b> o tradutor para Libras é carregado do site vlibras.gov.br. Você pode esconder o botão dele no menu de Acessibilidade.</li>
      </ul>

      <h2>5. Como protegemos</h2>
      <ul>
        <li>O site funciona com conexão criptografada (HTTPS).</li>
        <li>O banco de dados tem regras de acesso: cada cliente só consegue ver os próprios dados, e a equipe só acessa o que a sua função permite.</li>
        <li>A senha nunca fica visível para a loja.</li>
      </ul>

      <h2>6. Por quanto tempo guardamos</h2>
      <p>Os dados da conta ficam guardados enquanto a conta existir. Os registros de pedidos podem precisar ser mantidos por mais tempo por obrigações legais e fiscais: ${falta('prazo de guarda dos pedidos, conforme orientação do contador')}.</p>

      <h2>7. Seus direitos</h2>
      <p>Pela LGPD, você pode: confirmar se usamos seus dados; ver quais são; corrigir dados errados ou desatualizados; pedir a exclusão ou anonimização do que não for obrigatório guardar; pedir uma cópia dos seus dados; saber com quem eles foram compartilhados; e retirar uma autorização que tenha dado.</p>
      <p>Nome, telefone e endereços você mesmo altera em <a href="#conta/dados">Minha conta</a>. Para os outros pedidos, fale com a gente pelo e-mail ou WhatsApp abaixo. Você também pode procurar a Autoridade Nacional de Proteção de Dados (ANPD).</p>
      ${contato()}

      <h2>8. Cookies e armazenamento</h2>
      <p>O site não usa cookies de publicidade nem ferramentas de análise de visitas. Usamos apenas o armazenamento do próprio navegador para manter você conectado, guardar o carrinho e lembrar as preferências do site. Se isso mudar, esta política será atualizada e pediremos sua autorização antes.</p>`;
    },

    termos() {
      const c = E.config || {};
      return `<p class="pol-intro">Ao usar o site do ${esc(c.nome_loja || 'Pão na Chapa')} para ver o cardápio e fazer pedidos, você concorda com estas regras.</p>

      <h2>1. Uso do site</h2>
      <ul>
        <li>O site serve para ver o cardápio, fazer pedidos e acompanhar a entrega ou retirada.</li>
        <li>Não é permitido usar o site para fraudes, pedidos falsos ou para tentar acessar dados de outras pessoas.</li>
      </ul>

      <h2>2. Sua conta</h2>
      <ul>
        <li>Informe nome, telefone e endereço verdadeiros: eles são usados para entregar o pedido e falar com você.</li>
        <li>Guarde sua senha com cuidado. Você é responsável pelos pedidos feitos na sua conta.</li>
        <li>A loja pode desativar contas usadas de forma indevida.</li>
      </ul>

      <h2>3. Pedidos</h2>
      <ul>
        <li>O pedido é enviado à loja quando você finaliza a compra e passa a valer quando a loja confirma. Você acompanha cada etapa em <a href="#conta/pedidos">Meus pedidos</a>.</li>
        <li>A loja pode recusar ou cancelar um pedido fora do horário de funcionamento, fora da área de entrega, sem pagamento confirmado ou quando algum item acabar. Nesses casos, você é avisado.</li>
        ${Number(c.pedido_minimo) > 0 ? `<li>O pedido mínimo é de ${esc(brl(c.pedido_minimo))}.</li>` : ''}
        <li>Formas de pagamento aceitas: ${esc(pagamentos())}.</li>
      </ul>

      <h2>4. Preços e disponibilidade</h2>
      <ul>
        <li>Vale o preço mostrado no momento em que você finaliza o pedido. Os preços e o cardápio podem mudar sem aviso para os pedidos seguintes.</li>
        <li>Os produtos dependem do estoque do dia; itens esgotados aparecem marcados no cardápio.</li>
      </ul>

      <h2>5. Promoções, cupons, pontos e indicações</h2>
      <ul>
        <li>Cada promoção, cupom ou benefício vale conforme as regras e o prazo mostrados no próprio site.</li>
        <li>Benefícios não podem ser trocados por dinheiro e podem ser cancelados em caso de uso indevido.</li>
      </ul>

      <h2>6. Cancelamento</h2>
      <p>As regras estão na <a href="#politicas/cancelamento">Política de cancelamento e reembolso</a>.</p>

      <h2>7. Atendimento</h2>
      <p>Dúvidas, problemas e reclamações são atendidos pelos canais abaixo${(c.horarios || []).length ? ', no horário de funcionamento' : ''}.</p>
      ${contato()}
      ${horarios()}
      <p>Estes termos não retiram nenhum direito que você tem pelo Código de Defesa do Consumidor.</p>`;
    },

    entrega() {
      const c = E.config || {};
      const b = (E.bairros || []).filter(x => x.ativo !== false);
      const temPadrao = c.taxa_padrao != null && c.taxa_padrao !== '';
      const regioes = !c.entrega_ativa
        ? '<p>No momento a loja não está fazendo entregas pelo site.' + (c.retirada_ativa ? ' Você pode pedir e retirar no balcão.' : '') + '</p>'
        : b.length
          ? `<p>Entregamos nos bairros abaixo. A taxa é calculada automaticamente no carrinho, de acordo com o bairro do endereço.</p>
            <div class="pol-tabela"><table><thead><tr><th>Bairro</th><th>Taxa</th></tr></thead><tbody>${b.map(x => `<tr><td>${esc(x.nome)}</td><td>${Number(x.taxa) ? esc(brl(x.taxa)) : 'Grátis'}</td></tr>`).join('')}</tbody></table></div>
            ${temPadrao ? `<p>Para outros bairros, a taxa é de ${Number(c.taxa_padrao) ? esc(brl(c.taxa_padrao)) : 'R$ 0,00'}.</p>` : '<p>Se o seu bairro não estiver na lista, ainda não entregamos nele.</p>'}`
          : temPadrao
            ? `<p>A taxa de entrega é de ${Number(c.taxa_padrao) ? esc(brl(c.taxa_padrao)) : 'R$ 0,00'} e aparece no carrinho antes de você finalizar.</p>`
            : '<p>A taxa de entrega aparece no carrinho antes de você finalizar o pedido.</p>';
      return `<p class="pol-intro">Como funcionam as entregas e retiradas do ${esc(c.nome_loja || 'Pão na Chapa')}.</p>

      <h2>1. Regiões atendidas e taxas</h2>
      ${regioes}
      ${Number(c.pedido_minimo) > 0 ? `<p>Pedido mínimo: ${esc(brl(c.pedido_minimo))}.</p>` : ''}

      <h2>2. Prazos estimados</h2>
      <ul>
        ${c.entrega_ativa ? `<li><b>Entrega:</b> ${esc(c.tempo_entrega || 'o prazo aparece ao finalizar o pedido')}.</li>` : ''}
        ${c.retirada_ativa ? `<li><b>Retirada no balcão:</b> ${esc(c.tempo_retirada || 'o prazo aparece ao finalizar o pedido')}${c.endereco ? ', em ' + esc(c.endereco) : ''}.</li>` : ''}
      </ul>
      <p>Os prazos são estimativas e podem mudar em horários de muito movimento ou por chuva e trânsito.</p>
      ${horarios() ? '<p><b>Horário de funcionamento:</b></p>' + horarios() : ''}

      <h2>3. Acompanhamento</h2>
      <p>Em <a href="#conta/pedidos">Meus pedidos</a> você vê cada etapa: confirmação, pagamento, preparo, saída para entrega e entrega. Os avisos também aparecem no sino do site e, se você permitir, no seu aparelho. Quando o pedido sai, você pode ver no mapa onde o entregador está.</p>

      <h2>4. Responsabilidades</h2>
      <ul>
        <li><b>Seu lado:</b> informar o endereço completo e correto, com referência, e estar disponível para receber no horário previsto.</li>
        <li><b>Nosso lado:</b> preparar o pedido como foi feito e entregar no endereço informado, avisando o andamento.</li>
      </ul>

      <h2>5. Problemas com o endereço</h2>
      <p>Se o endereço estiver incompleto, errado ou ninguém atender, o entregador ou a loja tentam falar com você pelo telefone do pedido. Se precisar corrigir algo depois de pedir, fale com a gente pelo WhatsApp o quanto antes.</p>

      <h2>6. Pedido não recebido</h2>
      <p>Se o pedido aparecer como entregue e você não recebeu, ou se estiver muito atrasado, fale com a gente pelo WhatsApp informando o número do pedido.</p>
      ${contato()}`;
    },

    acessibilidade() {
      const c = E.config || {};
      return `<p class="pol-intro">Queremos que todas as pessoas consigam pedir no ${esc(c.nome_loja || 'Pão na Chapa')} com autonomia. Estes são os recursos de acessibilidade do site.</p>

      <h2>1. Botão de acessibilidade</h2>
      <p>O botão azul redondo com o bonequinho, no canto inferior esquerdo da tela, abre os ajustes. O que você escolher fica salvo neste aparelho:</p>
      <ul>
        <li><b>Tamanho do texto:</b> normal, grande ou muito grande.</li>
        <li><b>Alto contraste:</b> textos e bordas mais escuros e fundo liso.</li>
        <li><b>Sem fundo de ícones:</b> fundo liso, para não distrair.</li>
        <li><b>Parar animações e vídeos.</b></li>
        <li><b>Destacar links e botões.</b></li>
        <li><b>Mais espaço para ler:</b> mais distância entre linhas, palavras e letras.</li>
        <li><b>Títulos mais legíveis:</b> troca as letras estreitas dos títulos por letras comuns.</li>
        <li><b>Cursor grande</b> e <b>régua de leitura</b>, uma faixa que acompanha o mouse.</li>
        <li><b>Ouvir em voz alta:</b> lê o texto selecionado ou a página com a voz do próprio aparelho.</li>
      </ul>

      <h2>2. Libras</h2>
      <p>O site tem o <b>VLibras</b>, tradutor gratuito do Governo Federal: toque no botão de mãos no canto da tela e no texto que quiser ver traduzido para Libras.</p>

      <h2>3. Teclado e leitores de tela</h2>
      <ul>
        <li>Dá para navegar com o teclado: Tab avança, Shift+Tab volta, Enter ativa e Esc fecha janelas e menus.</li>
        <li>O primeiro Tab mostra o atalho <b>"Pular para o conteúdo"</b>.</li>
        <li>Os botões de ícone têm nome para o leitor de tela, e a troca de página e os avisos (como "adicionado ao carrinho") são anunciados.</li>
        <li>Se o seu aparelho estiver com "reduzir movimento" ligado, o site já desliga as animações.</li>
      </ul>

      <h2>4. Precisa de ajuda?</h2>
      <p>Se alguma parte do site estiver difícil de usar, fale com a gente. Também é possível fazer o pedido pelo WhatsApp.</p>
      ${contato()}`;
    },

    cancelamento() {
      const c = E.config || {};
      return `<p class="pol-intro">Como cancelar um pedido e o que fazer se algo vier errado.</p>

      <h2>1. Cancelar pelo site</h2>
      <p>Enquanto o pedido estiver como <b>Aguardando confirmação</b> ou <b>Aguardando pagamento</b>, você mesmo pode cancelar: abra o pedido em <a href="#conta/pedidos">Meus pedidos</a> e toque em "Cancelar pedido".</p>

      <h2>2. Depois que a loja confirmou</h2>
      <p>Quando o pedido já foi confirmado e entrou em preparo, o cancelamento só pode ser pedido pelo WhatsApp, com o número do pedido. A loja avalia cada caso.</p>

      <h2>3. Itens errados, faltando ou com problema</h2>
      <p>Fale com a gente pelo WhatsApp informando o número do pedido, o que aconteceu e, se puder, mande uma foto. Assim conseguimos resolver mais rápido.</p>

      <h2>4. Devoluções e reembolsos</h2>
      <p>Devoluções e reembolsos são feitos <b>somente pelo suporte no WhatsApp</b>. Informe o número do pedido e o motivo; a loja analisa e combina com você a solução pela própria conversa.</p>

      <h2>5. Acompanhar a sua solicitação</h2>
      <p>Todo o andamento da sua solicitação acontece na conversa do WhatsApp com a loja. Guarde o número do pedido para facilitar.</p>
      ${contato()}
      <p>Esta política não retira nenhum direito que você tem pelo Código de Defesa do Consumidor.</p>`;
    }
  };

  function pagina(params) {
    const app = document.getElementById('app');
    const id = TEXTOS[params && params[0]] ? params[0] : 'privacidade';
    const doc = DOCS.find(d => d[0] === id);
    app.innerHTML = `<section class="titulo-pag claro"><div class="caixa"><p class="sobre">Privacidade e termos</p><h1>${esc(doc[1])}</h1>
        <p class="sub">Versão ${EMPRESA.versao} · atualizada em ${EMPRESA.atualizado}</p></div></section>
      <section class="secao curta pol"><div class="caixa pol-grid">
        <nav class="pol-nav" aria-label="Documentos">${DOCS.map(d => `<a href="#politicas/${d[0]}"${d[0] === id ? ' aria-current="page"' : ''}>${d[2]}<span>${esc(d[1])}</span></a>`).join('')}</nav>
        <article class="pol-txt">${TEXTOS[id]()}</article>
      </div></section>`;
    titulo = doc[1] + ' · Pão na Chapa';
  }
  // o título da aba é definido depois que a página monta (o app.js usa um título padrão)
  let titulo = '';
  document.addEventListener('pnc:pagina', e => { if (e.detail && e.detail.nome === 'politicas' && titulo) setTimeout(() => { document.title = titulo; }); });

  if (PNC.paginas) PNC.paginas.politicas = pagina;

  /* =====================================================================
     DOCUMENTAÇÃO TÉCNICA (#docs) — só admin; o conteúdo é baixado só aqui
  ===================================================================== */
  let docCarregando = null;
  function carregarDoc() {
    if (PNC.documentacao) return Promise.resolve();
    if (!docCarregando) docCarregando = new Promise((ok, falhou) => {
      const s = document.createElement('script');
      s.src = 'js/documentacao.js?v=15';
      s.onload = ok;
      s.onerror = () => { docCarregando = null; falhou(new Error('Não foi possível abrir a documentação.')); };
      document.head.appendChild(s);
    });
    return docCarregando;
  }
  if (PNC.paginas) PNC.paginas.docs = async function () {
    const app = document.getElementById('app');
    const S = PNC.sessao || {};
    // confere o login antes de baixar o conteúdo (quem não é admin nem baixa o arquivo)
    if (!S.pronto) {
      app.innerHTML = '<section class="secao"><div class="caixa"><p class="carregando">Carregando...</p></div></section>';
      setTimeout(() => { if (location.hash.indexOf('#docs') === 0 && PNC.render) PNC.render(); }, 400);
      return;
    }
    if (!S.user || !(PNC.ehAdmin && PNC.ehAdmin())) {
      app.innerHTML = `<section class="secao"><div class="caixa"><div class="vazio"><h2>Acesso restrito</h2><p>A documentação técnica é só para administradores.</p><a class="btn escuro" href="#${S.user ? 'conta' : 'entrar'}">${S.user ? 'Minha conta' : 'Entrar'}</a></div></div></section>`;
      return;
    }
    if (!PNC.documentacao) app.innerHTML = '<section class="secao"><div class="caixa"><p class="carregando">Abrindo a documentação...</p></div></section>';
    await carregarDoc();
    PNC.documentacao.render();
  };

  /* link "Documentação técnica" no menu do painel admin */
  const appEl = document.getElementById('app');
  if (appEl && 'MutationObserver' in window) new MutationObserver(() => {
    const nav = appEl.querySelector('.adm-menu nav');
    if (!nav || nav.querySelector('.adm-docs')) return;
    const a = document.createElement('a');
    a.href = '#docs';
    a.className = 'adm-docs';
    a.textContent = 'Documentação técnica';
    nav.appendChild(a);
  }).observe(appEl, { childList: true, subtree: true });
  PNC.politicas = { EMPRESA, DOCS };

  // se o site já montou a página antes deste arquivo carregar (link direto para
  // #politicas ou #docs), monta de novo agora que essas páginas existem
  const rotaPedida = (location.hash.replace(/^#\/?/, '').split('/')[0] || '');
  if ((rotaPedida === 'politicas' || rotaPedida === 'docs') && document.body.dataset.rota !== rotaPedida && PNC.render) PNC.render();
})();
