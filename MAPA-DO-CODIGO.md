# Mapa do código · Pão na Chapa

Este guia mostra onde cada parte do sistema aparece no código. O caminho segue o desenho do quadro:
**Cliente em casa → Pedido → Retaguarda (hamburgueria) → App do entregador → Entrega → Cliente.**

## Como achar qualquer coisa em 5 segundos

No VS Code, aperte **Ctrl+Shift+F** e procure:

| Procure por | Acha |
|---|---|
| `[FLUXO` | Todos os pontos do caminho do pedido, em ordem (1 a 11) |
| `[FLUXO 4` | Só um passo específico (troque o número) |
| `[SEGURANÇA]` | Onde o sistema se protege (login, preços, permissões) |
| `sb.rpc('nome'` | Onde o site chama uma função do banco |
| `sb.from('tabela'` | Onde o site lê ou grava uma tabela |

## Stack (tecnologias)

| Camada | Tecnologia | Onde está |
|---|---|---|
| Tela (front-end) | HTML, CSS e JavaScript puros, sem framework | `index.html`, `css/`, `js/` |
| Banco de dados | PostgreSQL no Supabase | `supabase/schema.sql`, `supabase/migracoes/` |
| Login | Supabase Auth (e-mail/senha e Google) | `js/app.js` (`enviarAuth`, `entrarComGoogle`) |
| Fotos e vídeos | Supabase Storage (bucket `midia`) | `js/admin.js` (`enviar`) |
| Tempo real | Supabase Realtime | `PNC.canal(...)` em `app.js`, `admin.js`, `notificacoes.js` |
| Notificação no celular | Web Push + Edge Function (Deno) | `sw.js`, `supabase/functions/enviar-push/index.ts` |
| Hospedagem | Vercel (publica direto do GitHub) | — |

## O caminho do pedido (o desenho do quadro)

| Passo | O que acontece | Arquivo · função | Banco |
|---|---|---|---|
| **1. Cardápio** | O site abre e carrega produtos, preços e configurações | `js/dados.js` · `PNC.carregar` | tabelas `produtos`, `categorias`, `adicionais`, `configuracoes` |
| **2. Carrinho** | Cliente escolhe lanche, tamanho, adicionais | `js/app.js` · `colocarNoCarrinho`, `adicionarRapido` → `js/carrinho.js` · `adicionar` | nenhum (fica no navegador, `localStorage`) |
| **3. Login** | Para finalizar precisa de conta | `js/app.js` · `irParaCheckout`, `enviarAuth`, `entrarComGoogle`, `onAuthStateChange` | Supabase Auth + gatilho `sincroniza_perfil` cria a linha em `perfis` |
| **4. Pedido (seta "PEDIDO" do quadro)** | Cliente confirma no checkout | `js/app.js` · `P.checkout` → `sb.rpc('criar_pedido')` | — |
| **5. Banco recebe** | Confere tudo, **recalcula o preço** e grava | função SQL `criar_pedido` | `pedidos`, `pedido_itens`, `pedido_eventos` |
| **6. Retaguarda** | Painel do admin recebe na hora (som), aceita o pedido | `js/admin.js` · `pedidos`, canal `admin-pedidos`, `mudar_status_pedido` | Realtime na tabela `pedidos` |
| **7. Cozinha** | Inicia preparo e marca pronto | `js/cozinha.js` · `carregar`, botões → `mudar_status_pedido` | função `cozinha_pedidos` (sem dados pessoais) |
| **8. App do entregador** | Pega a entrega e sai | `js/entregador.js` · `entregador_pegar`, `entregador_sair` | funções `entregador_*` |
| **9. Cliente acompanha** | Linha do tempo e mapa atualizam sozinhos | `js/app.js` · `P.pedido` (canal Realtime), `acompanharMapa` | `pedidos`, localização do entregador |
| **10. Entrega** | Cliente mostra o código de 4 números / QR, entregador confirma | `js/app.js` (`mostraCodigo`), `js/qr.js`, `js/entregador.js` · `entregador_confirmar` | status vira `entregue` |
| **11. Avisos** | Sino no site e notificação no celular | `js/notificacoes.js`, `sw.js`, `enviar-push/index.ts` | `notificacoes`, `push_inscricoes` |

### Status do pedido (ordem)

```
aguardando_confirmacao
  → (PIX) aguardando_pagamento → pagamento_aprovado   |   (dinheiro/cartão) confirmado
  → em_preparo → pronto
  → (entrega) aguardando_entregador → saiu_entrega
  → entregue          (ou cancelado em etapas permitidas)
```

Quem muda cada etapa: **admin** aceita, confirma o PIX e cancela; a **cozinha** marca em preparo e pronto; o **entregador** marca que saiu e confirma com o código.
A regra de "qual é o próximo passo" fica no banco (`mudar_status_pedido`), então ninguém pula etapa.

## Os 4 perfis

| Perfil | Tela | Pode |
|---|---|---|
| Cliente | `#conta`, `#checkout`, `#pedido/ID` | fazer pedido, ver só os próprios pedidos e endereços |
| Cozinha | `#cozinha` (`js/cozinha.js`) | ver itens e mudar preparo/pronto (sem telefone, endereço e valores) |
| Entregador | `#entregador` (`js/entregador.js`) | pegar entrega; vê endereço e telefone só da entrega dele |
| Admin | `#admin` (`js/admin.js`) | tudo; vira admin só pela tabela `admins_autorizados` |

## Segurança em 3 frases (para responder rápido)

1. **O preço não vem do navegador**: o carrinho manda só IDs e quantidades (`carrinho.paraPedido`). O banco busca os preços e calcula o total (`criar_pedido`).
2. **RLS (Row Level Security)**: o banco confere em cada consulta quem está logado (`auth.uid()`). O cliente só enxerga os próprios pedidos, mesmo que tente pelo console.
3. **A chave em `js/config.js` é pública de propósito**: ela não dá poder nenhum sozinha. A chave secreta fica só no Supabase.

## ⚠️ Pendência importante no repositório

O site chama **45 funções do banco**, mas só **6** estão nos arquivos SQL do GitHub (`criar_pedido`, `mais_pedidos` e as 4 `admin_*` de usuários).
As migrações `002` a `008` (status novos, cozinha, entregador, cupons, avaliações, estoque, notificações) foram rodadas no Supabase mas **não estão na pasta `supabase/migracoes/`**.
O `criar_pedido` do `schema.sql` também é a versão antiga (sem cupom, pontos, gorjeta e agendamento).

Para resolver, exporte as funções que estão no ar. No Supabase, abra **SQL Editor → New query**, cole a consulta abaixo e clique em **Run**:

```sql
select string_agg(pg_get_functiondef(p.oid), E';\n\n' order by p.proname) as funcoes
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public';
```

Copie o resultado, salve como `supabase/funcoes_em_uso.sql` e suba no GitHub. Assim, se o professor pedir para ver `mudar_status_pedido` ou o cálculo do cupom, vocês conseguem mostrar.
