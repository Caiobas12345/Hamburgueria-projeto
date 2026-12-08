/* =====================================================================
   PÃO NA CHAPA · Chapinha, o assistente do site (js/chapinha.js)
   Abre pelo painel de Acessibilidade → "Fale com o Chapinha".

   Como ele pensa:
   1) RESPOSTAS PRONTAS (grátis): reconhece o assunto pelas palavras da
      pergunta e responde com os dados reais do site (cardápio, preços,
      horário, carrinho, último pedido).
   2) IA DE RESERVA (Claude Haiku): só quando ele não reconhece a pergunta.
      O site chama a Edge Function "chapinha" (supabase/functions/chapinha);
      a chave da IA fica guardada lá, nunca aqui.

   Como ele fala:
   - Falas fixas tocam um MP3 gravado (assets/audio/chapinha/<nome>.mp3).
     Se o arquivo não existir, usa a voz do navegador.
   - Textos que mudam (preços, nomes, status do pedido) e as respostas da IA
     são falados com a voz do Nikolas gerada na hora (Edge Function "chapinha",
     modo "falar", via ElevenLabs). O Chapinha NUNCA usa a voz do navegador:
     se a voz falhar, ele só escreve.
===================================================================== */
(function () {
  'use strict';
  const PNC = window.PNC = window.PNC || {};
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const brl = v => (PNC.brl ? PNC.brl(v) : 'R$ ' + Number(v || 0).toFixed(2).replace('.', ','));
  const E = () => PNC.estado || {};
  const IMG = 'assets/img/chapinha/';
  const AUDIO = 'assets/audio/chapinha/';
  const reduzMov = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- falas fixas (o texto tem que ser IGUAL ao que foi gravado no MP3) ---------- */
  const FRASES = {
    ola: 'E aí! Eu sou o Chapinha, o chapeiro do Pão na Chapa. Pode perguntar que eu te ajudo!',
    quem_sou: 'Eu sou o Chapinha! Cuido da chapa aqui no Pão na Chapa e te ajudo a usar o site.',
    fazer_pedido: 'É moleza! Escolhe um lanche no cardápio, toca em adicionar, depois abre o carrinho e finaliza o pedido.',
    cardapio: 'Bora dar uma olhada no cardápio? Tem hambúrguer, porção, bebida, sobremesa e combo.',
    meu_pedido_login: 'Pra eu ver seu pedido, você precisa entrar na sua conta primeiro.',
    carrinho_vazio: 'Seu carrinho tá vazio ainda. Que tal escolher um lanche?',
    cupom: 'Tem cupom? Você coloca o código na hora de finalizar o pedido, lá no checkout.',
    conta: 'Pra criar sua conta é rapidinho: toca em Entrar, e pode usar seu e-mail ou o Google.',
    tema: 'Quer o site no modo escuro? É só tocar no botão aqui embaixo, ou escolher o tema nas Opções.',
    acessibilidade: 'Aqui na acessibilidade você aumenta a letra, liga o alto contraste e pode ouvir a página em voz alta.',
    compartilhar: 'Dá pra mandar seu carrinho pra um amigo! Abre o carrinho e toca em compartilhar.',
    cancelar: 'Se o pedido ainda tá aguardando confirmação, você mesmo cancela na página do pedido. Depois disso, fala com a gente.',
    obrigado: 'Tamo junto! Qualquer coisa, é só chamar o Chapinha.',
    tchau: 'Valeu, até a próxima! Bom apetite!',
    nao_sei: 'Essa eu não sei de cabeça. Tenta perguntar de outro jeito, ou fala com a gente.',
    ocupado: 'Tô na chapa agora, cheio de pedido! Tenta de novo mais tarde.',
    piada1: 'Sabe qual é o hambúrguer mais educado? O X-Licença!',
    piada2: 'Por que o chapeiro é o melhor da festa? Porque ele sabe virar a noite... e o hambúrguer também!',
    piada3: 'O que o pão falou pro hambúrguer? Fica tranquilo, que eu te dou cobertura!',
    danca: 'Solta o som! Hora de dançar na chapa!'
  };
  PNC.CHAPINHA_FRASES = FRASES;

  /* ---------- texto sem acento e em minúsculas, para comparar ---------- */
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

  /* ---------- ajudantes com os dados do site ---------- */
  const produtos = () => (E().produtos || []).filter(p => p.ativo !== false);
  const preco = p => (PNC.precoBase ? PNC.precoBase(p) : Number(p.preco));
  const catDe = slug => (E().categorias || []).find(c => c.slug === slug);
  const daCategoria = slug => { const c = catDe(slug); return c ? produtos().filter(p => p.categoria_id === c.id) : []; };
  const emPromo = () => produtos().filter(p => PNC.emPromo && PNC.emPromo(p));
  const linhaProduto = p => `${p.nome} (${brl(preco(p))})`;
  const lista = arr => arr.length <= 1 ? arr.join('') : arr.slice(0, -1).join(', ') + ' e ' + arr[arr.length - 1];
  const zap = () => {
    const n = (E().config || {}).whatsapp;
    if (!n) return '';
    return PNC.linkWhats ? PNC.linkWhats(n, 'Olá! Vim pelo Chapinha do site.') : 'https://wa.me/' + String(n).replace(/\D/g, '');
  };
  const botaoZap = () => zap() ? [{ rotulo: 'Chamar no WhatsApp', href: zap(), fora: true }] : [];

  /* ---------- respostas prontas ----------
     Cada assunto tem palavras-chave (regex em texto sem acento) e uma
     função que monta a resposta: { audio, texto, extra, botoes }
     - audio: nome da fala fixa (toca o MP3);   extra: texto falado pela voz do navegador depois */
  let proxPiada = Math.floor(Math.random() * 3);
  /* A ORDEM IMPORTA: o primeiro assunto que combinar responde.
     Primeiro os assuntos bem específicos (login, cupom, cancelar...), depois os gerais
     ("como faço um pedido", cardápio) e por último cumprimentos. Teste novas frases em
     PNC.chapinha.assunto('sua pergunta') no console do navegador. */
  const ASSUNTOS = [
    { id: 'danca', re: /\b(danc|rebol|bota (um )?som|solta o som|toca (uma )?musica|coloca (uma )?musica)/, r: () => ({ audio: 'danca', danca: true }) },
    { id: 'piada', re: /\b(piada|piadas|engracad|me faz rir|me faca rir|conta (uma|algo) (piada|engracad)|conta uma|anedota|charada)/, r: () => ({ audio: 'piada' + (proxPiada++ % 3 + 1) }) },
    { id: 'passeio', re: /\b(da(r)? uma volta|vamos passear|bora passear|vai passear|passear|passeia|passeio|anda pelo site|corre pelo site|da um role(zinho)?)\b/, r: () => ({ texto: 'Bora dar uma volta! Rola a página que eu vou junto.', acao3d: 'passeio' }) },
    { id: 'aparecer', re: /\b((aparece|apareca|aparecer|vem|fica) (ai|aqui|na tela|no site|pra mim|no canto|no cantinho)|vem pro site|quero te ver|sai do chat)\b/, r: () => ({ texto: 'Opa, tô aqui no cantinho da tela! Toca em mim quando precisar.', acao3d: 'aparecer' }) },
    { id: 'voltar', re: /\b(volta pro (seu )?(canto|cantinho|lugar)|pode voltar|para de passear|chega de passear|volta pra (la|ca))\b/, r: () => ({ texto: 'Beleza, tô voltando pro meu cantinho!', acao3d: 'voltar' }) },
    { id: 'sumir', re: /\b(some|sumir|suma|se esconde|esconde|sai da tela|guarda o chapinha|desaparece|desaparecer)\b/, r: () => ({ texto: 'Tá bom, vou me esconder. Quando quiser, é só falar: Chapinha, aparece aqui!', acao3d: 'sumir' }) },
    { id: 'roupa', re: /\b(modo (natal|festa|brasil|copa|normal)|roupa (de natal|de festa|normal)|gorro|papai noel|chapeu de festa|camisa do brasil|tira (o gorro|o chapeu|a fantasia|a roupa)|volta (pro|ao) normal)\b/, r: t => {
      const qual = /natal|gorro|papai noel/.test(t) && !/tira/.test(t) ? 'natal' : /festa/.test(t) && !/tira/.test(t) ? 'festa' : /brasil|copa/.test(t) && !/tira/.test(t) ? 'brasil' : '';
      PNC.chap3d.roupa(qual);
      return { texto: { natal: 'Ho ho ho! Modo Natal ligado!', festa: 'Chapéu de festa na cabeça! Bora comemorar!', brasil: 'Camisa do Brasil vestida! Bora torcer!', '': 'Pronto, voltei pra minha roupa de chapeiro!' }[qual], acao3d: 'aparecer' };
    } },
    { id: 'quem', re: /\b(quem e voce|quem e vc|quem voce e|seu nome|voce e quem|quem e o chapinha|o que voce faz|voce e um robo|voce e uma ia)\b/, r: () => ({ audio: 'quem_sou' }) },
    { id: 'cancelar', re: /\b(cancel|desist|desfazer o pedido|mudar (o|meu) pedido|trocar (o|meu) pedido|alterar (o|meu) pedido)/, r: () => ({ audio: 'cancelar', botoes: [{ rotulo: 'Meus pedidos', href: '#conta/pedidos' }].concat(botaoZap()) }) },
    { id: 'meu_pedido', re: /\b(meu pedido|meus pedidos|ultimo pedido|status do pedido|acompanh|cade|onde (esta|ta) (o )?(meu|minha)|chegando|demorando|ja saiu|saiu (pra|para) entrega|vai chegar|quando chega)/, r: meuPedido },
    { id: 'conta', re: /\b(login|logar|loga|entrar|entro|cadastr|senha|registr|cri(o|ar) (uma |minha )?conta|abrir (uma )?conta|minha conta|fazer (uma )?conta|perfil|meu endereco|meus enderecos|mudar (o |meu )?endereco|trocar (o |meu )?endereco|sair da conta|trocar de conta|google)/, r: () => ({ audio: 'conta', botoes: [PNC.sessao && PNC.sessao.user ? { rotulo: 'Minha conta', href: '#conta' } : { rotulo: 'Entrar', href: '#entrar' }] }) },
    { id: 'cupom', re: /\b(cupom|cupons|codigo de desconto|codigo promocional|voucher)\b/, r: () => ({ audio: 'cupom', botoes: [{ rotulo: 'Ir pro carrinho', href: '#carrinho' }] }) },
    { id: 'compartilhar', re: /\b(compartilh|mandar (o |meu )?carrinho|enviar (o |meu )?carrinho|carrinho (pra|para) (um |meu )?amig)/, r: () => ({ audio: 'compartilhar', botoes: [{ rotulo: 'Abrir o carrinho', href: '#carrinho' }] }) },
    { id: 'tema', re: /\b(tema|modo escuro|modo noturno|dark mode|modo claro|tela escura|fundo escuro|site escuro|(deixar|deixo|fica|ficar) (o site )?escuro|cor do site)\b/, r: () => ({ audio: 'tema', botoes: [{ rotulo: 'Trocar o tema agora', acao: 'tema' }] }) },
    { id: 'acessibilidade', re: /\b(acessib|letra maior|aument(o|ar) (a )?letra|tamanho da letra|fonte maior|texto maior|contraste|ler a pagina|leitura|voz alta|enxergo|nao enxergo|cego|daltonism|libras|surdo)/, r: () => ({ audio: 'acessibilidade', botoes: [{ rotulo: 'Abrir a acessibilidade', acao: 'a11y' }] }) },
    { id: 'pagamento', re: /\b(pag(a|o|ar|amento|amentos)|pix|cartao|credito|debito|dinheiro|troco|maquininha|vale refeicao)\b/, r: pagamento },
    { id: 'minimo', re: /\b(pedido minimo|valor minimo|minimo)\b/, r: minimo },
    { id: 'entrega', re: /\b(entrega|entregam|entregar|frete|taxa|bairro|delivery|motoboy|retira|retirada|buscar (ai|no local|na loja)|tempo de entrega|quanto tempo)/, r: entrega },
    { id: 'horario', re: /\b(horario|aberto|aberta|abre|abrem|fecha que|que horas fecha|fecham|fechado|funcionando|que horas|funciona hoje|funcionam)/, r: horario },
    { id: 'contato', re: /\b(whatsapp|whats|zap|telefone|contato|atendente|falar com (alguem|uma pessoa|humano|o dono|a loja)|endereco da loja|onde fica|onde voces ficam|localizacao|instagram)/, r: contato },
    { id: 'promocoes', re: /\b(promo|promocao|promocoes|desconto|oferta|barganha)/, r: promocoes },
    { id: 'combos', re: /\bcombo/, r: combos },
    { id: 'barato', re: /\b(barat|mais em conta|economic|menor preco|pouco dinheiro)/, r: barato },
    { id: 'recomenda', re: /\b(recomenda|sugest|sugere|indica (um|algum)|me indica|mais pedid|mais vendid|o melhor|qual (e )?o melhor|famos|carro chefe|o que eu peco|o que pedir|o que voce pediria)/, r: recomenda },
    { id: 'carrinho', re: /\b(carrinho|sacola|cesta)\b/, r: carrinho },
    { id: 'fazer_pedido', re: /\b(como (eu )?(faco|faz|fazer|consigo fazer|consigo) (um |o |meu )?(pedido|pedir|compra)|como (eu )?(peco|pedir|compro|comprar|encomendo)|fazer (um )?pedido|(pra|para) pedir|quero pedir|quero comprar|quero fazer um pedido|como funciona o site|como (eu )?uso o site)/, r: () => ({ audio: 'fazer_pedido', botoes: [{ rotulo: 'Abrir o cardápio', href: '#cardapio' }, { rotulo: 'Ver o carrinho', href: '#carrinho' }] }) },
    { id: 'cardapio', re: /\b(cardapio|menu|o que (voces )?tem|o que tem (pra|para) comer|quais (sao os )?lanches|opcoes de lanche|lista de lanches)/, r: () => ({ audio: 'cardapio', extra: categoriasTexto(), botoes: [{ rotulo: 'Abrir o cardápio', href: '#cardapio' }] }) },
    { id: 'obrigado', re: /\b(obrigad|valeu|vlw|brigad|agradeco)/, r: () => ({ audio: 'obrigado' }) },
    { id: 'tchau', re: /\b(tchau|ate mais|ate logo|ate a proxima|falou|flw)\b/, r: () => ({ audio: 'tchau' }) },
    { id: 'ola', re: /^(oi+|ola|opa|eai|e ai|eae|salve|bom dia|boa tarde|boa noite|hey|hello|fala)\b/, r: () => ({ audio: 'ola' }) }
  ];

  function categoriasTexto() {
    const cats = (E().categorias || []).filter(c => produtos().some(p => p.categoria_id === c.id)).map(c => c.nome);
    return cats.length ? 'Hoje tem: ' + lista(cats) + '.' : '';
  }
  function carrinho() {
    const c = PNC.carrinho;
    const itens = c ? c.itens() : [];
    if (!itens.length) return { audio: 'carrinho_vazio', botoes: [{ rotulo: 'Abrir o cardápio', href: '#cardapio' }] };
    const qtd = itens.reduce((s, i) => s + (i.qtd || 1), 0);
    return { texto: `Seu carrinho tem ${qtd} ${qtd === 1 ? 'item' : 'itens'}, somando ${brl(c.subtotal())}. Quer finalizar?`, botoes: [{ rotulo: 'Abrir o carrinho', href: '#carrinho' }] };
  }
  function promocoes() {
    const ps = emPromo().sort((a, b) => preco(a) - preco(b));
    if (!ps.length) return { texto: 'Agora não tem nenhum lanche com preço de promoção, mas dá uma olhada na aba de Promoções que sempre aparece novidade.', botoes: [{ rotulo: 'Ver promoções', href: '#categoria/promocoes' }] };
    return { texto: `Tá rolando promoção! ${lista(ps.slice(0, 3).map(p => `${p.nome} de ${brl(p.preco)} por ${brl(preco(p))}`))}.`, botoes: ps.slice(0, 3).map(p => ({ rotulo: p.nome, produto: p.id })).concat([{ rotulo: 'Ver todas', href: '#categoria/promocoes' }]) };
  }
  function combos() {
    const ps = daCategoria('combos').sort((a, b) => preco(a) - preco(b));
    if (!ps.length) return { texto: 'Agora não tem combo no cardápio. Mas dá pra montar o seu: um lanche, uma porção e uma bebida!', botoes: [{ rotulo: 'Abrir o cardápio', href: '#cardapio' }] };
    return { texto: `Tem ${ps.length} ${ps.length === 1 ? 'combo' : 'combos'}! O mais em conta é o ${linhaProduto(ps[0])}.`, botoes: ps.slice(0, 2).map(p => ({ rotulo: p.nome, produto: p.id })).concat([{ rotulo: 'Ver combos', href: '#categoria/combos' }]) };
  }
  function barato() {
    const hs = daCategoria('hamburgueres');
    const base = (hs.length ? hs : produtos()).slice().sort((a, b) => preco(a) - preco(b));
    if (!base.length) return { audio: 'cardapio', botoes: [{ rotulo: 'Abrir o cardápio', href: '#cardapio' }] };
    const p = base[0];
    return { texto: `O ${hs.length ? 'hambúrguer' : 'item'} mais em conta é o ${linhaProduto(p)}.`, botoes: [{ rotulo: 'Ver ' + p.nome, produto: p.id }] };
  }
  function recomenda() {
    const ids = E().maisPedidos || [];
    const p = ids.map(id => produtos().find(x => x.id === id)).find(Boolean) || daCategoria('hamburgueres')[0] || produtos()[0];
    if (!p) return { audio: 'cardapio', botoes: [{ rotulo: 'Abrir o cardápio', href: '#cardapio' }] };
    return { texto: `Se fosse eu, pedia o ${linhaProduto(p)}. ${ids.length ? 'É o que a galera mais pede!' : 'Sai quentinho da chapa!'}`, botoes: [{ rotulo: 'Ver ' + p.nome, produto: p.id }] };
  }
  function horario() {
    const aberto = PNC.abertoAgora ? PNC.abertoAgora() : null;
    const hoje = PNC.horarioHoje ? PNC.horarioHoje() : '';
    const cfg = E().config || {};
    if (aberto == null) return { texto: cfg.aceitando_pedidos === false ? 'Agora a gente não tá recebendo pedidos.' : 'A loja não cadastrou os horários ainda, mas o site tá recebendo pedidos.' };
    return { texto: (aberto ? 'Tamo aberto agora!' : 'Agora a gente tá fechado.') + (hoje ? ` Hoje o horário é ${hoje}.` : ''), botoes: aberto ? [{ rotulo: 'Fazer pedido', href: '#cardapio' }] : [] };
  }
  function entrega() {
    const c = E().config || {};
    const partes = [];
    if (c.entrega_ativa !== false) {
      const bairros = (E().bairros || []).filter(b => b.ativo !== false);
      partes.push('A gente entrega' + (c.tempo_entrega ? ` em ${c.tempo_entrega}` : '') + '.');
      if (bairros.length) {
        const taxas = bairros.map(b => Number(b.taxa)).filter(n => !isNaN(n));
        if (taxas.length) partes.push(`A taxa vai de ${brl(Math.min(...taxas))} a ${brl(Math.max(...taxas))}, depende do bairro.`);
      } else if (c.taxa_padrao != null) partes.push(`A taxa é ${brl(c.taxa_padrao)}.`);
    }
    if (c.retirada_ativa !== false) partes.push('Também dá pra retirar no balcão' + (c.tempo_retirada ? `, fica pronto em ${c.tempo_retirada}` : '') + '.');
    return { texto: partes.join(' ') || 'Agora não tem entrega nem retirada disponível.', botoes: [{ rotulo: 'Ver o carrinho', href: '#carrinho' }] };
  }
  function pagamento() {
    const pg = (E().config || {}).pagamentos || {};
    const f = [pg.pix && 'Pix', pg.cartao && 'cartão', pg.dinheiro && 'dinheiro'].filter(Boolean);
    return { texto: f.length ? `Você pode pagar com ${lista(f)}. Escolhe na hora de finalizar o pedido.` : 'As formas de pagamento aparecem na hora de finalizar o pedido.' };
  }
  function minimo() {
    const m = Number((E().config || {}).pedido_minimo || 0);
    return { texto: m > 0 ? `O pedido mínimo é ${brl(m)}.` : 'Não tem pedido mínimo, pode pedir à vontade!' };
  }
  function contato() {
    const c = E().config || {};
    const partes = [];
    if (c.endereco) partes.push(`A gente fica na ${c.endereco}.`);
    if (zap()) partes.push('Pra falar com uma pessoa, chama no WhatsApp.');
    if (!partes.length) partes.push('Os contatos ficam lá no rodapé do site.');
    const b = botaoZap();
    if (c.instagram) b.push({ rotulo: 'Instagram', href: 'https://instagram.com/' + String(c.instagram).replace(/^@|https?:\/\/(www\.)?instagram\.com\//g, ''), fora: true });
    return { texto: partes.join(' '), botoes: b };
  }
  async function meuPedido() {
    const S = PNC.sessao || {};
    if (!S.user || !PNC.sb) return { audio: 'meu_pedido_login', botoes: [{ rotulo: 'Entrar', href: '#entrar' }] };
    try {
      const { data, error } = await PNC.sb.from('pedidos').select('id,status,tipo,criado_em').eq('usuario_id', S.user.id).order('criado_em', { ascending: false }).limit(1);
      if (error) throw error;
      const p = data && data[0];
      if (!p) return { texto: 'Você ainda não fez nenhum pedido. Bora fazer o primeiro?', botoes: [{ rotulo: 'Abrir o cardápio', href: '#cardapio' }] };
      const st = PNC.rotuloStatus ? PNC.rotuloStatus(p.status, p.tipo) : p.status;
      return { texto: `Seu último pedido, o número ${p.id}, tá assim: ${st}.`, botoes: [{ rotulo: 'Ver pedido ' + p.id, href: '#pedido/' + p.id }, { rotulo: 'Todos os pedidos', href: '#conta/pedidos' }] };
    } catch (e) {
      return { texto: 'Não consegui olhar seus pedidos agora. Dá uma olhada em Minha conta.', botoes: [{ rotulo: 'Meus pedidos', href: '#conta/pedidos' }] };
    }
  }
  /* procura um produto pelo nome dentro da pergunta */
  function produtoNaPergunta(t) {
    let melhor = null, nota = 0;
    for (const p of produtos()) {
      const n = norm(p.nome);
      if (!n) continue;
      let s = 0;
      if (t.includes(n)) s = 10 + n.length;
      else {
        const pal = n.split(' ').filter(w => w.length > 3 && !['hamburguer', 'lanche', 'porcao', 'combo', 'bebida'].includes(w));
        const achou = pal.filter(w => t.includes(w)).length;
        if (achou) s = achou * 3 + (achou === pal.length ? 3 : 0);
      }
      if (s > nota) { nota = s; melhor = p; }
    }
    if (melhor) melhor = Object.assign(Object.create(melhor), { _forte: nota >= 10 });
    return nota >= 3 ? melhor : null;
  }
  function respostaProduto(p) {
    const promo = PNC.emPromo && PNC.emPromo(p);
    const desc = String(p.descricao || '').split(/(?<=[.!?])\s/)[0].slice(0, 140);
    return { texto: `${p.nome}: ${promo ? `de ${brl(p.preco)} por ${brl(preco(p))}` : brl(preco(p))}.${desc ? ' ' + desc : ''}`, botoes: [{ rotulo: 'Ver ' + p.nome, produto: p.id }] };
  }

  /* decide a resposta: assunto conhecido, produto, ou IA de reserva */
  async function responder(pergunta) {
    const t = norm(pergunta);
    if (!t) return null;
    const c = classificar(t);
    // pergunta elaborada (segurança, "por quê", frase longa...) → a IA pensa e responde o que foi perguntado de fato.
    // A resposta pronta fica de reserva se a IA estiver fora ou no limite do dia.
    if (pensarComIA(t, c)) {
      const r = await perguntarIA(pergunta);
      if (r && (r.ia || !c.assunto && !c.produto)) return r;
      return c.produto ? respostaProduto(c.produto) : c.assunto ? c.assunto.r(t) : r;
    }
    if (c.produto) return respostaProduto(c.produto);
    if (c.assunto) return c.assunto.r(t);
    return perguntarIA(pergunta);
  }
  // assuntos que sempre usam a resposta do próprio site (ações ou dados que a IA não vê)
  const SEMPRE_LOCAL = ['danca', 'piada', 'meu_pedido', 'ola', 'tchau', 'obrigado', 'passeio', 'aparecer', 'voltar', 'sumir', 'roupa'];
  const PEDE_RACIOCINIO = /\b(segur|seguranca|privacidade|confiave|confiar|confio|hacker|hackea|vaza|roub|golpe|criptograf|protegid|protege|lgpd|meus dados|guarda(m)? (o |meu |os |minha )|salva(m)? (o |meu |minha )|por ?que|porque|pq|diferenca|explica|vale a pena|compensa|opiniao|e se\b|mesmo se\b|ao inves|em vez|ou entao|comparad|qual a vantagem|serve pra que)/;
  function pensarComIA(t, c) {
    if (!c.assunto && !c.produto) return false;          // já vai pra IA de qualquer jeito
    if (c.assunto && SEMPRE_LOCAL.includes(c.assunto.id)) return false;
    return PEDE_RACIOCINIO.test(t) || t.split(' ').length > 9;
  }
  // decide o assunto sem responder (também usado para testar: PNC.chapinha.assunto('pergunta'))
  const GERAIS = ['cardapio', 'ola', 'barato', 'recomenda', 'pagamento', 'obrigado', 'tchau', 'fazer_pedido'];
  function classificar(t) {
    const prod = produtoNaPergunta(t);
    const assunto = ASSUNTOS.find(a => a.re.test(t));
    // "quanto custa o X?" ou "tem X?" → o produto ganha dos assuntos gerais
    if (prod && (!assunto || GERAIS.includes(assunto.id) || (prod._forte && ['combos', 'promocoes'].includes(assunto.id)))) return { produto: prod };
    if (assunto) return { assunto };
    if (prod) return { produto: prod };
    return {};
  }

  /* ---------- IA de reserva (Edge Function "chapinha") ---------- */
  async function perguntarIA(pergunta) {
    const reserva = { audio: 'nao_sei', botoes: [{ rotulo: 'Como fazer pedido?', pergunta: 'Como faço um pedido?' }, { rotulo: 'Cadê meu pedido?', pergunta: 'Cadê meu pedido?' }].concat(botaoZap()) };
    if (!PNC.sb || !PNC.sb.functions) return reserva;
    try {
      const historico = conversa.slice(-7, -1).map(m => ({ quem: m.quem, texto: String(m.texto).slice(0, 400) }));
      const { data, error } = await PNC.sb.functions.invoke('chapinha', { body: { pergunta: pergunta.slice(0, 300), historico, pagina: location.hash.slice(0, 60), semVoz: true } });
      // semVoz: o texto da IA chega antes; a voz é pedida logo depois (falar → falarTexto)
      if (error || !data) return reserva;
      if (data.limite) return { audio: 'ocupado' };
      if (!data.resposta) return reserva;
      const audio = typeof data.audio === 'string' && data.audio.startsWith('data:audio/mpeg;base64,') ? data.audio : '';
      return { texto: String(data.resposta).slice(0, 700), ia: true, audioUrl: audio };
    } catch (e) { return reserva; }
  }

  /* =====================================================================
     VOZ
  ===================================================================== */
  const fala = 'speechSynthesis' in window ? speechSynthesis : null;
  const ehMasculina = v => /daniel|antonio|ant[oô]nio|francisco|felipe|ricardo|fabio|humberto|julio|valerio|nicolau|male|mascul/i.test(v.name);
  /* escolhe uma voz em português (de preferência masculina) e põe o tom do Chapinha */
  PNC.vozChapinha = u => {
    u.lang = 'pt-BR';
    if (!fala) return u;
    const vozes = fala.getVoices().filter(v => /^pt(-|_)BR/i.test(v.lang));
    const v = vozes.find(ehMasculina) || vozes.find(v => /natural|online/i.test(v.name)) || vozes[0];
    if (v) u.voice = v;
    u.rate = 1.06;
    u.pitch = v && ehMasculina(v) ? 1.0 : .8;   // voz feminina fica mais grave para parecer o Chapinha
    return u;
  };
  if (fala && fala.onvoiceschanged === null) fala.onvoiceschanged = () => {};

  let mudo = false;
  try { mudo = localStorage.getItem('pnc_chapinha_mudo') === '1'; } catch (e) { /* sem armazenamento */ }
  let audioAtual = null, filaFala = 0;

  function pararVoz() {
    filaFala++;
    pararDanca();
    if (audioAtual) { audioAtual.pause(); audioAtual = null; }
    if (fala) fala.cancel();
    boca(false);
  }
  function tocarMp3(nome, id, url) {
    return new Promise(ok => {
      const a = new Audio(url || AUDIO + nome + '.mp3');
      audioAtual = a;
      let foi = false;
      const fim = tocou => { if (foi) return; foi = true; if (audioAtual === a) audioAtual = null; ok(tocou); };
      a.addEventListener('ended', () => fim(true));
      a.addEventListener('error', () => fim(false));   // arquivo ainda não gravado → voz do navegador
      a.play().then(() => { if (id === filaFala) boca(true); }).catch(() => fim(false));
    });
  }
  /* voz do Nikolas para um texto que muda: pede ao servidor (com limite) e guarda na memória
     para não gerar de novo a mesma frase. Sem voz → só o texto aparece. */
  const vozCache = new Map();
  async function vozDoServidor(texto) {
    texto = String(texto || '').replace(/\s+/g, ' ').trim().slice(0, 240);
    if (!texto || !PNC.sb || !PNC.sb.functions) return '';
    if (vozCache.has(texto)) return vozCache.get(texto);
    // já gerada numa visita anterior? fica guardada no aparelho (não gasta crédito de voz de novo)
    const guardada = await vozGuardada.pegar(texto);
    if (guardada) { vozCache.set(texto, guardada); return guardada; }
    try {
      const { data, error } = await PNC.sb.functions.invoke('chapinha', { body: { falar: texto } });
      const url = !error && data && typeof data.audio === 'string' && data.audio.startsWith('data:audio/mpeg;base64,') ? data.audio : '';
      if (url) { vozCache.set(texto, url); if (vozCache.size > 40) vozCache.delete(vozCache.keys().next().value); vozGuardada.guardar(texto, url); }
      return url;
    } catch (e) { return ''; }
  }
  /* vozes geradas guardadas no aparelho (IndexedDB), no máximo 80 frases; as mais antigas saem */
  const vozGuardada = {
    lista() { try { return JSON.parse(localStorage.getItem('pnc_vozes') || '[]'); } catch (e) { return []; } },
    async pegar(texto) { try { return (await bdUsar('readonly', st => st.get('voz:' + texto))) || ''; } catch (e) { return ''; } },
    async guardar(texto, url) {
      try {
        await bdUsar('readwrite', st => st.put(url, 'voz:' + texto));
        const l = this.lista().filter(t => t !== texto).concat(texto);
        while (l.length > 80) { const velha = l.shift(); bdUsar('readwrite', st => st.delete('voz:' + velha)).catch(() => {}); }
        localStorage.setItem('pnc_vozes', JSON.stringify(l));
      } catch (e) { /* sem espaço: tudo bem, só não guarda */ }
    }
  };
  async function falarTexto(texto, id) {
    if (!texto || id !== filaFala) return;
    const url = await vozDoServidor(texto);
    if (!url || id !== filaFala) return;
    await tocarMp3('', id, url);
  }
  async function falar(r) {
    pararVoz();
    if (mudo) { if (r.danca) dancar(); return; }
    const id = filaFala;
    if (r.audio && r.extra) vozDoServidor(r.extra);   // já vai gerando a segunda parte enquanto a primeira toca
    if (r.audio) {
      const tocou = await tocarMp3(r.audio, id);
      if (id !== filaFala) return;
      if (!tocou) await falarTexto(FRASES[r.audio], id);
    }
    if (id !== filaFala) return;
    // resposta da IA com a voz do Nikolas (gerada junto com a resposta); se não vier, pede a voz de novo
    if (!r.audio && r.audioUrl) {
      const tocou = await tocarMp3('', id, r.audioUrl);
      if (id !== filaFala) return;
      if (tocou) { boca(false); return; }
    }
    const resto = r.audio ? r.extra : (r.texto || '');
    if (resto) await falarTexto(resto, id);
    if (id === filaFala) { boca(false); if (r.danca) dancar(); }
  }

  /* boca mexendo enquanto fala (troca a imagem de boca fechada/aberta) */
  let timerBoca = null, timerPiscar = null;
  /* rosto (topo) e corpo (modo visual) trocam juntos: fechada, aberta ou piscando */
  function rostos(estado) {
    if (!painel) return;
    const r = painel.querySelector('.chp-rosto img'), c = painel.querySelector('.chp-corpo');
    if (r) r.src = IMG + estado + '.webp';
    if (c) c.src = IMG + 'corpo-' + estado + '.webp';
  }
  function boca(on) {
    if (!painel) return;
    clearInterval(timerBoca);
    painel.classList.toggle('falando', on);
    if (!on || reduzMov.matches) { rostos('fechada'); return; }
    let aberta = false;
    timerBoca = setInterval(() => { aberta = !aberta && Math.random() > .2; rostos(aberta ? 'aberta' : 'fechada'); }, 120);
  }
  function piscar() {
    clearTimeout(timerPiscar);
    if (reduzMov.matches) return;
    timerPiscar = setTimeout(() => {
      if (painel && !painel.hidden && !painel.classList.contains('falando')) {
        rostos('piscando');
        setTimeout(() => { if (!painel.classList.contains('falando')) rostos('fechada'); }, 140);
      }
      piscar();
    }, 2600 + Math.random() * 2600);
  }
  /* pré-carrega as imagens para a troca não piscar */
  ['aberta', 'piscando', 'corpo-fechada', 'corpo-aberta', 'corpo-piscando'].forEach(n => { const i = new Image(); i.src = IMG + n + '.webp'; });

  /* ---------- animações em "folha" (aceno: 12 quadros; dança: 24 quadros, 24 por segundo) ---------- */
  const FOLHAS = { aceno: { n: 12, fps: 16 }, danca: { n: 24, fps: 24 }, olhar: { n: 18, fps: 12 }, joinha: { n: 14, fps: 12 }, pulo: { n: 14, fps: 14 }, chapeu: { n: 16, fps: 12 } };
  const folhaImg = {};
  function carregarFolha(nome) {
    if (!folhaImg[nome]) { folhaImg[nome] = new Image(); folhaImg[nome].src = IMG + nome + '.webp'; }
    return folhaImg[nome];
  }
  let timerFolha = null;
  function tocarFolha(nome, duracao) {
    pararFolha();
    const tela = painel.querySelector('.chp-tela');
    const img = carregarFolha(nome), f = FOLHAS[nome];
    const ctx = tela.getContext('2d');
    let k = 0;
    const desenha = () => {
      if (!img.complete || !img.naturalWidth) return;
      const w = img.naturalWidth / f.n, h = img.naturalHeight;
      ctx.clearRect(0, 0, tela.width, tela.height);
      ctx.drawImage(img, k * w, 0, w, h, 0, 0, tela.width, tela.height);
    };
    painel.classList.add('folha');
    desenha();
    if (reduzMov.matches) { k = nome === 'danca' ? 3 : 2; img.onload = desenha; desenha(); }
    else timerFolha = setInterval(() => { k = (k + 1) % f.n; desenha(); }, 1000 / f.fps);
    if (duracao) setTimeout(() => { if (timerFolha || reduzMov.matches) pararFolha(); }, duracao);
  }
  function pararFolha() {
    clearInterval(timerFolha); timerFolha = null;
    if (painel) painel.classList.remove('folha');
  }

  /* ---------- festa: o cenário monta, o Chapinha vira DJ e a turma dança (16 s) ----------
     Vídeo: assets/video/chapinha-festa.mp4 (feito com os bonecos 3D do vídeo, sem som)
     Música: a do site (assets/audio/chapinha/festa-musica.mp3, original) ou, se a pessoa
     escolheu nas configurações, uma música guardada SÓ neste aparelho (nunca vai para o site). */
  const VIDEO_FESTA = 'assets/video/chapinha-festa.mp4';
  const MUSICA_FESTA = AUDIO + 'festa-musica.mp3';
  let musica = null, urlMusicaLocal = '', timerFesta = null;

  /* música da festa guardada no aparelho (IndexedDB) */
  const BD = { nome: 'pnc-chapinha', loja: 'arquivos' };
  function abrirBD() {
    return new Promise((ok, erro) => {
      if (!window.indexedDB) return erro(new Error('sem IndexedDB'));
      const r = indexedDB.open(BD.nome, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(BD.loja);
      r.onsuccess = () => ok(r.result);
      r.onerror = () => erro(r.error);
    });
  }
  async function bdUsar(modo, fn) {
    const db = await abrirBD();
    return new Promise((ok, erro) => {
      const tx = db.transaction(BD.loja, modo), st = tx.objectStore(BD.loja);
      const r = fn(st);
      tx.oncomplete = () => { ok(r && r.result); db.close(); };
      tx.onerror = () => { erro(tx.error); db.close(); };
    });
  }
  const musicaLocal = {
    async pegar() { try { return await bdUsar('readonly', st => st.get('musica-festa')); } catch (e) { return null; } },
    async guardar(arq) { await bdUsar('readwrite', st => st.put({ blob: arq, nome: arq.name }, 'musica-festa')); },
    async apagar() { try { await bdUsar('readwrite', st => st.delete('musica-festa')); } catch (e) { /* nada */ } }
  };
  async function fonteMusica() {
    const m = await musicaLocal.pegar();
    if (m && m.blob) {
      if (urlMusicaLocal) URL.revokeObjectURL(urlMusicaLocal);
      urlMusicaLocal = URL.createObjectURL(m.blob);
      return urlMusicaLocal;
    }
    return MUSICA_FESTA;
  }

  async function dancar() {
    pararDanca();
    painel.classList.add('dancando');
    const video = painel.querySelector('.chp-festa');
    let duracao = 16000;
    if (reduzMov.matches) {
      video.removeAttribute('src');               // sem animação: fica a imagem da festa parada
    } else {
      video.src = VIDEO_FESTA;
      video.currentTime = 0;
      video.play().catch(() => { painel.classList.add('sem-video'); tocarFolha('danca'); });
    }
    if (!mudo) {
      musica = new Audio(await fonteMusica());
      musica.volume = .8;
      musica.addEventListener('loadedmetadata', () => {
        if (musica && isFinite(musica.duration)) duracao = Math.min(30000, Math.max(8000, musica.duration * 1000));
      });
      musica.play().catch(() => { /* sem som: a festa segue */ });
    }
    // termina quando o vídeo acaba (ou depois do tempo da música, se ela for mais longa/curta)
    video.onended = () => { if (!musica || musica.ended || musica.paused) pararDanca(); else video.play().catch(() => {}); };
    if (musica) musica.addEventListener('ended', pararDanca);
    clearTimeout(timerFesta);
    timerFesta = setTimeout(() => { if (painel.classList.contains('dancando')) pararDanca(); }, mudo || reduzMov.matches ? 16000 : 31000);
  }
  function pararDanca() {
    clearTimeout(timerFesta);
    if (musica) { musica.pause(); musica = null; }
    if (!painel || !painel.classList.contains('dancando')) return;
    const video = painel.querySelector('.chp-festa');
    if (video) { video.onended = null; video.pause(); }
    painel.classList.remove('dancando', 'sem-video');
    pararFolha();
  }

  /* =====================================================================
     PAINEL DE CONVERSA
  ===================================================================== */
  let conversa = [];
  try { conversa = JSON.parse(sessionStorage.getItem('pnc_chapinha') || '[]'); } catch (e) { conversa = []; }
  const guardar = () => { try { sessionStorage.setItem('pnc_chapinha', JSON.stringify(conversa.slice(-30))); } catch (e) { /* cheio */ } };

  const RAPIDAS = ['Como faço um pedido?', 'Cadê meu pedido?', 'O que você recomenda?', 'Tem promoção?', 'Conta uma piada!', 'Dança aí, Chapinha!', 'Aparece aqui, Chapinha!', 'Vamos dar uma volta?', 'Vocês entregam?', 'Tá aberto agora?'];
  const Reconhecer = window.SpeechRecognition || window.webkitSpeechRecognition;
  const SVG_MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21M8.5 21h7"/></svg>';

  /* modo: "chat" (mensagens) ou "visual" (Chapinha de corpo inteiro + microfone). Fica salvo no aparelho. */
  let modo = 'chat';
  try { modo = localStorage.getItem('pnc_chapinha_modo') === 'visual' ? 'visual' : 'chat'; } catch (e) { /* sem armazenamento */ }

  const painel = document.createElement('section');
  painel.className = 'chp';
  painel.id = 'chapinha';
  painel.hidden = true;
  painel.setAttribute('role', 'dialog');
  painel.setAttribute('aria-modal', 'false');
  painel.setAttribute('aria-labelledby', 'chpNome');
  painel.innerHTML = `
    <header class="chp-topo">
      <div class="chp-rosto"><img src="${IMG}fechada.webp" alt="" width="64" height="64"></div>
      <div class="chp-quem"><h2 id="chpNome">Chapinha</h2><p>chapeiro do Pão na Chapa</p></div>
      <button type="button" class="chp-ic" data-chp-config aria-label="Configurações do Chapinha" aria-expanded="false" aria-controls="chpConfig"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/></svg></button>
      <button type="button" class="chp-ic" data-chp-mudo></button>
      <button type="button" class="chp-ic" data-chp-fechar aria-label="Fechar o Chapinha"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </header>
    <div class="chp-meio">
      <div class="chp-palco">
        <img class="chp-corpo" src="${IMG}corpo-fechada.webp" alt="" width="360" height="540">
        <canvas class="chp-tela" width="360" height="540" aria-hidden="true"></canvas>
        <video class="chp-festa" muted playsinline preload="none" poster="${IMG}festa-poster.webp" aria-label="O Chapinha de DJ e a turma dançando"></video>
        <button type="button" class="chp-parar" data-chp-parar>Parar a dança</button>
      </div>
      <div class="chp-legenda" aria-live="polite">
        <p class="chp-voce"></p>
        <p class="chp-fala"></p>
        <div class="chp-leg-botoes"></div>
      </div>
      <div class="chp-msgs" role="log" aria-live="polite" aria-label="Conversa com o Chapinha" tabindex="0"></div>
    </div>
    <div class="chp-rapidas" aria-label="Perguntas rápidas">${RAPIDAS.map(q => `<button type="button" data-chp-pergunta="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <div class="chp-controles">
      ${Reconhecer ? `<button type="button" class="chp-mic-grande" data-chp-mic aria-label="Falar com o Chapinha" aria-pressed="false">${SVG_MIC}<span>Toque e fale</span></button>` : ''}
      <button type="button" class="chp-ic chp-teclado" data-chp-teclado aria-label="Digitar a pergunta" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01M7 14h10"/></svg></button>
    </div>
    <form class="chp-form" autocomplete="off">
      <label class="sr-only" for="chpTexto">Escreva sua pergunta para o Chapinha</label>
      <input id="chpTexto" type="text" maxlength="300" placeholder="Pergunte pro Chapinha..." enterkeyhint="send">
      ${Reconhecer ? `<button type="button" class="chp-ic chp-mic" data-chp-mic aria-label="Falar a pergunta" aria-pressed="false">${SVG_MIC}</button>` : ''}
      <button type="submit" class="chp-enviar" aria-label="Enviar pergunta"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg></button>
    </form>
    <div class="chp-config" id="chpConfig" hidden>
      <h3>Configurações do Chapinha</h3>
      <fieldset class="chp-modos"><legend>Como você quer falar com ele?</legend>
        <label><input type="radio" name="chpModo" value="chat"><span><b>Chapinha chat</b><small>Conversa por mensagens, com histórico</small></span></label>
        <label><input type="radio" name="chpModo" value="visual"><span><b>Chapinha visual</b><small>Ele aparece inteiro e você fala pelo microfone</small></span></label>
      </fieldset>
      <fieldset class="chp-modos chp-roupas"><legend>Roupa do Chapinha</legend>
        <label><input type="radio" name="chpRoupa" value=""><span><b>Chapeiro</b><small>A roupa de sempre</small></span></label>
        <label><input type="radio" name="chpRoupa" value="natal"><span><b>Modo Natal</b><small>Gorro de Papai Noel</small></span></label>
        <label><input type="radio" name="chpRoupa" value="festa"><span><b>Modo festa</b><small>Chapéu de festa (aniversário, Ano Novo)</small></span></label>
        <label><input type="radio" name="chpRoupa" value="brasil"><span><b>Modo Brasil</b><small>Camisa amarela e verde em dia de jogo</small></span></label>
      </fieldset>
      <label class="chp-voz-op"><input type="checkbox" data-chp-3d-op><span><b>Chapinha no site</b><small>Ele fica num cantinho da tela, olhando pra onde você mexe</small></span></label>
      <label class="chp-voz-op"><input type="checkbox" data-chp-voz-op><span><b>Voz do Chapinha</b><small>Ele fala as respostas em voz alta</small></span></label>
      <div class="chp-musica-op">
        <b>Música da festa</b>
        <small data-chp-musica-nome>Música do site</small>
        <div class="chp-musica-botoes">
          <label class="chp-btn-sec">Escolher do meu aparelho<input type="file" accept="audio/*" data-chp-musica-arq class="sr-only"></label>
          <button type="button" class="chp-btn-sec" data-chp-musica-padrao hidden>Voltar para a do site</button>
        </div>
        <small class="chp-musica-aviso">Fica guardada só neste navegador. Não vai para o site.</small>
      </div>
      <button type="button" class="chp-apagar" data-chp-apagar>Apagar a conversa</button>
      <button type="button" class="chp-ok" data-chp-config-ok>Pronto</button>
    </div>`;
  document.body.appendChild(painel);
  const msgs = painel.querySelector('.chp-msgs');
  const campo = painel.querySelector('#chpTexto');
  const config = painel.querySelector('.chp-config');

  function aplicarModo() {
    painel.classList.toggle('visual', modo === 'visual');
    painel.classList.toggle('sem-mic', !Reconhecer);
    painel.querySelectorAll('[name="chpModo"]').forEach(r => { r.checked = r.value === modo; });
  }
  aplicarModo();

  function atualizarMudo() {
    const b = painel.querySelector('[data-chp-mudo]');
    b.setAttribute('aria-pressed', String(mudo));
    b.setAttribute('aria-label', mudo ? 'Ligar a voz do Chapinha' : 'Deixar o Chapinha mudo');
    b.innerHTML = mudo
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11"/></svg>';
    const op = painel.querySelector('[data-chp-voz-op]');
    if (op) op.checked = !mudo;
  }
  atualizarMudo();
  function definirMudo(v) {
    mudo = v;
    try { localStorage.setItem('pnc_chapinha_mudo', mudo ? '1' : '0'); } catch (er) { /* sem armazenamento */ }
    if (mudo) pararVoz();
    atualizarMudo();
  }

  function botoesHtml(bs) {
    if (!bs || !bs.length) return '';
    return `<div class="chp-botoes">${bs.map(b => {
      if (b.produto != null) return `<button type="button" data-produto="${Number(b.produto)}">${esc(b.rotulo)}</button>`;
      if (b.acao) return `<button type="button" data-chp-acao="${esc(b.acao)}">${esc(b.rotulo)}</button>`;
      if (b.pergunta) return `<button type="button" data-chp-pergunta="${esc(b.pergunta)}">${esc(b.rotulo)}</button>`;
      return `<a href="${esc(b.href)}"${b.fora ? ' target="_blank" rel="noopener"' : ' data-chp-ir'}>${esc(b.rotulo)}</a>`;
    }).join('')}</div>`;
  }
  function desenhar() {
    msgs.innerHTML = conversa.map(m => m.quem === 'cliente'
      ? `<p class="chp-msg eu"><span class="sr-only">Você: </span>${esc(m.texto)}</p>`
      : `<div class="chp-msg ele"><p><span class="sr-only">Chapinha: </span>${esc(m.texto)}</p>${m.ia ? '<small class="chp-ia">resposta com IA</small>' : ''}${botoesHtml(m.botoes)}</div>`).join('');
    msgs.scrollTop = msgs.scrollHeight;
    // legenda do modo visual: a última pergunta e a última resposta
    let ultChp = -1;
    for (let i = conversa.length - 1; i >= 0; i--) if (conversa[i].quem === 'chapinha') { ultChp = i; break; }
    const ch = conversa[ultChp], eu = ultChp > 0 && conversa[ultChp - 1].quem === 'cliente' ? conversa[ultChp - 1] : null;
    painel.querySelector('.chp-voce').textContent = eu ? 'Você: ' + eu.texto : '';
    painel.querySelector('.chp-fala').textContent = ch ? ch.texto : '';
    painel.querySelector('.chp-leg-botoes').innerHTML = ch ? botoesHtml(ch.botoes) : '';
  }
  function addChapinha(r, sem_voz) {
    const texto = r.audio ? FRASES[r.audio] + (r.extra ? ' ' + r.extra : '') : r.texto;
    conversa.push({ quem: 'chapinha', texto, botoes: r.botoes || [], ia: !!r.ia });
    guardar(); desenhar();
    if (r.audio === 'ola' && modo === 'visual') tocarFolha('aceno', 3200);
    if (r.acao3d) {
      // o Chapinha 3D faz a ação e fala ele mesmo, já fora do painel
      const a = r.acao3d;
      setTimeout(() => {
        if (a !== 'sumir') fechar();
        PNC.chap3d.acao(a, { texto: r.texto });
      }, a === 'sumir' ? 0 : 700);
      return;
    }
    if (!sem_voz) falar(r);
  }
  let pensando = false;
  async function enviar(texto) {
    texto = String(texto || '').trim().slice(0, 300);
    if (!texto || pensando) return;
    pararVoz();
    if (!painel.classList.contains('dancando')) pararFolha();
    conversa.push({ quem: 'cliente', texto });
    guardar(); desenhar();
    pensando = true;
    painel.classList.add('pensando');
    painel.querySelector('.chp-fala').textContent = 'Hmm, deixa eu ver...';
    painel.querySelector('.chp-leg-botoes').innerHTML = '';
    const digitando = document.createElement('p');
    digitando.className = 'chp-msg ele chp-digitando';
    digitando.innerHTML = '<span class="sr-only">Chapinha está pensando</span><i></i><i></i><i></i>';
    msgs.appendChild(digitando); msgs.scrollTop = msgs.scrollHeight;
    let r;
    try { r = await responder(texto); } catch (e) { r = null; }
    digitando.remove();
    pensando = false;
    painel.classList.remove('pensando');
    addChapinha(r || { audio: 'nao_sei' });
  }

  /* ---------- configurações ---------- */
  function abrirConfig(abre) {
    config.hidden = !abre;
    painel.classList.toggle('config-on', abre);
    painel.querySelector('[data-chp-config]').setAttribute('aria-expanded', String(abre));
    if (abre) { aplicarModo(); atualizarMudo(); mostrarMusica(); config.querySelector('[data-chp-3d-op]').checked = PNC.chap3d.ligado(); config.querySelectorAll('[name="chpRoupa"]').forEach(r => { r.checked = r.value === PNC.chap3d.roupa(); }); const r = config.querySelector('[name="chpModo"]:checked'); if (r) r.focus(); }
    else painel.querySelector('[data-chp-config]').focus();
  }
  async function mostrarMusica() {
    const m = await musicaLocal.pegar();
    const nome = config.querySelector('[data-chp-musica-nome]');
    nome.textContent = m && m.blob ? 'Do aparelho: ' + (m.nome || 'música escolhida') : 'Música do site';
    config.querySelector('[data-chp-musica-padrao]').hidden = !(m && m.blob);
  }
  config.addEventListener('change', async e => {
    if (e.target.matches('[data-chp-musica-arq]')) {
      const arq = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!arq) return;
      if (!/^audio\//.test(arq.type) || arq.size > 25 * 1024 * 1024) { if (PNC.toast) PNC.toast('Escolha um arquivo de áudio de até 25 MB.'); return; }
      try { await musicaLocal.guardar(arq); if (PNC.toast) PNC.toast('Música da festa trocada neste aparelho.'); }
      catch (er) { if (PNC.toast) PNC.toast('Não deu para guardar a música neste navegador.'); }
      return mostrarMusica();
    }
    if (e.target.name === 'chpModo') {
      modo = e.target.value === 'visual' ? 'visual' : 'chat';
      try { localStorage.setItem('pnc_chapinha_modo', modo); } catch (er) { /* sem armazenamento */ }
      painel.classList.remove('teclado');
      aplicarModo(); desenhar();
    }
    if (e.target.matches('[data-chp-voz-op]')) definirMudo(!e.target.checked);
    if (e.target.matches('[data-chp-3d-op]')) PNC.chap3d.acao(e.target.checked ? 'aparecer' : 'sumir');
    if (e.target.name === 'chpRoupa') { PNC.chap3d.roupa(e.target.value); if (e.target.value) PNC.chap3d.acao('aparecer'); }
  });

  /* ---------- abrir / fechar ---------- */
  let voltarFoco = null;
  function focoInicial() {
    const alvo = modo === 'visual' && Reconhecer ? painel.querySelector('.chp-mic-grande') : campo;
    if (alvo) alvo.focus({ preventScroll: true });
  }
  function abrir() {
    voltarFoco = document.activeElement;
    painel.hidden = false;
    aplicarModo();
    requestAnimationFrame(() => painel.classList.add('on'));
    if (!conversa.length) addChapinha({ audio: 'ola' });
    else desenhar();
    piscar();
    ultimaAcao = Date.now(); puxadas = 0; proxMov = Date.now() + 8000;
    ['olhar', 'joinha', 'pulo', 'chapeu'].forEach(carregarFolha);
    vida();
    setTimeout(focoInicial, 60);
    document.dispatchEvent(new CustomEvent('chapinha:painel', { detail: true }));
  }
  function fechar() {
    if (painel.hidden) return;
    pararVoz();
    if (ouvindo) ouvindo.stop();
    clearTimeout(timerPiscar);
    clearTimeout(timerVida);
    abrirConfig(false);
    painel.classList.remove('on');
    setTimeout(() => { painel.hidden = true; }, 200);
    document.dispatchEvent(new CustomEvent('chapinha:painel', { detail: false }));
    const a11y = document.getElementById('a11yBotao');
    const alvo = voltarFoco && voltarFoco.isConnected && voltarFoco.focus ? voltarFoco : a11y;
    if (alvo) alvo.focus({ preventScroll: true });
  }
  PNC.chapinha = {
    abrir, fechar, perguntar: t => { if (painel.hidden) abrir(); enviar(t); },
    aberto: () => !painel.hidden,
    // o Chapinha 3D usa estes dois: falar uma frase com a voz do Nikolas e abrir já ouvindo o microfone
    dizer: async texto => { if (mudo) return; pararVoz(); const id = filaFala; await falarTexto(texto, id); if (id === filaFala) boca(false); },
    ouvir: () => {
      if (painel.hidden) abrir();
      setTimeout(() => {
        const b = painel.querySelector(modo === 'visual' ? '.chp-mic-grande' : '.chp-mic') || painel.querySelector('[data-chp-mic]');
        if (b && Reconhecer && !ouvindo) microfone(b);
      }, 350);
    },
    // para testar no console: PNC.chapinha.assunto('como faço login') → "conta"
    assunto: p => { const t = norm(p), c = classificar(t); return pensarComIA(t, c) || (!c.produto && !c.assunto) ? 'IA' : c.produto ? 'produto: ' + c.produto.nome : c.assunto.id }
  };

  /* ---------- vida própria: movimentos de vez em quando e puxar conversa ----------
     - modo visual: a cada 10 a 20 s parado, faz um movimento sorteado
     - qualquer modo: depois de ~45 s sem ninguém mexer, ele puxa conversa (no máximo 2 vezes por abertura)
     - nada disso acontece com "parar animações" (os movimentos) ou com a voz desligada (só o texto aparece) */
  const MOVIMENTOS = ['olhar', 'joinha', 'pulo', 'chapeu', 'aceno'];
  const PUXAR = [
    { texto: 'Ei, você ainda tá aí? Se precisar de mim, é só chamar!' },
    { texto: 'Psiu! Quer uma dica do chapeiro? Me pergunta o que eu recomendo!', botoes: [{ rotulo: 'O que você recomenda?', pergunta: 'O que você recomenda?' }] },
    { texto: 'Tô sentindo cheiro de fome daqui... bora dar uma olhada no cardápio?', botoes: [{ rotulo: 'Abrir o cardápio', href: '#cardapio' }] },
    { texto: 'Se quiser animar, é só pedir: Chapinha, dança aí!', botoes: [{ rotulo: 'Dança aí, Chapinha!', pergunta: 'Dança aí, Chapinha!' }] }
  ];
  let ultimaAcao = Date.now(), puxadas = 0, proxPuxar = Math.floor(Math.random() * PUXAR.length), timerVida = null, proxMov = 0;
  const mexeu = () => { ultimaAcao = Date.now(); };
  ['pointerdown', 'keydown', 'input', 'focusin'].forEach(ev => painel.addEventListener(ev, mexeu, true));
  const ocupado = () => painel.hidden || pensando || ouvindo || !config.hidden || document.hidden
    || painel.classList.contains('falando') || painel.classList.contains('dancando') || painel.classList.contains('folha');
  function vida() {
    clearTimeout(timerVida);
    timerVida = setTimeout(vida, 1000);
    if (ocupado()) return;
    const parado = Date.now() - ultimaAcao;
    if (parado > 45000 && puxadas < 2 && !campo.value.trim()) {
      puxadas++; ultimaAcao = Date.now();
      const r = PUXAR[proxPuxar++ % PUXAR.length];
      addChapinha({ texto: r.texto, botoes: r.botoes || [] });
      if (modo === 'visual' && !reduzMov.matches) tocarFolha('aceno', 1500);
      return;
    }
    if (modo === 'visual' && !reduzMov.matches && Date.now() > proxMov) {
      if (proxMov) {
        const nome = MOVIMENTOS[Math.floor(Math.random() * MOVIMENTOS.length)], f = FOLHAS[nome];
        tocarFolha(nome, Math.round(f.n / f.fps * 1000));
      }
      proxMov = Date.now() + 10000 + Math.random() * 10000;
    }
  }

  /* ---------- atalho no topo do site: o rostinho do Chapinha ao lado do logo ---------- */
  (function botaoTopo() {
    const logo = document.querySelector('.topo-in .logo');
    if (!logo) return;
    const marca = document.createElement('div');
    marca.className = 'marca';
    logo.replaceWith(marca);
    marca.appendChild(logo);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chp-topo-btn';
    b.setAttribute('aria-label', 'Fale com o Chapinha');
    b.setAttribute('aria-controls', 'chapinha');
    b.title = 'Fale com o Chapinha';
    b.innerHTML = `<img src="${IMG}fechada.webp" alt="" width="48" height="48"><i aria-hidden="true"></i>`;
    marca.appendChild(b);
    b.addEventListener('click', () => {
      if (painel.hidden) abrir(); else fechar();
    });
    const img = b.querySelector('img');
    (function mexer() {
      setTimeout(() => {
        if (!reduzMov.matches && !document.hidden && painel.hidden) {
          b.classList.remove('mexe'); void b.offsetWidth; b.classList.add('mexe');
          img.src = IMG + 'piscando.webp';
          setTimeout(() => { img.src = IMG + 'fechada.webp'; }, 160);
        }
        mexer();
      }, 15000 + Math.random() * 15000);
    })();
  })();

  painel.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const t = campo.value; campo.value = ''; enviar(t); });
  painel.addEventListener('click', e => {
    const t = e.target.closest('button,a');
    if (!t) return;
    if (t.matches('[data-chp-fechar]')) return fechar();
    if (t.matches('[data-chp-config]')) return abrirConfig(config.hidden);
    if (t.matches('[data-chp-config-ok]')) return abrirConfig(false);
    if (t.matches('[data-chp-musica-padrao]')) { musicaLocal.apagar().then(mostrarMusica); return; }
    if (t.matches('[data-chp-apagar]')) {
      pararVoz(); conversa = []; guardar(); abrirConfig(false);
      addChapinha({ audio: 'ola' });
      return;
    }
    if (t.matches('[data-chp-mudo]')) return definirMudo(!mudo);
    if (t.matches('[data-chp-parar]')) return pararDanca();
    if (t.matches('[data-chp-teclado]')) {
      const on = !painel.classList.contains('teclado');
      painel.classList.toggle('teclado', on);
      t.setAttribute('aria-pressed', String(on));
      if (on) campo.focus();
      return;
    }
    if (t.matches('[data-chp-pergunta]')) return enviar(t.dataset.chpPergunta);
    if (t.matches('[data-chp-mic]')) return microfone(t);
    if (t.matches('[data-chp-acao="tema"]') && PNC.tema) { PNC.tema.alternar(); return; }
    if (t.matches('[data-chp-acao="a11y"]')) { fechar(); const b = document.getElementById('a11yBotao'); if (b) setTimeout(() => b.click(), 220); return; }
    // no celular o painel cobre a tela: ao navegar ou abrir um produto, ele sai da frente
    if ((t.matches('[data-chp-ir]') || t.matches('[data-produto]')) && innerWidth <= 900) fechar();
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || painel.hidden || !painel.contains(document.activeElement)) return;
    if (!config.hidden) abrirConfig(false); else fechar();
  });

  /* ---------- microfone (falar a pergunta) ---------- */
  let ouvindo = null;
  function microfone(b) {
    if (ouvindo) { ouvindo.stop(); return; }
    pararVoz();
    const rec = new Reconhecer();
    rec.lang = 'pt-BR';
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    ouvindo = rec;
    b.setAttribute('aria-pressed', 'true');
    painel.classList.add('ouvindo');
    campo.placeholder = 'Pode falar, tô ouvindo...';
    const rot = painel.querySelector('.chp-mic-grande span');
    if (rot) rot.textContent = 'Tô ouvindo...';
    const voce = painel.querySelector('.chp-voce');
    let final = '';
    rec.onresult = ev => {
      const r = Array.from(ev.results);
      campo.value = r.map(x => x[0].transcript).join('');
      voce.textContent = 'Você: ' + campo.value;
      if (r.length && r[r.length - 1].isFinal) final = campo.value;
    };
    rec.onend = () => {
      ouvindo = null;
      b.setAttribute('aria-pressed', 'false');
      painel.classList.remove('ouvindo');
      campo.placeholder = 'Pergunte pro Chapinha...';
      if (rot) rot.textContent = 'Toque e fale';
      if (final) { campo.value = ''; enviar(final); }
      else desenhar();
    };
    rec.onerror = () => { try { rec.stop(); } catch (e) { /* já parou */ } };
    try { rec.start(); } catch (e) { rec.onend(); }
  }

  /* ---------- Chapinha 3D solto no site (js/chapinha3d.js) ----------
     O arquivo 3D (~140 KB) só é baixado quando a pessoa liga o Chapinha no site
     ("Chapinha, aparece aqui!" ou nas configurações). A escolha fica salva no aparelho. */
  PNC.chap3d = (function () {
    let carregando = null;
    const ligado = () => { try { return localStorage.getItem('pnc_chap3d') === '1'; } catch (e) { return false; } };
    const salvar = on => { try { localStorage.setItem('pnc_chap3d', on ? '1' : '0'); } catch (e) { /* sem armazenamento */ } };
    function carregar() {
      if (window.Chapinha3D) return Promise.resolve(window.Chapinha3D);
      if (!carregando) carregando = new Promise((ok, erro) => {
        const s = document.createElement('script');
        s.src = 'js/chapinha3d.js?v=7';
        s.onload = () => (window.Chapinha3D ? ok(window.Chapinha3D) : erro(new Error('sem Chapinha3D')));
        s.onerror = () => { carregando = null; erro(new Error('não carregou')); };
        document.head.appendChild(s);
      });
      return carregando;
    }
    async function acao(nome, o) {
      if (nome === 'sumir') { salvar(false); if (window.Chapinha3D) window.Chapinha3D.acao('sumir'); return; }
      salvar(true);
      try { const C = await carregar(); await C.acao(nome, o); }
      catch (e) { if (PNC.toast) PNC.toast('Não consegui trazer o Chapinha pra tela agora.'); }
    }
    // já estava ligado: aparece quietinho depois que a página carregar
    if (ligado()) {
      const ir = () => carregar().then(C => C.acao('aparecer', { silencioso: true })).catch(() => {});
      if (document.readyState === 'complete') setTimeout(ir, 1200); else addEventListener('load', () => setTimeout(ir, 1200), { once: true });
    }
    // esconde-esconde: se colocar aqui o código de um cupom que existe no painel (ex.: 'ACHEI5'),
    // quem achar o Chapinha escondido ganha esse cupom. Vazio = só um elogio.
    const cupomEsconde = '';
    // roupa especial (só quando a pessoa escolhe): '' chapeiro, 'natal', 'festa' ou 'brasil'
    function roupa(qual) {
      if (qual === undefined) { try { return localStorage.getItem('pnc_c3_roupa') || ''; } catch (e) { return ''; } }
      try { localStorage.setItem('pnc_c3_roupa', qual || ''); } catch (e) { /* sem armazenamento */ }
      document.dispatchEvent(new CustomEvent('chapinha:roupa', { detail: qual || '' }));
      return qual || '';
    }
    return { acao, ligado, cupomEsconde, roupa };
  })();
})();
