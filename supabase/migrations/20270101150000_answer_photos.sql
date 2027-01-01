-- Public anon key only. The service role stays in the Edge runtime.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('answer-photos','answer-photos',false,1048576,array['image/jpeg']);

-- Count reservations atomically. No student IDs, filenames or addresses.
create table public.photo_quota (
  hour timestamptz primary key,
  uploads integer not null
);
alter table public.photo_quota enable row level security;
revoke all on public.photo_quota from public, anon, authenticated;
grant select,insert,update on public.photo_quota to service_role;

create function public.reserve_photo() returns boolean
language sql volatile security invoker set search_path = '' as $$
  insert into public.photo_quota as q values(date_trunc('hour',now()),1)
  on conflict (hour) do update set uploads=q.uploads+1 where q.uploads < 120
  returning true;
$$;
revoke all on function public.reserve_photo() from public,anon,authenticated;
grant execute on function public.reserve_photo() to service_role;

-- Delete through Storage so the backing bytes are removed too.
select cron.schedule('boardly-photo-cleanup','* * * * *',$job$
  delete from public.photo_quota where hour < now() - interval '24 hours';
  select net.http_post(
    url := 'https://lmqnvbjfyojjqlkfcpbh.supabase.co/functions/v1/answer-photos?cleanup=1',
    headers := jsonb_build_object('Authorization','Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxtcW52YmpmeW9qanFsa2ZjcGJoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg4MTU2OTUsImV4cCI6MjExNDM5MTY5NX0.Xv0hCHiB8YvyvX9wuRH7Acw-ICoS_hXOa3C1L6GlM5s'),
    timeout_milliseconds := 20000
  ) where exists (select 1 from storage.objects
    where bucket_id='answer-photos' and created_at < now() - interval '16 minutes');
$job$);
