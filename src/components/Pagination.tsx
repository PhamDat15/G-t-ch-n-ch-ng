import Link from "next/link";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  basePath: string;
}

export default function Pagination({ currentPage, totalPages, basePath }: PaginationProps) {
  if (totalPages <= 1) return null;

  // Thuật toán tính danh sách các trang hiển thị (hỗ trợ dấu ...)
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible + 2) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);

      if (start > 2) {
        pages.push("...");
      }

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (end < totalPages - 1) {
        pages.push("...");
      }

      pages.push(totalPages);
    }

    return pages;
  };

  const getPageUrl = (page: number) => {
    if (page === 1) return basePath;
    return `${basePath}?page=${page}`;
  };

  const pages = getPageNumbers();

  return (
    <nav
      aria-label="Phân trang bài viết"
      className="mt-10 mb-6 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 select-none"
    >
      {/* Nút Trang trước */}
      {currentPage > 1 ? (
        <Link
          href={getPageUrl(currentPage - 1)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 text-xs sm:text-sm font-semibold text-slate-700 shadow-xs hover:border-[#d49a37] hover:bg-[#fffdf9] hover:text-[#b88226] transition"
        >
          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
              clipRule="evenodd"
            />
          </svg>
          <span className="hidden sm:inline">Trang trước</span>
        </Link>
      ) : (
        <span className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-100 px-3 text-xs sm:text-sm font-semibold text-stone-400 cursor-not-allowed">
          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
              clipRule="evenodd"
            />
          </svg>
          <span className="hidden sm:inline">Trang trước</span>
        </span>
      )}

      {/* Danh sách các số trang */}
      {pages.map((p, idx) => {
        if (p === "...") {
          return (
            <span
              key={`ellipsis-${idx}`}
              className="flex h-9 w-8 sm:w-9 items-center justify-center text-sm font-bold text-stone-400"
            >
              …
            </span>
          );
        }

        const pageNum = p as number;
        const isActive = pageNum === currentPage;

        return isActive ? (
          <span
            key={pageNum}
            aria-current="page"
            className="flex h-9 min-w-9 items-center justify-center rounded-lg bg-[#d49a37] px-3 text-xs sm:text-sm font-bold text-slate-950 shadow-sm"
          >
            {pageNum}
          </span>
        ) : (
          <Link
            key={pageNum}
            href={getPageUrl(pageNum)}
            className="flex h-9 min-w-9 items-center justify-center rounded-lg border border-stone-300 bg-white px-3 text-xs sm:text-sm font-semibold text-slate-700 shadow-xs hover:border-[#d49a37] hover:bg-[#fffdf9] hover:text-[#b88226] transition"
          >
            {pageNum}
          </Link>
        );
      })}

      {/* Nút Trang sau */}
      {currentPage < totalPages ? (
        <Link
          href={getPageUrl(currentPage + 1)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 text-xs sm:text-sm font-semibold text-slate-700 shadow-xs hover:border-[#d49a37] hover:bg-[#fffdf9] hover:text-[#b88226] transition"
        >
          <span className="hidden sm:inline">Trang sau</span>
          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z"
              clipRule="evenodd"
            />
          </svg>
        </Link>
      ) : (
        <span className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-100 px-3 text-xs sm:text-sm font-semibold text-stone-400 cursor-not-allowed">
          <span className="hidden sm:inline">Trang sau</span>
          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z"
              clipRule="evenodd"
            />
          </svg>
        </span>
      )}
    </nav>
  );
}
