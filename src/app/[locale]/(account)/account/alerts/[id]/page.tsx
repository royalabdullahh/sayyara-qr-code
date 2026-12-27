import Link from 'next/link';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { publicClient } from '@/lib/supabase/server';
import { hasSupabase } from '@/lib/env';
import { Icon } from '@/components/ui/icon';
import { formatDateTime } from '@/lib/utils/date';
import { requireAccount } from '@/features/account/auth/session';
import { getConversation } from '@/features/account/alerts/data';
import { acknowledge } from '@/features/account/alerts/actions';
import { Thread } from '@/features/account/alerts/thread';
import type { I18nText } from '@/lib/supabase/types';

/**
 * Preset labels for both sides of a conversation.
 *
 * The scanner's first message is a reason key and the owner's replies are
 * quick-reply keys; both are looked up here so the thread component stays
 * free of copy.
 */
const OWNER_PRESETS: Record<string, { ar: string; en: string }> = {
  coming_now: { ar: 'قادم الآن', en: 'Coming now' },
  five_minutes: { ar: 'خلال ٥ دقائق', en: '5 minutes' },
  cannot_come: { ar: 'لا أستطيع الحضور', en: "Can't come" },
};

async function reasonLabels(): Promise<Record<string, { ar: string; en: string }>> {
  if (!hasSupabase()) return {};
  try {
    const { data } = await publicClient()
      .from('contact_reasons')
      .select('key, label')
      .overrideTypes<{ key: string; label: I18nText }[]>();

    const out: Record<string, { ar: string; en: string }> = {};
    for (const r of data ?? []) out[r.key] = { ar: r.label.ar, en: r.label.en };
    return out;
  } catch {
    return {};
  }
}

export default async function AlertPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const account = await requireAccount(locale);
  const lang = locale === 'en' ? 'en' : 'ar';
  const ar = lang === 'ar';

  const conversation = await getConversation(account.userId, id);
  if (!conversation) notFound();

  const [reasons] = await Promise.all([
    reasonLabels(),
    // Opening it is what marks it seen; the unread badge depends on this.
    acknowledge({ sessionId: id }),
  ]);

  const closed =
    ['resolved', 'expired', 'blocked'].includes(conversation.status) ||
    new Date(conversation.expiresAt) < new Date();

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/${locale}/account/alerts`}
          className="mb-3 inline-flex h-11 items-center gap-1.5 text-[14px] font-semibold text-navy-600 hover:underline"
        >
          <Icon name="back" className="flip-rtl size-4" />
          {ar ? 'التنبيهات' : 'Alerts'}
        </Link>

        <div className="flex items-start gap-3.5">
          <span
            className={
              conversation.isEmergency
                ? 'flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-danger text-white'
                : 'flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-navy-900 text-gold-500'
            }
          >
            <Icon
              name={conversation.isEmergency ? 'siren' : conversation.reasonIcon}
              className="size-6"
            />
          </span>
          <div className="min-w-0">
            <h1 className="text-xl font-extrabold text-navy-900">
              {ar ? conversation.reasonLabel.ar : conversation.reasonLabel.en}
            </h1>
            <p className="mt-0.5 text-[13px] text-ink-muted">
              {conversation.assetNickname ?? conversation.tagCode} ·{' '}
              {formatDateTime(conversation.createdAt, lang)}
            </p>
          </div>
        </div>
      </div>

      <p className="flex items-start gap-2 rounded-xl bg-surface px-4 py-3 text-[13px] leading-relaxed text-ink-muted">
        <Icon name="shield" className="mt-px size-4 shrink-0" />
        {ar
          ? 'رقم من أرسل هذه الرسالة غير ظاهر لك، ورقمك غير ظاهر له.'
          : 'You cannot see their number, and they cannot see yours.'}
      </p>

      <Thread
        sessionId={conversation.id}
        messages={conversation.messages}
        locale={locale}
        side="owner"
        closed={closed}
        presetLabels={{ ...reasons, ...OWNER_PRESETS }}
      />
    </div>
  );
}
