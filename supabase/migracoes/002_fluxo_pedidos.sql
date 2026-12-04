-- =====================================================================
-- PÃO NA CHAPA · Migração 002 — Fluxo de pedidos, cozinha e pedido duplicado
--
-- Rode este arquivo UMA vez no SQL Editor do MESMO projeto Supabase,
-- DEPOIS da migração 001. Pode rodar de novo sem estragar nada.
--
-- O que faz (não apaga pedidos, itens, clientes nem produtos):
--   1. Os 10 status do pedido e a conversão dos pedidos antigos:
--        recebido -> aguardando_confirmacao · pronto_retirada -> pronto · concluido -> entregue
--   2. Quem pode mudar cada status (admin, cozinha, cliente) é conferido no banco,
--      pela função mudar_status_pedido. Ninguém muda o status direto na tabela.
--   3. O histórico do pedido passa a guardar quem fez cada mudança.
--   4. Proteção contra pedido duplicado (clique duplo ou internet lenta).
--   5. Lista da cozinha sem dados pessoais do cliente (sem telefone, endereço ou valores).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. STATUS
-- ---------------------------------------------------------------------
alter table public.pedidos drop constraint if exists pedidos_status_check;

-- converte os pedidos antigos sem gerar histórico falso
alter table public.pedidos disable trigger ao_atualizar_pedido;
update public.pedidos set status = 'aguardando_confirmacao' where status = 'recebido';
update public.pedidos set status = 'pronto' where status = 'pronto_retirada';
update public.pedidos set status = 'entregue' where status = 'concluido';
alter table public.pedidos enable trigger ao_atualizar_pedido;

update public.pedido_eventos set status = 'aguardando_confirmacao' where status = 'recebido';
update public.pedido_eventos set status = 'pronto' where status = 'pronto_retirada';
update public.pedido_eventos set status = 'entregue' where status = 'concluido';

alter table public.pedidos
  add constraint pedidos_status_check check (status in (
    'aguardando_confirmacao', 'aguardando_pagamento', 'pagamento_aprovado', 'confirmado',
    'em_preparo', 'pronto', 'aguardando_entregador', 'saiu_entrega', 'entregue', 'cancelado'
  ));
alter table public.pedidos alter column status set default 'aguardando_confirmacao';

alter table public.pedidos add column if not exists cancelado_motivo text not null default '';
alter table public.pedidos add column if not exists chave_idempotencia uuid;

create unique index if not exists pedidos_chave_idx
  on public.pedidos (usuario_id, chave_idempotencia) where chave_idempotencia is not null;

-- ---------------------------------------------------------------------
-- 2. HISTÓRICO COM AUTOR
-- ---------------------------------------------------------------------
alter table public.pedido_eventos add column if not exists autor_id uuid references auth.users (id) on delete set null;
alter table public.pedido_eventos add column if not exists autor_papel text not null default '';

create or replace function public.registra_evento_pedido()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from old.status or new.mensagem_cliente is distinct from old.mensagem_cliente then
    new.atualizado_em := now();
    insert into public.pedido_eventos (pedido_id, status, mensagem, autor_id, autor_papel)
    values (new.id, new.status,
            case when new.mensagem_cliente is distinct from old.mensagem_cliente then new.mensagem_cliente else '' end,
            auth.uid(),
            coalesce((select papel from public.perfis where id = auth.uid()), ''));
  end if;
  return new;
end;
$$;

-- o status só muda pela função mudar_status_pedido (o admin continua podendo mandar recado)
revoke update on public.pedidos from authenticated, anon;
grant update (mensagem_cliente) on public.pedidos to authenticated;

-- ---------------------------------------------------------------------
-- 3. MUDAR STATUS (regras por perfil, tudo no banco)
-- ---------------------------------------------------------------------
create or replace function public.mudar_status_pedido(
  p_pedido bigint,
  p_status text,
  p_motivo text default ''
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_papel text := public.meu_papel();
  v_ped public.pedidos;
  v_pix boolean;
  v_permitidos text[];
  v_pode boolean := false;
  v_motivo text := left(trim(coalesce(p_motivo, '')), 300);
begin
  if v_papel is null then
    raise exception 'Entre na sua conta para continuar.';
  end if;

  select * into v_ped from public.pedidos where id = p_pedido for update;
  if not found then
    raise exception 'Pedido não encontrado.';
  end if;

  if v_ped.status in ('entregue', 'cancelado') then
    raise exception 'Este pedido já foi finalizado.';
  end if;

  v_pix := v_ped.pagamento = 'pix';

  -- próximos status possíveis a partir do atual
  v_permitidos := case v_ped.status
    when 'aguardando_confirmacao' then
      case when v_pix then array['aguardando_pagamento', 'cancelado'] else array['confirmado', 'cancelado'] end
    when 'aguardando_pagamento' then array['pagamento_aprovado', 'cancelado']
    when 'pagamento_aprovado' then array['em_preparo', 'cancelado']
    when 'confirmado' then array['em_preparo', 'cancelado']
    when 'em_preparo' then array['pronto', 'cancelado']
    when 'pronto' then
      case when v_ped.tipo = 'entrega' then array['aguardando_entregador', 'cancelado'] else array['entregue', 'cancelado'] end
    when 'aguardando_entregador' then array['saiu_entrega', 'cancelado']
    when 'saiu_entrega' then array['entregue', 'cancelado']
    else array[]::text[]
  end;

  if p_status is null or not (p_status = any (v_permitidos)) then
    raise exception 'Não é possível mudar este pedido para essa etapa agora.';
  end if;

  -- quem pode fazer o quê
  if v_papel = 'admin' then
    v_pode := true;
  elsif v_papel = 'cozinha' then
    v_pode := (v_ped.status in ('confirmado', 'pagamento_aprovado') and p_status = 'em_preparo')
           or (v_ped.status = 'em_preparo' and p_status = 'pronto')
           or (v_ped.status = 'pronto' and v_ped.tipo = 'retirada' and p_status = 'entregue');
  elsif v_ped.usuario_id = auth.uid() then
    -- o próprio cliente só cancela antes de a loja aceitar o pedido / receber o pagamento
    v_pode := p_status = 'cancelado' and v_ped.status in ('aguardando_confirmacao', 'aguardando_pagamento');
  end if;

  if not v_pode then
    raise exception 'Você não tem permissão para fazer esta alteração no pedido.';
  end if;

  if p_status = 'cancelado' then
    update public.pedidos set status = 'cancelado',
           cancelado_motivo = case when v_motivo <> '' then v_motivo
                                   when v_ped.usuario_id = auth.uid() and v_papel <> 'admin' then 'Cancelado pelo cliente'
                                   else 'Cancelado pela hamburgueria' end
     where id = p_pedido;
  else
    update public.pedidos set status = p_status where id = p_pedido;
  end if;

  -- entrega pronta já fica aguardando entregador (as duas etapas ficam no histórico)
  if p_status = 'pronto' and v_ped.tipo = 'entrega' then
    update public.pedidos set status = 'aguardando_entregador' where id = p_pedido;
    p_status := 'aguardando_entregador';
  end if;

  return json_build_object('id', p_pedido, 'status', p_status);
end;
$$;

revoke all on function public.mudar_status_pedido(bigint, text, text) from public, anon;
grant execute on function public.mudar_status_pedido(bigint, text, text) to authenticated;

-- ---------------------------------------------------------------------
-- 4. CRIAR PEDIDO com proteção contra duplicado (p_chave)
--    Mesmo cálculo de preço de antes; o pedido começa em "aguardando_confirmacao".
-- ---------------------------------------------------------------------
drop function if exists public.criar_pedido(jsonb, text, jsonb, text, numeric, text, text, text);

create or replace function public.criar_pedido(
  p_itens jsonb,
  p_tipo text,
  p_endereco jsonb,
  p_pagamento text,
  p_troco_para numeric,
  p_observacoes text,
  p_nome text,
  p_telefone text,
  p_chave uuid default null
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_cfg public.configuracoes;
  v_item jsonb;
  v_prod public.produtos;
  v_qtd int;
  v_base numeric(10, 2);
  v_tam text;
  v_tam_preco numeric(10, 2);
  v_add_ids bigint[];
  v_adds jsonb;
  v_add_total numeric(10, 2);
  v_removidos text[];
  v_unit numeric(10, 2);
  v_subtotal numeric(10, 2) := 0;
  v_taxa numeric(10, 2) := 0;
  v_total numeric(10, 2);
  v_bairro text;
  v_tem_bairros boolean;
  v_endereco jsonb;
  v_pedido public.pedidos;
  v_linhas jsonb := '[]';
  v_agora timestamp := (now() at time zone 'America/Sao_Paulo');
  v_aberto boolean;
  v_email text;
begin
  if v_uid is null then
    raise exception 'Entre na sua conta para finalizar o pedido.';
  end if;

  -- mesmo pedido enviado de novo (clique duplo, internet lenta): devolve o que já foi criado
  if p_chave is not null then
    select * into v_pedido from public.pedidos where usuario_id = v_uid and chave_idempotencia = p_chave;
    if found then
      return json_build_object('id', v_pedido.id, 'codigo', v_pedido.codigo, 'total', v_pedido.total, 'repetido', true);
    end if;
  end if;

  select * into v_cfg from public.configuracoes where id = 1;

  if not v_cfg.aceitando_pedidos then
    raise exception 'A loja não está recebendo pedidos agora.';
  end if;

  if jsonb_array_length(v_cfg.horarios) > 0 then
    select exists (
      select 1 from jsonb_array_elements(v_cfg.horarios) h
      where (
        (h ->> 'abre')::time <= (h ->> 'fecha')::time
        and (h ->> 'dia')::int = extract(dow from v_agora)::int
        and v_agora::time between (h ->> 'abre')::time and (h ->> 'fecha')::time
      ) or (
        (h ->> 'abre')::time > (h ->> 'fecha')::time
        and (
          ((h ->> 'dia')::int = extract(dow from v_agora)::int and v_agora::time >= (h ->> 'abre')::time)
          or ((h ->> 'dia')::int = (extract(dow from v_agora)::int + 6) % 7 and v_agora::time <= (h ->> 'fecha')::time)
        )
      )
    ) into v_aberto;

    if not v_aberto then
      raise exception 'Estamos fechados agora. Confira nossos horários.';
    end if;
  end if;

  if p_tipo = 'entrega' and not v_cfg.entrega_ativa then
    raise exception 'Entrega indisponível no momento.';
  elsif p_tipo = 'retirada' and not v_cfg.retirada_ativa then
    raise exception 'Retirada indisponível no momento.';
  elsif p_tipo is null or p_tipo not in ('entrega', 'retirada') then
    raise exception 'Escolha entrega ou retirada.';
  end if;

  if p_pagamento is null or p_pagamento not in ('pix', 'dinheiro', 'cartao')
     or coalesce((v_cfg.pagamentos ->> p_pagamento)::boolean, false) = false then
    raise exception 'Forma de pagamento indisponível.';
  end if;

  if length(trim(coalesce(p_nome, ''))) < 2 then
    raise exception 'Informe seu nome.';
  end if;

  if length(regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g')) < 10 then
    raise exception 'Informe um telefone com DDD.';
  end if;

  if p_itens is null or jsonb_typeof(p_itens) <> 'array'
     or jsonb_array_length(p_itens) = 0 or jsonb_array_length(p_itens) > 40 then
    raise exception 'Seu carrinho está vazio.';
  end if;

  for v_item in select * from jsonb_array_elements(p_itens) loop
    select * into v_prod
    from public.produtos
    where id = (v_item ->> 'produto_id')::bigint and ativo and disponivel;

    if not found then
      raise exception 'Um item do carrinho não está mais disponível. Revise seu pedido.';
    end if;

    v_qtd := coalesce((v_item ->> 'quantidade')::int, 0);
    if v_qtd < 1 or v_qtd > 50 then
      raise exception 'Quantidade inválida para %.', v_prod.nome;
    end if;

    -- promoção só vale se for menor que o preço normal e estiver no prazo
    v_base := case
      when v_prod.preco_promocional is not null and v_prod.preco_promocional < v_prod.preco
           and (v_prod.promo_ate is null or v_prod.promo_ate > now())
        then v_prod.preco_promocional
      else v_prod.preco
    end;

    v_tam := nullif(trim(coalesce(v_item ->> 'tamanho', '')), '');
    if jsonb_array_length(v_prod.tamanhos) > 0 then
      v_tam_preco := null;
      select (t ->> 'preco')::numeric into v_tam_preco
      from jsonb_array_elements(v_prod.tamanhos) t
      where t ->> 'nome' = v_tam;

      if v_tam_preco is null then
        raise exception 'Escolha o tamanho de %.', v_prod.nome;
      end if;
      v_base := v_tam_preco;
    else
      v_tam := null;
    end if;

    select coalesce(array_agg(distinct x::bigint), '{}') into v_add_ids
    from jsonb_array_elements_text(case when jsonb_typeof(v_item -> 'adicionais') = 'array' then v_item -> 'adicionais' else '[]' end) x;

    select coalesce(jsonb_agg(jsonb_build_object('nome', a.nome, 'preco', a.preco) order by a.ordem, a.nome), '[]'),
           coalesce(sum(a.preco), 0)
      into v_adds, v_add_total
    from public.adicionais a
    join public.produto_adicionais pa on pa.adicional_id = a.id and pa.produto_id = v_prod.id
    where a.id = any (v_add_ids) and a.disponivel;

    if jsonb_array_length(v_adds) <> coalesce(array_length(v_add_ids, 1), 0) then
      raise exception 'Um adicional de % não está disponível. Revise seu pedido.', v_prod.nome;
    end if;

    select coalesce(array_agg(distinct x), '{}') into v_removidos
    from jsonb_array_elements_text(case when jsonb_typeof(v_item -> 'removidos') = 'array' then v_item -> 'removidos' else '[]' end) x
    where x = any (v_prod.removiveis);

    v_unit := v_base + v_add_total;
    v_subtotal := v_subtotal + v_unit * v_qtd;

    v_linhas := v_linhas || jsonb_build_object(
      'produto_id', v_prod.id,
      'nome', v_prod.nome,
      'tamanho', v_tam,
      'quantidade', v_qtd,
      'preco_unitario', v_unit,
      'adicionais', v_adds,
      'removidos', to_jsonb(v_removidos),
      'observacao', left(coalesce(v_item ->> 'observacao', ''), 200),
      'total', v_unit * v_qtd
    );
  end loop;

  if v_subtotal < v_cfg.pedido_minimo then
    raise exception 'O pedido mínimo é de R$ %.', to_char(v_cfg.pedido_minimo, 'FM999G990D00');
  end if;

  if p_tipo = 'entrega' then
    if p_endereco is null
       or length(trim(coalesce(p_endereco ->> 'rua', ''))) < 2
       or length(trim(coalesce(p_endereco ->> 'numero', ''))) < 1
       or length(trim(coalesce(p_endereco ->> 'bairro', ''))) < 2 then
      raise exception 'Informe rua, número e bairro para a entrega.';
    end if;

    v_bairro := trim(p_endereco ->> 'bairro');
    select exists (select 1 from public.bairros where ativo) into v_tem_bairros;

    if v_tem_bairros then
      v_taxa := null;
      select taxa into v_taxa from public.bairros
      where ativo and lower(nome) = lower(v_bairro);

      if v_taxa is null then
        if v_cfg.taxa_padrao is null then
          raise exception 'Ainda não entregamos no bairro %.', v_bairro;
        end if;
        v_taxa := v_cfg.taxa_padrao;
      end if;
    else
      v_taxa := coalesce(v_cfg.taxa_padrao, 0);
    end if;

    v_endereco := jsonb_build_object(
      'rua', left(trim(p_endereco ->> 'rua'), 120),
      'numero', left(trim(p_endereco ->> 'numero'), 20),
      'complemento', left(trim(coalesce(p_endereco ->> 'complemento', '')), 80),
      'bairro', left(v_bairro, 80),
      'cidade', left(trim(coalesce(p_endereco ->> 'cidade', '')), 80),
      'referencia', left(trim(coalesce(p_endereco ->> 'referencia', '')), 120)
    );
  end if;

  v_total := v_subtotal + v_taxa;

  if p_pagamento = 'dinheiro' and p_troco_para is not null and p_troco_para < v_total then
    raise exception 'O valor para troco precisa ser maior que o total do pedido.';
  end if;

  select email into v_email from auth.users where id = v_uid;

  begin
    insert into public.pedidos (
      usuario_id, cliente_nome, cliente_telefone, cliente_email, tipo, endereco,
      pagamento, troco_para, observacoes, subtotal, taxa_entrega, total, status, chave_idempotencia
    ) values (
      v_uid, left(trim(p_nome), 120), left(trim(p_telefone), 30), v_email, p_tipo, v_endereco,
      p_pagamento, case when p_pagamento = 'dinheiro' then p_troco_para end,
      left(coalesce(p_observacoes, ''), 500), v_subtotal, v_taxa, v_total, 'aguardando_confirmacao', p_chave
    ) returning * into v_pedido;
  exception when unique_violation then
    -- duas tentativas ao mesmo tempo com a mesma chave: devolve a que entrou primeiro
    select * into v_pedido from public.pedidos where usuario_id = v_uid and chave_idempotencia = p_chave;
    return json_build_object('id', v_pedido.id, 'codigo', v_pedido.codigo, 'total', v_pedido.total, 'repetido', true);
  end;

  insert into public.pedido_itens (
    pedido_id, produto_id, nome, tamanho, quantidade, preco_unitario, adicionais, removidos, observacao, total
  )
  select v_pedido.id,
         (l ->> 'produto_id')::bigint,
         l ->> 'nome',
         l ->> 'tamanho',
         (l ->> 'quantidade')::int,
         (l ->> 'preco_unitario')::numeric,
         l -> 'adicionais',
         array(select jsonb_array_elements_text(l -> 'removidos')),
         l ->> 'observacao',
         (l ->> 'total')::numeric
  from jsonb_array_elements(v_linhas) l;

  insert into public.pedido_eventos (pedido_id, status, autor_id, autor_papel)
  values (v_pedido.id, 'aguardando_confirmacao', v_uid, 'cliente');

  update public.perfis
     set nome = case when nome = '' then left(trim(p_nome), 120) else nome end,
         telefone = case when telefone = '' then left(trim(p_telefone), 30) else telefone end
   where id = v_uid;

  return json_build_object('id', v_pedido.id, 'codigo', v_pedido.codigo, 'total', v_pedido.total);
end;
$$;

revoke all on function public.criar_pedido(jsonb, text, jsonb, text, numeric, text, text, text, uuid) from public, anon;
grant execute on function public.criar_pedido(jsonb, text, jsonb, text, numeric, text, text, text, uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 5. LISTA DA COZINHA (só o necessário para preparar; sem telefone, endereço ou valores)
-- ---------------------------------------------------------------------
create or replace function public.cozinha_pedidos()
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if coalesce(public.meu_papel(), '') not in ('cozinha', 'admin') then
    raise exception 'Acesso restrito à equipe da cozinha.';
  end if;

  return coalesce((
    select json_agg(json_build_object(
      'id', p.id,
      'codigo', p.codigo,
      'criado_em', p.criado_em,
      'atualizado_em', p.atualizado_em,
      'tipo', p.tipo,
      'status', p.status,
      'cliente', split_part(trim(p.cliente_nome), ' ', 1),
      'observacoes', p.observacoes,
      'itens', coalesce((
        select json_agg(json_build_object(
          'quantidade', i.quantidade,
          'nome', i.nome,
          'tamanho', i.tamanho,
          'adicionais', (select coalesce(json_agg(a ->> 'nome'), '[]'::json) from jsonb_array_elements(i.adicionais) a),
          'removidos', i.removidos,
          'observacao', i.observacao
        ) order by i.id)
        from public.pedido_itens i where i.pedido_id = p.id
      ), '[]'::json)
    ) order by p.criado_em)
    from public.pedidos p
    where p.status in ('confirmado', 'pagamento_aprovado', 'em_preparo', 'pronto', 'aguardando_entregador')
  ), '[]'::json);
end;
$$;

revoke all on function public.cozinha_pedidos() from public, anon;
grant execute on function public.cozinha_pedidos() to authenticated;

-- ---------------------------------------------------------------------
-- 6. "Mais pedidos" continua ignorando cancelados (sem mudança de regra)
-- ---------------------------------------------------------------------
