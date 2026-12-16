import React, { useId, useState } from 'react';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, style, id, rows = 3, onFocus, onBlur, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id || (label ? `textarea-${generatedId}` : undefined);
    const [isFocused, setIsFocused] = useState(false);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', width: '100%' }}>
        {label && (
          <label
            htmlFor={inputId}
            style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}
          >
            {label}
          </label>
        )}
        <textarea
          id={inputId}
          ref={ref}
          rows={rows}
          style={{
            width: '100%',
            padding: '0.6rem 0.9rem',
            borderRadius: 'var(--radius-md)',
            border: `1px solid ${
              error
                ? 'var(--color-danger)'
                : isFocused
                ? 'var(--accent-primary)'
                : 'var(--border-subtle)'
            }`,
            backgroundColor: 'var(--bg-card)',
            color: 'var(--text-primary)',
            outline: 'none',
            fontSize: '0.875rem',
            resize: 'vertical',
            boxShadow:
              isFocused && !error
                ? '0 0 0 3px var(--accent-primary-soft)'
                : 'var(--shadow-sm)',
            transition:
              'border-color 180ms var(--ease-spring-apple), box-shadow 180ms var(--ease-spring-apple)',
            ...style,
          }}
          onFocus={(e) => {
            setIsFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            onBlur?.(e);
          }}
          {...props}
        />
        {error && (
          <span style={{ fontSize: '0.75rem', color: 'var(--color-danger)', fontWeight: 500 }}>
            {error}
          </span>
        )}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
