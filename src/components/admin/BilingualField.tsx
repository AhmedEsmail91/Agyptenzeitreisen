'use client';

import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';

import { Input, Textarea } from '@/components/ui/Input';
import { cn } from '@/lib/utils/cn';
import type { Localized, LocalizedList } from '@/types/common';

type Language = 'de' | 'en';

const LANGUAGES: { code: Language; label: string }[] = [
  { code: 'de', label: 'Deutsch' },
  { code: 'en', label: 'English' },
];

/**
 * One bilingual content field, with a tab per language.
 *
 * German is first because it is the site's default locale; English is the second
 * language. When English is left empty the site falls back to the German text.
 * The other language's content is kept mounted, so switching tabs never loses a
 * half-typed draft.
 */
export function BilingualField({
  label,
  value,
  onChange,
  multiline = false,
  rows = 5,
  hint,
  error,
  required = false,
  placeholder,
}: {
  label: string;
  value: Localized;
  onChange: (value: Localized) => void;
  multiline?: boolean;
  rows?: number;
  hint?: string;
  error?: string;
  required?: boolean;
  placeholder?: { de?: string; en?: string };
}) {
  const id = useId();
  const t = useTranslations('admin.bilingualField');
  const [active, setActive] = useState<Language>('de');
  const errorId = error ? `${id}-error` : undefined;
  const hintId = hint ? `${id}-hint` : undefined;

  const Control = multiline ? Textarea : Input;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-caption font-semibold text-secondary">
          {label}
          {required ? (
            <span className="text-danger ms-1" aria-hidden>
              *
            </span>
          ) : null}
        </span>

        <div role="tablist" aria-label={t('languageTabLabel', { label })} className="flex gap-1">
          {LANGUAGES.map((language) => {
            const isActive = language.code === active;
            const filled = value[language.code]?.trim().length > 0;

            return (
              <button
                key={language.code}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`${id}-${language.code}`}
                onClick={() => setActive(language.code)}
                className={cn(
                  'flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-caption font-semibold transition-colors duration-150',
                  isActive
                    ? 'bg-secondary text-cream'
                    : 'bg-surface-sunk text-ink-soft hover:text-secondary',
                )}
              >
                {language.label}
                {/* A quiet dot marks which language already has content. */}
                <span
                  aria-hidden
                  className={cn(
                    'size-1.5 rounded-full',
                    filled ? 'bg-success' : isActive ? 'bg-cream/40' : 'bg-sand-muted',
                  )}
                />
              </button>
            );
          })}
        </div>
      </div>

      {LANGUAGES.map((language) => (
        <div
          key={language.code}
          id={`${id}-${language.code}`}
          role="tabpanel"
          hidden={language.code !== active}
        >
          <Control
            id={language.code === active ? id : undefined}
            dir="ltr"
            lang={language.code}
            rows={multiline ? rows : undefined}
            value={value[language.code] ?? ''}
            onChange={(event: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) =>
              onChange({ ...value, [language.code]: event.target.value })
            }
            placeholder={placeholder?.[language.code]}
            aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
            aria-invalid={error ? true : undefined}
          />
        </div>
      ))}

      {hint && !error ? (
        <p id={hintId} className="text-caption text-ink-soft">
          {hint}
        </p>
      ) : null}

      {error ? (
        <p id={errorId} className="text-caption font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * A bilingual list — included services, activities, notes. Entries are edited as one
 * line each, which is how the admin thinks about them and how they render.
 */
export function BilingualListField({
  label,
  value,
  onChange,
  hint,
  placeholder,
}: {
  label: string;
  value: LocalizedList;
  onChange: (value: LocalizedList) => void;
  hint?: string;
  placeholder?: { de?: string; en?: string };
}) {
  const t = useTranslations('admin.bilingualField');

  // The text exactly as typed, empty lines included. The form only receives the cleaned list.
  const [text, setText] = useState<Localized>(() => ({
    de: value.de.join('\n'),
    en: value.en.join('\n'),
  }));

  // If the list is replaced from outside (e.g. after saving), show the new list.
  const sameAsTyped =
    sameItems(splitLines(text.de), value.de) && sameItems(splitLines(text.en), value.en);
  if (!sameAsTyped) {
    setText({ de: value.de.join('\n'), en: value.en.join('\n') });
  }

  return (
    <BilingualField
      label={label}
      value={text}
      multiline
      rows={5}
      hint={hint ?? t('oneItemPerLine')}
      placeholder={placeholder}
      onChange={(next) => {
        setText(next);
        onChange({ de: splitLines(next.de), en: splitLines(next.en) });
      }}
    />
  );
}

function sameItems(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((item, index) => item === b[index]);
}

function splitLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}
