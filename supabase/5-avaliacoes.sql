-- =====================================================================
-- QR JEANS · AVALIAÇÕES E DEPOIMENTOS
-- A cliente envia pela loja; só aparece depois que uma administradora
-- aprovar no painel. Pode rodar de novo sem problema.
-- =====================================================================
create table if not exists public.avaliacoes (
  id        uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  nome      text not null check (char_length(nome) between 1 and 60),
  cidade    text not null default '' check (char_length(cidade) <= 60),
  nota      int  not null check (nota between 1 and 5),
  texto     text not null check (char_length(texto) between 3 and 600),
  peca      text not null default '' check (char_length(peca) <= 100),
  aprovado  boolean not null default false
);
create index if not exists avaliacoes_criado_em on public.avaliacoes (criado_em desc);
alter table public.avaliacoes enable row level security;

drop policy if exists "publico ve aprovadas" on public.avaliacoes;
create policy "publico ve aprovadas" on public.avaliacoes
  for select to anon, authenticated using (aprovado or public.eh_admin());

drop policy if exists "publico envia avaliacao" on public.avaliacoes;
create policy "publico envia avaliacao" on public.avaliacoes
  for insert to anon, authenticated with check (aprovado = false);

drop policy if exists "admin modera" on public.avaliacoes;
create policy "admin modera" on public.avaliacoes
  for update to authenticated using (public.eh_admin()) with check (public.eh_admin());

drop policy if exists "admin apaga" on public.avaliacoes;
create policy "admin apaga" on public.avaliacoes
  for delete to authenticated using (public.eh_admin());

grant select, insert on public.avaliacoes to anon, authenticated;
grant update, delete on public.avaliacoes to authenticated;

select 'ok' as pronto;
