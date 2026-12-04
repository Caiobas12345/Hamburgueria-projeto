-- =====================================================================
-- PÃO NA CHAPA · Migração 002b — Troca o sistema de entregadores antigo pelo atual
--
-- QUANDO USAR: só em bancos que rodaram uma "003 de entregadores antiga" (a versão com
-- as tabelas pedido_entregas, entrega_codigos e entregador_auditoria). Num banco novo,
-- este arquivo não faz nada. Rode ANTES da 003. Pode rodar de novo sem estragar nada.
-- Também pode rodar depois da 003 (ou de todas), para limpar restos do sistema antigo.
--
-- O que faz:
--   1. Remove as funções, gatilhos e políticas do sistema antigo.
--   2. Adapta o perfil do entregador: "sobre_mim" vira "sobre" e "veiculo" vira
--      "veiculo_tipo" (o texto é copiado antes de a coluna antiga sair).
--   3. Adapta os cursos: "titulo" vira "nome" e "criado_por" vira "adicionado_por".
--   4. Remove a coluna pedidos.entregador_aceito_em (o sistema atual usa entregador_pegou_em).
--   5. Apaga as tabelas antigas SÓ SE estiverem vazias. Se tiverem dados, elas ficam e o
--      Supabase mostra um aviso (NOTICE); nada é perdido.
-- NÃO mexe em: pedidos, clientes, produtos, status, cozinha nem nas funções atuais.
-- O bucket "entregadores" do Storage fica (o Supabase não deixa apagar bucket por SQL);
-- ele não é usado: as fotos ficam em midia/entregadores/<id>.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. GATILHOS, FUNÇÕES E POLÍTICAS DO SISTEMA ANTIGO
-- ---------------------------------------------------------------------
drop trigger if exists valida_saida_entrega on public.pedidos;
drop trigger if exists fecha_atribuicao on public.pedidos;

drop function if exists public.trg_valida_saida_entrega();
drop function if exists public.trg_fecha_atribuicao();
drop function if exists public.entregador_pedidos_disponiveis();
drop function if exists public.entregador_minhas_entregas(boolean);
drop function if exists public.entregador_resumo();
drop function if exists public.entregador_aceitar_pedido(bigint);
drop function if exists public.entregador_marcar_saida(bigint);
drop function if exists public.entregador_confirmar_entrega(bigint, text, text);
drop function if exists public.entregador_meu_perfil();
drop function if exists public.entregador_salvar_perfil(text, text, text);
drop function if exists public.perfil_publico_entregador(bigint);
drop function if exists public.cliente_gerar_qr_entrega(bigint);
drop function if exists public.admin_listar_entregadores();
drop function if exists public.admin_curso_salvar(uuid, text, text, date, bigint);
drop function if exists public.admin_curso_remover(bigint);
drop function if exists public.admin_entregador_limpar(uuid, text, text);
drop function if exists public.admin_atribuir_entrega(bigint, uuid, text);
drop function if exists public.entregador_total_entregas(uuid);
drop function if exists public.entregador_cursos_json(uuid);
drop function if exists public.audita_entregador(uuid, bigint, text, text);
drop function if exists public.hash_entrega(text);

do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    drop policy if exists "entregadores: ver" on storage.objects;
    drop policy if exists "entregadores: envia a propria foto" on storage.objects;
    drop policy if exists "entregadores: altera a propria foto" on storage.objects;
    drop policy if exists "entregadores: apaga foto" on storage.objects;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 2. PERFIL DO ENTREGADOR: sobre_mim -> sobre, veiculo -> veiculo_tipo
-- ---------------------------------------------------------------------
do $$
begin
  if to_regclass('public.entregador_perfis') is null then
    return;
  end if;

  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'entregador_perfis' and column_name = 'sobre_mim') then
    alter table public.entregador_perfis add column if not exists sobre text not null default '';
    update public.entregador_perfis set sobre = left(coalesce(sobre_mim, ''), 400)
     where coalesce(sobre, '') = '' and coalesce(sobre_mim, '') <> '';
    alter table public.entregador_perfis drop column sobre_mim;
  end if;

  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'entregador_perfis' and column_name = 'veiculo') then
    alter table public.entregador_perfis add column if not exists veiculo_tipo text not null default '';
    update public.entregador_perfis set veiculo_tipo = veiculo
     where coalesce(veiculo_tipo, '') = '' and veiculo in ('moto', 'bicicleta', 'carro');
    alter table public.entregador_perfis drop column veiculo;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 3. CURSOS: titulo -> nome, criado_por -> adicionado_por
-- ---------------------------------------------------------------------
do $$
begin
  if to_regclass('public.entregador_cursos') is null then
    return;
  end if;

  alter table public.entregador_cursos drop constraint if exists entregador_cursos_titulo_check;
  alter table public.entregador_cursos drop constraint if exists entregador_cursos_instituicao_check;

  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'entregador_cursos' and column_name = 'titulo') then
    if exists (select 1 from information_schema.columns
               where table_schema = 'public' and table_name = 'entregador_cursos' and column_name = 'nome') then
      update public.entregador_cursos set nome = titulo where nome is null or nome = '';
      alter table public.entregador_cursos drop column titulo;
    else
      alter table public.entregador_cursos rename column titulo to nome;
    end if;
  end if;

  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'entregador_cursos' and column_name = 'criado_por') then
    alter table public.entregador_cursos
      add column if not exists adicionado_por uuid references auth.users (id) on delete set null;
    update public.entregador_cursos set adicionado_por = criado_por where adicionado_por is null;
    alter table public.entregador_cursos drop column criado_por;
  end if;

  alter table public.entregador_cursos drop column if exists atualizado_em;
end $$;

-- ---------------------------------------------------------------------
-- 4. COLUNA ANTIGA EM PEDIDOS
-- ---------------------------------------------------------------------
alter table public.pedidos drop column if exists entregador_aceito_em;

-- ---------------------------------------------------------------------
-- 5. TABELAS ANTIGAS (só saem se estiverem vazias)
-- ---------------------------------------------------------------------
do $$
declare
  v_t text;
  v_n bigint;
begin
  foreach v_t in array array['entregador_auditoria', 'entrega_codigos', 'pedido_entregas'] loop
    if to_regclass('public.' || v_t) is not null then
      execute format('select count(*) from public.%I', v_t) into v_n;
      if v_n = 0 then
        execute format('drop table public.%I', v_t);
      else
        raise notice 'A tabela antiga % tem % registro(s) e foi mantida.', v_t, v_n;
      end if;
    end if;
  end loop;
end $$;

-- conferência: as 3 contagens devem ser 0
select
  (select count(*) from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname in ('trg_fecha_atribuicao', 'trg_valida_saida_entrega', 'entregador_aceitar_pedido',
                      'cliente_gerar_qr_entrega', 'perfil_publico_entregador', 'audita_entregador')) as funcoes_antigas,
  (select count(*) from pg_trigger
    where tgname in ('valida_saida_entrega', 'fecha_atribuicao') and not tgisinternal) as gatilhos_antigos,
  (select count(*) from information_schema.columns
    where table_schema = 'public'
      and ((table_name = 'pedidos' and column_name = 'entregador_aceito_em')
        or (table_name = 'entregador_perfis' and column_name in ('sobre_mim', 'veiculo'))
        or (table_name = 'entregador_cursos' and column_name in ('titulo', 'criado_por')))) as colunas_antigas;
