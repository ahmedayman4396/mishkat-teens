-- v8.3: قراية اللي اتغيّر بس + سجل الأخطاء. آمنة تتشغل كذا مرة، والسيرفر القديم بيفضل شغال عليها.
alter table portal.rows add column if not exists ver bigint not null default 0;
create index if not exists rows_ver on portal.rows (ver);
create table if not exists portal.dels (tab text not null, r integer not null, ver bigint not null, at timestamptz not null default now());
create index if not exists dels_ver on portal.dels (ver);
alter table portal.dels enable row level security;

-- رقم النسخة بيزيد قبل الكتابة (كان بعدها)، والقفل على portal.meta بيخلّي الكتابات ورا بعض، فكل صف بياخد رقم الكتابة بتاعته
create or replace function portal.stamp_row() returns trigger language plpgsql security definer set search_path to '' as $$
declare v bigint;
begin
  select version into v from portal.meta where id = 1;
  if tg_op = 'DELETE' then insert into portal.dels (tab, r, ver) values (old.tab, old.r, v); return old; end if;
  if tg_op = 'UPDATE' and (old.tab, old.r) is distinct from (new.tab, new.r) then insert into portal.dels (tab, r, ver) values (old.tab, old.r, v); end if;
  new.ver := v; return new;
end $$;
drop trigger if exists rows_bump on portal.rows;
create trigger rows_bump before insert or delete or update on portal.rows for each statement execute function portal.bump_version();
drop trigger if exists rows_stamp on portal.rows;
create trigger rows_stamp before insert or delete or update on portal.rows for each row execute function portal.stamp_row();

create table if not exists portal.errors (
  id bigint generated always as identity primary key, at timestamptz not null default now(), first timestamptz not null default now(), n integer not null default 1,
  kind text not null, fn text not null default '', msg text not null default '', stack text not null default '', who text not null default '', name text not null default '', role text not null default '',
  page text not null default '', ua text not null default '', ms integer, told boolean not null default false);
create index if not exists errors_at on portal.errors (at);
alter table portal.errors enable row level security;
-- نفس المشكلة عند نفس الشخص في نفس الساعة = صف واحد وعدّاد
create or replace function portal.log_error(p jsonb) returns void language plpgsql security definer set search_path to '' as $$
begin
  update portal.errors set n = n + 1, at = now() where id = (select max(id) from portal.errors e where e.kind = p->>'kind' and e.fn = coalesce(p->>'fn', '') and e.msg = coalesce(p->>'msg', '') and e.who = coalesce(p->>'who', '') and e.first > now() - interval '1 hour');
  if not found then insert into portal.errors (kind, fn, msg, stack, who, name, role, page, ua, ms) values (p->>'kind', coalesce(p->>'fn', ''), coalesce(p->>'msg', ''), coalesce(p->>'stack', ''), coalesce(p->>'who', ''), coalesce(p->>'name', ''), coalesce(p->>'role', ''), coalesce(p->>'page', ''), coalesce(p->>'ua', ''), (p->>'ms')::integer); end if;
end $$;
revoke all on function portal.log_error(jsonb), portal.stamp_row() from public;
