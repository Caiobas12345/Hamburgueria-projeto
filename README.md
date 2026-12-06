# Pão na Chapa · plataforma de pedidos e gestão de hamburgueria

Site completo da hamburgueria **Pão na Chapa**: o cliente vê o cardápio, monta o pedido, paga na entrega ou por PIX e acompanha tudo ao vivo. A equipe trabalha em painéis próprios: administração, cozinha e entregador.

- **Site no ar:** https://hamburgueria-projeto.vercel.app
- **Cardápio pelo QR code:** https://hamburgueria-projeto.vercel.app/m
- **Restaurante 3D (apresentação da arquitetura):** https://hamburgueria-projeto.vercel.app/arquitetura

Feito em **HTML, CSS e JavaScript puros** (sem framework e sem instalação), com **Supabase** como back-end: banco PostgreSQL, login, arquivos, tempo real e uma função de servidor para as notificações. Publicado na **Vercel**, direto do GitHub.

---

## O que o sistema faz

| Quem usa | O que faz |
|---|---|
| **Cliente** | Cardápio com fotos e vídeos, adicionais e tamanhos, carrinho, cupom e pontos, entrega ou retirada, pedido agendado, gorjeta, acompanhamento ao vivo com mapa do entregador, código/QR de entrega, avaliações, favoritos, endereços, indique e ganhe. |
| **Cozinha** (`#cozinha`) | Vê só os pedidos aceitos, com itens, adicionais e observações (sem telefone, endereço ou valores). Marca "em preparo" e "pronto". |
| **Entregador** (`#entregador`) | Pega as entregas prontas, sai para entrega (envia a localização) e confirma com o código de 4 números ou o QR do cliente. |
| **Admin** (`#admin`) | Pedidos, produtos, categorias, adicionais, campanhas, bairros e taxas, cupons e pontos, avaliações, estoque, relatórios, usuários, QR do cardápio, manutenção e configurações. |

Para todos: sino de notificações (também no celular, com o site fechado), tema claro, escuro ou automático, painel de acessibilidade com VLibras, e página **"Tudo funcionando?"** (`#status`).

---

## Tecnologias

| Camada | Tecnologia | Onde está |
|---|---|---|
| Telas (front-end) | HTML, CSS e JavaScript puros | `index.html`, `css/`, `js/` |
| Banco de dados | PostgreSQL no Supabase, com **RLS** (regras de segurança por linha) | `supabase/` |
| Login | Supabase Auth: e-mail e senha ou conta Google | `js/app.js` |
| Fotos e vídeos | Supabase Storage (bucket `midia`) | `js/admin.js` |
| Tempo real | Supabase Realtime: as telas se atualizam sozinhas | `js/app.js`, `js/admin.js`, `js/cozinha.js`, `js/notificacoes.js` |
| Notificação no celular | Web Push + Edge Function (Deno) chamada por um Webhook do banco | `sw.js`, `supabase/functions/enviar-push/index.ts` |
| Mapa | OpenStreetMap com Leaflet | `js/app.js` |
| Hospedagem | Vercel, publicando direto do GitHub | — |

---

## Pastas e arquivos

```
Hamburgueria-projeto/
├── index.html              estrutura do site: topo, rodapé, barra do celular, janela e ordem dos scripts
├── manifest.webmanifest    permite "Adicionar à tela inicial" no celular (nome, ícones, cores)
├── sw.js                   service worker: recebe as notificações do celular com o site fechado
├── README.md               este guia
├── MAPA-DO-CODIGO.md       onde cada passo do pedido aparece no código
├── js/                     a lógica do site (detalhes abaixo)
├── css/                    o visual do site (detalhes abaixo)
├── assets/                 imagens (logo, ícones, banner) e vídeos
├── m/                      endereço curto /m do QR code do cardápio
├── supabase/               banco de dados: estrutura, migrações e a função de notificações
├── ferramentas/            página que gera as chaves das notificações (uso único)
└── arquitetura/            restaurante 3D que explica o sistema (apresentação)
```

### `js/` (lógica)

| Arquivo | O que faz |
|---|---|
| `config.js` | Endereço do Supabase e a **chave pública** (pode ficar no navegador; quem protege os dados é o RLS) |
| `padrao.js` | Desenha o fundo de ícones de hamburgueria (carrega antes da página) |
| `tema.js` | Tema claro, escuro ou automático (carrega antes da página, para não piscar) |
| `dados.js` | Liga no Supabase e carrega o cardápio, as configurações e as regras de preço e horário |
| `manutencao.js` | Registra os erros do site, mostra a faixa de manutenção, a página `#status` e a seção Manutenção do painel |
| `carrinho.js` | Carrinho salvo no navegador (funciona sem login) |
| `app.js` | O coração do site: páginas, roteador (`#inicio`, `#cardapio`...), login, conta, checkout e acompanhamento do pedido |
| `admin.js` | Painel administrativo (`#admin`) |
| `cozinha.js` | Painel da cozinha (`#cozinha`) |
| `entregador.js` | Painel do entregador (`#entregador`) e o perfil público dele |
| `qr.js` | Gera QR codes sem biblioteca externa (código de entrega e QR do cardápio) |
| `notificacoes.js` | Sino de avisos e a ativação das notificações no celular |
| `animacoes.js` | Animações (entrada dos itens, bolinha voando até a sacola). Respeita "reduzir movimento" |
| `vitrine-cliente.js` | Mostra o cardápio no fim das telas do cliente |
| `opcoes.js` | Menu de Opções (no celular é o ☰), páginas de políticas, tema, trocar de conta e a aba Ajustes |
| `como-funciona.js` | Página "Como cuidamos do seu pedido" (`#como-funciona`), com o vídeo |
| `menu.js` | Cardápio virtual do QR (`#menu`) e a seção "QR do cardápio" do painel |
| `compartilhar.js` | Compartilhar o carrinho com um amigo (link `#compartilhado/...`) |
| `chapinha.js` | Chapinha, o assistente do site: respostas prontas com os dados do site, voz e IA de reserva |
| `acessibilidade.js` | Painel de acessibilidade: texto maior, contraste, parar animações, régua, leitura em voz alta, Fale com o Chapinha, VLibras |
| `documentacao.js` | Documentação técnica dentro do site (`#docs`, só admin) |

### `css/` (visual)

| Arquivo | O que faz |
|---|---|
| `style.css` | Todo o visual base: cores, fontes, páginas, painéis e versão para celular |
| `fundo.css` | Fundo de ícones e o botão "voltar ao topo" |
| `opcoes.css` | Menu de Opções e páginas de políticas |
| `tema.css` | Cores do tema escuro e o seletor de tema |
| `como-funciona.css` | Página "Como cuidamos do seu pedido" |
| `menu.css` | Cardápio virtual e cartaz do QR (inclusive para impressão) |
| `manutencao.css` | Página de status, faixa de manutenção e seção do painel |
| `compartilhar.css` | Botão e janela de compartilhar o carrinho |
| `chapinha.css` | Balão de conversa do Chapinha |
| `acessibilidade.css` | Painel de acessibilidade e os modos (contraste, texto maior...) |
| `celular.css` | Ajustes finais do celular: menu único, botões flutuantes, "Finalizar" fixo e aba Ajustes |

### `assets/`

| Arquivo | O que é |
|---|---|
| `img/logo.svg` | Logo do site |
| `img/icone.svg`, `img/icone-192.png`, `img/icone-512.png`, `img/apple-touch-icon.png` | Ícones da aba e da tela inicial do celular |
| `img/banner.jpg` | Capa do banner da página inicial |
| `img/como-funciona.jpg` | Capa do vídeo demonstrativo |
| `video/banner.mp4` | Vídeo do banner |
| `video/como-funciona.mp4` | Vídeo 3D "A vida de um pedido" (versão leve para o site) |
| `img/chapinha/` | Rosto do Chapinha (boca fechada, aberta e piscando), feito com o mesmo boneco 3D do vídeo |
| `audio/chapinha/` | Falas fixas do Chapinha gravadas no ElevenLabs (lista em `audio/chapinha/LEIA-ME.md`) |

### `supabase/`

| Arquivo | O que é |
|---|---|
| `schema.sql` | Banco inicial (cardápio, pedidos, login, RLS e Storage) |
| `schema_completo.sql` | O banco inteiro num arquivo só (para montar do zero) |
| `migracoes/001` a `013` | As melhorias do banco, uma por etapa. Veja `migracoes/LEIA-ME.md` |
| `functions/enviar-push/index.ts` | Edge Function que envia as notificações para os celulares |
| `functions/chapinha/index.ts` | Edge Function da IA de reserva do Chapinha (Claude Haiku), com limite de uso |

### Outras pastas

| Pasta | O que é |
|---|---|
| `m/` | Só um `index.html` que redireciona para `#menu`. Existe para o QR do cardápio ter um endereço curto (`/m`), porque o gerador de QR do site aceita até 42 caracteres |
| `ferramentas/` | `gerar-chaves-push.html`: gera as chaves das notificações no próprio navegador (uso único, nada é enviado) |
| `arquitetura/` | Restaurante 3D (Three.js) que mostra os setores do sistema, o caminho do pedido e as regras de segurança. Tem o próprio `README.md` |

---

## Páginas do site

O site é uma página só (`index.html`). Trocar de página só troca o conteúdo do `<main>`, conforme o `#` do endereço.

| Endereço | Página |
|---|---|
| `#inicio` | Página inicial |
| `#cardapio`, `#categoria/...`, `#novidades`, `#explorar/...` | Cardápio, categorias, novidades e campanhas |
| `#menu` (ou `/m`) | Cardápio virtual do QR code |
| `#carrinho`, `#checkout` | Carrinho e finalização |
| `#pedido/ID` | Acompanhamento do pedido |
| `#entrar`, `#criar-conta`, `#recuperar-senha`, `#nova-senha` | Login e conta |
| `#conta/...` | Minha conta: pedidos, pontos, dados, endereços, favoritos e ajustes |
| `#como-funciona` | Como cuidamos do seu pedido (com o vídeo) |
| `#status` | Tudo funcionando? |
| `#politicas/...` | Privacidade, termos, entrega, cancelamento e acessibilidade |
| `#admin/...`, `#cozinha`, `#entregador`, `#docs` | Áreas da equipe |

---

## Fluxo do pedido

```
aguardando_confirmacao
  → (PIX) aguardando_pagamento → pagamento_aprovado   |   (dinheiro/cartão) confirmado
  → em_preparo → pronto
  → (entrega) aguardando_entregador → saiu_entrega
  → entregue          (ou cancelado, nas etapas permitidas)
```

- O banco só aceita o próximo passo certo (`mudar_status_pedido`): ninguém pula etapa, e pedido entregue ou cancelado não muda mais.
- **Admin:** aceita, confirma o PIX recebido, despacha, marca como entregue e cancela (com motivo).
- **Cozinha:** inicia o preparo, marca pronto e entrega as retiradas no balcão.
- **Entregador:** o primeiro que clica em "Pegar entrega" fica com ela. Endereço, primeiro nome e telefone do cliente só aparecem enquanto a entrega está com ele. Confirma com o código de 4 números ou o QR. Depois de 5 códigos errados, só a loja confirma.
- **Cliente:** acompanha cada etapa ao vivo e pode cancelar enquanto o pedido não foi aceito.

O passo a passo com arquivo e função de cada etapa está no **`MAPA-DO-CODIGO.md`**.

---

## Perfis e permissões

- **Cliente:** perfil de todo cadastro novo.
- **Entregador e Cozinha:** o admin muda no painel (Usuários → Alterar perfil).
- **Admin:** só pela tabela `admins_autorizados`, no SQL Editor do Supabase, nunca pelo painel: `insert into admins_autorizados (email) values ('email@exemplo.com');`
- Ninguém muda o próprio perfil. Conta suspensa mantém os dados, mas não faz pedidos. Toda alteração de perfil fica no histórico (quem, quando e por quê).

---

## Segurança

1. **O preço não vem do navegador.** O carrinho manda só os IDs e as quantidades. O banco busca os preços e calcula o total, os cupons e os pontos (`criar_pedido`).
2. **RLS (Row Level Security).** Em cada consulta, o banco confere quem está logado (`auth.uid()`). O cliente só vê os próprios pedidos e endereços. A cozinha não vê dados pessoais. Só o admin edita o cardápio.
3. **Funções protegidas.** As ações sensíveis passam por funções do banco que conferem o perfil de quem chama (`admin_*`, `entregador_*`, `mudar_status_pedido`).
4. **Chaves.** Em `js/config.js` vai só a chave **pública** (publishable/anon). A chave secreta, a chave privada das notificações e o segredo do Webhook ficam só no Supabase, nunca no site nem no GitHub.
5. **Texto seguro.** Todo texto que vem do banco passa por `PNC.esc()` antes de ir para a tela, contra injeção de código (XSS).

---

## Banco de dados e migrações

Cada arquivo de `supabase/migracoes/` só **acrescenta** tabelas, colunas, regras e funções: não apaga contas, pedidos, endereços nem produtos. Para rodar: Supabase → **SQL Editor** → **New query** → cole o arquivo inteiro → **Run**. Todos podem rodar de novo sem estragar nada.

| Arquivo | O que faz |
|---|---|
| `001` | Perfis, suspensão de contas e histórico de alterações |
| `002` | Os 10 status do pedido, cozinha, histórico com autor e proteção contra pedido duplicado |
| `002b` | Só para bancos com uma 003 antiga: limpa o sistema antigo de entregadores |
| `003` | Entregadores: painel, código de entrega com QR, perfil público e cursos |
| `004` | Cupons e pontos de fidelidade |
| `005` | Avaliações, com aprovação no painel |
| `006` | Estoque e relatórios |
| `007` | Pedido agendado, gorjeta, foto do cliente e indique e ganhe |
| `008` | Notificações (sino e celular), lembrete de agendado e localização do entregador |
| `009` / `009b` | Fundo de ícones; ajustes de "mais pedidos" e adicionais |
| `010` | Correção: perfil não volta a "cliente" ao confirmar o e-mail |
| `011` | Segurança: caminho de busca fixo em 4 funções |
| `012` | Manutenção: registro de erros do site, aviso ao admin e modo manutenção |
| `013` | Chapinha: contador de perguntas para a IA (limite por pessoa e teto por dia) |

Detalhes e ordem completa: **`supabase/migracoes/LEIA-ME.md`**.

---

## Recursos em detalhe

**Cupons e pontos** (painel → Cupons e pontos). Cupom de desconto em % (com teto opcional) ou entrega grátis, com pedido mínimo, limite de usos, validade e "só no 1º pedido". Os pontos começam desligados: a loja define quantos pontos vale cada real e quanto vale a troca. Os pontos entram quando o pedido é entregue. O banco sempre recalcula o desconto; o site só mostra uma prévia.

**Avaliações.** Depois da entrega, o cliente avalia uma vez: nota geral, estrelas por produto e para o entregador. O comentário só aparece no site depois que a loja aprova, e só com o primeiro nome e a inicial do sobrenome.

**Estoque e relatórios.** O controle de estoque é ligado produto a produto: baixa no pedido, volta no cancelamento, e com zero o produto aparece esgotado. Os relatórios mostram faturamento, mais vendidos e formas de pagamento, e podem ser baixados em planilha (CSV).

**Extras.** Pedir de novo, pedido agendado, gorjeta, foto de perfil e indique e ganhe. Tudo começa desligado no painel.

**Notificações.** O banco cria os avisos sozinho (pedido novo, mudança de etapa, recado, entrega disponível, erro no site...). No celular, com o site fechado: ative em "Ativar notificações neste aparelho". No iPhone (iOS 16.4+), só com o site instalado na tela de início. Configuração única no Supabase:
1. Gere as chaves em `ferramentas/gerar-chaves-push.html`.
2. Ponha a chave pública em `js/config.js` → `vapidPublica`.
3. Publique a Edge Function `enviar-push` com o `index.ts`, com **Verify JWT desligado** (a função confere o próprio segredo).
4. Em Edge Functions → Secrets, cadastre `VAPID_PUBLICA`, `VAPID_PRIVADA`, `VAPID_EMAIL` e `PUSH_SEGREDO`.
5. Em Database → Webhooks, crie um webhook na tabela `notificacoes` (evento Insert) para a função `enviar-push`, com o cabeçalho `x-pnc-segredo` igual ao `PUSH_SEGREDO`.

**Localização do entregador.** Depois de "Saí para entrega", o celular dele envia a posição a cada 15 s enquanto o painel está aberto. Só o cliente daquele pedido (e o admin) vê, no mapa. A posição é apagada quando o pedido termina.

**Cardápio virtual com QR** (painel → QR do cardápio). Gera o cartaz com o QR para imprimir (1 ou 4 por folha) ou baixar em PNG. O QR abre `/m`, que leva ao cardápio do celular (`#menu`), com busca e abas por categoria.

**Manutenção** (painel → Manutenção):
- erros que acontecem no navegador dos clientes ficam guardados, com os iguais agrupados;
- o admin recebe um aviso, no máximo 1 a cada 30 minutos;
- o botão **Modo manutenção** mostra uma faixa para os clientes e pausa os pedidos;
- a página pública `#status` testa banco, login, tempo real, fotos, pedidos e notificações.

**Chapinha** (Acessibilidade → Fale com o Chapinha). O chapeiro do vídeo vira assistente do site:
- responde por texto e voz, e o cliente pode digitar ou falar pelo microfone;
- as perguntas comuns (pedido, entrega, horário, combos, promoções, carrinho, cupom, conta...) têm **respostas prontas** com os dados reais do site, de graça;
- só o que ele não reconhece vai para a **IA de reserva** (Edge Function `chapinha`, Claude Haiku), com limite de 20 perguntas por pessoa e 300 no site por dia. A chave da IA fica só no Supabase (secret `ANTHROPIC_API_KEY`). Sem crédito ou sem chave, o Chapinha continua com as respostas prontas;
- as falas fixas tocam o MP3 gravado em `assets/audio/chapinha/`; o resto usa a voz do navegador com o tom do Chapinha.
- dois modos, escolhidos nas configurações dele (⚙): **chat** (mensagens) e **visual** (ele aparece inteiro, acena, mexe a boca e você fala pelo microfone, com legenda);
- conta 3 piadas e, se pedirem pra dançar, a janela vira uma **festa**: o cenário se monta, o Chapinha vira DJ e a turma do vídeo (Ana, Beto, Leo e Julia) dança (`assets/video/chapinha-festa.mp4`). A música da festa é um trecho da "Ready" (`festa-musica.mp3`; a original feita por código fica em `festa-musica-original.mp3`); nas configurações dá para escolher uma música do próprio aparelho, que fica só naquele navegador e nunca vai para o site.

**Tema e acessibilidade.** Tema claro, escuro ou automático (segue o celular), escolhido em Opções → Ajustes ou em Minha conta → Ajustes. O botão azul de acessibilidade tem texto maior, alto contraste, parar animações, régua de leitura, leitura em voz alta e VLibras. Tudo fica salvo no aparelho.

---

## Fotos e vídeos

- Envie pelo painel (botão **Enviar**): vão para o Storage do Supabase (bucket `midia`, até 50 MB).
- Vídeos em MP4 (H.264), sem áudio, de 5 a 15 s em loop, de preferência até 8 MB. Banner e categorias em 1920×1080; versão do celular opcional em 1080×1350 ou 1080×1920.
- Sem vídeo, o site usa a foto de capa. O campo **foco** (ex.: `50% 30%`) define qual parte da imagem fica visível quando o celular corta.

---

## Como publicar uma alteração

```powershell
git add <arquivos>
git commit -m "o que mudou"
git push
```

O `git push` envia para os dois repositórios do projeto (o da equipe e o ligado à Vercel). A Vercel publica sozinha em cerca de 1 minuto.
