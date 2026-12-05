/* =====================================================================
   PÃO NA CHAPA · Compartilhar o carrinho
   - No carrinho, "Compartilhar carrinho" gera um link com os itens
     (ex.: para mandar no grupo da família: "é isso que vou pedir").
   - Quem abre o link (#compartilhado/...) vê os itens com os preços de
     hoje e pode pôr tudo no próprio carrinho.
   O link guarda só IDs, quantidades e escolhas (nenhum preço e nenhum dado
   pessoal além do primeiro nome de quem enviou). Nada vai para o banco.
===================================================================== */
// PAPEL NO PROJETO: só no navegador. Usa js/carrinho.js e o cardápio já carregado.
(function () {
  const PNC = (window.PNC = window.PNC || {});
  const E = PNC.estado;
  const esc = PNC.esc, brl = PNC.brl;
  const MAX_ITENS = 30;

  /* ---------- link: itens → texto curto (base64 de URL) e de volta ---------- */
  function codificar(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let bin = ''; bytes.forEach(b => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decodificar(txt) {
    try {
      const b64 = String(txt || '').replace(/-/g, '+').replace(/_/g, '/');
      const bin = atob(b64 + '==='.slice((b64.length + 3) % 4));
      const obj = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
      return obj && typeof obj === 'object' ? obj : null;
    } catch (e) { return null; }
  }

  // [SEGURANÇA] o link vem de fora: cada campo é conferido e limitado antes de usar
  const texto = (v, max) => String(v == null ? '' : v).slice(0, max);
  const inteiro = (v, min, max) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min; };
  function lerItens(obj) {
    const lista = Array.isArray(obj && obj.i) ? obj.i.slice(0, MAX_ITENS) : [];
    return lista.filter(Array.isArray).map(x => ({
      produto_id: inteiro(x[0], 0, 1e12),
      qtd: inteiro(x[1], 1, 50),
      tamanho: texto(x[2], 60),
      adicionais: Array.isArray(x[3]) ? x[3].slice(0, 20).map(a => inteiro(a, 0, 1e12)) : [],
      removidos: Array.isArray(x[4]) ? x[4].slice(0, 20).map(r => texto(r, 80)) : [],
      obs: texto(x[5], 200)
    })).filter(i => i.produto_id > 0);
  }

  const primeiroNome = () => {
    const S = PNC.sessao || {};
    const u = S.user;
    const nome = (S.perfil && S.perfil.nome) || (u && u.user_metadata && (u.user_metadata.full_name || u.user_metadata.name)) || '';
    return texto(String(nome).trim().split(/\s+/)[0], 30);
  };

  function linkDoCarrinho() {
    const itens = PNC.carrinho.itens().slice(0, MAX_ITENS).map(i => [i.produto_id, i.qtd, i.tamanho || '', i.adicionais || [], i.removidos || [], i.obs || '']);
    const n = primeiroNome();
    return location.origin + location.pathname + '#compartilhado/' + codificar(n ? { v: 1, n, i: itens } : { v: 1, i: itens });
  }

  function resumoTexto() {
    return PNC.carrinho.itens().map(i => {
      const p = PNC.produto(i.produto_id);
      return `${i.qtd}× ${p ? p.nome : 'item'}${i.tamanho ? ' (' + i.tamanho + ')' : ''}`;
    }).join('\n');
  }

  /* ---------- enviar ---------- */
  async function compartilhar() {
    if (!PNC.carrinho.itens().length) return;
    const url = linkDoCarrinho();
    const titulo = 'Meu pedido no Pão na Chapa';
    const msg = 'Olha o que eu vou pedir no Pão na Chapa:\n' + resumoTexto() + '\n\nAbra o link para ver e pedir também:';
    // no celular abre a lista de apps (WhatsApp, Instagram...)
    if (navigator.share) {
      try { await navigator.share({ title: titulo, text: msg, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    // no computador: janela com copiar link e WhatsApp
    PNC.abrirJanela(`<button class="j-fechar" type="button" data-fechar-janela aria-label="Fechar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <div class="cmp-janela"><p class="sobre">Compartilhar carrinho</p><h2>Mande para quem vai pedir junto</h2>
        <p class="sm">Quem abrir o link vê estes itens com os preços de hoje e pode colocar tudo no carrinho dele.</p>
        <pre class="cmp-lista">${esc(resumoTexto())}</pre>
        <label class="cp"><span>Link</span><input class="campo" id="cmpLink" readonly value="${esc(url)}"></label>
        <div class="cmp-botoes">
          <button type="button" class="btn amarelo" id="cmpCopiar">Copiar link</button>
          <a class="btn linha" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg + '\n' + url)}">Enviar no WhatsApp</a>
        </div></div>`, 'janela-cmp');
    const campo = document.getElementById('cmpLink');
    campo.addEventListener('focus', () => campo.select());
    document.getElementById('cmpCopiar').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(url); } catch (e) { campo.select(); document.execCommand && document.execCommand('copy'); }
      PNC.toast('Link copiado.');
    });
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-compartilhar-carrinho]')) compartilhar(); });

  /* ---------- receber (#compartilhado/...) ---------- */
  function pagina(params) {
    const app = document.getElementById('app');
    const obj = decodificar(params && params[0]);
    const itens = lerItens(obj);
    const quem = obj && obj.n ? texto(obj.n, 30) : '';
    const topo = `<section class="titulo-pag claro"><div class="caixa"><p class="sobre">Carrinho compartilhado</p>
      <h1>${quem ? esc(quem) + ' vai pedir isto' : 'Olha o que vão pedir'}</h1>
      <p class="sub">Coloque no seu carrinho para pedir igual, ou mude o que quiser antes de finalizar.</p></div></section>`;
    if (!itens.length) {
      app.innerHTML = topo + `<section class="secao curta"><div class="caixa"><p class="aviso-vazio">Este link não tem itens ou está incompleto.</p><a class="btn amarelo" href="#cardapio">Ver o cardápio</a></div></section>`;
      return;
    }
    let total = 0, indisp = 0;
    const linhas = itens.map(i => {
      const p = PNC.produto(i.produto_id);
      const unit = PNC.carrinho.precoUnit(i);
      if (unit == null) indisp++; else total += unit * i.qtd;
      const adds = (i.adicionais || []).map(id => (E.adicionais || []).find(a => a.id === id)).filter(Boolean).map(a => a.nome);
      const foto = p && (p.fotos || [])[0];
      return `<li class="cmp-item${unit == null ? ' off' : ''}">
        <span class="cmp-foto">${foto ? `<img src="${esc(foto)}" alt="" loading="lazy">` : ''}</span>
        <div><strong>${i.qtd}× ${esc(p ? p.nome : 'Produto que saiu do cardápio')}${i.tamanho ? ` <small>(${esc(i.tamanho)})</small>` : ''}</strong>
          ${adds.length ? `<small>+ ${esc(adds.join(', '))}</small>` : ''}
          ${i.removidos.length ? `<small>Sem ${esc(i.removidos.join(', '))}</small>` : ''}
          ${i.obs ? `<small>Obs.: ${esc(i.obs)}</small>` : ''}
          ${unit == null ? '<small class="erro">Indisponível agora: fica de fora.</small>' : ''}</div>
        <b>${unit == null ? '—' : brl(unit * i.qtd)}</b></li>`;
    }).join('');
    const temMeu = PNC.carrinho.itens().length > 0;
    app.innerHTML = topo + `<section class="secao curta"><div class="caixa cmp-pagina">
        <ul class="cmp-itens">${linhas}</ul>
        <div class="cmp-total"><span>Total dos itens (preços de hoje)</span><b>${brl(total)}</b></div>
        ${indisp ? `<p class="msg">${indisp === 1 ? '1 item não está disponível agora e' : indisp + ' itens não estão disponíveis agora e'} não entra no carrinho.</p>` : ''}
        <div class="cmp-botoes">
          <button type="button" class="btn amarelo" data-cmp-add="somar">${temMeu ? 'Somar ao meu carrinho' : 'Colocar no meu carrinho'}</button>
          ${temMeu ? '<button type="button" class="btn linha" data-cmp-add="trocar">Trocar meu carrinho por este</button>' : ''}
          <a class="btn-texto" href="#cardapio">Montar o meu do zero</a>
        </div>
        <p class="sm">A taxa de entrega e o total final aparecem no checkout. O preço é sempre conferido pela loja na hora do pedido.</p>
      </div></section>`;
    app.querySelectorAll('[data-cmp-add]').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.cmpAdd === 'trocar' && !confirm('Trocar os itens do seu carrinho por estes?')) return;
      if (b.dataset.cmpAdd === 'trocar') PNC.carrinho.limpar();
      let n = 0;
      itens.forEach(i => { if (PNC.carrinho.precoUnit(i) != null) { PNC.carrinho.adicionar(Object.assign({}, i)); n += i.qtd; } });
      PNC.toast(n ? `${n} ${n > 1 ? 'itens foram para o seu carrinho' : 'item foi para o seu carrinho'}.` : 'Nenhum item disponível para adicionar.');
      if (n) location.hash = 'carrinho';
    }));
  }

  document.addEventListener('pnc:pagina', e => { if (e.detail && e.detail.nome === 'compartilhado') setTimeout(() => { document.title = 'Carrinho compartilhado · Pão na Chapa'; }); });
  if (PNC.paginas) PNC.paginas.compartilhado = pagina;
  const rota = (location.hash.replace(/^#\/?/, '').split('/')[0] || '');
  if (rota === 'compartilhado' && document.body.dataset.rota !== rota && PNC.render) PNC.render();
})();
