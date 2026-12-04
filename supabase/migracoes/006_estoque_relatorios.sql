-- =====================================================================
-- PÃO NA CHAPA · Migração 006 — estoque relatorios
--
-- Estoque por produto (baixa no pedido, devolução no cancelamento, entrada e contagem com
-- histórico) e relatórios de vendas do painel.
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

create table if not exists public.estoque_movimentos (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  produto_id bigint NOT NULL,
  quantidade integer NOT NULL,
  tipo text NOT NULL,
  pedido_id bigint,
  usuario_id uuid,
  motivo text NOT NULL DEFAULT ''::text,
  saldo integer NOT NULL,
  criado_em timestamp with time zone NOT NULL DEFAULT now()
);

alter table public.estoque_movimentos add column if not exists id bigint NOT NULL GENERATED ALWAYS AS IDENTITY;
alter table public.estoque_movimentos add column if not exists produto_id bigint NOT NULL;
alter table public.estoque_movimentos add column if not exists quantidade integer NOT NULL;
alter table public.estoque_movimentos add column if not exists tipo text NOT NULL;
alter table public.estoque_movimentos add column if not exists pedido_id bigint;
alter table public.estoque_movimentos add column if not exists usuario_id uuid;
alter table public.estoque_movimentos add column if not exists motivo text NOT NULL DEFAULT ''::text;
alter table public.estoque_movimentos add column if not exists saldo integer NOT NULL;
alter table public.estoque_movimentos add column if not exists criado_em timestamp with time zone NOT NULL DEFAULT now();


-- ---------------------------------------------------------------------
-- COLUNAS NOVAS EM TABELAS QUE JÁ EXISTIAM
-- ---------------------------------------------------------------------

alter table public.produtos add column if not exists controla_estoque boolean NOT NULL DEFAULT false;
alter table public.produtos add column if not exists estoque integer;
alter table public.produtos add column if not exists estoque_minimo integer;
alter table public.pedidos add column if not exists estoque_baixado boolean NOT NULL DEFAULT false;

-- ---------------------------------------------------------------------
-- REGRAS (chaves, ligações e validações)
-- ---------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'estoque_movimentos_motivo_check' and conrelid = 'public.estoque_movimentos'::regclass) then
    alter table public.estoque_movimentos add constraint estoque_movimentos_motivo_check CHECK ((length(motivo) <= 200));
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'estoque_movimentos_pedido_id_fkey' and conrelid = 'public.estoque_movimentos'::regclass) then
    alter table public.estoque_movimentos add constraint estoque_movimentos_pedido_id_fkey FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE SET NULL;
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'estoque_movimentos_pkey' and conrelid = 'public.estoque_movimentos'::regclass) then
    alter table public.estoque_movimentos add constraint estoque_movimentos_pkey PRIMARY KEY (id);
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'estoque_movimentos_produto_id_fkey' and conrelid = 'public.estoque_movimentos'::regclass) then
    alter table public.estoque_movimentos add constraint estoque_movimentos_produto_id_fkey FOREIGN KEY (produto_id) REFERENCES produtos(id) ON DELETE CASCADE;
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'estoque_movimentos_quantidade_check' and conrelid = 'public.estoque_movimentos'::regclass) then
    alter table public.estoque_movimentos add constraint estoque_movimentos_quantidade_check CHECK ((quantidade <> 0));
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'estoque_movimentos_tipo_check' and conrelid = 'public.estoque_movimentos'::regclass) then
    alter table public.estoque_movimentos add constraint estoque_movimentos_tipo_check CHECK ((tipo = ANY (ARRAY['pedido'::text, 'cancelamento'::text, 'entrada'::text, 'ajuste'::text])));
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'estoque_movimentos_usuario_id_fkey' and conrelid = 'public.estoque_movimentos'::regclass) then
    alter table public.estoque_movimentos add constraint estoque_movimentos_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES auth.users(id) ON DELETE SET NULL;
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'produtos_estoque_ok' and conrelid = 'public.produtos'::regclass) then
    alter table public.produtos add constraint produtos_estoque_ok CHECK ((((estoque IS NULL) OR (estoque >= 0)) AND ((estoque_minimo IS NULL) OR (estoque_minimo >= 0)) AND ((NOT controla_estoque) OR (estoque IS NOT NULL))));
  end if;
end $$;

-- ---------------------------------------------------------------------
-- ÍNDICES
-- ---------------------------------------------------------------------

CREATE UNIQUE INDEX IF NOT EXISTS estoque_mov_pedido_idx ON public.estoque_movimentos USING btree (pedido_id, produto_id, tipo) WHERE (pedido_id IS NOT NULL);
CREATE INDEX IF NOT EXISTS estoque_mov_produto_idx ON public.estoque_movimentos USING btree (produto_id, criado_em DESC);

-- ---------------------------------------------------------------------
-- SEGURANÇA DAS TABELAS (RLS e permissões)
-- ---------------------------------------------------------------------

-- ninguém grava direto nestas tabelas: só pelas funções do banco
alter table public.estoque_movimentos enable row level security;

revoke all on table public.estoque_movimentos from anon, authenticated;
grant select on table public.estoque_movimentos to anon;
grant select on table public.estoque_movimentos to authenticated;

-- ---------------------------------------------------------------------
-- FUNÇÕES
-- ---------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.admin_estoque_lista()
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  return coalesce((
    select json_agg(json_build_object(
      'id', p.id, 'nome', p.nome, 'categoria', c.nome, 'ativo', p.ativo, 'disponivel', p.disponivel,
      'controla_estoque', p.controla_estoque, 'estoque', p.estoque, 'estoque_minimo', p.estoque_minimo,
      'vendidos_7d', (select coalesce(-sum(m.quantidade), 0) from public.estoque_movimentos m
                      where m.produto_id = p.id and m.tipo in ('pedido', 'cancelamento') and m.criado_em > now() - interval '7 days')
    ) order by p.controla_estoque desc, c.ordem nulls last, p.ordem, p.nome)
    from public.produtos p
    left join public.categorias c on c.id = p.categoria_id
  ), '[]'::json);
end;
$function$
;
revoke all on function public.admin_estoque_lista() from public, anon, authenticated;
grant execute on function public.admin_estoque_lista() to authenticated;

CREATE OR REPLACE FUNCTION public.admin_estoque_config(p_produto bigint, p_controla boolean, p_estoque_inicial integer, p_minimo integer)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v public.produtos;
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  select * into v from public.produtos where id = p_produto for update;
  if not found then
    raise exception 'Produto não encontrado.';
  end if;
  if p_minimo is not null and p_minimo < 0 then
    raise exception 'O aviso de estoque baixo não pode ser negativo.';
  end if;

  if coalesce(p_controla, false) and not v.controla_estoque then
    if p_estoque_inicial is null or p_estoque_inicial < 0 then
      raise exception 'Informe quantas unidades você tem agora (0 ou mais).';
    end if;
    update public.produtos set controla_estoque = true, estoque = p_estoque_inicial, estoque_minimo = p_minimo where id = p_produto;
    insert into public.estoque_movimentos (produto_id, quantidade, tipo, usuario_id, motivo, saldo)
    select p_produto, p_estoque_inicial, 'ajuste', auth.uid(), 'Início do controle de estoque', p_estoque_inicial
    where p_estoque_inicial <> 0;
  elsif not coalesce(p_controla, false) then
    update public.produtos set controla_estoque = false, estoque_minimo = p_minimo where id = p_produto;
  else
    update public.produtos set estoque_minimo = p_minimo where id = p_produto;
  end if;
  return json_build_object('id', p_produto);
end;
$function$
;
revoke all on function public.admin_estoque_config(bigint,boolean,integer,integer) from public, anon, authenticated;
grant execute on function public.admin_estoque_config(bigint,boolean,integer,integer) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_estoque_movimentar(p_produto bigint, p_tipo text, p_quantidade integer, p_motivo text DEFAULT ''::text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v public.produtos;
  v_novo int;
  v_dif int;
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  select * into v from public.produtos where id = p_produto for update;
  if not found then
    raise exception 'Produto não encontrado.';
  end if;
  if not v.controla_estoque then
    raise exception 'Ligue o controle de estoque deste produto primeiro.';
  end if;
  if p_tipo = 'entrada' then
    if p_quantidade is null or p_quantidade < 1 then
      raise exception 'Informe quantas unidades chegaram (1 ou mais).';
    end if;
    v_novo := v.estoque + p_quantidade;
  elsif p_tipo = 'ajuste' then
    if p_quantidade is null or p_quantidade < 0 then
      raise exception 'Informe a quantidade contada (0 ou mais).';
    end if;
    v_novo := p_quantidade;
  else
    raise exception 'Escolha entrada ou ajuste.';
  end if;
  v_dif := v_novo - v.estoque;
  if v_dif = 0 then
    return json_build_object('id', p_produto, 'estoque', v_novo);
  end if;
  update public.produtos set estoque = v_novo where id = p_produto;
  insert into public.estoque_movimentos (produto_id, quantidade, tipo, usuario_id, motivo, saldo)
  values (p_produto, v_dif, p_tipo, auth.uid(), left(trim(coalesce(p_motivo, '')), 200), v_novo);
  return json_build_object('id', p_produto, 'estoque', v_novo);
end;
$function$
;
revoke all on function public.admin_estoque_movimentar(bigint,text,integer,text) from public, anon, authenticated;
grant execute on function public.admin_estoque_movimentar(bigint,text,integer,text) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_estoque_historico(p_produto bigint)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  return coalesce((
    select json_agg(x order by x.criado_em desc) from (
      select m.quantidade, m.tipo, m.motivo, m.saldo, m.criado_em, pe.codigo as pedido
      from public.estoque_movimentos m
      left join public.pedidos pe on pe.id = m.pedido_id
      where m.produto_id = p_produto
      order by m.criado_em desc
      limit 60
    ) x
  ), '[]'::json);
end;
$function$
;
revoke all on function public.admin_estoque_historico(bigint) from public, anon, authenticated;
grant execute on function public.admin_estoque_historico(bigint) to authenticated;

CREATE OR REPLACE FUNCTION public.estoque_ao_cancelar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v record;
  v_saldo int;
begin
  if new.status = 'cancelado' and old.status <> 'cancelado' and new.estoque_baixado then
    for v in
      select m.produto_id, -m.quantidade as qtd
      from public.estoque_movimentos m
      where m.pedido_id = new.id and m.tipo = 'pedido'
        and not exists (select 1 from public.estoque_movimentos d
                        where d.pedido_id = new.id and d.produto_id = m.produto_id and d.tipo = 'cancelamento')
    loop
      update public.produtos set estoque = coalesce(estoque, 0) + v.qtd
       where id = v.produto_id and controla_estoque
      returning estoque into v_saldo;
      if found then
        insert into public.estoque_movimentos (produto_id, quantidade, tipo, pedido_id, usuario_id, motivo, saldo)
        values (v.produto_id, v.qtd, 'cancelamento', new.id, auth.uid(), 'Pedido #' || new.codigo || ' cancelado', v_saldo)
        on conflict do nothing;
      end if;
    end loop;
  end if;
  return new;
end;
$function$
;
revoke all on function public.estoque_ao_cancelar() from public, anon, authenticated;
grant execute on function public.estoque_ao_cancelar() to public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_relatorio(p_inicio date, p_fim date)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  if p_inicio is null or p_fim is null or p_fim < p_inicio then
    raise exception 'Escolha um período válido.';
  end if;
  if p_fim - p_inicio > 400 then
    raise exception 'Escolha um período de até 400 dias.';
  end if;

  return (
    with ped as (
      select p.*, (p.criado_em at time zone 'America/Sao_Paulo')::date as dia
      from public.pedidos p
      where (p.criado_em at time zone 'America/Sao_Paulo')::date between p_inicio and p_fim
    ),
    vend as (select * from ped where status = 'entregue')
    select json_build_object(
      'inicio', p_inicio,
      'fim', p_fim,
      'resumo', (select json_build_object(
        'pedidos', count(*),
        -- gorjeta é do entregador: não entra no faturamento da loja
        'faturamento', coalesce(sum(total - gorjeta), 0),
        'ticket_medio', case when count(*) > 0 then round(sum(total - gorjeta) / count(*), 2) else 0 end,
        'produtos', coalesce(sum(subtotal), 0),
        'taxas', coalesce(sum(taxa_entrega), 0),
        'desconto_cupons', coalesce(sum(desconto), 0),
        'desconto_pontos', coalesce(sum(desconto_pontos), 0),
        'desconto_indicacao', coalesce(sum(desconto_indicacao), 0),
        'gorjetas', coalesce(sum(gorjeta), 0),
        'agendados', count(*) filter (where agendado_para is not null),
        'entregas', count(*) filter (where tipo = 'entrega'),
        'retiradas', count(*) filter (where tipo = 'retirada')
      ) from vend),
      'outros', (select json_build_object(
        'cancelados', count(*) filter (where status = 'cancelado'),
        'cancelados_valor', coalesce(sum(total) filter (where status = 'cancelado'), 0),
        'em_andamento', count(*) filter (where status not in ('entregue', 'cancelado'))
      ) from ped),
      'por_dia', (select coalesce(json_agg(json_build_object('dia', d.dia::date, 'pedidos', coalesce(v.pedidos, 0), 'faturamento', coalesce(v.faturamento, 0)) order by d.dia), '[]'::json)
        from generate_series(p_inicio, p_fim, interval '1 day') as d(dia)
        left join (select dia, count(*) as pedidos, sum(total - gorjeta) as faturamento from vend group by dia) v on v.dia = d.dia::date),
      'produtos', (select coalesce(json_agg(x order by x.quantidade desc, x.valor desc), '[]'::json) from (
        select i.produto_id, max(i.nome) as nome, sum(i.quantidade) as quantidade, sum(i.total) as valor
        from public.pedido_itens i join vend on vend.id = i.pedido_id
        group by i.produto_id, case when i.produto_id is null then i.nome end
      ) x),
      'pagamentos', (select coalesce(json_agg(x order by x.valor desc), '[]'::json) from (
        select pagamento, count(*) as pedidos, sum(total) as valor from vend group by pagamento
      ) x),
      'cupons', (select coalesce(json_agg(x order by x.desconto desc), '[]'::json) from (
        select cupom_codigo as codigo, count(*) as usos, sum(desconto) as desconto
        from vend where cupom_codigo is not null and desconto > 0 group by cupom_codigo
      ) x)
    )
  );
end;
$function$
;
revoke all on function public.admin_relatorio(date,date) from public, anon, authenticated;
grant execute on function public.admin_relatorio(date,date) to authenticated;

-- ---------------------------------------------------------------------
-- GATILHOS
-- ---------------------------------------------------------------------

drop trigger if exists estoque_cancelamento on public.pedidos;
CREATE TRIGGER estoque_cancelamento AFTER UPDATE OF status ON public.pedidos FOR EACH ROW EXECUTE FUNCTION estoque_ao_cancelar();

-- ---------------------------------------------------------------------
-- POLÍTICAS (quem vê o quê)
-- ---------------------------------------------------------------------

drop policy if exists "estoque_mov: admin ve" on public.estoque_movimentos;
create policy "estoque_mov: admin ve" on public.estoque_movimentos as PERMISSIVE for SELECT to authenticated using (eh_admin());

reset check_function_bodies;
