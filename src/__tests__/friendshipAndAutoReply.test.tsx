import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getFriendButtonLabel,
  isStrangerDirectChat,
  normalizeFriendshipStatus,
  shouldShowDirectPresence,
} from '../utils/friendshipHelper';
import { LoginPage } from '../features/auth/LoginPage';
import { NotificationsPage } from '../features/notifications/NotificationsPage';
import { AutoReplySettingsModal } from '../features/chat/components/AutoReplySettingsModal';
import * as useAuthHook from '../hooks/useAuth';
import * as useNotificationsHook from '../hooks/useNotifications';
import type {
  AutoReplySettings,
  ConversationDto,
  FriendRequestDto,
  MessageDto,
  NotificationDto,
  PublicUserProfileDto,
  UserSearchDto,
} from '../types';

vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
  Link: ({ children }: any) => children,
}));

describe('Friendship, Presence Privacy, Login & Auto-Reply', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('friendshipHelper', () => {
    it('normalizes friendship status safely', () => {
      expect(normalizeFriendshipStatus('PendingSent')).toBe('PendingSent');
      expect(normalizeFriendshipStatus('PendingReceived')).toBe('PendingReceived');
      expect(normalizeFriendshipStatus('Accepted')).toBe('Accepted');
      expect(normalizeFriendshipStatus('None')).toBe('None');
      expect(normalizeFriendshipStatus(null)).toBe('None');
      expect(normalizeFriendshipStatus(undefined)).toBe('None');
    });

    it('returns Vietnamese labels for each friendship status', () => {
      expect(getFriendButtonLabel('None')).toBe('Kết bạn');
      expect(getFriendButtonLabel('PendingSent')).toBe('Đã gửi lời mời (Hủy)');
      expect(getFriendButtonLabel('PendingReceived')).toBe('Chấp nhận');
      expect(getFriendButtonLabel('PendingReceived', { acceptLabel: 'Chấp nhận kết bạn' })).toBe('Chấp nhận kết bạn');
      expect(getFriendButtonLabel('Accepted')).toBe('Bạn bè');
    });

    it('identifies stranger direct chats and hides presence when not friend', () => {
      const strangerConv: Pick<ConversationDto, 'type' | 'isFriend'> = {
        type: 'Direct',
        isFriend: false,
      };
      const friendConv: Pick<ConversationDto, 'type' | 'isFriend'> = {
        type: 'Direct',
        isFriend: true,
      };
      const groupConv: Pick<ConversationDto, 'type' | 'isFriend'> = {
        type: 'Group',
        isFriend: false,
      };

      expect(isStrangerDirectChat(strangerConv)).toBe(true);
      expect(isStrangerDirectChat(friendConv)).toBe(false);
      expect(isStrangerDirectChat(groupConv)).toBe(false);

      expect(shouldShowDirectPresence(strangerConv)).toBe(false);
      expect(shouldShowDirectPresence(friendConv)).toBe(true);
      expect(shouldShowDirectPresence(groupConv)).toBe(false);
    });
  });

  describe('DTO Contract Alignment', () => {
    it('supports friendCount, friendshipStatus, and friendRequestId across User/Profile/Search/Conversation/Message', () => {
      const profile: PublicUserProfileDto = {
        id: 'u-2',
        username: 'bob',
        displayName: 'Bob',
        followerCount: 10,
        followingCount: 5,
        postCount: 2,
        friendCount: 4,
        friendshipStatus: 'PendingReceived',
        friendRequestId: 'fr-1',
        isFollowing: false,
        createdAt: '2026-12-01T00:00:00Z',
      };

      const searchItem: UserSearchDto = {
        id: 'u-2',
        username: 'bob',
        displayName: 'Bob',
        role: 'User',
        followersCount: 10,
        friendCount: 4,
        friendshipStatus: 'PendingSent',
        friendRequestId: 'fr-2',
      };

      const reqDto: FriendRequestDto = {
        id: 'fr-1',
        requesterId: 'u-2',
        addresseeId: 'u-1',
        status: 'Pending',
        friendshipStatus: 'PendingReceived',
        createdAt: '2026-12-01T00:00:00Z',
        user: {
          id: 'u-2',
          username: 'bob',
          displayName: 'Bob',
          avatarUrl: null,
          bio: null,
        },
      };

      const autoMsg: MessageDto = {
        id: 'm-1',
        conversationId: 'c-1',
        senderId: 'u-2',
        senderUsername: 'bob',
        senderDisplayName: 'Bob',
        content: 'Xin chào!',
        isDeleted: false,
        isAutoReply: true,
        createdAt: '2026-12-01T00:00:00Z',
      };

      const settings: AutoReplySettings = {
        enableFirstMessageReply: true,
        firstMessageContent: 'Chào bạn!',
        enableOfflineReply: false,
        offlineMessageContent: null,
        offlineCooldownMinutes: 30,
        audience: 'StrangersOnly',
      };

      expect(profile.friendCount).toBe(4);
      expect(searchItem.friendshipStatus).toBe('PendingSent');
      expect(reqDto.user?.username).toBe('bob');
      expect(autoMsg.isAutoReply).toBe(true);
      expect(settings.offlineCooldownMinutes).toBe(30);
    });
  });

  describe('UI Components Rendering', () => {
    it('renders LoginPage with email or username label and placeholder', () => {
      vi.spyOn(useAuthHook, 'useAuth').mockReturnValue({
        user: null,
        accessToken: null,
        token: null,
        isAuthenticated: false,
        role: undefined,
        login: vi.fn(),
        isLoggingIn: false,
        loginError: null,
        register: vi.fn(),
        isRegistering: false,
        registerError: null,
        logout: vi.fn(),
        updateUser: vi.fn(),
        updateUserInfo: vi.fn(),
        refetchMe: vi.fn() as any,
      });

      const qc = new QueryClient();
      const html = renderToStaticMarkup(
        <QueryClientProvider client={qc}>
          <LoginPage />
        </QueryClientProvider>
      );

      expect(html).toContain('Tên đăng nhập hoặc Email');
      expect(html).toContain('Nhập tên đăng nhập hoặc email');
      expect(html).toContain('autoComplete="username"');
    });

    it('renders NotificationsPage with inline Accept/Reject buttons for FriendRequestReceived', () => {
      const notifications: NotificationDto[] = [
        {
          id: 'n-1',
          type: 'FriendRequestReceived',
          title: 'Lời mời kết bạn mới',
          content: 'Bob đã gửi lời mời kết bạn cho bạn.',
          relatedEntityId: 'fr-123',
          isRead: false,
          createdAt: '2026-12-03T12:00:00Z',
        },
        {
          id: 'n-2',
          type: 'FriendRequestAccepted',
          title: 'Đã chấp nhận kết bạn',
          content: 'Alice đã chấp nhận lời mời kết bạn của bạn.',
          relatedEntityId: 'user-alice',
          isRead: true,
          createdAt: '2026-12-03T11:00:00Z',
        },
      ];

      vi.spyOn(useNotificationsHook, 'useNotifications').mockReturnValue({
        notifications,
        unreadCount: 1,
        isLoading: false,
        error: null,
        refetch: vi.fn() as any,
        markAsRead: vi.fn(),
        markAllAsRead: vi.fn(),
      });

      const qc = new QueryClient();
      const html = renderToStaticMarkup(
        <QueryClientProvider client={qc}>
          <NotificationsPage />
        </QueryClientProvider>
      );

      expect(html).toContain('Chấp nhận');
      expect(html).toContain('Từ chối');
      expect(html).toContain('Alice đã chấp nhận lời mời kết bạn của bạn.');
      expect(html).toContain('Xem trang cá nhân');
    });

    it('renders AutoReplySettingsModal loading state and populated form with two sections, 30m cooldown, and audience options', () => {
      const loadingQc = new QueryClient();
      const loadingHtml = renderToStaticMarkup(
        <QueryClientProvider client={loadingQc}>
          <AutoReplySettingsModal isOpen={true} onClose={vi.fn()} />
        </QueryClientProvider>
      );
      expect(loadingHtml).toContain('Cài đặt tin nhắn tự động');
      expect(loadingHtml).toContain('Đang tải cấu hình tin nhắn tự động...');

      const loadedQc = new QueryClient();
      loadedQc.setQueryData<AutoReplySettings>(['auto-reply-settings'], {
        enableFirstMessageReply: true,
        firstMessageContent: 'Xin chào lần đầu',
        enableOfflineReply: false,
        offlineMessageContent: null,
        offlineCooldownMinutes: 30,
        audience: 'All',
      });

      const html = renderToStaticMarkup(
        <QueryClientProvider client={loadedQc}>
          <AutoReplySettingsModal isOpen={true} onClose={vi.fn()} />
        </QueryClientProvider>
      );

      expect(html).toContain('Cài đặt tin nhắn tự động');
      expect(html).toContain('Tin nhắn tự động khi nhắn lần đầu');
      expect(html).toContain('Tin nhắn tự động khi tôi Offline');
      expect(html).toContain('value="30"');
      expect(html).toContain('Đối tượng áp dụng');
      expect(html).toContain('Tất cả');
      expect(html).toContain('Chỉ bạn bè');
      expect(html).toContain('Chỉ người lạ');
    });
  });
});
