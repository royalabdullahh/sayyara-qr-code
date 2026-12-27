'use client';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from '@/components/ui/icon';
import { signOut } from '@/features/account/auth/actions';

export function SignOutButton({ locale, label }: { locale: string; label: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await signOut();
          router.replace(`/${locale}`);
          router.refresh();
        })
      }
      className="flex h-11 items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold text-navy-800 transition-colors hover:bg-surface disabled:opacity-50"
    >
      <Icon name="back" className="flip-rtl size-4" />
      {label}
    </button>
  );
}
