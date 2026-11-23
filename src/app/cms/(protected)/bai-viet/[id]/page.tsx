import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import EditArticleForm from "@/components/EditArticleForm";
import { getCurrentUser } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export default async function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const currentUser = await getCurrentUser();
  const isLeader = currentUser?.role === "ADMIN" || currentUser?.role === "EDITOR";

  const article = await prisma.article.findUnique({
    where: { id },
    include: {
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
  });

  const categories = await prisma.category.findMany({
    orderBy: { order: "asc" },
    select: { id: true, name: true, slug: true },
  });

  if (!article) notFound();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#b46b2a]">
            {isLeader ? "Kiểm duyệt & Biên tập" : "Xem & Chỉnh sửa bài viết"}
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-black text-[#123b5d]">
            Chi tiết bài viết
          </h1>
        </div>
      </div>

      <EditArticleForm
        article={article}
        categories={categories}
        isLeader={isLeader}
      />
    </div>
  );
}
