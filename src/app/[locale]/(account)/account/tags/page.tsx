import Link from 'next/link';
import { setRequestLocale } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { requireAccount } from '@/features/account/auth/session';
import { listTags } from '@/features/account/tags/data';
import { TagCard } from '@/features/account/components/tag-card';

export default async function TagsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const account = await requireAccount(locale);
  const lang = locale === 'en' ? 'en' : 'ar';
  const tags = await listTags(account.userId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold text-navy-900">
          {lang === 'ar' ? 'ملصقاتي' : 'My tags'}
        </h1>
        <Button asChild size="sm">
          <Link href={`/${locale}/account/activate`}>
            <Icon name="qr" />
            {lang === 'ar' ? 'تفعيل' : 'Activate'}
          </Link>
        </Button>
      </div>

      {tags.length === 0 ? (
        <p className="rounded-[20px] border border-line bg-white p-6 text-[15px] text-ink-muted">
          {lang === 'ar'
            ? 'لا توجد ملصقات بعد.'
            : 'No tags yet.'}
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {tags.map((tag) => (
            <TagCard key={tag.id} tag={tag} locale={lang} />
          ))}
        </div>
      )}
    </div>
  );
}
