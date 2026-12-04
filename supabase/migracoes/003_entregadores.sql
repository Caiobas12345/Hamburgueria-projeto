-- =====================================================================
-- PÃO NA CHAPA · Migração 003 — entregadores
--
-- Painel do entregador (#entregador): pegar entrega, sair, devolver e confirmar com o código
-- de 4 números (ou QR), perfil público (foto, sobre, veículo, placa opcional) e cursos
-- (só o administrador cadastra). O entregador vê endereço e telefone só da entrega dele.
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

create table if not exists public.entregador_perfis (
  usuario_id uuid NOT NULL,
  foto_url text NOT NULL DEFAULT ''::text,
  atualizado_em timestamp with time zone NOT NULL DEFAULT now(),
  sobre text NOT NULL DEFAULT ''::text,
  veiculo_tipo text NOT NULL DEFAULT ''::text,
  veiculo_cor text NOT NULL DEFAULT ''::text,
  veiculo_placa text NOT NULL DEFAULT ''::text,
  mostrar_placa boolean NOT NULL DEFAULT false
);

alter table public.entregador_perfis add column if not exists usuario_id uuid NOT NULL;
alter table public.entregador_perfis add column if not exists foto_url text NOT NULL DEFAULT ''::text;
alter table public.entregador_perfis add column if not exists atualizado_em timestamp with time zone NOT NULL DEFAULT now();
alter table public.entregador_perfis add column if not exists sobre text NOT NULL DEFAULT ''::text;
alter table public.entregador_perfis add column if not exists veiculo_tipo text NOT NULL DEFAULT ''::text;
alter table public.entregador_perfis add column if not exists veiculo_cor text NOT NULL DEFAULT ''::text;
alter table public.entregador_perfis add column if not exists veiculo_placa text NOT NULL DEFAULT ''::text;
alter table public.entregador_perfis add column if not exists mostrar_placa boolean NOT NULL DEFAULT false;

create table if not exists public.entregador_cursos (
  id bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
  usuario_id uuid NOT NULL,
  nome text NOT NULL,
  instituicao text NOT NULL DEFAULT ''::text,
  concluido_em date,
  criado_em timestamp with time zone NOT NULL DEFAULT now(),
  adicionado_por uuid
);

alter table public.entregador_cursos add column if not exists id bigint NOT NULL GENERATED ALWAYS AS IDENTITY;
alter table public.entregador_cursos add column if not exists usuario_id uuid NOT NULL;
alter table public.entregador_cursos add column if not exists nome text NOT NULL;
alter table public.entregador_cursos add column if not exists instituicao text NOT NULL DEFAULT ''::text;
alter table public.entregador_cursos add column if not exists concluido_em date;
alter table public.entregador_cursos add column if not exists criado_em timestamp with time zone NOT NULL DEFAULT now();
alter table public.entregador_cursos add column if not exists adicionado_por uuid;


-- ---------------------------------------------------------------------
-- COLUNAS NOVAS EM TABELAS QUE JÁ EXISTIAM
-- ---------------------------------------------------------------------

alter table public.pedidos add column if not exists entregador_id uuid;
alter table public.pedidos add column if not exists entregador_pegou_em timestamp with time zone;
alter table public.pedidos add column if not exists codigo_entrega text;
alter table public.pedidos add column if not exists tentativas_codigo integer NOT NULL DEFAULT 0;

-- ---------------------------------------------------------------------
-- REGRAS (chaves, ligações e validações)
-- ---------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'entregador_perfis_pkey' and conrelid = 'public.entregador_perfis'::regclass) then
    alter table public.entregador_perfis add constraint entregador_perfis_pkey PRIMARY KEY (usuario_id);
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'entregador_perfis_usuario_id_fkey' and conrelid = 'public.entregador_perfis'::regclass) then
    alter table public.entregador_perfis add constraint entregador_perfis_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'entregador_cursos_adicionado_por_fkey' and conrelid = 'public.entregador_cursos'::regclass) then
    alter table public.entregador_cursos add constraint entregador_cursos_adicionado_por_fkey FOREIGN KEY (adicionado_por) REFERENCES auth.users(id) ON DELETE SET NULL;
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'entregador_cursos_pkey' and conrelid = 'public.entregador_cursos'::regclass) then
    alter table public.entregador_cursos add constraint entregador_cursos_pkey PRIMARY KEY (id);
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'entregador_cursos_usuario_id_fkey' and conrelid = 'public.entregador_cursos'::regclass) then
    alter table public.entregador_cursos add constraint entregador_cursos_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedidos_entregador_id_fkey' and conrelid = 'public.pedidos'::regclass) then
    alter table public.pedidos add constraint pedidos_entregador_id_fkey FOREIGN KEY (entregador_id) REFERENCES auth.users(id) ON DELETE SET NULL;
  end if;
end $$;

alter table public.perfil_auditoria drop constraint if exists perfil_auditoria_acao_check;
alter table public.perfil_auditoria add constraint perfil_auditoria_acao_check CHECK ((acao = ANY (ARRAY['papel'::text, 'suspensao'::text, 'reativacao'::text, 'curso_adicionado'::text, 'curso_removido'::text])));

-- ---------------------------------------------------------------------
-- ÍNDICES
-- ---------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS entregador_cursos_usuario_idx ON public.entregador_cursos USING btree (usuario_id);
CREATE INDEX IF NOT EXISTS pedidos_entregador_idx ON public.pedidos USING btree (entregador_id, status);

-- ---------------------------------------------------------------------
-- SEGURANÇA DAS TABELAS (RLS e permissões)
-- ---------------------------------------------------------------------

-- ninguém grava direto nestas tabelas: só pelas funções do banco
alter table public.entregador_perfis enable row level security;
alter table public.entregador_cursos enable row level security;

revoke all on table public.entregador_perfis from anon, authenticated;
grant select on table public.entregador_perfis to authenticated;
revoke all on table public.entregador_cursos from anon, authenticated;
grant select on table public.entregador_cursos to authenticated;

-- ---------------------------------------------------------------------
-- FUNÇÕES
-- ---------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.exige_entregador()
 RETURNS void
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if coalesce(public.meu_papel(), '') <> 'entregador' then
    raise exception 'Acesso restrito aos entregadores.';
  end if;
end;
$function$
;
revoke all on function public.exige_entregador() from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.entregador_tem_entrega_ativa(p_usuario uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1 from public.pedidos
    where entregador_id = p_usuario and status in ('aguardando_entregador', 'saiu_entrega')
  );
$function$
;
revoke all on function public.entregador_tem_entrega_ativa(uuid) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.gera_codigo_entrega()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
begin
  if new.tipo = 'entrega' and new.codigo_entrega is null then
    new.codigo_entrega := lpad((floor(random() * 10000))::int::text, 4, '0');
  end if;
  return new;
end;
$function$
;
revoke all on function public.gera_codigo_entrega() from public, anon, authenticated;
grant execute on function public.gera_codigo_entrega() to public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.nome_publico(p_nome text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case
    when coalesce(trim(p_nome), '') = '' then 'Cliente'
    when position(' ' in trim(p_nome)) = 0 then initcap(trim(p_nome))
    else initcap(split_part(trim(p_nome), ' ', 1)) || ' ' || upper(left(regexp_replace(trim(p_nome), '^.*\s', ''), 1)) || '.'
  end;
$function$
;
revoke all on function public.nome_publico(text) from public, anon, authenticated;
grant execute on function public.nome_publico(text) to public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.entregador_perfil_json(p_usuario uuid, p_completo boolean)
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select json_build_object(
    'nome', case when p_completo then u.nome else split_part(trim(u.nome), ' ', 1) end,
    'foto_url', coalesce(e.foto_url, ''),
    'sobre', coalesce(e.sobre, ''),
    'veiculo_tipo', coalesce(e.veiculo_tipo, ''),
    'veiculo_cor', coalesce(e.veiculo_cor, ''),
    'veiculo_placa', case when p_completo or coalesce(e.mostrar_placa, false) then coalesce(e.veiculo_placa, '') else '' end,
    'mostrar_placa', coalesce(e.mostrar_placa, false),
    'desde', coalesce(u.papel_atualizado_em, u.criado_em),
    'entregas', (select count(*) from public.pedidos p where p.entregador_id = p_usuario and p.status = 'entregue'),
    'nota_media', (select round(avg(a.nota_entregador), 1) from public.avaliacoes a where a.entregador_id = p_usuario and a.nota_entregador is not null),
    'avaliacoes', (select count(*) from public.avaliacoes a where a.entregador_id = p_usuario and a.nota_entregador is not null),
    'cursos', coalesce((
      select json_agg(json_build_object('id', c.id, 'nome', c.nome, 'instituicao', c.instituicao, 'concluido_em', c.concluido_em)
                      order by c.concluido_em desc nulls last, c.id desc)
      from public.entregador_cursos c where c.usuario_id = p_usuario
    ), '[]'::json)
  )
  from public.perfis u
  left join public.entregador_perfis e on e.usuario_id = u.id
  where u.id = p_usuario;
$function$
;
revoke all on function public.entregador_perfil_json(uuid,boolean) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.entregador_painel()
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_eu uuid := auth.uid();
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  perform public.exige_entregador();

  return json_build_object(
    'perfil', public.entregador_perfil_json(v_eu, true),
    -- disponíveis: sem dados pessoais (só bairro e como vai ser pago)
    'disponiveis', coalesce((
      select json_agg(json_build_object(
        'id', p.id,
        'codigo', p.codigo,
        'bairro', coalesce(p.endereco ->> 'bairro', ''),
        'pagamento', p.pagamento,
        'gorjeta', p.gorjeta,
        'agendado_para', p.agendado_para,
        'itens', (select coalesce(sum(i.quantidade), 0) from public.pedido_itens i where i.pedido_id = p.id),
        'pronto_em', p.atualizado_em
      ) order by p.atualizado_em)
      from public.pedidos p
      where p.status = 'aguardando_entregador' and p.entregador_id is null
    ), '[]'::json),
    -- minhas: o necessário para entregar (sem preços dos itens, sem e-mail)
    'minhas', coalesce((
      select json_agg(json_build_object(
        'id', p.id,
        'codigo', p.codigo,
        'status', p.status,
        'cliente', split_part(trim(p.cliente_nome), ' ', 1),
        'telefone', p.cliente_telefone,
        'endereco', p.endereco,
        'pagamento', p.pagamento,
        'total', p.total,
        'troco_para', p.troco_para,
        'gorjeta', p.gorjeta,
        'agendado_para', p.agendado_para,
        'observacoes', p.observacoes,
        'bloqueado', p.tentativas_codigo >= 5,
        'pegou_em', p.entregador_pegou_em,
        'itens', coalesce((
          select json_agg(json_build_object('quantidade', i.quantidade, 'nome', i.nome, 'tamanho', i.tamanho) order by i.id)
          from public.pedido_itens i where i.pedido_id = p.id
        ), '[]'::json)
      ) order by p.entregador_pegou_em)
      from public.pedidos p
      where p.entregador_id = v_eu and p.status in ('aguardando_entregador', 'saiu_entrega')
    ), '[]'::json),
    -- feitas hoje: sem dados do cliente
    'hoje', coalesce((
      select json_agg(json_build_object(
        'codigo', p.codigo,
        'bairro', coalesce(p.endereco ->> 'bairro', ''),
        'status', p.status,
        'gorjeta', case when p.status = 'entregue' then p.gorjeta else 0 end,
        'quando', p.atualizado_em
      ) order by p.atualizado_em desc)
      from public.pedidos p
      where p.entregador_id = v_eu and p.status in ('entregue', 'cancelado')
        and (p.atualizado_em at time zone 'America/Sao_Paulo')::date = v_hoje
    ), '[]'::json)
  );
end;
$function$
;
revoke all on function public.entregador_painel() from public, anon, authenticated;
grant execute on function public.entregador_painel() to authenticated;

CREATE OR REPLACE FUNCTION public.entregador_pegar(p_pedido bigint)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform public.exige_entregador();

  update public.pedidos
     set entregador_id = auth.uid(), entregador_pegou_em = now()
   where id = p_pedido and status = 'aguardando_entregador' and entregador_id is null;

  if not found then
    raise exception 'Esta entrega já foi pega por outro entregador ou não está mais disponível.';
  end if;

  return json_build_object('id', p_pedido);
end;
$function$
;
revoke all on function public.entregador_pegar(bigint) from public, anon, authenticated;
grant execute on function public.entregador_pegar(bigint) to authenticated;

CREATE OR REPLACE FUNCTION public.entregador_sair(p_pedido bigint)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform public.exige_entregador();

  update public.pedidos
     set status = 'saiu_entrega'
   where id = p_pedido and entregador_id = auth.uid() and status = 'aguardando_entregador';

  if not found then
    raise exception 'Esta entrega não está com você ou já saiu.';
  end if;

  return json_build_object('id', p_pedido, 'status', 'saiu_entrega');
end;
$function$
;
revoke all on function public.entregador_sair(bigint) from public, anon, authenticated;
grant execute on function public.entregador_sair(bigint) to authenticated;

CREATE OR REPLACE FUNCTION public.entregador_devolver(p_pedido bigint)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  perform public.exige_entregador();

  update public.pedidos
     set entregador_id = null, entregador_pegou_em = null
   where id = p_pedido and entregador_id = auth.uid() and status = 'aguardando_entregador';

  if not found then
    raise exception 'Só dá para devolver uma entrega sua que ainda não saiu.';
  end if;

  return json_build_object('id', p_pedido);
end;
$function$
;
revoke all on function public.entregador_devolver(bigint) from public, anon, authenticated;
grant execute on function public.entregador_devolver(bigint) to authenticated;

CREATE OR REPLACE FUNCTION public.entregador_confirmar(p_pedido bigint, p_codigo text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_ped public.pedidos;
  v_codigo text := regexp_replace(coalesce(p_codigo, ''), '\D', '', 'g');
begin
  perform public.exige_entregador();

  select * into v_ped from public.pedidos where id = p_pedido for update;
  if not found or v_ped.entregador_id is distinct from auth.uid() then
    raise exception 'Esta entrega não está com você.';
  end if;
  if v_ped.status <> 'saiu_entrega' then
    raise exception 'Marque "Saí para entrega" antes de confirmar.';
  end if;
  if v_ped.tentativas_codigo >= 5 then
    raise exception 'Muitos códigos errados. Peça para a loja confirmar esta entrega.';
  end if;

  if v_ped.codigo_entrega is null or v_codigo <> v_ped.codigo_entrega then
    update public.pedidos set tentativas_codigo = tentativas_codigo + 1 where id = p_pedido;
    return json_build_object('ok', false, 'restantes', greatest(0, 4 - v_ped.tentativas_codigo));
  end if;

  update public.pedidos set status = 'entregue' where id = p_pedido;
  return json_build_object('ok', true, 'id', p_pedido, 'status', 'entregue');
end;
$function$
;
revoke all on function public.entregador_confirmar(bigint,text) from public, anon, authenticated;
grant execute on function public.entregador_confirmar(bigint,text) to authenticated;

CREATE OR REPLACE FUNCTION public.entregador_do_pedido(p_pedido bigint)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_ped public.pedidos;
begin
  select * into v_ped from public.pedidos where id = p_pedido;
  if not found or (v_ped.usuario_id is distinct from auth.uid() and not public.eh_admin()) then
    raise exception 'Pedido não encontrado.';
  end if;
  if v_ped.entregador_id is null then
    return null;
  end if;
  -- primeiro nome, foto, sobre, cursos, veículo e nº de entregas; nunca telefone ou e-mail
  return public.entregador_perfil_json(v_ped.entregador_id, false);
end;
$function$
;
revoke all on function public.entregador_do_pedido(bigint) from public, anon, authenticated;
grant execute on function public.entregador_do_pedido(bigint) to authenticated;

CREATE OR REPLACE FUNCTION public.entregador_salvar_perfil(p_foto_url text, p_sobre text, p_veiculo_tipo text, p_veiculo_cor text, p_veiculo_placa text, p_mostrar_placa boolean)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_eu uuid := auth.uid();
  v_foto text := trim(coalesce(p_foto_url, ''));
begin
  perform public.exige_entregador();

  -- a foto só pode ser um arquivo enviado pelo próprio entregador ao Storage do projeto
  if v_foto <> '' and v_foto !~ ('^https://[a-z0-9.-]+/storage/v1/object/public/midia/entregadores/' || v_eu::text || '/[A-Za-z0-9._-]+$') then
    raise exception 'Foto inválida. Envie a foto pelo botão do perfil.';
  end if;
  if coalesce(p_veiculo_tipo, '') not in ('', 'moto', 'bicicleta', 'carro') then
    raise exception 'Tipo de veículo inválido.';
  end if;

  insert into public.entregador_perfis (usuario_id, foto_url, sobre, veiculo_tipo, veiculo_cor, veiculo_placa, mostrar_placa, atualizado_em)
  values (v_eu, v_foto, left(trim(coalesce(p_sobre, '')), 400), coalesce(p_veiculo_tipo, ''),
          left(trim(coalesce(p_veiculo_cor, '')), 30), upper(left(regexp_replace(coalesce(p_veiculo_placa, ''), '[^A-Za-z0-9-]', '', 'g'), 10)),
          coalesce(p_mostrar_placa, false), now())
  on conflict (usuario_id) do update set
    foto_url = excluded.foto_url, sobre = excluded.sobre, veiculo_tipo = excluded.veiculo_tipo,
    veiculo_cor = excluded.veiculo_cor, veiculo_placa = excluded.veiculo_placa,
    mostrar_placa = excluded.mostrar_placa, atualizado_em = now();

  return public.entregador_perfil_json(v_eu, true);
end;
$function$
;
revoke all on function public.entregador_salvar_perfil(text,text,text,text,text,boolean) from public, anon, authenticated;
grant execute on function public.entregador_salvar_perfil(text,text,text,text,text,boolean) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_entregador_perfil(p_usuario uuid)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  return public.entregador_perfil_json(p_usuario, true);
end;
$function$
;
revoke all on function public.admin_entregador_perfil(uuid) from public, anon, authenticated;
grant execute on function public.admin_entregador_perfil(uuid) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_adicionar_curso(p_usuario uuid, p_nome text, p_instituicao text DEFAULT ''::text, p_concluido_em date DEFAULT NULL::date)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_nome text := left(trim(coalesce(p_nome, '')), 120);
  v_id bigint;
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;
  if not exists (select 1 from public.perfis where id = p_usuario and papel = 'entregador') then
    raise exception 'Cursos só podem ser cadastrados para entregadores.';
  end if;
  if length(v_nome) < 2 then
    raise exception 'Informe o nome do curso.';
  end if;
  if p_concluido_em is not null and p_concluido_em > current_date then
    raise exception 'A data de conclusão não pode ser no futuro.';
  end if;

  insert into public.entregador_cursos (usuario_id, nome, instituicao, concluido_em, adicionado_por)
  values (p_usuario, v_nome, left(trim(coalesce(p_instituicao, '')), 120), p_concluido_em, auth.uid())
  returning id into v_id;

  insert into public.perfil_auditoria (usuario_id, alterado_por, acao, valor_novo)
  values (p_usuario, auth.uid(), 'curso_adicionado', v_nome);

  return json_build_object('id', v_id);
end;
$function$
;
revoke all on function public.admin_adicionar_curso(uuid,text,text,date) from public, anon, authenticated;
grant execute on function public.admin_adicionar_curso(uuid,text,text,date) to authenticated;

CREATE OR REPLACE FUNCTION public.admin_remover_curso(p_curso bigint)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_c public.entregador_cursos;
begin
  if not public.eh_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;

  delete from public.entregador_cursos where id = p_curso returning * into v_c;
  if not found then
    raise exception 'Curso não encontrado.';
  end if;

  insert into public.perfil_auditoria (usuario_id, alterado_por, acao, valor_anterior)
  values (v_c.usuario_id, auth.uid(), 'curso_removido', v_c.nome);

  return json_build_object('id', p_curso);
end;
$function$
;
revoke all on function public.admin_remover_curso(bigint) from public, anon, authenticated;
grant execute on function public.admin_remover_curso(bigint) to authenticated;

-- ---------------------------------------------------------------------
-- GATILHOS
-- ---------------------------------------------------------------------

drop trigger if exists antes_de_criar_pedido_codigo on public.pedidos;
CREATE TRIGGER antes_de_criar_pedido_codigo BEFORE INSERT ON public.pedidos FOR EACH ROW EXECUTE FUNCTION gera_codigo_entrega();

-- ---------------------------------------------------------------------
-- POLÍTICAS (quem vê o quê)
-- ---------------------------------------------------------------------

drop policy if exists "entregador_perfis: ver" on public.entregador_perfis;
create policy "entregador_perfis: ver" on public.entregador_perfis as PERMISSIVE for SELECT to authenticated using (((usuario_id = auth.uid()) OR eh_admin()));

drop policy if exists "entregador_cursos: ver" on public.entregador_cursos;
create policy "entregador_cursos: ver" on public.entregador_cursos as PERMISSIVE for SELECT to authenticated using (((usuario_id = auth.uid()) OR eh_admin()));

drop policy if exists "midia: entregador envia foto" on storage.objects;
create policy "midia: entregador envia foto" on storage.objects as PERMISSIVE for INSERT to authenticated with check (((bucket_id = 'midia'::text) AND ((storage.foldername(name))[1] = 'entregadores'::text) AND ((storage.foldername(name))[2] = (auth.uid())::text) AND (meu_papel() = 'entregador'::text)));

drop policy if exists "midia: entregador apaga foto" on storage.objects;
create policy "midia: entregador apaga foto" on storage.objects as PERMISSIVE for DELETE to authenticated using (((bucket_id = 'midia'::text) AND ((storage.foldername(name))[1] = 'entregadores'::text) AND ((storage.foldername(name))[2] = (auth.uid())::text) AND (meu_papel() = 'entregador'::text)));

reset check_function_bodies;
