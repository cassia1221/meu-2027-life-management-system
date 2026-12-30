-- Menos Feed, Mais Vida: uma linha por registro, sempre pertencente a uma pessoa.
create table if not exists public.menos_feed_registros (
  usuario uuid not null default auth.uid() references auth.users (id) on delete cascade,
  chave text not null check (char_length(chave) between 3 and 200),
  valor jsonb,
  carimbo bigint not null,
  excluido boolean not null default false,
  primary key (usuario, chave),
  check (pg_column_size(valor) < 2000000)
);

alter table public.menos_feed_registros enable row level security;
alter table public.menos_feed_registros force row level security;
revoke all on public.menos_feed_registros from anon;
grant select, insert, update, delete on public.menos_feed_registros to authenticated;

-- Cada pessoa só enxerga e altera as próprias linhas.
create policy "ler os proprios" on public.menos_feed_registros for select to authenticated using ((select auth.uid()) = usuario);
create policy "criar os proprios" on public.menos_feed_registros for insert to authenticated with check ((select auth.uid()) = usuario);
create policy "alterar os proprios" on public.menos_feed_registros for update to authenticated using ((select auth.uid()) = usuario) with check ((select auth.uid()) = usuario);
create policy "apagar os proprios" on public.menos_feed_registros for delete to authenticated using ((select auth.uid()) = usuario);

-- Impede que um aparelho com dados antigos sobrescreva um registro mais recente.
create or replace function public.menos_feed_manter_recente() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.carimbo < old.carimbo then return null; end if;
  return new;
end $$;
drop trigger if exists menos_feed_manter_recente on public.menos_feed_registros;
create trigger menos_feed_manter_recente before update on public.menos_feed_registros for each row execute function public.menos_feed_manter_recente();
