/* =====================================================================
   PÃO NA CHAPA · Cardápio virtual (#menu) e QR do cardápio (painel)
   - #menu: cardápio feito para o celular, aberto pelo QR code da mesa ou do
     balcão. Lista leve por categoria, busca, abas que acompanham a rolagem.
     Tocar no item abre o produto (mesma janela do site) e o "+" põe no carrinho.
   - PNC.qrCardapio(el): seção "QR do cardápio" do painel admin. Mostra o
     cartaz com o QR, imprime (1 ou 4 por folha) e baixa como imagem PNG.
   - O QR aponta para <site>/m, uma página que só redireciona para #menu.
     O endereço curto cabe no gerador de QR do site (até 42 caracteres).
===================================================================== */
// PAPEL NO PROJETO: só leitura. Usa o cardápio já carregado por js/dados.js.
(function () {
  const PNC = (window.PNC = window.PNC || {});
  const E = PNC.estado;
  const esc = PNC.esc, brl = PNC.brl;
  const ICON_MAIS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  const ICON_BUSCA = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';

  const urlCardapio = () => location.origin + '/m';

  /* ---------------- preço ---------------- */
  function preco(p) {
    if (PNC.tamanhos(p).length) return `<span class="mn-preco"><small>a partir de</small> ${brl(PNC.precoMinimo(p))}</span>`;
    if (PNC.emPromo(p)) return `<span class="mn-preco"><s>${brl(p.preco)}</s> <b>${brl(p.preco_promocional)}</b></span>`;
    return `<span class="mn-preco">${brl(p.preco)}</span>`;
  }

  function item(p) {
    const foto = (p.fotos || [])[0];
    const selos = [
      PNC.emPromo(p) ? '<i class="mn-selo promo">Promoção</i>' : '',
      p.novidade ? '<i class="mn-selo">Novidade</i>' : '',
      !p.disponivel ? '<i class="mn-selo off">Esgotado</i>' : ''
    ].join('');
    const busca = PNC.slug([p.nome, p.descricao, (p.ingredientes || []).join(' ')].join(' '));
    return `<li class="mn-item${p.disponivel ? '' : ' off'}" data-busca="${esc(busca)}">
      <button type="button" class="mn-abrir" data-produto="${p.id}">
        <span class="mn-txt"><strong>${esc(p.nome)}</strong>${selos ? `<span class="mn-selos">${selos}</span>` : ''}
          ${p.descricao ? `<span class="mn-desc">${esc(p.descricao)}</span>` : ''}${preco(p)}</span>
        <span class="mn-foto">${foto ? `<img src="${esc(foto)}" alt="" loading="lazy" decoding="async">` : ''}</span>
      </button>
      ${p.disponivel ? `<button type="button" class="mn-add" data-add-rapido="${p.id}" aria-label="Adicionar ao carrinho: ${esc(p.nome)}">${ICON_MAIS}</button>` : ''}
    </li>`;
  }

  /* ---------------- página #menu ---------------- */
  let espiao = null;
  function parar() { if (espiao) { espiao.disconnect(); espiao = null; } }

  function pagina() {
    const app = document.getElementById('app');
    const secoes = E.categorias.map(c => ({ c, lista: PNC.produtosDaCategoria(c.slug) })).filter(x => x.lista.length);
    const aberto = PNC.abertoAgora();
    const hoje = PNC.horarioHoje();
    app.innerHTML = `
      <section class="mn-topo"><div class="caixa">
        <img class="mn-logo" src="assets/img/logo.svg" alt="" width="64" height="64">
        <div><p class="sobre">Pão na Chapa</p><h1>Cardápio</h1>
          ${aberto != null ? `<p class="mn-status ${aberto ? 'on' : ''}"><i></i>${aberto ? 'Aberto agora' : 'Fechado agora'}${hoje ? ' · hoje ' + esc(hoje) : ''}</p>` : ''}</div>
      </div></section>
      <nav class="chips-cat mn-abas" aria-label="Categorias do cardápio"><div class="caixa">
        <label class="mn-busca">${ICON_BUSCA}<span class="sr-only">Buscar no cardápio</span>
          <input type="search" id="mnBusca" placeholder="Buscar lanche, bebida..." autocomplete="off"></label>
        <div class="chips-in">${secoes.map(x => `<a class="chip" href="#menu" data-mn-ir="${esc(x.c.slug)}">${esc(x.c.nome)}</a>`).join('')}</div>
      </div></nav>
      <div class="caixa mn-corpo">
        ${secoes.length ? secoes.map(x => `<section class="mn-sec" id="mn-${esc(x.c.slug)}" data-mn-sec="${esc(x.c.slug)}">
            <h2>${esc(x.c.nome)}</h2><ul class="mn-lista">${x.lista.map(item).join('')}</ul></section>`).join('')
          : `<p class="aviso-vazio">${E.erro ? esc(E.erro) : 'Os produtos aparecem aqui assim que forem cadastrados.'}</p>`}
        <p class="mn-nada" id="mnNada" hidden>Nada encontrado com esse nome.</p>
        <div class="mn-rodape">
          <p>Toque no item para ver os detalhes. Pelo <b>+</b> ele vai direto para o carrinho.</p>
          <a class="btn amarelo" href="#carrinho">Ver carrinho e finalizar</a>
          <a class="link-seta" href="#como-funciona">Como cuidamos do seu pedido</a>
        </div>
      </div>`;
    ligar(app);
  }

  function marcar(slug) {
    document.querySelectorAll('[data-mn-ir]').forEach(a => {
      const on = a.dataset.mnIr === slug;
      a.classList.toggle('on', on);
      if (on) { a.setAttribute('aria-current', 'true'); a.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } else a.removeAttribute('aria-current');
    });
  }

  function ligar(app) {
    parar();
    const secs = Array.from(app.querySelectorAll('[data-mn-sec]'));
    if ('IntersectionObserver' in window && secs.length) {
      espiao = new IntersectionObserver(ents => {
        const vis = ents.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (vis) marcar(vis.target.dataset.mnSec);
      }, { rootMargin: '-30% 0px -60% 0px' });
      secs.forEach(s => espiao.observe(s));
    }
    if (secs[0]) marcar(secs[0].dataset.mnSec);

    const busca = app.querySelector('#mnBusca');
    if (busca) busca.addEventListener('input', () => {
      const q = PNC.slug(busca.value);
      let algum = false;
      secs.forEach(s => {
        let n = 0;
        s.querySelectorAll('.mn-item').forEach(li => { const ok = !q || li.dataset.busca.includes(q); li.hidden = !ok; if (ok) n++; });
        s.hidden = !n; if (n) algum = true;
      });
      app.querySelector('#mnNada').hidden = algum;
    });
  }

  document.addEventListener('click', e => {
    const a = e.target.closest('[data-mn-ir]');
    if (!a) return;
    e.preventDefault();
    const alvo = document.getElementById('mn-' + a.dataset.mnIr);
    if (!alvo) return;
    const topo = (document.querySelector('.topo') || {}).offsetHeight || 0;
    const abas = (document.querySelector('.mn-abas') || {}).offsetHeight || 0;
    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('a11y-semAnimacao');
    window.scrollTo({ top: alvo.getBoundingClientRect().top + window.scrollY - topo - abas - 8, behavior: reduzir ? 'auto' : 'smooth' });
    marcar(a.dataset.mnIr);
  });

  document.addEventListener('pnc:pagina', e => {
    const nome = e.detail && e.detail.nome;
    if (nome !== 'menu') parar();
    else setTimeout(() => { document.title = 'Cardápio · Pão na Chapa'; });
  });

  if (PNC.paginas) PNC.paginas.menu = pagina;

  /* =====================================================================
     PAINEL: QR do cardápio
  ===================================================================== */
  function cartaz(svg, mesa, pequeno) {
    return `<div class="qrc-cartaz${pequeno ? ' pequeno' : ''}">
      <img class="qrc-logo" src="assets/img/logo.svg" alt="">
      <p class="qrc-titulo">Cardápio</p>
      <p class="qrc-sub">Aponte a câmera do celular</p>
      <div class="qrc-qr">${svg}</div>
      <p class="qrc-url">${esc(urlCardapio().replace(/^https?:\/\//, ''))}</p>
      ${mesa ? `<p class="qrc-mesa">${esc(mesa)}</p>` : ''}
    </div>`;
  }

  PNC.qrCardapio = function (el) {
    let svg;
    try { svg = PNC.qrSvg(urlCardapio(), 'QR code do cardápio'); } catch (e) { svg = ''; }
    el.innerHTML = `<div class="adm-cab"><h1>QR do cardápio</h1></div>
      <p class="adm-ajuda">Imprima e coloque nas mesas, no balcão ou na embalagem. Quem apontar a câmera abre o cardápio do site no celular, já pronto para pedir.</p>
      ${svg ? `<div class="qrc-painel">
        <div class="qrc-previa" id="qrcPrevia">${cartaz(svg, '', false)}</div>
        <form class="qrc-opcoes" id="qrcForm">
          <label class="cp"><span>Texto embaixo (opcional)</span><input class="campo" name="mesa" maxlength="30" placeholder="Ex.: Mesa 4 · Balcão"></label>
          <fieldset class="cp qrc-qtd"><legend>Na folha A4</legend>
            <label class="radio"><input type="radio" name="qtd" value="1" checked> 1 cartaz grande</label>
            <label class="radio"><input type="radio" name="qtd" value="4"> 4 cartazes menores</label>
          </fieldset>
          <div class="qrc-botoes">
            <button type="button" class="btn amarelo" data-qrc-imprimir>Imprimir</button>
            <button type="button" class="btn linha" data-qrc-baixar>Baixar imagem (PNG)</button>
            <a class="btn linha" href="${esc(urlCardapio())}" target="_blank" rel="noopener">Abrir o cardápio</a>
          </div>
          <p class="adm-ajuda">Endereço do QR: <b>${esc(urlCardapio())}</b></p>
        </form>
      </div>` : `<p class="msg erro">O endereço deste site é longo demais para o gerador de QR (${esc(urlCardapio())}).</p>`}`;
    if (!svg) return;
    const form = el.querySelector('#qrcForm');
    const mesa = () => form.mesa.value.trim();
    form.mesa.addEventListener('input', () => { el.querySelector('#qrcPrevia').innerHTML = cartaz(svg, mesa(), false); });
    el.querySelector('[data-qrc-imprimir]').addEventListener('click', () => imprimir(svg, mesa(), Number(form.qtd.value)));
    el.querySelector('[data-qrc-baixar]').addEventListener('click', () => baixar(mesa()));
  };

  function imprimir(svg, mesa, qtd) {
    let area = document.getElementById('qrcImpressao');
    if (!area) { area = document.createElement('div'); area.id = 'qrcImpressao'; document.body.appendChild(area); }
    area.className = qtd === 4 ? 'quatro' : 'um';
    area.innerHTML = Array.from({ length: qtd }, () => cartaz(svg, mesa, qtd === 4)).join('');
    document.body.classList.add('imprimindo-qr');
    const fim = () => { document.body.classList.remove('imprimindo-qr'); window.removeEventListener('afterprint', fim); };
    window.addEventListener('afterprint', fim);
    // espera o logo carregar antes de abrir a impressão
    const imgs = Array.from(area.querySelectorAll('img'));
    Promise.all(imgs.map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))).then(() => { window.print(); setTimeout(fim, 1500); });
  }

  async function baixar(mesa) {
    const W = 1200, H = 1700;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const css = getComputedStyle(document.documentElement);
    const titulo = css.getPropertyValue('--titulo').trim() || 'Impact, sans-serif';
    const texto = css.getPropertyValue('--texto').trim() || 'sans-serif';
    c.fillStyle = '#0E0D0B'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#F5B800'; c.fillRect(0, H - 26, W, 26);
    try {
      const logo = new Image(); logo.src = 'assets/img/logo.svg';
      await new Promise((ok, falha) => { logo.onload = ok; logo.onerror = falha; });
      c.drawImage(logo, W / 2 - 110, 70, 220, 220);
    } catch (e) { /* segue sem o logo */ }
    c.textAlign = 'center';
    c.fillStyle = '#F5B800'; c.font = `800 170px ${titulo}`; c.fillText('CARDÁPIO', W / 2, 470);
    c.fillStyle = '#ffffff'; c.font = `700 46px ${texto}`; c.fillText('Aponte a câmera do celular', W / 2, 550);
    const m = PNC.qrMatriz(urlCardapio()), n = m.length, borda = 4, lado = 760, q = lado / (n + borda * 2);
    const x0 = (W - lado) / 2, y0 = 610;
    c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(x0 - 20, y0 - 20, lado + 40, lado + 40, 36); c.fill();
    c.fillStyle = '#111111';
    m.forEach((l, y) => l.forEach((b, x) => { if (b) c.fillRect(Math.floor(x0 + (x + borda) * q), Math.floor(y0 + (y + borda) * q), Math.ceil(q), Math.ceil(q)); }));
    c.fillStyle = '#cfc6b6'; c.font = `600 36px ${texto}`; c.fillText(urlCardapio().replace(/^https?:\/\//, ''), W / 2, y0 + lado + 100);
    if (mesa) { c.fillStyle = '#F5B800'; c.font = `800 90px ${titulo}`; c.fillText(mesa.toUpperCase(), W / 2, y0 + lado + 220); }
    const a = document.createElement('a');
    a.href = cv.toDataURL('image/png');
    a.download = 'qr-cardapio-pao-na-chapa' + (mesa ? '-' + PNC.slug(mesa) : '') + '.png';
    document.body.appendChild(a); a.click(); a.remove();
    if (PNC.toast) PNC.toast('Imagem do QR baixada.');
  }

  // link direto (#menu) aberto antes deste arquivo carregar: monta de novo
  const rota = (location.hash.replace(/^#\/?/, '').split('/')[0] || '');
  if (rota === 'menu' && document.body.dataset.rota !== rota && PNC.render) PNC.render();
})();
