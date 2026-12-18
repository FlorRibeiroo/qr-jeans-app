-- =====================================================================
-- QR JEANS · DAR ACESSO AO PAINEL
-- Antes: crie o usuário em Authentication → Users → Add user (com e-mail e senha).
-- Depois troque o e-mail abaixo pelo e-mail desse usuário e clique em Run.
-- =====================================================================
insert into public.administradoras (user_id, nome)
select id, 'Administradora' from auth.users where email = 'TROQUE-PELO-EMAIL@exemplo.com'
on conflict (user_id) do nothing;

-- Para conferir quem tem acesso:
select u.email, a.nome from public.administradoras a join auth.users u on u.id = a.user_id;
