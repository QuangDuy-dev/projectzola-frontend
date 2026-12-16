import React from 'react';

export const LoadingState: React.FC<{ message?: string }> = ({ message = 'Đang tải dữ liệu...' }) => {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        padding: '0.5rem 0',
        width: '100%',
      }}
    >
      {[0, 1].map((idx) => (
        <div
          key={idx}
          style={{
            padding: '1.25rem',
            borderRadius: '18px',
            backgroundColor: 'var(--bg-card, #FFFFFF)',
            border: '1px solid var(--border-subtle, #DCDFD9)',
            boxShadow: 'var(--shadow-card, 0 6px 20px rgba(0, 0, 0, 0.05))',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div className="soft-skeleton" style={{ width: '40px', height: '40px', borderRadius: '50%', flexShrink: 0 }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: 1 }}>
              <div className="soft-skeleton" style={{ width: idx === 0 ? '38%' : '32%', height: '13px', borderRadius: '999px' }} />
              <div className="soft-skeleton" style={{ width: '22%', height: '10px', borderRadius: '999px' }} />
            </div>
          </div>
          <div className="soft-skeleton" style={{ width: '92%', height: '12px', borderRadius: '999px' }} />
          <div className="soft-skeleton" style={{ width: idx === 0 ? '74%' : '62%', height: '12px', borderRadius: '999px' }} />
        </div>
      ))}
      <div style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-muted, #6B7280)', fontWeight: 500 }}>
        {message}
      </div>
    </div>
  );
};
