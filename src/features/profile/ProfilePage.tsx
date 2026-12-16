import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Bot,
  Camera,
  Edit3,
  UserCheck,
  UserPlus,
  Users,
  Calendar,
  Grid,
  Heart,
  MessageCircle,
  Send,
  Copy,
  Check,
  KeyRound,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { authService, chatService, friendsService, postService, userService } from '../../services/api/services';
import { UserAvatar } from '../../components/common/UserAvatar';
import { FriendActionButton } from '../../components/common/FriendActionButton';
import { AutoReplySettingsModal } from '../chat/components/AutoReplySettingsModal';
import { SafeImage } from '../../components/common/SafeImage';
import { SafeVideo } from '../../components/common/SafeVideo';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Textarea } from '../../components/ui/Textarea';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';
import { formatDate } from '../../utils/formatters';
import { invalidateFriendshipQueries } from '../../utils/friendshipHelper';
import { ActiveSessionsPanel } from './ActiveSessionsPanel';
import type { FriendDto, FriendRequestDto, FriendshipStatus, PostDto, PublicUserProfileDto, UserDto } from '../../types';

export const ProfilePage: React.FC = () => {
  const { userId: routeUserId } = useParams<{ userId?: string }>();
  const { user: currentUser, updateUserInfo, logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const isOwnProfile = !routeUserId || routeUserId === currentUser?.id;
  const targetUserId = isOwnProfile ? currentUser?.id : routeUserId;

  // Modals state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [bioInput, setBioInput] = useState('');
  const [isFollowListOpen, setIsFollowListOpen] = useState(false);
  const [followListType, setFollowListType] = useState<'friends' | 'followers' | 'following' | 'requests'>('friends');
  const [isAutoReplyOpen, setIsAutoReplyOpen] = useState(false);
  const [isCopiedId, setIsCopiedId] = useState(false);
  const [revokingSessionId, setRevokingSessionId] = useState<string | null>(null);
  const [editingPost, setEditingPost] = useState<PostDto | null>(null);
  const [editingPostContent, setEditingPostContent] = useState('');
  const [deletingPost, setDeletingPost] = useState<PostDto | null>(null);
  const [friendshipOverride, setFriendshipOverride] = useState<{
    status: FriendshipStatus;
    requestId?: string | null;
  } | null>(null);
  const [requestActionId, setRequestActionId] = useState<string | null>(null);

  // Change password modal state
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changePwdError, setChangePwdError] = useState<string | null>(null);
  const [changePwdSuccess, setChangePwdSuccess] = useState<string | null>(null);

  const handleCopyId = () => {
    if (profileData?.id) {
      navigator.clipboard.writeText(profileData.id);
      setIsCopiedId(true);
      setTimeout(() => setIsCopiedId(false), 2000);
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Query user info
  // If own profile, query full user info; if other user, query safe public profile
  const {
    data: profileData,
    isLoading: isLoadingProfile,
    error: profileError,
    refetch: refetchProfile,
  } = useQuery<PublicUserProfileDto | UserDto>({
    queryKey: ['profile', targetUserId, isOwnProfile],
    queryFn: async () => {
      if (!targetUserId) throw new Error('No user ID');
      if (isOwnProfile) {
        return await userService.getById(targetUserId);
      } else {
        return await userService.getPublicProfile(targetUserId);
      }
    },
    enabled: !!targetUserId,
  });

  // Query user's posts
  const {
    data: postsData,
    isLoading: isLoadingPosts,
  } = useQuery({
    queryKey: ['user-posts', targetUserId],
    queryFn: () => userService.getUserPosts(targetUserId!, { page: 1, pageSize: 20 }),
    enabled: !!targetUserId,
  });

  // Query friends / followers / following / incoming requests for modal
  const { data: friendsData, isLoading: isLoadingFriends } = useQuery({
    queryKey: ['friends', targetUserId],
    queryFn: () => friendsService.getFriends({ userId: targetUserId, page: 1, pageSize: 50 }),
    enabled: isFollowListOpen && followListType === 'friends' && !!targetUserId,
  });

  const { data: followersData, isLoading: isLoadingFollowers } = useQuery({
    queryKey: ['user-followers', targetUserId],
    queryFn: () => userService.getFollowers(targetUserId!),
    enabled: isFollowListOpen && followListType === 'followers' && !!targetUserId,
  });

  const { data: followingData, isLoading: isLoadingFollowing } = useQuery({
    queryKey: ['user-following', targetUserId],
    queryFn: () => userService.getFollowing(targetUserId!),
    enabled: isFollowListOpen && followListType === 'following' && !!targetUserId,
  });

  const { data: incomingRequestsData, isLoading: isLoadingRequests } = useQuery({
    queryKey: ['friends-incoming'],
    queryFn: () => friendsService.getIncomingRequests({ page: 1, pageSize: 50 }),
    enabled: isOwnProfile && (isFollowListOpen && followListType === 'requests'),
  });

  // Query active sessions (own profile only)
  const {
    data: sessionsData = [],
    isLoading: isLoadingSessions,
    error: sessionsError,
  } = useQuery({
    queryKey: ['auth', 'sessions'],
    queryFn: authService.getSessions,
    enabled: isOwnProfile,
  });

  useEffect(() => {
    setFriendshipOverride(null);
  }, [targetUserId]);

  useEffect(() => {
    if (profileData && isOwnProfile) {
      setDisplayNameInput(profileData.displayName || '');
      setBioInput(profileData.bio || '');
    }
  }, [profileData, isOwnProfile]);

  // Edit profile mutation (own profile only)
  const editProfileMutation = useMutation({
    mutationFn: (data: { displayName: string; bio: string }) =>
      userService.updateProfile(data),
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(['profile', targetUserId, true], updatedUser);
      if (currentUser) {
        updateUserInfo({
          ...currentUser,
          displayName: updatedUser.displayName,
          bio: updatedUser.bio,
        });
      }
      setIsEditOpen(false);
    },
  });

  // Avatar upload mutation (own profile only)
  const uploadAvatarMutation = useMutation({
    mutationFn: (file: File) => userService.updateAvatar(file),
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(['profile', targetUserId, true], updatedUser);
      if (currentUser) {
        updateUserInfo({
          ...currentUser,
          avatarUrl: updatedUser.avatarUrl,
        });
      }
    },
  });

  // Follow/Unfollow mutations
  const followMutation = useMutation({
    mutationFn: (id: string) => userService.follow(id),
    onSuccess: () => {
      refetchProfile();
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      queryClient.invalidateQueries({ queryKey: ['user-followers', targetUserId] });
    },
  });

  const unfollowMutation = useMutation({
    mutationFn: (id: string) => userService.unfollow(id),
    onSuccess: () => {
      refetchProfile();
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      queryClient.invalidateQueries({ queryKey: ['user-followers', targetUserId] });
    },
  });

  // Start chat mutation
  const startChatMutation = useMutation({
    mutationFn: (participantId: string) => chatService.getOrCreateConversation(participantId),
    onSuccess: () => {
      navigate('/chat');
    },
  });

  // Change password mutation (own profile only)
  const changePasswordMutation = useMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string }) =>
      authService.changePassword(data),
    onSuccess: () => {
      setChangePwdError(null);
      setChangePwdSuccess('Đổi mật khẩu thành công!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    },
    onError: (err: any) => {
      setChangePwdSuccess(null);
      setChangePwdError(err?.message || 'Không thể đổi mật khẩu. Vui lòng kiểm tra lại mật khẩu hiện tại.');
    },
  });

  // Revoke session mutation (own profile only)
  const updatePostMutation = useMutation({
    mutationFn: ({ id, content }: { id: string; content: string }) => postService.update(id, { content }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-posts', targetUserId] });
      queryClient.invalidateQueries({ queryKey: ['feed', 'social'] });
      setEditingPost(null);
    },
  });

  const deletePostMutation = useMutation({
    mutationFn: (id: string) => postService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-posts', targetUserId] });
      queryClient.invalidateQueries({ queryKey: ['feed', 'social'] });
      setDeletingPost(null);
    },
  });

  const revokeSessionMutation = useMutation({
    mutationFn: (sessionId: string) => authService.revokeSession(sessionId),
    onMutate: (sessionId) => {
      setRevokingSessionId(sessionId);
    },
    onSettled: () => {
      setRevokingSessionId(null);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth', 'sessions'] });
    },
  });

  // Logout all sessions mutation (own profile only)
  const logoutAllMutation = useMutation({
    mutationFn: () => authService.logoutAll(false),
    onSuccess: () => {
      logout();
    },
  });

  const handleOpenChangePassword = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setChangePwdError(null);
    setChangePwdSuccess(null);
    setIsChangePasswordOpen(true);
  };

  const handleChangePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setChangePwdError(null);
    setChangePwdSuccess(null);

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setChangePwdError('Vui lòng nhập đầy đủ các trường mật khẩu.');
      return;
    }
    if (newPassword.length < 6) {
      setChangePwdError('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }
    if (newPassword === currentPassword) {
      setChangePwdError('Mật khẩu mới không được trùng với mật khẩu hiện tại.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setChangePwdError('Xác nhận mật khẩu mới không khớp.');
      return;
    }

    changePasswordMutation.mutate({
      currentPassword,
      newPassword,
    });
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadAvatarMutation.mutate(file);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayNameInput.trim()) return;
    editProfileMutation.mutate({
      displayName: displayNameInput.trim(),
      bio: bioInput.trim(),
    });
  };

  if (!targetUserId) {
    return <ErrorState message="Không tìm thấy mã người dùng hợp lệ." />;
  }

  if (isLoadingProfile) {
    return <LoadingState message="Đang tải thông tin hồ sơ..." />;
  }

  if (profileError || !profileData) {
    return (
      <ErrorState
        message="Không thể tải thông tin người dùng này."
        onRetry={() => refetchProfile()}
      />
    );
  }

  // Normalize counts and fields across UserDto and PublicUserProfileDto
  const followersCount = (profileData as any).followerCount ?? (profileData as any).followersCount ?? 0;
  const followingCount = (profileData as any).followingCount ?? 0;
  const friendCount = (profileData as any).friendCount ?? 0;
  const postsCount = (profileData as any).postCount ?? (profileData as any).postsCount ?? postsData?.totalItems ?? postsData?.totalCount ?? postsData?.items?.length ?? 0;
  const isFollowing = (profileData as any).isFollowing ?? false;
  const friendshipStatus: FriendshipStatus =
    friendshipOverride?.status ?? (profileData as any).friendshipStatus ?? 'None';
  const friendRequestId: string | null =
    friendshipOverride !== null
      ? (friendshipOverride.requestId ?? null)
      : ((profileData as any).friendRequestId ?? null);
  const role = (profileData as any).role;

  const handleIncomingRequestAction = async (friendshipId: string, action: 'accept' | 'reject') => {
    if (requestActionId) return;
    setRequestActionId(friendshipId);
    try {
      if (action === 'accept') {
        await friendsService.acceptRequest(friendshipId);
      } else {
        await friendsService.rejectRequest(friendshipId);
      }
      invalidateFriendshipQueries(queryClient);
      refetchProfile();
    } catch (err: any) {
      alert(err?.response?.data?.message || err?.message || 'Không thể xử lý lời mời kết bạn.');
    } finally {
      setRequestActionId(null);
    }
  };

  const posts = postsData?.items || [];

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '2rem' }}>
      {/* Soft UI Profile Header Card */}
      <Card
        style={{
          padding: '2rem 1.5rem',
          borderRadius: '20px',
          backgroundColor: 'var(--bg-card, var(--color-surface, #FFFFFF))',
          border: '1px solid var(--border-subtle, var(--color-border-strong, #DCDFD9))',
          boxShadow: 'var(--shadow-card, 0 6px 20px rgba(0, 0, 0, 0.05))',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', alignItems: 'center' }}>
          {/* Avatar Section */}
          <div style={{ position: 'relative' }}>
            <div
              style={{
                width: '120px',
                height: '120px',
                borderRadius: '50%',
                overflow: 'hidden',
                border: '3px solid var(--border-subtle, #DCDFD9)',
                backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
              }}
            >
              <UserAvatar
                avatarUrl={profileData.avatarUrl}
                displayName={profileData.displayName || profileData.username}
                size={120}
                clickable={false}
              />
            </div>

            {isOwnProfile && (
              <>
                <input
                  type="file"
                  ref={fileInputRef}
                  style={{ display: 'none' }}
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarChange}
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadAvatarMutation.isPending}
                  title="Thay đổi ảnh đại diện"
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    right: 0,
                    backgroundColor: 'var(--accent-primary, #141B29)',
                    color: 'var(--accent-primary-text, #FFFFFF)',
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                    border: '2px solid var(--bg-card, #FFFFFF)',
                    cursor: 'pointer',
                  }}
                >
                  <Camera size={16} />
                </button>
              </>
            )}
          </div>

          {/* Details Section */}
          <div style={{ flex: 1, textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-text)' }}>
                {profileData.displayName}
              </h2>
              {isOwnProfile && role && <Badge variant="primary">{role}</Badge>}
            </div>

            <p style={{ fontSize: '0.9375rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
              @{profileData.username}
            </p>

            {/* User ID Badge with Click to Copy */}
            <div style={{ marginTop: '0.5rem', display: 'flex', justifyContent: 'center' }}>
              <div
                onClick={handleCopyId}
                title="Nhấn để sao chép mã User ID"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                  border: '1px solid var(--border-subtle, #DCDFD9)',
                  borderRadius: '999px',
                  padding: '0.3rem 0.85rem',
                  fontSize: '0.8125rem',
                  cursor: 'pointer',
                  userSelect: 'all',
                  transition: 'all 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>ID:</span>
                <code
                  style={{
                    fontFamily: 'monospace',
                    fontSize: '0.8125rem',
                    color: 'var(--text-primary)',
                    fontWeight: 600,
                  }}
                >
                  {profileData.id.slice(0, 8)}...
                </code>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    color: isCopiedId ? 'var(--color-success)' : 'var(--color-text-muted)',
                    fontWeight: 500,
                    fontSize: '0.75rem',
                    marginLeft: '0.25rem',
                  }}
                >
                  {isCopiedId ? <Check size={14} /> : <Copy size={14} />}
                  <span>{isCopiedId ? 'Đã sao chép!' : 'Sao chép'}</span>
                </span>
              </div>
            </div>

            {profileData.bio ? (
              <p style={{ marginTop: '0.75rem', fontSize: '0.9375rem', color: 'var(--color-text)', maxWidth: '500px', margin: '0.75rem auto 0' }}>
                {profileData.bio}
              </p>
            ) : (
              <p style={{ marginTop: '0.75rem', fontSize: '0.875rem', color: 'var(--color-text-subtle)', fontStyle: 'italic' }}>
                Chưa có tiểu sử giới thiệu.
              </p>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem', fontSize: '0.8125rem', color: 'var(--color-text-muted)', justifyContent: 'center' }}>
              <Calendar size={14} />
              <span>Tham gia từ {profileData.createdAt ? formatDate(profileData.createdAt) : 'Gần đây'}</span>
            </div>

            {/* Counts (Posts, Friends, Followers, Following) */}
            <div
              style={{
                display: 'flex',
                gap: '2rem',
                flexWrap: 'wrap',
                marginTop: '1.25rem',
                justifyContent: 'center',
                paddingTop: '1rem',
                borderTop: '1px solid var(--color-border)',
              }}
            >
              <div style={{ textAlign: 'center' }}>
                <span style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-text)', display: 'block' }}>
                  {postsCount}
                </span>
                <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>Bài viết</span>
              </div>

              <div
                style={{ textAlign: 'center', cursor: 'pointer' }}
                onClick={() => {
                  setFollowListType('friends');
                  setIsFollowListOpen(true);
                }}
              >
                <span style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-primary)', display: 'block' }}>
                  {friendCount}
                </span>
                <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>Bạn bè</span>
              </div>

              <div
                style={{ textAlign: 'center', cursor: 'pointer' }}
                onClick={() => {
                  setFollowListType('followers');
                  setIsFollowListOpen(true);
                }}
              >
                <span style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-primary)', display: 'block' }}>
                  {followersCount}
                </span>
                <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>Người theo dõi</span>
              </div>

              <div
                style={{ textAlign: 'center', cursor: 'pointer' }}
                onClick={() => {
                  setFollowListType('following');
                  setIsFollowListOpen(true);
                }}
              >
                <span style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-primary)', display: 'block' }}>
                  {followingCount}
                </span>
                <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>Đang theo dõi</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ marginTop: '1.25rem', display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              {isOwnProfile ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setDisplayNameInput(profileData.displayName);
                      setBioInput(profileData.bio || '');
                      setIsEditOpen(true);
                    }}
                  >
                    <Edit3 size={16} />
                    <span>Chỉnh sửa thông tin</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setFollowListType('friends');
                      setIsFollowListOpen(true);
                    }}
                  >
                    <Users size={16} />
                    <span>Bạn bè ({friendCount})</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsAutoReplyOpen(true)}
                  >
                    <Bot size={16} />
                    <span>Tin nhắn tự động</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleOpenChangePassword}
                  >
                    <KeyRound size={16} />
                    <span>Đổi mật khẩu</span>
                  </Button>
                </>
              ) : (
                <>
                  <FriendActionButton
                    targetUserId={profileData.id}
                    friendshipStatus={friendshipStatus}
                    friendRequestId={friendRequestId}
                    displayName={profileData.displayName}
                    size="sm"
                    acceptLabel="Chấp nhận kết bạn"
                    showRejectWhenReceived={true}
                    onStatusChange={(nextStatus, nextRequestId) => {
                      setFriendshipOverride({ status: nextStatus, requestId: nextRequestId ?? null });
                      refetchProfile();
                    }}
                  />

                  {isFollowing ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => unfollowMutation.mutate(profileData.id)}
                      isLoading={unfollowMutation.isPending}
                    >
                      <UserCheck size={16} />
                      <span>Đang theo dõi</span>
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => followMutation.mutate(profileData.id)}
                      isLoading={followMutation.isPending}
                    >
                      <UserPlus size={16} />
                      <span>Theo dõi</span>
                    </Button>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => startChatMutation.mutate(profileData.id)}
                    isLoading={startChatMutation.isPending}
                  >
                    <Send size={16} />
                    <span>Nhắn tin</span>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Active Sessions Panel (own profile only) */}
      {isOwnProfile && (
        <ActiveSessionsPanel
          sessions={sessionsData}
          isLoading={isLoadingSessions}
          error={sessionsError ? (sessionsError as Error).message || 'Không thể tải danh sách phiên đăng nhập.' : null}
          revokingSessionId={revokingSessionId}
          isLoggingOutAll={logoutAllMutation.isPending}
          onRevokeSession={(sessionId) => revokeSessionMutation.mutateAsync(sessionId)}
          onLogoutAll={() => logoutAllMutation.mutateAsync()}
        />
      )}

      {/* Posts Section */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <Grid size={18} />
          <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--color-text)' }}>
            Danh sách bài đăng ({posts.length})
          </h3>
        </div>

        {isLoadingPosts ? (
          <LoadingState message="Đang tải danh sách bài viết..." />
        ) : posts.length === 0 ? (
          <EmptyState
            title="Chưa có bài đăng nào"
            description={isOwnProfile ? 'Bạn chưa xuất bản bài viết nào.' : 'Người dùng này chưa xuất bản bài viết nào.'}
          />
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: '1rem',
            }}
          >
            {posts.map((post: PostDto) => {
              const firstMedia = post.media?.[0];
              const mediaUrl = firstMedia?.url || firstMedia?.storageUrl;
              return (
              <Card
                key={post.id}
                className="card-hover-lift"
                style={{
                  padding: '0.875rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.625rem',
                  borderRadius: '18px',
                  backgroundColor: 'var(--bg-card, var(--color-surface, #FFFFFF))',
                  border: '1px solid var(--border-subtle, var(--color-border-strong, #DCDFD9))',
                  boxShadow: 'var(--shadow-card, 0 6px 20px rgba(0, 0, 0, 0.05))',
                  transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {firstMedia ? (
                  <div
                    style={{
                      width: '100%',
                      height: '180px',
                      borderRadius: '14px',
                      overflow: 'hidden',
                      backgroundColor: '#141517',
                    }}
                  >
                    {firstMedia.mediaType === 'Video' ? (
                      <SafeVideo
                        videoUrl={mediaUrl}
                        posterUrl={firstMedia.thumbnailUrl}
                        controls
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <SafeImage
                        src={mediaUrl}
                        alt="Post media"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    )}
                  </div>
                ) : (
                  <div
                    style={{
                      height: '100px',
                      backgroundColor: 'var(--color-surface-hover)',
                      borderRadius: 'var(--radius-md)',
                      padding: '0.75rem',
                      fontSize: '0.875rem',
                      color: 'var(--color-text-muted)',
                      overflow: 'hidden',
                    }}
                  >
                    {post.content}
                  </div>
                )}

                <div style={{ fontSize: '0.875rem', color: 'var(--color-text)', maxHeight: '2.5rem', overflow: 'hidden' }}>
                  {post.content}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: 'auto',
                    paddingTop: '0.5rem',
                    borderTop: '1px solid var(--color-border)',
                    fontSize: '0.75rem',
                    color: 'var(--color-text-muted)',
                    gap: '0.5rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Heart size={14} /> {post.likeCount}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <MessageCircle size={14} /> {post.commentCount}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <span>{formatDate(post.createdAt)}</span>
                    {isOwnProfile && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPost(post);
                            setEditingPostContent(post.content);
                          }}
                          title="Sửa bài viết"
                          style={{ color: 'var(--color-primary)', padding: '0.2rem', display: 'inline-flex' }}
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingPost(post)}
                          title="Xóa bài viết"
                          style={{ color: 'var(--color-danger)', padding: '0.2rem', display: 'inline-flex' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Edit Profile Modal */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Chỉnh sửa thông tin cá nhân"
      >
        <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <Input
            label="Tên hiển thị"
            value={displayNameInput}
            onChange={(e) => setDisplayNameInput(e.target.value)}
            required
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
            <label style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--color-text)' }}>
              Tiểu sử (Bio)
            </label>
            <textarea
              value={bioInput}
              onChange={(e) => setBioInput(e.target.value)}
              rows={3}
              style={{
                padding: '0.625rem 0.875rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--color-border)',
                outline: 'none',
                fontSize: '0.875rem',
                fontFamily: 'inherit',
                backgroundColor: 'var(--color-surface)',
                color: 'var(--color-text)',
              }}
              placeholder="Giới thiệu đôi nét về bản thân..."
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
            <Button variant="ghost" type="button" onClick={() => setIsEditOpen(false)}>
              Hủy
            </Button>
            <Button
              variant="primary"
              type="submit"
              isLoading={editProfileMutation.isPending}
            >
              Lưu thay đổi
            </Button>
          </div>
        </form>
      </Modal>

      {/* Friends / Followers / Following Connections Modal */}
      <Modal
        isOpen={isFollowListOpen}
        onClose={() => setIsFollowListOpen(false)}
        title={
          followListType === 'friends'
            ? 'Danh sách bạn bè'
            : followListType === 'requests'
              ? 'Lời mời kết bạn'
              : followListType === 'followers'
                ? 'Danh sách người theo dõi'
                : 'Danh sách đang theo dõi'
        }
        maxWidth="540px"
      >
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem' }}>
          {(
            [
              { id: 'friends', label: `Bạn bè (${friendCount})` },
              { id: 'followers', label: `Người theo dõi (${followersCount})` },
              { id: 'following', label: `Đang theo dõi (${followingCount})` },
              ...(isOwnProfile ? [{ id: 'requests', label: 'Lời mời kết bạn' }] : []),
            ] as { id: 'friends' | 'followers' | 'following' | 'requests'; label: string }[]
          ).map((tab) => (
            <Button
              key={tab.id}
              type="button"
              variant={followListType === tab.id ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setFollowListType(tab.id)}
            >
              {tab.label}
            </Button>
          ))}
        </div>

        <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
          {followListType === 'requests' ? (
            isLoadingRequests ? (
              <LoadingState message="Đang tải lời mời kết bạn..." />
            ) : incomingRequestsData?.items && incomingRequestsData.items.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {incomingRequestsData.items.map((req: FriendRequestDto) => {
                  const reqId = req.id;
                  const uid = req.user?.id ?? req.requesterId ?? '';
                  const uname = req.user?.username ?? '';
                  const dname = req.user?.displayName ?? uname;
                  const avatar = req.user?.avatarUrl ?? null;

                  return (
                    <div
                      key={reqId}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.75rem',
                        padding: '0.5rem 0',
                        borderBottom: '1px solid var(--color-border)',
                      }}
                    >
                      <div
                        onClick={() => {
                          if (!uid) return;
                          setIsFollowListOpen(false);
                          navigate(`/users/${uid}`);
                        }}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: uid ? 'pointer' : 'default', minWidth: 0 }}
                      >
                        <UserAvatar
                          avatarUrl={avatar}
                          displayName={dname || uname}
                          size={36}
                          clickable={false}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--color-text)' }}>
                            {dname}
                          </div>
                          {uname && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                              @{uname}
                            </div>
                          )}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '0.375rem', flexShrink: 0 }}>
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          isLoading={requestActionId === reqId}
                          disabled={!!requestActionId}
                          onClick={() => handleIncomingRequestAction(reqId, 'accept')}
                        >
                          <Check size={14} />
                          <span>Chấp nhận</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={!!requestActionId}
                          onClick={() => handleIncomingRequestAction(reqId, 'reject')}
                        >
                          <X size={14} />
                          <span>Từ chối</span>
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState title="Trống" description="Không có lời mời kết bạn nào." />
            )
          ) : (() => {
            const activeLoading =
              followListType === 'friends'
                ? isLoadingFriends
                : followListType === 'followers'
                  ? isLoadingFollowers
                  : isLoadingFollowing;
            const activeItems =
              followListType === 'friends'
                ? friendsData?.items
                : followListType === 'followers'
                  ? followersData?.items
                  : followingData?.items;
            const emptyMsg =
              followListType === 'friends'
                ? 'Chưa có bạn bè nào.'
                : followListType === 'followers'
                  ? 'Chưa có người theo dõi nào.'
                  : 'Chưa theo dõi ai.';

            if (activeLoading) {
              return <LoadingState message="Đang tải danh sách..." />;
            }
            if (!activeItems || activeItems.length === 0) {
              return <EmptyState title="Trống" description={emptyMsg} />;
            }
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {activeItems.map((u: UserDto | FriendDto) => (
                  <div
                    key={u.id}
                    onClick={() => {
                      setIsFollowListOpen(false);
                      navigate(`/users/${u.id}`);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.5rem 0',
                      borderBottom: '1px solid var(--color-border)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <UserAvatar
                        avatarUrl={u.avatarUrl}
                        displayName={u.displayName || u.username}
                        size={36}
                        clickable={false}
                      />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--color-text)' }}>
                          {u.displayName}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                          @{u.username}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      </Modal>

      {/* Auto-Reply Settings Modal (own profile only) */}
      {isOwnProfile && (
        <AutoReplySettingsModal
          isOpen={isAutoReplyOpen}
          onClose={() => setIsAutoReplyOpen(false)}
        />
      )}

      {/* Change Password Modal */}
      <Modal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
        title="Đổi mật khẩu"
        maxWidth="440px"
      >
        <form onSubmit={handleChangePasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {changePwdError && (
            <div
              style={{
                padding: '0.75rem 1rem',
                backgroundColor: 'var(--color-danger-bg)',
                color: 'var(--color-danger)',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.8125rem',
              }}
            >
              {changePwdError}
            </div>
          )}

          {changePwdSuccess && (
            <div
              style={{
                padding: '0.75rem 1rem',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                color: 'var(--color-success)',
                border: '1px solid rgba(16, 185, 129, 0.25)',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.8125rem',
                fontWeight: 600,
              }}
            >
              {changePwdSuccess}
            </div>
          )}

          <Input
            label="Mật khẩu hiện tại"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Nhập mật khẩu hiện tại"
            required
          />

          <Input
            label="Mật khẩu mới"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Ít nhất 6 ký tự"
            required
          />

          <Input
            label="Xác nhận mật khẩu mới"
            type="password"
            value={confirmNewPassword}
            onChange={(e) => setConfirmNewPassword(e.target.value)}
            placeholder="Nhập lại mật khẩu mới"
            required
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
            <Button variant="ghost" type="button" onClick={() => setIsChangePasswordOpen(false)}>
              Hủy
            </Button>
            <Button
              variant="primary"
              type="submit"
              isLoading={changePasswordMutation.isPending}
            >
              <KeyRound size={16} />
              Cập nhật mật khẩu
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Post Modal */}
      <Modal
        isOpen={!!editingPost}
        onClose={() => setEditingPost(null)}
        title="Chỉnh sửa bài viết"
        maxWidth="520px"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!editingPost || !editingPostContent.trim()) return;
            updatePostMutation.mutate({ id: editingPost.id, content: editingPostContent.trim() });
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
        >
          <Textarea
            value={editingPostContent}
            onChange={(e) => setEditingPostContent(e.target.value)}
            rows={4}
            placeholder="Nội dung bài viết..."
            required
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <Button type="button" variant="ghost" onClick={() => setEditingPost(null)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" isLoading={updatePostMutation.isPending}>
              Lưu thay đổi
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Post Confirmation Modal */}
      <Modal
        isOpen={!!deletingPost}
        onClose={() => setDeletingPost(null)}
        title="Xóa bài viết"
        maxWidth="420px"
      >
        <p style={{ fontSize: '0.9375rem', color: 'var(--color-text)', marginBottom: '1.25rem' }}>
          Bạn có chắc chắn muốn xóa bài viết này? Hành động này không thể hoàn tác.
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
          <Button type="button" variant="ghost" onClick={() => setDeletingPost(null)}>
            Hủy
          </Button>
          <Button
            type="button"
            variant="danger"
            isLoading={deletePostMutation.isPending}
            onClick={() => deletingPost && deletePostMutation.mutate(deletingPost.id)}
          >
            Xóa bài viết
          </Button>
        </div>
      </Modal>
    </div>
  );
};
