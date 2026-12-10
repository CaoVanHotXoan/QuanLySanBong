import React from 'react';

// =====================================================================
// COMPONENT PHÂN TRANG CHUẨN CHO CÁC BẢNG TRONG DASHBOARD (10 BẢN GHI/TRANG)
// =====================================================================
export interface TablePaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  isDarkMode?: boolean;
}

export default function TablePagination({
  currentPage,
  totalItems,
  pageSize = 10,
  onPageChange,
  isDarkMode = true,
}: TablePaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  const pages: number[] = [];
  const maxButtons = 5;
  let startPage = Math.max(1, currentPage - Math.floor(maxButtons / 2));
  let endPage = Math.min(totalPages, startPage + maxButtons - 1);
  if (endPage - startPage + 1 < maxButtons) {
    startPage = Math.max(1, endPage - maxButtons + 1);
  }
  for (let p = startPage; p <= endPage; p++) {
    pages.push(p);
  }

  return (
    <div
      className={`p-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t text-xs font-bold ${
        isDarkMode
          ? 'border-emerald-900/40 bg-[#0b132b] text-slate-300'
          : 'border-slate-200 bg-slate-50 text-slate-700'
      }`}
    >
      <div className="flex items-center gap-1.5 text-xs font-medium">
        <span>Hiển thị</span>
        <span className="font-black text-emerald-600 dark:text-emerald-400">
          {startItem} - {endItem}
        </span>
        <span>trên tổng số</span>
        <span className="font-black text-emerald-600 dark:text-emerald-400">
          {totalItems}
        </span>
        <span>bản ghi (Trang {currentPage} / {totalPages})</span>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={currentPage <= 1}
          className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all ${
            currentPage <= 1
              ? 'opacity-30 cursor-not-allowed border-transparent text-slate-400'
              : 'hover:bg-emerald-600 hover:text-white border-slate-300 dark:border-emerald-900/60 text-slate-700 dark:text-slate-200 cursor-pointer shadow-sm'
          }`}
          title="Về trang đầu"
        >
          &laquo;
        </button>
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1}
          className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${
            currentPage <= 1
              ? 'opacity-30 cursor-not-allowed border-transparent text-slate-400'
              : 'hover:bg-emerald-600 hover:text-white border-slate-300 dark:border-emerald-900/60 text-slate-700 dark:text-slate-200 cursor-pointer shadow-sm'
          }`}
        >
          Trước
        </button>

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={`min-w-8 h-8 px-2 rounded-lg text-xs font-black transition-all ${
              p === currentPage
                ? 'bg-emerald-600 text-white shadow-md scale-105'
                : 'hover:bg-slate-200 dark:hover:bg-emerald-900/50 border border-slate-300 dark:border-emerald-900/40 text-slate-700 dark:text-slate-200 cursor-pointer'
            }`}
          >
            {p}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage >= totalPages}
          className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${
            currentPage >= totalPages
              ? 'opacity-30 cursor-not-allowed border-transparent text-slate-400'
              : 'hover:bg-emerald-600 hover:text-white border-slate-300 dark:border-emerald-900/60 text-slate-700 dark:text-slate-200 cursor-pointer shadow-sm'
          }`}
        >
          Sau
        </button>
        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage >= totalPages}
          className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all ${
            currentPage >= totalPages
              ? 'opacity-30 cursor-not-allowed border-transparent text-slate-400'
              : 'hover:bg-emerald-600 hover:text-white border-slate-300 dark:border-emerald-900/60 text-slate-700 dark:text-slate-200 cursor-pointer shadow-sm'
          }`}
          title="Đến trang cuối"
        >
          &raquo;
        </button>
      </div>
    </div>
  );
}
