-- =====================================================================
-- PÃO NA CHAPA · Migração 007 — extras
--
-- Pedido agendado, gorjeta para o entregador, foto de perfil do cliente e indique e ganhe.
-- Também traz a versão final de criar_pedido (cupom, pontos, estoque, agendamento, gorjeta
-- e indicação) e de cozinha_pedidos (mostra agendamento e entregador).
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

create table if not exists public.indicacao_config (
  id integer NOT NULL DEFAULT 1,
  ativo boolean NOT NULL DEFAULT false,
  desconto_percentual numeric(5,2),
  desconto_maximo numeric(10,2),
  pontos_indicador integer,
  atualizado_em timestamp with time zone NOT NULL DEFAULT now()
);

alter table public.indicacao_config add column if not exists id integer NOT NULL DEFAULT 1;
alter table public.indicacao_config add column if not exists ativo boolean NOT NULL DEFAULT false;
alter table public.indicacao_config add column if not exists desconto_percentual numeric(5,2);
alter table public.indicacao_config add column if not exists desconto_maximo numeric(10,2);
alter table public.indicacao_config add column if not exists pontos_indicador integer;
alter table public.indicacao_config add column if not exists atualizado_em timestamp with time zone NOT NULL DEFAULT now();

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

alter table public.indicacoes add column if not exists id bigint NOT NULL GENERATED ALWAYS AS IDENTITY;
alter table public.indicacoes add column if not exists indicador_id uuid NOT NULL;
alter table public.indicacoes add column if not exists indicado_id uuid NOT NULL;
alter table public.indicacoes add column if not exists codigo text NOT NULL;
alter table public.indicacoes add column if not exists status text NOT NULL DEFAULT 'pendente'::text;
alter table public.indicacoes add column if not exists pedido_id bigint;
alter table public.indicacoes add column if not exists pontos integer;
alter table public.indicacoes add column if not exists criado_em timestamp with time zone NOT NULL DEFAULT now();
alter table public.indicacoes add column if not exists concluida_em timestamp with time zone;


-- ---------------------------------------------------------------------
-- COLUNAS NOVAS EM TABELAS QUE JÁ EXISTIAM
-- ---------------------------------------------------------------------

alter table public.pedidos add column if not exists agendado_para timestamp with time zone;
alter table public.pedidos add column if not exists gorjeta numeric(10,2) NOT NULL DEFAULT 0;
alter table public.pedidos add column if not exists indicacao_id bigint;
alter table public.pedidos add column if not exists desconto_indicacao numeric(10,2) NOT NULL DEFAULT 0;
alter table public.configuracoes add column if not exists agendamento_ativo boolean NOT NULL DEFAULT false;
alter table public.configuracoes add column if not exists gorjeta_ativa boolean NOT NULL DEFAULT false;
alter table public.perfis add column if not exists foto_url text NOT NULL DEFAULT ''::text;
alter table public.perfis add column if not exists codigo_indicacao text;

-- ---------------------------------------------------------------------
-- REGRAS (chaves, ligações e validações)
-- ---------------------------------------------------------------------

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
  if not exists (select 1 from pg_constraint where conname = 'pedidos_indicacao_id_fkey' and conrelid = 'public.pedidos'::regclass) then
    alter table public.pedidos add constraint pedidos_indicacao_id_fkey FOREIGN KEY (indicacao_id) REFERENCES indicacoes(id) ON DELETE SET NULL;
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
  if not exists (select 1 from pg_constraint where conname = 'pedidos_desconto_indicacao_ok' and conrelid = 'public.pedidos'::regclass) then
    alter table public.pedidos add constraint pedidos_desconto_indicacao_ok CHECK ((desconto_indicacao >= (0)::numeric));
  end if;
end $$;

-- ---------------------------------------------------------------------
-- ÍNDICES
-- ---------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS indicacoes_indicador_idx ON public.indicacoes USING btree (indicador_id);
CREATE INDEX IF NOT EXISTS pedidos_agendado_idx ON public.pedidos USING btree (agendado_para) WHERE (agendado_para IS NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS perfis_codigo_indicacao_idx ON public.perfis USING btree (codigo_indicacao) WHERE (codigo_indicacao IS NOT NULL);

-- ---------------------------------------------------------------------
-- SEGURANÇA DAS TABELAS (RLS e permissões)
-- ---------------------------------------------------------------------

-- ninguém grava direto nestas tabelas: só pelas funções do banco
alter table public.indicacao_config enable row level security;
alter table public.indicacoes enable row level security;

revoke all on table public.indicacao_config from anon, authenticated;
grant select on table public.indicacao_config to authenticated;
revoke all on table public.indicacoes from anon, authenticated;
grant select on table public.indicacoes to authenticated;

-- ---------------------------------------------------------------------
-- CONFIGURAÇÃO INICIAL (começa desligada)
-- ---------------------------------------------------------------------

insert into public.indicacao_config (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- VERSÕES ANTIGAS QUE SAEM (a nova tem mais parâmetros)
-- ---------------------------------------------------------------------

drop function if exists public.criar_pedido(jsonb, text, jsonb, text, numeric, text, text, text, uuid);

-- ---------------------------------------------------------------------
-- FUNÇÕES
-- ---------------------------------------------------------------------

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

-- ---------------------------------------------------------------------
-- GATILHOS
-- ---------------------------------------------------------------------

drop trigger if exists indicacao_status on public.pedidos;
CREATE TRIGGER indicacao_status AFTER UPDATE OF status ON public.pedidos FOR EACH ROW EXECUTE FUNCTION indicacao_ao_mudar_status();

-- ---------------------------------------------------------------------
-- POLÍTICAS (quem vê o quê)
-- ---------------------------------------------------------------------

drop policy if exists "indicacao_config: ver" on public.indicacao_config;
create policy "indicacao_config: ver" on public.indicacao_config as PERMISSIVE for SELECT to authenticated using (true);

drop policy if exists "indicacoes: ver" on public.indicacoes;
create policy "indicacoes: ver" on public.indicacoes as PERMISSIVE for SELECT to authenticated using (((indicador_id = auth.uid()) OR (indicado_id = auth.uid()) OR eh_admin()));

drop policy if exists "midia: cliente envia foto" on storage.objects;
create policy "midia: cliente envia foto" on storage.objects as PERMISSIVE for INSERT to authenticated with check (((bucket_id = 'midia'::text) AND ((storage.foldername(name))[1] = 'clientes'::text) AND ((storage.foldername(name))[2] = (auth.uid())::text) AND (name ~* '\.(jpe?g|png|webp)$'::text)));

drop policy if exists "midia: cliente apaga foto" on storage.objects;
create policy "midia: cliente apaga foto" on storage.objects as PERMISSIVE for DELETE to authenticated using (((bucket_id = 'midia'::text) AND ((storage.foldername(name))[1] = 'clientes'::text) AND ((storage.foldername(name))[2] = (auth.uid())::text)));

reset check_function_bodies;
