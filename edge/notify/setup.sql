-- 🔔 جداول الإشعارات + التشغيل كل ساعة. بيتشغل مرة واحدة في كل مشروع (REF = رقم المشروع)
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;
create table if not exists portal.push_subs (id bigint generated always as identity primary key, who text not null, endpoint text not null unique, p256dh text not null, auth text not null,
  created timestamptz not null default now(), last_ok timestamptz, tested timestamptz, fails int not null default 0);
create index if not exists push_subs_who on portal.push_subs (who);
create table if not exists portal.push_log (who text not null, k text not null, at timestamptz not null default now(), primary key (who, k));
alter table portal.push_subs enable row level security; alter table portal.push_log enable row level security;
revoke all on portal.push_subs, portal.push_log from anon, authenticated;
-- مفتاح التشغيل بيتولد جوه القاعدة ومحدش بيشوفه
do $$ begin if not exists (select 1 from vault.secrets where name = 'notify_cron') then perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'notify_cron'); end if; end $$;
select cron.schedule('notify-hourly', '5 * * * *', $c$
  select net.http_post(url := 'https://REF.supabase.co/functions/v1/notify', headers := '{"Content-Type":"application/json"}'::jsonb, timeout_milliseconds := 30000,
    body := jsonb_build_object('a', 'run', 'key', (select decrypted_secret from vault.decrypted_secrets where name = 'notify_cron'))) $c$);
