import { AlertTriangle } from 'lucide-react';

interface FieldErrorTextProps {
  id: string;
  message?: string;
}

/** Pesan kesalahan validasi per kolom form dengan ikon dan teks (kontras AA di latar terang) */
export function FieldErrorText({ id, message }: FieldErrorTextProps) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-status-risk"
    >
      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}
