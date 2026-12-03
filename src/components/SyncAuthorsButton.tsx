"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SyncAuthorsButton() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const router = useRouter();

  const handleSync = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/cms/sync-authors", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Đồng bộ thất bại");
      }
      setMessage(data.message || "Đã đồng bộ thành công.");
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Đã xảy ra lỗi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1.5">
      <button
        type="button"
        onClick={handleSync}
        disabled={loading}
        className="rounded-lg bg-[#175b8f] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#123b5d] transition disabled:opacity-50 cursor-pointer"
      >
        {loading ? "Đang đồng bộ..." : "Đồng bộ tác giả bài viết"}
      </button>
      {message && <span className="text-xs font-medium text-emerald-700">{message}</span>}
    </div>
  );
}
