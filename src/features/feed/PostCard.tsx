import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bookmark, Check, Edit3, MessageCircle, Send, Share2, ThumbsDown, ThumbsUp, Trash2 } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Textarea } from '../../components/ui/Textarea';
import { SafeImage } from '../../components/common/SafeImage';
import { SafeVideo } from '../../components/common/SafeVideo';
import { UserAvatar } from '../../components/common/UserAvatar';
import { UserIdentity } from '../../components/common/UserIdentity';
import { formatRelativeTime } from '../../utils/formatters';
import { isPostSaved, toggleSavedPost } from '../../utils/savedPosts';
import { commentService, postService } from '../../services/api/services';
import { useAuthStore } from '../../stores/authStore';
import type { FeedPostDto } from '../../types';

export interface PostCardProps {
  post: FeedPostDto;
  onToggleReaction: (postId: string, type: 'Like' | 'Dislike') => Promise<any>;
}

export const PostCard: React.FC<PostCardProps> = ({ post, onToggleReaction }) => {
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editContent, setEditContent] = useState(post.content);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isCopiedShare, setIsCopiedShare] = useState(false);
  const currentUser = useAuthStore((s) => s.user);
  const [isSaved, setIsSaved] = useState(() => isPostSaved(currentUser?.id, post.id));
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const authorId = post.author?.id || post.userId || '';
  const isAuthor = !!currentUser && authorId.toLowerCase() === currentUser.id.toLowerCase();

  const updatePostMutation = useMutation({
    mutationFn: (content: string) => postService.update(post.id, { content }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['feed', 'social'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['feed', 'videos'] }),
        queryClient.invalidateQueries({ queryKey: ['user-posts'] }),
      ]);
      setIsEditOpen(false);
    },
  });

  const deletePostMutation = useMutation({
    mutationFn: () => postService.delete(post.id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['feed', 'social'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['feed', 'videos'] }),
        queryClient.invalidateQueries({ queryKey: ['user-posts'] }),
      ]);
      setIsDeleteOpen(false);
    },
  });

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/feed?post=${post.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setIsCopiedShare(true);
      window.setTimeout(() => setIsCopiedShare(false), 2000);
    } catch {
      window.prompt('Sao chép liên kết bài viết:', shareUrl);
    }
  };

  const handleToggleSave = () => {
    const next = toggleSavedPost(currentUser?.id, post.id);
    setIsSaved(next);
  };

  // Comments query
  const commentsQuery = useQuery({
    queryKey: ['comments', post.id],
    queryFn: () => commentService.getByPost(post.id, { page: 1, pageSize: 20 }),
    enabled: showComments,
  });

  // Add comment mutation
  const addCommentMutation = useMutation({
    mutationFn: (content: string) => commentService.create(post.id, { content }),
    onSuccess: () => {
      setCommentText('');
      queryClient.invalidateQueries({ queryKey: ['comments', post.id] });
      queryClient.invalidateQueries({ queryKey: ['feed', 'social'] });
    },
  });

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addCommentMutation.mutate(commentText.trim());
  };

  const images = post.media.filter((m) => m.mediaType === 'Image');
  const videos = post.media.filter((m) => m.mediaType === 'Video');

  return (
    <Card
      className="card-hover-lift"
      style={{
        padding: '1.25rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.9rem',
        borderRadius: '18px',
        backgroundColor: 'var(--bg-card, var(--color-surface, #FFFFFF))',
        border: '1px solid var(--border-subtle, var(--color-border-strong, #DCDFD9))',
        boxShadow: 'var(--shadow-card, 0 6px 20px rgba(0, 0, 0, 0.05), 0 1px 4px rgba(0, 0, 0, 0.03))',
        transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 220ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      {/* Author Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
        <UserIdentity
          userId={authorId}
          displayName={post.author?.displayName || post.authorName || 'Người dùng'}
          username={post.author?.username}
          avatarUrl={post.author?.avatarUrl || post.authorAvatarUrl}
          timestamp={post.createdAt}
          avatarSize={42}
        />
        {isAuthor && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', flexShrink: 0 }}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditContent(post.content);
                setIsEditOpen(true);
              }}
              title="Sửa bài viết"
            >
              <Edit3 size={14} />
              <span>Sửa</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsDeleteOpen(true)}
              style={{ color: 'var(--color-danger)' }}
              title="Xóa bài viết"
            >
              <Trash2 size={14} />
              <span>Xóa</span>
            </Button>
          </div>
        )}
      </div>

      {/* Post Text */}
      <p style={{ fontSize: '0.9375rem', lineHeight: '1.65', whiteSpace: 'pre-line', color: 'var(--color-text)', letterSpacing: '-0.01em' }}>
        {post.content}
      </p>

      {/* Media: Video */}
      {videos.length > 0 && (
        <div style={{ borderRadius: '14px', overflow: 'hidden', maxHeight: '460px', border: '1px solid var(--border-subtle, #DCDFD9)' }}>
          <SafeVideo videoUrl={videos[0].url} posterUrl={videos[0].thumbnailUrl} />
        </div>
      )}

      {/* Media: Image Grid */}
      {images.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: images.length === 1 ? '1fr' : 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '0.5rem',
            borderRadius: '14px',
            overflow: 'hidden',
            border: '1px solid var(--border-subtle, #DCDFD9)',
          }}
        >
          {images.map((img) => (
            <div key={img.id} style={{ height: images.length === 1 ? '380px' : '200px', overflow: 'hidden' }}>
              <SafeImage
                src={img.url}
                alt="post media"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transition: 'transform 0.3s var(--ease-out)',
                }}
              />
            </div>
          ))}
        </div>
      )}

      {/* Metrics Row */}
      {(post.likeCount > 0 || post.commentCount > 0) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.8125rem',
            color: 'var(--color-text-muted)',
            paddingTop: '0.25rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '20px',
                height: '20px',
                borderRadius: '50%',
                background: 'var(--accent-primary, #141B29)',
                color: 'var(--accent-primary-text, #ffffff)',
                fontSize: '11px',
              }}
            >
              👍
            </span>
            <span>{post.likeCount} lượt thích</span>
          </div>
          <span>{post.commentCount} bình luận</span>
        </div>
      )}

      {/* Actions Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.35rem',
          borderTop: '1px solid rgba(226, 232, 240, 0.6)',
          paddingTop: '0.625rem',
        }}
      >
        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
          <Button
            variant={post.currentUserReaction === 'Like' ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => onToggleReaction(post.id, 'Like')}
          >
            <ThumbsUp size={16} />
            <span>Thích</span>
          </Button>

          <Button
            variant={post.currentUserReaction === 'Dislike' ? 'danger' : 'ghost'}
            size="sm"
            onClick={() => onToggleReaction(post.id, 'Dislike')}
          >
            <ThumbsDown size={16} />
            <span>Không thích</span>
          </Button>
        </div>

        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
          <Button variant="ghost" size="sm" onClick={() => setShowComments((prev) => !prev)}>
            <MessageCircle size={16} />
            <span>Bình luận</span>
          </Button>

          <Button variant="ghost" size="sm" onClick={handleShare}>
            {isCopiedShare ? <Check size={16} color="var(--color-success)" /> : <Share2 size={16} />}
            <span>{isCopiedShare ? 'Đã chép link' : 'Chia sẻ'}</span>
          </Button>

          <Button variant={isSaved ? 'primary' : 'ghost'} size="sm" onClick={handleToggleSave}>
            <Bookmark size={16} />
            <span>{isSaved ? 'Đã lưu' : 'Lưu bài'}</span>
          </Button>
        </div>
      </div>

      {/* Comments Drawer */}
      {showComments && (
        <div
          style={{
            borderTop: '1px solid var(--color-border)',
            paddingTop: '0.75rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
          }}
        >
          {/* New Comment Input */}
          <form onSubmit={handleAddComment} style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Viết bình luận..."
              style={{
                flex: 1,
                padding: '0.5rem 0.95rem',
                borderRadius: '999px',
                border: '1px solid var(--border-subtle, #DCDFD9)',
                backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                color: 'var(--text-primary, #111827)',
                outline: 'none',
                fontSize: '0.875rem',
                transition: 'border-color 180ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = 'var(--accent-primary, #141B29)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = 'var(--border-subtle, #DCDFD9)';
              }}
            />
            <Button type="submit" size="sm" isLoading={addCommentMutation.isPending}>
              <Send size={14} />
            </Button>
          </form>

          {/* Comment List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '250px', overflowY: 'auto' }}>
            {commentsQuery.isLoading && (
              <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>Đang tải bình luận...</span>
            )}
            {commentsQuery.data?.items.map((comment) => {
              const commenterId = comment.userId;
              const commenterName = comment.displayName || comment.username || comment.authorName || 'Người dùng';
              const commenterAvatar = comment.userAvatarUrl || comment.authorAvatarUrl;

              return (
                <div
                  key={comment.id}
                  style={{
                    backgroundColor: 'var(--color-surface-hover)',
                    padding: '0.625rem 0.75rem',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    gap: '0.625rem',
                    alignItems: 'flex-start',
                  }}
                >
                  <UserAvatar
                    userId={commenterId}
                    avatarUrl={commenterAvatar}
                    displayName={commenterName}
                    size={32}
                  />
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.125rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                      <span
                        onClick={() => commenterId && navigate(`/users/${commenterId}`)}
                        style={{
                          fontSize: '0.8125rem',
                          fontWeight: 700,
                          color: 'var(--color-text)',
                          cursor: commenterId ? 'pointer' : 'default',
                        }}
                      >
                        {commenterName}
                      </span>
                      <span style={{ fontSize: '0.6875rem', color: 'var(--color-text-muted)' }}>
                        {formatRelativeTime(comment.createdAt)}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.875rem', color: 'var(--color-text)', wordBreak: 'break-word' }}>
                      {comment.content}
                    </p>
                  </div>
                </div>
              );
            })}
            {commentsQuery.data?.items.length === 0 && (
              <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', textAlign: 'center', padding: '0.5rem' }}>
                Chưa có bình luận nào. Hãy là người đầu tiên!
              </span>
            )}
          </div>
        </div>
      )}
      {/* Edit Post Modal */}
      <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="Chỉnh sửa bài viết" maxWidth="520px">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!editContent.trim()) return;
            updatePostMutation.mutate(editContent.trim());
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
        >
          <Textarea
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            rows={4}
            placeholder="Nội dung bài viết..."
            required
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <Button type="button" variant="ghost" onClick={() => setIsEditOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" isLoading={updatePostMutation.isPending}>
              Lưu thay đổi
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Post Confirmation Modal */}
      <Modal isOpen={isDeleteOpen} onClose={() => setIsDeleteOpen(false)} title="Xóa bài viết" maxWidth="420px">
        <p style={{ fontSize: '0.9375rem', color: 'var(--color-text)', marginBottom: '1.25rem' }}>
          Bạn có chắc chắn muốn xóa bài viết này? Hành động này không thể hoàn tác.
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
          <Button type="button" variant="ghost" onClick={() => setIsDeleteOpen(false)}>
            Hủy
          </Button>
          <Button
            type="button"
            variant="danger"
            isLoading={deletePostMutation.isPending}
            onClick={() => deletePostMutation.mutate()}
          >
            Xóa bài viết
          </Button>
        </div>
      </Modal>
    </Card>
  );
};
