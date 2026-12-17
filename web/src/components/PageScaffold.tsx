import type { ReactNode } from 'react';
import { AppLayout } from './AppLayout';

interface PageScaffoldProps {
  title: string;
  description?: string;
  hideNavLinks?: boolean;
  isSimulated?: boolean;
  children?: ReactNode;
}

/** Kerangka halaman standar menggunakan AppLayout (navbar per peran dan footer) */
export function PageScaffold({
  title,
  description,
  hideNavLinks = false,
  isSimulated = true,
  children,
}: PageScaffoldProps) {
  return (
    <AppLayout isSimulated={isSimulated} hideNavLinks={hideNavLinks}>
      <section className="rounded-lg bg-surface p-6 shadow-sm">
        <h1 className="text-xl font-semibold text-text">{title}</h1>
        {description ? <p className="mt-2 text-base text-text-muted">{description}</p> : null}
        {children ? <div className="mt-4">{children}</div> : null}
      </section>
    </AppLayout>
  );
}
