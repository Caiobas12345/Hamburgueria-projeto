# Migrações do banco · Pão na Chapa

Cada migração adiciona tabelas, colunas, regras e funções ao banco. Nenhuma apaga contas, pedidos, endereços ou produtos.
Para rodar uma migração, abra o **Supabase**, vá em **SQL Editor > New query**, cole o arquivo inteiro e clique em **Run**. Sempre use o mesmo projeto Supabase do site.

## Ordem

| Arquivo | O que faz |
|---|---|
| `../schema.sql` | Banco inicial: cardápio, pedidos, login, segurança (RLS) e Storage |
| `001_perfis_usuarios.sql` | Perfis (cliente, entregador, cozinha, admin), suspensão de contas e histórico de alterações |
| `002_fluxo_pedidos.sql` | Os 10 status do pedido, painel da cozinha, histórico com autor e proteção contra pedido duplicado |
| `002b_troca_entregadores_antigo.sql` | **Só para bancos que rodaram uma 003 de entregadores antiga.** Remove o sistema antigo e adapta os dados. Num banco novo, não faz nada |
| `003_entregadores.sql` | Painel do entregador, código de entrega (4 números ou QR), perfil público e cursos |
| `004_cupons_fidelidade.sql` | Cupons (desconto em %, entrega grátis, só no 1º pedido) e pontos de fidelidade |
| `005_avaliacoes.sql` | Avaliações do pedido, dos produtos e do entregador, com aprovação no painel |
| `006_estoque_relatorios.sql` | Estoque por produto, com histórico, e relatórios de vendas |
| `007_extras.sql` | Pedido agendado, gorjeta, foto do cliente, indique e ganhe e a versão final de `criar_pedido` |
| `008_notificacoes_localizacao.sql` | Notificações (sino e celular), lembrete de agendado (pg_cron) e localização do entregador |
| `009_fundo_padrao.sql` | Fundo decorativo de ícones (cor, força e tamanho pelo painel) |
| `009b_ajustes_mais_pedidos_adicionais.sql` | Ajustes feitos direto no banco: "mais pedidos" da vitrine e regra de quem vê os adicionais |
| `010_corrige_perfil_ao_confirmar_email.sql` | Corrige o gatilho de perfis: entregador e cozinha não voltam mais a ser cliente quando confirmam ou trocam o e-mail |
| `011_fixa_search_path.sql` | Fixa o caminho de busca de 4 funções (aviso de segurança do Supabase), sem mudar o que elas fazem |
| `012_manutencao.sql` | Manutenção: tabela `erros_site` com os erros do site, aviso aos admins (sino e celular) e modo manutenção em `configuracoes` |
| `013_chapinha.sql` | Chapinha: tabela `chapinha_uso` e função `chapinha_contar`, que limitam as perguntas para a IA (só a Edge Function usa) |

Para montar um banco novo, rode todos em ordem: `schema.sql`, `001`, `002`, `003` ... `013`.
Se preferir um arquivo só, use `../schema_completo.sql`, que tem o banco inteiro.

## Como estes arquivos foram feitos

Os arquivos de `003` a `008`, o `002b` e o `009b` foram **reconstruídos a partir do banco em uso**, com base na exportação da estrutura feita em 04/12/2026:

- Cada função aparece **uma vez**, já na versão final. Algumas usam colunas que só são criadas em migrações seguintes, por isso o sistema só fica completo depois de rodar todas.
- A divisão em arquivos segue os temas do README. A ordem exata em que cada coisa foi criada originalmente não pôde ser recuperada.
- Ficaram de fora do Git:
  - **O webhook `enviar-push`**, porque carrega um segredo. Ele é criado pelo painel do Supabase, com o passo a passo na 008.
  - **O agendamento do pg_cron**: o nome e a frequência foram reconstruídos. Para conferir, rode `select jobname, schedule from cron.job;`.
- As tabelas novas dão ao site apenas os acessos que ele usa (ler, inserir, alterar e apagar). Os acessos que o Supabase dá por padrão e o site não usa (`TRUNCATE`, `REFERENCES`, `TRIGGER`) foram retirados.
