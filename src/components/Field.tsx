import type { ComponentProps, ReactNode } from 'react';

interface FieldShellProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}

function FieldShell({ id, label, error, hint, className = '', children }: FieldShellProps) {
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && (
        <p className="field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

function describedBy(id: string, error?: string, hint?: string) {
  if (error) return `${id}-error`;
  return hint ? `${id}-hint` : undefined;
}

interface OwnProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
}

export function TextField({
  label,
  error,
  hint,
  className,
  ...input
}: OwnProps & ComponentProps<'input'>) {
  return (
    <FieldShell id={input.id} label={label} error={error} hint={hint} className={className}>
      <input
        type="text"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(input.id, error, hint)}
        {...input}
      />
    </FieldShell>
  );
}

export function SelectField({
  label,
  error,
  hint,
  className,
  children,
  ...select
}: OwnProps & ComponentProps<'select'>) {
  return (
    <FieldShell id={select.id} label={label} error={error} hint={hint} className={className}>
      <select
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(select.id, error, hint)}
        {...select}
      >
        {children}
      </select>
    </FieldShell>
  );
}
