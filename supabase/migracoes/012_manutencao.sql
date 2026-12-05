-- =====================================================================
-- PÃO NA CHAPA · 012 · Manutenção
-- 1) Modo manutenção: duas colunas novas em configuracoes (o painel liga e desliga).
-- 2) erros_site: guarda os erros que acontecem no navegador dos clientes.
--    Erros iguais viram uma linha só (com contador), para a tabela não encher.
-- 3) registrar_erro_site(): única porta de entrada dos erros (o site chama pela API).
--    Avisa os admins pelo sino e no celular, no máximo 1 aviso a cada 30 minutos.
-- Pode rodar mais de uma vez sem problema (idempotente).
-- =====================================================================
set check_function_bodies = off;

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
