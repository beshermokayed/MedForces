create table admins (user_id uuid primary key references auth.users on delete cascade);

create table questions (
  id bigint generated always as identity primary key,
  subject text not null check (subject in ('phy','bio','chem')),
  chapter int not null,
  body text not null,
  options text[] not null,
  correct int not null check (correct between 0 and 3),
  year text,
  explanation text
);

create table attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  question_id bigint not null references questions on delete cascade,
  choice int not null,
  is_correct boolean not null,
  created_at timestamptz default now()
);

create function is_admin() returns boolean
language sql security definer set search_path = public as
$$ select exists(select 1 from admins where user_id = auth.uid()) $$;

alter table admins enable row level security;
alter table questions enable row level security;
alter table attempts enable row level security;

create policy read_q on questions for select using (true);
create policy add_q on questions for insert with check (is_admin());
create policy del_q on questions for delete using (is_admin());
create policy own_a on attempts for select using (user_id = auth.uid());

-- الجواب الصحيح لا يصل للمتصفح قبل ما يجاوب الطالب
revoke select on questions from anon, authenticated;
grant select (id, subject, chapter, body, options, year) on questions to anon, authenticated;

create function check_answer(qid bigint, pick int) returns json
language plpgsql security definer set search_path = public as $$
declare q questions;
begin
  select * into q from questions where id = qid;
  if q.id is null then raise exception 'question not found'; end if;
  if auth.uid() is not null then
    insert into attempts(user_id, question_id, choice, is_correct)
    values (auth.uid(), qid, pick, pick = q.correct);
  end if;
  return json_build_object('ok', pick = q.correct, 'correct', q.correct, 'explanation', q.explanation);
end $$;
