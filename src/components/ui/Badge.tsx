import React from 'react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  style,
  ...props
}) => {
  const variantStyles: Record<string, React.CSSProperties> = {
    default: { backgroundColor: 'var(--bg-surface-alt)', color: 'var(--text-secondary)', border: '1px solid var(--border-subtle)' },
    primary: { backgroundColor: 'var(--accent-primary-soft)', color: 'var(--accent-primary)' },
    success: { backgroundColor: 'var(--color-success-bg)', color: 'var(--color-success)' },
    warning: { backgroundColor: 'var(--color-warning-bg)', color: 'var(--color-warning)' },
    danger: { backgroundColor: 'var(--color-danger-bg)', color: 'var(--color-danger)' },
    info: { backgroundColor: 'var(--color-info-bg)', color: 'var(--color-info)' },
  };

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '0.18rem 0.6rem',
        fontSize: '0.72rem',
        fontWeight: 600,
        borderRadius: 'var(--radius-full)',
        letterSpacing: '0.01em',
        ...variantStyles[variant],
        ...style,
      }}
      {...props}
    >
      {children}
    </span>
  );
};
