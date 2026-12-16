import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled,
  className = '',
  style,
  onMouseDown,
  onMouseUp,
  onMouseLeave,
  onMouseEnter,
  onTouchStart,
  onTouchEnd,
  ...props
}) => {
  const isDisabled = Boolean(disabled || isLoading);

  const baseStyles: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    fontWeight: 600,
    borderRadius: 'var(--radius-md)',
    transition:
      'transform 200ms var(--ease-spring-apple), background-color 200ms ease, border-color 200ms ease, box-shadow 220ms var(--ease-spring-apple), opacity 180ms ease',
    cursor: isDisabled ? 'not-allowed' : 'pointer',
    opacity: isDisabled ? 0.55 : 1,
    border: '1px solid transparent',
    userSelect: 'none',
    letterSpacing: '-0.01em',
  };

  const sizeStyles: Record<string, React.CSSProperties> = {
    sm: { minHeight: '34px', padding: '0.375rem 0.85rem', fontSize: '0.8125rem' },
    md: { minHeight: '40px', padding: '0.5rem 1.15rem', fontSize: '0.875rem' },
    lg: { minHeight: '46px', padding: '0.75rem 1.5rem', fontSize: '0.9375rem' },
  };

  const variantStyles: Record<string, React.CSSProperties> = {
    primary: {
      backgroundColor: 'var(--accent-primary)',
      color: 'var(--accent-primary-text)',
      boxShadow: 'var(--shadow-sm)',
    },
    secondary: {
      backgroundColor: 'var(--bg-surface-alt)',
      color: 'var(--text-primary)',
      borderColor: 'var(--border-subtle)',
    },
    outline: {
      backgroundColor: 'var(--bg-card)',
      borderColor: 'var(--border-subtle)',
      color: 'var(--text-primary)',
      boxShadow: 'var(--shadow-sm)',
    },
    danger: {
      backgroundColor: 'var(--color-danger)',
      color: '#FFFFFF',
      boxShadow: '0 4px 12px rgba(220, 38, 38, 0.22)',
    },
    ghost: {
      backgroundColor: 'transparent',
      color: 'var(--text-secondary)',
    },
  };

  return (
    <button
      disabled={isDisabled}
      style={{
        ...baseStyles,
        ...sizeStyles[size],
        ...variantStyles[variant],
        ...style,
      }}
      className={`btn-interactive press-scale ${className}`}
      onMouseEnter={(e) => {
        if (!isDisabled) {
          e.currentTarget.style.transform = 'translateY(-1px)';
          if (variant === 'primary') {
            e.currentTarget.style.backgroundColor = 'var(--accent-primary-hover)';
            e.currentTarget.style.boxShadow = 'var(--shadow-soft)';
          } else if (variant === 'outline' || variant === 'secondary') {
            e.currentTarget.style.borderColor = 'var(--border-strong)';
          } else if (variant === 'ghost') {
            e.currentTarget.style.backgroundColor = 'var(--bg-item-hover)';
          }
        }
        onMouseEnter?.(e);
      }}
      onMouseDown={(e) => {
        if (!isDisabled) {
          e.currentTarget.style.transform = 'scale(0.985)';
        }
        onMouseDown?.(e);
      }}
      onMouseUp={(e) => {
        if (!isDisabled) {
          e.currentTarget.style.transform = 'translateY(-1px)';
        }
        onMouseUp?.(e);
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'none';
        if (variant === 'primary') {
          e.currentTarget.style.backgroundColor = 'var(--accent-primary)';
          e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
        } else if (variant === 'outline' || variant === 'secondary') {
          e.currentTarget.style.borderColor = 'var(--border-subtle)';
        } else if (variant === 'ghost') {
          e.currentTarget.style.backgroundColor = 'transparent';
        }
        onMouseLeave?.(e);
      }}
      onTouchStart={(e) => {
        if (!isDisabled) {
          e.currentTarget.style.transform = 'scale(0.985)';
        }
        onTouchStart?.(e);
      }}
      onTouchEnd={(e) => {
        e.currentTarget.style.transform = 'none';
        onTouchEnd?.(e);
      }}
      {...props}
    >
      {isLoading && (
        <span
          style={{
            width: '1em',
            height: '1em',
            border: '2px solid currentColor',
            borderRightColor: 'transparent',
            borderRadius: '50%',
            animation: 'spin 0.6s linear infinite',
            display: 'inline-block',
          }}
        />
      )}
      {children}
    </button>
  );
};
