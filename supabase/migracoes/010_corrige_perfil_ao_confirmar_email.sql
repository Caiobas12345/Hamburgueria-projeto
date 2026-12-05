-- =====================================================================
-- PÃO NA CHAPA · Migração 010 — Corrige o perfil ao confirmar ou trocar o e-mail
--
-- Problema: a função sincroniza_perfil (gatilho ao_salvar_usuario em auth.users)
-- roda quando o usuário confirma ou troca o e-mail. A versão anterior devolvia
-- para "cliente" qualquer pessoa que não fosse admin. Assim, um entregador ou
-- alguém da cozinha perdia o perfil sem aviso e sem registro no histórico.
--
-- Correção: o perfil atual é mantido. Só muda em dois casos:
--   - o e-mail confirmado está em admins_autorizados  -> vira admin;
--   - a pessoa era admin e saiu de admins_autorizados -> volta a ser cliente.
--
-- Rode no SQL Editor do Supabase, depois da 009. Pode rodar de novo sem estragar nada.
-- =====================================================================

create or replace function public.sincroniza_perfil()
returns trigger
language plpgsql
security definer
set search_path to 'pg_catalog'
as $function$
declare
  v_admin boolean;
begin
  v_admin :=
    new.email_confirmed_at is not null
    and exists (
      select 1 from public.admins_autorizados a
      where a.email = lower(new.email)
    );

  insert into public.perfis (id, nome, telefone, email, papel)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'nome', new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 120),
    left(coalesce(new.raw_user_meta_data ->> 'telefone', ''), 30),
    lower(new.email),
    case when v_admin then 'admin' else 'cliente' end
  )
  on conflict (id) do update
  set
    email = excluded.email,
    nome = case when public.perfis.nome = '' then excluded.nome else public.perfis.nome end,
    telefone = case when public.perfis.telefone = '' then excluded.telefone else public.perfis.telefone end,
    -- mantém entregador e cozinha; só promove ou rebaixa o admin conforme a lista autorizada
    papel = case
      when v_admin then 'admin'
      when public.perfis.papel = 'admin' then 'cliente'
      else public.perfis.papel
    end;

  return new;
end;
$function$;
