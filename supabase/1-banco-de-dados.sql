-- =====================================================================
-- QR JEANS · BANCO DE DADOS (cole tudo no SQL Editor do Supabase e clique em Run)
-- Cria: peças, pedidos/vendas, administradoras e a pasta de fotos.
-- Pode rodar mais de uma vez sem estragar nada.
-- =====================================================================

-- Peças da loja ---------------------------------------------------------
create table if not exists public.produtos (
  id          text primary key,
  nome        text not null,
  categoria   text not null default 'Vestidos',
  preco       numeric(10,2),             -- vazio = "Consulte o preço"
  selo        text not null default '',
  descricao   text not null default '',
  fotos       text[] not null default '{}',
  videos      text[] not null default '{}',
  esgotado    boolean not null default false,
  oculto      boolean not null default false,
  ordem       integer not null default 100,
  atualizado_em timestamptz not null default now()
);

-- Pedidos e vendas -----------------------------------------------------
create table if not exists public.pedidos (
  id          uuid primary key default gen_random_uuid(),
  criado_em   timestamptz not null default now(),
  origem      text not null default 'app' check (origem in ('app','loja')),
  cliente     text not null default '',
  itens       jsonb not null default '[]',
  total       numeric(10,2) not null default 0,
  frete       numeric(10,2) not null default 0,
  entrega     text not null default '',
  cep         text not null default '',
  endereco    text not null default '',
  pagamento   text not null default '',
  observacoes text not null default '',
  status      text not null default 'novo' check (status in ('novo','pago','enviado','entregue','cancelado')),
  pago_em     timestamptz
);
create index if not exists pedidos_criado_em on public.pedidos (criado_em desc);

-- Quem pode entrar no painel ------------------------------------------
create table if not exists public.administradoras (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nome    text not null default ''
);

create or replace function public.eh_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.administradoras where user_id = auth.uid());
$$;

-- Atualiza a data de mudança da peça
create or replace function public.marca_atualizado() returns trigger language plpgsql as $$
begin new.atualizado_em := now(); return new; end $$;
drop trigger if exists produtos_atualizado on public.produtos;
create trigger produtos_atualizado before update on public.produtos
  for each row execute function public.marca_atualizado();

-- Segurança (RLS) -------------------------------------------------------
alter table public.produtos enable row level security;
alter table public.pedidos enable row level security;
alter table public.administradoras enable row level security;

drop policy if exists "clientes veem pecas visiveis" on public.produtos;
create policy "clientes veem pecas visiveis" on public.produtos
  for select using (not oculto or public.eh_admin());
drop policy if exists "admin edita pecas" on public.produtos;
create policy "admin edita pecas" on public.produtos
  for all to authenticated using (public.eh_admin()) with check (public.eh_admin());

-- Clientes só conseguem CRIAR pedido novo do app (não leem nem mudam)
drop policy if exists "clientes criam pedido" on public.pedidos;
create policy "clientes criam pedido" on public.pedidos
  for insert to anon, authenticated
  with check (origem = 'app' and status = 'novo' and pago_em is null and jsonb_array_length(itens) between 1 and 50);
drop policy if exists "admin ve e muda pedidos" on public.pedidos;
create policy "admin ve e muda pedidos" on public.pedidos
  for all to authenticated using (public.eh_admin()) with check (public.eh_admin());

drop policy if exists "admin ve administradoras" on public.administradoras;
create policy "admin ve administradoras" on public.administradoras
  for select to authenticated using (user_id = auth.uid());

-- Permissões básicas das tabelas
grant select on public.produtos to anon, authenticated;
grant insert, update, delete on public.produtos to authenticated;
grant insert on public.pedidos to anon, authenticated;
grant select, update, delete on public.pedidos to authenticated;
grant select on public.administradoras to authenticated;

-- Pasta de fotos (pública para ver, só a admin sobe) -------------------
insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', true)
on conflict (id) do update set public = true;

drop policy if exists "admin sobe fotos" on storage.objects;
create policy "admin sobe fotos" on storage.objects
  for insert to authenticated with check (bucket_id = 'fotos' and public.eh_admin());
drop policy if exists "admin muda fotos" on storage.objects;
create policy "admin muda fotos" on storage.objects
  for update to authenticated using (bucket_id = 'fotos' and public.eh_admin());
drop policy if exists "admin apaga fotos" on storage.objects;
create policy "admin apaga fotos" on storage.objects
  for delete to authenticated using (bucket_id = 'fotos' and public.eh_admin());
