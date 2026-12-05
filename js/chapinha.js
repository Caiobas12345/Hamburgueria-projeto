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
   - Textos que mudam (preços, nomes, respostas da IA) usam a voz do
     navegador com o tom do Chapinha (PNC.vozChapinha).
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
    ocupado: 'Tô na chapa agora, cheio de pedido! Tenta de novo mais tarde.'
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
  const ASSUNTOS = [
    { id: 'tchau', re: /\b(tchau|ate mais|ate logo|falou|flw)\b/, r: () => ({ audio: 'tchau' }) },
    { id: 'obrigado', re: /\b(obrigad|valeu|vlw|brigad|show|top demais)/, r: () => ({ audio: 'obrigado' }) },
    { id: 'quem', re: /\b(quem e voce|quem e vc|seu nome|voce e quem|chapinha)\b/, r: () => ({ audio: 'quem_sou' }) },
    { id: 'meu_pedido', re: /\b(meu pedido|meus pedidos|status|acompanh|cade|onde (esta|ta)|chegando|demor|ja saiu|saiu pra entrega)/, r: meuPedido },
    { id: 'cancelar', re: /\b(cancel|desist|mudar o pedido|trocar o pedido|alterar o pedido)/, r: () => ({ audio: 'cancelar', botoes: [{ rotulo: 'Meus pedidos', href: '#conta/pedidos' }].concat(botaoZap()) }) },
    { id: 'fazer_pedido', re: /\b(como (eu )?(faco|faz|fazer|peco|pedir|compro|comprar)|fazer (um )?pedido|quero pedir|quero comprar|como funciona)/, r: () => ({ audio: 'fazer_pedido', botoes: [{ rotulo: 'Abrir o cardápio', href: '#cardapio' }, { rotulo: 'Ver o carrinho', href: '#carrinho' }] }) },
    { id: 'compartilhar', re: /\b(compartilh|mandar (o |meu )?carrinho|enviar (o |meu )?carrinho|amigo)/, r: () => ({ audio: 'compartilhar', botoes: [{ rotulo: 'Abrir o carrinho', href: '#carrinho' }] }) },
    { id: 'carrinho', re: /\b(carrinho|sacola|cesta)\b/, r: carrinho },
    { id: 'cupom', re: /\b(cupom|cupons|codigo de desconto|voucher)\b/, r: () => ({ audio: 'cupom', botoes: [{ rotulo: 'Ir pro carrinho', href: '#carrinho' }] }) },
    { id: 'promocoes', re: /\b(promo|promocao|promocoes|desconto|oferta|barganha)/, r: promocoes },
    { id: 'combos', re: /\bcombo/, r: combos },
    { id: 'barato', re: /\b(barat|mais em conta|economic|menor preco|pouco dinheiro)/, r: barato },
    { id: 'recomenda', re: /\b(recomenda|sugest|sugere|indica|mais pedid|mais vendid|melhor|famos|carro chefe|o que eu peco)/, r: recomenda },
    { id: 'horario', re: /\b(horario|aberto|aberta|abre|fecha|funcionando|que horas|hoje tem)/, r: horario },
    { id: 'entrega', re: /\b(entrega|entregam|frete|taxa|bairro|delivery|retira|retirada|buscar no local|tempo de entrega|quanto tempo)/, r: entrega },
    { id: 'pagamento', re: /\b(pag(a|o|ar|amento)|pix|cartao|credito|debito|dinheiro|troco)\b/, r: pagamento },
    { id: 'minimo', re: /\b(pedido minimo|valor minimo|minimo)\b/, r: minimo },
    { id: 'contato', re: /\b(whatsapp|whats|zap|telefone|contato|atendente|falar com (alguem|uma pessoa|humano)|endereco|onde fica|localizacao|instagram)/, r: contato },
    { id: 'conta', re: /\b(conta|login|logar|entrar|cadastr|senha|registr|perfil)\b/, r: () => ({ audio: 'conta', botoes: [PNC.sessao && PNC.sessao.user ? { rotulo: 'Minha conta', href: '#conta' } : { rotulo: 'Entrar', href: '#entrar' }] }) },
    { id: 'tema', re: /\b(tema|escuro|noturno|dark|claro|cor do site)\b/, r: () => ({ audio: 'tema', botoes: [{ rotulo: 'Trocar o tema agora', acao: 'tema' }] }) },
    { id: 'acessibilidade', re: /\b(acessib|letra|fonte|texto maior|aumentar|contraste|ler a pagina|leitura|voz alta|enxergo|cego|daltonism)/, r: () => ({ audio: 'acessibilidade', botoes: [{ rotulo: 'Abrir a acessibilidade', acao: 'a11y' }] }) },
    { id: 'cardapio', re: /\b(cardapio|menu|lanche|lanches|o que tem|o que voces tem|opcoes|hamburguer|hamburgueres|burger)\b/, r: () => ({ audio: 'cardapio', extra: categoriasTexto(), botoes: [{ rotulo: 'Abrir o cardápio', href: '#cardapio' }] }) },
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
    const prod = produtoNaPergunta(t);
    const assunto = ASSUNTOS.find(a => a.re.test(t));
    // "quanto custa o X?" ou "tem X?" → produto ganha de assuntos genéricos
    if (prod && (!assunto || ['cardapio', 'ola', 'barato', 'recomenda', 'pagamento'].includes(assunto.id))) return respostaProduto(prod);
    if (assunto) return assunto.r(t);
    if (prod) return respostaProduto(prod);
    return perguntarIA(pergunta);
  }

  /* ---------- IA de reserva (Edge Function "chapinha") ---------- */
  async function perguntarIA(pergunta) {
    const reserva = { audio: 'nao_sei', botoes: [{ rotulo: 'Como fazer pedido?', pergunta: 'Como faço um pedido?' }, { rotulo: 'Cadê meu pedido?', pergunta: 'Cadê meu pedido?' }].concat(botaoZap()) };
    if (!PNC.sb || !PNC.sb.functions) return reserva;
    try {
      const historico = conversa.slice(-7, -1).map(m => ({ quem: m.quem, texto: String(m.texto).slice(0, 400) }));
      const { data, error } = await PNC.sb.functions.invoke('chapinha', { body: { pergunta: pergunta.slice(0, 300), historico, pagina: location.hash.slice(0, 60) } });
      if (error || !data) return reserva;
      if (data.limite) return { audio: 'ocupado' };
      if (!data.resposta) return reserva;
      return { texto: String(data.resposta).slice(0, 700), ia: true };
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
    if (audioAtual) { audioAtual.pause(); audioAtual = null; }
    if (fala) fala.cancel();
    boca(false);
  }
  function tocarMp3(nome, id) {
    return new Promise(ok => {
      const a = new Audio(AUDIO + nome + '.mp3');
      audioAtual = a;
      let foi = false;
      const fim = tocou => { if (foi) return; foi = true; if (audioAtual === a) audioAtual = null; ok(tocou); };
      a.addEventListener('ended', () => fim(true));
      a.addEventListener('error', () => fim(false));   // arquivo ainda não gravado → voz do navegador
      a.play().then(() => { if (id === filaFala) boca(true); }).catch(() => fim(false));
    });
  }
  function falarTexto(texto, id) {
    return new Promise(ok => {
      if (!fala || !texto || id !== filaFala) return ok();
      const u = PNC.vozChapinha(new SpeechSynthesisUtterance(texto));
      u.onstart = () => boca(true);
      u.onend = u.onerror = () => ok();
      fala.speak(u);
    });
  }
  async function falar(r) {
    pararVoz();
    if (mudo) return;
    const id = filaFala;
    if (r.audio) {
      const tocou = await tocarMp3(r.audio, id);
      if (id !== filaFala) return;
      if (!tocou) await falarTexto(FRASES[r.audio], id);
    }
    if (id !== filaFala) return;
    const resto = r.audio ? r.extra : (r.texto || '');
    if (resto) await falarTexto(resto, id);
    if (id === filaFala) boca(false);
  }

  /* boca mexendo enquanto fala (troca a imagem de boca fechada/aberta) */
  let timerBoca = null, timerPiscar = null;
  function boca(on) {
    const img = painel && painel.querySelector('.chp-rosto img');
    if (!img) return;
    clearInterval(timerBoca);
    painel.classList.toggle('falando', on);
    if (!on || reduzMov.matches) { img.src = IMG + 'fechada.webp'; return; }
    let aberta = false;
    timerBoca = setInterval(() => { aberta = !aberta && Math.random() > .2; img.src = IMG + (aberta ? 'aberta' : 'fechada') + '.webp'; }, 120);
  }
  function piscar() {
    clearTimeout(timerPiscar);
    if (reduzMov.matches) return;
    timerPiscar = setTimeout(() => {
      const img = painel && !painel.hidden && !painel.classList.contains('falando') && painel.querySelector('.chp-rosto img');
      if (img) { img.src = IMG + 'piscando.webp'; setTimeout(() => { if (!painel.classList.contains('falando')) img.src = IMG + 'fechada.webp'; }, 140); }
      piscar();
    }, 2600 + Math.random() * 2600);
  }
  /* pré-carrega as imagens para a troca não piscar */
  ['aberta', 'piscando'].forEach(n => { const i = new Image(); i.src = IMG + n + '.webp'; });

  /* =====================================================================
     PAINEL DE CONVERSA
  ===================================================================== */
  let conversa = [];
  try { conversa = JSON.parse(sessionStorage.getItem('pnc_chapinha') || '[]'); } catch (e) { conversa = []; }
  const guardar = () => { try { sessionStorage.setItem('pnc_chapinha', JSON.stringify(conversa.slice(-30))); } catch (e) { /* cheio */ } };

  const RAPIDAS = ['Como faço um pedido?', 'Cadê meu pedido?', 'O que você recomenda?', 'Tem promoção?', 'Vocês entregam?', 'Tá aberto agora?'];
  const Reconhecer = window.SpeechRecognition || window.webkitSpeechRecognition;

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
      <button type="button" class="chp-ic" data-chp-mudo></button>
      <button type="button" class="chp-ic" data-chp-fechar aria-label="Fechar o Chapinha"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </header>
    <div class="chp-msgs" role="log" aria-live="polite" aria-label="Conversa com o Chapinha" tabindex="0"></div>
    <div class="chp-rapidas" aria-label="Perguntas rápidas">${RAPIDAS.map(q => `<button type="button" data-chp-pergunta="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <form class="chp-form" autocomplete="off">
      <label class="sr-only" for="chpTexto">Escreva sua pergunta para o Chapinha</label>
      <input id="chpTexto" type="text" maxlength="300" placeholder="Pergunte pro Chapinha..." enterkeyhint="send">
      ${Reconhecer ? '<button type="button" class="chp-ic chp-mic" data-chp-mic aria-label="Falar a pergunta" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21M8.5 21h7"/></svg></button>' : ''}
      <button type="submit" class="chp-enviar" aria-label="Enviar pergunta"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg></button>
    </form>`;
  document.body.appendChild(painel);
  const msgs = painel.querySelector('.chp-msgs');
  const campo = painel.querySelector('#chpTexto');

  function atualizarMudo() {
    const b = painel.querySelector('[data-chp-mudo]');
    b.setAttribute('aria-pressed', String(mudo));
    b.setAttribute('aria-label', mudo ? 'Ligar a voz do Chapinha' : 'Deixar o Chapinha mudo');
    b.innerHTML = mudo
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11"/></svg>';
  }
  atualizarMudo();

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
  }
  function addChapinha(r, sem_voz) {
    const texto = r.audio ? FRASES[r.audio] + (r.extra ? ' ' + r.extra : '') : r.texto;
    conversa.push({ quem: 'chapinha', texto, botoes: r.botoes || [], ia: !!r.ia });
    guardar(); desenhar();
    if (!sem_voz) falar(r);
  }
  let pensando = false;
  async function enviar(texto) {
    texto = String(texto || '').trim().slice(0, 300);
    if (!texto || pensando) return;
    conversa.push({ quem: 'cliente', texto });
    guardar(); desenhar();
    pensando = true;
    painel.classList.add('pensando');
    const digitando = document.createElement('p');
    digitando.className = 'chp-msg ele chp-digitando';
    digitando.innerHTML = '<span class="sr-only">Chapinha está pensando</span><i></i><i></i><i></i>';
    msgs.appendChild(digitando); msgs.scrollTop = msgs.scrollHeight;
    let r;
    try { r = await responder(texto); } catch (e) { r = null; }
    await new Promise(ok => setTimeout(ok, 250));
    digitando.remove();
    pensando = false;
    painel.classList.remove('pensando');
    addChapinha(r || { audio: 'nao_sei' });
  }

  /* ---------- abrir / fechar ---------- */
  let voltarFoco = null;
  function abrir() {
    voltarFoco = document.activeElement;
    painel.hidden = false;
    requestAnimationFrame(() => painel.classList.add('on'));
    if (!conversa.length) addChapinha({ audio: 'ola' });
    else desenhar();
    piscar();
    setTimeout(() => campo.focus({ preventScroll: true }), 60);
  }
  function fechar() {
    if (painel.hidden) return;
    pararVoz();
    if (ouvindo) ouvindo.stop();
    clearTimeout(timerPiscar);
    painel.classList.remove('on');
    setTimeout(() => { painel.hidden = true; }, 200);
    const a11y = document.getElementById('a11yBotao');
    const alvo = voltarFoco && voltarFoco.isConnected && voltarFoco.focus ? voltarFoco : a11y;
    if (alvo) alvo.focus({ preventScroll: true });
  }
  PNC.chapinha = { abrir, fechar, perguntar: t => { if (painel.hidden) abrir(); enviar(t); } };

  painel.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const t = campo.value; campo.value = ''; enviar(t); });
  painel.addEventListener('click', e => {
    const t = e.target.closest('button,a');
    if (!t) return;
    if (t.matches('[data-chp-fechar]')) return fechar();
    if (t.matches('[data-chp-mudo]')) {
      mudo = !mudo;
      try { localStorage.setItem('pnc_chapinha_mudo', mudo ? '1' : '0'); } catch (er) { /* sem armazenamento */ }
      if (mudo) pararVoz();
      return atualizarMudo();
    }
    if (t.matches('[data-chp-pergunta]')) return enviar(t.dataset.chpPergunta);
    if (t.matches('[data-chp-mic]')) return microfone(t);
    if (t.matches('[data-chp-acao="tema"]') && PNC.tema) { PNC.tema.alternar(); return; }
    if (t.matches('[data-chp-acao="a11y"]')) { fechar(); const b = document.getElementById('a11yBotao'); if (b) setTimeout(() => b.click(), 220); return; }
    // no celular o painel cobre a tela: ao navegar ou abrir um produto, ele sai da frente
    if ((t.matches('[data-chp-ir]') || t.matches('[data-produto]')) && innerWidth <= 900) fechar();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !painel.hidden && painel.contains(document.activeElement)) fechar(); });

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
    let final = '';
    rec.onresult = ev => {
      const r = Array.from(ev.results);
      campo.value = r.map(x => x[0].transcript).join('');
      if (r.length && r[r.length - 1].isFinal) final = campo.value;
    };
    rec.onend = () => {
      ouvindo = null;
      b.setAttribute('aria-pressed', 'false');
      painel.classList.remove('ouvindo');
      campo.placeholder = 'Pergunte pro Chapinha...';
      if (final) { campo.value = ''; enviar(final); }
    };
    rec.onerror = () => { try { rec.stop(); } catch (e) { /* já parou */ } };
    try { rec.start(); } catch (e) { rec.onend(); }
  }
})();
