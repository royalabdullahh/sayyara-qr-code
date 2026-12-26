import type { ReactNode } from 'react';

/**
 * The locale layout sets <html> and <body>, because dir and lang depend on
 * the language. This root only exists because Next.js requires one.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
