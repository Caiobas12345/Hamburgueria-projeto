-- =====================================================================
-- PÃO NA CHAPA · Migração 004 — cupons fidelidade
--
-- Cupons (desconto em %, entrega grátis, só no 1º pedido, limites e validade) e pontos de
-- fidelidade. O desconto é sempre recalculado no banco (criar_pedido, na 007).
--
-- Rode no SQL Editor do Supabase, DEPOIS da migração anterior (ordem: schema.sql,
-- 001, 002, 003, ..., 009). Pode rodar de novo sem estragar nada: só cria o que falta
-- e atualiza as funções. Não apaga pedidos, clientes, produtos nem histórico.
--
-- Arquivo RECONSTRUÍDO a partir do banco em uso (exportação de 04/12/2026): as funções estão
-- na versão final. Algumas usam colunas criadas em migrações seguintes, por isso o
-- sistema só fica completo depois de rodar todas, em ordem.
-- =====================================================================

-- deixa criar funções que usam tabelas das próximas migrações (elas são conferidas ao rodar)
set check_function_bodies = off;


-- ---------------------------------------------------------------------
-- TABELAS NOVAS
-- ---------------------------------------------------------------------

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

alter table public.cupons add column if not exists id bigint NOT NULL GENERATED ALWAYS AS IDENTITY;
alter table public.cupons add column if not exists codigo text NOT NULL;
alter table public.cupons add column if not exists descricao text NOT NULL DEFAULT ''::text;
alter table public.cupons add column if not exists tipo text NOT NULL;
alter table public.cupons add column if not exists valor numeric(10,2) NOT NULL DEFAULT 0;
alter table public.cupons add column if not exists desconto_maximo numeric(10,2);
alter table public.cupons add column if not exists pedido_minimo numeric(10,2) NOT NULL DEFAULT 0;
alter table public.cupons add column if not exists so_primeiro_pedido boolean NOT NULL DEFAULT false;
alter table public.cupons add column if not exists limite_total integer;
alter table public.cupons add column if not exists limite_por_cliente integer DEFAULT 1;
alter table public.cupons add column if not exists inicio timestamp with time zone;
alter table public.cupons add column if not exists fim timestamp with time zone;
alter table public.cupons add column if not exists ativo boolean NOT NULL DEFAULT true;
alter table public.cupons add column if not exists criado_por uuid;
alter table public.cupons add column if not exists criado_em timestamp with time zone NOT NULL DEFAULT now();
alter table public.cupons add column if not exists atualizado_em timestamp with time zone NOT NULL DEFAULT now();

create table if not exists public.fidelidade_config (
  id integer NOT NULL DEFAULT 1,
  ativo boolean NOT NULL DEFAULT false,
  pontos_por_real numeric(8,2),
  pontos_para_resgate integer,
  valor_resgate numeric(10,2),
  atualizado_em timestamp with time zone NOT NULL DEFAULT now(),
  atualizado_por uuid
);

alter table public.fidelidade_config add column if not exists id integer NOT NULL DEFAULT 1;
alter table public.fidelidade_config add column if not exists ativo boolean NOT NULL DEFAULT false;
alter table public.fidelidade_config add column if not exists pontos_por_real numeric(8,2);
alter table public.fidelidade_config add column if not exists pontos_para_resgate integer;
alter table public.fidelidade_config add column if not exists valor_resgate numeric(10,2);
alter table public.fidelidade_config add column if not exists atualizado_em timestamp with time zone NOT NULL DEFAULT now();
alter table public.fidelidade_config add column if not exists atualizado_por uuid;

create table if not exists public.fidelidade_movimentos (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  usuario_id uuid NOT NULL,
  pedido_id bigint,
  pontos integer NOT NULL,
  tipo text NOT NULL,
  descricao text NOT NULL DEFAULT ''::text,
  criado_em timestamp with time zone NOT NULL DEFAULT now()
);

alter table public.fidelidade_movimentos add column if not exists id bigint NOT NULL GENERATED ALWAYS AS IDENTITY;
alter table public.fidelidade_movimentos add column if not exists usuario_id uuid NOT NULL;
alter table public.fidelidade_movimentos add column if not exists pedido_id bigint;
alter table public.fidelidade_movimentos add column if not exists pontos integer NOT NULL;
alter table public.fidelidade_movimentos add column if not exists tipo text NOT NULL;
alter table public.fidelidade_movimentos add column if not exists descricao text NOT NULL DEFAULT ''::text;
alter table public.fidelidade_movimentos add column if not exists criado_em timestamp with time zone NOT NULL DEFAULT now();


-- ---------------------------------------------------------------------
-- COLUNAS NOVAS EM TABELAS QUE JÁ EXISTIAM
-- ---------------------------------------------------------------------

alter table public.pedidos add column if not exists cupom_id bigint;
alter table public.pedidos add column if not exists cupom_codigo text;
alter table public.pedidos add column if not exists desconto numeric(10,2) NOT NULL DEFAULT 0;
alter table public.pedidos add column if not exists pontos_usados integer NOT NULL DEFAULT 0;
alter table public.pedidos add column if not exists desconto_pontos numeric(10,2) NOT NULL DEFAULT 0;

-- ---------------------------------------------------------------------
-- REGRAS (chaves, ligações e validações)
-- ---------------------------------------------------------------------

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
  if not exists (select 1 from pg_constraint where conname = 'pedidos_cupom_id_fkey' and conrelid = 'public.pedidos'::regclass) then
    alter table public.pedidos add constraint pedidos_cupom_id_fkey FOREIGN KEY (cupom_id) REFERENCES cupons(id) ON DELETE SET NULL;
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedidos_descontos_ok' and conrelid = 'public.pedidos'::regclass) then
    alter table public.pedidos add constraint pedidos_descontos_ok CHECK (((desconto >= (0)::numeric) AND (desconto_pontos >= (0)::numeric) AND (pontos_usados >= 0)));
  end if;
end $$;

-- ---------------------------------------------------------------------
-- ÍNDICES
-- ---------------------------------------------------------------------

CREATE UNIQUE INDEX IF NOT EXISTS fidelidade_mov_unico_idx ON public.fidelidade_movimentos USING btree (pedido_id, tipo) WHERE (pedido_id IS NOT NULL);
CREATE INDEX IF NOT EXISTS fidelidade_mov_usuario_idx ON public.fidelidade_movimentos USING btree (usuario_id, criado_em DESC);
CREATE INDEX IF NOT EXISTS pedidos_cupom_idx ON public.pedidos USING btree (cupom_id, usuario_id) WHERE (cupom_id IS NOT NULL);

-- ---------------------------------------------------------------------
-- SEGURANÇA DAS TABELAS (RLS e permissões)
-- ---------------------------------------------------------------------

-- ninguém grava direto nestas tabelas: só pelas funções do banco
alter table public.cupons enable row level security;
alter table public.fidelidade_config enable row level security;
alter table public.fidelidade_movimentos enable row level security;

revoke all on table public.cupons from anon, authenticated;
grant select on table public.cupons to anon;
grant select on table public.cupons to authenticated;
revoke all on table public.fidelidade_config from anon, authenticated;
grant select on table public.fidelidade_config to anon;
grant select on table public.fidelidade_config to authenticated;
revoke all on table public.fidelidade_movimentos from anon, authenticated;
grant select on table public.fidelidade_movimentos to anon;
grant select on table public.fidelidade_movimentos to authenticated;

-- ---------------------------------------------------------------------
-- CONFIGURAÇÃO INICIAL (começa desligada)
-- ---------------------------------------------------------------------

insert into public.fidelidade_config (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- FUNÇÕES
-- ---------------------------------------------------------------------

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

-- ---------------------------------------------------------------------
-- GATILHOS
-- ---------------------------------------------------------------------

drop trigger if exists fidelidade_status on public.pedidos;
CREATE TRIGGER fidelidade_status AFTER UPDATE OF status ON public.pedidos FOR EACH ROW EXECUTE FUNCTION fidelidade_ao_mudar_status();

-- ---------------------------------------------------------------------
-- POLÍTICAS (quem vê o quê)
-- ---------------------------------------------------------------------

drop policy if exists "cupons: admin ve" on public.cupons;
create policy "cupons: admin ve" on public.cupons as PERMISSIVE for SELECT to authenticated using (eh_admin());

drop policy if exists "fidelidade_config: ver" on public.fidelidade_config;
create policy "fidelidade_config: ver" on public.fidelidade_config as PERMISSIVE for SELECT to authenticated using (true);

drop policy if exists "fidelidade_mov: ver" on public.fidelidade_movimentos;
create policy "fidelidade_mov: ver" on public.fidelidade_movimentos as PERMISSIVE for SELECT to authenticated using (((usuario_id = auth.uid()) OR eh_admin()));

reset check_function_bodies;
