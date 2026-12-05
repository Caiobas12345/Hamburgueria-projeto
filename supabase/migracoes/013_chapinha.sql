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
