import { setRequestLocale } from 'next-intl/server';
import { Hero } from '@/features/home/components/hero';

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <Hero />;
}
