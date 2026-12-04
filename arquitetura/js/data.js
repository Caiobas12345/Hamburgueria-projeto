/* =====================================================================
   PÃO NA CHAPA · Restaurante digital — dados da experiência
   Tudo aqui descreve o sistema REAL (tabelas, funções, gatilhos e regras
   exportados do banco em 04/12/2026). Pedidos, nomes e valores mostrados
   na simulação são fictícios. Nada aqui se conecta ao Supabase.
===================================================================== */
window.PNC3D = window.PNC3D || {};

(function (P) {
  /* ---------- departamentos (posição no restaurante: x, z) ---------- */
  P.DEPTS = [
    {
      id: 'salao', nome: 'Salão', tech: 'Frontend · HTML, CSS e JavaScript', pos: [0, 14], tam: [34, 13], cor: 0xc9a24b,
      oque: 'O site que o cliente usa: cardápio, carrinho, checkout e acompanhamento do pedido. É a vitrine: mostra e anota, mas não decide preço nem permissões.',
      itens: [
        'HTML, CSS e JavaScript puros, sem framework.',
        'Publicado pela Vercel, direto do GitHub.',
        'Página única: o que vem depois do # decide a tela (#cardapio, #carrinho, #checkout, #pedido/ID).',
        'O carrinho fica guardado no próprio navegador (localStorage) e funciona sem login.',
        'Ver o cardápio não exige conta; finalizar o pedido exige.',
        'Conversa com o Supabase pela biblioteca supabase-js, usando a chave pública do js/config.js.'
      ],
      analogia: 'O salão e o cardápio do restaurante: bonito e organizado, mas o caixa e as receitas ficam lá dentro.',
      frase: 'O site é só a vitrine; as regras ficam no servidor.'
    },
    {
      id: 'recepcao', nome: 'Recepção', tech: 'Supabase Auth · JWT · OAuth', pos: [-27, 14], tam: [16, 13], cor: 0x3b82c4,
      oque: 'Responde à pergunta "quem é você?". Confere e-mail e senha, ou o login do Google, e entrega um crachá digital.',
      itens: [
        'Login por e-mail e senha ou pela conta Google.',
        'Depois do login, o navegador recebe um token JWT: um crachá assinado com o ID da pessoa.',
        'O crachá vai junto em toda chamada ao banco, que lê o ID com auth.uid().',
        'O login Google usa o padrão OAuth: o Google confirma a identidade e o site nunca vê a senha.',
        'No cadastro, o gatilho ao_salvar_usuario cria a linha da pessoa na tabela perfis.',
        'Nenhuma senha fica no código do projeto.'
      ],
      analogia: 'O porteiro que confere o documento e entrega um crachá.',
      frase: 'Não guardamos senha no nosso código: o Supabase Auth cuida disso.'
    },
    {
      id: 'admin', nome: 'Central administrativa', tech: 'Painel #admin', pos: [27, 14], tam: [16, 13], cor: 0x8b5cf6,
      oque: 'O escritório da hamburgueria: de onde a loja controla o sistema.',
      itens: [
        'Cardápio, preços, pedidos, cupons, estoque, usuários e relatórios.',
        'Recebe os pedidos novos na hora, com som.',
        'Aceita, confirma o PIX à mão, despacha, cancela com motivo e manda recado ao cliente.',
        'Só vira admin quem está na tabela admins_autorizados e tem o e-mail confirmado.',
        'Cada ação do painel é conferida no banco pela função eh_admin(): nas políticas RLS ou nas funções admin_*.'
      ],
      analogia: 'O escritório do dono, com a porta trancada.',
      frase: 'Ninguém vira admin pelo site: só pelo banco, com o e-mail confirmado.'
    },
    {
      id: 'rls', nome: 'Central de segurança', tech: 'RLS · Row Level Security', pos: [-27, -3], tam: [16, 13], cor: 0x22a06b,
      oque: 'Responde à pergunta "o que você pode ver?". Em cada consulta, o banco olha linha por linha e só entrega o que a regra permite.',
      itens: [
        'Política "pedidos: ver": a linha aparece se usuario_id = auth.uid() ou se quem pede é admin.',
        'O cliente vê só os próprios pedidos, endereços e pontos.',
        'O admin tem acesso administrativo, conferido pela função eh_admin().',
        'Cozinha e entregador não leem a tabela de pedidos: usam funções que entregam só o necessário.',
        'Ninguém insere, apaga ou muda status direto na tabela de pedidos.'
      ],
      analogia: 'O garçom que só entrega a sua comanda, mesmo que você peça a de todo mundo.',
      frase: 'O Auth diz quem você é; o RLS decide o que você pode ver.'
    },
    {
      id: 'gerencia', nome: 'Gerência', tech: 'Funções RPC · SQL no servidor', pos: [-9, -3], tam: [16, 13], cor: 0xd7261e,
      oque: 'O gerente rigoroso. O site só faz pedidos; funções escritas em SQL, dentro do banco, conferem tudo e decidem.',
      itens: [
        'criar_pedido busca os preços na tabela produtos e recalcula tudo: tamanho, adicionais, promoção, taxa do bairro, cupom, pontos e gorjeta.',
        'O navegador manda só produtos, quantidades e escolhas. Preço vindo do navegador não é usado.',
        'Também confere se a loja está aberta, o estoque e o pedido duplicado (chave de idempotência).',
        'mudar_status_pedido só aceita o próximo passo certo e confere se o seu perfil pode dar esse passo.',
        'Do entregador: entregador_pegar, entregador_sair e entregador_confirmar.',
        'Do painel: admin_relatorio, admin_salvar_cupom, admin_estoque_movimentar, entre outras.'
      ],
      analogia: 'O chef: você pede o prato, mas quem confere a receita e os ingredientes é ele.',
      frase: 'Tudo que envolve dinheiro ou permissão passa por uma função no servidor.'
    },
    {
      id: 'realtime', nome: 'Central de comunicação', tech: 'Supabase Realtime · WebSocket', pos: [9, -3], tam: [16, 13], cor: 0x06b6d4,
      oque: 'Uma conexão sempre aberta entre o banco e as telas. Quando um pedido muda, o Supabase avisa na hora.',
      itens: [
        'Usa WebSocket: a conexão fica aberta e a página não precisa recarregar.',
        'Tabelas publicadas no Realtime: pedidos e notificacoes.',
        'O painel do admin apita quando entra pedido novo.',
        'O cliente vê a linha do tempo do pedido avançar sozinha.',
        'Por garantia, as telas também conferem os dados de tempos em tempos.'
      ],
      analogia: 'A campainha da cozinha, que toca sozinha quando chega comanda nova.',
      frase: 'O painel apita sozinho e o cliente vê o status mudar ao vivo.'
    },
    {
      id: 'cozinha', nome: 'Cozinha', tech: 'Painel #cozinha · cozinha_pedidos()', pos: [27, -3], tam: [16, 13], cor: 0xf26b1d,
      oque: 'A tela da cozinha recebe os pedidos aceitos e controla o preparo.',
      itens: [
        'Recebe os pedidos pela função cozinha_pedidos().',
        'Vê itens, adicionais, retiradas, agendamentos e observações.',
        'Não recebe telefone, endereço nem valores do cliente.',
        'Marca "em preparo" e "pronto" pela função mudar_status_pedido.',
        'Pedido de entrega marcado como pronto passa sozinho para "aguardando entregador".'
      ],
      analogia: 'O cozinheiro recebe a comanda com o lanche, não com o endereço do freguês.',
      frase: 'A cozinha recebe só o necessário para preparar.'
    },
    {
      id: 'storage', nome: 'Central de arquivos', tech: 'Supabase Storage · bucket midia', pos: [-27, -20], tam: [16, 13], cor: 0x64748b,
      oque: 'O depósito de fotos e vídeos do projeto.',
      itens: [
        'Tudo fica no bucket midia, com até 50 MB por arquivo.',
        'Só o admin envia fotos e vídeos do cardápio.',
        'O cliente só envia a própria foto, na pasta clientes/<id dele>.',
        'O entregador só envia a própria foto, na pasta entregadores/<id dele>.',
        'As imagens do cardápio são públicas para quem visita o site.'
      ],
      analogia: 'O depósito de fotos do cardápio, com uma chave para cada prateleira.',
      frase: 'Até para enviar uma foto existe regra de quem pode.'
    },
    {
      id: 'banco', nome: 'Central de dados', tech: 'PostgreSQL · 28 tabelas', pos: [-9, -20], tam: [16, 13], cor: 0x2f6fde,
      oque: 'Onde tudo fica guardado: 28 tabelas ligadas entre si. Além de guardar, o banco executa funções e gatilhos sozinho.',
      itens: [
        '28 tabelas em uso: pedidos, pedido_itens, produtos, perfis, cupons, avaliacoes, notificacoes e outras.',
        'As ligações (chaves estrangeiras) mantêm tudo coerente: um item sempre pertence a um pedido.',
        'Gatilhos rodam sozinhos: antes_de_criar_pedido_codigo gera o código de entrega, ao_atualizar_pedido grava o histórico e notif_pedido_novo avisa a loja.',
        'O usuário logado vem do Supabase Auth (auth.users), ligado a perfis, pedidos e endereços.',
        'A estrutura evolui pelas migrações 001 a 009, sem apagar dados.'
      ],
      analogia: 'A despensa organizada, com um gerente que anota tudo o que entra e sai.',
      frase: 'O banco não só guarda: ele também valida as regras do negócio.'
    },
    {
      id: 'notificacoes', nome: 'Central de notificações', tech: 'Webhook · Edge Function enviar-push', pos: [9, -20], tam: [16, 13], cor: 0xeab308,
      oque: 'Os avisos do sistema: o sino no site e a notificação no celular.',
      itens: [
        'Gatilhos como notif_pedido_novo e notif_pedido_mudou criam linhas na tabela notificacoes.',
        'O sino do site recebe esses avisos pelo Realtime.',
        'Webhook: quando nasce uma notificação, o banco chama sozinho a Edge Function enviar-push.',
        'A chamada leva um segredo no cabeçalho x-pnc-segredo, para provar que veio do banco.',
        'A Edge Function só roda quando é chamada (serverless) e entrega o aviso mesmo com o site fechado.',
        'No celular, o arquivo sw.js mostra a notificação.'
      ],
      analogia: 'O interfone: o banco aperta o botão e o mensageiro sai com o recado.',
      frase: 'Webhook é o banco avisando outro serviço automaticamente.'
    },
    {
      id: 'entregas', nome: 'Central de entregas', tech: 'Painel #entregador', pos: [27, -20], tam: [16, 13], cor: 0xe11d48,
      oque: 'A garagem dos entregadores e o painel de entregas.',
      itens: [
        'Vê os pedidos prontos só com o bairro e a forma de pagamento.',
        'Quem toca primeiro em "Pegar entrega" fica com ela (entregador_pegar): o banco só aceita se o pedido ainda estiver sem entregador.',
        'Só depois aparecem o endereço, o primeiro nome e o telefone do cliente.',
        '"Saí para entrega" (entregador_sair) muda o status para saiu_entrega.',
        'Confirma com o código de 4 números do cliente (entregador_confirmar). Depois de 5 erros, só a loja confirma.'
      ],
      analogia: 'O motoboy só recebe o endereço depois de assumir a corrida.',
      frase: 'Dois entregadores nunca ficam com o mesmo pedido.'
    },
    {
      id: 'mapa', nome: 'Mapa de rastreamento', tech: 'OpenStreetMap · GPS do celular', pos: [50, -6], tam: [18, 30], cor: 0x16a34a, fora: true,
      oque: 'O rastreamento do entregador no mapa, só enquanto a entrega acontece.',
      itens: [
        'Quando o entregador sai, o GPS do celular manda a posição a cada 15 segundos (entregador_enviar_local).',
        'O banco só aceita a posição de quem está fazendo aquela entrega.',
        'Só o dono do pedido (e o admin) vê a posição, pela função localizacao_do_pedido.',
        'O mapa é do OpenStreetMap: gratuito e sem chave paga.',
        'Quando a entrega termina, o gatilho apagar_local_entrega apaga a posição.'
      ],
      analogia: 'Acompanhar o motoboy pelo mapa, mas só o do seu pedido.',
      frase: 'A localização só existe durante a entrega e some quando ela termina.'
    },
    {
      id: 'github', nome: 'GitHub e migrações', tech: 'Código · migrações SQL 001 a 009', pos: [-50, -6], tam: [18, 30], cor: 0x94a3b8, fora: true,
      oque: 'A central do código e o histórico de evolução do banco.',
      itens: [
        'O código do site fica no GitHub, e a Vercel publica a partir dele.',
        'As migrações 001 a 009 são arquivos SQL que evoluem o banco etapa por etapa.',
        'Cada uma só adiciona tabelas, colunas e regras: não apaga pedidos nem clientes.',
        '001 perfis · 002 fluxo de pedidos · 003 entregadores · 004 cupons e fidelidade · 005 avaliações · 006 estoque e relatórios · 007 extras · 008 notificações e localização · 009 ajustes.'
      ],
      analogia: 'As plantas da reforma do restaurante, uma para cada etapa da obra.',
      frase: 'Cada evolução do banco virou um arquivo versionado no GitHub.'
    }
  ];
  P.dept = id => P.DEPTS.find(d => d.id === id);

  /* ---------- as 28 tabelas em uso (nomes reais) ---------- */
  P.TABELAS = [
    'pedidos', 'pedido_itens', 'pedido_eventos', 'produtos', 'categorias', 'adicionais', 'produto_adicionais',
    'perfis', 'perfil_auditoria', 'admins_autorizados', 'enderecos', 'favoritos', 'bairros', 'configuracoes',
    'campanhas', 'cupons', 'fidelidade_config', 'fidelidade_movimentos', 'indicacao_config', 'indicacoes',
    'avaliacoes', 'avaliacao_produtos', 'estoque_movimentos', 'entregador_perfis', 'entregador_cursos',
    'entrega_localizacao', 'notificacoes', 'push_inscricoes'
  ];
  /* ligações reais (chaves estrangeiras entre tabelas do projeto) */
  P.LIGACOES = [
    ['pedido_itens', 'pedidos'], ['pedido_itens', 'produtos'], ['pedido_eventos', 'pedidos'],
    ['produtos', 'categorias'], ['produto_adicionais', 'produtos'], ['produto_adicionais', 'adicionais'],
    ['favoritos', 'produtos'], ['pedidos', 'cupons'], ['pedidos', 'indicacoes'],
    ['fidelidade_movimentos', 'pedidos'], ['indicacoes', 'pedidos'], ['avaliacoes', 'pedidos'],
    ['avaliacao_produtos', 'avaliacoes'], ['avaliacao_produtos', 'produtos'], ['estoque_movimentos', 'pedidos'],
    ['estoque_movimentos', 'produtos'], ['entrega_localizacao', 'pedidos'], ['notificacoes', 'pedidos']
  ];
  /* tabelas ligadas ao usuário do Supabase Auth (auth.users) — exemplos reais */
  P.LIGACOES_AUTH = ['perfis', 'pedidos', 'enderecos', 'notificacoes'];

  /* ---------- conexões visuais entre os setores (o caminho dos dados) ---------- */
  P.CONEXOES = [
    ['salao', 'recepcao'], ['salao', 'gerencia'], ['recepcao', 'gerencia'], ['gerencia', 'banco'],
    ['rls', 'banco'], ['rls', 'gerencia'], ['banco', 'realtime'], ['realtime', 'admin'], ['realtime', 'cozinha'],
    ['realtime', 'salao'], ['realtime', 'entregas'], ['banco', 'notificacoes'], ['notificacoes', 'salao'],
    ['storage', 'banco'], ['entregas', 'mapa'], ['github', 'banco'], ['admin', 'gerencia'],
    ['cozinha', 'gerencia'], ['entregas', 'gerencia']
  ];

  /* ---------- simulação: um pedido do início ao fim (24 etapas) ----------
     d: setor onde acontece · comp: componente técnico · st: status do pedido (fictício)
     fx: efeito visual no restaurante · tag: etiqueta que viaja com a comanda */
  P.ETAPAS = [
    { d: 'salao', t: 'Cliente escolhe um produto', comp: 'Frontend · #cardapio', fx: 'cardapio', st: 'carrinho',
      x: 'O cardápio vem do banco (tabelas produtos e categorias). O cliente escolhe um X-Burger duplo com bacon.' },
    { d: 'salao', t: 'Produto vai para o carrinho', comp: 'carrinho.js · localStorage', fx: 'carrinho', st: 'carrinho',
      x: 'O carrinho fica guardado no próprio navegador. Funciona até sem login.' },
    { d: 'recepcao', t: 'Cliente faz login', comp: 'Supabase Auth', fx: 'login', st: 'carrinho',
      x: 'Para finalizar é preciso ter conta: e-mail e senha ou Google (OAuth).' },
    { d: 'recepcao', t: 'Auth entrega o crachá JWT', comp: 'Token JWT', fx: 'cracha', st: 'carrinho', tag: 'JWT',
      x: 'O Auth devolve um crachá assinado com o ID do cliente. Ele acompanha toda chamada ao banco.' },
    { d: 'salao', t: 'Cliente finaliza o pedido', comp: 'Frontend · #checkout', fx: 'checkout', st: 'carrinho', tag: 'JWT',
      x: 'Escolhe entrega, endereço e pagamento (aqui, cartão na entrega) e toca em finalizar.' },
    { d: 'gerencia', t: 'Navegador envia só produtos e quantidades', comp: "sb.rpc('criar_pedido')", fx: 'envio', st: 'enviando', tag: 'IDs + quantidades',
      x: 'O navegador manda IDs, quantidades e escolhas. Preço vindo do navegador não é confiável e não é usado.' },
    { d: 'gerencia', t: 'A solicitação chega à função RPC', comp: 'criar_pedido · RPC', fx: 'gerente', st: 'enviando', tag: 'IDs + quantidades',
      x: 'A função roda dentro do banco, no servidor, e sabe quem é o cliente pelo crachá.' },
    { d: 'gerencia', t: 'O gerente valida e recalcula', comp: 'criar_pedido', fx: 'recalculo', st: 'enviando', tag: 'R$ recalculado no banco',
      x: 'Busca os preços reais e soma adicionais, taxa do bairro, cupom e pontos. Confere loja aberta, estoque e pedido duplicado.' },
    { d: 'banco', t: 'PostgreSQL registra o pedido', comp: 'PostgreSQL · gatilhos', fx: 'gravar', st: 'aguardando_confirmacao', tag: 'Pedido #7F3A2C',
      x: 'Grava em pedidos, pedido_itens e pedido_eventos. O gatilho antes_de_criar_pedido_codigo gera o código de 4 números.' },
    { d: 'realtime', t: 'O Realtime comunica a novidade', comp: 'Supabase Realtime', fx: 'onda', st: 'aguardando_confirmacao', tag: 'Pedido #7F3A2C',
      x: 'A tabela pedidos mudou e as telas inscritas são avisadas. O gatilho notif_pedido_novo cria o aviso no sino do admin.' },
    { d: 'admin', t: 'O painel administrativo recebe', comp: 'Painel #admin · Realtime', fx: 'alerta', st: 'aguardando_confirmacao', tag: 'Pedido #7F3A2C',
      x: 'O painel apita e mostra o pedido novo sem recarregar a página.' },
    { d: 'admin', t: 'O administrador aceita', comp: 'mudar_status_pedido', fx: 'aceitar', st: 'confirmado', tag: 'Pedido #7F3A2C',
      x: 'Status: aguardando confirmação → confirmado. O banco confere que esse é o próximo passo e que quem pede é admin. (No PIX, antes a loja confirma o pagamento.)' },
    { d: 'cozinha', t: 'O pedido chega à cozinha', comp: 'cozinha_pedidos()', fx: 'comanda', st: 'confirmado', tag: 'Só itens e observações',
      x: 'A cozinha recebe itens e observações. Telefone, endereço e valores não vêm junto.' },
    { d: 'cozinha', t: 'Em preparo', comp: 'mudar_status_pedido', fx: 'chapa', st: 'em_preparo', tag: 'Só itens e observações',
      x: 'A cozinha marca "em preparo". Hambúrguer na chapa.' },
    { d: 'cozinha', t: 'Pronto', comp: 'mudar_status_pedido', fx: 'pronto', st: 'aguardando_entregador', tag: 'Pedido #7F3A2C',
      x: 'Marcado como pronto. Como é entrega, o banco já passa para "aguardando entregador".' },
    { d: 'entregas', t: 'Aparece no painel do entregador', comp: 'entregador_painel()', fx: 'quadro', st: 'aguardando_entregador', tag: 'Bairro: Centro',
      x: 'Os entregadores veem o pedido só com o bairro e a forma de pagamento.' },
    { d: 'entregas', t: 'O entregador assume a entrega', comp: 'entregador_pegar', fx: 'pegar', st: 'aguardando_entregador', tag: 'Bairro: Centro',
      x: 'O primeiro que toca em "Pegar entrega" fica com ela. O banco só aceita se o pedido ainda estiver sem entregador.' },
    { d: 'entregas', t: 'O sistema libera as informações', comp: 'entregador_sair', fx: 'liberar', st: 'saiu_entrega', tag: 'Endereço + telefone liberados',
      x: 'Só agora aparecem endereço, primeiro nome e telefone. Com "Saí para entrega", o status vira saiu_entrega.' },
    { d: 'mapa', t: 'O GPS começa a atualizar', comp: 'entregador_enviar_local', fx: 'gps', st: 'saiu_entrega', tag: 'Posição a cada 15 s',
      x: 'O celular do entregador manda a posição a cada 15 segundos. O banco só aceita de quem faz essa entrega.' },
    { d: 'salao', t: 'O cliente acompanha o pedido', comp: 'Realtime · localizacao_do_pedido', fx: 'acompanhar', st: 'saiu_entrega', tag: 'Só o dono do pedido vê',
      x: 'A linha do tempo avança sozinha e o mapa mostra o entregador. Só o dono do pedido vê a posição.' },
    { d: 'mapa', t: 'O entregador pede o código', comp: 'Código de 4 números', fx: 'codigo', st: 'saiu_entrega', tag: 'Código: 4 números',
      x: 'Na porta, o cliente mostra os 4 números (ou o QR) que aparecem na página do pedido.' },
    { d: 'gerencia', t: 'O código é validado', comp: 'entregador_confirmar', fx: 'validar', st: 'saiu_entrega', tag: 'Código conferido',
      x: 'O banco compara o código. Depois de 5 erros, só a loja pode confirmar a entrega pelo painel.' },
    { d: 'banco', t: 'A entrega é concluída', comp: 'status: entregue', fx: 'concluir', st: 'entregue', tag: 'Entregue',
      x: 'Pedido entregue. O gatilho fidelidade_status lança os pontos de fidelidade, quando o programa está ligado.' },
    { d: 'mapa', t: 'O rastreamento é encerrado', comp: 'gatilho apagar_local_entrega', fx: 'apagar', st: 'entregue',
      x: 'O gatilho apaga a posição do entregador. A localização só existiu durante a entrega.' }
  ];

  P.STATUS = {
    carrinho: 'No carrinho', enviando: 'Enviando ao banco', aguardando_confirmacao: 'Aguardando confirmação',
    confirmado: 'Pedido confirmado', em_preparo: 'Em preparação', aguardando_entregador: 'Aguardando entregador',
    saiu_entrega: 'Saiu para entrega', entregue: 'Entregue'
  };

  /* ---------- as 3 regras de segurança ---------- */
  P.REGRAS = [
    { n: 1, t: 'O preço não vem do navegador: o banco recalcula tudo.', d: 'gerencia', fx: 'regraPreco',
      x: 'Alguém altera o código pelo navegador e tenta mandar o X-Burger por R$ 0,01. A função criar_pedido ignora esse valor, busca o preço real na tabela produtos e recalcula o total.' },
    { n: 2, t: 'O Auth diz quem você é; o RLS decide o que você pode ver.', d: 'rls', fx: 'regraRls',
      x: 'O Cliente A, logado, tenta ler o pedido do Cliente B. O RLS confere a regra usuario_id = auth.uid() e bloqueia. O pedido dele mesmo passa normalmente.' },
    { n: 3, t: 'A chave pública é pública de propósito; a chave secreta nunca sai do Supabase.', d: 'banco', fx: 'regraChaves',
      x: 'A chave pública fica no js/config.js e sozinha não dá poder nenhum: quem decide é o RLS. A chave secreta (service_role) fica guardada no servidor e nunca vai para o site nem para o GitHub.' }
  ];

  /* ---------- roteiro do documentário ---------- */
  P.ORDEM_TOUR = ['salao', 'recepcao', 'gerencia', 'banco', 'rls', 'realtime', 'admin', 'cozinha', 'entregas', 'mapa', 'storage', 'notificacoes', 'github'];
})(window.PNC3D);
