import React from 'react';
import { Phone, PhoneIncoming, PhoneMissed, PhoneOutgoing, Video } from 'lucide-react';
import type { MessageDto, CallLogPayload } from '../../../types';
import { useAuthStore } from '../../../stores/authStore';
import { useCall } from '../hooks/useCall';

export interface CallLogMessageBubbleProps {
  message: MessageDto;
  otherMember?: {
    userId: string;
    displayName: string;
    avatarUrl?: string | null;
  } | null;
}

export const CallLogMessageBubble: React.FC<CallLogMessageBubbleProps> = ({ message, otherMember }) => {
  const currentUserId = useAuthStore((s) => s.user?.id);
  const { startCall } = useCall();

  let payload: Partial<CallLogPayload> = {};

  try {
    if (message.content && message.content.trim().startsWith('{')) {
      payload = JSON.parse(message.content);
    } else {
      payload = { text: message.content };
    }
  } catch {
    payload = { text: message.content };
  }

  const isCaller = Boolean(
    currentUserId &&
      (payload.callerId
        ? payload.callerId.toLowerCase() === currentUserId.toLowerCase()
        : message.senderId.toLowerCase() === currentUserId.toLowerCase())
  );

  const isVideo = payload.callType === 'Video' || payload.text?.toLowerCase().includes('video');
  const isMissed =
    payload.status === 'Missed' ||
    payload.status === 'Rejected' ||
    payload.status === 'Busy' ||
    payload.status === 'Failed' ||
    payload.text?.toLowerCase().includes('nhỡ') ||
    payload.text?.toLowerCase().includes('từ chối') ||
    payload.text?.toLowerCase().includes('bận');

  // Title generation
  let titleText = payload.text;
  if (!titleText) {
    if (isMissed) {
      titleText = isVideo ? 'Cuộc gọi video nhỡ' : 'Cuộc gọi thoại nhỡ';
    } else if (payload.durationFormatted) {
      titleText = `${isVideo ? 'Cuộc gọi video' : 'Cuộc gọi thoại'} (${payload.durationFormatted})`;
    } else {
      titleText = isVideo ? 'Cuộc gọi video' : 'Cuộc gọi thoại';
    }
  }

  const handleCallBack = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (otherMember?.userId) {
      startCall(
        message.conversationId,
        otherMember.userId,
        otherMember.displayName,
        otherMember.avatarUrl,
        isVideo ? 'Video' : 'Voice'
      );
    }
  };

  const formattedTime = new Date(message.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <>
      <style>{`
        .call-back-btn:hover {
          background-color: rgba(2, 132, 199, 0.18) !important;
          transform: translateY(-1px);
        }
        .call-back-btn:active {
          transform: translateY(0);
        }
      `}</style>
      <div
        role="group"
        aria-label="Nhật ký cuộc gọi"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.75rem',
          padding: '0.625rem 0.875rem',
          borderRadius: '14px',
          backgroundColor: isMissed
            ? 'rgba(239, 68, 68, 0.14)'
            : isCaller
            ? 'rgba(255, 255, 255, 0.12)'
            : 'var(--bg-surface-alt, #F2F3F0)',
          border: 'none',
          maxWidth: '340px',
        }}
      >
        {/* Status Icon */}
        <div
          style={{
            width: '38px',
            height: '38px',
            borderRadius: '50%',
            backgroundColor: isMissed ? '#fee2e2' : isVideo ? '#e0f2fe' : '#dcfce7',
            color: isMissed ? '#ef4444' : isVideo ? '#0284c7' : '#16a34a',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {isMissed ? (
            <PhoneMissed size={18} />
          ) : isVideo ? (
            <Video size={18} />
          ) : isCaller ? (
            <PhoneOutgoing size={18} />
          ) : (
            <PhoneIncoming size={18} />
          )}
        </div>

        {/* Text Details */}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
          <span
            style={{
              fontSize: '0.875rem',
              fontWeight: 600,
              color: isMissed ? (isCaller ? '#FCA5A5' : '#DC2626') : isCaller ? '#FFFFFF' : 'var(--text-primary, #111827)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {titleText}
          </span>
          <span style={{ fontSize: '0.75rem', color: isCaller ? 'rgba(255,255,255,0.72)' : 'var(--text-muted, #6B7280)' }}>
            {formattedTime}
          </span>
        </div>

        {/* Quick Callback Button */}
        {otherMember?.userId && (
          <button
            type="button"
            className="call-back-btn"
            onClick={handleCallBack}
            style={{
              border: 'none',
              color: isCaller ? '#FFFFFF' : '#141B29',
              fontSize: '0.8125rem',
              fontWeight: 600,
              cursor: 'pointer',
              padding: '6px 10px',
              borderRadius: '8px',
              backgroundColor: isCaller ? 'rgba(255, 255, 255, 0.16)' : 'rgba(20, 27, 41, 0.08)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.375rem',
              flexShrink: 0,
              transition: 'all 0.15s ease',
            }}
            title={isVideo ? 'Gọi lại video' : 'Gọi lại thoại'}
            aria-label={isVideo ? 'Gọi lại video' : 'Gọi lại thoại'}
          >
            {isVideo ? <Video size={14} /> : <Phone size={14} />}
            <span>Gọi lại</span>
          </button>
        )}
      </div>
    </>
  );
};
