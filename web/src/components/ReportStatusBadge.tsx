import { CheckCircle2, Clock, Search, XCircle, type LucideIcon } from 'lucide-react';
import type { ReportStatus } from '../services/types';
import { cn } from '../utils/cn';

const REPORT_STATUS_STYLE: Record<
  ReportStatus,
  { label: string; Icon: LucideIcon; className: string }
> = {
  baru: {
    label: 'Baru',
    Icon: Clock,
    className: 'bg-info text-on-primary',
  },
  ditinjau: {
    label: 'Ditinjau',
    Icon: Search,
    className: 'bg-status-attention text-on-status-attention',
  },
  selesai: {
    label: 'Selesai',
    Icon: CheckCircle2,
    className: 'bg-status-safe text-on-primary',
  },
  ditutup_tanpa_perubahan: {
    label: 'Ditutup tanpa perubahan',
    Icon: XCircle,
    className: 'bg-neutral text-on-primary',
  },
};

interface ReportStatusBadgeProps {
  status: ReportStatus;
  className?: string;
}

/** Lencana status laporan data (selalu teks + ikon + warna kontras AA, Bagian 7 & F-03 j) */
export function ReportStatusBadge({ status, className }: ReportStatusBadgeProps) {
  const { label, Icon, className: toneClass } = REPORT_STATUS_STYLE[status];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold leading-tight',
        toneClass,
        className,
      )}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
