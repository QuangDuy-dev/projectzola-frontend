import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bookmark, Check, Edit3, MessageCircle, Send, Share2, ThumbsDown, ThumbsUp, Trash2, X } from 'lucide-react';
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

type CommentReactionType = 'Like' | 'Dislike';
interface CommentReactionStore {
  [commentId: string]: {
    likes: number;
    dislikes: number;
    byUser: Record<string, CommentReactionType>;
  };
}

const COMMENT_REACTIONS_STORAGE_KEY = 'zola_comment_reactions_v1';

function loadCommentReactions(): CommentReactionStore {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(COMMENT_REACTIONS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CommentReactionStore) : {};
  } catch {
    return {};
  }
}

export const PostCard: React.FC<PostCardProps> = ({ post, onToggleReaction }) => {
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState('');
  const [commentReactions, setCommentReactions] = useState<CommentReactionStore>(() => loadCommentReactions());
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editContent, setEditContent] = useState(post.content);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isCopiedShare, setIsCopiedShare] = useState(false);
  const currentUser = useAuthStore((s) => s.user);
  const [isSaved, setIsSaved] = useState(() => isPostSaved(currentUser?.id, post.id));
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!lightboxImageUrl) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxImageUrl(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxImageUrl]);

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

  const updateCommentMutation = useMutation({
    mutationFn: ({ commentId, content }: { commentId: string; content: string }) =>
      commentService.update(commentId, { content }),
    onSuccess: () => {
      setEditingCommentId(null);
      setEditingCommentText('');
      queryClient.invalidateQueries({ queryKey: ['comments', post.id] });
    },
  });

  const deleteCommentMutation = useMutation({
    mutationFn: (commentId: string) => commentService.delete(commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', post.id] });
      queryClient.invalidateQueries({ queryKey: ['feed', 'social'] });
    },
  });

  const handleToggleCommentReaction = (commentId: string, type: CommentReactionType) => {
    const uid = currentUser?.id || 'guest';
    setCommentReactions((prev) => {
      const current = prev[commentId] || { likes: 0, dislikes: 0, byUser: {} };
      const existing = current.byUser[uid];
      let likes = current.likes;
      let dislikes = current.dislikes;
      const nextByUser = { ...current.byUser };

      if (existing === type) {
        delete nextByUser[uid];
        if (type === 'Like') likes = Math.max(0, likes - 1);
        else dislikes = Math.max(0, dislikes - 1);
      } else {
        if (existing === 'Like') likes = Math.max(0, likes - 1);
        if (existing === 'Dislike') dislikes = Math.max(0, dislikes - 1);
        nextByUser[uid] = type;
        if (type === 'Like') likes += 1;
        else dislikes += 1;
      }

      const nextStore: CommentReactionStore = {
        ...prev,
        [commentId]: { likes, dislikes, byUser: nextByUser },
      };
      try {
        localStorage.setItem(COMMENT_REACTIONS_STORAGE_KEY, JSON.stringify(nextStore));
      } catch {
        // ignore storage errors
      }
      return nextStore;
    });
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
            <div
              key={img.id}
              onClick={() => setLightboxImageUrl(img.url)}
              title="Bấm để xem ảnh phóng to"
              style={{
                height: images.length === 1 ? 'auto' : '220px',
                maxHeight: images.length === 1 ? '580px' : '220px',
                backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                overflow: 'hidden',
                cursor: 'zoom-in',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <SafeImage
                src={img.url}
                alt="post media"
                style={{
                  width: '100%',
                  height: images.length === 1 ? 'auto' : '100%',
                  maxHeight: images.length === 1 ? '580px' : '220px',
                  objectFit: images.length === 1 ? 'contain' : 'cover',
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
              const isCommentOwner = !!currentUser && commenterId.toLowerCase() === currentUser.id.toLowerCase();
              const isEditingThis = editingCommentId === comment.id;
              const reactionState = commentReactions[comment.id] || { likes: 0, dislikes: 0, byUser: {} };
              const userCommentReaction = reactionState.byUser[currentUser?.id || 'guest'];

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
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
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
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontSize: '0.6875rem', color: 'var(--color-text-muted)' }}>
                          {formatRelativeTime(comment.createdAt)}
                        </span>
                        {isCommentOwner && !isEditingThis && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCommentId(comment.id);
                                setEditingCommentText(comment.content);
                              }}
                              style={{
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                color: 'var(--text-secondary)',
                                background: 'none',
                                border: 'none',
                                padding: 0,
                                cursor: 'pointer',
                              }}
                            >
                              Sửa
                            </button>
                            <button
                              type="button"
                              disabled={deleteCommentMutation.isPending}
                              onClick={() => deleteCommentMutation.mutate(comment.id)}
                              style={{
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                color: 'var(--color-danger, #DC2626)',
                                background: 'none',
                                border: 'none',
                                padding: 0,
                                cursor: 'pointer',
                              }}
                            >
                              Xóa
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {isEditingThis ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!editingCommentText.trim()) return;
                          updateCommentMutation.mutate({ commentId: comment.id, content: editingCommentText.trim() });
                        }}
                        style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', marginTop: '0.25rem' }}
                      >
                        <input
                          type="text"
                          value={editingCommentText}
                          onChange={(e) => setEditingCommentText(e.target.value)}
                          autoFocus
                          style={{
                            flex: 1,
                            padding: '0.35rem 0.65rem',
                            borderRadius: '8px',
                            border: '1px solid var(--border-subtle)',
                            backgroundColor: 'var(--bg-card)',
                            color: 'var(--text-primary)',
                            fontSize: '0.8125rem',
                          }}
                        />
                        <Button type="submit" size="sm" isLoading={updateCommentMutation.isPending}>
                          Lưu
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingCommentId(null);
                            setEditingCommentText('');
                          }}
                        >
                          Hủy
                        </Button>
                      </form>
                    ) : (
                      <p style={{ fontSize: '0.875rem', color: 'var(--color-text)', wordBreak: 'break-word', margin: 0 }}>
                        {comment.content}
                      </p>
                    )}

                    {/* Comment Like / Dislike */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.15rem' }}>
                      <button
                        type="button"
                        onClick={() => handleToggleCommentReaction(comment.id, 'Like')}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          fontSize: '0.75rem',
                          fontWeight: userCommentReaction === 'Like' ? 700 : 500,
                          color: userCommentReaction === 'Like' ? 'var(--accent-primary)' : 'var(--text-muted)',
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          cursor: 'pointer',
                        }}
                      >
                        <ThumbsUp size={13} />
                        <span>Thích{reactionState.likes > 0 ? ` (${reactionState.likes})` : ''}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleCommentReaction(comment.id, 'Dislike')}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          fontSize: '0.75rem',
                          fontWeight: userCommentReaction === 'Dislike' ? 700 : 500,
                          color: userCommentReaction === 'Dislike' ? 'var(--color-danger, #DC2626)' : 'var(--text-muted)',
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          cursor: 'pointer',
                        }}
                      >
                        <ThumbsDown size={13} />
                        <span>Không thích{reactionState.dislikes > 0 ? ` (${reactionState.dislikes})` : ''}</span>
                      </button>
                    </div>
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

      {/* Fullscreen Image Lightbox */}
      {lightboxImageUrl &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setLightboxImageUrl(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Xem ảnh phóng to"
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9999,
              backgroundColor: 'rgba(0, 0, 0, 0.88)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.5rem',
            }}
          >
            <button
              type="button"
              onClick={() => setLightboxImageUrl(null)}
              aria-label="Đóng ảnh"
              style={{
                position: 'fixed',
                top: '18px',
                right: '18px',
                width: '40px',
                height: '40px',
                borderRadius: '999px',
                border: '1px solid rgba(255,255,255,0.25)',
                backgroundColor: 'rgba(20, 27, 41, 0.85)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                zIndex: 10000,
              }}
            >
              <X size={20} />
            </button>
            <div onClick={(e) => e.stopPropagation()} style={{ maxWidth: '92vw', maxHeight: '90vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <SafeImage
                src={lightboxImageUrl}
                alt="Ảnh phóng to"
                style={{
                  maxWidth: '92vw',
                  maxHeight: '90vh',
                  objectFit: 'contain',
                  borderRadius: '12px',
                }}
              />
            </div>
          </div>,
          document.body
        )}
    </Card>
  );
};
