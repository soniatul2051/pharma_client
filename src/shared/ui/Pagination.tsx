import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const Pagination: React.FC<{
  currentPage: number;
  totalPages: number;
  total: number;
  pageLimit: number;
  onPageChange: (page: number) => void;
}> = ({ currentPage, totalPages, total, pageLimit, onPageChange }) => {
  if (totalPages <= 1) return null;

  const from = (currentPage - 1) * pageLimit + 1;
  const to = Math.min(currentPage * pageLimit, total);

  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-white rounded-b-2xl">
      <span className="text-xs text-slate-400">
        Showing <span className="font-semibold text-slate-600">{from}</span>–
        <span className="font-semibold text-slate-600">{to}</span> of{' '}
        <span className="font-semibold text-slate-600">{total}</span>
      </span>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          className="h-8 w-8 flex items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-xs font-semibold text-slate-600 px-2">
          {currentPage} / {totalPages}
        </span>
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="h-8 w-8 flex items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

export default Pagination;
