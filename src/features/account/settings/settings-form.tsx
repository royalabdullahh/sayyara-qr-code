'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Checkbox } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { maskPhone } from '@/lib/utils/phone';
import { saveProfile, requestExport, deleteAccount } from './actions';
import type { Account } from '../auth/session';

const COPY = {
  ar: {
    profile: 'بياناتي',
    name: 'الاسم',
    phone: 'رقم الجوال',
    phoneHint: 'لا يمكن تغييره. تواصل معنا إن احتجت ذلك.',
    language: 'لغة الرسائل',
    whatsapp: 'استقبال التنبيهات على واتساب',
    whatsappHint: 'إيقافه يعني وصول التنبيهات برسالة نصية فقط.',
    marketing: 'استقبال العروض والأخبار',
    save: 'حفظ',
    saved: 'تم الحفظ',
    privacy: 'بياناتي وخصوصيتي',
    exportTitle: 'نسخة من بياناتي',
    exportLede: 'نجهّز ملفًا بكل ما نحتفظ به عنك ونرسله لك.',
    exportAsk: 'اطلب نسخة',
    exportQueued: (d: string) => `طلبك مسجّل. الموعد الأقصى ${d}.`,
    deleteTitle: 'حذف حسابي',
    deleteLede:
      'تُحرَّر ملصقاتك ليعاد تفعيلها، وتُحذف بياناتك الشخصية. تبقى سجلات الطلبات لأسباب محاسبية بدون ارتباطها بك.',
    deleteAsk: 'حذف حسابي نهائيًا',
    deleteConfirm: 'اكتب «حذف» للتأكيد',
    deleteWord: 'حذف',
    deleteGo: 'تأكيد الحذف',
    cancel: 'إلغاء',
    error: 'تعذّر الحفظ. حاول مرة أخرى.',
  },
  en: {
    profile: 'My details',
    name: 'Name',
    phone: 'Mobile number',
    phoneHint: 'It cannot be changed here. Contact us if you need to.',
    language: 'Language for messages',
    whatsapp: 'Get alerts on WhatsApp',
    whatsappHint: 'Switching it off means alerts arrive by SMS only.',
    marketing: 'Get offers and news',
    save: 'Save',
    saved: 'Saved',
    privacy: 'My data and privacy',
    exportTitle: 'A copy of my data',
    exportLede: 'We put together a file with everything we hold and send it to you.',
    exportAsk: 'Ask for a copy',
    exportQueued: (d: string) => `Requested. Due by ${d} at the latest.`,
    deleteTitle: 'Delete my account',
    deleteLede:
      'Your tags are freed so they can be activated again, and your personal data is removed. Order records stay for accounting, with no link to you.',
    deleteAsk: 'Delete my account permanently',
    deleteConfirm: 'Type "delete" to confirm',
    deleteWord: 'delete',
    deleteGo: 'Confirm deletion',
    cancel: 'Cancel',
    error: 'Could not save. Try again.',
  },
};

export function SettingsForm({
  account,
  locale,
}: {
  account: Account;
  locale: string;
}) {
  const ar = locale !== 'en';
  const t = COPY[ar ? 'ar' : 'en'];
  const router = useRouter();
  const [pending, start] = useTransition();

  const [name, setName] = useState(account.name ?? '');
  const [lang, setLang] = useState(account.locale);
  const [whatsapp, setWhatsapp] = useState(account.whatsappEnabled);
  const [marketing, setMarketing] = useState(account.marketingOptIn);

  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportNote, setExportNote] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [confirmWord, setConfirmWord] = useState('');

  function onSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    start(async () => {
      const res = await saveProfile({
        name,
        locale: lang,
        whatsappEnabled: whatsapp,
        marketingOptIn: marketing,
      });
      if (!res.ok) return setError(t.error);
      setSaved(true);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <form onSubmit={onSave} className="space-y-5 rounded-[20px] border border-line bg-white p-5">
        <h2 className="text-[13px] font-bold uppercase tracking-wide text-ink-muted">
          {t.profile}
        </h2>

        {error ? (
          <p role="alert" className="rounded-xl bg-danger/10 px-3.5 py-3 text-[14px] font-medium text-danger">
            {error}
          </p>
        ) : null}

        <Field label={t.name} htmlFor="name">
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
            maxLength={120}
            autoComplete="name"
          />
        </Field>

        <Field label={t.phone} hint={t.phoneHint}>
          <Input
            value={account.phone ? maskPhone(account.phone) : '—'}
            disabled
            dir="ltr"
            className="numeric"
          />
        </Field>

        <Field label={t.language} htmlFor="locale">
          <Select
            id="locale"
            value={lang}
            onChange={(e) => setLang(e.currentTarget.value as 'ar' | 'en')}
          >
            <option value="ar">العربية</option>
            <option value="en">English</option>
          </Select>
        </Field>

        <div className="space-y-3 border-t border-line pt-5">
          <Checkbox
            checked={whatsapp}
            onChange={(e) => setWhatsapp(e.currentTarget.checked)}
            label={
              <>
                {t.whatsapp}
                <span className="mt-0.5 block text-[13px] text-ink-muted">
                  {t.whatsappHint}
                </span>
              </>
            }
          />
          <Checkbox
            checked={marketing}
            onChange={(e) => setMarketing(e.currentTarget.checked)}
            label={t.marketing}
          />
        </div>

        <div className="flex items-center gap-3 border-t border-line pt-5">
          <Button type="submit" disabled={pending}>
            {pending ? '…' : t.save}
          </Button>
          {saved ? (
            <span className="flex items-center gap-1.5 text-[14px] font-semibold text-success">
              <Icon name="check" className="size-4" />
              {t.saved}
            </span>
          ) : null}
        </div>
      </form>

      <section className="space-y-4 rounded-[20px] border border-line bg-white p-5">
        <h2 className="text-[13px] font-bold uppercase tracking-wide text-ink-muted">
          {t.privacy}
        </h2>

        <div>
          <p className="font-bold text-navy-900">{t.exportTitle}</p>
          <p className="mt-1 text-[14px] leading-relaxed text-ink-muted">{t.exportLede}</p>
          {exportNote ? (
            <p className="mt-2 flex items-center gap-1.5 text-[14px] font-semibold text-success">
              <Icon name="check" className="size-4" />
              {exportNote}
            </p>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const res = await requestExport();
                  if (!res.ok) return setError(t.error);
                  setExportNote(
                    t.exportQueued(
                      new Date(res.data.dueAt).toLocaleDateString(
                        ar ? 'ar-SA-u-nu-latn-ca-gregory' : 'en-GB',
                        { day: 'numeric', month: 'long', year: 'numeric' },
                      ),
                    ),
                  );
                })
              }
            >
              {t.exportAsk}
            </Button>
          )}
        </div>

        <div className="border-t border-line pt-4">
          <p className="font-bold text-danger">{t.deleteTitle}</p>
          <p className="mt-1 text-[14px] leading-relaxed text-ink-muted">{t.deleteLede}</p>

          {!confirming ? (
            <Button
              variant="outline"
              size="sm"
              className="mt-3 border-danger/40 text-danger hover:bg-danger/5"
              onClick={() => setConfirming(true)}
            >
              {t.deleteAsk}
            </Button>
          ) : (
            <div className="mt-3 space-y-3 rounded-[14px] border border-danger/30 bg-danger/5 p-4">
              <Field label={t.deleteConfirm} htmlFor="confirmWord">
                <Input
                  id="confirmWord"
                  value={confirmWord}
                  onChange={(e) => setConfirmWord(e.currentTarget.value)}
                  autoFocus
                />
              </Field>
              <div className="flex gap-3">
                <Button
                  variant="danger"
                  size="sm"
                  disabled={pending || confirmWord.trim() !== t.deleteWord}
                  onClick={() =>
                    start(async () => {
                      const res = await deleteAccount({ confirm: true });
                      if (!res.ok) return setError(t.error);
                      router.replace(`/${locale}`);
                      router.refresh();
                    })
                  }
                >
                  {pending ? '…' : t.deleteGo}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setConfirming(false);
                    setConfirmWord('');
                  }}
                >
                  {t.cancel}
                </Button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
