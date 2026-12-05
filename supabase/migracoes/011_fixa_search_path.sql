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
