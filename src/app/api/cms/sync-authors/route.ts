import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentUser, FALLBACK_USERS } from "@/lib/admin-auth";
import { findMatchingUsername } from "@/lib/author-sync";

export async function POST() {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || (currentUser.role !== "ADMIN" && currentUser.role !== "EDITOR")) {
      return NextResponse.json({ error: "Không có quyền thực hiện thao tác này" }, { status: 403 });
    }

    // 1. Đồng bộ toàn bộ tài khoản từ FALLBACK_USERS vào bảng User
    const userByUsername = new Map<string, { id: string; fullName: string }>();
    for (const [username, info] of Object.entries(FALLBACK_USERS)) {
      const dbUser = await prisma.user.upsert({
        where: { username },
        update: { fullName: info.fullName, role: info.role },
        create: {
          username,
          password: info.pass,
          fullName: info.fullName,
          role: info.role,
        },
      });
      userByUsername.set(username, { id: dbUser.id, fullName: dbUser.fullName });
    }

    // 2. Quét toàn bộ bài viết và gán lại authorId + author chuẩn theo tên tác giả
    const articles = await prisma.article.findMany({
      select: { id: true, author: true, authorId: true },
    });

    let updatedCount = 0;
    for (const article of articles) {
      const matchedUsername = findMatchingUsername(article.author);
      if (!matchedUsername) continue;

      const targetUser = userByUsername.get(matchedUsername);
      if (!targetUser) continue;

      if (article.authorId !== targetUser.id || article.author !== targetUser.fullName) {
        await prisma.article.update({
          where: { id: article.id },
          data: {
            authorId: targetUser.id,
            author: targetUser.fullName,
          },
        });
        updatedCount++;
      }
    }

    revalidatePath("/cms/phong-vien");
    revalidatePath("/cms/bai-viet");

    return NextResponse.json({
      success: true,
      updatedCount,
      totalChecked: articles.length,
      message: `Đã đồng bộ lại ${updatedCount}/${articles.length} bài viết về đúng tài khoản phóng viên.`,
    });
  } catch (error) {
    console.error("Lỗi đồng bộ tác giả:", error);
    return NextResponse.json({ error: "Lỗi máy chủ khi đồng bộ tác giả" }, { status: 500 });
  }
}
