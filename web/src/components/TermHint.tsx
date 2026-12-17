import { Info, X } from 'lucide-react';
import { type FocusEvent, type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { GLOSSARY_BY_ID, type GlossaryTermId } from '../content/glossary';
import { cn } from '../utils/cn';

interface TermHintProps {
  termId: GlossaryTermId;
  /** Teks istilah yang ditampilkan; bawaan memakai judul istilah dari glosarium 8.2 */
  label?: string;
  /** Menampilkan hanya ikon ⓘ agar aman diletakkan di sebelah elemen <label> form */
  iconOnly?: boolean;
  className?: string;
}

/**
 * Kartu istilah teknis bertanda ⓘ (Bagian 6, 7, 8.2, 8.3, TC-UI-06).
 * Dibuka melalui klik/sentuh atau Enter/Spasi (bukan auto-open saat Tab agar lolos WCAG SC 3.2.1);
 * tertutup lewat Esc, tombol tutup, atau klik di luar kartu.
 */
export function TermHint({ termId, label, iconOnly = false, className }: TermHintProps) {
  const entry = GLOSSARY_BY_ID[termId];
  const [isOpen, setIsOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const wrapperRef = useRef<HTMLSpanElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverId = useId();

  useEffect(() => {
    if (!isOpen || !wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const viewportWidth = window.innerWidth || 0;
    setAlignRight(viewportWidth > 0 && rect.left > viewportWidth / 2);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    function handleOutsidePointer(event: MouseEvent | TouchEvent) {
      const target = event.target as Node | null;
      if (wrapperRef.current && target && !wrapperRef.current.contains(target)) {
        setIsOpen(false);
      }
    }

    function handleGlobalKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener('mousedown', handleOutsidePointer);
    document.addEventListener('touchstart', handleOutsidePointer);
    document.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsidePointer);
      document.removeEventListener('touchstart', handleOutsidePointer);
      document.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [isOpen]);

  function handleBlur(event: FocusEvent<HTMLSpanElement>) {
    const nextFocus = event.relatedTarget as Node | null;
    if (wrapperRef.current && nextFocus && wrapperRef.current.contains(nextFocus)) {
      return;
    }
    setIsOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      setIsOpen(false);
    }
  }

  const displayLabel = label ?? entry.term;

  return (
    <span
      ref={wrapperRef}
      onBlur={handleBlur}
      className={cn('relative inline-flex items-center align-baseline', className)}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls={popoverId}
        onClick={() => {
          setIsOpen((prev) => !prev);
        }}
        onKeyDown={handleKeyDown}
        className={cn(
          'inline-flex max-w-full items-center justify-center rounded-lg text-left font-inherit text-inherit transition-colors hover:bg-primary-soft/60',
          iconOnly
            ? '-my-2.5 -mr-1.5 min-h-[44px] min-w-[44px] rounded-full'
            : 'min-h-[32px] gap-1 py-0.5',
        )}
      >
        {!iconOnly ? (
          <span className="min-w-0 border-b border-dotted border-info">{displayLabel}</span>
        ) : null}
        <Info className="h-4 w-4 shrink-0 text-info" aria-hidden="true" />
        <span className="sr-only">Penjelasan istilah {entry.term}</span>
      </button>

      {isOpen ? (
        <span
          id={popoverId}
          role="dialog"
          aria-label={`Penjelasan ${entry.term}`}
          className={cn(
            'sipanen-card absolute top-full z-50 mt-1.5 block w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-primary-soft bg-surface p-3.5 text-left text-sm font-normal text-text',
            alignRight ? 'right-0' : 'left-0',
          )}
        >
          <span className="flex items-start justify-between gap-2">
            <span className="font-semibold text-text">{entry.term}</span>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                triggerRef.current?.focus();
              }}
              aria-label="Tutup penjelasan istilah"
              className="-mr-2 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-text-muted hover:bg-primary-soft hover:text-text"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </span>
          <span className="mt-1.5 block leading-relaxed text-text">{entry.short}</span>
          <Link
            to={`/panduan#${entry.id}`}
            onClick={() => setIsOpen(false)}
            className="mt-2 inline-flex min-h-[36px] items-center font-semibold text-primary underline underline-offset-2 hover:text-primary-hover"
          >
            Selengkapnya
          </Link>
        </span>
      ) : null}
    </span>
  );
}
