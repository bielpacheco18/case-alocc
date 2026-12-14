-- Rode no SQL Editor do Supabase.
create table if not exists public.demandas (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- RLS ligado e nenhuma política: só o servidor do Next (chave secreta) acessa.
-- O navegador nunca fala direto com o banco.
alter table public.demandas enable row level security;
