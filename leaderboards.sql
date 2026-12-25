-- Drone Trong Phòng. Chạy toàn bộ trong SQL Editor của dự án Supabase.
begin;
create schema if not exists dtp_private;
revoke all on schema dtp_private from public, anon, authenticated;
create table if not exists dtp_private.scores (
  player bytea not null,
  board text not null check (board in ('today','all','challenge')),
  day_id integer not null,
  nickname text not null check (char_length(nickname) between 2 and 18),
  points integer not null check (points between 1 and 10000000),
  achieved timestamptz not null default now(),
  primary key (player, board, day_id)
);
alter table dtp_private.scores enable row level security;
revoke all on dtp_private.scores from public, anon, authenticated;
create index if not exists dtp_best on dtp_private.scores (board, day_id, points desc, achieved, player);

-- Chỉ nhận điểm cho ngày hiện tại. Không tin mã người chơi do trình duyệt gửi.
create or replace function public.dtp_submit(p_token text, p_name text, p_points integer, p_wave integer,
  p_day integer, p_challenge boolean, p_kills integer, p_shots integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me bytea := sha256(convert_to(p_token,'UTF8'));
  today integer := (now() at time zone 'Asia/Ho_Chi_Minh')::date - date '1970-01-01';
  nick text := btrim(p_name);
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then raise exception 'Invalid player token' using errcode='42501'; end if;
  if p_day is distinct from today then raise exception 'Day expired' using errcode='22023'; end if;
  if p_challenge is null or nick is null or char_length(nick) not between 2 and 18
    or nick !~ '^[A-Za-z0-9À-ÖØ-öø-ÿĂăĐđĨĩŨũƠơƯưẠ-ỹ _.-]+$'
    or coalesce(p_wave,0) not between 1 and 10000
    or coalesce(p_points,0) not between 1 and 10000000 or p_points % 5 <> 0
    or coalesce(p_kills,-1) not between 0 and 2000000
    or coalesce(p_shots,-1) not between 0 and 10000000
    or p_kills > (p_wave::bigint + 8) * p_wave
    or p_points > 7050::bigint*p_kills + 4000::bigint*p_wave + 1500::bigint*p_shots
    then raise exception 'Invalid score' using errcode='22023'; end if;
  -- Không cho phép kỷ lục không thể đạt được ở đợt đầu.
  if p_wave=1 and (p_kills>6 or p_points>5000+1500::bigint*p_shots) then
    raise exception 'Invalid first wave' using errcode='22023';
  end if;
  insert into dtp_private.scores as s (player,board,day_id,nickname,points)
    select me, x, case when x='all' then 0 else today end, nick, p_points
    from unnest(case when p_challenge then array['challenge'] else array['today','all'] end) x
  on conflict (player,board,day_id) do update
    set points=excluded.points, nickname=excluded.nickname, achieved=now()
    where excluded.points > s.points;
end;
$$;
revoke all on function public.dtp_submit(text,text,integer,integer,integer,boolean,integer,integer) from public, anon, authenticated;
grant execute on function public.dtp_submit(text,text,integer,integer,integer,boolean,integer,integer) to anon;

-- Top 50 và hàng cá nhân, không trả về mã định danh. Điểm bằng nhau ưu tiên người đạt trước.
create or replace function public.dtp_board(p_board text, p_token text default null)
returns table (place bigint, nickname text, points integer, mine boolean, gap integer)
language sql stable security definer set search_path = '' as $$
  with ranked as (
    select row_number() over w as place, s.nickname, s.points,
      coalesce(s.player=sha256(convert_to(p_token,'UTF8')),false) as mine,
      lag(s.points) over w - s.points + 1 as gap
    from dtp_private.scores s
    where s.board=p_board and s.day_id=case when p_board='all' then 0
      else (now() at time zone 'Asia/Ho_Chi_Minh')::date - date '1970-01-01' end
    window w as (order by s.points desc, s.achieved, s.player)
  )
  select * from ranked where place<=50 or mine order by place;
$$;
revoke all on function public.dtp_board(text,text) from public, anon, authenticated;
grant execute on function public.dtp_board(text,text) to anon;
notify pgrst, 'reload schema';
commit;
