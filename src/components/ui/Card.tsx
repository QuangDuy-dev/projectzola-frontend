import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  hoverable = false,
  style,
  className = '',
  onMouseEnter,
  onMouseLeave,
  ...props
}) => {
  return (
    <div
      style={{
        backgroundColor: 'var(--bg-card)',
        borderRadius: 'var(--radius-xl)',
        border: '1px solid var(--border-subtle)',
        boxShadow: 'var(--shadow-soft)',
        padding: 'var(--spacing-md)',
        transition: hoverable
          ? 'transform 240ms var(--ease-spring-apple), box-shadow 240ms var(--ease-spring-apple), border-color 200ms ease, background-color 220ms ease'
          : 'background-color 220ms ease, border-color 220ms ease',
        ...style,
      }}
      className={className}
      onMouseEnter={(e) => {
        if (hoverable) {
          e.currentTarget.style.transform = 'translateY(-2px)';
          e.currentTarget.style.boxShadow = 'var(--shadow-soft-hover)';
          e.currentTarget.style.borderColor = 'var(--border-strong)';
        }
        onMouseEnter?.(e);
      }}
      onMouseLeave={(e) => {
        if (hoverable) {
          e.currentTarget.style.transform = 'none';
          e.currentTarget.style.boxShadow = 'var(--shadow-soft)';
          e.currentTarget.style.borderColor = 'var(--border-subtle)';
        }
        onMouseLeave?.(e);
      }}
      {...props}
    >
      {children}
    </div>
  );
};
