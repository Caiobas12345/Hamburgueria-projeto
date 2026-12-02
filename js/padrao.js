/* =====================================================================
   PÃO NA CHAPA · Padrão de fundo (ícones de hamburgueria)
   Desenha o papel de parede das áreas claras do site. A cor, a força
   e o tamanho vêm do painel (Configurações > Fundo do site).
   Carrega no <head>, antes da página, para não piscar.
   O resultado vai para duas variáveis CSS: --padrao-img e --padrao-tam.
===================================================================== */
// PAPEL NO PROJETO: só visual (papel de parede). Não mexe em pedido, login nem banco.
(function () {
  const PNC = (window.PNC = window.PNC || {});
  const CHAVE = 'pnc_padrao';
  const PADRAO = { ativo: true, cor: '#D7261E', forca: 14, tamanho: 520 };

  /* cada ícone cabe numa caixa 100 x 100, só traço (a cor entra depois) */
  const IC = {
    burger: '<path d="M14 42C14 24 30 12 50 12s36 12 36 30z"/><path d="M34 26l3 4M50 21l1 5M64 27l3 3M42 34l3 3"/><path d="M12 52q6.3 7 12.7 0t12.7 0 12.7 0 12.7 0 12.7 0 12.7 0"/><rect x="14" y="62" width="72" height="11" rx="5.5"/><path d="M16 80h68q0 10-10 10H26q-10 0-10-10z"/>',
    cheese: '<path d="M14 40C14 24 30 12 50 12s36 12 36 28z"/><path d="M33 24l3 3M52 19l1 5M66 26l3 3"/><path d="M12 46h76v5H66l-6 11-6-11H12z"/><rect x="14" y="66" width="72" height="10" rx="5"/><path d="M16 82h68q0 9-10 9H26q-10 0-10-9z"/>',
    fries: '<rect x="30" y="20" width="9" height="36" rx="3"/><rect x="40" y="10" width="9" height="46" rx="3"/><rect x="50" y="18" width="9" height="38" rx="3"/><rect x="60" y="8" width="9" height="48" rx="3"/><path d="M24 54h52l-6 38H30z"/><path d="M42 68h16M44 78h12"/>',
    soda: '<path d="M24 34h52l-6 58H30z"/><path d="M20 34h60v-9H20z"/><path d="M52 25l5-16h13"/><path d="M28 56q11 7 22 0t22 0"/>',
    bacon: '<path d="M8 34C24 14 34 54 50 34s26-18 42-2v34C76 50 66 90 50 70S24 50 8 68z"/><path d="M8 51C24 31 34 71 50 51s26-18 42-2"/>',
    wedge: '<path d="M8 66L88 30V66z"/><path d="M8 66v14h80V66"/><circle cx="58" cy="57" r="5"/><circle cx="34" cy="68" r="3.6"/><circle cx="76" cy="51" r="3.4"/>',
    tomato: '<circle cx="50" cy="50" r="38"/><circle cx="50" cy="50" r="30"/><path d="M50 50V26M50 50l21 12M50 50L29 62"/><circle cx="62" cy="38" r="2.4"/><circle cx="38" cy="38" r="2.4"/><circle cx="50" cy="68" r="2.4"/>',
    leaf: '<path d="M50 8C20 20 12 54 26 80c8 12 34 14 48 2 18-18 12-56-24-74z"/><path d="M50 18v70M50 44L34 32M50 58L32 48M50 44l16-12M50 58l18-10"/>',
    pepper: '<path d="M24 30C48 24 76 40 84 70c2 10-6 12-12 8C52 62 32 54 22 44z"/><path d="M24 30c-5-8-2-16 6-19M36 46c8 4 16 8 22 14"/>',
    sauce: '<path d="M36 46h28l4 44H32z"/><path d="M42 46V34h16v12M46 34V20l4-10 4 10v14"/><path d="M38 62h24M37 74h26"/>',
    onion: '<circle cx="50" cy="50" r="38"/><circle cx="50" cy="50" r="27"/><path d="M50 12a38 38 0 0 1 37 30M50 23a27 27 0 0 1 25 20"/>',
    pickle: '<circle cx="50" cy="50" r="36"/><circle cx="50" cy="50" r="26"/><ellipse cx="50" cy="38" rx="3.5" ry="6"/><ellipse cx="38" cy="56" rx="3.5" ry="6" transform="rotate(-50 38 56)"/><ellipse cx="62" cy="56" rx="3.5" ry="6" transform="rotate(50 62 56)"/>',
    spatula: '<rect x="30" y="8" width="40" height="38" rx="5"/><path d="M40 16v22M50 16v22M60 16v22"/><path d="M50 46v10"/><rect x="43" y="56" width="14" height="36" rx="7"/>'
  };

  /* [ícone, x, y, giro, escala]; a malha repete a cada 600 x 600.
     Os de x = 0 e x = 600 são o mesmo desenho dos dois lados da emenda. */
  const MALHA = [
    ['burger', 75, 75, -14, 1], ['fries', 225, 75, 10, 1], ['tomato', 375, 75, -6, .9], ['bacon', 525, 75, 18, .95],
    ['cheese', 150, 225, 12, 1], ['soda', 300, 225, -10, 1], ['onion', 450, 225, 8, .9], ['wedge', 0, 225, -16, .95], ['wedge', 600, 225, -16, .95],
    ['sauce', 75, 375, -22, 1], ['burger', 225, 375, 14, 1], ['leaf', 375, 375, -12, .95], ['pickle', 525, 375, 6, .9],
    ['cheese', 150, 525, -8, 1], ['pepper', 300, 525, 16, .95], ['spatula', 450, 525, -20, .95], ['sauce', 0, 525, 14, .95], ['sauce', 600, 525, 14, .95]
  ];

  const corValida = c => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : PADRAO.cor);
  const num = (v, min, max, pad) => { v = Number(v); return isFinite(v) ? Math.min(max, Math.max(min, v)) : pad; };

  function svg(cor, forca) {
    const g = MALHA.map(m => `<g transform="translate(${m[1]} ${m[2]}) rotate(${m[3]}) scale(${(m[4] * 1.3).toFixed(2)}) translate(-50 -50)">${IC[m[0]]}</g>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600"><g fill="none" stroke="${cor}" stroke-opacity="${(forca / 100).toFixed(2)}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${g}</g></svg>`;
  }

  /* cfg: { fundo_ativo, fundo_cor, fundo_forca, fundo_tamanho } (do painel) */
  function aplicar(cfg, semGuardar) {
    const c = cfg || {};
    const v = {
      ativo: c.fundo_ativo !== false,
      cor: corValida(c.fundo_cor),
      forca: num(c.fundo_forca, 3, 100, PADRAO.forca),
      tamanho: num(c.fundo_tamanho, 240, 1000, PADRAO.tamanho)
    };
    const raiz = document.documentElement.style;
    if (!v.ativo) raiz.setProperty('--padrao-img', 'none');
    else raiz.setProperty('--padrao-img', `url("data:image/svg+xml,${encodeURIComponent(svg(v.cor, v.forca))}")`);
    raiz.setProperty('--padrao-tam', v.tamanho + 'px');
    if (!semGuardar) try { localStorage.setItem(CHAVE, JSON.stringify({ fundo_ativo: v.ativo, fundo_cor: v.cor, fundo_forca: v.forca, fundo_tamanho: v.tamanho })); } catch (e) { /* sem armazenamento: tudo bem */ }
    return v;
  }

  PNC.padrao = { aplicar, PADRAO, svg, corValida };

  /* ajustes de acessibilidade já na primeira pintura (o painel fica em js/acessibilidade.js) */
  try {
    const a = JSON.parse(localStorage.getItem('pnc_acessibilidade') || '{}');
    const h = document.documentElement.classList;
    if (a.texto) h.add('a11y-t' + a.texto);
    ['contraste', 'semFundo', 'semAnimacao', 'links', 'espaco', 'legivel', 'cursor'].forEach(k => { if (a[k]) h.add('a11y-' + k); });
    if (a.libras === false) h.add('a11y-sem-libras');
  } catch (e) { /* ignora */ }

  /* primeira pintura: usa o último fundo salvo neste aparelho (ou o padrão) */
  let guardado = null;
  try { guardado = JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch (e) { /* ignora */ }
  aplicar(guardado || {});
})();
