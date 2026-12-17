import { createSupabasePublic } from "@/lib/supabase/public";

// お問い合わせの保存先（Supabase の contact_messages テーブル。定義は supabase/contact-messages.sql）。
// 登録は専用の関数 submit_contact_message 経由のみ。読めるのは admin だけ（RLS）。

export type ContactStatus = "new" | "done";

export type ContactMessage = {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: ContactStatus;
  handledAt: string | null;
  handledByName: string | null;
};

export const CONTACT_SELECT = "id,created_at,name,email,phone,message,status,handled_at,handled_by_name";

export function toContactMessage(r: any): ContactMessage {
  return {
    id: r.id,
    createdAt: r.created_at,
    name: r.name,
    email: r.email,
    phone: r.phone ?? "",
    message: r.message,
    status: r.status,
    handledAt: r.handled_at ?? null,
    handledByName: r.handled_by_name ?? null,
  };
}

/** フォームから届いた内容を1件保存する。失敗時は throw。 */
export async function saveContactMessage(input: {
  name: string;
  email: string;
  phone: string;
  message: string;
}): Promise<void> {
  const { error } = await createSupabasePublic().rpc("submit_contact_message", {
    p_name: input.name,
    p_email: input.email,
    p_phone: input.phone,
    p_message: input.message,
  });
  if (error) throw error;
}
