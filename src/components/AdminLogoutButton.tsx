"use client";

import { useState } from "react";

export default function AdminLogoutButton() {
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/cms/logout", { method: "POST" });
    } catch (err) {
      console.warn("Lỗi gọi logout API:", err);
    }
    // Chuyển hướng cứng về trang đăng nhập để xóa sạch state và cookie
    window.location.href = "/cms/dang-nhap";
  };

  return (
    <button
      type="button"
      disabled={isLoggingOut}
      onClick={handleLogout}
      className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-center text-xs font-bold text-red-200 transition hover:bg-red-500 hover:text-white cursor-pointer disabled:opacity-50"
    >
      <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M3 4.25A2.25 2.25 0 015.25 2h5.5A2.25 2.25 0 0113 4.25v2a.75.75 0 01-1.5 0v-2a.75.75 0 00-.75-.75h-5.5a.75.75 0 00-.75.75v11.5c0 .414.336.75.75.75h5.5a.75.75 0 00.75-.75v-2a.75.75 0 011.5 0v2A2.25 2.25 0 0110.75 18h-5.5A2.25 2.25 0 013 15.75V4.25z" clipRule="evenodd" />
        <path fillRule="evenodd" d="M19 10a.75.75 0 00-.75-.75H8.704l2.47-2.47a.75.75 0 10-1.06-1.06l-3.75 3.75a.75.75 0 000 1.06l3.75 3.75a.75.75 0 101.06-1.06l-2.47-2.47H18.25A.75.75 0 0019 10z" clipRule="evenodd" />
      </svg>
      {isLoggingOut ? "Đang đăng xuất..." : "Đăng xuất"}
    </button>
  );
}
