-- v8.4: نسخة ليلية مضغوطة جوه القاعدة نفسها (صف واحد في الليلة بدل نسخة من كل صف). آمنة تتشغل كذا مرة. لازم setup-v83.sql قبلها.
-- الاحتفاظ: آخر 30 ليلة، وأول ليلة من كل شهر لمدة سنة. نسخة الشيت القديمة بتفضل شغالة، وبتتقلل لـ 7 أيام بعد ما يبقى عندنا 10 نسخ هنا.
create table if not exists portal.nightly (day date primary key, at timestamptz not null default now(), n integer not null, version bigint not null, body text not null);
alter table portal.nightly enable row level security;
create or replace function portal.nightly_copy() returns integer language plpgsql security definer set search_path to '' as $$
declare c integer; d date := (now() at time zone 'Africa/Cairo')::date;
begin
  insert into portal.nightly (day, at, n, version, body)
    select d, now(), count(*)::int, (select version from portal.meta where id = 1), coalesce(jsonb_agg(jsonb_build_array(tab, r, data) order by tab, r)::text, '[]') from portal.rows
    on conflict (day) do update set at = excluded.at, n = excluded.n, version = excluded.version, body = excluded.body returning n into c;
  delete from portal.nightly where day < d - 400 or (day < d - 30 and day not in (select min(x.day) from portal.nightly x group by date_trunc('month', x.day)));
  if (select count(*) from portal.nightly) >= 10 then
    if to_regproc('public.teens_prune_snapshots') is not null then perform public.teens_prune_snapshots(7); end if;
    if to_regproc('public.dar_prune_snapshots') is not null then perform public.dar_prune_snapshots(7); end if;
  end if;
  return c;
end $$;
revoke all on function portal.nightly_copy() from public;
-- الساعة 2:15 بالليل بتوقيت القاهرة (3:15 صيفي)
select cron.schedule('nightly-copy', '15 0 * * *', 'select portal.nightly_copy()');
select portal.nightly_copy();
