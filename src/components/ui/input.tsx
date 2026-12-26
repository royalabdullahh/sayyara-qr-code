'use client';
import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

const fieldBase = [
  'w-full rounded-[14px] border bg-white px-4 text-[15px] text-navy-900',
  'placeholder:text-ink-muted/60',
  'transition-colors duration-150',
  'focus:border-navy-500 focus:outline-2 focus:outline-offset-2 focus:outline-gold-500',
  'disabled:cursor-not-allowed disabled:bg-surface disabled:opacity-60',
].join(' ');

export function Field({
  label,
  hint,
  error,
  required,
  children,
  htmlFor,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-[13px] font-semibold text-navy-800">
        {label}
        {required ? <span className="ms-1 text-danger">*</span> : null}
      </label>
      {children}
      {/* role=alert so a screen reader announces the error when it appears */}
      {error ? (
        <p role="alert" className="text-[13px] font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[13px] text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({
  className,
  error,
  ...props
}: ComponentProps<'input'> & { error?: boolean }) {
  return (
    <input
      className={cn(fieldBase, 'h-12', error ? 'border-danger' : 'border-line', className)}
      aria-invalid={error || undefined}
      {...props}
    />
  );
}

export function Textarea({
  className,
  error,
  ...props
}: ComponentProps<'textarea'> & { error?: boolean }) {
  return (
    <textarea
      className={cn(fieldBase, 'min-h-28 py-3 leading-relaxed', error ? 'border-danger' : 'border-line', className)}
      aria-invalid={error || undefined}
      {...props}
    />
  );
}

export function Select({
  className,
  error,
  children,
  ...props
}: ComponentProps<'select'> & { error?: boolean }) {
  return (
    <select
      className={cn(
        fieldBase,
        'h-12 appearance-none bg-[length:16px] bg-no-repeat pe-10',
        // Chevron drawn as a background image so it sits on the correct
        // side in both writing directions.
        "bg-[url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%235A6477' stroke-width='2'%3E%3Cpath d='M4 6l4 4 4-4'/%3E%3C/svg%3E\")]",
        'bg-[position:right_1rem_center] rtl:bg-[position:left_1rem_center]',
        error ? 'border-danger' : 'border-line',
        className,
      )}
      aria-invalid={error || undefined}
      {...props}
    >
      {children}
    </select>
  );
}

/**
 * Saudi mobile input. The +966 prefix is fixed and outside the field, so
 * people type the nine digits they know. Always left-to-right, even in
 * Arabic, because a phone number is not Arabic text.
 */
export function PhoneInput({
  className,
  error,
  ...props
}: Omit<ComponentProps<'input'>, 'type'> & { error?: boolean }) {
  return (
    <div
      dir="ltr"
      className={cn(
        'flex h-12 items-center overflow-hidden rounded-[14px] border bg-white',
        'focus-within:border-navy-500 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-gold-500',
        error ? 'border-danger' : 'border-line',
        className,
      )}
    >
      <span className="flex h-full select-none items-center border-e border-line bg-surface px-3 text-[15px] font-semibold text-navy-700">
        +966
      </span>
      <input
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="5X XXX XXXX"
        maxLength={12}
        className="h-full flex-1 bg-transparent px-3 text-[15px] tracking-wide text-navy-900 outline-none placeholder:text-ink-muted/60"
        aria-invalid={error || undefined}
        {...props}
      />
    </div>
  );
}

export function Checkbox({
  label,
  className,
  ...props
}: ComponentProps<'input'> & { label: ReactNode }) {
  const id = useId();
  return (
    <label htmlFor={props.id ?? id} className="flex cursor-pointer items-start gap-3">
      <input
        id={props.id ?? id}
        type="checkbox"
        className={cn(
          'mt-0.5 size-5 shrink-0 rounded-[6px] border-line text-navy-900',
          'accent-navy-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500',
          className,
        )}
        {...props}
      />
      <span className="text-[15px] leading-snug text-ink">{label}</span>
    </label>
  );
}
