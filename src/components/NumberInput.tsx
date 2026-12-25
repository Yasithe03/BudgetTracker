import React, { useEffect, useState } from 'react';

interface NumberInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  value: number;
  onValueChange: (val: number) => void;
  min?: number;
  max?: number;
}

/**
 * Clean numeric input that removes annoying leading zeros (like "050" -> "50")
 * and allows clearing the field while typing.
 */
export const NumberInput: React.FC<NumberInputProps> = ({
  value,
  onValueChange,
  min,
  max,
  onFocus,
  onBlur,
  ...rest
}) => {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState<string>(String(value));

  useEffect(() => {
    if (!focused) {
      setDraft(String(value));
    }
  }, [value, focused]);

  const clamp = (n: number) => {
    let next = n;
    if (typeof min === 'number') next = Math.max(min, next);
    if (typeof max === 'number') next = Math.min(max, next);
    return next;
  };

  return (
    <input
      {...rest}
      type="text"
      inputMode="decimal"
      value={focused ? draft : String(value)}
      onFocus={(e) => {
        setFocused(true);
        // Clear single "0" on focus so user starts typing cleanly without "050"
        setDraft(value === 0 ? '' : String(value));
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        const parsed = draft.trim() === '' ? 0 : Number(draft);
        const finalVal = Number.isFinite(parsed) ? clamp(parsed) : 0;
        setDraft(String(finalVal));
        if (finalVal !== value) onValueChange(finalVal);
        onBlur?.(e);
      }}
      onChange={(e) => {
        let raw = e.target.value;
        // Allow digits and at most one decimal point
        raw = raw.replace(/[^0-9.]/g, '');
        const parts = raw.split('.');
        if (parts.length > 2) raw = `${parts[0]}.${parts.slice(1).join('')}`;
        // Strip leading zeros like "050" -> "50", while keeping "0" and "0.5"
        if (raw.length > 1 && raw.startsWith('0') && !raw.startsWith('0.')) {
          raw = raw.replace(/^0+/, '') || '0';
        }
        setDraft(raw);
        if (raw === '' || raw === '.') {
          onValueChange(clamp(0));
          return;
        }
        const num = Number(raw);
        if (Number.isFinite(num)) {
          onValueChange(clamp(num));
        }
      }}
    />
  );
};
