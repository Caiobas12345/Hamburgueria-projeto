/* =====================================================================
   PÃO NA CHAPA · Acessibilidade
   - Botão fixo (canto inferior esquerdo) que abre o painel de ajustes:
     tamanho do texto, alto contraste, sem fundo de ícones, parar animações,
     destacar links, espaço de leitura, títulos mais legíveis, cursor grande,
     régua de leitura, ouvir a página e mostrar/esconder o VLibras.
     Tudo fica salvo no aparelho (localStorage).
   - "Pular para o conteúdo" para quem navega pelo teclado.
   - Avisa o leitor de tela quando a página muda.
   O VLibras (tradutor de Libras do Governo Federal) é carregado no index.html.
===================================================================== */
// PAPEL NO PROJETO: acessibilidade (inclusão). Tudo salvo no aparelho; não usa o banco.
(function () {
  const PNC = (window.PNC = window.PNC || {});
  const CHAVE = 'pnc_acessibilidade';
  const html = document.documentElement;

  const PADRAO = { texto: 0, contraste: false, semFundo: false, semAnimacao: false, links: false, espaco: false, legivel: false, cursor: false, regua: false, libras: true };
  let A = Object.assign({}, PADRAO);
  try { A = Object.assign(A, JSON.parse(localStorage.getItem(CHAVE) || '{}')); } catch (e) { /* ignora */ }
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(A)); } catch (e) { /* ignora */ } };

  const TAMANHOS = ['Normal', 'Grande', 'Muito grande'];
  const OPCOES = [
    ['contraste', 'Alto contraste', 'Textos e bordas mais escuros, fundo liso.', '<path d="M12 3a9 9 0 100 18z" fill="currentColor"/><circle cx="12" cy="12" r="9"/>'],
    ['semFundo', 'Sem fundo de ícones', 'Fundo liso, para não distrair.', '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 20L20 4"/>'],
    ['semAnimacao', 'Parar animações e vídeos', 'Nada se mexe na tela.', '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>'],
    ['links', 'Destacar links e botões', 'Sublinhado e contorno em tudo que é clicável.', '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>'],
    ['espaco', 'Mais espaço para ler', 'Mais distância entre linhas, palavras e letras.', '<path d="M4 6h16M4 12h16M4 18h16"/>'],
    ['legivel', 'Títulos mais legíveis', 'Troca os títulos estreitos por letras comuns.', '<path d="M5 19L11 5h2l6 14M8 13h8"/>'],
    ['cursor', 'Cursor grande', 'Seta do mouse maior.', '<path d="M5 3l13 8-6 1.5L9 19z"/>'],
    ['regua', 'Régua de leitura', 'Uma faixa acompanha o mouse para não perder a linha.', '<rect x="3" y="10" width="18" height="4" rx="1"/>'],
    ['libras', 'Tradutor de Libras (VLibras)', 'Mostra o botão do VLibras na tela.', '<path d="M8 13V6a1.5 1.5 0 013 0v5M11 11V4.5a1.5 1.5 0 013 0V11M14 11V6a1.5 1.5 0 013 0v7a6 6 0 01-6 6h-1a6 6 0 01-5-2.7L3 14a1.5 1.5 0 012.5-1.6L8 15"/>']
  ];
  const ICONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.5" r="2"/><path d="M4 8.5l8 1.5 8-1.5M12 10v5l-3.5 6.5M12 15l3.5 6.5"/></svg>';

  /* ---------- aplica as escolhas ---------- */
  function aplicar() {
    html.classList.remove('a11y-t1', 'a11y-t2');
    if (A.texto) html.classList.add('a11y-t' + A.texto);
    OPCOES.forEach(o => { if (o[0] !== 'libras') html.classList.toggle('a11y-' + o[0], !!A[o[0]]); });
    html.classList.toggle('a11y-sem-libras', !A.libras);
    if (A.semAnimacao) document.querySelectorAll('video:not([data-a11y-livre])').forEach(v => { try { v.pause(); } catch (e) { /* ignora */ } });
    regua.hidden = !A.regua;
  }

  /* vídeos que aparecem depois (troca de página) também ficam parados */
  if ('MutationObserver' in window) new MutationObserver(() => {
    if (!A.semAnimacao) return;
    document.querySelectorAll('video:not([data-a11y-livre])').forEach(v => { if (!v.paused) try { v.pause(); } catch (e) { /* ignora */ } v.removeAttribute('autoplay'); });
  }).observe(document.body, { childList: true, subtree: true });
  // o vídeo que a pessoa escolheu assistir (data-a11y-livre) não é parado
  document.addEventListener('play', e => { if (A.semAnimacao && e.target.tagName === 'VIDEO' && !e.target.hasAttribute('data-a11y-livre')) e.target.pause(); }, true);

  /* ---------- régua de leitura ---------- */
  const regua = document.createElement('div');
  regua.className = 'a11y-faixa-leitura';
  regua.hidden = true;
  regua.setAttribute('aria-hidden', 'true');
  document.body.appendChild(regua);
  addEventListener('pointermove', e => { if (A.regua) regua.style.transform = `translateY(${e.clientY - 22}px)`; }, { passive: true });

  /* ---------- pular para o conteúdo ---------- */
  const pular = document.createElement('a');
  pular.className = 'a11y-pular';
  pular.href = '#app';
  pular.textContent = 'Pular para o conteúdo';
  pular.addEventListener('click', e => {
    e.preventDefault(); // o site usa o # para as páginas: só move o foco
    const app = document.getElementById('app');
    if (app) { app.focus(); app.scrollIntoView(); }
  });
  document.body.prepend(pular);

  /* ---------- aviso para leitor de tela quando a página muda ---------- */
  const anuncio = document.createElement('div');
  anuncio.className = 'a11y-so-leitor';
  anuncio.setAttribute('role', 'status');
  anuncio.setAttribute('aria-live', 'polite');
  document.body.appendChild(anuncio);
  const anunciar = t => { anuncio.textContent = ''; setTimeout(() => { anuncio.textContent = t; }, 60); };
  document.addEventListener('pnc:pagina', () => setTimeout(() => {
    const h1 = document.querySelector('#app h1');
    anunciar('Página: ' + (h1 ? h1.textContent.trim() : document.title));
  }, 150));
  PNC.anunciar = anunciar;

  /* ---------- ouvir a página (voz do próprio aparelho) ---------- */
  const fala = 'speechSynthesis' in window ? window.speechSynthesis : null;
  let falando = false;
  function textoParaLer() {
    const sel = String(getSelection ? getSelection() : '').trim();
    if (sel) return sel;
    const app = document.getElementById('app');
    return app ? app.innerText.replace(/\s+\n/g, '\n').trim().slice(0, 6000) : '';
  }
  function ouvir() {
    if (!fala) return;
    if (falando) { fala.cancel(); falando = false; return atualizarOuvir(); }
    const t = textoParaLer();
    if (!t) return;
    const u = new SpeechSynthesisUtterance(t);
    if (PNC.vozChapinha) PNC.vozChapinha(u);   // lê com o tom do Chapinha (js/chapinha.js)
    else {
      u.lang = 'pt-BR';
      const voz = fala.getVoices().find(v => /^pt(-|_)BR/i.test(v.lang));
      if (voz) u.voice = voz;
    }
    u.onend = u.onerror = () => { falando = false; atualizarOuvir(); };
    fala.cancel();
    fala.speak(u);
    falando = true;
    atualizarOuvir();
  }
  addEventListener('hashchange', () => { if (falando && fala) { fala.cancel(); falando = false; atualizarOuvir(); } });

  /* ---------- botão e painel ---------- */
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'a11y-botao';
  botao.id = 'a11yBotao';
  botao.setAttribute('aria-label', 'Acessibilidade');
  botao.setAttribute('aria-expanded', 'false');
  botao.setAttribute('aria-controls', 'a11yPainel');
  botao.innerHTML = ICONE;
  document.body.appendChild(botao);

  /* botão azul fixo no canto inferior esquerdo (no painel admin fica ao lado do menu) */

  const painel = document.createElement('div');
  painel.className = 'a11y-painel';
  painel.id = 'a11yPainel';
  painel.hidden = true;
  painel.setAttribute('role', 'dialog');
  painel.setAttribute('aria-modal', 'false');
  painel.setAttribute('aria-labelledby', 'a11yTitulo');
  document.body.appendChild(painel);

  function montar() {
    painel.innerHTML = `<div class="a11y-topo"><h2 id="a11yTitulo">${ICONE} Acessibilidade</h2>
        <button type="button" class="a11y-x" data-a11y-fechar aria-label="Fechar acessibilidade"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="a11y-corpo">
        <fieldset class="a11y-tam"><legend>Tamanho do texto</legend>
          <div>${TAMANHOS.map((t, i) => `<button type="button" data-a11y-texto="${i}" aria-pressed="${A.texto === i}"><span style="font-size:${1 + i * .18}em">A</span>${t}</button>`).join('')}</div>
        </fieldset>
        ${PNC.chapinha ? `<button type="button" class="a11y-chapinha" data-a11y-chapinha><img src="assets/img/chapinha/fechada.webp" alt="" width="46" height="46"><span>Fale com o Chapinha<small>Tire dúvidas sobre o site, por texto ou voz</small></span></button>` : ''}
        ${fala ? `<button type="button" class="a11y-ouvir" data-a11y-ouvir></button><p class="a11y-dica">Lê o texto selecionado ou, se nada estiver selecionado, a página.</p>` : ''}
        <div class="a11y-lista">${OPCOES.map(o => `<button type="button" class="a11y-op" data-a11y="${o[0]}" role="switch" aria-checked="${!!A[o[0]]}">
            <svg viewBox="0 0 24 24" aria-hidden="true">${o[3]}</svg><span><b>${o[1]}</b><small>${o[2]}</small></span><i aria-hidden="true"></i></button>`).join('')}</div>
        <button type="button" class="a11y-reset" data-a11y-reset>Voltar tudo ao normal</button>
        <a class="a11y-pol" href="#politicas/acessibilidade">Sobre a acessibilidade do site</a>
      </div>`;
    atualizarOuvir();
  }
  function atualizarOuvir() {
    const b = painel.querySelector('[data-a11y-ouvir]');
    if (b) b.innerHTML = falando
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg> Parar a leitura'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11"/></svg> Ouvir em voz alta';
  }

  let voltarFoco = null;
  function abrir() {
    montar();
    voltarFoco = document.activeElement;
    painel.hidden = false;
    botao.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => { painel.classList.add('on'); const p = painel.querySelector('button'); if (p) p.focus(); });
  }
  function fechar() {
    if (painel.hidden) return;
    painel.classList.remove('on');
    botao.setAttribute('aria-expanded', 'false');
    setTimeout(() => { painel.hidden = true; }, 200);
    (voltarFoco && voltarFoco.focus ? voltarFoco : botao).focus({ preventScroll: true });
  }
  botao.addEventListener('click', () => (painel.hidden ? abrir() : fechar()));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !painel.hidden) fechar(); });
  document.addEventListener('click', e => { if (!painel.hidden && e.target.isConnected && !painel.contains(e.target) && !botao.contains(e.target)) fechar(); });
  addEventListener('hashchange', fechar);

  painel.addEventListener('click', e => {
    const t = e.target.closest('button,a');
    if (!t) return;
    if (t.matches('[data-a11y-fechar]')) return fechar();
    if (t.matches('a.a11y-pol')) return fechar();
    if (t.matches('[data-a11y-ouvir]')) return ouvir();
    if (t.matches('[data-a11y-chapinha]')) { if (falando && fala) { fala.cancel(); falando = false; } fechar(); return PNC.chapinha.abrir(); }
    if (t.matches('[data-a11y-texto]')) {
      A.texto = Number(t.dataset.a11yTexto);
      painel.querySelectorAll('[data-a11y-texto]').forEach(b => b.setAttribute('aria-pressed', String(b === t)));
    } else if (t.matches('[data-a11y]')) {
      const k = t.dataset.a11y;
      A[k] = !A[k];
      t.setAttribute('aria-checked', String(A[k]));
    } else if (t.matches('[data-a11y-reset]')) {
      A = Object.assign({}, PADRAO);
      montar();
      painel.querySelector('[data-a11y-reset]').focus();
      anunciar('Acessibilidade voltou ao normal.');
    } else return;
    salvar();
    aplicar();
  });

  aplicar();
  PNC.acessibilidade = { abrir, ajustes: () => Object.assign({}, A) };
})();
