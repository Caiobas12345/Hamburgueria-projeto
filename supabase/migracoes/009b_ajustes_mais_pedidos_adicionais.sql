-- =====================================================================
-- PÃO NA CHAPA · Migração 009b — Ajustes feitos direto no banco
--
-- Registra duas mudanças que foram feitas no Supabase depois da 009 e que
-- não estavam em nenhum arquivo (reconstruídas do banco em 04/12/2026):
--   1. mais_pedidos: os "mais pedidos" da vitrine contam só produtos ativos,
--      dos últimos 60 dias, e devolvem no máximo 24.
--   2. Política "adicionais: ver": o público vê só os adicionais disponíveis;
--      o admin vê todos.
--
-- Rode depois da 009_fundo_padrao.sql. Pode rodar de novo sem estragar nada.
-- (O fundo decorativo fica na 009_fundo_padrao.sql, a original. A correção da
--  sincroniza_perfil fica na 010.)
-- =====================================================================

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
