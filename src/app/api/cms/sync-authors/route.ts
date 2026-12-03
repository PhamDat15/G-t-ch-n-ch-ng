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

    // 1. Xóa tài khoản cũ nếu còn và đồng bộ toàn bộ FALLBACK_USERS vào bảng User
    await prisma.user.deleteMany({ where: { username: "phamdat" } });

    const userByUsername = new Map<string, { id: string; fullName: string; role: string }>();
    const reporters: Array<{ id: string; username: string; fullName: string; count: number }> = [];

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
      userByUsername.set(username, { id: dbUser.id, fullName: dbUser.fullName, role: info.role });
      if (info.role === "REPORTER") {
        reporters.push({ id: dbUser.id, username, fullName: dbUser.fullName, count: 0 });
      }
    }

    // 2. Quét toàn bộ bài viết: gán bài đã khớp tên phóng viên, gom bài chưa phân bổ (thuộc admin / chung)
    const articles = await prisma.article.findMany({
      select: { id: true, author: true, authorId: true },
    });

    const reporterIds = new Set(reporters.map((r) => r.id));
    const unassignedArticles: Array<{ id: string }> = [];
    let updatedCount = 0;

    for (const article of articles) {
      const matchedUsername = findMatchingUsername(article.author);
      const matchedUser = matchedUsername ? userByUsername.get(matchedUsername) : undefined;

      if (matchedUser && matchedUser.role === "REPORTER") {
        if (article.authorId !== matchedUser.id || article.author !== matchedUser.fullName) {
          await prisma.article.update({
            where: { id: article.id },
            data: { authorId: matchedUser.id, author: matchedUser.fullName },
          });
          updatedCount++;
        }
        const rep = reporters.find((r) => r.id === matchedUser.id);
        if (rep) rep.count++;
      } else if (article.authorId && reporterIds.has(article.authorId)) {
        const rep = reporters.find((r) => r.id === article.authorId);
        if (rep) rep.count++;
      } else {
        unassignedArticles.push({ id: article.id });
      }
    }

    // 3. Chia đều các bài còn lại cho những phóng viên đang có ít bài nhất
    if (reporters.length > 0 && unassignedArticles.length > 0) {
      for (const article of unassignedArticles) {
        reporters.sort((a, b) => a.count - b.count);
        const target = reporters[0];
        await prisma.article.update({
          where: { id: article.id },
          data: {
            authorId: target.id,
            author: target.fullName,
          },
        });
        target.count++;
        updatedCount++;
      }
    }

    revalidatePath("/cms/phong-vien");
    revalidatePath("/cms/bai-viet");

    return NextResponse.json({
      success: true,
      updatedCount,
      totalChecked: articles.length,
      message: `Đã đồng bộ và chia đều ${updatedCount}/${articles.length} bài viết cho ${reporters.length} phóng viên.`,
    });
  } catch (error) {
    console.error("Lỗi đồng bộ tác giả:", error);
    return NextResponse.json({ error: "Lỗi máy chủ khi đồng bộ tác giả" }, { status: 500 });
  }
}
