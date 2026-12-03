import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Clock, UserCheck, UserPlus, UserX } from 'lucide-react';
import { Button } from '../ui/Button';
import { friendsService } from '../../services/api/services';
import type { FriendshipStatus } from '../../types';
import {
  getFriendButtonLabel,
  invalidateFriendshipQueries,
  normalizeFriendshipStatus,
} from '../../utils/friendshipHelper';

export interface FriendActionButtonProps {
  targetUserId: string;
  friendshipStatus?: FriendshipStatus | string | null;
  friendRequestId?: string | null;
  displayName?: string;
  size?: 'sm' | 'md';
  acceptLabel?: string;
  showRejectWhenReceived?: boolean;
  onStatusChange?: (nextStatus: FriendshipStatus, nextRequestId?: string | null) => void;
  onError?: (message: string) => void;
}

export const FriendActionButton: React.FC<FriendActionButtonProps> = ({
  targetUserId,
  friendshipStatus,
  friendRequestId,
  displayName,
  size = 'sm',
  acceptLabel = 'Chấp nhận',
  showRejectWhenReceived = false,
  onStatusChange,
  onError,
}) => {
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);

  const status = normalizeFriendshipStatus(friendshipStatus);

  const handleAction = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isLoading || !targetUserId) return;

    if (status === 'Accepted') {
      const label = displayName ? `Hủy kết bạn với ${displayName}?` : 'Bạn có chắc muốn hủy kết bạn?';
      if (!window.confirm(label)) return;
    }

    setIsLoading(true);
    try {
      if (status === 'None') {
        const res = await friendsService.sendRequest(targetUserId);
        const resultingStatus: FriendshipStatus =
          res?.friendshipStatus === 'Accepted' || res?.status === 'Accepted'
            ? 'Accepted'
            : 'PendingSent';
        const resultingId = res?.id ?? null;
        onStatusChange?.(resultingStatus, resultingId);
      } else if (status === 'PendingSent') {
        await friendsService.cancelRequest(targetUserId);
        onStatusChange?.('None', null);
      } else if (status === 'PendingReceived') {
        if (!friendRequestId) {
          throw new Error('Không tìm thấy mã lời mời kết bạn.');
        }
        await friendsService.acceptRequest(friendRequestId);
        onStatusChange?.('Accepted', friendRequestId);
      } else if (status === 'Accepted') {
        await friendsService.unfriend(targetUserId);
        onStatusChange?.('None', null);
      }

      invalidateFriendshipQueries(queryClient);
    } catch (err: any) {
      const message = err?.response?.data?.message || err?.message || 'Không thể thực hiện thao tác kết bạn.';
      if (onError) {
        onError(message);
      } else {
        alert(message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleReject = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isLoading || !friendRequestId) return;
    setIsLoading(true);
    try {
      await friendsService.rejectRequest(friendRequestId);
      onStatusChange?.('None', null);
      invalidateFriendshipQueries(queryClient);
    } catch (err: any) {
      const message = err?.response?.data?.message || err?.message || 'Không thể từ chối lời mời kết bạn.';
      if (onError) {
        onError(message);
      } else {
        alert(message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const renderIcon = () => {
    switch (status) {
      case 'PendingSent':
        return <Clock size={15} />;
      case 'PendingReceived':
      case 'Accepted':
        return <UserCheck size={15} />;
      default:
        return <UserPlus size={15} />;
    }
  };

  const variant =
    status === 'None' || status === 'PendingReceived'
      ? 'primary'
      : status === 'Accepted'
        ? 'secondary'
        : 'outline';

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
      <Button
        type="button"
        variant={variant}
        size={size}
        isLoading={isLoading}
        onClick={handleAction}
      >
        {renderIcon()}
        <span>{getFriendButtonLabel(status, { acceptLabel })}</span>
      </Button>

      {showRejectWhenReceived && status === 'PendingReceived' && friendRequestId && (
        <Button
          type="button"
          variant="outline"
          size={size}
          disabled={isLoading}
          onClick={handleReject}
        >
          <UserX size={15} />
          <span>Từ chối</span>
        </Button>
      )}
    </div>
  );
};
