-- =====================================================================
-- PÃO NA CHAPA · Migração 009 — fundo e ajustes
--
-- Fundo decorativo de ícones (cor, força e tamanho pelo painel) e ajustes feitos direto no
-- banco depois das outras migrações: sincroniza_perfil, mais_pedidos e a política
-- "adicionais: ver" (só adicionais disponíveis para o público).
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
-- COLUNAS NOVAS EM TABELAS QUE JÁ EXISTIAM
-- ---------------------------------------------------------------------

alter table public.configuracoes add column if not exists fundo_ativo boolean NOT NULL DEFAULT true;
alter table public.configuracoes add column if not exists fundo_cor text NOT NULL DEFAULT '#D7261E'::text;
alter table public.configuracoes add column if not exists fundo_forca integer NOT NULL DEFAULT 14;
alter table public.configuracoes add column if not exists fundo_tamanho integer NOT NULL DEFAULT 520;

-- ---------------------------------------------------------------------
-- REGRAS (chaves, ligações e validações)
-- ---------------------------------------------------------------------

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

-- ---------------------------------------------------------------------
-- FUNÇÕES
-- ---------------------------------------------------------------------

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
      else 'cliente'
    end;

  return new;
end;
$function$
;
revoke all on function public.sincroniza_perfil() from public, anon, authenticated;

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

-- ---------------------------------------------------------------------
-- POLÍTICAS (quem vê o quê)
-- ---------------------------------------------------------------------

drop policy if exists "adicionais: ver" on public.adicionais;
create policy "adicionais: ver" on public.adicionais as PERMISSIVE for SELECT to public using ((disponivel OR eh_admin()));

reset check_function_bodies;
