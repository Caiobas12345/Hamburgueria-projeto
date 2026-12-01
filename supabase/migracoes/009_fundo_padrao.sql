-- =====================================================================
-- PÃO NA CHAPA · Migração 009 · Fundo de ícones editável
--   Cor, força e tamanho dos ícones de hamburgueria que aparecem no fundo
--   das telas claras. O admin muda em Configurações > Fundo do site.
--
-- Rode DEPOIS da 008, no SQL Editor do Supabase. Pode rodar mais de uma vez.
-- Só adiciona colunas (não apaga nem altera nada que já existe).
-- =====================================================================

alter table public.configuracoes
  add column if not exists fundo_ativo boolean not null default true,
  add column if not exists fundo_cor text not null default '#D7261E',
  add column if not exists fundo_forca int not null default 14,
  add column if not exists fundo_tamanho int not null default 520;

-- aceita só cor no formato #RRGGBB e limites que mantêm o site legível
alter table public.configuracoes drop constraint if exists configuracoes_fundo_cor_chk;
alter table public.configuracoes add constraint configuracoes_fundo_cor_chk
  check (fundo_cor ~ '^#[0-9A-Fa-f]{6}$');

alter table public.configuracoes drop constraint if exists configuracoes_fundo_forca_chk;
alter table public.configuracoes add constraint configuracoes_fundo_forca_chk
  check (fundo_forca between 3 and 100);

alter table public.configuracoes drop constraint if exists configuracoes_fundo_tamanho_chk;
alter table public.configuracoes add constraint configuracoes_fundo_tamanho_chk
  check (fundo_tamanho between 240 and 1000);

-- as regras de acesso (RLS) da tabela já valem: todos leem, só admin altera.
