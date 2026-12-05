/* =====================================================================
   PÃO NA CHAPA · Tema claro / escuro / automático
   - Claro é o padrão. "Automático" segue o modo escuro do celular/computador.
   - A escolha fica salva neste aparelho (localStorage).
   - Carrega no <head>, antes da página, para não piscar ao abrir o site.
   - O seletor fica em Opções > Ajustes, no menu do celular e em Minha conta > Ajustes.
   As cores do tema escuro ficam em css/tema.css.
===================================================================== */
// PAPEL NO PROJETO: só visual. Não mexe em pedido, login nem banco.
(function () {
  const PNC = (window.PNC = window.PNC || {});
  const CHAVE = 'pnc_tema';
  const html = document.documentElement;
  const sistema = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  let escolha = 'claro'; // 'claro' | 'escuro' | 'auto'
  try {
    const salvo = localStorage.getItem(CHAVE);
    if (salvo === 'escuro' || salvo === 'auto') escolha = salvo;
  } catch (e) { /* sem armazenamento: fica claro */ }

  const resolvido = () => (escolha === 'auto' ? (sistema && sistema.matches ? 'escuro' : 'claro') : escolha);

  function aplicar() {
    const t = resolvido();
    html.dataset.tema = t;
    html.style.colorScheme = t === 'escuro' ? 'dark' : 'light';
    document.dispatchEvent(new CustomEvent('pnc:tema', { detail: { tema: t, escolha } }));
  }

  function definir(t) {
    escolha = t === 'escuro' || t === 'auto' ? t : 'claro';
    try { localStorage.setItem(CHAVE, escolha); } catch (e) { /* ignora */ }
    aplicar();
  }

  // no automático, acompanha quando o aparelho troca de modo (ex.: à noite)
  if (sistema) {
    const mudou = () => { if (escolha === 'auto') aplicar(); };
    if (sistema.addEventListener) sistema.addEventListener('change', mudou); else if (sistema.addListener) sistema.addListener(mudou);
  }

  aplicar();
  PNC.tema = {
    escolha: () => escolha,          // o que a pessoa escolheu
    atual: resolvido,                // o que está na tela agora
    escuro: () => resolvido() === 'escuro',
    definir,
    alternar: () => definir(resolvido() === 'escuro' ? 'claro' : 'escuro')
  };
})();
