import { describe, expect, it } from "vitest";
import { roleChangeError, sortMembers, toMember } from "@/lib/members";

describe("roleChangeError", () => {
  it("allows an admin to promote another member", () => {
    expect(roleChangeError({ actorId: "a", actorRole: "admin", targetId: "b", role: "admin" })).toBeNull();
  });

  it("allows an admin to demote another admin", () => {
    expect(roleChangeError({ actorId: "a", actorRole: "admin", targetId: "b", role: "member" })).toBeNull();
  });

  it("rejects a non-admin actor", () => {
    expect(roleChangeError({ actorId: "a", actorRole: "member", targetId: "b", role: "admin" })).toBe("権限がありません");
  });

  it("rejects changing your own role", () => {
    expect(roleChangeError({ actorId: "a", actorRole: "admin", targetId: "a", role: "member" })).toBe(
      "自分自身の権限は変更できません"
    );
  });

  it("rejects an unknown role", () => {
    expect(
      roleChangeError({ actorId: "a", actorRole: "admin", targetId: "b", role: "owner" as never })
    ).toBe("指定できない権限です");
  });

  it("rejects a target id that is not a uuid", () => {
    expect(
      roleChangeError({ actorId: "a", actorRole: "admin", targetId: "", role: "admin" })
    ).toBe("対象の部員が見つかりません");
  });
});

describe("toMember", () => {
  it("maps a database row", () => {
    expect(toMember({ user_id: "u1", name: "山田", role: "admin", joined_at: "2026-04-01T00:00:00Z" })).toEqual({
      userId: "u1",
      name: "山田",
      role: "admin",
      joinedAt: "2026-04-01T00:00:00Z",
    });
  });

  it("treats anything other than admin as member", () => {
    expect(toMember({ user_id: "u1", name: "山田", role: "weird", joined_at: null }).role).toBe("member");
  });
});

describe("sortMembers", () => {
  it("puts admins first, then newest members first", () => {
    const list = [
      { userId: "1", name: "B", role: "member" as const, joinedAt: "2026-01-01T00:00:00Z" },
      { userId: "2", name: "A", role: "admin" as const, joinedAt: "2025-01-01T00:00:00Z" },
      { userId: "3", name: "C", role: "member" as const, joinedAt: "2026-06-01T00:00:00Z" },
      { userId: "4", name: "D", role: "admin" as const, joinedAt: "2026-03-01T00:00:00Z" },
    ];
    expect(sortMembers(list).map((m) => m.userId)).toEqual(["4", "2", "3", "1"]);
  });
});
