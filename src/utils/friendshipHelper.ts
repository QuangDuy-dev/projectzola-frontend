import type { QueryClient } from '@tanstack/react-query';
import type { ConversationDto, FriendshipStatus } from '../types';

export function normalizeFriendshipStatus(status?: string | null): FriendshipStatus {
  if (status === 'PendingSent' || status === 'PendingReceived' || status === 'Accepted') {
    return status;
  }
  return 'None';
}

export function getFriendButtonLabel(
  status?: FriendshipStatus | string | null,
  options?: { acceptLabel?: string }
): string {
  const normalized = normalizeFriendshipStatus(status);
  switch (normalized) {
    case 'PendingSent':
      return 'Đã gửi lời mời (Hủy)';
    case 'PendingReceived':
      return options?.acceptLabel ?? 'Chấp nhận';
    case 'Accepted':
      return 'Bạn bè';
    default:
      return 'Kết bạn';
  }
}

export function isStrangerDirectChat(
  conversation?: Pick<ConversationDto, 'type' | 'isFriend'> | null
): boolean {
  if (!conversation) return false;
  return conversation.type !== 'Group' && conversation.isFriend !== true;
}

export function shouldShowDirectPresence(
  conversation?: Pick<ConversationDto, 'type' | 'isFriend'> | null
): boolean {
  if (!conversation) return false;
  return conversation.type !== 'Group' && conversation.isFriend === true;
}

export function invalidateFriendshipQueries(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: ['profile'] });
  void queryClient.invalidateQueries({ queryKey: ['unified-search'] });
  void queryClient.invalidateQueries({ queryKey: ['friends'] });
  void queryClient.invalidateQueries({ queryKey: ['friends-incoming'] });
  void queryClient.invalidateQueries({ queryKey: ['friends-outgoing'] });
  void queryClient.invalidateQueries({ queryKey: ['conversations'] });
  void queryClient.invalidateQueries({ queryKey: ['presence', 'online-friends'] });
  void queryClient.invalidateQueries({ queryKey: ['notifications'] });
}
