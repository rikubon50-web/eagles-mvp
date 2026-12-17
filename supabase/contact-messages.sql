-- supabase/contact-messages.sql
-- Supabase ダッシュボード > SQL Editor で実行する（2026-12: お問い合わせの保存と対応状況の管理）
--
-- 方針:
--   * 氏名・連絡先が入るので、読めるのは admin だけ（招待コード無しでも認証ユーザーは作れてしまうため、
--     「ログイン済みなら読める」にはしない）。
--   * 登録は submit_contact_message 関数経由のみ。テーブルへの直接 insert は誰にも許可しない。
--   * 公開鍵(anon)で関数を直接叩かれても一覧が埋まらないよう、関数側にも1時間あたりの上限を持つ
--     （サイトのAPI側の上限は1時間40件）。

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 254),
  phone text not null default '' check (char_length(phone) <= 30),
  message text not null check (char_length(message) between 1 and 5000),
  status text not null default 'new' check (status in ('new','done')),
  handled_at timestamptz,
  handled_by_name text check (handled_by_name is null or char_length(handled_by_name) <= 100)
);

create index contact_messages_status_idx on public.contact_messages (status, created_at desc);

alter table public.contact_messages enable row level security;

create policy "contact_admin_select" on public.contact_messages
  for select using (public.is_admin());
create policy "contact_admin_update" on public.contact_messages
  for update using (public.is_admin()) with check (public.is_admin());

-- 権限を最小限に: 匿名は何もできない。ログイン済みは読取と「対応状況の3列」の更新だけ（実際に通るのは admin のみ）
revoke all on public.contact_messages from anon, authenticated;
grant select on public.contact_messages to authenticated;
grant update (status, handled_at, handled_by_name) on public.contact_messages to authenticated;

create or replace function public.submit_contact_message(
  p_name text,
  p_email text,
  p_phone text,
  p_message text
) returns void language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.contact_messages
      where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'too many contact messages';
  end if;

  insert into public.contact_messages (name, email, phone, message)
  values (btrim(p_name), btrim(p_email), coalesce(btrim(p_phone), ''), btrim(p_message));
end;
$$;

revoke all on function public.submit_contact_message(text, text, text, text) from public;
grant execute on function public.submit_contact_message(text, text, text, text) to anon, authenticated;
