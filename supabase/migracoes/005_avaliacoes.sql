-- =====================================================================
-- PÃO NA CHAPA · Migração 005 — avaliacoes
--
-- Avaliações depois da entrega: nota e comentário do pedido, estrelas por produto e para o
-- entregador. Comentários só aparecem no site depois que a loja aprova no painel.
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

alter table public.avaliacoes add column if not exists id bigint NOT NULL GENERATED ALWAYS AS IDENTITY;
alter table public.avaliacoes add column if not exists pedido_id bigint NOT NULL;
alter table public.avaliacoes add column if not exists usuario_id uuid NOT NULL;
alter table public.avaliacoes add column if not exists entregador_id uuid;
alter table public.avaliacoes add column if not exists nota integer NOT NULL;
alter table public.avaliacoes add column if not exists comentario text NOT NULL DEFAULT ''::text;
alter table public.avaliacoes add column if not exists nota_entregador integer;
alter table public.avaliacoes add column if not exists aprovada boolean NOT NULL DEFAULT false;
alter table public.avaliacoes add column if not exists moderada_em timestamp with time zone;
alter table public.avaliacoes add column if not exists moderada_por uuid;
alter table public.avaliacoes add column if not exists criado_em timestamp with time zone NOT NULL DEFAULT now();

create table if not exists public.avaliacao_produtos (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  avaliacao_id bigint NOT NULL,
  produto_id bigint NOT NULL,
  nota integer NOT NULL
);

alter table public.avaliacao_produtos add column if not exists id bigint NOT NULL GENERATED ALWAYS AS IDENTITY;
alter table public.avaliacao_produtos add column if not exists avaliacao_id bigint NOT NULL;
alter table public.avaliacao_produtos add column if not exists produto_id bigint NOT NULL;
alter table public.avaliacao_produtos add column if not exists nota integer NOT NULL;


-- ---------------------------------------------------------------------
-- REGRAS (chaves, ligações e validações)
-- ---------------------------------------------------------------------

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

-- ---------------------------------------------------------------------
-- ÍNDICES
-- ---------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS avaliacoes_aprovadas_idx ON public.avaliacoes USING btree (aprovada, criado_em DESC);
CREATE INDEX IF NOT EXISTS avaliacoes_entregador_idx ON public.avaliacoes USING btree (entregador_id) WHERE (nota_entregador IS NOT NULL);
CREATE INDEX IF NOT EXISTS avaliacao_produtos_produto_idx ON public.avaliacao_produtos USING btree (produto_id);

-- ---------------------------------------------------------------------
-- SEGURANÇA DAS TABELAS (RLS e permissões)
-- ---------------------------------------------------------------------

-- ninguém grava direto nestas tabelas: só pelas funções do banco
alter table public.avaliacoes enable row level security;
alter table public.avaliacao_produtos enable row level security;

revoke all on table public.avaliacoes from anon, authenticated;
grant select on table public.avaliacoes to anon;
grant select on table public.avaliacoes to authenticated;
revoke all on table public.avaliacao_produtos from anon, authenticated;
grant select on table public.avaliacao_produtos to anon;
grant select on table public.avaliacao_produtos to authenticated;

-- ---------------------------------------------------------------------
-- FUNÇÕES
-- ---------------------------------------------------------------------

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

-- ---------------------------------------------------------------------
-- POLÍTICAS (quem vê o quê)
-- ---------------------------------------------------------------------

drop policy if exists "avaliacoes: ver" on public.avaliacoes;
create policy "avaliacoes: ver" on public.avaliacoes as PERMISSIVE for SELECT to authenticated using (((usuario_id = auth.uid()) OR eh_admin()));

drop policy if exists "avaliacao_produtos: ver" on public.avaliacao_produtos;
create policy "avaliacao_produtos: ver" on public.avaliacao_produtos as PERMISSIVE for SELECT to authenticated using ((EXISTS ( SELECT 1
   FROM avaliacoes a
  WHERE ((a.id = avaliacao_produtos.avaliacao_id) AND ((a.usuario_id = auth.uid()) OR eh_admin())))));

reset check_function_bodies;
