/* =====================================================================
   PÃO NA CHAPA · Manutenção
   1) Captura de erros: quando algo quebra no navegador do cliente, o erro vai
      para a tabela erros_site (função registrar_erro_site, migração 012) e os
      admins recebem um aviso no sino e no celular.
   2) Faixa "Em manutenção" para os clientes quando o modo manutenção está ligado.
   3) Página pública #status ("Tudo funcionando?"): testa ao vivo banco, login,
      tempo real, fotos, pedidos e notificações.
   4) PNC.manutencaoAdmin(el): seção "Manutenção" do painel (liga/desliga o modo
      manutenção, mostra os testes e a lista de erros).
===================================================================== */
// PAPEL NO PROJETO: monitoramento. Só grava pela função registrar_erro_site e,
// no painel, nas colunas manutencao/aceitando_pedidos de configuracoes (só admin).
(function () {
  const PNC = (window.PNC = window.PNC || {});
  const E = PNC.estado;
  const esc = PNC.esc;
  const cfg = window.PNC_CONFIG || {};

  /* =====================================================================
     1) CAPTURA DE ERROS
  ===================================================================== */
  const enviados = new Set();
  let total = 0;
  const IGNORAR = /ResizeObserver loop|^Script error\.?$|extension:\/\/|Load failed$|AbortError|The user aborted|NotAllowedError/i;
  // serviços de fora que falham sozinhos (ex.: VLibras, o tradutor de Libras do governo): não são erros do nosso código
  const DE_FORA = /vlibras|spbgovbr|traduzir o texto|Nenhum dado recebido do servidor/i;

  function registrar(tipo, mensagem, origem) {
    const sb = PNC.sb;
    const msg = String(mensagem || '').trim().slice(0, 500);
    const org = String(origem || '').replace(location.origin, '').slice(0, 300);
    if (!sb || !msg || IGNORAR.test(msg) || IGNORAR.test(org) || DE_FORA.test(msg) || DE_FORA.test(org)) return Promise.resolve(false);
    const chave = tipo + '|' + msg + '|' + org;
    if (enviados.has(chave) || total >= 8) return Promise.resolve(false); // no máximo 8 por visita
    enviados.add(chave); total++;
    return sb.rpc('registrar_erro_site', {
      p_tipo: tipo, p_mensagem: msg, p_origem: org,
      p_pagina: (location.hash || '#inicio').slice(0, 200), p_navegador: navigator.userAgent.slice(0, 300)
    }).then(r => !r.error, () => false);
  }
  PNC.registrarErro = registrar;

  window.addEventListener('error', e => {
    const alvo = e.target;
    if (alvo && alvo !== window && (alvo.tagName === 'SCRIPT' || alvo.tagName === 'LINK')) {
      registrar('recurso', 'Arquivo não carregou: ' + (alvo.src || alvo.href || alvo.tagName), '');
      return;
    }
    if (e.message && !DE_FORA.test((e.filename || '') + ' ' + (e.error && e.error.stack || ''))) registrar('js', e.message, (e.filename || '') + (e.lineno ? ':' + e.lineno + ':' + e.colno : ''));
  }, true);
  window.addEventListener('unhandledrejection', e => {
    const r = e.reason;
    const msg = r && (r.message || (typeof r === 'string' ? r : ''));
    if (msg && !DE_FORA.test(String(r && r.stack || ''))) registrar('promessa', msg, r && r.stack ? String(r.stack).split('\n')[1] || '' : '');
  });
  // erros que o próprio site já trata e mostra no console (ex.: "Erro ao carregar o cardápio")
  const consoleErro = console.error.bind(console);
  console.error = function (...args) {
    consoleErro(...args);
    try {
      if (DE_FORA.test(String(new Error().stack || ''))) return;   // quem chamou foi o VLibras
      const txt = args.map(a => (a && a.message) ? a.message : (typeof a === 'string' ? a : '')).filter(Boolean).join(' ');
      if (txt) registrar('outro', txt, '');
    } catch (e) { /* nunca quebra o site por causa do registro */ }
  };

  /* =====================================================================
     2) FAIXA DE MANUTENÇÃO
  ===================================================================== */
  const ROTAS_EQUIPE = ['admin', 'cozinha', 'entregador', 'docs'];
  function faixa() {
    let el = document.getElementById('faixaManut');
    const rota = (location.hash.replace(/^#\/?/, '').split('/')[0] || 'inicio');
    const ligar = E && E.config && E.config.manutencao && !ROTAS_EQUIPE.includes(rota);
    if (!ligar) { if (el) el.hidden = true; return; }
    if (!el) {
      el = document.createElement('div');
      el.id = 'faixaManut'; el.className = 'manut-faixa'; el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.innerHTML = `<b>🔧 Em manutenção</b><span>${esc(E.config.manutencao_msg || 'Estamos ajustando o site. Os pedidos voltam em instantes.')}</span>`;
    el.hidden = false;
  }
  PNC.faixaManutencao = faixa;
  document.addEventListener('pnc:pagina', faixa);
  window.addEventListener('hashchange', faixa);
  // o cardápio carrega depois deste arquivo: confere algumas vezes no começo
  [800, 2500, 6000].forEach(ms => setTimeout(faixa, ms));

  /* =====================================================================
     3) TESTES "TUDO FUNCIONANDO?"
  ===================================================================== */
  const comTempo = (ms, promessa) => Promise.race([promessa, new Promise((_, falha) => setTimeout(() => falha(new Error('demorou demais')), ms))]);
  const agora = () => performance.now();

  const TESTES = [
    ['site', 'Site', 'As páginas abrem e o código do site carregou.', async () => ({ ok: true, info: 'no ar' })],
    ['banco', 'Banco de dados', 'O cardápio e os pedidos são lidos do Supabase.', async () => {
      const { error } = await comTempo(8000, PNC.sb.from('configuracoes').select('id').eq('id', 1).maybeSingle());
      if (error) throw error;
      return { ok: true };
    }],
    ['login', 'Login', 'Entrada com e-mail e com Google.', async () => {
      const r = await comTempo(8000, fetch(cfg.supabaseUrl + '/auth/v1/health', { headers: { apikey: cfg.supabaseKey } }));
      if (!r.ok) throw new Error('respondeu ' + r.status);
      return { ok: true };
    }],
    ['tempo', 'Tempo real', 'As telas se atualizam sozinhas quando o pedido muda.', () => new Promise((ok, falha) => {
      const canal = PNC.sb.channel('status-' + Math.random().toString(36).slice(2));
      const fim = (f, v) => { clearTimeout(t); try { PNC.sb.removeChannel(canal); } catch (e) { /* ignora */ } f(v); };
      const t = setTimeout(() => fim(falha, new Error('não conectou')), 8000);
      canal.subscribe(st => {
        if (st === 'SUBSCRIBED') fim(ok, { ok: true });
        else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') fim(falha, new Error(st.toLowerCase()));
      });
    })],
    ['fotos', 'Fotos e vídeos', 'As imagens do cardápio carregam.', () => new Promise((ok, falha) => {
      const url = ((E.produtos || []).find(p => (p.fotos || []).length) || {}).fotos;
      if (!url) return ok({ ok: true, aviso: true, info: 'nenhuma foto cadastrada' });
      const img = new Image();
      const t = setTimeout(() => falha(new Error('demorou demais')), 8000);
      img.onload = () => { clearTimeout(t); ok({ ok: true }); };
      img.onerror = () => { clearTimeout(t); falha(new Error('não carregou')); };
      img.src = url[0] + (url[0].includes('?') ? '&' : '?') + 't=' + Date.now();
    })],
    ['pedidos', 'Pedidos', 'A loja está recebendo pedidos pelo site.', async () => {
      const c = E.config || {};
      if (c.manutencao) return { ok: true, aviso: true, info: 'pausados: modo manutenção' };
      if (!c.aceitando_pedidos) return { ok: true, aviso: true, info: 'pausados pela loja' };
      const aberto = PNC.abertoAgora();
      return { ok: true, info: aberto === false ? 'recebendo (agendados, loja fechada agora)' : 'recebendo' };
    }],
    ['notif', 'Notificações neste aparelho', 'Avisos no celular mesmo com o site fechado.', async () => {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) return { ok: true, aviso: true, info: 'este navegador não recebe' };
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) return { ok: true, aviso: true, info: 'ainda não ativadas' };
      const perm = window.Notification ? Notification.permission : 'default';
      return perm === 'granted' ? { ok: true, info: 'ativas' } : { ok: true, aviso: true, info: perm === 'denied' ? 'bloqueadas no navegador' : 'ainda não ativadas' };
    }]
  ];

  async function rodarTestes(caixa) {
    const lista = caixa.querySelector('[data-st-lista]'), resumo = caixa.querySelector('[data-st-resumo]');
    lista.innerHTML = TESTES.map(t => `<li class="st-item" data-st="${t[0]}"><i class="st-bola"></i><div><b>${esc(t[1])}</b><small>${esc(t[2])}</small></div><span class="st-res">testando...</span></li>`).join('');
    resumo.className = 'st-resumo'; resumo.textContent = 'Testando os serviços...';
    let falhas = 0, avisos = 0;
    await Promise.all(TESTES.map(async t => {
      const li = lista.querySelector(`[data-st="${t[0]}"]`);
      const ini = agora();
      let r;
      try {
        if (!PNC.sb && ['banco', 'tempo'].includes(t[0])) throw new Error('Supabase não configurado');
        r = await t[3]();
      } catch (e) { const m = (e && e.message) || 'falhou'; r = { ok: false, info: /failed to fetch|networkerror|load failed/i.test(m) ? 'sem conexão' : m }; }
      const ms = Math.round(agora() - ini);
      if (!r.ok) falhas++; else if (r.aviso) avisos++;
      if (!r.ok) registrar('rede', `Teste "${t[1]}" falhou: ${r.info}`, 'status');
      li.classList.add(r.ok ? (r.aviso ? 'st-aviso' : 'st-ok') : 'st-falha');
      li.querySelector('.st-res').textContent = (r.ok ? (r.aviso ? '⚠ ' : '✓ ') : '✕ ') + (r.info || (r.ok ? 'funcionando' : 'com problema')) + (r.ok && !r.aviso && ['banco', 'login', 'tempo', 'fotos'].includes(t[0]) ? ` · ${ms} ms` : '');
    }));
    resumo.className = 'st-resumo ' + (falhas ? 'st-falha' : avisos ? 'st-aviso' : 'st-ok');
    resumo.textContent = falhas ? `${falhas} ${falhas > 1 ? 'serviços com problema' : 'serviço com problema'}. A equipe já foi avisada.`
      : avisos ? 'Tudo funcionando, com observações.' : 'Tudo funcionando!';
    const hora = caixa.querySelector('[data-st-hora]');
    if (hora) hora.textContent = 'Última verificação: ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  const blocoTestes = () => `<div class="st-caixa" data-st-caixa>
      <p class="st-resumo" data-st-resumo></p>
      <ul class="st-lista" data-st-lista></ul>
      <div class="st-pe"><small data-st-hora></small><button type="button" class="btn linha" data-st-testar>Testar de novo</button></div>
    </div>`;

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-st-testar]');
    if (b) rodarTestes(b.closest('[data-st-caixa]'));
  });

  function paginaStatus() {
    const app = document.getElementById('app');
    app.innerHTML = `<section class="titulo-pag claro"><div class="caixa">
        <p class="sobre">Status do site</p><h1>Tudo funcionando?</h1>
        <p class="sub">Testamos agora, direto do seu aparelho, cada parte que faz o seu pedido chegar.</p>
      </div></section>
      <section class="secao curta"><div class="caixa st-pagina">${blocoTestes()}
        <p class="st-nota">Se algo aparecer em vermelho, a equipe do Pão na Chapa recebe um aviso automático.</p>
      </div></section>`;
    rodarTestes(app.querySelector('[data-st-caixa]'));
  }
  document.addEventListener('pnc:pagina', e => { if (e.detail && e.detail.nome === 'status') setTimeout(() => { document.title = 'Status do site · Pão na Chapa'; }); });

  /* =====================================================================
     4) PAINEL: seção Manutenção
  ===================================================================== */
  const quando = iso => {
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return 'agora';
    if (s < 3600) return Math.floor(s / 60) + ' min atrás';
    if (s < 86400) return Math.floor(s / 3600) + ' h atrás';
    return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ' + new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  };
  const navegador = ua => {
    const s = String(ua || '');
    const nav = /Edg\//.test(s) ? 'Edge' : /OPR\//.test(s) ? 'Opera' : /SamsungBrowser/.test(s) ? 'Samsung' : /Chrome\//.test(s) ? 'Chrome' : /Firefox\//.test(s) ? 'Firefox' : /Safari\//.test(s) ? 'Safari' : 'Outro';
    const sis = /iPhone|iPad/.test(s) ? 'iPhone' : /Android/.test(s) ? 'Android' : /Windows/.test(s) ? 'Windows' : /Mac OS/.test(s) ? 'Mac' : /Linux/.test(s) ? 'Linux' : '';
    return nav + (sis ? ' · ' + sis : '');
  };
  const TIPOS = { js: 'Código', promessa: 'Código', recurso: 'Arquivo', rede: 'Conexão', outro: 'Aviso' };

  PNC.contarErrosSite = async function () {
    if (!PNC.sb) return;
    const { count, error } = await PNC.sb.from('erros_site').select('id', { count: 'exact', head: true }).eq('resolvido', false);
    const el = document.querySelector('[data-cont="manutencao"]');
    if (el && !error) el.textContent = count ? count : '';
  };

  PNC.manutencaoAdmin = function (el) {
    const sb = PNC.sb, c = E.config || {};
    let filtro = 'abertos';
    el.innerHTML = `<div class="adm-cab"><h1>Manutenção</h1></div>
      <div class="manut-grade">
        <div class="painel-bloco">
          <h3>Modo manutenção</h3>
          <p class="sm">Quando ligado, os clientes veem um aviso e os pedidos ficam pausados. Painel, cozinha e entregadores continuam funcionando.</p>
          <label class="interruptor"><input type="checkbox" id="mtLigado" ${c.manutencao ? 'checked' : ''}><i></i><span>Site em manutenção</span></label>
          <label class="cp"><span>Aviso para os clientes (opcional)</span>
            <input class="campo" id="mtMsg" maxlength="200" value="${esc(c.manutencao_msg || '')}" placeholder="Estamos ajustando o site. Os pedidos voltam em instantes."></label>
          <button type="button" class="btn amarelo" id="mtSalvar">Salvar</button>
        </div>
        <div class="painel-bloco"><h3>Tudo funcionando?</h3>${blocoTestes()}<p class="sm">Página pública: <a href="#status">#status</a></p></div>
      </div>
      <div class="painel-bloco manut-erros">
        <div class="manut-erros-cab"><h3>Erros do site</h3>
          <div class="filtros"><button type="button" class="chip on" data-mt-filtro="abertos">Abertos</button><button type="button" class="chip" data-mt-filtro="resolvidos">Resolvidos</button></div>
          <div class="manut-acoes"><button type="button" class="btn-texto" id="mtTeste">Gerar erro de teste</button><button type="button" class="btn-texto" id="mtLimpar">Apagar resolvidos</button></div>
        </div>
        <p class="sm">Erros que aconteceram no navegador de quem usou o site. Erros iguais aparecem juntos, com o número de vezes. Quando um erro novo aparece, os admins recebem um aviso (no máximo 1 a cada 30 minutos).</p>
        <div id="mtLista"><p class="carregando">Carregando...</p></div>
      </div>`;

    rodarTestes(el.querySelector('[data-st-caixa]'));

    el.querySelector('#mtSalvar').addEventListener('click', async () => {
      const ligado = el.querySelector('#mtLigado').checked;
      const msg = el.querySelector('#mtMsg').value.trim().slice(0, 200);
      // ligar a manutenção também pausa os pedidos no banco (aceitando_pedidos), para ninguém conseguir pedir
      const { error } = await sb.from('configuracoes').update({ manutencao: ligado, manutencao_msg: msg, aceitando_pedidos: !ligado }).eq('id', 1);
      if (error) return PNC.toast(PNC.traduzErro(error.message));
      await PNC.carregar();
      faixa();
      PNC.toast(ligado ? 'Modo manutenção ligado. Pedidos pausados.' : 'Modo manutenção desligado. Pedidos liberados.');
    });

    el.querySelector('#mtTeste').addEventListener('click', async () => {
      enviados.clear(); total = 0;
      const ok = await registrar('outro', 'Erro de teste gerado pelo painel em ' + new Date().toLocaleTimeString('pt-BR'), 'painel/manutencao');
      PNC.toast(ok ? 'Erro de teste registrado. O aviso chega no sino em instantes.' : 'Não consegui registrar o erro de teste.');
      setTimeout(listar, 600);
    });

    el.querySelector('#mtLimpar').addEventListener('click', async () => {
      if (!confirm('Apagar todos os erros já resolvidos?')) return;
      const { error } = await sb.from('erros_site').delete().eq('resolvido', true);
      if (error) return PNC.toast(PNC.traduzErro(error.message));
      PNC.toast('Erros resolvidos apagados.'); listar();
    });

    el.addEventListener('click', async e => {
      const f = e.target.closest('[data-mt-filtro]');
      if (f) {
        filtro = f.dataset.mtFiltro;
        el.querySelectorAll('[data-mt-filtro]').forEach(b => b.classList.toggle('on', b === f));
        return listar();
      }
      const r = e.target.closest('[data-mt-resolver]');
      if (r) {
        const { error } = await sb.from('erros_site').update({ resolvido: filtro === 'abertos' }).eq('id', Number(r.dataset.mtResolver));
        if (error) return PNC.toast(PNC.traduzErro(error.message));
        listar();
      }
    });

    async function listar() {
      const caixa = el.querySelector('#mtLista');
      if (!caixa) return;
      const { data, error } = await sb.from('erros_site').select('*').eq('resolvido', filtro === 'resolvidos').order('ultima_vez', { ascending: false }).limit(60);
      if (error) {
        caixa.innerHTML = /erros_site|does not exist|schema cache/i.test(error.message)
          ? '<p class="msg erro">A tabela de erros ainda não existe. Rode a migração 012_manutencao.sql no Supabase.</p>'
          : `<p class="msg erro">${esc(PNC.traduzErro(error.message))}</p>`;
        return;
      }
      PNC.contarErrosSite();
      if (!data.length) { caixa.innerHTML = `<p class="aviso-vazio">${filtro === 'abertos' ? 'Nenhum erro aberto. ✅' : 'Nenhum erro resolvido guardado.'}</p>`; return; }
      caixa.innerHTML = `<ul class="manut-lista">${data.map(x => `<li>
          <div class="manut-txt"><span class="manut-tipo">${esc(TIPOS[x.tipo] || x.tipo)}</span><b>${esc(x.mensagem)}</b>
            <small>${x.origem ? esc(x.origem) + ' · ' : ''}${esc(x.pagina || '#inicio')} · ${esc(navegador(x.navegador))}</small></div>
          <div class="manut-num"><b>${x.vezes}×</b><small>${esc(quando(x.ultima_vez))}</small></div>
          <button type="button" class="btn-texto" data-mt-resolver="${x.id}">${filtro === 'abertos' ? 'Resolvido' : 'Reabrir'}</button>
        </li>`).join('')}</ul>`;
    }
    listar();
  };

  // este arquivo carrega cedo (para pegar erros desde o começo); a página #status
  // é registrada quando o app.js terminar de carregar
  function registrarPagina() {
    if (!PNC.paginas) return setTimeout(registrarPagina, 30);
    PNC.paginas.status = paginaStatus;
    const rota = (location.hash.replace(/^#\/?/, '').split('/')[0] || '');
    if (rota === 'status' && document.body.dataset.rota !== rota && PNC.render) PNC.render();
  }
  registrarPagina();
})();
