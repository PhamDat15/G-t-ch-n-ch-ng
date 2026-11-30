"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

interface EditableArticle {
  id: string;
  title: string;
  slug: string;
  sapo: string;
  content: string;
  author: string;
  thumbnail: string | null;
  status: "DRAFT" | "PENDING" | "PUBLISHED" | "REJECTED";
  isHero: boolean;
  isFeatured: boolean;
  publishedAt: string | Date;
  categoryId: string;
  category?: {
    name: string;
    slug: string;
  };
}

export default function EditArticleForm({
  article,
  categories,
  isLeader = false,
}: {
  article: EditableArticle;
  categories: { id: string; name: string; slug?: string }[];
  isLeader?: boolean;
}) {
  const [activeTab, setActiveTab] = useState<"preview" | "edit">("preview");
  const [form, setForm] = useState(article);
  const [saving, setSaving] = useState(false);
  const [moderating, setModerating] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  const setField = (name: string, value: unknown) => setForm({ ...form, [name]: value });

  // 1. Lưu nội dung bài viết
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const response = await fetch(`/api/articles/${article.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (response.ok) {
        setMessage("Đã lưu các thay đổi thành công!");
        router.refresh();
      } else {
        setMessage(data.error || "Không thể lưu bài viết.");
      }
    } catch {
      setMessage("Lỗi kết nối mạng khi lưu.");
    } finally {
      setSaving(false);
    }
  };

  // 2. Duyệt / Hạ bài viết trực tiếp
  const handleToggleStatus = async () => {
    const nextStatus = form.status === "PUBLISHED" ? "PENDING" : "PUBLISHED";
    setModerating(true);
    try {
      const res = await fetch("/api/cms/moderate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          articleId: article.id,
          action: "SET_STATUS",
          status: nextStatus,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setForm((prev) => ({ ...prev, status: nextStatus }));
        setMessage(nextStatus === "PUBLISHED" ? "✓ Đã duyệt bài viết lên trang thành công!" : "Đã hạ bài viết về trạng thái chờ duyệt.");
        router.refresh();
      } else {
        alert(data.error || "Thao tác thất bại.");
      }
    } catch {
      alert("Lỗi kết nối mạng.");
    } finally {
      setModerating(false);
    }
  };

  // 3. Đảo vị trí Hero tiêu điểm trang chủ
  const handleToggleHero = async () => {
    setModerating(true);
    try {
      const res = await fetch("/api/cms/moderate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          articleId: article.id,
          action: "TOGGLE_HERO",
          isHero: !form.isHero,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setForm((prev) => ({ ...prev, isHero: !form.isHero }));
        router.refresh();
      } else {
        alert(data.error || "Thao tác thất bại.");
      }
    } catch {
      alert("Lỗi kết nối mạng.");
    } finally {
      setModerating(false);
    }
  };

  // 4. Đảo vị trí Bài đinh chuyên mục
  const handleToggleFeatured = async () => {
    setModerating(true);
    try {
      const res = await fetch("/api/cms/moderate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          articleId: article.id,
          action: "TOGGLE_FEATURED",
          isFeatured: !form.isFeatured,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setForm((prev) => ({ ...prev, isFeatured: !form.isFeatured }));
        router.refresh();
      } else {
        alert(data.error || "Thao tác thất bại.");
      }
    } catch {
      alert("Lỗi kết nối mạng.");
    } finally {
      setModerating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* THANH ĐIỀU HƯỚNG & CÔNG CỤ DUYỆT BÀI NHANH GẮN TRÊN ĐẦU */}
      <div className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white/95 p-4 shadow-sm backdrop-blur-md">
        <div className="flex items-center gap-3">
          {/* Nút quay lại danh sách */}
          <Link
            href="/cms/bai-viet"
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
          >
            ← Danh sách
          </Link>

          {/* Badge trạng thái hiện tại */}
          {form.status === "PENDING" ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 font-bold text-xs text-amber-800 border border-amber-300">
              <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
              Đang chờ duyệt
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-bold text-xs text-emerald-700 border border-emerald-200">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Đã lên trang (On-air)
            </span>
          )}

          {form.isHero && (
            <span className="rounded bg-amber-400 px-2 py-0.5 text-[10px] font-black uppercase text-slate-950">
              ★ HERO HOME
            </span>
          )}

          {form.isFeatured && (
            <span className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-black uppercase text-white">
              📌 ĐINH MỤC
            </span>
          )}
        </div>

        {/* Tab chuyển chế độ Xem trước và Biên tập */}
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 border border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab("preview")}
            className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
              activeTab === "preview"
                ? "bg-white text-[#175b8f] shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            👁️ Xem trước bài viết
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("edit")}
            className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
              activeTab === "edit"
                ? "bg-white text-[#175b8f] shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            ✏️ Chỉnh sửa nội dung
          </button>
        </div>

        {/* Cụm nút hành động cho Ban Biên Tập / Lãnh đạo */}
        <div className="flex items-center gap-2">
          {isLeader && (
            <>
              {form.status !== "PUBLISHED" ? (
                <button
                  type="button"
                  onClick={handleToggleStatus}
                  disabled={moderating}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition cursor-pointer shadow-sm disabled:opacity-50"
                >
                  {moderating ? "Đang xử lý..." : "Duyệt lên trang ✓"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleToggleStatus}
                  disabled={moderating}
                  className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 transition cursor-pointer disabled:opacity-50"
                >
                  {moderating ? "Đang xử lý..." : "Hạ bài về Chờ duyệt"}
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleHero}
                disabled={moderating}
                className={`rounded-lg px-3 py-2 text-xs font-bold transition cursor-pointer ${
                  form.isHero
                    ? "bg-slate-200 text-slate-700 hover:bg-slate-300"
                    : "border border-[#d49a37] bg-[#fffdfa] text-[#b88226] hover:bg-[#d49a37] hover:text-white"
                }`}
              >
                {form.isHero ? "Bỏ Hero Home" : "★ Hero Trang Chủ"}
              </button>

              <button
                type="button"
                onClick={handleToggleFeatured}
                disabled={moderating}
                className={`rounded-lg px-3 py-2 text-xs font-bold transition cursor-pointer ${
                  form.isFeatured
                    ? "bg-slate-200 text-slate-700 hover:bg-slate-300"
                    : "border border-emerald-500 bg-emerald-50 text-emerald-800 hover:bg-emerald-600 hover:text-white"
                }`}
              >
                {form.isFeatured ? "Bỏ Đinh Mục" : "📌 Đặt Đinh Mục"}
              </button>
            </>
          )}

          {/* Nút xem trực tiếp ngoài website */}
          <Link
            href={`/bai-viet/${article.slug}`}
            target="_blank"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
          >
            Mở xem thực tế ↗
          </Link>
        </div>
      </div>

      {message && (
        <div className="rounded-lg bg-emerald-50 p-3 text-xs font-bold text-emerald-800 border border-emerald-200 animate-fade-in">
          {message}
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 1: XEM TRƯỚC BÀI VIẾT TRỰC QUAN CHUẨN GIAO DIỆN BÁO CHÍ     */}
      {/* ============================================================== */}
      {activeTab === "preview" && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm space-y-8 max-w-4xl mx-auto">
          {/* Header bài viết */}
          <div className="space-y-4 border-b border-slate-200 pb-6">
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#1A56DB] bg-sky-50 px-2.5 py-1 rounded border border-sky-200">
              {categories.find((c) => c.id === form.categoryId)?.name || "Chuyên mục"}
            </span>

            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#0A2540] leading-tight">
              {form.title}
            </h1>

            <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-800 text-sm">{form.author}</span>
                <span>—</span>
                <span>Tạp chí Việt Nam Travel</span>
              </div>
              <span className="text-slate-400">
                {new Date(form.publishedAt).toLocaleDateString("vi-VN", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </span>
            </div>
          </div>

          {/* Ảnh đại diện nếu có */}
          {form.thumbnail && (
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-sm">
              <Image
                src={form.thumbnail}
                alt={form.title}
                fill
                className="object-cover"
              />
            </div>
          )}

          {/* Đoạn Sapo Báo chí */}
          <div className="bg-[#F8FAFC] border-l-4 border-[#0F4C81] p-5 text-base md:text-lg font-medium text-slate-800 leading-relaxed text-justify rounded-r-lg">
            {form.sapo}
          </div>

          {/* Nội dung bài viết hiển thị trực quan (Render HTML bài viết) */}
          <article
            className="article-body max-w-none text-slate-800 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: form.content }}
          />
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: FORM BIÊN TẬP VÀ CHỈNH SỬA THÔNG TIN                    */}
      {/* ============================================================== */}
      {activeTab === "edit" && (
        <form onSubmit={handleSave} className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-700">
              Tiêu đề bài viết *
            </label>
            <input
              value={form.title}
              onChange={(e) => setField("title", e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-base font-bold text-slate-900 focus:border-[#175b8f] focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-700">
              Đoạn mở đầu (Sapo) *
            </label>
            <textarea
              rows={3}
              value={form.sapo}
              onChange={(e) => setField("sapo", e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-800 focus:border-[#175b8f] focus:outline-none leading-relaxed"
              required
            />
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-700">
                Chuyên mục *
              </label>
              <select
                value={form.categoryId}
                onChange={(e) => setField("categoryId", e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 focus:border-[#175b8f] focus:outline-none"
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-700">
                Tác giả bài viết
              </label>
              <input
                value={form.author}
                onChange={(e) => setField("author", e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-800 focus:border-[#175b8f] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-700">
              URL ảnh đại diện (Thumbnail)
            </label>
            <input
              value={form.thumbnail || ""}
              onChange={(e) => setField("thumbnail", e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm text-slate-800 font-mono focus:border-[#175b8f] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-700">
              Nội dung HTML bài viết
            </label>
            <textarea
              rows={15}
              value={form.content}
              onChange={(e) => setField("content", e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-4 font-mono text-xs text-slate-800 focus:border-[#175b8f] focus:outline-none"
              required
            />
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isHero}
                onChange={(e) => setField("isHero", e.target.checked)}
                className="rounded border-slate-300 text-[#175b8f]"
              />
              Đặt làm bài Hero tiêu điểm trang chủ
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setField("isFeatured", e.target.checked)}
                className="rounded border-slate-300 text-[#175b8f]"
              />
              Đặt làm bài đinh chuyên mục (📌 Đinh Mục)
            </label>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#175b8f] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#2576ae] transition cursor-pointer disabled:opacity-50 shadow-sm"
            >
              {saving ? "Đang lưu thay đổi..." : "Lưu các chỉnh sửa"}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("preview")}
              className="text-xs font-bold text-[#175b8f] hover:underline"
            >
              Quay lại xem trước bài viết →
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
