import { cn } from '../utils/cn';
import { formatTimestampWib } from '../utils/formatters';

interface DataTimestampProps {
  /** Timestamp ISO UTC dari field data_at; null menampilkan "Belum ada data" */
  dataAt: string | null | undefined;
  prefix?: string;
  /** Izinkan membungkus baris untuk kartu sempit (mis. grid 2 kolom di layar 360px) */
  allowWrap?: boolean;
  className?: string;
}

/** Keterangan kecil "Data per ... WIB" memakai --color-text-muted ukuran 12-13px (Bagian 4 & 7) */
export function DataTimestamp({
  dataAt,
  prefix = 'Data per',
  allowWrap = false,
  className,
}: DataTimestampProps) {
  if (!dataAt) {
    return (
      <span className={cn('text-[13px] text-text-muted', className)}>
        Waktu data belum tersedia
      </span>
    );
  }

  return (
    <time
      dateTime={dataAt}
      className={cn(
        'inline-block text-[13px] text-text-muted',
        allowWrap ? 'whitespace-normal leading-snug' : 'whitespace-nowrap',
        className,
      )}
    >
      {prefix} {formatTimestampWib(dataAt)}
    </time>
  );
}
