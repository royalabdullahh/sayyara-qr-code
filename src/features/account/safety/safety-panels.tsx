'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Checkbox } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { addEmergencyContact, removeEmergencyContact } from './actions';
import type { Contact } from './data';

const COPY = {
  ar: {
    title: 'جهات الطوارئ',
    lede: 'حتى خمسة أشخاص. نرسل لكل واحد رسالة نطلب فيها موافقته، ويمكنه الانسحاب في أي وقت.',
    add: 'إضافة جهة',
    name: 'الاسم',
    relation: 'صلة القرابة',
    relationHint: 'مثل: الزوجة، الأخ، صديق.',
    phone: 'رقم الجوال',
    priority: 'الأولوية',
    normalAlerts: 'يصله أيضًا التنبيهات العادية',
    normalAlertsHint: 'مناسب لمن يقود السيارة معك.',
    save: 'حفظ',
    cancel: 'إلغاء',
    remove: 'حذف',
    removeAsk: 'حذف هذه الجهة؟',
    states: { agreed: 'وافق', waiting: 'بانتظار الموافقة', left: 'انسحب' },
    none: 'لا توجد جهات طوارئ.',
    full: 'وصلت للحد الأقصى: خمس جهات.',
    errors: {
      name_required: 'أدخل الاسم.',
      bad_phone: 'أدخل رقم جوال سعودي صحيح.',
      own_number: 'هذا رقمك أنت.',
      already_added: 'هذا الرقم مضاف من قبل.',
      too_many_contacts: 'وصلت للحد الأقصى: خمس جهات.',
      server_error: 'حدث خطأ. حاول مرة أخرى.',
    } as Record<string, string>,
  },
  en: {
    title: 'Emergency contacts',
    lede: 'Up to five people. Each is sent a message asking them to agree, and can opt out at any time.',
    add: 'Add a contact',
    name: 'Name',
    relation: 'Relationship',
    relationHint: 'Such as: wife, brother, friend.',
    phone: 'Mobile number',
    priority: 'Priority',
    normalAlerts: 'Also send them normal alerts',
    normalAlertsHint: 'Good for someone who drives the car with you.',
    save: 'Save',
    cancel: 'Cancel',
    remove: 'Remove',
    removeAsk: 'Remove this contact?',
    states: { agreed: 'Agreed', waiting: 'Waiting to agree', left: 'Opted out' },
    none: 'No emergency contacts.',
    full: 'You have reached the limit of five.',
    errors: {
      name_required: 'Enter a name.',
      bad_phone: 'Enter a valid Saudi mobile number.',
      own_number: 'That is your own number.',
      already_added: 'That number is already on the list.',
      too_many_contacts: 'You have reached the limit of five.',
      server_error: 'Something went wrong. Try again.',
    } as Record<string, string>,
  },
};

export function ContactsPanel({
  contacts,
  locale,
}: {
  contacts: Contact[];
  locale: string;
}) {
  const ar = locale !== 'en';
  const t = COPY[ar ? 'ar' : 'en'];
  const router = useRouter();
  const [pending, start] = useTransition();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [normalAlerts, setNormalAlerts] = useState(false);

  const full = contacts.length >= 5;

  function onAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError(null);

    start(async () => {
      const res = await addEmergencyContact({
        name: String(form.get('name') ?? ''),
        relation: String(form.get('relation') ?? '') || undefined,
        phone: String(form.get('phone') ?? ''),
        priority: Number(form.get('priority') ?? 1),
        getsNormalAlerts: normalAlerts,
      });
      if (!res.ok) {
        setError(t.errors[res.error] ?? t.errors.server_error!);
        return;
      }
      setAdding(false);
      setNormalAlerts(false);
      router.refresh();
    });
  }

  return (
    <section className="space-y-4 rounded-[20px] border border-line bg-white p-5">
      <div>
        <h2 className="text-lg font-extrabold text-navy-900">{t.title}</h2>
        <p className="mt-1 text-[14px] leading-relaxed text-ink-muted">{t.lede}</p>
      </div>

      {error ? (
        <p role="alert" className="rounded-xl bg-danger/10 px-3.5 py-3 text-[14px] font-medium text-danger">
          {error}
        </p>
      ) : null}

      {contacts.length === 0 ? (
        <p className="text-[15px] text-ink-muted">{t.none}</p>
      ) : (
        <ul className="divide-y divide-line">
          {contacts.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="font-semibold text-navy-900">
                  {c.name}
                  {c.relation ? (
                    <span className="font-normal text-ink-muted"> · {c.relation}</span>
                  ) : null}
                </p>
                <p className="numeric mt-0.5 text-[13px] text-ink-muted" dir="ltr">
                  {c.phoneMasked}
                </p>
                <span
                  className={
                    c.state === 'agreed'
                      ? 'mt-1 inline-block rounded-full bg-success/15 px-2 py-0.5 text-[12px] font-semibold text-[#0f7a3d]'
                      : c.state === 'left'
                        ? 'mt-1 inline-block rounded-full bg-surface px-2 py-0.5 text-[12px] font-semibold text-ink-muted'
                        : 'mt-1 inline-block rounded-full bg-gold-100 px-2 py-0.5 text-[12px] font-semibold text-navy-800'
                  }
                >
                  {t.states[c.state]}
                </span>
              </div>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  if (!confirm(t.removeAsk)) return;
                  start(async () => {
                    await removeEmergencyContact({ id: c.id });
                    router.refresh();
                  });
                }}
                className="flex h-11 shrink-0 items-center px-2 text-[14px] font-semibold text-danger hover:underline disabled:opacity-50"
              >
                {t.remove}
              </button>
            </li>
          ))}
        </ul>
      )}

      {adding ? (
        <form onSubmit={onAdd} className="space-y-4 border-t border-line pt-4">
          <Field label={t.name} htmlFor="name" required>
            <Input id="name" name="name" required autoFocus maxLength={80} />
          </Field>
          <Field label={t.relation} htmlFor="relation" hint={t.relationHint}>
            <Input id="relation" name="relation" maxLength={40} />
          </Field>
          <Field label={t.phone} htmlFor="phone" required>
            <Input id="phone" name="phone" type="tel" inputMode="numeric" required dir="ltr" />
          </Field>
          <Field label={t.priority} htmlFor="priority">
            <Select id="priority" name="priority" defaultValue="1">
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
          </Field>
          <Checkbox
            checked={normalAlerts}
            onChange={(e) => setNormalAlerts(e.currentTarget.checked)}
            label={
              <>
                {t.normalAlerts}
                <span className="mt-0.5 block text-[13px] text-ink-muted">
                  {t.normalAlertsHint}
                </span>
              </>
            }
          />
          <div className="flex gap-3">
            <Button type="submit" disabled={pending}>
              {pending ? '…' : t.save}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setAdding(false)}>
              {t.cancel}
            </Button>
          </div>
        </form>
      ) : full ? (
        <p className="border-t border-line pt-4 text-[14px] text-ink-muted">{t.full}</p>
      ) : (
        <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
          <Icon name="user" />
          {t.add}
        </Button>
      )}
    </section>
  );
}
