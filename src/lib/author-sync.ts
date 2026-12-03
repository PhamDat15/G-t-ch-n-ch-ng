import { prisma } from "@/lib/db";
import { CurrentUser, FALLBACK_USERS } from "@/lib/admin-auth";

const AUTHOR_ALIASES: Record<string, string> = {
  huy: "huy",
  "quang huy": "huy",
};

function normalizeText(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Tìm username tương ứng với tên tác giả (khớp username, fullName hoặc alias)
 */
export function findMatchingUsername(authorInput: string): string | null {
  const norm = normalizeText(authorInput);
  if (!norm) return null;

  if (AUTHOR_ALIASES[norm]) return AUTHOR_ALIASES[norm];

  for (const [username, info] of Object.entries(FALLBACK_USERS)) {
    if (normalizeText(username) === norm || normalizeText(info.fullName) === norm) {
      return username;
    }
  }
  return null;
}

/**
 * Tra cứu hoặc tạo bản ghi User trong DB theo tên tác giả (ưu tiên khớp nhân sự nếu có)
 */
export async function resolveAuthorId(
  authorInput: string,
  fallbackUser: CurrentUser | null
): Promise<string | null> {
  const matchedUsername = findMatchingUsername(authorInput);

  if (matchedUsername && FALLBACK_USERS[matchedUsername]) {
    const info = FALLBACK_USERS[matchedUsername];
    const dbUser = await prisma.user.upsert({
      where: { username: matchedUsername },
      update: { fullName: info.fullName, role: info.role },
      create: {
        username: matchedUsername,
        password: info.pass,
        fullName: info.fullName,
        role: info.role,
      },
    });
    return dbUser.id;
  }

  if (fallbackUser?.id) {
    const uname = fallbackUser.username || fallbackUser.id;
    const dbUser = await prisma.user.upsert({
      where: { username: uname },
      update: { fullName: fallbackUser.fullName, role: fallbackUser.role },
      create: {
        username: uname,
        password: "default_password_hash",
        fullName: fallbackUser.fullName,
        role: fallbackUser.role,
      },
    });
    return dbUser.id;
  }

  return null;
}
