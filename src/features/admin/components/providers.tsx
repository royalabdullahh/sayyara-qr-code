'use client';
import type { ReactNode } from 'react';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { ToastHost } from './toast';

/**
 * Client context the dashboard needs: URL state for the lists and a place
 * for confirmations to appear. Kept in one component so the layout stays a
 * server component.
 */
export function AdminProviders({ children }: { children: ReactNode }) {
  return (
    <NuqsAdapter>
      <ToastHost>{children}</ToastHost>
    </NuqsAdapter>
  );
}
