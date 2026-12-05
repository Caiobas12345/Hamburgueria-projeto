/* =====================================================================
   PÃO NA CHAPA · Tema claro / escuro
   - Claro é o padrão. A escolha fica salva neste aparelho (localStorage).
   - Carrega no <head>, antes da página, para não piscar ao abrir o site.
   - O botão fica em Opções > Ajustes (computador) e no menu ☰ (celular).
   As cores do tema escuro ficam em css/tema.css.
===================================================================== */
// PAPEL NO PROJETO: só visual. Não mexe em pedido, login nem banco.
(function () {
  const PNC = (window.PNC = window.PNC || {});
  const CHAVE = 'pnc_tema';
  const html = document.documentElement;
  const meta = () => document.querySelector('meta[name="theme-color"]');

  let atual = 'claro';
  try { if (localStorage.getItem(CHAVE) === 'escuro') atual = 'escuro'; } catch (e) { /* sem armazenamento: fica claro */ }

  function aplicar() {
    html.dataset.tema = atual;
    html.style.colorScheme = atual === 'escuro' ? 'dark' : 'light';
    const m = meta();
    if (m) m.setAttribute('content', '#0E0D0B'); // o topo é preto nos dois temas
  }

  function definir(t) {
    atual = t === 'escuro' ? 'escuro' : 'claro';
    try { localStorage.setItem(CHAVE, atual); } catch (e) { /* ignora */ }
    aplicar();
    document.dispatchEvent(new CustomEvent('pnc:tema', { detail: { tema: atual } }));
  }

  aplicar();
  PNC.tema = {
    atual: () => atual,
    escuro: () => atual === 'escuro',
    definir,
    alternar: () => definir(atual === 'escuro' ? 'claro' : 'escuro')
  };
})();
