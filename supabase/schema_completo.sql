-- =====================================================================
-- PÃO NA CHAPA · schema_completo.sql — o banco inteiro num arquivo só
--
-- Estado final do banco (depois de schema.sql + 001 a 012), RECONSTRUÍDO a partir da
-- exportação de 04/12/2026. Serve para:
--   - mostrar a estrutura completa (tabelas, regras, segurança e funções);
--   - criar um projeto Supabase NOVO do zero, rodando só este arquivo.
-- Num banco que já tem o projeto, use as migrações (pasta migracoes/), não este arquivo.
--
-- Depois de rodar num projeto novo:
--   1. Cadastre o e-mail do administrador (fim do arquivo) e entre no site com ele.
--   2. Crie o webhook enviar-push pelo painel (veja a migração 008).
-- =====================================================================

set check_function_bodies = off;
create extension if not exists pgcrypto;


-- ---------------------------------------------------------------------
-- 1. TABELAS
-- ---------------------------------------------------------------------

create table if not exists public.adicionais (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  nome text NOT NULL,
  preco numeric(10,2) NOT NULL DEFAULT 0,
  disponivel boolean NOT NULL DEFAULT true,
  ordem integer NOT NULL DEFAULT 0
);

create table if not exists public.admins_autorizados (
  email text NOT NULL
);

create table if not exists public.avaliacao_produtos (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  avaliacao_id bigint NOT NULL,
  produto_id bigint NOT NULL,
  nota integer NOT NULL
);

create table if not exists public.avaliacoes (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  pedido_id bigint NOT NULL,
  usuario_id uuid NOT NULL,
  entregador_id uuid,
  nota integer NOT NULL,
  comentario text NOT NULL DEFAULT ''::text,
  nota_entregador integer,
  aprovada boolean NOT NULL DEFAULT false,
  moderada_em timestamp with time zone,
  moderada_por uuid,
  criado_em timestamp with time zone NOT NULL DEFAULT now()
);

create table if not exists public.bairros (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  nome text NOT NULL,
  taxa numeric(10,2) NOT NULL,
  ativo boolean NOT NULL DEFAULT true
);

create table if not exists public.campanhas (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  slug text NOT NULL,
  titulo text NOT NULL,
  chamada text NOT NULL DEFAULT ''::text,
  descricao text NOT NULL DEFAULT ''::text,
  capa_url text,
  video_url text,
  video_mobile_url text,
  foco text NOT NULL DEFAULT '50% 50%'::text,
  fotos text[] NOT NULL DEFAULT '{}'::text[],
  produtos bigint[] NOT NULL DEFAULT '{}'::bigint[],
  ordem integer NOT NULL DEFAULT 0,
  ativo boolean NOT NULL DEFAULT true
);

create table if not exists public.categorias (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  slug text NOT NULL,
  nome text NOT NULL,
  descricao text NOT NULL DEFAULT ''::text,
  capa_url text,
  video_url text,
  video_mobile_url text,
  foco text NOT NULL DEFAULT '50% 50%'::text,
  fotos text[] NOT NULL DEFAULT '{}'::text[],
  ordem integer NOT NULL DEFAULT 0,
  ativo boolean NOT NULL DEFAULT true
);

create table if not exists public.configuracoes (
  id integer NOT NULL DEFAULT 1,
  nome_loja text NOT NULL DEFAULT 'Pão na Chapa'::text,
  whatsapp text NOT NULL DEFAULT ''::text,
  aviso text NOT NULL DEFAULT ''::text,
  endereco text NOT NULL DEFAULT ''::text,
  sobre text NOT NULL DEFAULT ''::text,
  instagram text NOT NULL DEFAULT ''::text,
  horarios jsonb NOT NULL DEFAULT '[]'::jsonb,
  aceitando_pedidos boolean NOT NULL DEFAULT true,
  entrega_ativa boolean NOT NULL DEFAULT true,
  retirada_ativa boolean NOT NULL DEFAULT true,
  taxa_padrao numeric(10,2),
  pedido_minimo numeric(10,2) NOT NULL DEFAULT 0,
  tempo_entrega text NOT NULL DEFAULT ''::text,
  tempo_retirada text NOT NULL DEFAULT ''::text,
  pagamentos jsonb NOT NULL DEFAULT '{"pix": true, "cartao": true, "dinheiro": true}'::jsonb,
  chave_pix text NOT NULL DEFAULT ''::text,
  banner_video_url text DEFAULT 'assets/video/banner.mp4'::text,
  banner_video_mobile_url text,
  banner_poster_url text DEFAULT 'assets/img/banner.jpg'::text,
  banner_titulo text NOT NULL DEFAULT ''::text,
  banner_texto text NOT NULL DEFAULT ''::text,
  banner_foco text NOT NULL DEFAULT '50% 50%'::text,
  agendamento_ativo boolean NOT NULL DEFAULT false,
  gorjeta_ativa boolean NOT NULL DEFAULT false,
  fundo_ativo boolean NOT NULL DEFAULT true,
  fundo_cor text NOT NULL DEFAULT '#D7261E'::text,
  fundo_forca integer NOT NULL DEFAULT 14,
  fundo_tamanho integer NOT NULL DEFAULT 520
);

create table if not exists public.cupons (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  codigo text NOT NULL,
  descricao text NOT NULL DEFAULT ''::text,
  tipo text NOT NULL,
  valor numeric(10,2) NOT NULL DEFAULT 0,
  desconto_maximo numeric(10,2),
  pedido_minimo numeric(10,2) NOT NULL DEFAULT 0,
  so_primeiro_pedido boolean NOT NULL DEFAULT false,
  limite_total integer,
  limite_por_cliente integer DEFAULT 1,
  inicio timestamp with time zone,
  fim timestamp with time zone,
  ativo boolean NOT NULL DEFAULT true,
  criado_por uuid,
  criado_em timestamp with time zone NOT NULL DEFAULT now(),
  atualizado_em timestamp with time zone NOT NULL DEFAULT now()
);

create table if not exists public.enderecos (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  usuario_id uuid NOT NULL DEFAULT auth.uid(),
  apelido text NOT NULL DEFAULT 'Casa'::text,
  rua text NOT NULL,
  numero text NOT NULL,
  complemento text NOT NULL DEFAULT ''::text,
  bairro text NOT NULL,
  cidade text NOT NULL DEFAULT ''::text,
  referencia text NOT NULL DEFAULT ''::text,
  criado_em timestamp with time zone NOT NULL DEFAULT now()
);

create table if not exists public.entrega_localizacao (
  pedido_id bigint NOT NULL,
  entregador_id uuid NOT NULL,
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  precisao real,
  atualizado_em timestamp with time zone NOT NULL DEFAULT now()
);

create table if not exists public.entregador_cursos (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  usuario_id uuid NOT NULL,
  nome text NOT NULL,
  instituicao text NOT NULL DEFAULT ''::text,
  concluido_em date,
  criado_em timestamp with time zone NOT NULL DEFAULT now(),
  adicionado_por uuid
);

create table if not exists public.entregador_perfis (
  usuario_id uuid NOT NULL,
  foto_url text NOT NULL DEFAULT ''::text,
  atualizado_em timestamp with time zone NOT NULL DEFAULT now(),
  sobre text NOT NULL DEFAULT ''::text,
  veiculo_tipo text NOT NULL DEFAULT ''::text,
  veiculo_cor text NOT NULL DEFAULT ''::text,
  veiculo_placa text NOT NULL DEFAULT ''::text,
  mostrar_placa boolean NOT NULL DEFAULT false
);

create table if not exists public.estoque_movimentos (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  produto_id bigint NOT NULL,
  quantidade integer NOT NULL,
  tipo text NOT NULL,
  pedido_id bigint,
  usuario_id uuid,
  motivo text NOT NULL DEFAULT ''::text,
  saldo integer NOT NULL,
  criado_em timestamp with time zone NOT NULL DEFAULT now()
);

create table if not exists public.favoritos (
  usuario_id uuid NOT NULL DEFAULT auth.uid(),
  produto_id bigint NOT NULL,
  criado_em timestamp with time zone NOT NULL DEFAULT now()
);

create table if not exists public.fidelidade_config (
  id integer NOT NULL DEFAULT 1,
  ativo boolean NOT NULL DEFAULT false,
  pontos_por_real numeric(8,2),
  pontos_para_resgate integer,
  valor_resgate numeric(10,2),
  atualizado_em timestamp with time zone NOT NULL DEFAULT now(),
  atualizado_por uuid
);

create table if not exists public.fidelidade_movimentos (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  usuario_id uuid NOT NULL,
  pedido_id bigint,
  pontos integer NOT NULL,
  tipo text NOT NULL,
  descricao text NOT NULL DEFAULT ''::text,
  criado_em timestamp with time zone NOT NULL DEFAULT now()
);

create table if not exists public.indicacao_config (
  id integer NOT NULL DEFAULT 1,
  ativo boolean NOT NULL DEFAULT false,
  desconto_percentual numeric(5,2),
  desconto_maximo numeric(10,2),
  pontos_indicador integer,
  atualizado_em timestamp with time zone NOT NULL DEFAULT now()
);

create table if not exists public.indicacoes (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  indicador_id uuid NOT NULL,
  indicado_id uuid NOT NULL,
  codigo text NOT NULL,
  status text NOT NULL DEFAULT 'pendente'::text,
  pedido_id bigint,
  pontos integer,
  criado_em timestamp with time zone NOT NULL DEFAULT now(),
  concluida_em timestamp with time zone
);

create table if not exists public.notificacoes (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  usuario_id uuid NOT NULL,
  tipo text NOT NULL DEFAULT 'geral'::text,
  titulo text NOT NULL,
  corpo text NOT NULL DEFAULT ''::text,
  link text NOT NULL DEFAULT ''::text,
  pedido_id bigint,
  lida boolean NOT NULL DEFAULT false,
  criada_em timestamp with time zone NOT NULL DEFAULT now()
);

create table if not exists public.pedido_eventos (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  pedido_id bigint NOT NULL,
  status text NOT NULL,
  mensagem text NOT NULL DEFAULT ''::text,
  criado_em timestamp with time zone NOT NULL DEFAULT now(),
  autor_id uuid,
  autor_papel text NOT NULL DEFAULT ''::text
);

create table if not exists public.pedido_itens (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  pedido_id bigint NOT NULL,
  produto_id bigint,
  nome text NOT NULL,
  tamanho text,
  quantidade integer NOT NULL,
  preco_unitario numeric(10,2) NOT NULL,
  adicionais jsonb NOT NULL DEFAULT '[]'::jsonb,
  removidos text[] NOT NULL DEFAULT '{}'::text[],
  observacao text NOT NULL DEFAULT ''::text,
  total numeric(10,2) NOT NULL
);

create table if not exists public.pedidos (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  codigo text NOT NULL DEFAULT upper(substr(md5((gen_random_uuid())::text), 1, 6)),
  usuario_id uuid NOT NULL,
  cliente_nome text NOT NULL,
  cliente_telefone text NOT NULL,
  cliente_email text,
  tipo text NOT NULL,
  endereco jsonb,
  pagamento text NOT NULL,
  troco_para numeric(10,2),
  observacoes text NOT NULL DEFAULT ''::text,
  subtotal numeric(10,2) NOT NULL,
  taxa_entrega numeric(10,2) NOT NULL DEFAULT 0,
  total numeric(10,2) NOT NULL,
  status text NOT NULL DEFAULT 'aguardando_confirmacao'::text,
  mensagem_cliente text NOT NULL DEFAULT ''::text,
  criado_em timestamp with time zone NOT NULL DEFAULT now(),
  atualizado_em timestamp with time zone NOT NULL DEFAULT now(),
  cancelado_motivo text NOT NULL DEFAULT ''::text,
  chave_idempotencia uuid,
  entregador_id uuid,
  entregador_pegou_em timestamp with time zone,
  codigo_entrega text,
  tentativas_codigo integer NOT NULL DEFAULT 0,
  cupom_id bigint,
  cupom_codigo text,
  desconto numeric(10,2) NOT NULL DEFAULT 0,
  pontos_usados integer NOT NULL DEFAULT 0,
  desconto_pontos numeric(10,2) NOT NULL DEFAULT 0,
  estoque_baixado boolean NOT NULL DEFAULT false,
  agendado_para timestamp with time zone,
  gorjeta numeric(10,2) NOT NULL DEFAULT 0,
  indicacao_id bigint,
  desconto_indicacao numeric(10,2) NOT NULL DEFAULT 0,
  lembrete_agendado boolean NOT NULL DEFAULT false
);

create table if not exists public.perfil_auditoria (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  usuario_id uuid NOT NULL,
  alterado_por uuid,
  acao text NOT NULL,
  valor_anterior text NOT NULL DEFAULT ''::text,
  valor_novo text NOT NULL DEFAULT ''::text,
  motivo text NOT NULL DEFAULT ''::text,
  criado_em timestamp with time zone NOT NULL DEFAULT now()
);

create table if not exists public.perfis (
  id uuid NOT NULL,
  nome text NOT NULL DEFAULT ''::text,
  telefone text NOT NULL DEFAULT ''::text,
  email text,
  papel text NOT NULL DEFAULT 'cliente'::text,
  criado_em timestamp with time zone NOT NULL DEFAULT now(),
  ativo boolean NOT NULL DEFAULT true,
  suspenso_motivo text NOT NULL DEFAULT ''::text,
  papel_atualizado_em timestamp with time zone,
  foto_url text NOT NULL DEFAULT ''::text,
  codigo_indicacao text
);

create table if not exists public.produto_adicionais (
  produto_id bigint NOT NULL,
  adicional_id bigint NOT NULL
);

create table if not exists public.produtos (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  categoria_id bigint,
  nome text NOT NULL,
  descricao text NOT NULL DEFAULT ''::text,
  ingredientes text[] NOT NULL DEFAULT '{}'::text[],
  removiveis text[] NOT NULL DEFAULT '{}'::text[],
  inclui text[] NOT NULL DEFAULT '{}'::text[],
  preco numeric(10,2) NOT NULL,
  preco_promocional numeric(10,2),
  promo_ate timestamp with time zone,
  tamanhos jsonb NOT NULL DEFAULT '[]'::jsonb,
  fotos text[] NOT NULL DEFAULT '{}'::text[],
  destaque boolean NOT NULL DEFAULT false,
  novidade boolean NOT NULL DEFAULT false,
  disponivel boolean NOT NULL DEFAULT true,
  ativo boolean NOT NULL DEFAULT true,
  ordem integer NOT NULL DEFAULT 0,
  criado_em timestamp with time zone NOT NULL DEFAULT now(),
  controla_estoque boolean NOT NULL DEFAULT false,
  estoque integer,
  estoque_minimo integer
);

create table if not exists public.push_inscricoes (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  usuario_id uuid NOT NULL,
  endpoint text NOT NULL,
  p256dh text NOT NULL,
  auth text NOT NULL,
  aparelho text NOT NULL DEFAULT ''::text,
  criada_em timestamp with time zone NOT NULL DEFAULT now()
);


-- ---------------------------------------------------------------------
-- 2. REGRAS (chaves, ligações e validações)
-- ---------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'adicionais_pkey' and conrelid = 'public.adicionais'::regclass) then
    alter table public.adicionais add constraint adicionais_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'adicionais_preco_check' and conrelid = 'public.adicionais'::regclass) then
    alter table public.adicionais add constraint adicionais_preco_check CHECK ((preco >= (0)::numeric));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'admins_autorizados_email_check' and conrelid = 'public.admins_autorizados'::regclass) then
    alter table public.admins_autorizados add constraint admins_autorizados_email_check CHECK ((email = lower(email)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'admins_autorizados_pkey' and conrelid = 'public.admins_autorizados'::regclass) then
    alter table public.admins_autorizados add constraint admins_autorizados_pkey PRIMARY KEY (email);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'avaliacao_produtos_avaliacao_id_fkey' and conrelid = 'public.avaliacao_produtos'::regclass) then
    alter table public.avaliacao_produtos add constraint avaliacao_produtos_avaliacao_id_fkey FOREIGN KEY (avaliacao_id) REFERENCES avaliacoes(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'avaliacao_produtos_avaliacao_id_produto_id_key' and conrelid = 'public.avaliacao_produtos'::regclass) then
    alter table public.avaliacao_produtos add constraint avaliacao_produtos_avaliacao_id_produto_id_key UNIQUE (avaliacao_id, produto_id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'avaliacao_produtos_nota_check' and conrelid = 'public.avaliacao_produtos'::regclass) then
    alter table public.avaliacao_produtos add constraint avaliacao_produtos_nota_check CHECK (((nota >= 1) AND (nota <= 5)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'avaliacao_produtos_pkey' and conrelid = 'public.avaliacao_produtos'::regclass) then
    alter table public.avaliacao_produtos add constraint avaliacao_produtos_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'avaliacao_produtos_produto_id_fkey' and conrelid = 'public.avaliacao_produtos'::regclass) then
    alter table public.avaliacao_produtos add constraint avaliacao_produtos_produto_id_fkey FOREIGN KEY (produto_id) REFERENCES produtos(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'avaliacoes_comentario_check' and conrelid = 'public.avaliacoes'::regclass) then
    alter table public.avaliacoes add constraint avaliacoes_comentario_check CHECK ((length(comentario) <= 500));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'avaliacoes_entregador_id_fkey' and conrelid = 'public.avaliacoes'::regclass) then
    alter table public.avaliacoes add constraint avaliacoes_entregador_id_fkey FOREIGN KEY (entregador_id) REFERENCES auth.users(id) ON DELETE SET NULL;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'avaliacoes_moderada_por_fkey' and conrelid = 'public.avaliacoes'::regclass) then
    alter table public.avaliacoes add constraint avaliacoes_moderada_por_fkey FOREIGN KEY (moderada_por) REFERENCES auth.users(id) ON DELETE SET NULL;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'avaliacoes_nota_check' and conrelid = 'public.avaliacoes'::regclass) then
    alter table public.avaliacoes add constraint avaliacoes_nota_check CHECK (((nota >= 1) AND (nota <= 5)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'avaliacoes_nota_entregador_check' and conrelid = 'public.avaliacoes'::regclass) then
    alter table public.avaliacoes add constraint avaliacoes_nota_entregador_check CHECK (((nota_entregador >= 1) AND (nota_entregador <= 5)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'avaliacoes_pedido_id_fkey' and conrelid = 'public.avaliacoes'::regclass) then
    alter table public.avaliacoes add constraint avaliacoes_pedido_id_fkey FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'avaliacoes_pedido_id_key' and conrelid = 'public.avaliacoes'::regclass) then
    alter table public.avaliacoes add constraint avaliacoes_pedido_id_key UNIQUE (pedido_id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'avaliacoes_pkey' and conrelid = 'public.avaliacoes'::regclass) then
    alter table public.avaliacoes add constraint avaliacoes_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'avaliacoes_usuario_id_fkey' and conrelid = 'public.avaliacoes'::regclass) then
    alter table public.avaliacoes add constraint avaliacoes_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'bairros_nome_key' and conrelid = 'public.bairros'::regclass) then
    alter table public.bairros add constraint bairros_nome_key UNIQUE (nome);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'bairros_pkey' and conrelid = 'public.bairros'::regclass) then
    alter table public.bairros add constraint bairros_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'bairros_taxa_check' and conrelid = 'public.bairros'::regclass) then
    alter table public.bairros add constraint bairros_taxa_check CHECK ((taxa >= (0)::numeric));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'campanhas_pkey' and conrelid = 'public.campanhas'::regclass) then
    alter table public.campanhas add constraint campanhas_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'campanhas_slug_check' and conrelid = 'public.campanhas'::regclass) then
    alter table public.campanhas add constraint campanhas_slug_check CHECK ((slug ~ '^[a-z0-9-]+$'::text));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'campanhas_slug_key' and conrelid = 'public.campanhas'::regclass) then
    alter table public.campanhas add constraint campanhas_slug_key UNIQUE (slug);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'categorias_pkey' and conrelid = 'public.categorias'::regclass) then
    alter table public.categorias add constraint categorias_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'categorias_slug_check' and conrelid = 'public.categorias'::regclass) then
    alter table public.categorias add constraint categorias_slug_check CHECK ((slug ~ '^[a-z0-9-]+$'::text));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'categorias_slug_key' and conrelid = 'public.categorias'::regclass) then
    alter table public.categorias add constraint categorias_slug_key UNIQUE (slug);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'configuracoes_fundo_cor_chk' and conrelid = 'public.configuracoes'::regclass) then
    alter table public.configuracoes add constraint configuracoes_fundo_cor_chk CHECK ((fundo_cor ~ '^#[0-9A-Fa-f]{6}$'::text));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'configuracoes_fundo_forca_chk' and conrelid = 'public.configuracoes'::regclass) then
    alter table public.configuracoes add constraint configuracoes_fundo_forca_chk CHECK (((fundo_forca >= 3) AND (fundo_forca <= 100)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'configuracoes_fundo_tamanho_chk' and conrelid = 'public.configuracoes'::regclass) then
    alter table public.configuracoes add constraint configuracoes_fundo_tamanho_chk CHECK (((fundo_tamanho >= 240) AND (fundo_tamanho <= 1000)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'configuracoes_horarios_check' and conrelid = 'public.configuracoes'::regclass) then
    alter table public.configuracoes add constraint configuracoes_horarios_check CHECK ((jsonb_typeof(horarios) = 'array'::text));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'configuracoes_id_check' and conrelid = 'public.configuracoes'::regclass) then
    alter table public.configuracoes add constraint configuracoes_id_check CHECK ((id = 1));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'configuracoes_pagamentos_check' and conrelid = 'public.configuracoes'::regclass) then
    alter table public.configuracoes add constraint configuracoes_pagamentos_check CHECK ((jsonb_typeof(pagamentos) = 'object'::text));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'configuracoes_pedido_minimo_check' and conrelid = 'public.configuracoes'::regclass) then
    alter table public.configuracoes add constraint configuracoes_pedido_minimo_check CHECK ((pedido_minimo >= (0)::numeric));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'configuracoes_pkey' and conrelid = 'public.configuracoes'::regclass) then
    alter table public.configuracoes add constraint configuracoes_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'configuracoes_taxa_padrao_check' and conrelid = 'public.configuracoes'::regclass) then
    alter table public.configuracoes add constraint configuracoes_taxa_padrao_check CHECK (((taxa_padrao IS NULL) OR (taxa_padrao >= (0)::numeric)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'cupons_codigo_check' and conrelid = 'public.cupons'::regclass) then
    alter table public.cupons add constraint cupons_codigo_check CHECK ((codigo ~ '^[A-Z0-9_-]{3,30}$'::text));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'cupons_codigo_key' and conrelid = 'public.cupons'::regclass) then
    alter table public.cupons add constraint cupons_codigo_key UNIQUE (codigo);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'cupons_criado_por_fkey' and conrelid = 'public.cupons'::regclass) then
    alter table public.cupons add constraint cupons_criado_por_fkey FOREIGN KEY (criado_por) REFERENCES auth.users(id) ON DELETE SET NULL;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'cupons_desconto_maximo_check' and conrelid = 'public.cupons'::regclass) then
    alter table public.cupons add constraint cupons_desconto_maximo_check CHECK (((desconto_maximo IS NULL) OR (desconto_maximo > (0)::numeric)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'cupons_descricao_check' and conrelid = 'public.cupons'::regclass) then
    alter table public.cupons add constraint cupons_descricao_check CHECK ((length(descricao) <= 120));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'cupons_limite_por_cliente_check' and conrelid = 'public.cupons'::regclass) then
    alter table public.cupons add constraint cupons_limite_por_cliente_check CHECK (((limite_por_cliente IS NULL) OR (limite_por_cliente > 0)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'cupons_limite_total_check' and conrelid = 'public.cupons'::regclass) then
    alter table public.cupons add constraint cupons_limite_total_check CHECK (((limite_total IS NULL) OR (limite_total > 0)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'cupons_pedido_minimo_check' and conrelid = 'public.cupons'::regclass) then
    alter table public.cupons add constraint cupons_pedido_minimo_check CHECK ((pedido_minimo >= (0)::numeric));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'cupons_periodo_ok' and conrelid = 'public.cupons'::regclass) then
    alter table public.cupons add constraint cupons_periodo_ok CHECK (((fim IS NULL) OR (inicio IS NULL) OR (fim > inicio)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'cupons_pkey' and conrelid = 'public.cupons'::regclass) then
    alter table public.cupons add constraint cupons_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'cupons_tipo_check' and conrelid = 'public.cupons'::regclass) then
    alter table public.cupons add constraint cupons_tipo_check CHECK ((tipo = ANY (ARRAY['percentual'::text, 'frete_gratis'::text])));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'cupons_valor_ok' and conrelid = 'public.cupons'::regclass) then
    alter table public.cupons add constraint cupons_valor_ok CHECK ((((tipo = 'percentual'::text) AND (valor > (0)::numeric) AND (valor <= (100)::numeric)) OR ((tipo = 'frete_gratis'::text) AND (valor = (0)::numeric))));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'enderecos_pkey' and conrelid = 'public.enderecos'::regclass) then
    alter table public.enderecos add constraint enderecos_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'enderecos_usuario_id_fkey' and conrelid = 'public.enderecos'::regclass) then
    alter table public.enderecos add constraint enderecos_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'entrega_localizacao_entregador_id_fkey' and conrelid = 'public.entrega_localizacao'::regclass) then
    alter table public.entrega_localizacao add constraint entrega_localizacao_entregador_id_fkey FOREIGN KEY (entregador_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'entrega_localizacao_lat_check' and conrelid = 'public.entrega_localizacao'::regclass) then
    alter table public.entrega_localizacao add constraint entrega_localizacao_lat_check CHECK (((lat >= ('-90'::integer)::double precision) AND (lat <= (90)::double precision)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'entrega_localizacao_lng_check' and conrelid = 'public.entrega_localizacao'::regclass) then
    alter table public.entrega_localizacao add constraint entrega_localizacao_lng_check CHECK (((lng >= ('-180'::integer)::double precision) AND (lng <= (180)::double precision)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'entrega_localizacao_pedido_id_fkey' and conrelid = 'public.entrega_localizacao'::regclass) then
    alter table public.entrega_localizacao add constraint entrega_localizacao_pedido_id_fkey FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'entrega_localizacao_pkey' and conrelid = 'public.entrega_localizacao'::regclass) then
    alter table public.entrega_localizacao add constraint entrega_localizacao_pkey PRIMARY KEY (pedido_id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'entregador_cursos_adicionado_por_fkey' and conrelid = 'public.entregador_cursos'::regclass) then
    alter table public.entregador_cursos add constraint entregador_cursos_adicionado_por_fkey FOREIGN KEY (adicionado_por) REFERENCES auth.users(id) ON DELETE SET NULL;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'entregador_cursos_pkey' and conrelid = 'public.entregador_cursos'::regclass) then
    alter table public.entregador_cursos add constraint entregador_cursos_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'entregador_cursos_usuario_id_fkey' and conrelid = 'public.entregador_cursos'::regclass) then
    alter table public.entregador_cursos add constraint entregador_cursos_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'entregador_perfis_pkey' and conrelid = 'public.entregador_perfis'::regclass) then
    alter table public.entregador_perfis add constraint entregador_perfis_pkey PRIMARY KEY (usuario_id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'entregador_perfis_usuario_id_fkey' and conrelid = 'public.entregador_perfis'::regclass) then
    alter table public.entregador_perfis add constraint entregador_perfis_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'estoque_movimentos_motivo_check' and conrelid = 'public.estoque_movimentos'::regclass) then
    alter table public.estoque_movimentos add constraint estoque_movimentos_motivo_check CHECK ((length(motivo) <= 200));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'estoque_movimentos_pedido_id_fkey' and conrelid = 'public.estoque_movimentos'::regclass) then
    alter table public.estoque_movimentos add constraint estoque_movimentos_pedido_id_fkey FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE SET NULL;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'estoque_movimentos_pkey' and conrelid = 'public.estoque_movimentos'::regclass) then
    alter table public.estoque_movimentos add constraint estoque_movimentos_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'estoque_movimentos_produto_id_fkey' and conrelid = 'public.estoque_movimentos'::regclass) then
    alter table public.estoque_movimentos add constraint estoque_movimentos_produto_id_fkey FOREIGN KEY (produto_id) REFERENCES produtos(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'estoque_movimentos_quantidade_check' and conrelid = 'public.estoque_movimentos'::regclass) then
    alter table public.estoque_movimentos add constraint estoque_movimentos_quantidade_check CHECK ((quantidade <> 0));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'estoque_movimentos_tipo_check' and conrelid = 'public.estoque_movimentos'::regclass) then
    alter table public.estoque_movimentos add constraint estoque_movimentos_tipo_check CHECK ((tipo = ANY (ARRAY['pedido'::text, 'cancelamento'::text, 'entrada'::text, 'ajuste'::text])));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'estoque_movimentos_usuario_id_fkey' and conrelid = 'public.estoque_movimentos'::regclass) then
    alter table public.estoque_movimentos add constraint estoque_movimentos_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES auth.users(id) ON DELETE SET NULL;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'favoritos_pkey' and conrelid = 'public.favoritos'::regclass) then
    alter table public.favoritos add constraint favoritos_pkey PRIMARY KEY (usuario_id, produto_id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'favoritos_produto_id_fkey' and conrelid = 'public.favoritos'::regclass) then
    alter table public.favoritos add constraint favoritos_produto_id_fkey FOREIGN KEY (produto_id) REFERENCES produtos(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'favoritos_usuario_id_fkey' and conrelid = 'public.favoritos'::regclass) then
    alter table public.favoritos add constraint favoritos_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'fidelidade_completa' and conrelid = 'public.fidelidade_config'::regclass) then
    alter table public.fidelidade_config add constraint fidelidade_completa CHECK (((NOT ativo) OR ((pontos_por_real IS NOT NULL) AND (pontos_para_resgate IS NOT NULL) AND (valor_resgate IS NOT NULL))));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'fidelidade_config_atualizado_por_fkey' and conrelid = 'public.fidelidade_config'::regclass) then
    alter table public.fidelidade_config add constraint fidelidade_config_atualizado_por_fkey FOREIGN KEY (atualizado_por) REFERENCES auth.users(id) ON DELETE SET NULL;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'fidelidade_config_id_check' and conrelid = 'public.fidelidade_config'::regclass) then
    alter table public.fidelidade_config add constraint fidelidade_config_id_check CHECK ((id = 1));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'fidelidade_config_pkey' and conrelid = 'public.fidelidade_config'::regclass) then
    alter table public.fidelidade_config add constraint fidelidade_config_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'fidelidade_config_pontos_para_resgate_check' and conrelid = 'public.fidelidade_config'::regclass) then
    alter table public.fidelidade_config add constraint fidelidade_config_pontos_para_resgate_check CHECK (((pontos_para_resgate IS NULL) OR (pontos_para_resgate > 0)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'fidelidade_config_pontos_por_real_check' and conrelid = 'public.fidelidade_config'::regclass) then
    alter table public.fidelidade_config add constraint fidelidade_config_pontos_por_real_check CHECK (((pontos_por_real IS NULL) OR (pontos_por_real > (0)::numeric)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'fidelidade_config_valor_resgate_check' and conrelid = 'public.fidelidade_config'::regclass) then
    alter table public.fidelidade_config add constraint fidelidade_config_valor_resgate_check CHECK (((valor_resgate IS NULL) OR (valor_resgate > (0)::numeric)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'fidelidade_movimentos_pedido_id_fkey' and conrelid = 'public.fidelidade_movimentos'::regclass) then
    alter table public.fidelidade_movimentos add constraint fidelidade_movimentos_pedido_id_fkey FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE SET NULL;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'fidelidade_movimentos_pkey' and conrelid = 'public.fidelidade_movimentos'::regclass) then
    alter table public.fidelidade_movimentos add constraint fidelidade_movimentos_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'fidelidade_movimentos_pontos_check' and conrelid = 'public.fidelidade_movimentos'::regclass) then
    alter table public.fidelidade_movimentos add constraint fidelidade_movimentos_pontos_check CHECK ((pontos <> 0));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'fidelidade_movimentos_tipo_check' and conrelid = 'public.fidelidade_movimentos'::regclass) then
    alter table public.fidelidade_movimentos add constraint fidelidade_movimentos_tipo_check CHECK ((tipo = ANY (ARRAY['ganho'::text, 'resgate'::text, 'estorno'::text, 'indicacao'::text])));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'fidelidade_movimentos_usuario_id_fkey' and conrelid = 'public.fidelidade_movimentos'::regclass) then
    alter table public.fidelidade_movimentos add constraint fidelidade_movimentos_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'indicacao_config_desconto_maximo_check' and conrelid = 'public.indicacao_config'::regclass) then
    alter table public.indicacao_config add constraint indicacao_config_desconto_maximo_check CHECK (((desconto_maximo IS NULL) OR (desconto_maximo > (0)::numeric)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'indicacao_config_desconto_percentual_check' and conrelid = 'public.indicacao_config'::regclass) then
    alter table public.indicacao_config add constraint indicacao_config_desconto_percentual_check CHECK (((desconto_percentual IS NULL) OR ((desconto_percentual > (0)::numeric) AND (desconto_percentual <= (100)::numeric))));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'indicacao_config_id_check' and conrelid = 'public.indicacao_config'::regclass) then
    alter table public.indicacao_config add constraint indicacao_config_id_check CHECK ((id = 1));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'indicacao_config_pkey' and conrelid = 'public.indicacao_config'::regclass) then
    alter table public.indicacao_config add constraint indicacao_config_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'indicacao_config_pontos_indicador_check' and conrelid = 'public.indicacao_config'::regclass) then
    alter table public.indicacao_config add constraint indicacao_config_pontos_indicador_check CHECK (((pontos_indicador IS NULL) OR (pontos_indicador > 0)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'indicacoes_check' and conrelid = 'public.indicacoes'::regclass) then
    alter table public.indicacoes add constraint indicacoes_check CHECK ((indicador_id <> indicado_id));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'indicacoes_indicado_id_fkey' and conrelid = 'public.indicacoes'::regclass) then
    alter table public.indicacoes add constraint indicacoes_indicado_id_fkey FOREIGN KEY (indicado_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'indicacoes_indicado_id_key' and conrelid = 'public.indicacoes'::regclass) then
    alter table public.indicacoes add constraint indicacoes_indicado_id_key UNIQUE (indicado_id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'indicacoes_indicador_id_fkey' and conrelid = 'public.indicacoes'::regclass) then
    alter table public.indicacoes add constraint indicacoes_indicador_id_fkey FOREIGN KEY (indicador_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'indicacoes_pedido_id_fkey' and conrelid = 'public.indicacoes'::regclass) then
    alter table public.indicacoes add constraint indicacoes_pedido_id_fkey FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE SET NULL;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'indicacoes_pkey' and conrelid = 'public.indicacoes'::regclass) then
    alter table public.indicacoes add constraint indicacoes_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'indicacoes_status_check' and conrelid = 'public.indicacoes'::regclass) then
    alter table public.indicacoes add constraint indicacoes_status_check CHECK ((status = ANY (ARRAY['pendente'::text, 'concluida'::text])));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'notificacoes_corpo_check' and conrelid = 'public.notificacoes'::regclass) then
    alter table public.notificacoes add constraint notificacoes_corpo_check CHECK ((length(corpo) <= 300));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'notificacoes_link_check' and conrelid = 'public.notificacoes'::regclass) then
    alter table public.notificacoes add constraint notificacoes_link_check CHECK (((link = ''::text) OR (link ~ '^#[a-z0-9/_-]*$'::text)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'notificacoes_pedido_id_fkey' and conrelid = 'public.notificacoes'::regclass) then
    alter table public.notificacoes add constraint notificacoes_pedido_id_fkey FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'notificacoes_pkey' and conrelid = 'public.notificacoes'::regclass) then
    alter table public.notificacoes add constraint notificacoes_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'notificacoes_titulo_check' and conrelid = 'public.notificacoes'::regclass) then
    alter table public.notificacoes add constraint notificacoes_titulo_check CHECK ((length(titulo) <= 120));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'notificacoes_usuario_id_fkey' and conrelid = 'public.notificacoes'::regclass) then
    alter table public.notificacoes add constraint notificacoes_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedido_eventos_autor_id_fkey' and conrelid = 'public.pedido_eventos'::regclass) then
    alter table public.pedido_eventos add constraint pedido_eventos_autor_id_fkey FOREIGN KEY (autor_id) REFERENCES auth.users(id) ON DELETE SET NULL;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedido_eventos_pedido_id_fkey' and conrelid = 'public.pedido_eventos'::regclass) then
    alter table public.pedido_eventos add constraint pedido_eventos_pedido_id_fkey FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedido_eventos_pkey' and conrelid = 'public.pedido_eventos'::regclass) then
    alter table public.pedido_eventos add constraint pedido_eventos_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedido_itens_pedido_id_fkey' and conrelid = 'public.pedido_itens'::regclass) then
    alter table public.pedido_itens add constraint pedido_itens_pedido_id_fkey FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedido_itens_pkey' and conrelid = 'public.pedido_itens'::regclass) then
    alter table public.pedido_itens add constraint pedido_itens_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedido_itens_preco_unitario_check' and conrelid = 'public.pedido_itens'::regclass) then
    alter table public.pedido_itens add constraint pedido_itens_preco_unitario_check CHECK ((preco_unitario >= (0)::numeric));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedido_itens_produto_id_fkey' and conrelid = 'public.pedido_itens'::regclass) then
    alter table public.pedido_itens add constraint pedido_itens_produto_id_fkey FOREIGN KEY (produto_id) REFERENCES produtos(id) ON DELETE SET NULL;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedido_itens_quantidade_check' and conrelid = 'public.pedido_itens'::regclass) then
    alter table public.pedido_itens add constraint pedido_itens_quantidade_check CHECK (((quantidade >= 1) AND (quantidade <= 50)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedido_itens_total_check' and conrelid = 'public.pedido_itens'::regclass) then
    alter table public.pedido_itens add constraint pedido_itens_total_check CHECK ((total >= (0)::numeric));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedidos_codigo_key' and conrelid = 'public.pedidos'::regclass) then
    alter table public.pedidos add constraint pedidos_codigo_key UNIQUE (codigo);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedidos_cupom_id_fkey' and conrelid = 'public.pedidos'::regclass) then
    alter table public.pedidos add constraint pedidos_cupom_id_fkey FOREIGN KEY (cupom_id) REFERENCES cupons(id) ON DELETE SET NULL;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedidos_desconto_indicacao_ok' and conrelid = 'public.pedidos'::regclass) then
    alter table public.pedidos add constraint pedidos_desconto_indicacao_ok CHECK ((desconto_indicacao >= (0)::numeric));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedidos_descontos_ok' and conrelid = 'public.pedidos'::regclass) then
    alter table public.pedidos add constraint pedidos_descontos_ok CHECK (((desconto >= (0)::numeric) AND (desconto_pontos >= (0)::numeric) AND (pontos_usados >= 0)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedidos_entregador_id_fkey' and conrelid = 'public.pedidos'::regclass) then
    alter table public.pedidos add constraint pedidos_entregador_id_fkey FOREIGN KEY (entregador_id) REFERENCES auth.users(id) ON DELETE SET NULL;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedidos_gorjeta_ok' and conrelid = 'public.pedidos'::regclass) then
    alter table public.pedidos add constraint pedidos_gorjeta_ok CHECK (((gorjeta >= (0)::numeric) AND (gorjeta <= (200)::numeric)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedidos_indicacao_id_fkey' and conrelid = 'public.pedidos'::regclass) then
    alter table public.pedidos add constraint pedidos_indicacao_id_fkey FOREIGN KEY (indicacao_id) REFERENCES indicacoes(id) ON DELETE SET NULL;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedidos_pagamento_check' and conrelid = 'public.pedidos'::regclass) then
    alter table public.pedidos add constraint pedidos_pagamento_check CHECK ((pagamento = ANY (ARRAY['pix'::text, 'dinheiro'::text, 'cartao'::text])));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedidos_pkey' and conrelid = 'public.pedidos'::regclass) then
    alter table public.pedidos add constraint pedidos_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedidos_status_check' and conrelid = 'public.pedidos'::regclass) then
    alter table public.pedidos add constraint pedidos_status_check CHECK ((status = ANY (ARRAY['aguardando_confirmacao'::text, 'aguardando_pagamento'::text, 'pagamento_aprovado'::text, 'confirmado'::text, 'em_preparo'::text, 'pronto'::text, 'aguardando_entregador'::text, 'saiu_entrega'::text, 'entregue'::text, 'cancelado'::text])));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedidos_subtotal_check' and conrelid = 'public.pedidos'::regclass) then
    alter table public.pedidos add constraint pedidos_subtotal_check CHECK ((subtotal >= (0)::numeric));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedidos_taxa_entrega_check' and conrelid = 'public.pedidos'::regclass) then
    alter table public.pedidos add constraint pedidos_taxa_entrega_check CHECK ((taxa_entrega >= (0)::numeric));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedidos_tipo_check' and conrelid = 'public.pedidos'::regclass) then
    alter table public.pedidos add constraint pedidos_tipo_check CHECK ((tipo = ANY (ARRAY['entrega'::text, 'retirada'::text])));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedidos_total_check' and conrelid = 'public.pedidos'::regclass) then
    alter table public.pedidos add constraint pedidos_total_check CHECK ((total >= (0)::numeric));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedidos_troco_para_check' and conrelid = 'public.pedidos'::regclass) then
    alter table public.pedidos add constraint pedidos_troco_para_check CHECK (((troco_para IS NULL) OR (troco_para >= (0)::numeric)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedidos_usuario_id_fkey' and conrelid = 'public.pedidos'::regclass) then
    alter table public.pedidos add constraint pedidos_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES auth.users(id) ON DELETE RESTRICT;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'perfil_auditoria_acao_check' and conrelid = 'public.perfil_auditoria'::regclass) then
    alter table public.perfil_auditoria add constraint perfil_auditoria_acao_check CHECK ((acao = ANY (ARRAY['papel'::text, 'suspensao'::text, 'reativacao'::text, 'curso_adicionado'::text, 'curso_removido'::text])));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'perfil_auditoria_alterado_por_fkey' and conrelid = 'public.perfil_auditoria'::regclass) then
    alter table public.perfil_auditoria add constraint perfil_auditoria_alterado_por_fkey FOREIGN KEY (alterado_por) REFERENCES auth.users(id) ON DELETE SET NULL;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'perfil_auditoria_pkey' and conrelid = 'public.perfil_auditoria'::regclass) then
    alter table public.perfil_auditoria add constraint perfil_auditoria_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'perfil_auditoria_usuario_id_fkey' and conrelid = 'public.perfil_auditoria'::regclass) then
    alter table public.perfil_auditoria add constraint perfil_auditoria_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'perfis_id_fkey' and conrelid = 'public.perfis'::regclass) then
    alter table public.perfis add constraint perfis_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'perfis_papel_check' and conrelid = 'public.perfis'::regclass) then
    alter table public.perfis add constraint perfis_papel_check CHECK ((papel = ANY (ARRAY['cliente'::text, 'entregador'::text, 'cozinha'::text, 'admin'::text])));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'perfis_pkey' and conrelid = 'public.perfis'::regclass) then
    alter table public.perfis add constraint perfis_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'produto_adicionais_adicional_id_fkey' and conrelid = 'public.produto_adicionais'::regclass) then
    alter table public.produto_adicionais add constraint produto_adicionais_adicional_id_fkey FOREIGN KEY (adicional_id) REFERENCES adicionais(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'produto_adicionais_pkey' and conrelid = 'public.produto_adicionais'::regclass) then
    alter table public.produto_adicionais add constraint produto_adicionais_pkey PRIMARY KEY (produto_id, adicional_id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'produto_adicionais_produto_id_fkey' and conrelid = 'public.produto_adicionais'::regclass) then
    alter table public.produto_adicionais add constraint produto_adicionais_produto_id_fkey FOREIGN KEY (produto_id) REFERENCES produtos(id) ON DELETE CASCADE;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'produtos_categoria_id_fkey' and conrelid = 'public.produtos'::regclass) then
    alter table public.produtos add constraint produtos_categoria_id_fkey FOREIGN KEY (categoria_id) REFERENCES categorias(id) ON DELETE SET NULL;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'produtos_check' and conrelid = 'public.produtos'::regclass) then
    alter table public.produtos add constraint produtos_check CHECK (((preco_promocional IS NULL) OR ((preco_promocional >= (0)::numeric) AND (preco_promocional <= preco))));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'produtos_estoque_ok' and conrelid = 'public.produtos'::regclass) then
    alter table public.produtos add constraint produtos_estoque_ok CHECK ((((estoque IS NULL) OR (estoque >= 0)) AND ((estoque_minimo IS NULL) OR (estoque_minimo >= 0)) AND ((NOT controla_estoque) OR (estoque IS NOT NULL))));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'produtos_pkey' and conrelid = 'public.produtos'::regclass) then
    alter table public.produtos add constraint produtos_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'produtos_preco_check' and conrelid = 'public.produtos'::regclass) then
    alter table public.produtos add constraint produtos_preco_check CHECK ((preco >= (0)::numeric));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'produtos_promo_menor' and conrelid = 'public.produtos'::regclass) then
    alter table public.produtos add constraint produtos_promo_menor CHECK (((preco_promocional IS NULL) OR (preco_promocional < preco))) NOT VALID;
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'produtos_tamanhos_check' and conrelid = 'public.produtos'::regclass) then
    alter table public.produtos add constraint produtos_tamanhos_check CHECK ((jsonb_typeof(tamanhos) = 'array'::text));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'push_inscricoes_aparelho_check' and conrelid = 'public.push_inscricoes'::regclass) then
    alter table public.push_inscricoes add constraint push_inscricoes_aparelho_check CHECK ((length(aparelho) <= 200));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'push_inscricoes_auth_check' and conrelid = 'public.push_inscricoes'::regclass) then
    alter table public.push_inscricoes add constraint push_inscricoes_auth_check CHECK (((length(auth) >= 8) AND (length(auth) <= 100)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'push_inscricoes_endpoint_check' and conrelid = 'public.push_inscricoes'::regclass) then
    alter table public.push_inscricoes add constraint push_inscricoes_endpoint_check CHECK (((endpoint ~ '^https://'::text) AND (length(endpoint) <= 1000)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'push_inscricoes_endpoint_key' and conrelid = 'public.push_inscricoes'::regclass) then
    alter table public.push_inscricoes add constraint push_inscricoes_endpoint_key UNIQUE (endpoint);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'push_inscricoes_p256dh_check' and conrelid = 'public.push_inscricoes'::regclass) then
    alter table public.push_inscricoes add constraint push_inscricoes_p256dh_check CHECK (((length(p256dh) >= 20) AND (length(p256dh) <= 200)));
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'push_inscricoes_pkey' and conrelid = 'public.push_inscricoes'::regclass) then
    alter table public.push_inscricoes add constraint push_inscricoes_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'push_inscricoes_usuario_id_fkey' and conrelid = 'public.push_inscricoes'::regclass) then
    alter table public.push_inscricoes add constraint push_inscricoes_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 3. ÍNDICES
-- ---------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS avaliacao_produtos_produto_idx ON public.avaliacao_produtos USING btree (produto_id);
CREATE INDEX IF NOT EXISTS avaliacoes_aprovadas_idx ON public.avaliacoes USING btree (aprovada, criado_em DESC);
CREATE INDEX IF NOT EXISTS avaliacoes_entregador_idx ON public.avaliacoes USING btree (entregador_id) WHERE (nota_entregador IS NOT NULL);
CREATE INDEX IF NOT EXISTS enderecos_usuario_idx ON public.enderecos USING btree (usuario_id);
CREATE INDEX IF NOT EXISTS entregador_cursos_usuario_idx ON public.entregador_cursos USING btree (usuario_id);
CREATE UNIQUE INDEX IF NOT EXISTS estoque_mov_pedido_idx ON public.estoque_movimentos USING btree (pedido_id, produto_id, tipo) WHERE (pedido_id IS NOT NULL);
CREATE INDEX IF NOT EXISTS estoque_mov_produto_idx ON public.estoque_movimentos USING btree (produto_id, criado_em DESC);
CREATE UNIQUE INDEX IF NOT EXISTS fidelidade_mov_unico_idx ON public.fidelidade_movimentos USING btree (pedido_id, tipo) WHERE (pedido_id IS NOT NULL);
CREATE INDEX IF NOT EXISTS fidelidade_mov_usuario_idx ON public.fidelidade_movimentos USING btree (usuario_id, criado_em DESC);
CREATE INDEX IF NOT EXISTS indicacoes_indicador_idx ON public.indicacoes USING btree (indicador_id);
CREATE INDEX IF NOT EXISTS notificacoes_nao_lidas_idx ON public.notificacoes USING btree (usuario_id) WHERE (NOT lida);
CREATE INDEX IF NOT EXISTS notificacoes_usuario_idx ON public.notificacoes USING btree (usuario_id, criada_em DESC);
CREATE INDEX IF NOT EXISTS pedido_eventos_pedido_idx ON public.pedido_eventos USING btree (pedido_id, criado_em);
CREATE INDEX IF NOT EXISTS pedido_itens_pedido_idx ON public.pedido_itens USING btree (pedido_id);
CREATE INDEX IF NOT EXISTS pedido_itens_produto_idx ON public.pedido_itens USING btree (produto_id);
CREATE INDEX IF NOT EXISTS pedidos_agendado_idx ON public.pedidos USING btree (agendado_para) WHERE (agendado_para IS NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS pedidos_chave_idx ON public.pedidos USING btree (usuario_id, chave_idempotencia) WHERE (chave_idempotencia IS NOT NULL);
CREATE INDEX IF NOT EXISTS pedidos_cupom_idx ON public.pedidos USING btree (cupom_id, usuario_id) WHERE (cupom_id IS NOT NULL);
CREATE INDEX IF NOT EXISTS pedidos_entregador_idx ON public.pedidos USING btree (entregador_id, status);
CREATE INDEX IF NOT EXISTS pedidos_status_idx ON public.pedidos USING btree (status, criado_em DESC);
CREATE INDEX IF NOT EXISTS pedidos_usuario_idx ON public.pedidos USING btree (usuario_id, criado_em DESC);
CREATE INDEX IF NOT EXISTS perfil_auditoria_data_idx ON public.perfil_auditoria USING btree (criado_em DESC);
CREATE INDEX IF NOT EXISTS perfil_auditoria_usuario_idx ON public.perfil_auditoria USING btree (usuario_id, criado_em DESC);
CREATE UNIQUE INDEX IF NOT EXISTS perfis_codigo_indicacao_idx ON public.perfis USING btree (codigo_indicacao) WHERE (codigo_indicacao IS NOT NULL);
CREATE INDEX IF NOT EXISTS perfis_papel_idx ON public.perfis USING btree (papel);
CREATE INDEX IF NOT EXISTS produto_adicionais_adicional_idx ON public.produto_adicionais USING btree (adicional_id);
CREATE INDEX IF NOT EXISTS produtos_categoria_idx ON public.produtos USING btree (categoria_id);
CREATE INDEX IF NOT EXISTS push_inscricoes_usuario_idx ON public.push_inscricoes USING btree (usuario_id);

-- ---------------------------------------------------------------------
-- 4. SEGURANÇA (RLS e permissões)
-- ---------------------------------------------------------------------

alter table public.adicionais enable row level security;
alter table public.admins_autorizados enable row level security;
alter table public.avaliacao_produtos enable row level security;
alter table public.avaliacoes enable row level security;
alter table public.bairros enable row level security;
alter table public.campanhas enable row level security;
alter table public.categorias enable row level security;
alter table public.configuracoes enable row level security;
alter table public.cupons enable row level security;
alter table public.enderecos enable row level security;
alter table public.entrega_localizacao enable row level security;
alter table public.entregador_cursos enable row level security;
alter table public.entregador_perfis enable row level security;
alter table public.estoque_movimentos enable row level security;
alter table public.favoritos enable row level security;
alter table public.fidelidade_config enable row level security;
alter table public.fidelidade_movimentos enable row level security;
alter table public.indicacao_config enable row level security;
alter table public.indicacoes enable row level security;
alter table public.notificacoes enable row level security;
alter table public.pedido_eventos enable row level security;
alter table public.pedido_itens enable row level security;
alter table public.pedidos enable row level security;
alter table public.perfil_auditoria enable row level security;
alter table public.perfis enable row level security;
alter table public.produto_adicionais enable row level security;
alter table public.produtos enable row level security;
alter table public.push_inscricoes enable row level security;

revoke all on table public.adicionais from anon, authenticated;
grant select on table public.adicionais to anon;
grant delete, insert, select, update on table public.adicionais to authenticated;
revoke all on table public.admins_autorizados from anon, authenticated;
grant delete, insert, select, update on table public.admins_autorizados to authenticated;
revoke all on table public.avaliacao_produtos from anon, authenticated;
grant select on table public.avaliacao_produtos to anon;
grant select on table public.avaliacao_produtos to authenticated;
revoke all on table public.avaliacoes from anon, authenticated;
grant select on table public.avaliacoes to anon;
grant select on table public.avaliacoes to authenticated;
revoke all on table public.bairros from anon, authenticated;
grant select on table public.bairros to anon;
grant delete, insert, select, update on table public.bairros to authenticated;
revoke all on table public.campanhas from anon, authenticated;
grant select on table public.campanhas to anon;
grant delete, insert, select, update on table public.campanhas to authenticated;
revoke all on table public.categorias from anon, authenticated;
grant select on table public.categorias to anon;
grant delete, insert, select, update on table public.categorias to authenticated;
revoke all on table public.configuracoes from anon, authenticated;
grant select on table public.configuracoes to anon;
grant select, update on table public.configuracoes to authenticated;
revoke all on table public.cupons from anon, authenticated;
grant select on table public.cupons to anon;
grant select on table public.cupons to authenticated;
revoke all on table public.enderecos from anon, authenticated;
grant delete, insert, select, update on table public.enderecos to authenticated;
revoke all on table public.entrega_localizacao from anon, authenticated;
revoke all on table public.entregador_cursos from anon, authenticated;
grant select on table public.entregador_cursos to authenticated;
revoke all on table public.entregador_perfis from anon, authenticated;
grant select on table public.entregador_perfis to authenticated;
revoke all on table public.estoque_movimentos from anon, authenticated;
grant select on table public.estoque_movimentos to anon;
grant select on table public.estoque_movimentos to authenticated;
revoke all on table public.favoritos from anon, authenticated;
grant delete, insert, select, update on table public.favoritos to authenticated;
revoke all on table public.fidelidade_config from anon, authenticated;
grant select on table public.fidelidade_config to anon;
grant select on table public.fidelidade_config to authenticated;
revoke all on table public.fidelidade_movimentos from anon, authenticated;
grant select on table public.fidelidade_movimentos to anon;
grant select on table public.fidelidade_movimentos to authenticated;
revoke all on table public.indicacao_config from anon, authenticated;
grant select on table public.indicacao_config to authenticated;
revoke all on table public.indicacoes from anon, authenticated;
grant select on table public.indicacoes to authenticated;
revoke all on table public.notificacoes from anon, authenticated;
grant select on table public.notificacoes to authenticated;
revoke all on table public.pedido_eventos from anon, authenticated;
grant select on table public.pedido_eventos to authenticated;
revoke all on table public.pedido_itens from anon, authenticated;
grant select on table public.pedido_itens to authenticated;
revoke all on table public.pedidos from anon, authenticated;
grant select on table public.pedidos to authenticated;
revoke all on table public.perfil_auditoria from anon, authenticated;
grant select on table public.perfil_auditoria to anon;
grant select on table public.perfil_auditoria to authenticated;
revoke all on table public.perfis from anon, authenticated;
grant select on table public.perfis to authenticated;
revoke all on table public.produto_adicionais from anon, authenticated;
grant select on table public.produto_adicionais to anon;
grant delete, insert, select, update on table public.produto_adicionais to authenticated;
revoke all on table public.produtos from anon, authenticated;
grant select on table public.produtos to anon;
grant delete, insert, select, update on table public.produtos to authenticated;
revoke all on table public.push_inscricoes from anon, authenticated;
grant select on table public.push_inscricoes to authenticated;

-- colunas que o próprio usuário pode alterar
grant update (mensagem_cliente) on public.pedidos to authenticated;
grant update (nome) on public.perfis to authenticated;
grant update (telefone) on public.perfis to authenticated;

-- ---------------------------------------------------------------------
-- 5. FUNÇÕES
-- ---------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.admin_adicionar_curso(p_usuario uuid, p_nome text, p_instituicao text DEFAULT ''::text, p_concluido_em date DEFAULT NULL::date)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_nome text := left(trim(coalesce(p_nome, '')), 120);
  v_id bigint;
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  if not exists (select 1 from public.perfis where id = p_usuario and papel = 'entregador') then
    raise exception 'Cursos só podem ser cadastrados para entregadores.';
  end if;
  if length(v_nome) < 2 then
    raise exception 'Informe o nome do curso.';
  end if;
  if p_concluido_em is not null and p_concluido_em > current_date then
    raise exception 'A data de conclusão não pode ser no futuro.';
  end if;

  insert into public.entregador_cursos (usuario_id, nome, instituicao, concluido_em, adicionado_por)
  values (p_usuario, v_nome, left(trim(coalesce(p_instituicao, '')), 120), p_concluido_em, auth.uid())
  returning id into v_id;

  insert into public.perfil_auditoria (usuario_id, alterado_por, acao, valor_novo)
  values (p_usuario, auth.uid(), 'curso_adicionado', v_nome);

  return json_build_object('id', v_id);
end;
$function$
;
revoke all on function public.admin_adicionar_curso(uuid,text,text,date) from public, anon, authenticated;
grant execute on function public.admin_adicionar_curso(uuid,text,text,date) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_alterar_papel(p_usuario uuid, p_papel text, p_motivo text DEFAULT ''::text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_alvo public.perfis;
begin
  if not public.eh_admin() then
    raise exception 'Somente administradores podem alterar perfis.';
  end if;

  if p_papel is null or p_papel not in ('cliente', 'entregador', 'cozinha') then
    raise exception 'Perfil inválido. O perfil de administrador não pode ser concedido pelo painel.';
  end if;

  if p_usuario = auth.uid() then
    raise exception 'Você não pode alterar o seu próprio perfil.';
  end if;

  select * into v_alvo from public.perfis where id = p_usuario for update;
  if not found then
    raise exception 'Usuário não encontrado.';
  end if;

  if v_alvo.papel = 'admin' then
    raise exception 'Este usuário é administrador. Administradores só podem ser alterados diretamente no banco de dados.';
  end if;

  if v_alvo.papel = p_papel then
    raise exception 'O usuário já tem este perfil.';
  end if;

  if v_alvo.papel = 'entregador' and public.entregador_tem_entrega_ativa(p_usuario) then
    raise exception 'Este entregador tem uma entrega em andamento. Conclua ou reatribua a entrega antes de mudar o perfil.';
  end if;

  update public.perfis
     set papel = p_papel, papel_atualizado_em = now()
   where id = p_usuario;

  insert into public.perfil_auditoria (usuario_id, alterado_por, acao, valor_anterior, valor_novo, motivo)
  values (p_usuario, auth.uid(), 'papel', v_alvo.papel, p_papel, left(trim(coalesce(p_motivo, '')), 300));

  return json_build_object('id', p_usuario, 'papel_anterior', v_alvo.papel, 'papel', p_papel);
end;
$function$
;
revoke all on function public.admin_alterar_papel(uuid,text,text) from public, anon, authenticated;
grant execute on function public.admin_alterar_papel(uuid,text,text) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_ativar_cupom(p_id bigint, p_ativo boolean)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  update public.cupons set ativo = coalesce(p_ativo, false), atualizado_em = now() where id = p_id;
  if not found then
    raise exception 'Cupom não encontrado.';
  end if;
  return json_build_object('id', p_id, 'ativo', p_ativo);
end;
$function$
;
revoke all on function public.admin_ativar_cupom(bigint,boolean) from public, anon, authenticated;
grant execute on function public.admin_ativar_cupom(bigint,boolean) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_entregador_perfil(p_usuario uuid)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  return public.entregador_perfil_json(p_usuario, true);
end;
$function$
;
revoke all on function public.admin_entregador_perfil(uuid) from public, anon, authenticated;
grant execute on function public.admin_entregador_perfil(uuid) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_estoque_config(p_produto bigint, p_controla boolean, p_estoque_inicial integer, p_minimo integer)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v public.produtos;
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  select * into v from public.produtos where id = p_produto for update;
  if not found then
    raise exception 'Produto não encontrado.';
  end if;
  if p_minimo is not null and p_minimo < 0 then
    raise exception 'O aviso de estoque baixo não pode ser negativo.';
  end if;

  if coalesce(p_controla, false) and not v.controla_estoque then
    if p_estoque_inicial is null or p_estoque_inicial < 0 then
      raise exception 'Informe quantas unidades você tem agora (0 ou mais).';
    end if;
    update public.produtos set controla_estoque = true, estoque = p_estoque_inicial, estoque_minimo = p_minimo where id = p_produto;
    insert into public.estoque_movimentos (produto_id, quantidade, tipo, usuario_id, motivo, saldo)
    select p_produto, p_estoque_inicial, 'ajuste', auth.uid(), 'Início do controle de estoque', p_estoque_inicial
    where p_estoque_inicial <> 0;
  elsif not coalesce(p_controla, false) then
    update public.produtos set controla_estoque = false, estoque_minimo = p_minimo where id = p_produto;
  else
    update public.produtos set estoque_minimo = p_minimo where id = p_produto;
  end if;
  return json_build_object('id', p_produto);
end;
$function$
;
revoke all on function public.admin_estoque_config(bigint,boolean,integer,integer) from public, anon, authenticated;
grant execute on function public.admin_estoque_config(bigint,boolean,integer,integer) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_estoque_historico(p_produto bigint)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  return coalesce((
    select json_agg(x order by x.criado_em desc) from (
      select m.quantidade, m.tipo, m.motivo, m.saldo, m.criado_em, pe.codigo as pedido
      from public.estoque_movimentos m
      left join public.pedidos pe on pe.id = m.pedido_id
      where m.produto_id = p_produto
      order by m.criado_em desc
      limit 60
    ) x
  ), '[]'::json);
end;
$function$
;
revoke all on function public.admin_estoque_historico(bigint) from public, anon, authenticated;
grant execute on function public.admin_estoque_historico(bigint) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_estoque_lista()
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  return coalesce((
    select json_agg(json_build_object(
      'id', p.id, 'nome', p.nome, 'categoria', c.nome, 'ativo', p.ativo, 'disponivel', p.disponivel,
      'controla_estoque', p.controla_estoque, 'estoque', p.estoque, 'estoque_minimo', p.estoque_minimo,
      'vendidos_7d', (select coalesce(-sum(m.quantidade), 0) from public.estoque_movimentos m
                      where m.produto_id = p.id and m.tipo in ('pedido', 'cancelamento') and m.criado_em > now() - interval '7 days')
    ) order by p.controla_estoque desc, c.ordem nulls last, p.ordem, p.nome)
    from public.produtos p
    left join public.categorias c on c.id = p.categoria_id
  ), '[]'::json);
end;
$function$
;
revoke all on function public.admin_estoque_lista() from public, anon, authenticated;
grant execute on function public.admin_estoque_lista() to authenticated;

CREATE OR REPLACE FUNCTION public.admin_estoque_movimentar(p_produto bigint, p_tipo text, p_quantidade integer, p_motivo text DEFAULT ''::text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v public.produtos;
  v_novo int;
  v_dif int;
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  select * into v from public.produtos where id = p_produto for update;
  if not found then
    raise exception 'Produto não encontrado.';
  end if;
  if not v.controla_estoque then
    raise exception 'Ligue o controle de estoque deste produto primeiro.';
  end if;
  if p_tipo = 'entrada' then
    if p_quantidade is null or p_quantidade < 1 then
      raise exception 'Informe quantas unidades chegaram (1 ou mais).';
    end if;
    v_novo := v.estoque + p_quantidade;
  elsif p_tipo = 'ajuste' then
    if p_quantidade is null or p_quantidade < 0 then
      raise exception 'Informe a quantidade contada (0 ou mais).';
    end if;
    v_novo := p_quantidade;
  else
    raise exception 'Escolha entrada ou ajuste.';
  end if;
  v_dif := v_novo - v.estoque;
  if v_dif = 0 then
    return json_build_object('id', p_produto, 'estoque', v_novo);
  end if;
  update public.produtos set estoque = v_novo where id = p_produto;
  insert into public.estoque_movimentos (produto_id, quantidade, tipo, usuario_id, motivo, saldo)
  values (p_produto, v_dif, p_tipo, auth.uid(), left(trim(coalesce(p_motivo, '')), 200), v_novo);
  return json_build_object('id', p_produto, 'estoque', v_novo);
end;
$function$
;
revoke all on function public.admin_estoque_movimentar(bigint,text,integer,text) from public, anon, authenticated;
grant execute on function public.admin_estoque_movimentar(bigint,text,integer,text) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_historico_perfis(p_usuario uuid DEFAULT NULL::uuid, p_limite integer DEFAULT 100)
 RETURNS TABLE(id bigint, usuario_id uuid, usuario_nome text, usuario_email text, alterado_por_nome text, acao text, valor_anterior text, valor_novo text, motivo text, criado_em timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;

  return query
  select a.id, a.usuario_id, u.nome, u.email, coalesce(nullif(r.nome, ''), r.email, 'Sistema'),
         a.acao, a.valor_anterior, a.valor_novo, a.motivo, a.criado_em
  from public.perfil_auditoria a
  left join public.perfis u on u.id = a.usuario_id
  left join public.perfis r on r.id = a.alterado_por
  where p_usuario is null or a.usuario_id = p_usuario
  order by a.criado_em desc
  limit least(greatest(coalesce(p_limite, 100), 1), 500);
end;
$function$
;
revoke all on function public.admin_historico_perfis(uuid,integer) from public, anon, authenticated;
grant execute on function public.admin_historico_perfis(uuid,integer) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_listar_avaliacoes(p_filtro text DEFAULT 'pendentes'::text, p_limite integer DEFAULT 100)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  return json_build_object(
    'resumo', (select json_build_object(
      'total', count(*),
      'pendentes', count(*) filter (where not aprovada and moderada_em is null),
      'media', round(avg(nota), 1)
    ) from public.avaliacoes),
    'lista', coalesce((
      select json_agg(x order by x.criado_em desc) from (
        select a.id, a.nota, a.comentario, a.nota_entregador, a.aprovada, a.moderada_em, a.criado_em,
               p.id as pedido_id, p.codigo, p.cliente_nome,
               (select split_part(trim(e.nome), ' ', 1) from public.perfis e where e.id = a.entregador_id) as entregador,
               coalesce((select json_agg(json_build_object('nome', pr.nome, 'nota', ap.nota) order by pr.nome)
                         from public.avaliacao_produtos ap join public.produtos pr on pr.id = ap.produto_id
                         where ap.avaliacao_id = a.id), '[]'::json) as produtos
        from public.avaliacoes a
        join public.pedidos p on p.id = a.pedido_id
        where case coalesce(p_filtro, 'pendentes')
          when 'pendentes' then not a.aprovada and a.moderada_em is null
          when 'aprovadas' then a.aprovada
          when 'ocultas' then not a.aprovada and a.moderada_em is not null
          else true end
        order by a.criado_em desc
        limit least(greatest(coalesce(p_limite, 100), 1), 500)
      ) x
    ), '[]'::json)
  );
end;
$function$
;
revoke all on function public.admin_listar_avaliacoes(text,integer) from public, anon, authenticated;
grant execute on function public.admin_listar_avaliacoes(text,integer) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_listar_cupons()
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  return coalesce((
    select json_agg(json_build_object(
      'id', c.id, 'codigo', c.codigo, 'descricao', c.descricao, 'tipo', c.tipo, 'valor', c.valor,
      'desconto_maximo', c.desconto_maximo, 'pedido_minimo', c.pedido_minimo,
      'so_primeiro_pedido', c.so_primeiro_pedido, 'limite_total', c.limite_total,
      'limite_por_cliente', c.limite_por_cliente, 'inicio', c.inicio, 'fim', c.fim, 'ativo', c.ativo,
      'usos', public.cupom_usos(c.id),
      'desconto_total', (select coalesce(sum(p.desconto), 0) from public.pedidos p where p.cupom_id = c.id and p.status <> 'cancelado')
    ) order by c.ativo desc, c.criado_em desc)
    from public.cupons c
  ), '[]'::json);
end;
$function$
;
revoke all on function public.admin_listar_cupons() from public, anon, authenticated;
grant execute on function public.admin_listar_cupons() to authenticated;

CREATE OR REPLACE FUNCTION public.admin_listar_usuarios(p_busca text DEFAULT ''::text, p_papel text DEFAULT ''::text, p_situacao text DEFAULT ''::text, p_limite integer DEFAULT 300)
 RETURNS TABLE(id uuid, nome text, email text, telefone text, papel text, ativo boolean, suspenso_motivo text, criado_em timestamp with time zone, pedidos bigint, ultimo_pedido timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_busca text := lower(trim(coalesce(p_busca, '')));
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;

  return query
  select p.id, p.nome, p.email, p.telefone, p.papel, p.ativo, p.suspenso_motivo, p.criado_em,
         coalesce(ped.qtd, 0), ped.ultimo
  from public.perfis p
  left join lateral (
    select count(*) as qtd, max(x.criado_em) as ultimo
    from public.pedidos x where x.usuario_id = p.id
  ) ped on true
  where (v_busca = '' or position(v_busca in lower(p.nome)) > 0 or position(v_busca in lower(coalesce(p.email, ''))) > 0)
    and (coalesce(p_papel, '') = '' or p.papel = p_papel)
    and (coalesce(p_situacao, '') = ''
         or (p_situacao = 'ativas' and p.ativo)
         or (p_situacao = 'suspensas' and not p.ativo))
  order by p.criado_em desc
  limit least(greatest(coalesce(p_limite, 300), 1), 1000);
end;
$function$
;
revoke all on function public.admin_listar_usuarios(text,text,text,integer) from public, anon, authenticated;
grant execute on function public.admin_listar_usuarios(text,text,text,integer) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_moderar_avaliacao(p_id bigint, p_aprovar boolean)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  update public.avaliacoes
     set aprovada = coalesce(p_aprovar, false), moderada_em = now(), moderada_por = auth.uid()
   where id = p_id;
  if not found then
    raise exception 'Avaliação não encontrada.';
  end if;
  return json_build_object('id', p_id, 'aprovada', coalesce(p_aprovar, false));
end;
$function$
;
revoke all on function public.admin_moderar_avaliacao(bigint,boolean) from public, anon, authenticated;
grant execute on function public.admin_moderar_avaliacao(bigint,boolean) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_relatorio(p_inicio date, p_fim date)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  if p_inicio is null or p_fim is null or p_fim < p_inicio then
    raise exception 'Escolha um período válido.';
  end if;
  if p_fim - p_inicio > 400 then
    raise exception 'Escolha um período de até 400 dias.';
  end if;

  return (
    with ped as (
      select p.*, (p.criado_em at time zone 'America/Sao_Paulo')::date as dia
      from public.pedidos p
      where (p.criado_em at time zone 'America/Sao_Paulo')::date between p_inicio and p_fim
    ),
    vend as (select * from ped where status = 'entregue')
    select json_build_object(
      'inicio', p_inicio,
      'fim', p_fim,
      'resumo', (select json_build_object(
        'pedidos', count(*),
        -- gorjeta é do entregador: não entra no faturamento da loja
        'faturamento', coalesce(sum(total - gorjeta), 0),
        'ticket_medio', case when count(*) > 0 then round(sum(total - gorjeta) / count(*), 2) else 0 end,
        'produtos', coalesce(sum(subtotal), 0),
        'taxas', coalesce(sum(taxa_entrega), 0),
        'desconto_cupons', coalesce(sum(desconto), 0),
        'desconto_pontos', coalesce(sum(desconto_pontos), 0),
        'desconto_indicacao', coalesce(sum(desconto_indicacao), 0),
        'gorjetas', coalesce(sum(gorjeta), 0),
        'agendados', count(*) filter (where agendado_para is not null),
        'entregas', count(*) filter (where tipo = 'entrega'),
        'retiradas', count(*) filter (where tipo = 'retirada')
      ) from vend),
      'outros', (select json_build_object(
        'cancelados', count(*) filter (where status = 'cancelado'),
        'cancelados_valor', coalesce(sum(total) filter (where status = 'cancelado'), 0),
        'em_andamento', count(*) filter (where status not in ('entregue', 'cancelado'))
      ) from ped),
      'por_dia', (select coalesce(json_agg(json_build_object('dia', d.dia::date, 'pedidos', coalesce(v.pedidos, 0), 'faturamento', coalesce(v.faturamento, 0)) order by d.dia), '[]'::json)
        from generate_series(p_inicio, p_fim, interval '1 day') as d(dia)
        left join (select dia, count(*) as pedidos, sum(total - gorjeta) as faturamento from vend group by dia) v on v.dia = d.dia::date),
      'produtos', (select coalesce(json_agg(x order by x.quantidade desc, x.valor desc), '[]'::json) from (
        select i.produto_id, max(i.nome) as nome, sum(i.quantidade) as quantidade, sum(i.total) as valor
        from public.pedido_itens i join vend on vend.id = i.pedido_id
        group by i.produto_id, case when i.produto_id is null then i.nome end
      ) x),
      'pagamentos', (select coalesce(json_agg(x order by x.valor desc), '[]'::json) from (
        select pagamento, count(*) as pedidos, sum(total) as valor from vend group by pagamento
      ) x),
      'cupons', (select coalesce(json_agg(x order by x.desconto desc), '[]'::json) from (
        select cupom_codigo as codigo, count(*) as usos, sum(desconto) as desconto
        from vend where cupom_codigo is not null and desconto > 0 group by cupom_codigo
      ) x)
    )
  );
end;
$function$
;
revoke all on function public.admin_relatorio(date,date) from public, anon, authenticated;
grant execute on function public.admin_relatorio(date,date) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_remover_curso(p_curso bigint)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_c public.entregador_cursos;
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;

  delete from public.entregador_cursos where id = p_curso returning * into v_c;
  if not found then
    raise exception 'Curso não encontrado.';
  end if;

  insert into public.perfil_auditoria (usuario_id, alterado_por, acao, valor_anterior)
  values (v_c.usuario_id, auth.uid(), 'curso_removido', v_c.nome);

  return json_build_object('id', p_curso);
end;
$function$
;
revoke all on function public.admin_remover_curso(bigint) from public, anon, authenticated;
grant execute on function public.admin_remover_curso(bigint) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_resumo_fidelidade()
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  return json_build_object(
    'clientes_com_pontos', (select count(*) from (select usuario_id from public.fidelidade_movimentos group by usuario_id having sum(pontos) > 0) x),
    'pontos_em_aberto', (select coalesce(sum(pontos), 0) from public.fidelidade_movimentos),
    'pontos_ganhos', (select coalesce(sum(pontos), 0) from public.fidelidade_movimentos where tipo = 'ganho'),
    'desconto_dado', (select coalesce(sum(desconto_pontos), 0) from public.pedidos where status <> 'cancelado')
  );
end;
$function$
;
revoke all on function public.admin_resumo_fidelidade() from public, anon, authenticated;
grant execute on function public.admin_resumo_fidelidade() to authenticated;

CREATE OR REPLACE FUNCTION public.admin_resumo_indicacao()
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_cfg public.indicacao_config;
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  select * into v_cfg from public.indicacao_config where id = 1;
  return json_build_object(
    'config', row_to_json(v_cfg),
    'total', (select count(*) from public.indicacoes),
    'concluidas', (select count(*) from public.indicacoes where status = 'concluida'),
    'pontos_dados', (select coalesce(sum(pontos), 0) from public.indicacoes where status = 'concluida'),
    'descontos_dados', (select coalesce(sum(desconto_indicacao), 0) from public.pedidos where status = 'entregue'),
    'recentes', coalesce((
      select json_agg(x) from (
        select i.criado_em, i.status, i.codigo,
               (select split_part(trim(nome), ' ', 1) from public.perfis where id = i.indicador_id) as indicador,
               (select split_part(trim(nome), ' ', 1) from public.perfis where id = i.indicado_id) as indicado
        from public.indicacoes i order by i.criado_em desc limit 20
      ) x
    ), '[]'::json)
  );
end;
$function$
;
revoke all on function public.admin_resumo_indicacao() from public, anon, authenticated;
grant execute on function public.admin_resumo_indicacao() to authenticated;

CREATE OR REPLACE FUNCTION public.admin_salvar_cupom(p_id bigint, p_codigo text, p_descricao text, p_tipo text, p_valor numeric, p_desconto_maximo numeric, p_pedido_minimo numeric, p_so_primeiro_pedido boolean, p_limite_total integer, p_limite_por_cliente integer, p_inicio timestamp with time zone, p_fim timestamp with time zone, p_ativo boolean)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_codigo text := upper(trim(coalesce(p_codigo, '')));
  v_valor numeric := case when p_tipo = 'frete_gratis' then 0 else p_valor end;
  v_id bigint;
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  if v_codigo !~ '^[A-Z0-9_-]{3,30}$' then
    raise exception 'O código precisa ter de 3 a 30 letras, números, - ou _ (sem espaço).';
  end if;
  if p_tipo not in ('percentual', 'frete_gratis') then
    raise exception 'Escolha o tipo do cupom.';
  end if;
  if p_tipo = 'percentual' and (v_valor is null or v_valor <= 0 or v_valor > 100) then
    raise exception 'A porcentagem precisa ser maior que 0 e no máximo 100.';
  end if;
  if p_desconto_maximo is not null and p_desconto_maximo <= 0 then
    raise exception 'O desconto máximo precisa ser maior que zero (ou deixe em branco).';
  end if;
  if coalesce(p_pedido_minimo, 0) < 0 then
    raise exception 'O pedido mínimo não pode ser negativo.';
  end if;
  if (p_limite_total is not null and p_limite_total < 1) or (p_limite_por_cliente is not null and p_limite_por_cliente < 1) then
    raise exception 'Os limites de uso precisam ser pelo menos 1 (ou deixe em branco para sem limite).';
  end if;
  if p_inicio is not null and p_fim is not null and p_fim <= p_inicio then
    raise exception 'A data de fim precisa ser depois da data de início.';
  end if;
  if exists (select 1 from public.cupons where codigo = v_codigo and id is distinct from p_id) then
    raise exception 'Já existe um cupom com o código %.', v_codigo;
  end if;

  if p_id is null then
    insert into public.cupons (codigo, descricao, tipo, valor, desconto_maximo, pedido_minimo, so_primeiro_pedido,
                               limite_total, limite_por_cliente, inicio, fim, ativo, criado_por)
    values (v_codigo, left(trim(coalesce(p_descricao, '')), 120), p_tipo, v_valor,
            case when p_tipo = 'percentual' then p_desconto_maximo end, coalesce(p_pedido_minimo, 0),
            coalesce(p_so_primeiro_pedido, false), p_limite_total, p_limite_por_cliente, p_inicio, p_fim,
            coalesce(p_ativo, true), auth.uid())
    returning id into v_id;
  else
    update public.cupons set
      codigo = v_codigo, descricao = left(trim(coalesce(p_descricao, '')), 120), tipo = p_tipo, valor = v_valor,
      desconto_maximo = case when p_tipo = 'percentual' then p_desconto_maximo end,
      pedido_minimo = coalesce(p_pedido_minimo, 0), so_primeiro_pedido = coalesce(p_so_primeiro_pedido, false),
      limite_total = p_limite_total, limite_por_cliente = p_limite_por_cliente,
      inicio = p_inicio, fim = p_fim, ativo = coalesce(p_ativo, true), atualizado_em = now()
    where id = p_id
    returning id into v_id;
    if v_id is null then
      raise exception 'Cupom não encontrado.';
    end if;
  end if;
  return json_build_object('id', v_id, 'codigo', v_codigo);
end;
$function$
;
revoke all on function public.admin_salvar_cupom(bigint,text,text,text,numeric,numeric,numeric,boolean,integer,integer,timestamp with time zone,timestamp with time zone,boolean) from public, anon, authenticated;
grant execute on function public.admin_salvar_cupom(bigint,text,text,text,numeric,numeric,numeric,boolean,integer,integer,timestamp with time zone,timestamp with time zone,boolean) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_salvar_fidelidade(p_ativo boolean, p_pontos_por_real numeric, p_pontos_para_resgate integer, p_valor_resgate numeric)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  if coalesce(p_ativo, false) and (p_pontos_por_real is null or p_pontos_para_resgate is null or p_valor_resgate is null) then
    raise exception 'Para ligar o programa, preencha os pontos por real, os pontos para trocar e o valor do desconto.';
  end if;
  if (p_pontos_por_real is not null and p_pontos_por_real <= 0)
     or (p_pontos_para_resgate is not null and p_pontos_para_resgate <= 0)
     or (p_valor_resgate is not null and p_valor_resgate <= 0) then
    raise exception 'Os valores do programa de pontos precisam ser maiores que zero.';
  end if;
  update public.fidelidade_config set
    ativo = coalesce(p_ativo, false), pontos_por_real = p_pontos_por_real,
    pontos_para_resgate = p_pontos_para_resgate, valor_resgate = p_valor_resgate,
    atualizado_em = now(), atualizado_por = auth.uid()
  where id = 1;
  return (select row_to_json(f) from public.fidelidade_config f where id = 1);
end;
$function$
;
revoke all on function public.admin_salvar_fidelidade(boolean,numeric,integer,numeric) from public, anon, authenticated;
grant execute on function public.admin_salvar_fidelidade(boolean,numeric,integer,numeric) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_salvar_indicacao(p_ativo boolean, p_desconto_percentual numeric, p_desconto_maximo numeric, p_pontos_indicador integer)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  if p_desconto_percentual is not null and (p_desconto_percentual <= 0 or p_desconto_percentual > 100) then
    raise exception 'O desconto precisa ser de 1%% a 100%%.';
  end if;
  if p_desconto_maximo is not null and p_desconto_maximo <= 0 then
    raise exception 'O desconto máximo precisa ser maior que zero.';
  end if;
  if p_pontos_indicador is not null and p_pontos_indicador <= 0 then
    raise exception 'Os pontos de quem indica precisam ser maiores que zero.';
  end if;
  if coalesce(p_ativo, false) and (p_desconto_percentual is null or p_pontos_indicador is null) then
    raise exception 'Para ligar, preencha o desconto do amigo e os pontos de quem indica.';
  end if;
  update public.indicacao_config
     set ativo = coalesce(p_ativo, false), desconto_percentual = p_desconto_percentual,
         desconto_maximo = p_desconto_maximo, pontos_indicador = p_pontos_indicador, atualizado_em = now()
   where id = 1;
  return public.admin_resumo_indicacao();
end;
$function$
;
revoke all on function public.admin_salvar_indicacao(boolean,numeric,numeric,integer) from public, anon, authenticated;
grant execute on function public.admin_salvar_indicacao(boolean,numeric,numeric,integer) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_suspender_usuario(p_usuario uuid, p_suspender boolean, p_motivo text DEFAULT ''::text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_alvo public.perfis;
  v_motivo text := left(trim(coalesce(p_motivo, '')), 300);
begin
  if not public.eh_admin() then
    raise exception 'Somente administradores podem suspender ou reativar contas.';
  end if;

  if p_usuario = auth.uid() then
    raise exception 'Você não pode suspender a sua própria conta.';
  end if;

  select * into v_alvo from public.perfis where id = p_usuario for update;
  if not found then
    raise exception 'Usuário não encontrado.';
  end if;

  if v_alvo.papel = 'admin' then
    raise exception 'Contas de administrador não podem ser suspensas pelo painel.';
  end if;

  if p_suspender then
    if not v_alvo.ativo then
      raise exception 'Esta conta já está suspensa.';
    end if;
    if length(v_motivo) < 3 then
      raise exception 'Informe o motivo da suspensão.';
    end if;
    if v_alvo.papel = 'entregador' and public.entregador_tem_entrega_ativa(p_usuario) then
      raise exception 'Este entregador tem uma entrega em andamento. Conclua ou reatribua a entrega antes de suspender.';
    end if;
    update public.perfis set ativo = false, suspenso_motivo = v_motivo where id = p_usuario;
    insert into public.perfil_auditoria (usuario_id, alterado_por, acao, valor_anterior, valor_novo, motivo)
    values (p_usuario, auth.uid(), 'suspensao', 'ativa', 'suspensa', v_motivo);
  else
    if v_alvo.ativo then
      raise exception 'Esta conta já está ativa.';
    end if;
    update public.perfis set ativo = true, suspenso_motivo = '' where id = p_usuario;
    insert into public.perfil_auditoria (usuario_id, alterado_por, acao, valor_anterior, valor_novo, motivo)
    values (p_usuario, auth.uid(), 'reativacao', 'suspensa', 'ativa', v_motivo);
  end if;

  return json_build_object('id', p_usuario, 'ativo', not p_suspender);
end;
$function$
;
revoke all on function public.admin_suspender_usuario(uuid,boolean,text) from public, anon, authenticated;
grant execute on function public.admin_suspender_usuario(uuid,boolean,text) to authenticated;

CREATE OR REPLACE FUNCTION public.apagar_local_entrega()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.status is distinct from old.status and new.status <> 'saiu_entrega' then
    delete from public.entrega_localizacao where pedido_id = new.id;
  end if;
  return new;
end;
$function$
;
revoke all on function public.apagar_local_entrega() from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.avaliacoes_publicas(p_limite integer DEFAULT 6)
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(json_agg(x order by x.criado_em desc), '[]'::json) from (
    select public.nome_publico(p.cliente_nome) as nome, a.nota, a.comentario, a.criado_em
    from public.avaliacoes a
    join public.pedidos p on p.id = a.pedido_id
    where a.aprovada and a.comentario <> ''
    order by a.criado_em desc
    limit least(greatest(coalesce(p_limite, 6), 1), 30)
  ) x;
$function$
;
revoke all on function public.avaliacoes_publicas(integer) from public, anon, authenticated;
grant execute on function public.avaliacoes_publicas(integer) to anon, authenticated;

CREATE OR REPLACE FUNCTION public.avaliar_pedido(p_pedido bigint, p_nota integer, p_comentario text DEFAULT ''::text, p_produtos jsonb DEFAULT '[]'::jsonb, p_nota_entregador integer DEFAULT NULL::integer)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_ped public.pedidos;
  v_id bigint;
  v_item jsonb;
  v_prod bigint;
  v_nota int;
begin
  if coalesce(public.meu_papel(), '') = '' then
    raise exception 'Entre na sua conta para avaliar.';
  end if;

  select * into v_ped from public.pedidos where id = p_pedido;
  if not found or v_ped.usuario_id is distinct from auth.uid() then
    raise exception 'Pedido não encontrado.';
  end if;
  if v_ped.status <> 'entregue' then
    raise exception 'Você pode avaliar quando o pedido for entregue.';
  end if;
  if exists (select 1 from public.avaliacoes where pedido_id = p_pedido) then
    raise exception 'Este pedido já foi avaliado. Obrigado!';
  end if;
  if p_nota is null or p_nota < 1 or p_nota > 5 then
    raise exception 'Escolha de 1 a 5 estrelas para o pedido.';
  end if;
  if p_nota_entregador is not null then
    if v_ped.entregador_id is null then
      raise exception 'Este pedido não teve entregador para avaliar.';
    end if;
    if p_nota_entregador < 1 or p_nota_entregador > 5 then
      raise exception 'Escolha de 1 a 5 estrelas para o entregador.';
    end if;
  end if;

  begin
    insert into public.avaliacoes (pedido_id, usuario_id, entregador_id, nota, comentario, nota_entregador)
    values (p_pedido, auth.uid(), case when p_nota_entregador is not null then v_ped.entregador_id end,
            p_nota, left(trim(coalesce(p_comentario, '')), 500), p_nota_entregador)
    returning id into v_id;
  exception when unique_violation then
    raise exception 'Este pedido já foi avaliado. Obrigado!';
  end;

  -- estrelas por produto: só produtos que estavam no pedido
  if p_produtos is not null and jsonb_typeof(p_produtos) = 'array' then
    for v_item in select * from jsonb_array_elements(p_produtos) loop
      v_prod := nullif(v_item ->> 'produto_id', '')::bigint;
      v_nota := nullif(v_item ->> 'nota', '')::int;
      if v_nota is null then
        continue;
      end if;
      if v_nota < 1 or v_nota > 5 then
        raise exception 'Escolha de 1 a 5 estrelas para cada produto.';
      end if;
      if not exists (select 1 from public.pedido_itens i where i.pedido_id = p_pedido and i.produto_id = v_prod) then
        raise exception 'Só dá para avaliar produtos que estavam no pedido.';
      end if;
      insert into public.avaliacao_produtos (avaliacao_id, produto_id, nota)
      values (v_id, v_prod, v_nota)
      on conflict (avaliacao_id, produto_id) do update set nota = excluded.nota;
    end loop;
  end if;

  return json_build_object('id', v_id);
end;
$function$
;
revoke all on function public.avaliar_pedido(bigint,integer,text,jsonb,integer) from public, anon, authenticated;
grant execute on function public.avaliar_pedido(bigint,integer,text,jsonb,integer) to authenticated;

CREATE OR REPLACE FUNCTION public.bloqueia_pedido_suspenso()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if exists (select 1 from public.perfis where id = new.usuario_id and not ativo) then
    raise exception 'Sua conta está suspensa e não pode fazer pedidos. Fale com a hamburgueria.';
  end if;
  return new;
end;
$function$
;
revoke all on function public.bloqueia_pedido_suspenso() from public, anon, authenticated;
grant execute on function public.bloqueia_pedido_suspenso() to public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.cozinha_pedidos()
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if coalesce(public.meu_papel(), '') not in ('cozinha', 'admin') then
    raise exception 'Acesso restrito à equipe da cozinha.';
  end if;

  return coalesce((
    select json_agg(json_build_object(
      'id', p.id,
      'codigo', p.codigo,
      'criado_em', p.criado_em,
      'atualizado_em', p.atualizado_em,
      'tipo', p.tipo,
      'agendado_para', p.agendado_para,
      'status', p.status,
      'cliente', split_part(trim(p.cliente_nome), ' ', 1),
      'entregador', (select split_part(trim(e.nome), ' ', 1) from public.perfis e where e.id = p.entregador_id),
      'observacoes', p.observacoes,
      'itens', coalesce((
        select json_agg(json_build_object(
          'quantidade', i.quantidade,
          'nome', i.nome,
          'tamanho', i.tamanho,
          'adicionais', (select coalesce(json_agg(a ->> 'nome'), '[]'::json) from jsonb_array_elements(i.adicionais) a),
          'removidos', i.removidos,
          'observacao', i.observacao
        ) order by i.id)
        from public.pedido_itens i where i.pedido_id = p.id
      ), '[]'::json)
    ) order by p.criado_em)
    from public.pedidos p
    where p.status in ('confirmado', 'pagamento_aprovado', 'em_preparo', 'pronto', 'aguardando_entregador')
  ), '[]'::json);
end;
$function$
;
revoke all on function public.cozinha_pedidos() from public, anon, authenticated;
grant execute on function public.cozinha_pedidos() to authenticated;

CREATE OR REPLACE FUNCTION public.criar_pedido(p_itens jsonb, p_tipo text, p_endereco jsonb, p_pagamento text, p_troco_para numeric, p_observacoes text, p_nome text, p_telefone text, p_chave uuid DEFAULT NULL::uuid, p_cupom text DEFAULT NULL::text, p_usar_pontos boolean DEFAULT false, p_agendar_para timestamp with time zone DEFAULT NULL::timestamp with time zone, p_gorjeta numeric DEFAULT NULL::numeric)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_cfg public.configuracoes;
  v_item jsonb;
  v_prod public.produtos;
  v_qtd int;
  v_base numeric(10, 2);
  v_tam text;
  v_tam_preco numeric(10, 2);
  v_add_ids bigint[];
  v_adds jsonb;
  v_add_total numeric(10, 2);
  v_removidos text[];
  v_unit numeric(10, 2);
  v_subtotal numeric(10, 2) := 0;
  v_taxa numeric(10, 2) := 0;
  v_total numeric(10, 2);
  v_bairro text;
  v_tem_bairros boolean;
  v_endereco jsonb;
  v_pedido public.pedidos;
  v_linhas jsonb := '[]';
  v_agora timestamp := (now() at time zone 'America/Sao_Paulo');
  v_aberto boolean;
  v_email text;
  v_cupom public.cupons;
  v_motivo text;
  v_desconto numeric(10, 2) := 0;
  v_fid public.fidelidade_config;
  v_saldo int := 0;
  v_blocos int := 0;
  v_pontos_usados int := 0;
  v_desconto_pontos numeric(10, 2) := 0;
  v_est record;
  v_est_id bigint;
  v_est_nome text;
  v_est_saldo int;
  v_baixas jsonb := '[]';
  v_quando timestamp;
  v_gorjeta numeric(10, 2) := 0;
  v_ind public.indicacoes;
  v_icfg public.indicacao_config;
  v_desc_ind numeric(10, 2) := 0;
begin
  if v_uid is null then
    raise exception 'Entre na sua conta para finalizar o pedido.';
  end if;

  -- mesmo pedido enviado de novo (clique duplo, internet lenta): devolve o que já foi criado
  if p_chave is not null then
    select * into v_pedido from public.pedidos where usuario_id = v_uid and chave_idempotencia = p_chave;
    if found then
      return json_build_object('id', v_pedido.id, 'codigo', v_pedido.codigo, 'total', v_pedido.total, 'repetido', true);
    end if;
  end if;

  select * into v_cfg from public.configuracoes where id = 1;

  if not v_cfg.aceitando_pedidos then
    raise exception 'A loja não está recebendo pedidos agora.';
  end if;

  if p_agendar_para is null then
    if not public.loja_aberta_em(v_agora) then
      raise exception 'Estamos fechados agora. Confira nossos horários.';
    end if;
  else
    -- pedido agendado: horário da lista (de 30 em 30 min), com 30 min de antecedência, até 7 dias
    if not coalesce(v_cfg.agendamento_ativo, false) then
      raise exception 'O agendamento de pedidos não está disponível no momento.';
    end if;
    v_quando := p_agendar_para at time zone 'America/Sao_Paulo';
    if p_agendar_para < now() + interval '30 minutes' then
      raise exception 'Escolha um horário com pelo menos 30 minutos de antecedência.';
    end if;
    if p_agendar_para > now() + interval '7 days' then
      raise exception 'Dá para agendar com até 7 dias de antecedência.';
    end if;
    if extract(minute from v_quando)::int % 30 <> 0 or extract(second from v_quando) <> 0 then
      raise exception 'Escolha um dos horários da lista.';
    end if;
    if not (public.loja_aberta_em(v_quando) and public.loja_aberta_em(v_quando + interval '29 minutes')) then
      raise exception 'Nesse horário a loja está fechada. Escolha outro horário.';
    end if;
  end if;

  if p_tipo = 'entrega' and not v_cfg.entrega_ativa then
    raise exception 'Entrega indisponível no momento.';
  elsif p_tipo = 'retirada' and not v_cfg.retirada_ativa then
    raise exception 'Retirada indisponível no momento.';
  elsif p_tipo is null or p_tipo not in ('entrega', 'retirada') then
    raise exception 'Escolha entrega ou retirada.';
  end if;

  if p_pagamento is null or p_pagamento not in ('pix', 'dinheiro', 'cartao')
     or coalesce((v_cfg.pagamentos ->> p_pagamento)::boolean, false) = false then
    raise exception 'Forma de pagamento indisponível.';
  end if;

  -- gorjeta: 100% para o entregador, só em pedidos com entrega
  v_gorjeta := round(coalesce(p_gorjeta, 0), 2);
  if v_gorjeta < 0 then
    raise exception 'Valor de gorjeta inválido.';
  end if;
  if v_gorjeta > 0 then
    if not coalesce(v_cfg.gorjeta_ativa, false) then
      raise exception 'A gorjeta não está disponível no momento.';
    end if;
    if p_tipo <> 'entrega' then
      raise exception 'A gorjeta é só para pedidos com entrega.';
    end if;
    if v_gorjeta > 200 then
      raise exception 'A gorjeta pode ser de até R$ 200,00.';
    end if;
  end if;

  if length(trim(coalesce(p_nome, ''))) < 2 then
    raise exception 'Informe seu nome.';
  end if;

  if length(regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g')) < 10 then
    raise exception 'Informe um telefone com DDD.';
  end if;

  if p_itens is null or jsonb_typeof(p_itens) <> 'array'
     or jsonb_array_length(p_itens) = 0 or jsonb_array_length(p_itens) > 40 then
    raise exception 'Seu carrinho está vazio.';
  end if;

  for v_item in select * from jsonb_array_elements(p_itens) loop
    select * into v_prod
    from public.produtos
    where id = (v_item ->> 'produto_id')::bigint and ativo and disponivel;

    if not found then
      raise exception 'Um item do carrinho não está mais disponível. Revise seu pedido.';
    end if;

    v_qtd := coalesce((v_item ->> 'quantidade')::int, 0);
    if v_qtd < 1 or v_qtd > 50 then
      raise exception 'Quantidade inválida para %.', v_prod.nome;
    end if;

    -- promoção só vale se for menor que o preço normal e estiver no prazo
    v_base := case
      when v_prod.preco_promocional is not null and v_prod.preco_promocional < v_prod.preco
           and (v_prod.promo_ate is null or v_prod.promo_ate > now())
        then v_prod.preco_promocional
      else v_prod.preco
    end;

    v_tam := nullif(trim(coalesce(v_item ->> 'tamanho', '')), '');
    if jsonb_array_length(v_prod.tamanhos) > 0 then
      v_tam_preco := null;
      select (t ->> 'preco')::numeric into v_tam_preco
      from jsonb_array_elements(v_prod.tamanhos) t
      where t ->> 'nome' = v_tam;

      if v_tam_preco is null then
        raise exception 'Escolha o tamanho de %.', v_prod.nome;
      end if;
      v_base := v_tam_preco;
    else
      v_tam := null;
    end if;

    select coalesce(array_agg(distinct x::bigint), '{}') into v_add_ids
    from jsonb_array_elements_text(case when jsonb_typeof(v_item -> 'adicionais') = 'array' then v_item -> 'adicionais' else '[]' end) x;

    select coalesce(jsonb_agg(jsonb_build_object('nome', a.nome, 'preco', a.preco) order by a.ordem, a.nome), '[]'),
           coalesce(sum(a.preco), 0)
      into v_adds, v_add_total
    from public.adicionais a
    join public.produto_adicionais pa on pa.adicional_id = a.id and pa.produto_id = v_prod.id
    where a.id = any (v_add_ids) and a.disponivel;

    if jsonb_array_length(v_adds) <> coalesce(array_length(v_add_ids, 1), 0) then
      raise exception 'Um adicional de % não está disponível. Revise seu pedido.', v_prod.nome;
    end if;

    select coalesce(array_agg(distinct x), '{}') into v_removidos
    from jsonb_array_elements_text(case when jsonb_typeof(v_item -> 'removidos') = 'array' then v_item -> 'removidos' else '[]' end) x
    where x = any (v_prod.removiveis);

    v_unit := v_base + v_add_total;
    v_subtotal := v_subtotal + v_unit * v_qtd;

    v_linhas := v_linhas || jsonb_build_object(
      'produto_id', v_prod.id,
      'nome', v_prod.nome,
      'tamanho', v_tam,
      'quantidade', v_qtd,
      'preco_unitario', v_unit,
      'adicionais', v_adds,
      'removidos', to_jsonb(v_removidos),
      'observacao', left(coalesce(v_item ->> 'observacao', ''), 200),
      'total', v_unit * v_qtd
    );
  end loop;

  if v_subtotal < v_cfg.pedido_minimo then
    raise exception 'O pedido mínimo é de R$ %.', to_char(v_cfg.pedido_minimo, 'FM999G990D00');
  end if;

  if p_tipo = 'entrega' then
    if p_endereco is null
       or length(trim(coalesce(p_endereco ->> 'rua', ''))) < 2
       or length(trim(coalesce(p_endereco ->> 'numero', ''))) < 1
       or length(trim(coalesce(p_endereco ->> 'bairro', ''))) < 2 then
      raise exception 'Informe rua, número e bairro para a entrega.';
    end if;

    v_bairro := trim(p_endereco ->> 'bairro');
    select exists (select 1 from public.bairros where ativo) into v_tem_bairros;

    if v_tem_bairros then
      v_taxa := null;
      select taxa into v_taxa from public.bairros
      where ativo and lower(nome) = lower(v_bairro);

      if v_taxa is null then
        if v_cfg.taxa_padrao is null then
          raise exception 'Ainda não entregamos no bairro %.', v_bairro;
        end if;
        v_taxa := v_cfg.taxa_padrao;
      end if;
    else
      v_taxa := coalesce(v_cfg.taxa_padrao, 0);
    end if;

    v_endereco := jsonb_build_object(
      'rua', left(trim(p_endereco ->> 'rua'), 120),
      'numero', left(trim(p_endereco ->> 'numero'), 20),
      'complemento', left(trim(coalesce(p_endereco ->> 'complemento', '')), 80),
      'bairro', left(v_bairro, 80),
      'cidade', left(trim(coalesce(p_endereco ->> 'cidade', '')), 80),
      'referencia', left(trim(coalesce(p_endereco ->> 'referencia', '')), 120)
    );
  end if;

  -- cupom de desconto: conferido aqui no banco (o site só mostra uma prévia)
  if nullif(trim(coalesce(p_cupom, '')), '') is not null then
    select * into v_cupom from public.cupons where codigo = upper(trim(p_cupom)) for update;
    v_motivo := public.cupom_motivo_invalido(v_cupom, v_uid, v_subtotal, p_tipo);
    if v_motivo is not null then
      raise exception '%', v_motivo;
    end if;
    v_desconto := public.cupom_calcula_desconto(v_cupom, v_subtotal, v_taxa);
  end if;

  -- indique e ganhe: desconto no 1º pedido de quem foi indicado (não junta com cupom)
  select * into v_ind from public.indicacoes where indicado_id = v_uid and status = 'pendente';
  if found then
    select * into v_icfg from public.indicacao_config where id = 1;
    if coalesce(v_icfg.ativo, false) and v_icfg.desconto_percentual is not null
       and not exists (select 1 from public.pedidos where usuario_id = v_uid and status <> 'cancelado') then
      if v_cupom.id is not null then
        raise exception 'Seu desconto de indicação já vale neste pedido e não junta com cupom. Remova o cupom para continuar.';
      end if;
      v_desc_ind := round(v_subtotal * v_icfg.desconto_percentual / 100, 2);
      if v_icfg.desconto_maximo is not null then
        v_desc_ind := least(v_desc_ind, v_icfg.desconto_maximo);
      end if;
    else
      v_ind := null;
    end if;
  end if;

  -- pontos de fidelidade: troca blocos inteiros de pontos por desconto nos produtos
  if coalesce(p_usar_pontos, false) then
    select * into v_fid from public.fidelidade_config where id = 1;
    if not coalesce(v_fid.ativo, false) then
      raise exception 'O programa de pontos não está ativo agora.';
    end if;
    -- trava o cliente: dois pedidos ao mesmo tempo não usam os mesmos pontos
    perform 1 from public.perfis where id = v_uid for update;
    v_saldo := public.fidelidade_saldo(v_uid);
    v_blocos := floor(v_saldo / v_fid.pontos_para_resgate);
    -- não passa do valor dos produtos que sobrou depois do cupom
    v_blocos := least(v_blocos, floor(greatest(0, v_subtotal - v_desc_ind - case when v_cupom.tipo = 'frete_gratis' then 0 else v_desconto end) / v_fid.valor_resgate));
    if v_blocos < 1 then
      raise exception 'Você ainda não tem pontos suficientes para trocar por desconto.';
    end if;
    v_pontos_usados := v_blocos * v_fid.pontos_para_resgate;
    v_desconto_pontos := v_blocos * v_fid.valor_resgate;
  end if;

  v_total := greatest(0, v_subtotal + v_taxa - v_desconto - v_desconto_pontos - v_desc_ind) + v_gorjeta;

  if p_pagamento = 'dinheiro' and p_troco_para is not null and p_troco_para < v_total then
    raise exception 'O valor para troco precisa ser maior que o total do pedido.';
  end if;

  select email into v_email from auth.users where id = v_uid;

  begin
    -- estoque: baixa os produtos com controle de estoque. Fica dentro deste bloco para que,
    -- se for um pedido repetido (mesma chave), a baixa seja desfeita junto.
    -- O FOR UPDATE trava a linha do produto: dois clientes não levam a mesma última unidade.
    for v_est in
      select (l ->> 'produto_id')::bigint as produto_id, sum((l ->> 'quantidade')::int)::int as qtd
      from jsonb_array_elements(v_linhas) l
      group by 1
    loop
      select id, nome, estoque into v_est_id, v_est_nome, v_est_saldo
        from public.produtos
       where id = v_est.produto_id and controla_estoque
         for update;
      if found then
        if v_est_saldo < v_est.qtd then
          if v_est_saldo <= 0 then
            raise exception '% esgotou. Remova do carrinho para continuar.', v_est_nome;
          end if;
          raise exception 'Só temos % de % no momento. Ajuste a quantidade no carrinho.', v_est_saldo, v_est_nome;
        end if;
        update public.produtos set estoque = estoque - v_est.qtd where id = v_est_id
        returning estoque into v_est_saldo;
        v_baixas := v_baixas || jsonb_build_object('produto_id', v_est_id, 'qtd', v_est.qtd, 'saldo', v_est_saldo);
      end if;
    end loop;

    insert into public.pedidos (
      usuario_id, cliente_nome, cliente_telefone, cliente_email, tipo, endereco,
      pagamento, troco_para, observacoes, subtotal, taxa_entrega, total, status, chave_idempotencia,
      cupom_id, cupom_codigo, desconto, pontos_usados, desconto_pontos, estoque_baixado,
      agendado_para, gorjeta, indicacao_id, desconto_indicacao
    ) values (
      v_uid, left(trim(p_nome), 120), left(trim(p_telefone), 30), v_email, p_tipo, v_endereco,
      p_pagamento, case when p_pagamento = 'dinheiro' then p_troco_para end,
      left(coalesce(p_observacoes, ''), 500), v_subtotal, v_taxa, v_total, 'aguardando_confirmacao', p_chave,
      v_cupom.id, v_cupom.codigo, v_desconto, v_pontos_usados, v_desconto_pontos, jsonb_array_length(v_baixas) > 0,
      p_agendar_para, v_gorjeta, v_ind.id, v_desc_ind
    ) returning * into v_pedido;
  exception when unique_violation then
    -- duas tentativas ao mesmo tempo com a mesma chave: devolve a que entrou primeiro
    select * into v_pedido from public.pedidos where usuario_id = v_uid and chave_idempotencia = p_chave;
    return json_build_object('id', v_pedido.id, 'codigo', v_pedido.codigo, 'total', v_pedido.total, 'repetido', true);
  end;

  insert into public.pedido_itens (
    pedido_id, produto_id, nome, tamanho, quantidade, preco_unitario, adicionais, removidos, observacao, total
  )
  select v_pedido.id,
         (l ->> 'produto_id')::bigint,
         l ->> 'nome',
         l ->> 'tamanho',
         (l ->> 'quantidade')::int,
         (l ->> 'preco_unitario')::numeric,
         l -> 'adicionais',
         array(select jsonb_array_elements_text(l -> 'removidos')),
         l ->> 'observacao',
         (l ->> 'total')::numeric
  from jsonb_array_elements(v_linhas) l;

  insert into public.pedido_eventos (pedido_id, status, autor_id, autor_papel)
  values (v_pedido.id, 'aguardando_confirmacao', v_uid, 'cliente');

  insert into public.estoque_movimentos (produto_id, quantidade, tipo, pedido_id, usuario_id, motivo, saldo)
  select (b ->> 'produto_id')::bigint, -(b ->> 'qtd')::int, 'pedido', v_pedido.id, v_uid,
         'Pedido #' || v_pedido.codigo, (b ->> 'saldo')::int
  from jsonb_array_elements(v_baixas) b;

  if v_pontos_usados > 0 then
    insert into public.fidelidade_movimentos (usuario_id, pedido_id, pontos, tipo, descricao)
    values (v_uid, v_pedido.id, -v_pontos_usados, 'resgate', 'Desconto no pedido #' || v_pedido.codigo);
  end if;

  update public.perfis
     set nome = case when nome = '' then left(trim(p_nome), 120) else nome end,
         telefone = case when telefone = '' then left(trim(p_telefone), 30) else telefone end
   where id = v_uid;

  return json_build_object('id', v_pedido.id, 'codigo', v_pedido.codigo, 'total', v_pedido.total,
                           'desconto', v_pedido.desconto, 'desconto_pontos', v_pedido.desconto_pontos,
                           'desconto_indicacao', v_pedido.desconto_indicacao, 'gorjeta', v_pedido.gorjeta,
                           'agendado_para', v_pedido.agendado_para);
end;
$function$
;
revoke all on function public.criar_pedido(jsonb,text,jsonb,text,numeric,text,text,text,uuid,text,boolean,timestamp with time zone,numeric) from public, anon, authenticated;
grant execute on function public.criar_pedido(jsonb,text,jsonb,text,numeric,text,text,text,uuid,text,boolean,timestamp with time zone,numeric) to authenticated;

CREATE OR REPLACE FUNCTION public.cupom_calcula_desconto(c cupons, p_subtotal numeric, p_taxa numeric)
 RETURNS numeric
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case c.tipo
    when 'percentual' then least(p_subtotal, coalesce(c.desconto_maximo, p_subtotal), round(p_subtotal * c.valor / 100, 2))
    when 'frete_gratis' then coalesce(p_taxa, 0)
    else 0
  end;
$function$
;
revoke all on function public.cupom_calcula_desconto(cupons,numeric,numeric) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.cupom_motivo_invalido(c cupons, p_usuario uuid, p_subtotal numeric, p_tipo text)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if c.id is null then
    return 'Cupom não encontrado. Confira o código.';
  end if;
  if not c.ativo then
    return 'Este cupom não está mais ativo.';
  end if;
  if c.inicio is not null and c.inicio > now() then
    return 'Este cupom ainda não começou a valer.';
  end if;
  if c.fim is not null and c.fim <= now() then
    return 'Este cupom expirou.';
  end if;
  if c.tipo = 'frete_gratis' and coalesce(p_tipo, '') <> 'entrega' then
    return 'Este cupom é de entrega grátis: escolha entrega para usar.';
  end if;
  if p_subtotal < c.pedido_minimo then
    return 'Este cupom vale para pedidos a partir de R$ ' || replace(to_char(c.pedido_minimo, 'FM999990.00'), '.', ',') || '.';
  end if;
  if c.so_primeiro_pedido and exists (
    select 1 from public.pedidos where usuario_id = p_usuario and status <> 'cancelado'
  ) then
    return 'Este cupom é só para o primeiro pedido.';
  end if;
  if c.limite_total is not null and public.cupom_usos(c.id) >= c.limite_total then
    return 'Este cupom esgotou.';
  end if;
  if c.limite_por_cliente is not null and public.cupom_usos(c.id, p_usuario) >= c.limite_por_cliente then
    return 'Você já usou este cupom.';
  end if;
  return null;
end;
$function$
;
revoke all on function public.cupom_motivo_invalido(cupons,uuid,numeric,text) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.cupom_usos(p_cupom bigint, p_usuario uuid DEFAULT NULL::uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select count(*)::int from public.pedidos
  where cupom_id = p_cupom and status <> 'cancelado'
    and (p_usuario is null or usuario_id = p_usuario);
$function$
;
revoke all on function public.cupom_usos(bigint,uuid) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.eh_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1 from public.perfis
    where id = auth.uid() and papel = 'admin' and ativo
  );
$function$
;
revoke all on function public.eh_admin() from public, anon, authenticated;
grant execute on function public.eh_admin() to anon, authenticated;

CREATE OR REPLACE FUNCTION public.entregador_confirmar(p_pedido bigint, p_codigo text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_ped public.pedidos;
  v_codigo text := regexp_replace(coalesce(p_codigo, ''), '\D', '', 'g');
begin
  perform public.exige_entregador();

  select * into v_ped from public.pedidos where id = p_pedido for update;
  if not found or v_ped.entregador_id is distinct from auth.uid() then
    raise exception 'Esta entrega não está com você.';
  end if;
  if v_ped.status <> 'saiu_entrega' then
    raise exception 'Marque "Saí para entrega" antes de confirmar.';
  end if;
  if v_ped.tentativas_codigo >= 5 then
    raise exception 'Muitos códigos errados. Peça para a loja confirmar esta entrega.';
  end if;

  if v_ped.codigo_entrega is null or v_codigo <> v_ped.codigo_entrega then
    update public.pedidos set tentativas_codigo = tentativas_codigo + 1 where id = p_pedido;
    return json_build_object('ok', false, 'restantes', greatest(0, 4 - v_ped.tentativas_codigo));
  end if;

  update public.pedidos set status = 'entregue' where id = p_pedido;
  return json_build_object('ok', true, 'id', p_pedido, 'status', 'entregue');
end;
$function$
;
revoke all on function public.entregador_confirmar(bigint,text) from public, anon, authenticated;
grant execute on function public.entregador_confirmar(bigint,text) to authenticated;

CREATE OR REPLACE FUNCTION public.entregador_devolver(p_pedido bigint)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform public.exige_entregador();

  update public.pedidos
     set entregador_id = null, entregador_pegou_em = null
   where id = p_pedido and entregador_id = auth.uid() and status = 'aguardando_entregador';

  if not found then
    raise exception 'Só dá para devolver uma entrega sua que ainda não saiu.';
  end if;

  return json_build_object('id', p_pedido);
end;
$function$
;
revoke all on function public.entregador_devolver(bigint) from public, anon, authenticated;
grant execute on function public.entregador_devolver(bigint) to authenticated;

CREATE OR REPLACE FUNCTION public.entregador_do_pedido(p_pedido bigint)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_ped public.pedidos;
begin
  select * into v_ped from public.pedidos where id = p_pedido;
  if not found or (v_ped.usuario_id is distinct from auth.uid() and not public.eh_admin()) then
    raise exception 'Pedido não encontrado.';
  end if;
  if v_ped.entregador_id is null then
    return null;
  end if;
  -- primeiro nome, foto, sobre, cursos, veículo e nº de entregas; nunca telefone ou e-mail
  return public.entregador_perfil_json(v_ped.entregador_id, false);
end;
$function$
;
revoke all on function public.entregador_do_pedido(bigint) from public, anon, authenticated;
grant execute on function public.entregador_do_pedido(bigint) to authenticated;

CREATE OR REPLACE FUNCTION public.entregador_enviar_local(p_pedido bigint, p_lat double precision, p_lng double precision, p_precisao real DEFAULT NULL::real)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if coalesce(public.meu_papel(), '') <> 'entregador' then
    raise exception 'Acesso restrito aos entregadores.';
  end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'Localização inválida.';
  end if;
  if not exists (select 1 from public.pedidos where id = p_pedido and entregador_id = auth.uid() and status = 'saiu_entrega') then
    raise exception 'Só dá para compartilhar a localização de uma entrega sua que está a caminho.';
  end if;
  insert into public.entrega_localizacao (pedido_id, entregador_id, lat, lng, precisao, atualizado_em)
  values (p_pedido, auth.uid(), p_lat, p_lng, p_precisao, now())
  on conflict (pedido_id) do update
    set lat = excluded.lat, lng = excluded.lng, precisao = excluded.precisao, atualizado_em = now(),
        entregador_id = excluded.entregador_id;
  return json_build_object('ok', true);
end;
$function$
;
revoke all on function public.entregador_enviar_local(bigint,double precision,double precision,real) from public, anon, authenticated;
grant execute on function public.entregador_enviar_local(bigint,double precision,double precision,real) to authenticated;

CREATE OR REPLACE FUNCTION public.entregador_painel()
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_eu uuid := auth.uid();
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  perform public.exige_entregador();

  return json_build_object(
    'perfil', public.entregador_perfil_json(v_eu, true),
    -- disponíveis: sem dados pessoais (só bairro e como vai ser pago)
    'disponiveis', coalesce((
      select json_agg(json_build_object(
        'id', p.id,
        'codigo', p.codigo,
        'bairro', coalesce(p.endereco ->> 'bairro', ''),
        'pagamento', p.pagamento,
        'gorjeta', p.gorjeta,
        'agendado_para', p.agendado_para,
        'itens', (select coalesce(sum(i.quantidade), 0) from public.pedido_itens i where i.pedido_id = p.id),
        'pronto_em', p.atualizado_em
      ) order by p.atualizado_em)
      from public.pedidos p
      where p.status = 'aguardando_entregador' and p.entregador_id is null
    ), '[]'::json),
    -- minhas: o necessário para entregar (sem preços dos itens, sem e-mail)
    'minhas', coalesce((
      select json_agg(json_build_object(
        'id', p.id,
        'codigo', p.codigo,
        'status', p.status,
        'cliente', split_part(trim(p.cliente_nome), ' ', 1),
        'telefone', p.cliente_telefone,
        'endereco', p.endereco,
        'pagamento', p.pagamento,
        'total', p.total,
        'troco_para', p.troco_para,
        'gorjeta', p.gorjeta,
        'agendado_para', p.agendado_para,
        'observacoes', p.observacoes,
        'bloqueado', p.tentativas_codigo >= 5,
        'pegou_em', p.entregador_pegou_em,
        'itens', coalesce((
          select json_agg(json_build_object('quantidade', i.quantidade, 'nome', i.nome, 'tamanho', i.tamanho) order by i.id)
          from public.pedido_itens i where i.pedido_id = p.id
        ), '[]'::json)
      ) order by p.entregador_pegou_em)
      from public.pedidos p
      where p.entregador_id = v_eu and p.status in ('aguardando_entregador', 'saiu_entrega')
    ), '[]'::json),
    -- feitas hoje: sem dados do cliente
    'hoje', coalesce((
      select json_agg(json_build_object(
        'codigo', p.codigo,
        'bairro', coalesce(p.endereco ->> 'bairro', ''),
        'status', p.status,
        'gorjeta', case when p.status = 'entregue' then p.gorjeta else 0 end,
        'quando', p.atualizado_em
      ) order by p.atualizado_em desc)
      from public.pedidos p
      where p.entregador_id = v_eu and p.status in ('entregue', 'cancelado')
        and (p.atualizado_em at time zone 'America/Sao_Paulo')::date = v_hoje
    ), '[]'::json)
  );
end;
$function$
;
revoke all on function public.entregador_painel() from public, anon, authenticated;
grant execute on function public.entregador_painel() to authenticated;

CREATE OR REPLACE FUNCTION public.entregador_parar_local(p_pedido bigint)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  delete from public.entrega_localizacao where pedido_id = p_pedido and entregador_id = auth.uid();
  return json_build_object('ok', true);
end;
$function$
;
revoke all on function public.entregador_parar_local(bigint) from public, anon, authenticated;
grant execute on function public.entregador_parar_local(bigint) to authenticated;

CREATE OR REPLACE FUNCTION public.entregador_pegar(p_pedido bigint)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform public.exige_entregador();

  update public.pedidos
     set entregador_id = auth.uid(), entregador_pegou_em = now()
   where id = p_pedido and status = 'aguardando_entregador' and entregador_id is null;

  if not found then
    raise exception 'Esta entrega já foi pega por outro entregador ou não está mais disponível.';
  end if;

  return json_build_object('id', p_pedido);
end;
$function$
;
revoke all on function public.entregador_pegar(bigint) from public, anon, authenticated;
grant execute on function public.entregador_pegar(bigint) to authenticated;

CREATE OR REPLACE FUNCTION public.entregador_perfil_json(p_usuario uuid, p_completo boolean)
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select json_build_object(
    'nome', case when p_completo then u.nome else split_part(trim(u.nome), ' ', 1) end,
    'foto_url', coalesce(e.foto_url, ''),
    'sobre', coalesce(e.sobre, ''),
    'veiculo_tipo', coalesce(e.veiculo_tipo, ''),
    'veiculo_cor', coalesce(e.veiculo_cor, ''),
    'veiculo_placa', case when p_completo or coalesce(e.mostrar_placa, false) then coalesce(e.veiculo_placa, '') else '' end,
    'mostrar_placa', coalesce(e.mostrar_placa, false),
    'desde', coalesce(u.papel_atualizado_em, u.criado_em),
    'entregas', (select count(*) from public.pedidos p where p.entregador_id = p_usuario and p.status = 'entregue'),
    'nota_media', (select round(avg(a.nota_entregador), 1) from public.avaliacoes a where a.entregador_id = p_usuario and a.nota_entregador is not null),
    'avaliacoes', (select count(*) from public.avaliacoes a where a.entregador_id = p_usuario and a.nota_entregador is not null),
    'cursos', coalesce((
      select json_agg(json_build_object('id', c.id, 'nome', c.nome, 'instituicao', c.instituicao, 'concluido_em', c.concluido_em)
                      order by c.concluido_em desc nulls last, c.id desc)
      from public.entregador_cursos c where c.usuario_id = p_usuario
    ), '[]'::json)
  )
  from public.perfis u
  left join public.entregador_perfis e on e.usuario_id = u.id
  where u.id = p_usuario;
$function$
;
revoke all on function public.entregador_perfil_json(uuid,boolean) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.entregador_sair(p_pedido bigint)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform public.exige_entregador();

  update public.pedidos
     set status = 'saiu_entrega'
   where id = p_pedido and entregador_id = auth.uid() and status = 'aguardando_entregador';

  if not found then
    raise exception 'Esta entrega não está com você ou já saiu.';
  end if;

  return json_build_object('id', p_pedido, 'status', 'saiu_entrega');
end;
$function$
;
revoke all on function public.entregador_sair(bigint) from public, anon, authenticated;
grant execute on function public.entregador_sair(bigint) to authenticated;

CREATE OR REPLACE FUNCTION public.entregador_salvar_perfil(p_foto_url text, p_sobre text, p_veiculo_tipo text, p_veiculo_cor text, p_veiculo_placa text, p_mostrar_placa boolean)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_eu uuid := auth.uid();
  v_foto text := trim(coalesce(p_foto_url, ''));
begin
  perform public.exige_entregador();

  -- a foto só pode ser um arquivo enviado pelo próprio entregador ao Storage do projeto
  if v_foto <> '' and v_foto !~ ('^https://[a-z0-9.-]+/storage/v1/object/public/midia/entregadores/' || v_eu::text || '/[A-Za-z0-9._-]+$') then
    raise exception 'Foto inválida. Envie a foto pelo botão do perfil.';
  end if;
  if coalesce(p_veiculo_tipo, '') not in ('', 'moto', 'bicicleta', 'carro') then
    raise exception 'Tipo de veículo inválido.';
  end if;

  insert into public.entregador_perfis (usuario_id, foto_url, sobre, veiculo_tipo, veiculo_cor, veiculo_placa, mostrar_placa, atualizado_em)
  values (v_eu, v_foto, left(trim(coalesce(p_sobre, '')), 400), coalesce(p_veiculo_tipo, ''),
          left(trim(coalesce(p_veiculo_cor, '')), 30), upper(left(regexp_replace(coalesce(p_veiculo_placa, ''), '[^A-Za-z0-9-]', '', 'g'), 10)),
          coalesce(p_mostrar_placa, false), now())
  on conflict (usuario_id) do update set
    foto_url = excluded.foto_url, sobre = excluded.sobre, veiculo_tipo = excluded.veiculo_tipo,
    veiculo_cor = excluded.veiculo_cor, veiculo_placa = excluded.veiculo_placa,
    mostrar_placa = excluded.mostrar_placa, atualizado_em = now();

  return public.entregador_perfil_json(v_eu, true);
end;
$function$
;
revoke all on function public.entregador_salvar_perfil(text,text,text,text,text,boolean) from public, anon, authenticated;
grant execute on function public.entregador_salvar_perfil(text,text,text,text,text,boolean) to authenticated;

CREATE OR REPLACE FUNCTION public.entregador_tem_entrega_ativa(p_usuario uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1 from public.pedidos
    where entregador_id = p_usuario and status in ('aguardando_entregador', 'saiu_entrega')
  );
$function$
;
revoke all on function public.entregador_tem_entrega_ativa(uuid) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.estoque_ao_cancelar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v record;
  v_saldo int;
begin
  if new.status = 'cancelado' and old.status <> 'cancelado' and new.estoque_baixado then
    for v in
      select m.produto_id, -m.quantidade as qtd
      from public.estoque_movimentos m
      where m.pedido_id = new.id and m.tipo = 'pedido'
        and not exists (select 1 from public.estoque_movimentos d
                        where d.pedido_id = new.id and d.produto_id = m.produto_id and d.tipo = 'cancelamento')
    loop
      update public.produtos set estoque = coalesce(estoque, 0) + v.qtd
       where id = v.produto_id and controla_estoque
      returning estoque into v_saldo;
      if found then
        insert into public.estoque_movimentos (produto_id, quantidade, tipo, pedido_id, usuario_id, motivo, saldo)
        values (v.produto_id, v.qtd, 'cancelamento', new.id, auth.uid(), 'Pedido #' || new.codigo || ' cancelado', v_saldo)
        on conflict do nothing;
      end if;
    end loop;
  end if;
  return new;
end;
$function$
;
revoke all on function public.estoque_ao_cancelar() from public, anon, authenticated;
grant execute on function public.estoque_ao_cancelar() to public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.exige_entregador()
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if coalesce(public.meu_papel(), '') <> 'entregador' then
    raise exception 'Acesso restrito aos entregadores.';
  end if;
end;
$function$
;
revoke all on function public.exige_entregador() from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.fidelidade_ao_mudar_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_cfg public.fidelidade_config;
  v_pontos int;
begin
  if new.status = old.status then
    return new;
  end if;

  if new.status = 'entregue' then
    select * into v_cfg from public.fidelidade_config where id = 1;
    if coalesce(v_cfg.ativo, false) then
      -- pontos sobre o valor pago nos produtos (sem taxa de entrega e sem gorjeta)
      v_pontos := floor(greatest(0, new.subtotal - new.desconto - new.desconto_pontos - new.desconto_indicacao) * v_cfg.pontos_por_real);
      if v_pontos > 0 then
        insert into public.fidelidade_movimentos (usuario_id, pedido_id, pontos, tipo, descricao)
        values (new.usuario_id, new.id, v_pontos, 'ganho', 'Pedido #' || new.codigo || ' entregue')
        on conflict do nothing;
      end if;
    end if;
  elsif new.status = 'cancelado' and new.pontos_usados > 0 then
    insert into public.fidelidade_movimentos (usuario_id, pedido_id, pontos, tipo, descricao)
    values (new.usuario_id, new.id, new.pontos_usados, 'estorno', 'Pedido #' || new.codigo || ' cancelado: pontos devolvidos')
    on conflict do nothing;
  end if;
  return new;
end;
$function$
;
revoke all on function public.fidelidade_ao_mudar_status() from public, anon, authenticated;
grant execute on function public.fidelidade_ao_mudar_status() to public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.fidelidade_saldo(p_usuario uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(sum(pontos), 0)::int from public.fidelidade_movimentos where usuario_id = p_usuario;
$function$
;
revoke all on function public.fidelidade_saldo(uuid) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.gera_codigo_entrega()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
begin
  if new.tipo = 'entrega' and new.codigo_entrega is null then
    new.codigo_entrega := lpad((floor(random() * 10000))::int::text, 4, '0');
  end if;
  return new;
end;
$function$
;
revoke all on function public.gera_codigo_entrega() from public, anon, authenticated;
grant execute on function public.gera_codigo_entrega() to public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.hora_br(p_ts timestamp with time zone)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select to_char(p_ts at time zone 'America/Sao_Paulo', 'DD/MM "às" HH24:MI');
$function$
;
revoke all on function public.hora_br(timestamp with time zone) from public, anon, authenticated;
grant execute on function public.hora_br(timestamp with time zone) to public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.indicacao_ao_mudar_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_ind public.indicacoes;
  v_pontos int;
begin
  if new.status = old.status or new.status <> 'entregue' or new.indicacao_id is null then
    return new;
  end if;
  select pontos_indicador into v_pontos from public.indicacao_config where id = 1;
  update public.indicacoes
     set status = 'concluida', pedido_id = new.id, pontos = coalesce(v_pontos, 0), concluida_em = now()
   where id = new.indicacao_id and status = 'pendente'
  returning * into v_ind;
  if v_ind.id is not null and coalesce(v_pontos, 0) > 0 then
    insert into public.fidelidade_movimentos (usuario_id, pedido_id, pontos, tipo, descricao)
    values (v_ind.indicador_id, new.id, v_pontos, 'indicacao',
            'Indicação: 1º pedido de ' || split_part(trim(new.cliente_nome), ' ', 1) || ' entregue')
    on conflict do nothing;
  end if;
  return new;
end;
$function$
;
revoke all on function public.indicacao_ao_mudar_status() from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.lembrar_agendados()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_ped public.pedidos;
  n int := 0;
begin
  for v_ped in
    select * from public.pedidos
    where agendado_para is not null and not lembrete_agendado
      and status not in ('entregue', 'cancelado')
      and agendado_para <= now() + interval '30 minutes'
    for update skip locked
  loop
    update public.pedidos set lembrete_agendado = true where id = v_ped.id;
    perform public.notificar_papeis(array['admin', 'cozinha'], 'lembrete',
      'Pedido agendado #' || v_ped.codigo || ' em breve',
      'Marcado para ' || public.hora_br(v_ped.agendado_para), '#cozinha', v_ped.id);
    n := n + 1;
  end loop;
  -- limpeza: avisos lidos com mais de 30 dias
  delete from public.notificacoes where lida and criada_em < now() - interval '30 days';
  return n;
end;
$function$
;
revoke all on function public.lembrar_agendados() from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.localizacao_do_pedido(p_pedido bigint)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_ped public.pedidos;
  v_loc public.entrega_localizacao;
begin
  select * into v_ped from public.pedidos where id = p_pedido;
  if v_ped.id is null or not (v_ped.usuario_id = auth.uid() or public.eh_admin()) then
    raise exception 'Pedido não encontrado.';
  end if;
  if v_ped.status <> 'saiu_entrega' then
    return null;
  end if;
  select * into v_loc from public.entrega_localizacao
   where pedido_id = p_pedido and entregador_id = v_ped.entregador_id
     and atualizado_em > now() - interval '15 minutes';
  if v_loc.pedido_id is null then
    return null;
  end if;
  return json_build_object('lat', v_loc.lat, 'lng', v_loc.lng, 'precisao', v_loc.precisao, 'atualizado_em', v_loc.atualizado_em);
end;
$function$
;
revoke all on function public.localizacao_do_pedido(bigint) from public, anon, authenticated;
grant execute on function public.localizacao_do_pedido(bigint) to authenticated;

CREATE OR REPLACE FUNCTION public.loja_aberta_em(p_quando timestamp without time zone)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_array_length(c.horarios) = 0 or exists (
    select 1 from jsonb_array_elements(c.horarios) h
    where (
      (h ->> 'abre')::time <= (h ->> 'fecha')::time
      and (h ->> 'dia')::int = extract(dow from p_quando)::int
      and p_quando::time between (h ->> 'abre')::time and (h ->> 'fecha')::time
    ) or (
      (h ->> 'abre')::time > (h ->> 'fecha')::time
      and (
        ((h ->> 'dia')::int = extract(dow from p_quando)::int and p_quando::time >= (h ->> 'abre')::time)
        or ((h ->> 'dia')::int = (extract(dow from p_quando)::int + 6) % 7 and p_quando::time <= (h ->> 'fecha')::time)
      )
    )
  )
  from public.configuracoes c where c.id = 1;
$function$
;
revoke all on function public.loja_aberta_em(timestamp without time zone) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.mais_pedidos(p_limite integer DEFAULT 8)
 RETURNS TABLE(produto_id bigint, vendidos bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
  select
    i.produto_id,
    sum(i.quantidade)::bigint as vendidos

  from public.pedido_itens i

  join public.pedidos p
    on p.id = i.pedido_id

  join public.produtos pr
    on pr.id = i.produto_id
    and pr.ativo

  where p.status <> 'cancelado'
    and p.criado_em > now() - interval '60 days'

  group by i.produto_id

  order by vendidos desc

  limit least(
    greatest(coalesce(p_limite, 8), 1),
    24
  );
$function$
;
revoke all on function public.mais_pedidos(integer) from public, anon, authenticated;
grant execute on function public.mais_pedidos(integer) to anon, authenticated;

CREATE OR REPLACE FUNCTION public.marcar_notificacoes_lidas(p_ids bigint[] DEFAULT NULL::bigint[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  n int;
begin
  if auth.uid() is null then
    raise exception 'Entre na sua conta.';
  end if;
  update public.notificacoes set lida = true
   where usuario_id = auth.uid() and not lida and (p_ids is null or id = any (p_ids));
  get diagnostics n = row_count;
  return n;
end;
$function$
;
revoke all on function public.marcar_notificacoes_lidas(bigint[]) from public, anon, authenticated;
grant execute on function public.marcar_notificacoes_lidas(bigint[]) to authenticated;

CREATE OR REPLACE FUNCTION public.meu_codigo_indicacao()
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_eu uuid := auth.uid();
  v_cod text;
  v_letras text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  i int;
begin
  if v_eu is null then
    raise exception 'Entre na sua conta.';
  end if;
  select codigo_indicacao into v_cod from public.perfis where id = v_eu for update;
  if v_cod is not null then
    return v_cod;
  end if;
  loop
    v_cod := 'PNC';
    for i in 1..5 loop
      v_cod := v_cod || substr(v_letras, 1 + floor(random() * length(v_letras))::int, 1);
    end loop;
    exit when not exists (select 1 from public.perfis where codigo_indicacao = v_cod)
          and not exists (select 1 from public.cupons where codigo = v_cod);
  end loop;
  update public.perfis set codigo_indicacao = v_cod where id = v_eu;
  return v_cod;
end;
$function$
;
revoke all on function public.meu_codigo_indicacao() from public, anon, authenticated;
grant execute on function public.meu_codigo_indicacao() to authenticated;

CREATE OR REPLACE FUNCTION public.meu_papel()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select papel from public.perfis where id = auth.uid() and ativo;
$function$
;
revoke all on function public.meu_papel() from public, anon, authenticated;
grant execute on function public.meu_papel() to authenticated;

CREATE OR REPLACE FUNCTION public.meus_pontos()
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_cfg public.fidelidade_config;
begin
  if auth.uid() is null then
    raise exception 'Entre na sua conta.';
  end if;
  select * into v_cfg from public.fidelidade_config where id = 1;
  return json_build_object(
    'ativo', coalesce(v_cfg.ativo, false),
    'pontos_por_real', v_cfg.pontos_por_real,
    'pontos_para_resgate', v_cfg.pontos_para_resgate,
    'valor_resgate', v_cfg.valor_resgate,
    'saldo', public.fidelidade_saldo(auth.uid()),
    'extrato', coalesce((
      select json_agg(json_build_object('pontos', m.pontos, 'tipo', m.tipo, 'descricao', m.descricao, 'criado_em', m.criado_em) order by m.criado_em desc)
      from (select * from public.fidelidade_movimentos where usuario_id = auth.uid() order by criado_em desc limit 30) m
    ), '[]'::json)
  );
end;
$function$
;
revoke all on function public.meus_pontos() from public, anon, authenticated;
grant execute on function public.meus_pontos() to authenticated;

CREATE OR REPLACE FUNCTION public.minha_indicacao()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_eu uuid := auth.uid();
  v_cfg public.indicacao_config;
  v_rec public.indicacoes;
  v_primeiro boolean;
begin
  if v_eu is null then
    raise exception 'Entre na sua conta.';
  end if;
  select * into v_cfg from public.indicacao_config where id = 1;
  select * into v_rec from public.indicacoes where indicado_id = v_eu;
  v_primeiro := not exists (select 1 from public.pedidos where usuario_id = v_eu and status <> 'cancelado');
  return json_build_object(
    'ativo', coalesce(v_cfg.ativo, false),
    'desconto_percentual', v_cfg.desconto_percentual,
    'desconto_maximo', v_cfg.desconto_maximo,
    'pontos_indicador', v_cfg.pontos_indicador,
    'codigo', case when coalesce(v_cfg.ativo, false) then public.meu_codigo_indicacao() else (select codigo_indicacao from public.perfis where id = v_eu) end,
    'indicados', (select count(*) from public.indicacoes where indicador_id = v_eu),
    'concluidas', (select count(*) from public.indicacoes where indicador_id = v_eu and status = 'concluida'),
    'pontos_ganhos', (select coalesce(sum(pontos), 0) from public.indicacoes where indicador_id = v_eu and status = 'concluida'),
    -- código que esta pessoa recebeu de alguém
    'recebida', case when v_rec.id is null then null else json_build_object('codigo', v_rec.codigo, 'status', v_rec.status) end,
    -- o desconto vale no próximo pedido?
    'desconto_no_proximo', coalesce(v_cfg.ativo, false) and v_cfg.desconto_percentual is not null
                           and v_rec.id is not null and v_rec.status = 'pendente' and v_primeiro,
    'pode_usar_codigo', v_rec.id is null and v_primeiro
  );
end;
$function$
;
revoke all on function public.minha_indicacao() from public, anon, authenticated;
grant execute on function public.minha_indicacao() to authenticated;

CREATE OR REPLACE FUNCTION public.minhas_notificacoes(p_limite integer DEFAULT 30)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then
    raise exception 'Entre na sua conta.';
  end if;
  return json_build_object(
    'nao_lidas', (select count(*) from public.notificacoes where usuario_id = auth.uid() and not lida),
    'lista', coalesce((
      select json_agg(x) from (
        select id, tipo, titulo, corpo, link, lida, criada_em
        from public.notificacoes where usuario_id = auth.uid()
        order by criada_em desc limit greatest(1, least(coalesce(p_limite, 30), 100))
      ) x
    ), '[]'::json)
  );
end;
$function$
;
revoke all on function public.minhas_notificacoes(integer) from public, anon, authenticated;
grant execute on function public.minhas_notificacoes(integer) to authenticated;

CREATE OR REPLACE FUNCTION public.mudar_status_pedido(p_pedido bigint, p_status text, p_motivo text DEFAULT ''::text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_papel text := public.meu_papel();
  v_ped public.pedidos;
  v_pix boolean;
  v_permitidos text[];
  v_pode boolean := false;
  v_motivo text := left(trim(coalesce(p_motivo, '')), 300);
begin
  if v_papel is null then
    raise exception 'Entre na sua conta para continuar.';
  end if;

  select * into v_ped from public.pedidos where id = p_pedido for update;
  if not found then
    raise exception 'Pedido não encontrado.';
  end if;

  if v_ped.status in ('entregue', 'cancelado') then
    raise exception 'Este pedido já foi finalizado.';
  end if;

  v_pix := v_ped.pagamento = 'pix';

  -- próximos status possíveis a partir do atual
  v_permitidos := case v_ped.status
    when 'aguardando_confirmacao' then
      case when v_pix then array['aguardando_pagamento', 'cancelado'] else array['confirmado', 'cancelado'] end
    when 'aguardando_pagamento' then array['pagamento_aprovado', 'cancelado']
    when 'pagamento_aprovado' then array['em_preparo', 'cancelado']
    when 'confirmado' then array['em_preparo', 'cancelado']
    when 'em_preparo' then array['pronto', 'cancelado']
    when 'pronto' then
      case when v_ped.tipo = 'entrega' then array['aguardando_entregador', 'cancelado'] else array['entregue', 'cancelado'] end
    when 'aguardando_entregador' then array['saiu_entrega', 'cancelado']
    when 'saiu_entrega' then array['entregue', 'cancelado']
    else array[]::text[]
  end;

  if p_status is null or not (p_status = any (v_permitidos)) then
    raise exception 'Não é possível mudar este pedido para essa etapa agora.';
  end if;

  -- quem pode fazer o quê
  if v_papel = 'admin' then
    v_pode := true;
  elsif v_papel = 'cozinha' then
    v_pode := (v_ped.status in ('confirmado', 'pagamento_aprovado') and p_status = 'em_preparo')
           or (v_ped.status = 'em_preparo' and p_status = 'pronto')
           or (v_ped.status = 'pronto' and v_ped.tipo = 'retirada' and p_status = 'entregue');
  elsif v_ped.usuario_id = auth.uid() then
    -- o próprio cliente só cancela antes de a loja aceitar o pedido / receber o pagamento
    v_pode := p_status = 'cancelado' and v_ped.status in ('aguardando_confirmacao', 'aguardando_pagamento');
  end if;

  if not v_pode then
    raise exception 'Você não tem permissão para fazer esta alteração no pedido.';
  end if;

  if p_status = 'cancelado' then
    update public.pedidos set status = 'cancelado',
           cancelado_motivo = case when v_motivo <> '' then v_motivo
                                   when v_ped.usuario_id = auth.uid() and v_papel <> 'admin' then 'Cancelado pelo cliente'
                                   else 'Cancelado pela hamburgueria' end
     where id = p_pedido;
  else
    update public.pedidos set status = p_status where id = p_pedido;
  end if;

  -- entrega pronta já fica aguardando entregador (as duas etapas ficam no histórico)
  if p_status = 'pronto' and v_ped.tipo = 'entrega' then
    update public.pedidos set status = 'aguardando_entregador' where id = p_pedido;
    p_status := 'aguardando_entregador';
  end if;

  return json_build_object('id', p_pedido, 'status', p_status);
end;
$function$
;
revoke all on function public.mudar_status_pedido(bigint,text,text) from public, anon, authenticated;
grant execute on function public.mudar_status_pedido(bigint,text,text) to authenticated;

CREATE OR REPLACE FUNCTION public.nome_publico(p_nome text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case
    when coalesce(trim(p_nome), '') = '' then 'Cliente'
    when position(' ' in trim(p_nome)) = 0 then initcap(trim(p_nome))
    else initcap(split_part(trim(p_nome), ' ', 1)) || ' ' || upper(left(regexp_replace(trim(p_nome), '^.*\s', ''), 1)) || '.'
  end;
$function$
;
revoke all on function public.nome_publico(text) from public, anon, authenticated;
grant execute on function public.nome_publico(text) to public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.notas_produtos()
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(json_agg(json_build_object('produto_id', x.produto_id, 'media', x.media, 'total', x.total)), '[]'::json)
  from (
    select ap.produto_id, round(avg(ap.nota), 1) as media, count(*) as total
    from public.avaliacao_produtos ap
    join public.avaliacoes a on a.id = ap.avaliacao_id and a.aprovada
    group by ap.produto_id
  ) x;
$function$
;
revoke all on function public.notas_produtos() from public, anon, authenticated;
grant execute on function public.notas_produtos() to anon, authenticated;

CREATE OR REPLACE FUNCTION public.notif_avaliacao_nova()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if coalesce(trim(new.comentario), '') <> '' then
    perform public.notificar_papeis(array['admin'], 'avaliacao',
      'Nova avaliação para aprovar', repeat('★', new.nota) || ' · ' || left(new.comentario, 120), '#admin/avaliacoes', new.pedido_id);
  end if;
  return new;
end;
$function$
;
revoke all on function public.notif_avaliacao_nova() from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.notif_pedido_mudou()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_tit text;
  v_corpo text := '';
  v_link text := '#pedido/' || new.id;
begin
  if new.status is distinct from old.status then
    -- cliente
    v_tit := case new.status
      when 'aguardando_pagamento' then 'Pedido #' || new.codigo || ': falta o pagamento PIX'
      when 'pagamento_aprovado' then 'Pedido #' || new.codigo || ': pagamento confirmado'
      when 'confirmado' then 'Pedido #' || new.codigo || ' confirmado'
      when 'em_preparo' then 'Pedido #' || new.codigo || ' em preparo'
      when 'pronto' then case when new.tipo = 'retirada' then 'Pedido #' || new.codigo || ' pronto para retirar' end
      when 'saiu_entrega' then 'Pedido #' || new.codigo || ' saiu para entrega'
      when 'entregue' then case when new.tipo = 'retirada' then 'Pedido #' || new.codigo || ' retirado' else 'Pedido #' || new.codigo || ' entregue' end
      when 'cancelado' then 'Pedido #' || new.codigo || ' cancelado'
    end;
    v_corpo := case new.status
      when 'aguardando_pagamento' then 'Abra o pedido para ver a chave PIX.'
      when 'em_preparo' then 'A cozinha já está preparando.'
      when 'pronto' then 'Pode vir buscar no balcão.'
      when 'saiu_entrega' then 'O entregador está a caminho. Tenha o código de entrega em mãos.'
      when 'entregue' then 'Bom apetite! Conte o que achou avaliando o pedido.'
      when 'cancelado' then nullif(new.cancelado_motivo, '')
      else ''
    end;
    -- quem cancelou o próprio pedido não precisa ser avisado
    if v_tit is not null and not (new.status = 'cancelado' and new.usuario_id = auth.uid()) then
      perform public.notificar(new.usuario_id, 'pedido_status', v_tit, v_corpo, v_link, new.id);
    end if;

    -- cozinha: pedido liberado para preparar
    if new.status in ('confirmado', 'pagamento_aprovado') then
      perform public.notificar_papeis(array['cozinha'], 'cozinha',
        'Pedido #' || new.codigo || ' para preparar',
        case when new.agendado_para is not null then 'Agendado para ' || public.hora_br(new.agendado_para) else 'Pode começar a preparar.' end,
        '#cozinha', new.id);
    end if;

    -- entregadores: entrega disponível (só o bairro, sem dados do cliente)
    if new.status = 'aguardando_entregador' and new.entregador_id is null then
      perform public.notificar_papeis(array['entregador'], 'entrega_disponivel',
        'Entrega disponível',
        'Pedido #' || new.codigo || coalesce(' · ' || nullif(new.endereco ->> 'bairro', ''), '')
          || case when new.gorjeta > 0 then ' · com gorjeta' else '' end,
        '#entregador', new.id);
    end if;

    -- admin: cliente cancelou
    if new.status = 'cancelado' and new.usuario_id = auth.uid() then
      perform public.notificar_papeis(array['admin'], 'pedido_cancelado',
        'Pedido #' || new.codigo || ' cancelado pelo cliente', '', '#admin/pedidos', new.id);
    end if;
  end if;

  if new.mensagem_cliente is distinct from old.mensagem_cliente and coalesce(new.mensagem_cliente, '') <> '' then
    perform public.notificar(new.usuario_id, 'recado', 'Recado da hamburgueria · pedido #' || new.codigo,
      left(new.mensagem_cliente, 300), v_link, new.id);
  end if;
  return new;
end;
$function$
;
revoke all on function public.notif_pedido_mudou() from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.notif_pedido_novo()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform public.notificar_papeis(array['admin'], 'pedido_novo',
    'Novo pedido #' || new.codigo,
    case when new.tipo = 'entrega' then 'Entrega' else 'Retirada' end
      || ' · ' || 'R$ ' || replace(to_char(new.total, 'FM999990.00'), '.', ',')
      || case when new.agendado_para is not null then ' · agendado para ' || public.hora_br(new.agendado_para) else '' end,
    '#admin/pedidos', new.id);
  return new;
end;
$function$
;
revoke all on function public.notif_pedido_novo() from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.notificar(p_usuario uuid, p_tipo text, p_titulo text, p_corpo text, p_link text, p_pedido bigint)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  insert into public.notificacoes (usuario_id, tipo, titulo, corpo, link, pedido_id)
  select p_usuario, p_tipo, left(p_titulo, 120), left(coalesce(p_corpo, ''), 300), coalesce(p_link, ''), p_pedido
  where p_usuario is not null;
$function$
;
revoke all on function public.notificar(uuid,text,text,text,text,bigint) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.notificar_papeis(p_papeis text[], p_tipo text, p_titulo text, p_corpo text, p_link text, p_pedido bigint)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  insert into public.notificacoes (usuario_id, tipo, titulo, corpo, link, pedido_id)
  select p.id, p_tipo, left(p_titulo, 120), left(coalesce(p_corpo, ''), 300), coalesce(p_link, ''), p_pedido
  from public.perfis p
  where p.papel = any (p_papeis) and p.ativo;
$function$
;
revoke all on function public.notificar_papeis(text[],text,text,text,text,bigint) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.registra_evento_pedido()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.status is distinct from old.status or new.mensagem_cliente is distinct from old.mensagem_cliente then
    new.atualizado_em := now();
    insert into public.pedido_eventos (pedido_id, status, mensagem, autor_id, autor_papel)
    values (new.id, new.status,
            case when new.mensagem_cliente is distinct from old.mensagem_cliente then new.mensagem_cliente else '' end,
            auth.uid(),
            coalesce((select papel from public.perfis where id = auth.uid()), ''));
  end if;
  return new;
end;
$function$
;
revoke all on function public.registra_evento_pedido() from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.remover_inscricao_push(p_endpoint text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then
    raise exception 'Entre na sua conta.';
  end if;
  delete from public.push_inscricoes where endpoint = trim(p_endpoint) and usuario_id = auth.uid();
  return json_build_object('ok', true);
end;
$function$
;
revoke all on function public.remover_inscricao_push(text) from public, anon, authenticated;
grant execute on function public.remover_inscricao_push(text) to authenticated;

CREATE OR REPLACE FUNCTION public.salvar_inscricao_push(p_endpoint text, p_p256dh text, p_auth text, p_aparelho text DEFAULT ''::text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if auth.uid() is null then
    raise exception 'Entre na sua conta.';
  end if;
  -- mesmo aparelho com outra conta: passa a ser da conta que está usando agora
  insert into public.push_inscricoes (usuario_id, endpoint, p256dh, auth, aparelho)
  values (auth.uid(), trim(p_endpoint), trim(p_p256dh), trim(p_auth), left(coalesce(p_aparelho, ''), 200))
  on conflict (endpoint) do update
    set usuario_id = excluded.usuario_id, p256dh = excluded.p256dh, auth = excluded.auth,
        aparelho = excluded.aparelho, criada_em = now();
  return json_build_object('ok', true);
end;
$function$
;
revoke all on function public.salvar_inscricao_push(text,text,text,text) from public, anon, authenticated;
grant execute on function public.salvar_inscricao_push(text,text,text,text) to authenticated;

CREATE OR REPLACE FUNCTION public.salvar_minha_foto(p_url text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_eu uuid := auth.uid();
  v_url text := trim(coalesce(p_url, ''));
begin
  if v_eu is null then
    raise exception 'Entre na sua conta.';
  end if;
  if v_url <> '' and v_url !~ ('^https://[a-z0-9.-]+/storage/v1/object/public/midia/clientes/' || v_eu::text || '/[A-Za-z0-9._-]+$') then
    raise exception 'Foto inválida. Envie a foto pelo botão do site.';
  end if;
  update public.perfis set foto_url = v_url where id = v_eu;
  return json_build_object('foto_url', v_url);
end;
$function$
;
revoke all on function public.salvar_minha_foto(text) from public, anon, authenticated;
grant execute on function public.salvar_minha_foto(text) to authenticated;

CREATE OR REPLACE FUNCTION public.sincroniza_perfil()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
declare
  v_admin boolean;
begin

  v_admin :=
    new.email_confirmed_at is not null
    and exists (
      select 1
      from public.admins_autorizados a
      where a.email = lower(new.email)
    );

  insert into public.perfis (
    id,
    nome,
    telefone,
    email,
    papel
  )
  values (
    new.id,
    left(
      coalesce(
        new.raw_user_meta_data ->> 'nome',
        new.raw_user_meta_data ->> 'full_name',
        new.raw_user_meta_data ->> 'name',
        ''
      ),
      120
    ),
    left(
      coalesce(new.raw_user_meta_data ->> 'telefone', ''),
      30
    ),
    lower(new.email),
    case
      when v_admin then 'admin'
      else 'cliente'
    end
  )
  on conflict (id) do update
  set
    email = excluded.email,
    nome = case
      when public.perfis.nome = '' then excluded.nome
      else public.perfis.nome
    end,
    telefone = case
      when public.perfis.telefone = '' then excluded.telefone
      else public.perfis.telefone
    end,
    papel = case
      when v_admin then 'admin'
      when public.perfis.papel = 'admin' then 'cliente'
      else public.perfis.papel
    end;

  return new;
end;
$function$
;
revoke all on function public.sincroniza_perfil() from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.usar_indicacao(p_codigo text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_eu uuid := auth.uid();
  v_cfg public.indicacao_config;
  v_cod text := upper(trim(coalesce(p_codigo, '')));
  v_dono uuid;
begin
  if v_eu is null then
    raise exception 'Entre na sua conta.';
  end if;
  select * into v_cfg from public.indicacao_config where id = 1;
  if not coalesce(v_cfg.ativo, false) then
    raise exception 'O indique e ganhe não está ativo agora.';
  end if;
  if v_cod = '' then
    raise exception 'Digite o código de indicação.';
  end if;
  -- trava a conta: dois envios ao mesmo tempo não criam duas indicações
  perform 1 from public.perfis where id = v_eu for update;
  if exists (select 1 from public.indicacoes where indicado_id = v_eu) then
    raise exception 'Você já usou um código de indicação.';
  end if;
  if exists (select 1 from public.pedidos where usuario_id = v_eu and status <> 'cancelado') then
    raise exception 'O código de indicação vale só para quem ainda não fez pedido.';
  end if;
  select id into v_dono from public.perfis where codigo_indicacao = v_cod and ativo;
  if v_dono is null then
    raise exception 'Código de indicação não encontrado.';
  end if;
  if v_dono = v_eu then
    raise exception 'Você não pode usar o seu próprio código.';
  end if;
  insert into public.indicacoes (indicador_id, indicado_id, codigo) values (v_dono, v_eu, v_cod);
  return public.minha_indicacao();
end;
$function$
;
revoke all on function public.usar_indicacao(text) from public, anon, authenticated;
grant execute on function public.usar_indicacao(text) to authenticated;

CREATE OR REPLACE FUNCTION public.validar_cupom(p_codigo text, p_subtotal numeric, p_tipo text, p_taxa numeric DEFAULT 0)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  c public.cupons;
  v_motivo text;
begin
  if auth.uid() is null then
    raise exception 'Entre na sua conta para usar um cupom.';
  end if;
  select * into c from public.cupons where codigo = upper(trim(coalesce(p_codigo, '')));
  v_motivo := public.cupom_motivo_invalido(c, auth.uid(), coalesce(p_subtotal, 0), p_tipo);
  if v_motivo is not null then
    return json_build_object('ok', false, 'mensagem', v_motivo);
  end if;
  return json_build_object(
    'ok', true,
    'codigo', c.codigo,
    'descricao', c.descricao,
    'tipo', c.tipo,
    'valor', c.valor,
    'desconto', public.cupom_calcula_desconto(c, coalesce(p_subtotal, 0), coalesce(p_taxa, 0))
  );
end;
$function$
;
revoke all on function public.validar_cupom(text,numeric,text,numeric) from public, anon, authenticated;
grant execute on function public.validar_cupom(text,numeric,text,numeric) to authenticated;

-- ---------------------------------------------------------------------
-- 6. GATILHOS
-- ---------------------------------------------------------------------

drop trigger if exists notif_avaliacao_nova on public.avaliacoes;
CREATE TRIGGER notif_avaliacao_nova AFTER INSERT ON public.avaliacoes FOR EACH ROW EXECUTE FUNCTION notif_avaliacao_nova();

drop trigger if exists antes_de_criar_pedido on public.pedidos;
CREATE TRIGGER antes_de_criar_pedido BEFORE INSERT ON public.pedidos FOR EACH ROW EXECUTE FUNCTION bloqueia_pedido_suspenso();

drop trigger if exists antes_de_criar_pedido_codigo on public.pedidos;
CREATE TRIGGER antes_de_criar_pedido_codigo BEFORE INSERT ON public.pedidos FOR EACH ROW EXECUTE FUNCTION gera_codigo_entrega();

drop trigger if exists ao_atualizar_pedido on public.pedidos;
CREATE TRIGGER ao_atualizar_pedido BEFORE UPDATE ON public.pedidos FOR EACH ROW EXECUTE FUNCTION registra_evento_pedido();

drop trigger if exists apagar_local_entrega on public.pedidos;
CREATE TRIGGER apagar_local_entrega AFTER UPDATE OF status ON public.pedidos FOR EACH ROW EXECUTE FUNCTION apagar_local_entrega();

drop trigger if exists estoque_cancelamento on public.pedidos;
CREATE TRIGGER estoque_cancelamento AFTER UPDATE OF status ON public.pedidos FOR EACH ROW EXECUTE FUNCTION estoque_ao_cancelar();

drop trigger if exists fidelidade_status on public.pedidos;
CREATE TRIGGER fidelidade_status AFTER UPDATE OF status ON public.pedidos FOR EACH ROW EXECUTE FUNCTION fidelidade_ao_mudar_status();

drop trigger if exists indicacao_status on public.pedidos;
CREATE TRIGGER indicacao_status AFTER UPDATE OF status ON public.pedidos FOR EACH ROW EXECUTE FUNCTION indicacao_ao_mudar_status();

drop trigger if exists notif_pedido_mudou on public.pedidos;
CREATE TRIGGER notif_pedido_mudou AFTER UPDATE OF status, mensagem_cliente ON public.pedidos FOR EACH ROW EXECUTE FUNCTION notif_pedido_mudou();

drop trigger if exists notif_pedido_novo on public.pedidos;
CREATE TRIGGER notif_pedido_novo AFTER INSERT ON public.pedidos FOR EACH ROW EXECUTE FUNCTION notif_pedido_novo();

drop trigger if exists ao_salvar_usuario on auth.users;
CREATE TRIGGER ao_salvar_usuario AFTER INSERT OR UPDATE OF email, email_confirmed_at ON auth.users FOR EACH ROW EXECUTE FUNCTION sincroniza_perfil();


-- ---------------------------------------------------------------------
-- 7. POLÍTICAS
-- ---------------------------------------------------------------------

-- Storage: bucket "midia" (fotos e vídeos; todos veem, cada perfil envia só o que pode)
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('midia', 'midia', true, 52428800,
            array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm'])
    on conflict (id) do update set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
  end if;
end $$;

drop policy if exists "adicionais: admin" on public.adicionais;
create policy "adicionais: admin" on public.adicionais as PERMISSIVE for ALL to authenticated using (eh_admin()) with check (eh_admin());

drop policy if exists "adicionais: ver" on public.adicionais;
create policy "adicionais: ver" on public.adicionais as PERMISSIVE for SELECT to public using ((disponivel OR eh_admin()));

drop policy if exists "admins: admin" on public.admins_autorizados;
create policy "admins: admin" on public.admins_autorizados as PERMISSIVE for ALL to authenticated using (eh_admin()) with check (eh_admin());

drop policy if exists "avaliacao_produtos: ver" on public.avaliacao_produtos;
create policy "avaliacao_produtos: ver" on public.avaliacao_produtos as PERMISSIVE for SELECT to authenticated using ((EXISTS ( SELECT 1
   FROM avaliacoes a
  WHERE ((a.id = avaliacao_produtos.avaliacao_id) AND ((a.usuario_id = auth.uid()) OR eh_admin())))));

drop policy if exists "avaliacoes: ver" on public.avaliacoes;
create policy "avaliacoes: ver" on public.avaliacoes as PERMISSIVE for SELECT to authenticated using (((usuario_id = auth.uid()) OR eh_admin()));

drop policy if exists "bairros: admin" on public.bairros;
create policy "bairros: admin" on public.bairros as PERMISSIVE for ALL to authenticated using (eh_admin()) with check (eh_admin());

drop policy if exists "bairros: ver" on public.bairros;
create policy "bairros: ver" on public.bairros as PERMISSIVE for SELECT to public using ((ativo OR eh_admin()));

drop policy if exists "campanhas: admin" on public.campanhas;
create policy "campanhas: admin" on public.campanhas as PERMISSIVE for ALL to authenticated using (eh_admin()) with check (eh_admin());

drop policy if exists "campanhas: ver" on public.campanhas;
create policy "campanhas: ver" on public.campanhas as PERMISSIVE for SELECT to public using ((ativo OR eh_admin()));

drop policy if exists "categorias: admin" on public.categorias;
create policy "categorias: admin" on public.categorias as PERMISSIVE for ALL to authenticated using (eh_admin()) with check (eh_admin());

drop policy if exists "categorias: ver" on public.categorias;
create policy "categorias: ver" on public.categorias as PERMISSIVE for SELECT to public using ((ativo OR eh_admin()));

drop policy if exists "configuracoes: admin" on public.configuracoes;
create policy "configuracoes: admin" on public.configuracoes as PERMISSIVE for UPDATE to authenticated using (eh_admin()) with check (eh_admin());

drop policy if exists "configuracoes: ver" on public.configuracoes;
create policy "configuracoes: ver" on public.configuracoes as PERMISSIVE for SELECT to public using (true);

drop policy if exists "cupons: admin ve" on public.cupons;
create policy "cupons: admin ve" on public.cupons as PERMISSIVE for SELECT to authenticated using (eh_admin());

drop policy if exists "enderecos: dono" on public.enderecos;
create policy "enderecos: dono" on public.enderecos as PERMISSIVE for ALL to authenticated using ((usuario_id = auth.uid())) with check ((usuario_id = auth.uid()));

drop policy if exists "entregador_cursos: ver" on public.entregador_cursos;
create policy "entregador_cursos: ver" on public.entregador_cursos as PERMISSIVE for SELECT to authenticated using (((usuario_id = auth.uid()) OR eh_admin()));

drop policy if exists "entregador_perfis: ver" on public.entregador_perfis;
create policy "entregador_perfis: ver" on public.entregador_perfis as PERMISSIVE for SELECT to authenticated using (((usuario_id = auth.uid()) OR eh_admin()));

drop policy if exists "estoque_mov: admin ve" on public.estoque_movimentos;
create policy "estoque_mov: admin ve" on public.estoque_movimentos as PERMISSIVE for SELECT to authenticated using (eh_admin());

drop policy if exists "favoritos: dono" on public.favoritos;
create policy "favoritos: dono" on public.favoritos as PERMISSIVE for ALL to authenticated using ((usuario_id = auth.uid())) with check ((usuario_id = auth.uid()));

drop policy if exists "fidelidade_config: ver" on public.fidelidade_config;
create policy "fidelidade_config: ver" on public.fidelidade_config as PERMISSIVE for SELECT to authenticated using (true);

drop policy if exists "fidelidade_mov: ver" on public.fidelidade_movimentos;
create policy "fidelidade_mov: ver" on public.fidelidade_movimentos as PERMISSIVE for SELECT to authenticated using (((usuario_id = auth.uid()) OR eh_admin()));

drop policy if exists "indicacao_config: ver" on public.indicacao_config;
create policy "indicacao_config: ver" on public.indicacao_config as PERMISSIVE for SELECT to authenticated using (true);

drop policy if exists "indicacoes: ver" on public.indicacoes;
create policy "indicacoes: ver" on public.indicacoes as PERMISSIVE for SELECT to authenticated using (((indicador_id = auth.uid()) OR (indicado_id = auth.uid()) OR eh_admin()));

drop policy if exists "notificacoes: ver as minhas" on public.notificacoes;
create policy "notificacoes: ver as minhas" on public.notificacoes as PERMISSIVE for SELECT to authenticated using ((usuario_id = auth.uid()));

drop policy if exists "eventos: ver" on public.pedido_eventos;
create policy "eventos: ver" on public.pedido_eventos as PERMISSIVE for SELECT to authenticated using ((EXISTS ( SELECT 1
   FROM pedidos p
  WHERE ((p.id = pedido_eventos.pedido_id) AND ((p.usuario_id = auth.uid()) OR eh_admin())))));

drop policy if exists "itens: ver" on public.pedido_itens;
create policy "itens: ver" on public.pedido_itens as PERMISSIVE for SELECT to authenticated using ((EXISTS ( SELECT 1
   FROM pedidos p
  WHERE ((p.id = pedido_itens.pedido_id) AND ((p.usuario_id = auth.uid()) OR eh_admin())))));

drop policy if exists "pedidos: admin atualiza" on public.pedidos;
create policy "pedidos: admin atualiza" on public.pedidos as PERMISSIVE for UPDATE to authenticated using (eh_admin()) with check (eh_admin());

drop policy if exists "pedidos: ver" on public.pedidos;
create policy "pedidos: ver" on public.pedidos as PERMISSIVE for SELECT to authenticated using (((usuario_id = auth.uid()) OR eh_admin()));

drop policy if exists "auditoria: admin vê" on public.perfil_auditoria;
create policy "auditoria: admin vê" on public.perfil_auditoria as PERMISSIVE for SELECT to authenticated using (eh_admin());

drop policy if exists "perfis: editar o seu" on public.perfis;
create policy "perfis: editar o seu" on public.perfis as PERMISSIVE for UPDATE to authenticated using ((id = auth.uid())) with check ((id = auth.uid()));

drop policy if exists "perfis: ver" on public.perfis;
create policy "perfis: ver" on public.perfis as PERMISSIVE for SELECT to authenticated using (((id = auth.uid()) OR eh_admin()));

drop policy if exists "produto_adicionais: admin" on public.produto_adicionais;
create policy "produto_adicionais: admin" on public.produto_adicionais as PERMISSIVE for ALL to authenticated using (eh_admin()) with check (eh_admin());

drop policy if exists "produto_adicionais: ver" on public.produto_adicionais;
create policy "produto_adicionais: ver" on public.produto_adicionais as PERMISSIVE for SELECT to public using (true);

drop policy if exists "produtos: admin" on public.produtos;
create policy "produtos: admin" on public.produtos as PERMISSIVE for ALL to authenticated using (eh_admin()) with check (eh_admin());

drop policy if exists "produtos: ver" on public.produtos;
create policy "produtos: ver" on public.produtos as PERMISSIVE for SELECT to public using ((ativo OR eh_admin()));

drop policy if exists "push: ver as minhas" on public.push_inscricoes;
create policy "push: ver as minhas" on public.push_inscricoes as PERMISSIVE for SELECT to authenticated using ((usuario_id = auth.uid()));

drop policy if exists "midia: admin altera" on storage.objects;
create policy "midia: admin altera" on storage.objects as PERMISSIVE for UPDATE to authenticated using (((bucket_id = 'midia'::text) AND eh_admin())) with check (((bucket_id = 'midia'::text) AND eh_admin()));

drop policy if exists "midia: admin apaga" on storage.objects;
create policy "midia: admin apaga" on storage.objects as PERMISSIVE for DELETE to authenticated using (((bucket_id = 'midia'::text) AND eh_admin()));

drop policy if exists "midia: admin envia" on storage.objects;
create policy "midia: admin envia" on storage.objects as PERMISSIVE for INSERT to authenticated with check (((bucket_id = 'midia'::text) AND eh_admin()));

drop policy if exists "midia: cliente apaga foto" on storage.objects;
create policy "midia: cliente apaga foto" on storage.objects as PERMISSIVE for DELETE to authenticated using (((bucket_id = 'midia'::text) AND ((storage.foldername(name))[1] = 'clientes'::text) AND ((storage.foldername(name))[2] = (auth.uid())::text)));

drop policy if exists "midia: cliente envia foto" on storage.objects;
create policy "midia: cliente envia foto" on storage.objects as PERMISSIVE for INSERT to authenticated with check (((bucket_id = 'midia'::text) AND ((storage.foldername(name))[1] = 'clientes'::text) AND ((storage.foldername(name))[2] = (auth.uid())::text) AND (name ~* '\.(jpe?g|png|webp)$'::text)));

drop policy if exists "midia: entregador apaga foto" on storage.objects;
create policy "midia: entregador apaga foto" on storage.objects as PERMISSIVE for DELETE to authenticated using (((bucket_id = 'midia'::text) AND ((storage.foldername(name))[1] = 'entregadores'::text) AND ((storage.foldername(name))[2] = (auth.uid())::text) AND (meu_papel() = 'entregador'::text)));

drop policy if exists "midia: entregador envia foto" on storage.objects;
create policy "midia: entregador envia foto" on storage.objects as PERMISSIVE for INSERT to authenticated with check (((bucket_id = 'midia'::text) AND ((storage.foldername(name))[1] = 'entregadores'::text) AND ((storage.foldername(name))[2] = (auth.uid())::text) AND (meu_papel() = 'entregador'::text)));

drop policy if exists "midia: ver" on storage.objects;
create policy "midia: ver" on storage.objects as PERMISSIVE for SELECT to public using ((bucket_id = 'midia'::text));

-- ---------------------------------------------------------------------
-- 8. TEMPO REAL, LEMBRETE E PUSH
-- ---------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'pedidos') then
    alter publication supabase_realtime add table public.pedidos;
  end if;
end $$;
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notificacoes') then
    alter publication supabase_realtime add table public.notificacoes;
  end if;
end $$;
-- ATENÇÃO: o nome e a frequência deste agendamento foram reconstruídos (a exportação não
-- traz a tabela cron.job). Confira no seu banco com:
--   select jobname, schedule, command from cron.job;
-- Se lá já houver um job chamando lembrar_agendados com outro nome, este bloco NÃO cria outro.
do $$
begin
  begin
    create extension if not exists pg_cron;
  exception when others then
    raise notice 'Não consegui ligar o pg_cron. Ative em Database > Extensions > pg_cron e rode de novo.';
  end;

  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if not exists (select 1 from cron.job where command ilike '%lembrar_agendados%') then
      perform cron.schedule('pnc-lembrar-agendados', '*/5 * * * *', 'select public.lembrar_agendados();');
    end if;
  end if;
end $$;
-- O gatilho "enviar-push" da tabela notificacoes chama a Edge Function enviar-push com um
-- segredo. Ele NÃO vai neste arquivo (o segredo não pode ir para o GitHub). Crie pelo painel:
--   Database > Webhooks > Create a new hook
--     nome: enviar-push · tabela: notificacoes · evento: Insert
--     tipo: Supabase Edge Functions · função: enviar-push
--     cabeçalho HTTP: x-pnc-segredo = (o mesmo valor do secret PUSH_SEGREDO)
-- Passo a passo completo no README (Notificações e localização).

-- ---------------------------------------------------------------------
-- 9. DADOS INICIAIS
-- ---------------------------------------------------------------------

insert into public.configuracoes (id) values (1) on conflict (id) do nothing;
insert into public.fidelidade_config (id) values (1) on conflict (id) do nothing;
insert into public.indicacao_config (id) values (1) on conflict (id) do nothing;

insert into public.categorias (slug, nome, ordem) values
  ('hamburgueres', 'Hambúrgueres', 1),
  ('porcoes', 'Porções', 2),
  ('bebidas', 'Bebidas', 3),
  ('sobremesas', 'Sobremesas', 4),
  ('combos', 'Combos', 5),
  ('promocoes', 'Promoções', 6)
on conflict (slug) do nothing;


-- =====================================================================
-- MIGRAÇÕES 011 E 012 (acrescentadas em 05/12/2026)
-- =====================================================================
-- =====================================================================
-- PÃO NA CHAPA · Migração 011 — Fixa o caminho de busca de 4 funções
--
-- Aviso de segurança do Supabase ("Function Search Path Mutable"): estas
-- funções não tinham o search_path fixo. Sem isso, em teoria, alguém com
-- acesso ao banco poderia criar um objeto de mesmo nome em outro schema e
-- "enganar" a função. Elas só usam funções nativas do PostgreSQL, então o
-- caminho fica em pg_catalog (o mesmo padrão das outras funções do projeto).
--
-- Não muda o que as funções fazem. Pode rodar de novo sem estragar nada.
-- =====================================================================

alter function public.cupom_calcula_desconto(public.cupons, numeric, numeric) set search_path = pg_catalog;
alter function public.gera_codigo_entrega() set search_path = pg_catalog;
alter function public.nome_publico(text) set search_path = pg_catalog;
alter function public.hora_br(timestamp with time zone) set search_path = pg_catalog;

-- =====================================================================
-- PÃO NA CHAPA · 012 · Manutenção
-- 1) Modo manutenção: duas colunas novas em configuracoes (o painel liga e desliga).
-- 2) erros_site: guarda os erros que acontecem no navegador dos clientes.
--    Erros iguais viram uma linha só (com contador), para a tabela não encher.
-- 3) registrar_erro_site(): única porta de entrada dos erros (o site chama pela API).
--    Avisa os admins pelo sino e no celular, no máximo 1 aviso a cada 30 minutos.
-- Pode rodar mais de uma vez sem problema (idempotente).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) MODO MANUTENÇÃO
-- ---------------------------------------------------------------------
alter table public.configuracoes add column if not exists manutencao boolean not null default false;
alter table public.configuracoes add column if not exists manutencao_msg text not null default '';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'configuracoes_manutencao_msg_check') then
    alter table public.configuracoes add constraint configuracoes_manutencao_msg_check check (char_length(manutencao_msg) <= 200);
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 2) ERROS DO SITE
-- ---------------------------------------------------------------------
create table if not exists public.erros_site (
  id bigint generated always as identity primary key,
  assinatura text not null,                     -- md5(tipo|mensagem|origem): junta erros iguais
  tipo text not null default 'js',
  mensagem text not null,
  origem text not null default '',              -- arquivo:linha:coluna
  pagina text not null default '',              -- rota do site (#cardapio, #checkout...)
  navegador text not null default '',
  usuario_id uuid,                              -- quem estava logado (se estava)
  vezes integer not null default 1,
  primeira_vez timestamptz not null default now(),
  ultima_vez timestamptz not null default now(),
  resolvido boolean not null default false,
  constraint erros_site_tipo_check check (tipo in ('js', 'promessa', 'recurso', 'rede', 'outro')),
  constraint erros_site_tamanhos_check check (char_length(mensagem) <= 500 and char_length(origem) <= 300 and char_length(pagina) <= 200 and char_length(navegador) <= 300)
);
create unique index if not exists erros_site_assinatura_aberta on public.erros_site (assinatura) where not resolvido;
create index if not exists erros_site_ultima_vez on public.erros_site (ultima_vez desc);

alter table public.erros_site enable row level security;

-- só admin lê, marca como resolvido e apaga. Ninguém grava direto: só pela função abaixo.
drop policy if exists "erros_site: admin ve" on public.erros_site;
create policy "erros_site: admin ve" on public.erros_site for select to authenticated using (public.eh_admin());
drop policy if exists "erros_site: admin resolve" on public.erros_site;
create policy "erros_site: admin resolve" on public.erros_site for update to authenticated using (public.eh_admin()) with check (public.eh_admin());
drop policy if exists "erros_site: admin apaga" on public.erros_site;
create policy "erros_site: admin apaga" on public.erros_site for delete to authenticated using (public.eh_admin());

revoke all on table public.erros_site from anon, authenticated;
grant select, delete on table public.erros_site to authenticated;
grant update (resolvido) on table public.erros_site to authenticated;

-- ---------------------------------------------------------------------
-- 3) FUNÇÃO QUE REGISTRA UM ERRO
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.registrar_erro_site(p_tipo text, p_mensagem text, p_origem text DEFAULT '', p_pagina text DEFAULT '', p_navegador text DEFAULT '')
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_tipo text := case when p_tipo in ('js', 'promessa', 'recurso', 'rede') then p_tipo else 'outro' end;
  v_msg text := left(btrim(coalesce(p_mensagem, '')), 500);
  v_origem text := left(coalesce(p_origem, ''), 300);
  v_assinatura text;
begin
  if v_msg = '' then return; end if;

  -- trava contra enxurrada: no máximo 300 erros diferentes por hora
  if (select count(*) from public.erros_site where ultima_vez > now() - interval '1 hour') >= 300 then
    return;
  end if;

  v_assinatura := md5(v_tipo || '|' || v_msg || '|' || v_origem);

  -- erro que já está aberto: só soma +1
  update public.erros_site
     set vezes = vezes + 1, ultima_vez = now(), pagina = left(coalesce(p_pagina, ''), 200)
   where assinatura = v_assinatura and not resolvido;
  if found then return; end if;

  insert into public.erros_site (assinatura, tipo, mensagem, origem, pagina, navegador, usuario_id)
  values (v_assinatura, v_tipo, v_msg, v_origem, left(coalesce(p_pagina, ''), 200), left(coalesce(p_navegador, ''), 300), auth.uid())
  on conflict (assinatura) where not resolvido do update set vezes = public.erros_site.vezes + 1, ultima_vez = now();

  -- erro novo: avisa os admins (sino + celular), no máximo 1 aviso a cada 30 minutos
  if not exists (select 1 from public.notificacoes where tipo = 'erro_site' and criada_em > now() - interval '30 minutes') then
    perform public.notificar_papeis(array['admin'], 'erro_site', 'Erro no site', left(v_msg, 200), '#admin/manutencao', null);
  end if;
end;
$function$
;
revoke all on function public.registrar_erro_site(text, text, text, text, text) from public;
grant execute on function public.registrar_erro_site(text, text, text, text, text) to anon, authenticated;

-- ADMINISTRADOR: troque o e-mail, tire o "--" e rode. A pessoa vira admin ao entrar
-- com o e-mail confirmado.
-- insert into public.admins_autorizados (email) values ('seu-email@exemplo.com') on conflict do nothing;

reset check_function_bodies;


-- =====================================================================
-- PÃO NA CHAPA · 013 · Chapinha (limite da IA de reserva)
-- chapinha_uso: conta quantas perguntas foram para a IA por dia.
--   - uma linha por pessoa por dia (chave = "u:<id do usuário>" ou "ip:<código do IP>")
--   - uma linha "_total" por dia, somando todo mundo
-- chapinha_contar(): a Edge Function "chapinha" chama antes de perguntar à IA.
--   Responde 'ok', 'limite' (a pessoa passou do limite) ou 'teto' (o site passou do teto do dia).
-- Ninguém do site lê ou escreve nessa tabela: só a Edge Function (service_role).
-- Pode rodar mais de uma vez sem problema (idempotente).
-- =====================================================================

create table if not exists public.chapinha_uso (
  chave text not null,
  dia date not null default ((now() at time zone 'America/Sao_Paulo')::date),
  qtd integer not null default 0,
  primary key (chave, dia),
  constraint chapinha_uso_chave_check check (char_length(chave) <= 80)
);

-- RLS ligado e SEM políticas: anon e usuários logados não enxergam nada
alter table public.chapinha_uso enable row level security;
revoke all on table public.chapinha_uso from anon, authenticated;

create or replace function public.chapinha_contar(p_chave text, p_limite integer, p_teto integer)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  total integer;
  meu integer;
begin
  if p_chave is null or char_length(p_chave) = 0 or char_length(p_chave) > 80 then
    return 'limite';
  end if;

  -- limpa dias antigos (a tabela fica sempre pequena)
  delete from public.chapinha_uso where dia < hoje - 7;

  insert into public.chapinha_uso as u (chave, dia, qtd) values ('_total', hoje, 1)
    on conflict (chave, dia) do update set qtd = u.qtd + 1
    returning u.qtd into total;
  if total > p_teto then
    return 'teto';
  end if;

  insert into public.chapinha_uso as u (chave, dia, qtd) values (p_chave, hoje, 1)
    on conflict (chave, dia) do update set qtd = u.qtd + 1
    returning u.qtd into meu;
  if meu > p_limite then
    return 'limite';
  end if;

  return 'ok';
end;
$$;

revoke all on function public.chapinha_contar(text, integer, integer) from public, anon, authenticated;
grant execute on function public.chapinha_contar(text, integer, integer) to service_role;
