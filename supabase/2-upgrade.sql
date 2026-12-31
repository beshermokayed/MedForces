create table profiles (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  nickname text unique not null check (char_length(nickname) between 2 and 20)
);
alter table profiles enable row level security;
create policy own_p on profiles for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- نقطة لكل سؤال كانت أول محاولة فيه صحيحة
create function leaderboard(weekly boolean) returns table(name text, points bigint, me boolean)
language sql security definer set search_path = public as $$
  with f as (select distinct on (user_id, question_id) user_id, is_correct, created_at
             from attempts order by user_id, question_id, id)
  select p.nickname, count(*), p.user_id = auth.uid()
  from f join profiles p using (user_id)
  where f.is_correct and (not weekly or f.created_at > now() - interval '7 days')
  group by p.user_id, p.nickname order by 2 desc limit 20
$$;
