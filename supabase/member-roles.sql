-- supabase/member-roles.sql
-- Supabase ダッシュボード > SQL Editor で実行する（2026-12: 管理者が部員の権限を変えられるようにする）
--
-- 方針:
--   * profiles テーブルの直接の読み書き権限は変えない（本人の行だけ、role は本人には変えられないまま）。
--   * 一覧の取得と権限の変更は、下の2つの関数経由のみ。どちらも呼び出した人が admin のときだけ動く。
--   * 自分自身の権限は変えられない（管理者が0人になる事故を防ぐ）。

create or replace function public.list_members()
returns table (user_id uuid, name text, role text, joined_at timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    select p.user_id, p.name, p.role, u.created_at
    from public.profiles p
    join auth.users u on u.id = p.user_id;
end;
$$;

create or replace function public.set_member_role(p_user_id uuid, p_role text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('member', 'admin') then
    raise exception 'invalid role' using errcode = '22023';
  end if;
  if p_user_id is null or p_user_id = auth.uid() then
    raise exception 'cannot change own role' using errcode = '22023';
  end if;

  update public.profiles set role = p_role where profiles.user_id = p_user_id;
  if not found then
    raise exception 'member not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.list_members() from public, anon;
revoke all on function public.set_member_role(uuid, text) from public, anon;
grant execute on function public.list_members() to authenticated;
grant execute on function public.set_member_role(uuid, text) to authenticated;
