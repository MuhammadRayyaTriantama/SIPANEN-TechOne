import type { ReactNode } from 'react';

interface PageHeaderBannerProps {
  eyebrow: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}

/**
 * Header halaman portal informasi bergaya civic data portal (DESIGN.md / Stitch v2).
 * Memberi konsistensi visual di seluruh halaman SIPANEN di luar Hero Dashboard.
 */
export function PageHeaderBanner({ eyebrow, title, description, actions }: PageHeaderBannerProps) {
  return (
    <div className="sipanen-card rounded-xl border border-primary-soft border-l-4 border-l-primary bg-gradient-to-r from-primary-soft/55 via-surface to-surface p-4 sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">{eyebrow}</p>
          <h1 className="text-2xl font-bold tracking-tight text-text sm:text-[28px]">{title}</h1>
          {description ? (
            <div className="text-sm leading-relaxed text-text-muted sm:text-base">
              {description}
            </div>
          ) : null}
        </div>
        {actions ? (
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end lg:w-auto lg:shrink-0">
            {actions}
          </div>
        ) : null}
      </div>
    </div>
  );
}
