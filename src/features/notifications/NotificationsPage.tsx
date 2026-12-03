import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Check,
  CheckCheck,
  Heart,
  Info,
  MessageSquare,
  PackageCheck,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useNotifications } from '../../hooks/useNotifications';
import { friendsService } from '../../services/api/services';
import { invalidateFriendshipQueries } from '../../utils/friendshipHelper';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { formatRelativeTime } from '../../utils/formatters';

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { notifications, unreadCount, isLoading, markAsRead, markAllAsRead } = useNotifications();
  const [loadingRequestId, setLoadingRequestId] = useState<string | null>(null);
  const [handledRequests, setHandledRequests] = useState<Record<string, 'accepted' | 'rejected'>>({});
  const [requestErrors, setRequestErrors] = useState<Record<string, string>>({});

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'OrderUpdate':
        return <PackageCheck size={18} color="var(--color-primary)" />;
      case 'PostLike':
        return <Heart size={18} color="var(--color-danger)" />;
      case 'PostComment':
        return <MessageSquare size={18} color="var(--color-accent)" />;
      case 'NewFollower':
        return <UserPlus size={18} color="var(--color-success)" />;
      case 'FriendRequestReceived':
        return <UserPlus size={18} color="var(--color-primary)" />;
      case 'FriendRequestAccepted':
        return <UserCheck size={18} color="var(--color-success)" />;
      default:
        return <Info size={18} color="var(--color-info)" />;
    }
  };

  const handleFriendRequestAction = async (
    e: React.MouseEvent,
    notifId: string,
    friendshipId: string,
    action: 'accept' | 'reject',
    isRead: boolean
  ) => {
    e.stopPropagation();
    if (loadingRequestId) return;

    setLoadingRequestId(notifId);
    setRequestErrors((prev) => {
      const next = { ...prev };
      delete next[notifId];
      return next;
    });

    try {
      if (action === 'accept') {
        await friendsService.acceptRequest(friendshipId);
        setHandledRequests((prev) => ({ ...prev, [notifId]: 'accepted' }));
      } else {
        await friendsService.rejectRequest(friendshipId);
        setHandledRequests((prev) => ({ ...prev, [notifId]: 'rejected' }));
      }
      if (!isRead) {
        await markAsRead(notifId).catch(() => undefined);
      }
      invalidateFriendshipQueries(queryClient);
    } catch (err: any) {
      setRequestErrors((prev) => ({
        ...prev,
        [notifId]: err?.response?.data?.message || err?.message || 'Không thể xử lý lời mời kết bạn.',
      }));
    } finally {
      setLoadingRequestId(null);
    }
  };

  return (
    <div style={{ maxWidth: '720px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Thông báo hệ thống</h2>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
            Thông báo đơn hàng, tương tác mạng xã hội được cập nhật tức thì (SignalR)
          </p>
        </div>

        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={() => markAllAsRead()}>
            <CheckCheck size={16} /> Đánh dấu đã đọc tất cả
          </Button>
        )}
      </div>

      {isLoading && <LoadingState message="Đang tải thông báo..." />}

      {!isLoading && notifications.length === 0 && (
        <EmptyState
          icon={<Bell size={32} />}
          title="Không có thông báo nào"
          message="Bạn sẽ nhận được thông báo khi có người theo dõi, thích bài viết hoặc đơn hàng thay đổi trạng thái."
        />
      )}

      {!isLoading &&
        notifications.map((notif) => {
          const isFriendRequest = notif.type === 'FriendRequestReceived' && !!notif.relatedEntityId;
          const isFriendAccepted = notif.type === 'FriendRequestAccepted';
          const handledState = handledRequests[notif.id];
          const actionError = requestErrors[notif.id];
          const isProcessing = loadingRequestId === notif.id;

          return (
            <Card
              key={notif.id}
              onClick={() => {
                if (!notif.isRead) void markAsRead(notif.id);
                if (isFriendAccepted && notif.relatedEntityId) {
                  navigate(`/users/${notif.relatedEntityId}`);
                }
              }}
              style={{
                padding: '1rem',
                display: 'flex',
                gap: '1rem',
                alignItems: 'flex-start',
                cursor: !notif.isRead || (isFriendAccepted && notif.relatedEntityId) ? 'pointer' : 'default',
                backgroundColor: notif.isRead ? 'var(--color-surface)' : 'var(--color-primary-light)',
                borderColor: notif.isRead ? 'var(--color-border)' : 'var(--color-primary)',
              }}
            >
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--color-surface)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                {getNotificationIcon(notif.type)}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <h4 style={{ fontSize: '0.9375rem', fontWeight: notif.isRead ? 600 : 700 }}>{notif.title}</h4>
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', flexShrink: 0 }}>
                    {formatRelativeTime(notif.createdAt)}
                  </span>
                </div>
                <p style={{ fontSize: '0.875rem', color: 'var(--color-text)', marginTop: '0.25rem' }}>
                  {notif.content}
                </p>

                {isFriendRequest && (
                  <div style={{ marginTop: '0.65rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {handledState === 'accepted' ? (
                      <Badge variant="success">Đã chấp nhận kết bạn</Badge>
                    ) : handledState === 'rejected' ? (
                      <Badge variant="default">Đã từ chối lời mời</Badge>
                    ) : (
                      <>
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          isLoading={isProcessing}
                          disabled={!!loadingRequestId}
                          onClick={(e) =>
                            handleFriendRequestAction(
                              e,
                              notif.id,
                              notif.relatedEntityId!,
                              'accept',
                              notif.isRead
                            )
                          }
                        >
                          <Check size={14} />
                          <span>Chấp nhận</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={!!loadingRequestId}
                          onClick={(e) =>
                            handleFriendRequestAction(
                              e,
                              notif.id,
                              notif.relatedEntityId!,
                              'reject',
                              notif.isRead
                            )
                          }
                        >
                          <X size={14} />
                          <span>Từ chối</span>
                        </Button>
                      </>
                    )}
                    {actionError && (
                      <span style={{ fontSize: '0.75rem', color: 'var(--color-danger)' }}>
                        {actionError}
                      </span>
                    )}
                  </div>
                )}

                {isFriendAccepted && notif.relatedEntityId && (
                  <div style={{ marginTop: '0.45rem' }}>
                    <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-primary)' }}>
                      Xem trang cá nhân →
                    </span>
                  </div>
                )}
              </div>
            </Card>
          );
        })}
    </div>
  );
};
