-- أساس قاعدة البوابة لمشروع Supabase جديد (نفس اللي في تينز ودار). بعده: setup-v83.sql وبعده ../notify/setup.sql
create schema if not exists portal;
create table if not exists portal.rows (tab text not null, r integer not null, data jsonb not null, updated_at timestamptz not null default now(), primary key (tab, r));
create table if not exists portal.meta (id integer primary key default 1, version bigint not null default 1);
create table if not exists portal.code (id integer primary key default 1, body text not null, sha text not null, updated_at timestamptz not null default now());
insert into portal.meta (id) values (1) on conflict do nothing;
alter table portal.rows enable row level security; alter table portal.meta enable row level security; alter table portal.code enable row level security;

create or replace function portal.bump_version() returns trigger language plpgsql security definer set search_path to '' as $$
begin update portal.meta set version = version + 1 where id = 1; return null; end $$;

-- كل كتابات الطلب في transaction واحدة. لو حد كتب بعد ما الطلب قرا البيانات بترجع -1
create or replace function public.portal_apply(p_version bigint, p_ops jsonb) returns bigint language plpgsql security definer set search_path to '' as $$
declare v bigint; op jsonb; e jsonb;
begin
  select version into v from portal.meta where id = 1 for update;
  if v <> p_version then return -1; end if;
  for op in select * from jsonb_array_elements(p_ops) loop
    case op->>'op'
      when 'append' then for e in select * from jsonb_array_elements(op->'rows') loop insert into portal.rows (tab, r, data) values (op->>'tab', (e->>0)::int, e->1); end loop;
      when 'update' then update portal.rows set data = op->'data', updated_at = now() where tab = op->>'tab' and r = (op->>'r')::int; if not found then raise exception 'portal_apply: row %/% not found', op->>'tab', op->>'r'; end if;
      when 'set_cell' then update portal.rows set data = jsonb_set(data, array[op->>'key'], op->'value', true), updated_at = now() where tab = op->>'tab' and r = (op->>'r')::int; if not found then raise exception 'portal_apply: row %/% not found', op->>'tab', op->>'r'; end if;
      when 'delete' then delete from portal.rows where tab = op->>'tab' and r in (select (x)::int from jsonb_array_elements_text(op->'rs') x);
      else raise exception 'portal_apply: bad op %', op->>'op';
    end case;
  end loop;
  select version into v from portal.meta where id = 1; return v;
end $$;
revoke all on function public.portal_apply(bigint, jsonb) from public;
