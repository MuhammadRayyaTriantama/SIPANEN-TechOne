interface PaginationControlsProps {
  page: number;
  totalPages: number;
  ariaLabel?: string;
  onPageChange: (nextPage: number) => void;
}

/** Kontrol paginasi standar (Sebelumnya / Halaman X dari Y / Berikutnya) */
export function PaginationControls({
  page,
  totalPages,
  ariaLabel = 'Navigasi halaman',
  onPageChange,
}: PaginationControlsProps) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label={ariaLabel} className="flex items-center justify-between">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(Math.max(1, page - 1))}
        className="min-h-[44px] rounded-md border border-neutral bg-surface px-4 py-2 text-sm font-medium text-text hover:bg-primary-soft disabled:opacity-50"
      >
        Sebelumnya
      </button>
      <span className="text-sm text-text-muted">
        Halaman {page} dari {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        className="min-h-[44px] rounded-md border border-neutral bg-surface px-4 py-2 text-sm font-medium text-text hover:bg-primary-soft disabled:opacity-50"
      >
        Berikutnya
      </button>
    </nav>
  );
}
