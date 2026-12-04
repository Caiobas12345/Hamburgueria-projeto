/* =====================================================================
   Documentário automático: abertura, passeio pelos setores, as 3 regras,
   o pedido do início ao fim e o encerramento. Tudo acontece dentro do
   restaurante 3D, com legendas sincronizadas e controles.
===================================================================== */
(function (P) {
  const D = (P.doc = {});
  const $ = id => document.getElementById(id);
  let tocador = null;

  const legenda = (titulo, texto) => {
    const el = $('legenda');
    el.innerHTML = '';
    if (titulo) { const b = document.createElement('b'); b.textContent = titulo; el.appendChild(b); }
    if (texto) el.appendChild(document.createTextNode(texto));
    gsap.fromTo(el, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.7 });
  };

  function montarCenas() {
    const W = P.world, cam = P.cam;
    const cenas = [];
    const comanda = on => { $('comanda').hidden = !on; };

    cenas.push({
      dur: 10.5, entrar() {
        W.limpar(); W.destacar(null); comanda(false);
        legenda('', 'Por trás de cada pedido, existe um sistema inteiro trabalhando.');
        cam.abertura();
      }
    });
    cenas.push({
      dur: 5.5, entrar() {
        W.fachada(0, 0.5); W.rotulos(true);
        cam.geral(2);
        legenda('Pão na Chapa', 'Descubra como tudo funciona. Cada setor deste restaurante é uma parte real do sistema.');
      }
    });

    P.ORDEM_TOUR.forEach(id => {
      const d = P.dept(id);
      cenas.push({
        dur: Math.min(10, 5.5 + d.oque.length * 0.02), entrar() {
          W.limpar(); comanda(false);
          W.destacar(id);
          cam.focar(id, 1.8);
          gsap.delayedCall(1.4, () => W.fx.demo(id));
          legenda(`${d.nome} · ${d.tech}`, `${d.oque} ${d.frase}`);
        }
      });
    });

    cenas.push({
      dur: 5, entrar() {
        W.limpar(); W.destacar(null); comanda(false); cam.geral(1.8);
        legenda('Três regras de segurança', 'A segurança não fica na tela: fica no banco. Veja as três regras que protegem o sistema.');
      }
    });
    P.regras.cenas(r => legenda(`Regra ${r.n}`, `${r.t} ${r.x}`)).forEach(c => cenas.push(c));

    cenas.push({
      dur: 5, entrar() {
        W.limpar(); W.destacar(null); cam.geral(1.8);
        legenda('Um pedido do início ao fim', 'Agora acompanhe a comanda de um pedido fictício atravessando todo o restaurante, em 24 etapas.');
      }
    });
    P.sim.cenas((n, e) => {
      comanda(true);
      legenda(`${n + 1}/24 · ${e.t}`, `${e.comp} — ${e.x}`);
    }).forEach(c => cenas.push(c));

    cenas.push({
      dur: 9, entrar() {
        comanda(false); W.destacar(null); W.comanda.mostrar(false);
        cam.geral(2.4);
        legenda('Pão na Chapa', 'Site na vitrine, regras no banco, tudo ao vivo. Por trás de cada pedido, um sistema inteiro trabalhando.');
      }
    });
    return cenas;
  }

  D.iniciar = function () {
    D.parar(true);
    document.body.classList.add('cinema');
    $('doc').hidden = false;
    $('docVel').value = String(P.tempo.escala);
    P.cam.livre = false;
    tocador = P.Tocador(montarCenas(), {
      aoMudar: n => {
        $('docPos').textContent = `${n + 1} / ${tocador.total}`;
        $('docBarra').style.width = ((n + 1) / tocador.total) * 100 + '%';
      },
      aoFim: () => { $('docPausa').textContent = 'Repetir'; tocador.repetir = true; }
    });
    $('docPausa').textContent = 'Pausar';
    tocador.iniciar();
  };
  D.alternar = function () {
    if (!tocador) return;
    if (tocador.repetir) { D.iniciar(); return; }
    tocador.alternar();
  };
  D.prox = () => tocador && tocador.prox();
  D.ant = () => tocador && tocador.ant();
  D.velocidade = v => P.velocidade(v);
  D.ativo = () => !!tocador;
  D.reagendar = () => tocador && tocador.reagendar();
  D.parar = function (silencioso) {
    if (tocador) tocador.parar();
    tocador = null;
    document.body.classList.remove('cinema');
    $('doc').hidden = true;
    $('comanda').hidden = true;
    $('legenda').textContent = '';
    if (!silencioso && P.world) { P.world.limpar(); P.world.destacar(null); P.world.fachada(0, 0.4); P.world.rotulos(true); }
  };
})(window.PNC3D);
