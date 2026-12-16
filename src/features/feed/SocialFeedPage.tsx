import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flame, Image as ImageIcon, PlusCircle } from 'lucide-react';
import { useSocialFeed } from '../../hooks/useFeed';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../../components/ui/Button';
import { UserAvatar } from '../../components/common/UserAvatar';
import { PostCard } from './PostCard';
import { CreatePostModal } from './CreatePostModal';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';

export const SocialFeedPage: React.FC = () => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  const {
    posts,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    error,
    refetch,
    createPost,
    toggleReaction,
  } = useSocialFeed();

  return (
    <div style={{ maxWidth: '680px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Soft UI Post Creator Card */}
      <div
        style={{
          padding: '1.25rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.95rem',
          borderRadius: '18px',
          backgroundColor: 'var(--bg-card, var(--color-surface, #FFFFFF))',
          border: '1px solid var(--border-subtle, var(--color-border-strong, #DCDFD9))',
          boxShadow: 'var(--shadow-card, 0 6px 20px rgba(0, 0, 0, 0.05), 0 1px 4px rgba(0, 0, 0, 0.03))',
          transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div
            style={{
              borderRadius: '50%',
              flexShrink: 0,
              padding: '2px',
              border: '2px solid var(--accent-primary, #141B29)',
            }}
          >
            <UserAvatar
              avatarUrl={user?.avatarUrl}
              displayName={user?.displayName || user?.username || 'User'}
              size={40}
              clickable={false}
            />
          </div>
          <div
            onClick={() => setIsCreateModalOpen(true)}
            style={{
              flex: 1,
              backgroundColor: 'var(--bg-surface-alt, var(--color-background, #F2F3F0))',
              border: '1px solid var(--border-subtle, var(--color-border-strong, #DCDFD9))',
              borderRadius: '999px',
              padding: '0.7rem 1.15rem',
              fontSize: '0.9rem',
              color: 'var(--text-muted, var(--color-text-muted, #6B7280))',
              cursor: 'pointer',
              userSelect: 'none',
              transition: 'all 180ms cubic-bezier(0.22, 1, 0.36, 1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--accent-primary, #141B29)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border-subtle, var(--color-border-strong, #DCDFD9))';
            }}
          >
            <span>{user?.displayName ? `${user.displayName} ơi, bạn muốn chia sẻ điều gì hôm nay?` : 'Bạn muốn chia sẻ điều gì hôm nay?'}</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-primary, #111827)', fontWeight: 700 }}>Tạo bài</span>
          </div>
        </div>

        {/* Creator Micro-Action Pills */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid var(--border-subtle, #DCDFD9)',
            paddingTop: '0.75rem',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <button
            onClick={() => setIsCreateModalOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
              color: 'var(--text-primary, #111827)',
              fontSize: '0.8125rem',
              fontWeight: 600,
              padding: '0.45rem 0.875rem',
              borderRadius: '999px',
              border: '1px solid var(--border-subtle, #DCDFD9)',
              cursor: 'pointer',
              transition: 'all 180ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <ImageIcon size={15} />
            <span>Ảnh / Video</span>
          </button>

          <button
            onClick={() => navigate('/shop')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
              color: 'var(--text-primary, #111827)',
              fontSize: '0.8125rem',
              fontWeight: 600,
              padding: '0.45rem 0.875rem',
              borderRadius: '999px',
              border: '1px solid var(--border-subtle, #DCDFD9)',
              cursor: 'pointer',
              transition: 'all 180ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <Flame size={15} />
            <span>Gợi ý Deal Mall</span>
          </button>

          <Button variant="primary" size="sm" onClick={() => setIsCreateModalOpen(true)} style={{ borderRadius: '999px' }}>
            <PlusCircle size={15} />
            <span>Đăng bài viết</span>
          </Button>
        </div>
      </div>

      {/* Feed Content */}
      {isLoading && <LoadingState message="Đang tải bảng tin mạng xã hội..." />}

      {error && (
        <ErrorState
          title="Không thể tải bảng tin"
          message={error.message}
          onRetry={() => refetch()}
        />
      )}

      {!isLoading && !error && posts.length === 0 && (
        <EmptyState
          title="Bảng tin của bạn đang trống"
          message="Hãy tạo bài viết đầu tiên hoặc theo dõi thêm người dùng khác để thấy bảng tin."
          action={
            <Button variant="primary" size="sm" onClick={() => setIsCreateModalOpen(true)}>
              <PlusCircle size={16} /> Tạo bài viết ngay
            </Button>
          }
        />
      )}

      {!isLoading &&
        posts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            onToggleReaction={(id, type) => toggleReaction({ postId: id, type })}
          />
        ))}

      {/* Pagination / Load More */}
      {hasNextPage && (
        <div style={{ textAlign: 'center', margin: '1rem 0 2rem' }}>
          <Button
            variant="outline"
            onClick={() => fetchNextPage()}
            isLoading={isFetchingNextPage}
            disabled={isFetchingNextPage}
          >
            Tải thêm bài viết cũ hơn
          </Button>
        </div>
      )}

      <CreatePostModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={createPost}
      />
    </div>
  );
};
