# Pão na Chapa · Restaurante digital (/arquitetura)

Experiência 3D, interativa e independente do site, que mostra como o sistema do Pão na Chapa funciona.
Cada setor de um restaurante virtual representa uma parte real da arquitetura: site, Supabase Auth, funções RPC, PostgreSQL, RLS, Realtime, Storage, webhook, painéis, entregas, mapa e GitHub.

Tudo roda no navegador com **dados fictícios**. Esta pasta não se conecta ao Supabase e não altera nada do site principal, do banco ou da Vercel.

## O que dá para fazer

- **Explorar o restaurante.** Gire a câmera, dê zoom e clique num setor (no chão, no rótulo ou no menu). A câmera se aproxima e abre a explicação do setor, com uma frase pronta para a apresentação.
- **Simular um pedido.** Um pedido fictício atravessa o restaurante em 24 etapas: carrinho, login, crachá JWT, `criar_pedido`, banco, Realtime, painel, cozinha, entregador, GPS, código de 4 números e entrega. Cada etapa tem animação, o nome do componente técnico, uma explicação e um indicador de progresso.
- **Ver as 3 regras de segurança.** São três cenas animadas:
  - o preço adulterado no navegador é recalculado pelo banco;
  - o acesso ao pedido de outro cliente é bloqueado pelo RLS;
  - a chave pública vai para o site, e a chave secreta fica guardada no servidor.
- **Assistir ao documentário.** São 45 cenas automáticas: abertura na rua, os 13 setores, as 3 regras, o pedido completo e o encerramento. Dá para pausar, voltar, avançar, reiniciar e mudar a velocidade. No teclado: espaço pausa e as setas trocam de cena.
- **Caminhar em 1ª pessoa** (botão Caminhar ou tecla C). WASD anda, o mouse olha e Shift corre. Você não atravessa paredes nem móveis grandes. Perto de um setor, a tecla E abre a explicação.
- **Fazer o voo pelo restaurante** (tecla B). A câmera passeia sozinha da rua até o mapa, passando por todos os setores.
- **Usar a câmera livre.** A roda do mouse aproxima na direção do cursor, o botão direito move a vista e o clique duplo aproxima no ponto clicado.
- **Tirar e recolocar a fachada** (botão na barra ou tecla G), para mostrar o restaurante por fora e depois abrir para ver por dentro.
- **Trocar dia e noite** (tecla N). A transição passa pelo pôr do sol, com o letreiro e as luzes acendendo.
- **Controlar o tempo.** "Pausar tudo" (tecla P) congela o restaurante inteiro. A velocidade vai de 0,25× a 2×. E o modo passo a passo (em Ajustes) só avança quando você manda.
- **Pular etapas.** A simulação tem uma linha do tempo clicável: clique em qualquer uma das 24 etapas.
- **Apresentar com passador de slides.** Page Down e Page Up avançam e voltam etapas, cenas ou setores.
- **Ajustar a tela.** Em Ajustes há o modo projetor (letras maiores), a tela cheia (tecla F) e o esconder interface (tecla H). A tecla ? mostra todos os atalhos.
- **Abrir o modo texto.** É o mesmo conteúdo, sem 3D. Ele abre sozinho em aparelhos sem WebGL e também pelo endereço `index.html?modo=texto`.
- **Usar som** (começa desligado) e **gráficos leves** para celular, que são escolhidos sozinhos em aparelhos mais fracos.

## Como abrir no computador

- **Com dois cliques:** abra o `index.html`. A página precisa de internet, porque o Three.js e o GSAP vêm do CDN jsDelivr.
- **Se ficar parado em "Acendendo a chapa...":** abra a pasta pelo VS Code com a extensão **Live Server** (botão direito no `index.html` > *Open with Live Server*).

## Como publicar sem mexer no site

1. Coloque a pasta `arquitetura/` na raiz do repositório, ao lado do `index.html` do site.
2. Faça commit e push. A Vercel publica sozinha.
3. A experiência fica em `https://SEU-SITE.vercel.app/arquitetura/`. O site principal continua igual.

Se o repositório tiver um `vercel.json` com uma regra que manda **todas** as rotas para o `index.html` do site (`rewrites` com `"source": "/(.*)"`), a pasta `/arquitetura/` pode cair no site em vez da experiência. Nesse caso, confira o arquivo antes de publicar.

## Estrutura

```
arquitetura/
  index.html          a página: painéis, botões, carregamento do Three.js e do GSAP
  css/style.css       visual dos painéis (mesma identidade do site)
  js/data.js          os textos e os dados REAIS: setores, 28 tabelas, ligações, 24 etapas, 3 regras
  js/world.js         o restaurante 3D: prédio, setores, personagens, telas, esteiras de dados e efeitos
  js/ambiente.js      céu, nuvens, sol, ciclo dia/noite e acabamento de cinema (brilho suave)
  js/walk.js          caminhar em 1ª pessoa, com colisão nas paredes e móveis
  js/camera.js        abertura, visão geral e aproximação dos setores
  js/simulation.js    tocador de cenas e a simulação do pedido
  js/security.js      as 3 regras de segurança
  js/documentary.js   o documentário automático
  js/ui.js            menu, painéis, modos e botões
  js/audio.js         sons sintetizados (sem arquivos de áudio)
  js/main.js          inicia tudo e escolhe a qualidade dos gráficos
```

Não há modelos, texturas nem áudios para baixar. Tudo é desenhado com formas do Three.js e com textos feitos em canvas, por isso carrega rápido.

## De onde vêm as informações

Os nomes de tabelas, funções, gatilhos, políticas e regras vêm da estrutura exportada do banco em uso, em 04/12/2026.

- **28 tabelas em uso.** A exportação mostrou 31, mas três delas são restos de uma versão antiga do sistema de entregadores e não são usadas pelo site: `pedido_entregas`, `entrega_codigos` e `entregador_auditoria`. A migração `002b` remove essas três.
- **As ligações entre tabelas** desenhadas na Central de dados são as chaves estrangeiras reais.
- **São fictícios:** o pedido `#7F3A2C`, os nomes, o endereço, os valores e o mapa, que é só ilustrativo, no estilo do OpenStreetMap.
