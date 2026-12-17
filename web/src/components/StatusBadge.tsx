import {
  AlertCircle,
  AlertTriangle,
  Ban,
  CheckCircle2,
  Info,
  MinusCircle,
  Search,
  WifiOff,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '../utils/cn';

export type StatusBadgeVariant =
  | 'aman'
  | 'perhatian'
  | 'risiko_tinggi'
  | 'offline'
  | 'belum_ada_data'
  | 'perlu_ditinjau'
  | 'sedang_diperiksa'
  | 'ditarik'
  | 'informasi';

interface StatusConfig {
  label: string;
  Icon: LucideIcon;
  className: string;
}

// Pasangan wajib teks + ikon + warna kontras AA sesuai Bagian 7 (tidak hanya warna)
const STATUS_MAP: Record<StatusBadgeVariant, StatusConfig> = {
  aman: {
    label: 'Aman',
    Icon: CheckCircle2,
    className: 'bg-status-safe text-on-primary',
  },
  perhatian: {
    label: 'Perhatian',
    Icon: AlertCircle,
    className: 'bg-status-attention text-on-status-attention',
  },
  risiko_tinggi: {
    label: 'Risiko Tinggi',
    Icon: AlertTriangle,
    className: 'bg-status-risk text-on-primary',
  },
  offline: {
    label: 'Offline',
    Icon: WifiOff,
    className: 'bg-neutral text-on-primary',
  },
  belum_ada_data: {
    label: 'Belum ada data',
    Icon: MinusCircle,
    className: 'bg-neutral text-on-primary',
  },
  perlu_ditinjau: {
    label: 'Sedang diperiksa',
    Icon: Search,
    className: 'bg-neutral text-on-primary',
  },
  sedang_diperiksa: {
    label: 'Sedang diperiksa',
    Icon: Search,
    className: 'bg-neutral text-on-primary',
  },
  ditarik: {
    label: 'Ditarik',
    Icon: Ban,
    className: 'bg-neutral text-on-primary',
  },
  informasi: {
    label: 'Informasi',
    Icon: Info,
    className: 'bg-info text-on-primary',
  },
};

interface StatusBadgeProps {
  status: StatusBadgeVariant;
  label?: string;
  className?: string;
}

/** Lencana status standar SIPANEN yang selalu menyertakan ikon dan teks */
export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const { Icon, label: defaultLabel, className: toneClass } = STATUS_MAP[status];
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-sm font-semibold leading-tight',
        toneClass,
        className,
      )}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{label ?? defaultLabel}</span>
    </span>
  );
}
