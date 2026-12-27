'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Field, Input, Checkbox } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { saveTagSettings, setTagStatus } from './manage-actions';
import type { OwnedTag } from './data';

/**
 * What a stranger is allowed to do, and when.
 *
 * Every switch here is a promise the product makes to the owner, so each one
 * says plainly what it changes rather than naming the column behind it.
 */

const COPY = {
  ar: {
    whatOthersCan: 'ما الذي يمكن لمن يمسح الملصق فعله',
    allowMessage: 'إرسال رسالة لي',
    allowMessageHint: 'إيقافه يعني ألا يصلك شيء من هذا الملصق.',
    allowPhoto: 'إرفاق صورة',
    allowPhotoHint: 'مفيد إذا أردت أن ترى ما يقصده.',
    allowCall: 'طلب مكالمة',
    allowCallOff: 'المكالمات غير مفعّلة بعد في النظام.',
    showEmergency: 'إظهار زر الطوارئ',
    showEmergencyHint: 'يبقى الزر يعمل حتى لو أوقفت الرسائل.',
    quiet: 'ساعات الهدوء',
    quietHint: 'التنبيهات غير العاجلة تنتظر حتى الصباح. الطوارئ لا تنتظر أبدًا.',
    from: 'من',
    to: 'إلى',
    statusTitle: 'رسالة الحالة',
    statusHint: 'تظهر لمن يمسح الملصق، مثل «أعود خلال خمس دقائق».',
    statusMessage: 'الرسالة',
    statusUntil: 'تنتهي في',
    save: 'حفظ',
    saved: 'تم الحفظ',
    pause: 'إيقاف مؤقت',
    resume: 'إعادة التشغيل',
    markLost: 'الإبلاغ عن فقدان',
    unmarkLost: 'تم العثور عليه',
    pausedNote: 'الملصق موقوف: من يمسحه يرى أنه غير متاح الآن.',
    lostNote: 'الملصق مُبلّغ عنه كمفقود: من يمسحه يرى ذلك ويمكنه التواصل معك.',
    error: 'تعذّر الحفظ. حاول مرة أخرى.',
  },
  en: {
    whatOthersCan: 'What someone who scans can do',
    allowMessage: 'Send me a message',
    allowMessageHint: 'Switching it off means nothing reaches you from this tag.',
    allowPhoto: 'Attach a photo',
    allowPhotoHint: 'Useful when you want to see what they mean.',
    allowCall: 'Ask for a call',
    allowCallOff: 'Calls are not switched on in the system yet.',
    showEmergency: 'Show the emergency button',
    showEmergencyHint: 'It keeps working even if you switch messages off.',
    quiet: 'Quiet hours',
    quietHint:
      'Alerts that are not urgent wait until morning. An emergency never waits.',
    from: 'From',
    to: 'To',
    statusTitle: 'Status message',
    statusHint: 'Shown to whoever scans, such as "back in five minutes".',
    statusMessage: 'Message',
    statusUntil: 'Ends at',
    save: 'Save',
    saved: 'Saved',
    pause: 'Pause',
    resume: 'Switch back on',
    markLost: 'Report it lost',
    unmarkLost: 'Found it',
    pausedNote: 'Paused: anyone who scans sees that it is not available right now.',
    lostNote: 'Reported lost: anyone who scans sees that, and can reach you.',
    error: 'Could not save. Try again.',
  },
};

export function TagSettingsForm({
  tag,
  locale,
  callsEnabled,
}: {
  tag: OwnedTag;
  locale: string;
  callsEnabled: boolean;
}) {
  const t = COPY[locale === 'en' ? 'en' : 'ar'];
  const router = useRouter();
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const s = tag.settings;
  const [allowMessage, setAllowMessage] = useState(s?.allowMessage ?? true);
  const [allowPhoto, setAllowPhoto] = useState(s?.allowPhoto ?? true);
  const [allowCall, setAllowCall] = useState(s?.allowCall ?? false);
  const [showEmergency, setShowEmergency] = useState(s?.showEmergency ?? true);
  const [quietFrom, setQuietFrom] = useState(s?.quietFrom?.slice(0, 5) ?? '');
  const [quietTo, setQuietTo] = useState(s?.quietTo?.slice(0, 5) ?? '');
  const [statusMessage, setStatusMessage] = useState(s?.statusMessage ?? '');
  const [statusUntil, setStatusUntil] = useState(
    s?.statusUntil ? toLocalInput(s.statusUntil) : '',
  );

  function onSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaved(false);

    start(async () => {
      const res = await saveTagSettings({
        code: tag.code,
        allowMessage,
        allowPhoto,
        allowCall: callsEnabled ? allowCall : false,
        showEmergency,
        quietFrom: quietFrom || null,
        quietTo: quietTo || null,
        statusMessage: statusMessage.trim() || null,
        statusUntil: statusUntil ? new Date(statusUntil).toISOString() : null,
      });
      if (!res.ok) return setError(t.error);
      setSaved(true);
      router.refresh();
    });
  }

  function changeStatus(status: 'active' | 'paused' | 'lost') {
    setError(null);
    start(async () => {
      const res = await setTagStatus({ code: tag.code, status });
      if (!res.ok) return setError(t.error);
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      {tag.status === 'paused' ? (
        <Note tone="teal" text={t.pausedNote} icon="ban" />
      ) : null}
      {tag.status === 'lost' ? (
        <Note tone="danger" text={t.lostNote} icon="alert" />
      ) : null}

      <div className="flex flex-wrap gap-3">
        {tag.status === 'active' ? (
          <Button variant="outline" onClick={() => changeStatus('paused')} disabled={pending}>
            <Icon name="ban" />
            {t.pause}
          </Button>
        ) : null}
        {tag.status === 'paused' ? (
          <Button onClick={() => changeStatus('active')} disabled={pending}>
            <Icon name="check" />
            {t.resume}
          </Button>
        ) : null}
        {tag.status === 'lost' ? (
          <Button onClick={() => changeStatus('active')} disabled={pending}>
            <Icon name="check" />
            {t.unmarkLost}
          </Button>
        ) : (
          <Button variant="outline" onClick={() => changeStatus('lost')} disabled={pending}>
            <Icon name="alert" />
            {t.markLost}
          </Button>
        )}
      </div>

      <form onSubmit={onSave} className="space-y-6 rounded-[20px] border border-line bg-white p-5">
        {error ? (
          <p role="alert" className="rounded-xl bg-danger/10 px-3.5 py-3 text-[14px] font-medium text-danger">
            {error}
          </p>
        ) : null}

        <fieldset className="space-y-3.5">
          <legend className="mb-2 text-[13px] font-bold uppercase tracking-wide text-ink-muted">
            {t.whatOthersCan}
          </legend>

          <Checkbox
            checked={allowMessage}
            onChange={(e) => setAllowMessage(e.currentTarget.checked)}
            label={
              <>
                {t.allowMessage}
                <span className="mt-0.5 block text-[13px] text-ink-muted">
                  {t.allowMessageHint}
                </span>
              </>
            }
          />
          <Checkbox
            checked={allowPhoto}
            onChange={(e) => setAllowPhoto(e.currentTarget.checked)}
            label={
              <>
                {t.allowPhoto}
                <span className="mt-0.5 block text-[13px] text-ink-muted">
                  {t.allowPhotoHint}
                </span>
              </>
            }
          />
          <Checkbox
            checked={callsEnabled ? allowCall : false}
            disabled={!callsEnabled}
            onChange={(e) => setAllowCall(e.currentTarget.checked)}
            label={
              <>
                {t.allowCall}
                {!callsEnabled ? (
                  <span className="mt-0.5 block text-[13px] text-ink-muted">
                    {t.allowCallOff}
                  </span>
                ) : null}
              </>
            }
          />
          <Checkbox
            checked={showEmergency}
            onChange={(e) => setShowEmergency(e.currentTarget.checked)}
            label={
              <>
                {t.showEmergency}
                <span className="mt-0.5 block text-[13px] text-ink-muted">
                  {t.showEmergencyHint}
                </span>
              </>
            }
          />
        </fieldset>

        <fieldset className="space-y-3 border-t border-line pt-5">
          <legend className="mb-2 text-[13px] font-bold uppercase tracking-wide text-ink-muted">
            {t.quiet}
          </legend>
          <p className="text-[13px] leading-relaxed text-ink-muted">{t.quietHint}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t.from} htmlFor="quietFrom">
              <Input
                id="quietFrom"
                type="time"
                value={quietFrom}
                onChange={(e) => setQuietFrom(e.currentTarget.value)}
                className="numeric"
              />
            </Field>
            <Field label={t.to} htmlFor="quietTo">
              <Input
                id="quietTo"
                type="time"
                value={quietTo}
                onChange={(e) => setQuietTo(e.currentTarget.value)}
                className="numeric"
              />
            </Field>
          </div>
        </fieldset>

        <fieldset className="space-y-3 border-t border-line pt-5">
          <legend className="mb-2 text-[13px] font-bold uppercase tracking-wide text-ink-muted">
            {t.statusTitle}
          </legend>
          <Field label={t.statusMessage} htmlFor="statusMessage" hint={t.statusHint}>
            <Input
              id="statusMessage"
              value={statusMessage}
              onChange={(e) => setStatusMessage(e.currentTarget.value)}
              maxLength={140}
            />
          </Field>
          {statusMessage.trim() ? (
            <Field label={t.statusUntil} htmlFor="statusUntil">
              <Input
                id="statusUntil"
                type="datetime-local"
                value={statusUntil}
                onChange={(e) => setStatusUntil(e.currentTarget.value)}
                className="numeric"
              />
            </Field>
          ) : null}
        </fieldset>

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
    </div>
  );
}

function Note({ tone, text, icon }: { tone: 'teal' | 'danger'; text: string; icon: string }) {
  return (
    <p
      className={
        tone === 'danger'
          ? 'flex items-start gap-2 rounded-xl bg-danger/10 px-4 py-3 text-[14px] font-medium text-danger'
          : 'flex items-start gap-2 rounded-xl bg-teal/10 px-4 py-3 text-[14px] font-medium text-teal'
      }
    >
      <Icon name={icon} className="mt-px size-4 shrink-0" />
      {text}
    </p>
  );
}

/** An ISO timestamp as the value a datetime-local input expects. */
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
