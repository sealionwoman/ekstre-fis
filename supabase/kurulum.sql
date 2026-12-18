-- Ekstre-fiş üyelik veritabanı. Supabase → SQL Editor → New query: tamamını yapıştırıp Run.
-- Tekrar çalıştırılabilir; var olanları bozmaz.

create table if not exists public.lisanslar (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  email        text,
  plan         text not null default 'deneme',          -- deneme | pilot | yillik | aylik | buro
  bitis        timestamptz not null default now() + interval '14 days',
  ekstre_hakki integer default 3,                         -- boş (null) = sınırsız
  notlar       text,
  olusturma    timestamptz not null default now()
);

create table if not exists public.kullanimlar (
  id           bigserial primary key,
  user_id      uuid not null references auth.users(id) on delete cascade,
  ekstre_ozeti text not null,                              -- kart son 4 + dönemin SHA-256 özeti; ekstre içeriği değil
  tarih        timestamptz not null default now(),
  unique (user_id, ekstre_ozeti)
);

alter table public.lisanslar  enable row level security;
alter table public.kullanimlar enable row level security;

-- Kullanıcı yalnızca kendi kaydını okuyabilir; değiştiremez. Değişikliği siz Table Editor'dan yaparsınız.
drop policy if exists "kendi lisansi" on public.lisanslar;
create policy "kendi lisansi" on public.lisanslar for select using (auth.uid() = user_id);
drop policy if exists "kendi kullanimi" on public.kullanimlar;
create policy "kendi kullanimi" on public.kullanimlar for select using (auth.uid() = user_id);

-- Yeni üye kaydında 14 günlük, 3 ekstrelik deneme lisansı açılır.
create or replace function public.yeni_uye() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.lisanslar(user_id, email) values (new.id, new.email)
  on conflict (user_id) do nothing;
  return new;
end $$;
drop trigger if exists yeni_uye_tetik on auth.users;
create trigger yeni_uye_tetik after insert on auth.users
  for each row execute function public.yeni_uye();

-- Sayfanın okuduğu özet: lisans + kullanılan ekstre sayısı.
create or replace view public.lisans_durumu with (security_invoker = true) as
  select l.user_id, l.email, l.plan, l.bitis, l.ekstre_hakki,
         (select count(*) from public.kullanimlar k where k.user_id = l.user_id)::int as kullanilan
  from public.lisanslar l;

-- İndirmeden önce çağrılır. Aynı ekstre tekrar indirilirse yeniden sayılmaz.
create or replace function public.ekstre_kullan(ozet text) returns json
language plpgsql security definer set search_path = public as $$
declare l public.lisanslar; sayi int; var_mi boolean;
begin
  if auth.uid() is null then return json_build_object('izin', false, 'neden', 'oturum'); end if;
  select * into l from public.lisanslar where user_id = auth.uid();
  if not found then return json_build_object('izin', false, 'neden', 'lisans'); end if;
  if l.bitis < now() then return json_build_object('izin', false, 'neden', 'sure'); end if;
  select exists(select 1 from public.kullanimlar where user_id = auth.uid() and ekstre_ozeti = ozet) into var_mi;
  if not var_mi then
    select count(*) into sayi from public.kullanimlar where user_id = auth.uid();
    if l.ekstre_hakki is not null and sayi >= l.ekstre_hakki then
      return json_build_object('izin', false, 'neden', 'hak');
    end if;
    insert into public.kullanimlar(user_id, ekstre_ozeti) values (auth.uid(), left(ozet, 64));
  end if;
  return json_build_object('izin', true);
end $$;

revoke all on function public.ekstre_kullan(text) from public, anon;
grant execute on function public.ekstre_kullan(text) to authenticated;
grant select on public.lisans_durumu to authenticated;

-- Yetkiler: sayfa yalnızca okuyabilir; yazma ekstre_kullan fonksiyonu üzerinden olur.
revoke insert, update, delete on public.lisanslar, public.kullanimlar from anon, authenticated;
revoke all on public.lisans_durumu from anon;
grant select on public.lisanslar, public.kullanimlar to authenticated;
