import { Info } from 'lucide-react';
import { cn } from '../utils/cn';

interface SimulationBadgeProps {
  /** Lencana hanya tampil selama sumber data bertanda simulasi */
  isSimulated?: boolean;
  className?: string;
}

/** Lencana wajib "Data simulasi" berwarna --color-info sesuai Bagian 7 */
export function SimulationBadge({ isSimulated = true, className }: SimulationBadgeProps) {
  if (!isSimulated) return null;
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-info px-2.5 py-0.5 text-xs font-semibold text-on-primary',
        className,
      )}
    >
      <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Data simulasi</span>
    </span>
  );
}
