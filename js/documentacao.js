/* =====================================================================
   PÃO NA CHAPA · Documentação técnica (#docs)
   Só para administradores. Carregado sob demanda pelo js/opcoes.js
   (os clientes nunca baixam este arquivo).
   Para atualizar: edite o conteúdo da seção em SECOES e registre a
   mudança em "Histórico de alterações" (última seção).
===================================================================== */
// PAPEL NO PROJETO: documentação técnica dentro do próprio site (#docs, só admin).
(function () {
  const PNC = (window.PNC = window.PNC || {});
  const esc = PNC.esc || (s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

  const VERSAO = '1.2';
  const ATUALIZADO = '01/12/2026';

  /* ---------- ajudantes de escrita ---------- */
  const tabela = (cab, linhas) => `<div class="dt-tab"><table><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${linhas.map(l => `<tr>${l.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const code = t => `<code>${esc(t)}</code>`;
  const nota = (t, tipo) => `<div class="dt-nota${tipo ? ' ' + tipo : ''}">${t}</div>`;
  const sit = (t, cor) => `<span class="dt-sit ${cor}">${t}</span>`;
  const OK = sit('Em uso', 'ok'), NAO = sit('Não existe', 'nao'), PEND = sit('Pendente', 'pend');

  /* =====================================================================
     BANCO: tabelas organizadas por assunto
     [tabela, para que serve, colunas principais, quem lê / escreve, liga com]
  ===================================================================== */
  const BANCO = [
    ['Loja e cardápio', 'cardapio', [
      ['configuracoes', 'Uma linha só (id = 1) com tudo da loja: nome, WhatsApp, aviso do topo, endereço, horários, entrega/retirada, taxas, pagamentos, chave PIX, banner e fundo de ícones.', 'nome_loja, whatsapp, aviso, horarios (json), aceitando_pedidos, entrega_ativa, retirada_ativa, taxa_padrao, pedido_minimo, pagamentos (json), chave_pix, banner_*, agendamento_ativo, gorjeta_ativa, fundo_cor, fundo_forca, fundo_tamanho', 'Todos leem · só admin altera', '—'],
      ['categorias', 'Grupos do cardápio (Hambúrgueres, Porções...). Cada uma tem capa/vídeo e ordem.', 'slug, nome, descricao, capa_url, video_url, ordem, ativo', 'Todos leem as ativas · admin altera', 'produtos'],
      ['produtos', 'Itens à venda, com preço, promoção, tamanhos, fotos e estoque.', 'categoria_id, nome, preco, preco_promocional, promo_ate, tamanhos (json), fotos, destaque, novidade, disponivel, controla_estoque, estoque, estoque_minimo', 'Todos leem os ativos · admin altera', 'categorias, produto_adicionais, pedido_itens, favoritos'],
      ['adicionais', 'Extras cobrados à parte (bacon extra, cheddar...).', 'nome, preco, disponivel, ordem', 'Todos leem · admin altera', 'produto_adicionais'],
      ['produto_adicionais', 'Liga cada produto aos adicionais que ele aceita.', 'produto_id, adicional_id', 'Todos leem · admin altera', 'produtos, adicionais'],
      ['campanhas', 'Destaques da seção "Explorar" (Combos do mês, Se beber não dirija...).', 'slug, titulo, chamada, capa_url, video_url, produtos (lista), ativo', 'Todos leem · admin altera', 'produtos'],
      ['bairros', 'Bairros atendidos e a taxa de entrega de cada um.', 'nome, taxa, ativo', 'Todos leem · admin altera', '—']
    ]],
    ['Clientes e contas', 'clientes', [
      ['perfis', 'Dados de cada conta e o papel dela (cliente, entregador, cozinha, admin). Criado sozinho no cadastro.', 'id (= usuário do login), nome, telefone, email, papel, ativo, suspenso_motivo, foto_url, codigo_indicacao', 'Cada um lê o seu · admin lê todos · papel só muda por função do admin', 'auth.users e quase todas as tabelas'],
      ['admins_autorizados', 'Lista de e-mails que viram administrador. É a ÚNICA forma de criar admin.', 'email', 'Só pelo SQL Editor', 'perfis'],
      ['perfil_auditoria', 'Histórico de mudanças de papel e suspensões (quem mudou, quando, por quê).', 'usuario_id, alterado_por, acao, valor_anterior, valor_novo, motivo', 'Só admin lê · ninguém altera', 'perfis'],
      ['enderecos', 'Endereços de entrega salvos pelo cliente.', 'usuario_id, apelido, rua, numero, complemento, bairro, cidade, referencia', 'Só o dono', 'perfis'],
      ['favoritos', 'Produtos marcados com o coração.', 'usuario_id, produto_id', 'Só o dono', 'perfis, produtos']
    ]],
    ['Pedidos', 'pedidos', [
      ['pedidos', 'O pedido em si: cliente, tipo, endereço, pagamento, valores, status, cupom, pontos, entregador.', 'codigo, usuario_id, cliente_nome/telefone/email, tipo (entrega/retirada), endereco (json), pagamento, troco_para, subtotal, taxa_entrega, desconto, total, status, entregador_id, codigo_entrega, agendado_para, gorjeta, chave_idempotencia', 'Cliente vê os seus · equipe conforme o papel · status só muda pela função mudar_status_pedido', 'pedido_itens, pedido_eventos, avaliacoes, cupons, indicacoes, notificacoes, entrega_localizacao'],
      ['pedido_itens', 'Cada item do pedido com preço congelado no momento da compra.', 'pedido_id, produto_id, nome, tamanho, quantidade, preco_unitario, adicionais, removidos, observacao, total', 'Junto com o pedido', 'pedidos, produtos'],
      ['pedido_eventos', 'Linha do tempo do pedido: cada mudança de status, com quem fez.', 'pedido_id, status, mensagem, autor_id, autor_papel, criado_em', 'Junto com o pedido · gravado por gatilho', 'pedidos'],
      ['estoque_movimentos', 'Entradas e saídas de estoque (venda, cancelamento, ajuste manual).', 'produto_id, quantidade, tipo, pedido_id, motivo, saldo', 'Só admin', 'produtos, pedidos']
    ]],
    ['Equipe de entrega', 'equipe', [
      ['entregador_perfis', 'Perfil público do entregador que o cliente vê: foto, "sobre mim", veículo.', 'usuario_id, foto_url, sobre, veiculo_tipo, veiculo_cor, veiculo_placa, mostrar_placa', 'O entregador edita o seu · admin', 'perfis'],
      ['entregador_cursos', 'Cursos e certificados do entregador (só o admin cadastra).', 'usuario_id, nome, instituicao, concluido_em, adicionado_por', 'Admin cadastra · todos veem no perfil', 'perfis'],
      ['entrega_localizacao', 'Posição do entregador durante a entrega, para o mapa do cliente. Apagada ao terminar.', 'pedido_id, entregador_id, lat, lng, precisao, atualizado_em', 'Entregador envia · cliente do pedido lê', 'pedidos']
    ]],
    ['Fidelidade, cupons e avaliações', 'marketing', [
      ['cupons', 'Cupons de desconto com regras (valor/porcentagem, mínimo, limite de uso, validade).', 'codigo, tipo, valor, desconto_maximo, pedido_minimo, so_primeiro_pedido, limite_total, limite_por_cliente, inicio, fim, ativo', 'Validado por função · admin cria', 'pedidos'],
      ['fidelidade_config', 'Regras do programa de pontos (1 linha).', 'ativo, pontos_por_real, pontos_para_resgate, valor_resgate', 'Todos leem · admin altera', '—'],
      ['fidelidade_movimentos', 'Extrato de pontos de cada cliente (ganhou, usou, estornou).', 'usuario_id, pedido_id, pontos, tipo, descricao', 'Cliente vê o seu · gravado por gatilho', 'perfis, pedidos'],
      ['indicacao_config', 'Regras do "Indique e ganhe" (1 linha).', 'ativo, desconto_percentual, desconto_maximo, pontos_indicador', 'Todos leem · admin altera', '—'],
      ['indicacoes', 'Quem indicou quem, e se o indicado já fez o primeiro pedido.', 'indicador_id, indicado_id, codigo, status, pedido_id, pontos', 'Cada um vê as suas', 'perfis, pedidos'],
      ['avaliacoes', 'Nota do pedido, comentário e nota do entregador. Admin aprova antes de aparecer.', 'pedido_id, usuario_id, entregador_id, nota, comentario, nota_entregador, aprovada', 'Cliente avalia o seu · admin modera', 'pedidos, avaliacao_produtos'],
      ['avaliacao_produtos', 'Nota de cada produto dentro da avaliação (gera as estrelas do cardápio).', 'avaliacao_id, produto_id, nota', 'Junto com a avaliação', 'avaliacoes, produtos']
    ]],
    ['Avisos', 'avisos', [
      ['notificacoes', 'Avisos do sino (novo pedido, status mudou, avaliação nova...). Criados pelo banco.', 'usuario_id, tipo, titulo, corpo, link, pedido_id, lida', 'Cada um vê os seus · criados por gatilhos', 'perfis, pedidos'],
      ['push_inscricoes', 'Aparelhos que ativaram notificação no celular/computador.', 'usuario_id, endpoint, p256dh, auth, aparelho', 'Só o dono (por função)', 'perfis']
    ]]
  ];

  /* =====================================================================
     SEÇÕES
  ===================================================================== */
  const SECOES = [
    ['oque', 'O que é o sistema', () => `
      <p>O <b>Pão na Chapa</b> é o site de pedidos online da hamburgueria. O cliente vê o cardápio, monta o pedido, paga e acompanha a entrega em tempo real. A equipe trabalha em três painéis: <b>administrador</b>, <b>cozinha</b> e <b>entregador</b>.</p>
      ${tabela(['Quem usa', 'O que faz no site'], [
        ['Visitante', 'Vê cardápio, promoções, novidades e as políticas. Para pedir, cria conta.'],
        ['Cliente', 'Faz pedidos, acompanha cada etapa e o entregador no mapa, salva endereços e favoritos, junta pontos, usa cupons, indica amigos e avalia.'],
        ['Cozinha', 'Vê a fila de pedidos (sem dados pessoais nem valores) e marca "em preparo" e "pronto".'],
        ['Entregador', 'Pega pedidos prontos, sai para entrega, compartilha a localização e confirma a entrega com o código do cliente.'],
        ['Administrador', 'Controla tudo: cardápio, pedidos, taxas, cupons, estoque, relatórios, usuários e configurações da loja.']
      ])}
      ${nota('O site é <b>um único endereço</b>: as telas trocam pelo que vem depois do <code>#</code> na barra do navegador (ex.: <code>#cardapio</code>, <code>#conta/pedidos</code>, <code>#admin/produtos</code>).')}`],

    ['estado', 'Estado atual', () => `
      ${tabela(['Parte', 'Situação', 'Observação'], [
        ['Cardápio, carrinho e pedido', OK, 'Entrega e retirada, adicionais, tamanhos, observações, agendamento e gorjeta (ligáveis no painel).'],
        ['Acompanhamento em tempo real', OK, 'Linha do tempo do pedido, sino e mapa do entregador.'],
        ['Painéis admin, cozinha e entregador', OK, 'Permissões conferidas no banco.'],
        ['Cupons, pontos, indicação, avaliações', OK, 'Migrações 004, 005 e 007.'],
        ['Estoque e relatórios', OK, 'Migração 006.'],
        ['Notificações no celular', OK, 'Depende das chaves VAPID e da Edge Function configuradas.'],
        ['Fundo de ícones editável, cartões, menu de opções, políticas', OK, 'Migração 009 + arquivos fundo.css, opcoes.js.'],
        ['PIX automático (confirmação sem o admin)', PEND, 'Hoje o admin confirma o pagamento do PIX à mão. Etapa 7, deixada por último.'],
        ['Central de privacidade (cookies, solicitações LGPD)', PEND, 'Etapa 2 da privacidade, precisa da migração 010.'],
        ['Envio de e-mail / WhatsApp automático', NAO, 'O WhatsApp é aberto pelo próprio usuário (link wa.me).']
      ])}`],

    ['stack', 'Tecnologias', () => `
      ${tabela(['Camada', 'O que usa', 'Por quê'], [
        ['Site (frente)', 'HTML, CSS e JavaScript puro, sem framework e sem etapa de build', 'Qualquer pessoa abre e edita; publica só subindo os arquivos.'],
        ['Banco e login', 'Supabase (PostgreSQL + Auth + Storage + Realtime)', 'Banco com regras de acesso (RLS), login por e-mail e Google, arquivos de mídia e atualização em tempo real.'],
        ['Regras de negócio', 'Funções SQL no banco (RPC), gatilhos (triggers)', 'Preço, status, cupom, pontos e estoque são calculados no banco, nunca confiando no navegador.'],
        ['Notificação no aparelho', 'Web Push + Service Worker (sw.js) + Edge Function <code>enviar-push</code> (Deno)', 'Avisa o celular mesmo com o site fechado.'],
        ['Hospedagem', 'Vercel', 'Publica sozinho a cada push no GitHub.'],
        ['Código', 'GitHub', 'Histórico de versões e trabalho em dupla.'],
        ['Fontes', 'Google Fonts: <b>Big Shoulders Display</b> (títulos) e <b>Manrope</b> (texto)', 'Identidade visual do site.']
      ])}`],

    ['ambientes', 'Ambientes', () => `
      ${tabela(['Ambiente', 'Endereço', 'Uso'], [
        ['Produção', '<a href="https://hamburgueria-projeto-pi.vercel.app" target="_blank" rel="noopener">hamburgueria-projeto-pi.vercel.app</a>', 'Site que os clientes usam.'],
        ['Local', code('http://127.0.0.1:5500') + ' (Live Server do VS Code)', 'Testar antes de subir. Usa o MESMO banco da produção.'],
        ['Banco', 'Projeto Supabase (URL em ' + code('js/config.js') + ')', 'Painel do Supabase: SQL Editor, Auth, Storage, Edge Functions.']
      ])}
      ${nota('Como o ambiente local usa o banco de verdade, <b>pedidos de teste aparecem para a equipe</b>. Cancele-os depois de testar.', 'cuidado')}`],

    ['estrutura', 'Estrutura de arquivos', () => `
      ${tabela(['Arquivo', 'Função'], [
        [code('index.html'), 'Esqueleto único: topo, menu, área das páginas (#app), rodapé, barra do celular, janela e scripts.'],
        [code('css/style.css'), 'Visual principal do site inteiro (cores, tipografia, componentes, celular).'],
        [code('css/fundo.css'), 'Fundo de ícones, cartões brancos, painéis, vitrine e botão de voltar ao topo.'],
        [code('css/opcoes.css'), 'Menu lateral de opções, páginas de políticas e esta documentação.'],
        [code('js/config.js'), 'Endereço do Supabase e chave pública (publishable) + chave pública VAPID.'],
        [code('js/padrao.js'), 'Desenha o fundo de ícones com a cor do painel (roda antes da página aparecer).'],
        [code('js/dados.js'), 'Conecta no Supabase e carrega config, categorias, produtos, adicionais, campanhas, bairros e mais pedidos.'],
        [code('js/carrinho.js'), 'Carrinho salvo no navegador (localStorage).'],
        [code('js/app.js'), 'Coração do site: rotas, páginas, login, conta, carrinho, checkout, pedido, rodapé.'],
        [code('js/admin.js'), 'Painel do administrador (#admin/...).'],
        [code('js/cozinha.js'), 'Painel da cozinha (#cozinha).'],
        [code('js/entregador.js'), 'Painel do entregador (#entregador) e perfil público.'],
        [code('js/notificacoes.js'), 'Sino e inscrição de notificações no aparelho.'],
        [code('js/qr.js'), 'Gera o QR code do código de entrega, sem biblioteca externa.'],
        [code('js/animacoes.js'), 'Animações de entrada, parallax e efeitos do carrinho (só visual).'],
        [code('js/vitrine-cliente.js'), 'Cardápio no fim das telas do cliente, minimizar pedidos e botão de voltar ao topo.'],
        [code('js/opcoes.js'), 'Menu de opções, páginas de políticas e o link para esta documentação.'],
        [code('js/acessibilidade.js') + ' · ' + code('css/acessibilidade.css'), 'Botão e painel de acessibilidade, "pular para o conteúdo", avisos para leitor de tela e ouvir em voz alta.'],
        [code('js/documentacao.js'), 'Esta documentação (só admins baixam).'],
        [code('sw.js'), 'Service Worker: recebe as notificações push e abre o site no toque.'],
        [code('manifest.webmanifest'), 'Permite instalar o site como app no celular.'],
        [code('supabase/schema.sql'), 'Criação inicial do banco.'],
        [code('supabase/migracoes/0NN_*.sql'), 'Mudanças do banco em ordem (rodar no SQL Editor, uma vez cada).'],
        [code('supabase/functions/enviar-push'), 'Edge Function que envia as notificações para os aparelhos.'],
        [code('ferramentas/gerar-chaves-push.html'), 'Gera o par de chaves VAPID no próprio navegador.']
      ])}
      <h3>Convenções</h3>
      <ul>
        <li>Nomes em português e sem acento no código (<code>pedidos</code>, <code>criar_pedido</code>, <code>PNC.carrinho</code>).</li>
        <li>Tudo do site fica dentro do objeto global <code>window.PNC</code> (ex.: <code>PNC.estado</code>, <code>PNC.sessao</code>, <code>PNC.paginas</code>).</li>
        <li>Novo arquivo no <code>index.html</code> leva <code>?v=NN</code>; troque o número quando mudar, para o navegador baixar de novo.</li>
        <li>Mudança de visual nova vai em arquivo próprio (<code>fundo.css</code>, <code>opcoes.css</code>) para não brigar com o <code>style.css</code>.</li>
      </ul>`],

    ['funcionamento', 'Como o site funciona', () => `
      <ol class="dt-passos">
        <li><b>Abre o <code>index.html</code>.</b> O <code>padrao.js</code> já pinta o fundo com a última cor salva no aparelho.</li>
        <li><b><code>dados.js</code> busca no Supabase</b>, ao mesmo tempo: configurações, categorias, produtos, adicionais, campanhas, bairros e os mais pedidos. Tudo fica em <code>PNC.estado</code>.</li>
        <li><b><code>app.js</code> confere o login</b> (<code>PNC.sessao</code>) e o papel da pessoa (cliente, cozinha, entregador, admin).</li>
        <li><b>Lê o <code>#</code> do endereço</b> e monta a página certa dentro de <code>&lt;main id="app"&gt;</code>. Trocar de página não recarrega o site.</li>
        <li><b>Páginas privadas</b> (conta, pedido, checkout, painéis) pedem login. Os painéis conferem o papel, e o banco confere de novo em cada ação.</li>
        <li><b>Tempo real:</b> nas telas de pedido e nos painéis, o site assina mudanças do banco (Supabase Realtime) e também confere de tempos em tempos.</li>
      </ol>
      ${tabela(['Rota', 'Página'], [
        [code('#inicio'), 'Banner, categorias, Explorar, mais pedidos, combos, promoções, sobre a casa'],
        [code('#cardapio') + ' · ' + code('#categoria/slug') + ' · ' + code('#novidades') + ' · ' + code('#explorar/slug'), 'Cardápio completo, por categoria, novidades e campanhas'],
        [code('#entrar') + ' · ' + code('#criar-conta') + ' · ' + code('#recuperar-senha'), 'Login (e-mail ou Google), cadastro e senha'],
        [code('#carrinho') + ' · ' + code('#checkout'), 'Carrinho e finalização (endereço, pagamento, cupom, pontos, agendamento, gorjeta)'],
        [code('#pedido/id'), 'Acompanhamento: linha do tempo, código/QR de entrega, mapa e entregador'],
        [code('#conta/...'), 'Pedidos, pontos, dados pessoais, endereços, indique e ganhe, favoritos'],
        [code('#politicas/...'), 'Privacidade, termos, entrega, cancelamento'],
        [code('#admin/...') + ' · ' + code('#cozinha') + ' · ' + code('#entregador'), 'Painéis da equipe'],
        [code('#docs'), 'Esta documentação (só admin)']
      ])}`],

    ['pedido', 'Fluxo do pedido', () => `
      <p>É a parte mais importante do sistema. O navegador só <b>pede</b>; quem decide preço, desconto, estoque e status é o banco.</p>
      <div class="dt-fluxo">
        <span>Cliente finaliza</span><i></i><span><code>criar_pedido</code> no banco</span><i></i><span>Aguardando confirmação</span><i></i><span>Confirmado / pagamento aprovado</span><i></i><span>Em preparo</span><i></i><span>Pronto</span><i></i><span>Aguardando entregador</span><i></i><span>Saiu para entrega</span><i></i><span>Entregue</span>
      </div>
      <h3>1. Criação</h3>
      <p>O checkout chama a função <code>criar_pedido</code>. Ela recalcula tudo pelos preços do banco (o preço do navegador é ignorado), confere loja aberta, bairro e taxa, pedido mínimo, cupom, pontos, indicação e estoque, grava o pedido e os itens e baixa o estoque. A <code>chave_idempotencia</code> impede pedido duplicado por clique duplo.</p>
      <h3>2. Etapas e quem pode mudar</h3>
      ${tabela(['De', 'Para', 'Quem pode'], [
        ['Aguardando confirmação', 'Aguardando pagamento (PIX) ou Confirmado', 'Admin'],
        ['Aguardando pagamento', 'Pagamento aprovado', 'Admin (confere o PIX)'],
        ['Confirmado / Pagamento aprovado', 'Em preparo', 'Admin ou cozinha'],
        ['Em preparo', 'Pronto', 'Admin ou cozinha'],
        ['Pronto (entrega)', 'Aguardando entregador (automático)', 'Banco'],
        ['Pronto (retirada)', 'Entregue / retirado', 'Admin ou cozinha'],
        ['Aguardando entregador', 'Saiu para entrega', 'Entregador que pegou (ou admin)'],
        ['Saiu para entrega', 'Entregue', 'Entregador, digitando o código de 4 números do cliente (ou admin)'],
        ['Aguardando confirmação / pagamento', 'Cancelado', 'O próprio cliente'],
        ['Qualquer etapa antes de entregue', 'Cancelado', 'Admin']
      ])}
      <p>Toda mudança passa por <code>mudar_status_pedido</code> (ou pelas funções do entregador), que confere o papel de quem chamou. Ninguém altera o status direto na tabela.</p>
      <h3>3. O que acontece sozinho a cada mudança (gatilhos)</h3>
      <ul>
        <li><code>pedido_eventos</code> ganha uma linha (linha do tempo, com quem fez).</li>
        <li><code>notificacoes</code> recebe avisos para o cliente e para a equipe; um Webhook chama a Edge Function <code>enviar-push</code>, que manda para os aparelhos.</li>
        <li><b>Entregue:</b> credita pontos de fidelidade e conclui a indicação.</li>
        <li><b>Cancelado:</b> devolve o estoque e estorna pontos usados.</li>
        <li><b>Saiu para entrega:</b> o entregador envia a posição (<code>entrega_localizacao</code>); ao terminar, ela é apagada.</li>
      </ul>`],

    ['banco', 'Banco de dados', () => `
      <p>Banco PostgreSQL do Supabase. As tabelas estão agrupadas por assunto. Clique num grupo para abrir ou fechar.</p>
      <div class="dt-mapa">${BANCO.map(g => `<a href="#dt-g-${g[1]}" class="dt-mapa-g" data-dt-ir="dt-g-${g[1]}"><b>${esc(g[0])}</b><small>${g[2].map(t => t[0]).join(' · ')}</small></a>`).join('')}</div>
      <h3>Como as tabelas se ligam</h3>
      <pre class="dt-pre">auth.users (login)
 └─ perfis ─┬─ enderecos · favoritos · push_inscricoes · notificacoes
            ├─ pedidos ─┬─ pedido_itens ── produtos ── categorias
            │           ├─ pedido_eventos            └─ produto_adicionais ── adicionais
            │           ├─ avaliacoes ── avaliacao_produtos
            │           ├─ entrega_localizacao
            │           ├─ fidelidade_movimentos
            │           └─ estoque_movimentos
            ├─ indicacoes (indicador → indicado)
            └─ entregador_perfis · entregador_cursos
pedidos ── cupons (cupom usado)          configuracoes · bairros · campanhas (soltas)</pre>
      ${BANCO.map(g => `<details class="dt-grupo" id="dt-g-${g[1]}" open><summary>${esc(g[0])} <small>${g[2].length} tabela${g[2].length > 1 ? 's' : ''}</small></summary>
        ${tabela(['Tabela', 'Para que serve', 'Colunas principais', 'Acesso', 'Liga com'], g[2].map(t => [code(t[0]), esc(t[1]), `<small>${esc(t[2])}</small>`, esc(t[3]), esc(t[4])]))}
      </details>`).join('')}
      <h3>Storage (arquivos)</h3>
      <p>Bucket <code>midia</code>: fotos e vídeos do cardápio, banner, campanhas, foto de perfil do cliente e do entregador. Todos veem; só admin envia mídia do cardápio; cada pessoa envia a própria foto.</p>`],

    ['funcoes', 'Funções do banco (RPC)', () => `
      <p>Funções que o site chama com <code>sb.rpc('nome', {...})</code>. Elas rodam no banco e conferem quem está chamando.</p>
      ${tabela(['Assunto', 'Funções'], [
        ['Pedido', code('criar_pedido') + ' ' + code('mudar_status_pedido') + ' ' + code('mais_pedidos') + ' ' + code('cozinha_pedidos') + ' ' + code('loja_aberta_em')],
        ['Entregador', code('entregador_painel') + ' ' + code('entregador_pegar') + ' ' + code('entregador_devolver') + ' ' + code('entregador_sair') + ' ' + code('entregador_confirmar') + ' ' + code('entregador_salvar_perfil') + ' ' + code('entregador_do_pedido') + ' ' + code('entregador_enviar_local') + ' ' + code('entregador_parar_local') + ' ' + code('localizacao_do_pedido')],
        ['Cupons e pontos', code('validar_cupom') + ' ' + code('meus_pontos') + ' ' + code('admin_listar_cupons') + ' ' + code('admin_salvar_cupom') + ' ' + code('admin_ativar_cupom') + ' ' + code('admin_salvar_fidelidade') + ' ' + code('admin_resumo_fidelidade')],
        ['Avaliações', code('avaliar_pedido') + ' ' + code('avaliacoes_publicas') + ' ' + code('notas_produtos') + ' ' + code('admin_listar_avaliacoes') + ' ' + code('admin_moderar_avaliacao')],
        ['Estoque e relatórios', code('admin_estoque_lista') + ' ' + code('admin_estoque_config') + ' ' + code('admin_estoque_movimentar') + ' ' + code('admin_estoque_historico') + ' ' + code('admin_relatorio')],
        ['Usuários', code('eh_admin') + ' ' + code('meu_papel') + ' ' + code('admin_listar_usuarios') + ' ' + code('admin_alterar_papel') + ' ' + code('admin_suspender_usuario') + ' ' + code('admin_historico_perfis') + ' ' + code('admin_entregador_perfil') + ' ' + code('admin_adicionar_curso') + ' ' + code('admin_remover_curso') + ' ' + code('salvar_minha_foto')],
        ['Notificações', code('minhas_notificacoes') + ' ' + code('marcar_notificacoes_lidas') + ' ' + code('salvar_inscricao_push') + ' ' + code('remover_inscricao_push') + ' ' + code('lembrar_agendados') + ' (pg_cron, a cada 5 min)']
      ])}`],

    ['seguranca', 'Segurança e permissões', () => `
      ${tabela(['Regra', 'Como é garantida'], [
        ['Cada cliente só vê os próprios dados', 'RLS (Row Level Security) em todas as tabelas com <code>usuario_id = auth.uid()</code>.'],
        ['Papéis (cliente, cozinha, entregador, admin)', 'Coluna <code>perfis.papel</code>, alterada só por <code>admin_alterar_papel</code>, com registro em <code>perfil_auditoria</code>.'],
        ['Quem vira admin', 'Só quem tem o e-mail em <code>admins_autorizados</code> (pelo SQL Editor). A tela do painel não cria admin.'],
        ['Preço e desconto não são manipuláveis', '<code>criar_pedido</code> recalcula tudo no banco.'],
        ['Status só muda por regra', '<code>mudar_status_pedido</code> confere a etapa e o papel.'],
        ['Cozinha não vê dados pessoais', '<code>cozinha_pedidos</code> devolve só itens e observações.'],
        ['Entregador só vê o endereço da entrega dele', 'Funções do entregador liberam nome, telefone e endereço só enquanto a entrega está com ele.'],
        ['Conta suspensa não pede', 'Gatilho <code>bloqueia_pedido_suspenso</code>.'],
        ['Chaves', 'No site só vão chaves públicas (Supabase publishable e VAPID pública). A <code>service_role</code>, a VAPID privada e o <code>PUSH_SEGREDO</code> ficam só nos Secrets da Edge Function.']
      ])}
      ${nota('<b>Nunca</b> coloque a chave <code>service_role</code>, a VAPID privada ou senhas em arquivos do site, no GitHub ou no chat.', 'perigo')}`],

    ['paineis', 'Painéis e o que dá para ver', () => `
      <h3>Administrador (<code>#admin</code>)</h3>
      ${tabela(['Seção', 'O que tem'], [
        ['Visão geral', 'Faturamento e pedidos de hoje, pedidos em andamento e gráfico dos últimos 14 dias.'],
        ['Pedidos', 'Lista em tempo real, filtros, avanço de status, cancelamento com motivo, recado ao cliente e WhatsApp do cliente.'],
        ['Produtos · Categorias · Adicionais', 'Cadastro do cardápio: fotos/vídeos, preços, promoções, tamanhos, ingredientes removíveis, ordem e disponibilidade.'],
        ['Explorar', 'Campanhas da página inicial com capa/vídeo e produtos.'],
        ['Entrega e taxas', 'Bairros atendidos e taxas.'],
        ['Cupons e pontos', 'Cupons com regras e o programa de fidelidade.'],
        ['Avaliações', 'Aprovar ou esconder avaliações.'],
        ['Estoque', 'Controle por produto, entradas/saídas e histórico.'],
        ['Relatórios', 'Vendas por período, produtos e formas de pagamento.'],
        ['Usuários', 'Mudar papel, suspender/reativar, histórico de alterações, perfil e cursos do entregador.'],
        ['Configurações', 'Loja, horários, pagamento (chave PIX), fundo do site, banner, aviso do topo, agendamento e gorjeta.'],
        ['Documentação técnica', 'Esta página.']
      ])}
      <h3>Cozinha (<code>#cozinha</code>)</h3>
      <p>Fila de pedidos para preparar com itens, adicionais, ingredientes retirados e observações. Botões "Iniciar preparo" e "Pronto". Sem telefone, endereço ou valores.</p>
      <h3>Entregador (<code>#entregador</code>)</h3>
      <p>Pedidos prontos para pegar (o primeiro que pega fica com ele), saída para entrega com localização em tempo real, confirmação pelo código de 4 números que o cliente informa (ou lendo o QR code dele com a câmera, nos aparelhos que suportam), e o próprio perfil (foto, sobre, veículo).</p>
      <h3>Cliente (<code>#conta</code>)</h3>
      <p>Meus pedidos (com minimizar e "pedir de novo"), meus pontos, dados pessoais, endereços, indique e ganhe, favoritos, e o cardápio completo no fim de cada aba.</p>`],

    ['interface', 'Interface e identidade visual', () => `
      <div class="dt-cores">${[['--preto', '#0E0D0B', 'Topo, rodapé, áreas de cinema'], ['--creme', '#F6F2EA', 'Fundo de leitura'], ['--branco', '#FFFFFF', 'Cartões'], ['--tinta', '#1A1714', 'Texto'], ['--amarelo', '#F5B800', 'Botão principal, destaques'], ['--dourado', '#C9A24B', 'Rótulos pequenos'], ['--vermelho', '#D7261E', 'Promoção, favorito, padrão do fundo'], ['--verde', '#1F8A4C', 'Sucesso, entregue']].map(c => `<div><i style="background:${c[1]}"></i><b>${c[0]}</b><small>${c[1]} · ${c[2]}</small></div>`).join('')}</div>
      ${tabela(['Elemento', 'Regra'], [
        ['Títulos', '<b>Big Shoulders Display</b>, maiúsculas, peso 800–900.'],
        ['Texto', '<b>Manrope</b> 400–700.'],
        ['Cartões', 'Branco, cantos arredondados (16–20 px), sombra suave.'],
        ['Fundo de ícones', 'Gerado em SVG pelo <code>padrao.js</code>; cor, força e tamanho em Configurações › Fundo do site.'],
        ['Celular', 'Abaixo de 900 px: barra inferior (Início, Cardápio, Carrinho, Perfil), menu ☰ e grade de 2 colunas.'],
        ['Acessibilidade', 'Foco visível amarelo, rótulos nos botões de ícone, "pular para o conteúdo", avisos para leitor de tela, botão de acessibilidade (texto, contraste, animações, leitura em voz alta...) e VLibras. Rótulos dourados em fundo claro usam #7D5E12 para passar no contraste mínimo.']
      ])}`],

    ['integracoes', 'Integrações e APIs', () => `
      ${tabela(['Integração', 'Situação', 'Para quê'], [
        ['Supabase (banco, login, storage, realtime)', OK, 'Todo o sistema.'],
        ['Login com Google (OAuth)', OK, 'Entrar sem senha. Configurado em Supabase › Auth › Providers.'],
        ['Web Push (VAPID) + Edge Function', OK, 'Notificação no aparelho. Secrets: VAPID_PUBLICA, VAPID_PRIVADA, VAPID_EMAIL, PUSH_SEGREDO.'],
        ['pg_cron', OK, 'Lembrete de pedidos agendados a cada 5 minutos.'],
        ['WhatsApp (links wa.me)', OK, 'Contato com a loja e com o cliente. Não envia nada sozinho.'],
        ['Vercel', OK, 'Hospedagem, publicação automática a cada push.'],
        ['GitHub', OK, 'Repositório ' + code('Caiobas12345/Hamburgueria-projeto') + '.'],
        ['VLibras (Governo Federal)', OK, 'Tradutor de Libras. Script em <code>index.html</code>, carregado de vlibras.gov.br. O cliente pode esconder no painel de acessibilidade.'],
        ['jsDelivr / Google Fonts', OK, 'Biblioteca do Supabase e fontes.'],
        ['API própria', NAO, 'O site fala direto com o Supabase.'],
        ['Gateway de pagamento / PIX automático', NAO, 'Pendente (etapa 7).'],
        ['E-mail automático / analytics / marketing', NAO, 'Não usados.']
      ])}`],

    ['deploy', 'Versionamento e deploy', () => `
      <ol class="dt-passos">
        <li>Edite os arquivos no computador (pasta <code>Hamburgueria-projeto</code>) e teste com o Live Server.</li>
        <li>Antes de substituir arquivos recebidos, confira com <code>git diff --ignore-cr-at-eol --stat</code> se não vai apagar trabalho de outra pessoa.</li>
        <li>Suba: <code>git add …</code> · <code>git commit -m "…"</code> · <code>git push</code>. Se recusar com "fetch first", rode <code>git pull</code> antes.</li>
        <li>A Vercel publica sozinha em cerca de 1 minuto. Abra o site e dê Ctrl+F5.</li>
        <li><b>Banco:</b> migração nova vai em <code>supabase/migracoes/</code> e é rodada à mão no SQL Editor, na ordem dos números. Todas podem rodar de novo sem estragar nada.</li>
      </ol>
      ${nota('Nunca use <code>git push --force</code>: apaga o trabalho do outro desenvolvedor.', 'perigo')}`],

    ['operacao', 'Operação e manutenção', () => `
      ${tabela(['Situação', 'O que fazer'], [
        ['Cadastrar ou mudar produto, preço, promoção', 'Painel › Produtos.'],
        ['Fechar a loja na hora', 'Painel › Configurações › "Recebendo pedidos pelo site" desligado.'],
        ['Mudar cor do fundo de ícones', 'Painel › Configurações › Fundo do site.'],
        ['Criar novo administrador', 'SQL Editor: ' + code("insert into public.admins_autorizados (email) values ('email@exemplo.com');") + ' e a pessoa sai e entra de novo.'],
        ['Tornar alguém cozinha ou entregador', 'Painel › Usuários › mudar papel.'],
        ['Confirmar pagamento PIX', 'Painel › Pedidos › "Pagamento aprovado" depois de conferir no banco.'],
        ['Site não mostra mudança nova', 'Ctrl+F5; confira se o push subiu e se o <code>?v=</code> do arquivo foi trocado.'],
        ['Notificação no celular não chega', 'Conferir Secrets da Edge Function, o Webhook de <code>notificacoes</code> e se o cliente ativou no aparelho.'],
        ['Erro em alguma tela', 'F12 › Console mostra o erro; o banco mostra mensagens em português.'],
        ['Backup', 'Supabase › Database › Backups (conforme o plano do projeto).']
      ])}`],

    ['roadmap', 'Roadmap e pendências', () => `
      ${tabela(['Item', 'Situação'], [
        ['Central de privacidade (cookies, preferências de aviso, solicitações LGPD, tela no admin) — migração 010', PEND],
        ['Segurança da conta (trocar senha, sair de todos os aparelhos)', PEND],
        ['Políticas: nome do responsável pelos dados e prazo de guarda dos pedidos', PEND],
        ['PIX automático (confirmação sem o admin) — etapa 7', PEND],
        ['Tema escuro do site', PEND],
        ['Acessibilidade: revisar tamanho mínimo de toque (44 px) dos botões pequenos no celular', PEND]
      ])}`],

    ['testes', 'Testes', () => `
      <p>Antes de subir uma mudança, teste no computador <b>e</b> no celular (ou no modo celular do F12):</p>
      <ul class="dt-check">
        <li>Abrir início, cardápio, uma categoria e um produto.</li>
        <li>Adicionar ao carrinho, finalizar um pedido de teste e acompanhar.</li>
        <li>Mudar o status pelo admin e pela cozinha; ver o sino atualizar.</li>
        <li>Entrar como entregador, pegar, sair e confirmar com o código.</li>
        <li>Entrar como cliente comum e conferir que <b>não</b> abre <code>#admin</code>, <code>#cozinha</code> nem <code>#docs</code>.</li>
        <li>F12 › Console sem erros vermelhos.</li>
        <li>Cancelar os pedidos de teste no final.</li>
      </ul>`],

    ['checklist', 'Checklist do novo dev', () => `
      <ul class="dt-check">
        <li>Pedir acesso ao repositório no GitHub e ao projeto no Supabase e na Vercel.</li>
        <li>Clonar o repositório e abrir com o Live Server.</li>
        <li>Ler esta documentação, principalmente <b>Fluxo do pedido</b> e <b>Segurança</b>.</li>
        <li>Pedir para incluírem seu e-mail em <code>admins_autorizados</code> (se for administrar).</li>
        <li>Fazer um pedido de teste de ponta a ponta e cancelar no final.</li>
        <li>Combinar com a equipe antes de mexer no banco; toda mudança vira uma migração nova numerada.</li>
        <li>Nunca subir chaves secretas.</li>
      </ul>`],

    ['manter', 'Como manter esta documentação', () => `
      <p>O conteúdo fica em <code>js/documentacao.js</code>, na lista <code>SECOES</code> (texto) e <code>BANCO</code> (tabelas). A cada mudança importante:</p>
      <ol class="dt-passos">
        <li>Atualize a seção correspondente (e a tabela em <code>BANCO</code>, se mexeu no banco).</li>
        <li>Acrescente uma linha no <b>Histórico de alterações</b>.</li>
        <li>Troque <code>VERSAO</code> e <code>ATUALIZADO</code> no começo do arquivo.</li>
      </ol>`],

    ['historico', 'Histórico de alterações', () => `
      ${tabela(['Versão / migração', 'O que mudou'], [
        ['schema.sql', 'Base: perfis, cardápio, configurações, bairros, endereços, favoritos, pedidos, itens e eventos.'],
        ['001', 'Papéis (cliente, entregador, cozinha, admin), suspensão de conta e auditoria.'],
        ['002', '10 status do pedido, regras de quem muda cada etapa, proteção contra pedido duplicado, fila da cozinha sem dados pessoais.'],
        ['003', 'Painel do entregador, código de entrega, perfil público e cursos.'],
        ['004', 'Cupons e programa de fidelidade.'],
        ['005', 'Avaliações com moderação e notas dos produtos.'],
        ['006', 'Estoque e relatórios.'],
        ['007', 'Pedido agendado, gorjeta, foto de perfil, indique e ganhe.'],
        ['008', 'Notificações (sino e celular) e localização do entregador.'],
        ['009', 'Fundo de ícones com cor, força e tamanho editáveis.'],
        ['Visual (dez/2026)', 'Cartões brancos, painéis arredondados, cardápio nas telas do cliente, minimizar pedidos, voltar ao topo.'],
        ['Acessibilidade (dez/2026)', 'Botão e painel de acessibilidade, VLibras, pular para o conteúdo, contraste dos rótulos e página de Acessibilidade nas políticas.'],
        ['Navegação (dez/2026)', 'Menu do painel com rolagem, aba ativa sempre visível no celular, índice da documentação em gaveta com rolagem própria e botões só com ícone.'],
        ['Doc ' + VERSAO + ' (' + ATUALIZADO + ')', 'Menu de opções, páginas de políticas e esta documentação técnica.']
      ])}`]
  ];

  /* =====================================================================
     TELA
  ===================================================================== */
  const CHAVE = 'pnc_docs_pref';
  let pref = { indice: true, tema: 'claro' };
  try { pref = Object.assign(pref, JSON.parse(localStorage.getItem(CHAVE) || '{}')); } catch (e) { /* ignora */ }
  const guardar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(pref)); } catch (e) { /* ignora */ } };

  const ICONE = {
    recolher: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 10l-2 2 2 2"/></svg>',
    abrir: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M13 10l2 2-2 2"/></svg>',
    ampliar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    reduzir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>',
    tema: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 000 16z" fill="currentColor"/></svg>',
    voltar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>'
  };

  let observador = null;
  const btIndice = () => (pref.indice ? ICONE.recolher : ICONE.abrir) + `<span class="a11y-so-leitor">${pref.indice ? 'Esconder índice' : 'Mostrar índice'}</span>`;
  const btTema = () => ICONE.tema + `<span class="dt-bt-txt">Tema: ${pref.tema === 'escuro' ? 'escuro' : 'claro'}</span>`;
  const celular = () => matchMedia('(max-width: 900px)').matches;

  function render() {
    const app = document.getElementById('app');
    const S = PNC.sessao || {};
    if (!S.pronto) { app.innerHTML = '<section class="secao"><div class="caixa"><p class="carregando">Carregando...</p></div></section>'; setTimeout(() => { if (location.hash.indexOf('#docs') === 0) render(); }, 400); return; }
    if (!S.user || !(PNC.ehAdmin && PNC.ehAdmin())) {
      app.innerHTML = `<section class="secao"><div class="caixa"><div class="vazio"><h2>Acesso restrito</h2><p>A documentação técnica é só para administradores.</p><a class="btn escuro" href="#${S.user ? 'conta' : 'entrar'}">${S.user ? 'Minha conta' : 'Entrar'}</a></div></div></section>`;
      return;
    }
    // no celular o índice começa fechado (é uma gaveta por cima do texto)
    if (matchMedia('(max-width: 900px)').matches) pref.indice = false;
    app.innerHTML = `<section class="dt${pref.indice ? '' : ' sem-indice'}${pref.tema === 'escuro' ? ' escuro' : ''}" id="dt">
      <div class="dt-veu" data-dt="indice" aria-hidden="true"></div>
      <aside class="dt-lado" id="dtLado" aria-label="Índice da documentação">
        <button type="button" class="dt-fechar" data-dt="indice" aria-label="Fechar índice"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        <div class="dt-marca"><b>Pão na Chapa</b><span>Documentação técnica</span><a href="#admin/visao">${ICONE.voltar} Voltar ao painel</a></div>
        <input class="dt-busca" type="search" placeholder="Buscar no índice" aria-label="Buscar no índice" id="dtBusca">
        <nav class="dt-indice" id="dtIndice">${SECOES.map((s, i) => `<a href="#dt-${s[0]}" data-dt-ir="dt-${s[0]}"><em>${i + 1}.</em> ${esc(s[1])}</a>`).join('')}</nav>
        <p class="dt-versao">Versão ${VERSAO} · ${ATUALIZADO}</p>
      </aside>
      <div class="dt-area">
        <div class="dt-barra">
          <button type="button" class="dt-bt dt-so-icone" data-dt="indice" data-dt-barra>${btIndice()}</button>
          <span class="dt-esp"></span>
          <button type="button" class="dt-bt" data-dt="tema">${btTema()}</button>
          <button type="button" class="dt-bt" data-dt="cheia" aria-pressed="false">${ICONE.ampliar}<span class="dt-bt-txt">Ampliar</span></button>
        </div>
        <article class="dt-txt">
          <header class="dt-cab"><p class="sobre">Documentação técnica</p><h1>Como o Pão na Chapa funciona</h1><p>Site, banco de dados, painéis e operação, em um só lugar.</p></header>
          ${SECOES.map((s, i) => `<section class="dt-sec" id="dt-${s[0]}"><h2><em>${i + 1}.</em> ${esc(s[1])}</h2>${s[2]()}</section>`).join('')}
        </article>
      </div>
    </section>`;
    const dtEl = app.querySelector('#dt');
    const bi = dtEl.querySelector('[data-dt-barra]');
    bi.setAttribute('aria-expanded', String(pref.indice));
    bi.setAttribute('aria-controls', 'dtLado');
    bi.title = pref.indice ? 'Esconder índice' : 'Mostrar índice';
    dtEl.querySelector('[data-dt="tema"]').title = 'Trocar tema claro / escuro';
    dtEl.querySelector('[data-dt="cheia"]').title = 'Ampliar para a tela inteira';
    ligar(dtEl);
  }

  function ligar(dt) {
    const indice = dt.querySelector('#dtIndice');
    const ir = id => {
      const alvo = document.getElementById(id);
      if (!alvo) return;
      if (alvo.tagName === 'DETAILS') alvo.open = true;
      alvo.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    };
    dt.addEventListener('click', e => {
      const a = e.target.closest('[data-dt-ir]');
      if (a) {
        e.preventDefault();
        // no celular fecha a gaveta antes (ela trava a rolagem) e depois rola até a seção
        if (celular() && a.closest('.dt-indice')) { pref.indice = false; aplicar(); requestAnimationFrame(() => ir(a.dataset.dtIr)); }
        else ir(a.dataset.dtIr);
        return;
      }
      const b = e.target.closest('[data-dt]');
      if (!b) return;
      if (b.dataset.dt === 'indice') { pref.indice = !pref.indice; if (!celular()) guardar(); aplicar(); }
      if (b.dataset.dt === 'tema') { pref.tema = pref.tema === 'escuro' ? 'claro' : 'escuro'; guardar(); aplicar(); }
      if (b.dataset.dt === 'cheia') {
        const on = !document.body.classList.contains('dt-cheia');
        document.body.classList.toggle('dt-cheia', on);
        b.setAttribute('aria-pressed', String(on));
        b.innerHTML = on ? ICONE.reduzir + '<span class="dt-bt-txt">Reduzir</span>' : ICONE.ampliar + '<span class="dt-bt-txt">Ampliar</span>';
      }
    });
    function aplicar() {
      dt.classList.toggle('sem-indice', !pref.indice);
      dt.classList.toggle('escuro', pref.tema === 'escuro');
      const bi = dt.querySelector('[data-dt-barra]');
      bi.setAttribute('aria-expanded', String(pref.indice));
      bi.title = pref.indice ? 'Esconder índice' : 'Mostrar índice';
      bi.innerHTML = btIndice();
      dt.querySelector('[data-dt="tema"]').innerHTML = btTema();
      // no celular o índice é uma gaveta: trava a rolagem da página por trás
      document.body.classList.toggle('travado', celular() && pref.indice);
    }
    // busca no índice
    dt.querySelector('#dtBusca').addEventListener('input', e => {
      const t = e.target.value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      indice.querySelectorAll('a').forEach(a => { a.hidden = !!t && a.textContent.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').indexOf(t) < 0; });
    });
    // marca no índice a seção que está na tela
    if (observador) observador.disconnect();
    if ('IntersectionObserver' in window) {
      observador = new IntersectionObserver(ents => {
        ents.forEach(en => {
          if (!en.isIntersecting) return;
          indice.querySelectorAll('a').forEach(a => a.classList.toggle('on', a.dataset.dtIr === en.target.id));
        });
      }, { rootMargin: '-20% 0px -70% 0px' });
      dt.querySelectorAll('.dt-sec').forEach(s => observador.observe(s));
    }
  }

  // sair da documentação desliga a tela cheia
  addEventListener('hashchange', () => { if (location.hash.indexOf('#docs') !== 0) document.body.classList.remove('dt-cheia', 'travado'); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const dt = document.getElementById('dt');
    if (dt && celular() && !dt.classList.contains('sem-indice')) { const b = dt.querySelector('[data-dt-barra]'); if (b) { b.click(); b.focus(); } return; }
    if (document.body.classList.contains('dt-cheia')) { const b = document.querySelector('[data-dt="cheia"]'); if (b) b.click(); }
  });

  PNC.documentacao = { render };
})();
