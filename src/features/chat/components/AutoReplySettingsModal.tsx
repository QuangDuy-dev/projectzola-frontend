import React, { useEffect, useId, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Bot, CheckCircle2, Clock, MessageSquareText, Users } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { LoadingState } from '../../../components/common/LoadingState';
import { autoReplyService } from '../../../services/api/services';
import type { AutoReplyAudience, AutoReplySettings } from '../../../types';

export interface AutoReplySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const DEFAULT_SETTINGS: AutoReplySettings = {
  enableFirstMessageReply: false,
  firstMessageContent: '',
  enableOfflineReply: false,
  offlineMessageContent: '',
  offlineCooldownMinutes: 30,
  audience: 'All',
};

const AUDIENCE_OPTIONS: { value: AutoReplyAudience; label: string; description: string }[] = [
  { value: 'All', label: 'Tất cả', description: 'Áp dụng cho cả bạn bè và người lạ' },
  { value: 'FriendsOnly', label: 'Chỉ bạn bè', description: 'Chỉ gửi tự động cho người đã kết bạn' },
  { value: 'StrangersOnly', label: 'Chỉ người lạ', description: 'Chỉ gửi tự động cho người chưa kết bạn' },
];

export const AutoReplySettingsModal: React.FC<AutoReplySettingsModalProps> = ({ isOpen, onClose }) => {
  const queryClient = useQueryClient();
  const baseId = useId();

  const [formState, setFormState] = useState<AutoReplySettings>(DEFAULT_SETTINGS);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const { data, isLoading, error: loadError } = useQuery({
    queryKey: ['auto-reply-settings'],
    queryFn: autoReplyService.getSettings,
    enabled: isOpen,
  });

  useEffect(() => {
    if (!isOpen) {
      setValidationError(null);
      setSaveSuccess(null);
      return;
    }
    if (data) {
      setFormState({
        enableFirstMessageReply: Boolean(data.enableFirstMessageReply),
        firstMessageContent: data.firstMessageContent ?? '',
        enableOfflineReply: Boolean(data.enableOfflineReply),
        offlineMessageContent: data.offlineMessageContent ?? '',
        offlineCooldownMinutes:
          typeof data.offlineCooldownMinutes === 'number' && data.offlineCooldownMinutes > 0
            ? data.offlineCooldownMinutes
            : 30,
        audience: data.audience || 'All',
      });
    }
  }, [data, isOpen]);

  const saveMutation = useMutation({
    mutationFn: (payload: AutoReplySettings) => autoReplyService.updateSettings(payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(['auto-reply-settings'], updated);
      setValidationError(null);
      setSaveSuccess('Đã lưu cài đặt tin nhắn tự động.');
    },
    onError: (err: any) => {
      setSaveSuccess(null);
      setValidationError(
        err?.response?.data?.message || err?.message || 'Không thể lưu cài đặt tin nhắn tự động.'
      );
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setSaveSuccess(null);

    const firstText = (formState.firstMessageContent ?? '').trim();
    const offlineText = (formState.offlineMessageContent ?? '').trim();

    if (formState.enableFirstMessageReply && !firstText) {
      setValidationError('Vui lòng nhập nội dung cho tin nhắn tự động khi nhắn lần đầu.');
      return;
    }

    if (formState.enableOfflineReply && !offlineText) {
      setValidationError('Vui lòng nhập nội dung cho tin nhắn tự động khi bạn Offline.');
      return;
    }

    const cooldown = Number(formState.offlineCooldownMinutes);
    if (!Number.isFinite(cooldown) || cooldown < 1 || cooldown > 10080) {
      setValidationError('Thời gian chờ gửi lại khi Offline phải từ 1 đến 10080 phút.');
      return;
    }

    saveMutation.mutate({
      enableFirstMessageReply: formState.enableFirstMessageReply,
      firstMessageContent: firstText,
      enableOfflineReply: formState.enableOfflineReply,
      offlineMessageContent: offlineText,
      offlineCooldownMinutes: Math.round(cooldown),
      audience: formState.audience,
    });
  };

  const renderToggleSwitch = (
    id: string,
    checked: boolean,
    onChange: (checked: boolean) => void,
    label: string
  ) => (
    <label
      htmlFor={id}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.625rem',
        cursor: 'pointer',
        userSelect: 'none',
      }}
    >
      <span
        style={{
          position: 'relative',
          display: 'inline-flex',
          alignItems: 'center',
          width: '44px',
          height: '24px',
          borderRadius: 'var(--radius-full)',
          backgroundColor: checked ? 'var(--color-primary)' : 'var(--color-border-strong)',
          transition: 'background-color var(--dur-feedback) var(--ease-out)',
          flexShrink: 0,
        }}
      >
        <input
          id={id}
          type="checkbox"
          role="switch"
          aria-checked={checked}
          {...({ switch: '' } as any)}
          checked={checked}
          onChange={(e) => {
            setSaveSuccess(null);
            onChange(e.target.checked);
          }}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            opacity: 0,
            margin: 0,
            cursor: 'pointer',
          }}
        />
        <span
          style={{
            width: '18px',
            height: '18px',
            borderRadius: '50%',
            backgroundColor: '#ffffff',
            boxShadow: 'var(--shadow-sm)',
            transform: checked ? 'translateX(23px)' : 'translateX(3px)',
            transition: 'transform var(--dur-feedback) var(--ease-out)',
            pointerEvents: 'none',
          }}
        />
      </span>
      <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text)' }}>
        {label}
      </span>
    </label>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Cài đặt tin nhắn tự động"
      maxWidth="560px"
    >
      {isLoading ? (
        <LoadingState message="Đang tải cấu hình tin nhắn tự động..." />
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.125rem' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.625rem',
              padding: '0.75rem 0.875rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--color-info-bg)',
              border: '1px solid var(--color-info-border)',
              color: 'var(--color-info)',
              fontSize: '0.8125rem',
              lineHeight: 1.45,
            }}
          >
            <Bot size={18} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span>
              Hệ thống chỉ tự động phản hồi trong trò chuyện 1-1. Nếu cả hai chế độ cùng khớp, tin nhắn chào lần đầu sẽ được ưu tiên.
            </span>
          </div>

          {loadError && (
            <div
              role="alert"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.75rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--color-danger-bg)',
                color: 'var(--color-danger)',
                fontSize: '0.8125rem',
              }}
            >
              <AlertCircle size={16} />
              <span>Không thể tải cấu hình hiện tại. Bạn vẫn có thể thiết lập và lưu lại.</span>
            </div>
          )}

          {validationError && (
            <div
              role="alert"
              aria-live="polite"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.75rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--color-danger-bg)',
                color: 'var(--color-danger)',
                border: '1px solid var(--color-danger-border)',
                fontSize: '0.8125rem',
              }}
            >
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{validationError}</span>
            </div>
          )}

          {saveSuccess && (
            <div
              role="status"
              aria-live="polite"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.75rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--color-success-bg)',
                color: 'var(--color-success)',
                border: '1px solid var(--color-success-border)',
                fontSize: '0.8125rem',
                fontWeight: 600,
              }}
            >
              <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
              <span>{saveSuccess}</span>
            </div>
          )}

          {/* Section 1: First message reply */}
          <fieldset
            style={{
              border: '1px solid var(--color-border-strong)',
              borderRadius: 'var(--radius-lg)',
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
            }}
          >
            <legend
              style={{
                padding: '0 0.375rem',
                fontSize: '0.875rem',
                fontWeight: 700,
                color: 'var(--color-text)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.375rem',
              }}
            >
              <MessageSquareText size={15} color="var(--color-primary)" />
              <span>Tin nhắn tự động khi nhắn lần đầu</span>
            </legend>

            {renderToggleSwitch(
              `${baseId}-first-toggle`,
              formState.enableFirstMessageReply,
              (checked) => setFormState((prev) => ({ ...prev, enableFirstMessageReply: checked })),
              formState.enableFirstMessageReply ? 'Đang bật' : 'Đang tắt'
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <label
                htmlFor={`${baseId}-first-content`}
                style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--color-text-muted)' }}
              >
                Nội dung lời chào khi có người nhắn tin lần đầu
              </label>
              <textarea
                id={`${baseId}-first-content`}
                name="firstMessageContent"
                rows={3}
                maxLength={1000}
                value={formState.firstMessageContent ?? ''}
                onChange={(e) => {
                  setSaveSuccess(null);
                  setValidationError(null);
                  setFormState((prev) => ({ ...prev, firstMessageContent: e.target.value }));
                }}
                placeholder="Ví dụ: Xin chào! Cảm ơn bạn đã liên hệ, mình sẽ phản hồi trong thời gian sớm nhất."
                style={{
                  width: '100%',
                  padding: '0.625rem 0.75rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-border-strong)',
                  backgroundColor: 'var(--color-surface)',
                  color: 'var(--color-text)',
                  fontSize: '0.875rem',
                  resize: 'vertical',
                  outline: 'none',
                }}
              />
            </div>
          </fieldset>

          {/* Section 2: Offline reply */}
          <fieldset
            style={{
              border: '1px solid var(--color-border-strong)',
              borderRadius: 'var(--radius-lg)',
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
            }}
          >
            <legend
              style={{
                padding: '0 0.375rem',
                fontSize: '0.875rem',
                fontWeight: 700,
                color: 'var(--color-text)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.375rem',
              }}
            >
              <Clock size={15} color="var(--color-primary)" />
              <span>Tin nhắn tự động khi tôi Offline</span>
            </legend>

            {renderToggleSwitch(
              `${baseId}-offline-toggle`,
              formState.enableOfflineReply,
              (checked) => setFormState((prev) => ({ ...prev, enableOfflineReply: checked })),
              formState.enableOfflineReply ? 'Đang bật' : 'Đang tắt'
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <label
                htmlFor={`${baseId}-offline-content`}
                style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--color-text-muted)' }}
              >
                Nội dung tự động trả lời khi không trực tuyến
              </label>
              <textarea
                id={`${baseId}-offline-content`}
                name="offlineMessageContent"
                rows={3}
                maxLength={1000}
                value={formState.offlineMessageContent ?? ''}
                onChange={(e) => {
                  setSaveSuccess(null);
                  setValidationError(null);
                  setFormState((prev) => ({ ...prev, offlineMessageContent: e.target.value }));
                }}
                placeholder="Ví dụ: Hiện tại mình đang ngoại tuyến, sẽ trả lời bạn ngay khi online nhé!"
                style={{
                  width: '100%',
                  padding: '0.625rem 0.75rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-border-strong)',
                  backgroundColor: 'var(--color-surface)',
                  color: 'var(--color-text)',
                  fontSize: '0.875rem',
                  resize: 'vertical',
                  outline: 'none',
                }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
              <label
                htmlFor={`${baseId}-cooldown`}
                style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--color-text-muted)' }}
              >
                Thời gian chờ gửi lại cho cùng một người (phút)
              </label>
              <input
                id={`${baseId}-cooldown`}
                name="offlineCooldownMinutes"
                type="number"
                min={1}
                max={10080}
                value={formState.offlineCooldownMinutes}
                onChange={(e) => {
                  setSaveSuccess(null);
                  setValidationError(null);
                  setFormState((prev) => ({
                    ...prev,
                    offlineCooldownMinutes: Number(e.target.value || 30),
                  }));
                }}
                style={{
                  width: '100px',
                  padding: '0.45rem 0.65rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-border-strong)',
                  backgroundColor: 'var(--color-surface)',
                  color: 'var(--color-text)',
                  fontSize: '0.875rem',
                  textAlign: 'right',
                }}
              />
            </div>
          </fieldset>

          {/* Section 3: Audience */}
          <fieldset
            style={{
              border: '1px solid var(--color-border-strong)',
              borderRadius: 'var(--radius-lg)',
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.625rem',
            }}
          >
            <legend
              style={{
                padding: '0 0.375rem',
                fontSize: '0.875rem',
                fontWeight: 700,
                color: 'var(--color-text)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.375rem',
              }}
            >
              <Users size={15} color="var(--color-primary)" />
              <span>Đối tượng áp dụng</span>
            </legend>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {AUDIENCE_OPTIONS.map((opt) => {
                const radioId = `${baseId}-audience-${opt.value}`;
                const selected = formState.audience === opt.value;
                return (
                  <label
                    key={opt.value}
                    htmlFor={radioId}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.625rem',
                      padding: '0.55rem 0.75rem',
                      borderRadius: 'var(--radius-md)',
                      border: `1px solid ${selected ? 'var(--color-primary)' : 'var(--color-border-strong)'}`,
                      backgroundColor: selected ? 'var(--color-primary-light)' : 'var(--color-surface)',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      id={radioId}
                      type="radio"
                      name="autoReplyAudience"
                      value={opt.value}
                      checked={selected}
                      onChange={() => {
                        setSaveSuccess(null);
                        setFormState((prev) => ({ ...prev, audience: opt.value }));
                      }}
                      style={{ marginTop: '3px', accentColor: 'var(--color-primary)' }}
                    />
                    <div>
                      <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text)' }}>
                        {opt.label}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                        {opt.description}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.25rem' }}>
            <Button type="button" variant="ghost" onClick={onClose}>
              Đóng
            </Button>
            <Button type="submit" variant="primary" isLoading={saveMutation.isPending}>
              Lưu cài đặt
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};
