-- =====================================================================
-- PÃO NA CHAPA · Migração 008 — notificacoes localizacao
--
-- Notificações (sino no site e push no celular), lembrete de pedido agendado (pg_cron) e
-- localização do entregador para o cliente durante a entrega.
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

alter table public.notificacoes add column if not exists id bigint NOT NULL GENERATED ALWAYS AS IDENTITY;
alter table public.notificacoes add column if not exists usuario_id uuid NOT NULL;
alter table public.notificacoes add column if not exists tipo text NOT NULL DEFAULT 'geral'::text;
alter table public.notificacoes add column if not exists titulo text NOT NULL;
alter table public.notificacoes add column if not exists corpo text NOT NULL DEFAULT ''::text;
alter table public.notificacoes add column if not exists link text NOT NULL DEFAULT ''::text;
alter table public.notificacoes add column if not exists pedido_id bigint;
alter table public.notificacoes add column if not exists lida boolean NOT NULL DEFAULT false;
alter table public.notificacoes add column if not exists criada_em timestamp with time zone NOT NULL DEFAULT now();

create table if not exists public.push_inscricoes (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  usuario_id uuid NOT NULL,
  endpoint text NOT NULL,
  p256dh text NOT NULL,
  auth text NOT NULL,
  aparelho text NOT NULL DEFAULT ''::text,
  criada_em timestamp with time zone NOT NULL DEFAULT now()
);

alter table public.push_inscricoes add column if not exists id bigint NOT NULL GENERATED ALWAYS AS IDENTITY;
alter table public.push_inscricoes add column if not exists usuario_id uuid NOT NULL;
alter table public.push_inscricoes add column if not exists endpoint text NOT NULL;
alter table public.push_inscricoes add column if not exists p256dh text NOT NULL;
alter table public.push_inscricoes add column if not exists auth text NOT NULL;
alter table public.push_inscricoes add column if not exists aparelho text NOT NULL DEFAULT ''::text;
alter table public.push_inscricoes add column if not exists criada_em timestamp with time zone NOT NULL DEFAULT now();

create table if not exists public.entrega_localizacao (
  pedido_id bigint NOT NULL,
  entregador_id uuid NOT NULL,
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  precisao real,
  atualizado_em timestamp with time zone NOT NULL DEFAULT now()
);

alter table public.entrega_localizacao add column if not exists pedido_id bigint NOT NULL;
alter table public.entrega_localizacao add column if not exists entregador_id uuid NOT NULL;
alter table public.entrega_localizacao add column if not exists lat double precision NOT NULL;
alter table public.entrega_localizacao add column if not exists lng double precision NOT NULL;
alter table public.entrega_localizacao add column if not exists precisao real;
alter table public.entrega_localizacao add column if not exists atualizado_em timestamp with time zone NOT NULL DEFAULT now();


-- ---------------------------------------------------------------------
-- COLUNAS NOVAS EM TABELAS QUE JÁ EXISTIAM
-- ---------------------------------------------------------------------

alter table public.pedidos add column if not exists lembrete_agendado boolean NOT NULL DEFAULT false;

-- ---------------------------------------------------------------------
-- REGRAS (chaves, ligações e validações)
-- ---------------------------------------------------------------------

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

-- ---------------------------------------------------------------------
-- ÍNDICES
-- ---------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS notificacoes_nao_lidas_idx ON public.notificacoes USING btree (usuario_id) WHERE (NOT lida);
CREATE INDEX IF NOT EXISTS notificacoes_usuario_idx ON public.notificacoes USING btree (usuario_id, criada_em DESC);
CREATE INDEX IF NOT EXISTS push_inscricoes_usuario_idx ON public.push_inscricoes USING btree (usuario_id);

-- ---------------------------------------------------------------------
-- SEGURANÇA DAS TABELAS (RLS e permissões)
-- ---------------------------------------------------------------------

-- ninguém grava direto nestas tabelas: só pelas funções do banco
alter table public.notificacoes enable row level security;
alter table public.push_inscricoes enable row level security;
alter table public.entrega_localizacao enable row level security;

revoke all on table public.notificacoes from anon, authenticated;
grant select on table public.notificacoes to authenticated;
revoke all on table public.push_inscricoes from anon, authenticated;
grant select on table public.push_inscricoes to authenticated;
revoke all on table public.entrega_localizacao from anon, authenticated;

-- ---------------------------------------------------------------------
-- FUNÇÕES
-- ---------------------------------------------------------------------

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

-- ---------------------------------------------------------------------
-- GATILHOS
-- ---------------------------------------------------------------------

drop trigger if exists notif_pedido_novo on public.pedidos;
CREATE TRIGGER notif_pedido_novo AFTER INSERT ON public.pedidos FOR EACH ROW EXECUTE FUNCTION notif_pedido_novo();

drop trigger if exists notif_pedido_mudou on public.pedidos;
CREATE TRIGGER notif_pedido_mudou AFTER UPDATE OF status, mensagem_cliente ON public.pedidos FOR EACH ROW EXECUTE FUNCTION notif_pedido_mudou();

drop trigger if exists notif_avaliacao_nova on public.avaliacoes;
CREATE TRIGGER notif_avaliacao_nova AFTER INSERT ON public.avaliacoes FOR EACH ROW EXECUTE FUNCTION notif_avaliacao_nova();

drop trigger if exists apagar_local_entrega on public.pedidos;
CREATE TRIGGER apagar_local_entrega AFTER UPDATE OF status ON public.pedidos FOR EACH ROW EXECUTE FUNCTION apagar_local_entrega();

-- ---------------------------------------------------------------------
-- POLÍTICAS (quem vê o quê)
-- ---------------------------------------------------------------------

drop policy if exists "notificacoes: ver as minhas" on public.notificacoes;
create policy "notificacoes: ver as minhas" on public.notificacoes as PERMISSIVE for SELECT to authenticated using ((usuario_id = auth.uid()));

drop policy if exists "push: ver as minhas" on public.push_inscricoes;
create policy "push: ver as minhas" on public.push_inscricoes as PERMISSIVE for SELECT to authenticated using ((usuario_id = auth.uid()));

-- ---------------------------------------------------------------------
-- TEMPO REAL
-- ---------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notificacoes') then
    alter publication supabase_realtime add table public.notificacoes;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- LEMBRETE DE PEDIDO AGENDADO (pg_cron)
-- ---------------------------------------------------------------------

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

-- ---------------------------------------------------------------------
-- NOTIFICAÇÃO NO CELULAR (webhook) — configure pelo painel do Supabase
-- ---------------------------------------------------------------------

-- O gatilho "enviar-push" da tabela notificacoes chama a Edge Function enviar-push com um
-- segredo. Ele NÃO vai neste arquivo (o segredo não pode ir para o GitHub). Crie pelo painel:
--   Database > Webhooks > Create a new hook
--     nome: enviar-push · tabela: notificacoes · evento: Insert
--     tipo: Supabase Edge Functions · função: enviar-push
--     cabeçalho HTTP: x-pnc-segredo = (o mesmo valor do secret PUSH_SEGREDO)
-- Passo a passo completo no README (Notificações e localização).

reset check_function_bodies;
