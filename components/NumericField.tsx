'use client';

import { useState } from 'react';

interface NumericFieldProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  id?: string;
  'aria-label'?: string;
  placeholder?: string;
  className?: string;
}

export function NumericField({
  value,
  onChange,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  step = 1,
  id,
  'aria-label': ariaLabel,
  placeholder,
  className = '',
}: NumericFieldProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const clampValue = (num: number) =>
    Math.max(min, Math.min(max, Math.floor(num)));

  const commitDraft = (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed === '') {
      onChange(min);
      return;
    }
    const parsed = Number(trimmed);
    if (Number.isFinite(parsed)) {
      onChange(clampValue(parsed));
    }
  };

  return (
    <input
      id={id}
      type="number"
      inputMode="numeric"
      min={min}
      max={max === Number.MAX_SAFE_INTEGER ? undefined : max}
      step={step}
      value={draft ?? String(value)}
      placeholder={placeholder}
      aria-label={ariaLabel}
      onFocus={() => setDraft(String(value))}
      onChange={(e) => {
        const raw = e.target.value;
        setDraft(raw);
        if (raw.trim() === '') return;
        const parsed = Number(raw);
        if (Number.isFinite(parsed) && parsed >= min && parsed <= max) {
          onChange(Math.floor(parsed));
        }
      }}
      onBlur={() => {
        if (draft !== null) {
          commitDraft(draft);
          setDraft(null);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && draft !== null) {
          commitDraft(draft);
          setDraft(null);
          e.currentTarget.blur();
        } else if (e.key === 'Escape' && draft !== null) {
          setDraft(null);
          e.currentTarget.blur();
        }
      }}
      className={className}
    />
  );
}
