import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Flame,
  MessageCircle,
  PlusCircle,
  Send,
  Share2,
  ThumbsDown,
  ThumbsUp,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useShortsFeed } from '../../hooks/useShorts';
import { commentService, postService } from '../../services/api/services';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Textarea } from '../../components/ui/Textarea';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';
import { UserAvatar } from '../../components/common/UserAvatar';
import { resolveMediaUrl } from '../../utils/mediaUrl';
import { useMediaBlobUrl } from '../../utils/mediaBlob';
import { formatRelativeTime } from '../../utils/formatters';

interface ShortVideoItemProps {
  url?: string | null;
  thumbnailUrl?: string | null;
  isCurrent: boolean;
  shouldPreload: boolean;
  isMuted: boolean;
  onVideoRef: (el: HTMLVideoElement | null) => void;
}

const ShortVideoItem: React.FC<ShortVideoItemProps> = ({
  url,
  thumbnailUrl,
  isCurrent,
  shouldPreload,
  isMuted,
  onVideoRef,
}) => {
  const resolvedUrl = resolveMediaUrl(url);
  const resolvedPoster = resolveMediaUrl(thumbnailUrl);

  const { blobUrl: videoBlobUrl } = useMediaBlobUrl(shouldPreload ? resolvedUrl : null);
  const { blobUrl: posterBlobUrl } = useMediaBlobUrl(shouldPreload ? resolvedPoster : null);

  const internalRef = useRef<HTMLVideoElement | null>(null);

  return (
    <video
      ref={(el) => {
        internalRef.current = el;
        onVideoRef(el);
      }}
      src={videoBlobUrl || undefined}
      poster={posterBlobUrl || undefined}
      preload={isCurrent ? 'auto' : shouldPreload ? 'metadata' : 'none'}
      loop
      playsInline
      muted={isMuted}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        position: 'absolute',
        inset: 0,
        opacity: isCurrent ? 1 : 0,
        pointerEvents: isCurrent ? 'auto' : 'none',
        transition: 'opacity 0.2s ease',
      }}
      onClick={() => {
        const el = internalRef.current;
        if (el) {
          if (el.paused) el.play();
          else el.pause();
        }
      }}
    />
  );
};

export const ShortsFeedPage: React.FC = () => {
  const { videos, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage, error, refetch, toggleReaction } =
    useShortsFeed();

  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [shortCaption, setShortCaption] = useState('');
  const [shortVideoFile, setShortVideoFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [shareToast, setShareToast] = useState<string | null>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  const activePostId = videos[currentIndex]?.id;

  const uploadShortMutation = useMutation({
    mutationFn: async ({ caption, file }: { caption: string; file: File }) => {
      const post = await postService.create({ content: caption });
      await postService.addMedia(post.id, file);
      return post;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['feed', 'videos'], refetchType: 'active' }),
        queryClient.invalidateQueries({ queryKey: ['feed', 'social'] }),
      ]);
      setShortCaption('');
      setShortVideoFile(null);
      setUploadError(null);
      setIsUploadOpen(false);
      setCurrentIndex(0);
    },
    onError: (err: any) => {
      setUploadError(err?.message || 'Không thể đăng video ngắn. Vui lòng thử lại.');
    },
  });

  const commentsQuery = useQuery({
    queryKey: ['comments', activePostId],
    queryFn: () => commentService.getByPost(activePostId!, { page: 1, pageSize: 30 }),
    enabled: isCommentsOpen && !!activePostId,
  });

  const addCommentMutation = useMutation({
    mutationFn: ({ postId, content }: { postId: string; content: string }) =>
      commentService.create(postId, { content }),
    onSuccess: (_, variables) => {
      setCommentText('');
      queryClient.invalidateQueries({ queryKey: ['comments', variables.postId] });
      queryClient.invalidateQueries({ queryKey: ['feed', 'videos'] });
    },
  });

  const handleShareShort = async (postId: string) => {
    const shareUrl = `${window.location.origin}/shorts?v=${postId}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareToast('Đã sao chép liên kết thước phim!');
      window.setTimeout(() => setShareToast(null), 2500);
    } catch {
      window.prompt('Sao chép liên kết thước phim:', shareUrl);
    }
  };

  // Automatically fetch next batch when user is 2 videos away from end
  useEffect(() => {
    if (videos.length > 0 && currentIndex >= videos.length - 2 && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [currentIndex, videos.length, hasNextPage, isFetchingNextPage, fetchNextPage]);

  // Manage video playback: play active video, pause all others
  useEffect(() => {
    videoRefs.current.forEach((videoEl, idx) => {
      if (!videoEl) return;
      if (idx === currentIndex) {
        videoEl.muted = isMuted;
        const playPromise = videoEl.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {
            // Autoplay blocked: mute and retry
            videoEl.muted = true;
            setIsMuted(true);
            videoEl.play().catch(() => {});
          });
        }
      } else {
        videoEl.pause();
        videoEl.currentTime = 0;
      }
    });
  }, [currentIndex, isMuted, videos]);

  const handleNext = () => {
    if (currentIndex < videos.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  if (isLoading) return <LoadingState message="Đang tải video ngắn..." />;
  if (error) return <ErrorState title="Lỗi tải Shorts" message={error.message} onRetry={() => refetch()} />;

  const renderUploadModal = () => (
    <Modal
      isOpen={isUploadOpen}
      onClose={() => setIsUploadOpen(false)}
      title="Đăng video ngắn (Shorts)"
      maxWidth="500px"
    >
      {uploadError && (
        <div
          style={{
            padding: '0.75rem',
            backgroundColor: 'var(--color-danger-bg)',
            color: 'var(--color-danger)',
            borderRadius: 'var(--radius-md)',
            fontSize: '0.875rem',
            marginBottom: '1rem',
          }}
        >
          {uploadError}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!shortCaption.trim() || !shortVideoFile) {
            setUploadError('Vui lòng nhập mô tả và chọn một video (≤ 200 MB).');
            return;
          }
          uploadShortMutation.mutate({ caption: shortCaption.trim(), file: shortVideoFile });
        }}
        style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
      >
        <Textarea
          label="Mô tả thước phim"
          value={shortCaption}
          onChange={(e) => setShortCaption(e.target.value)}
          placeholder="Chia sẻ nội dung video ngắn của bạn..."
          rows={3}
          required
        />
        <div>
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.6rem 1rem',
              borderRadius: 'var(--radius-md)',
              border: '1px dashed var(--color-primary)',
              backgroundColor: 'var(--color-primary-light)',
              color: 'var(--color-primary)',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: 600,
            }}
          >
            <Video size={18} />
            <span>{shortVideoFile ? shortVideoFile.name : 'Chọn tệp video (MP4/WebM, ≤ 200 MB)'}</span>
            <input
              type="file"
              accept="video/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (f.size > 200 * 1024 * 1024) {
                  setUploadError('Video tối đa 200 MB.');
                  return;
                }
                setUploadError(null);
                setShortVideoFile(f);
              }}
            />
          </label>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
          <Button type="button" variant="ghost" onClick={() => setIsUploadOpen(false)}>
            Hủy
          </Button>
          <Button type="submit" variant="primary" isLoading={uploadShortMutation.isPending}>
            Đăng video ngắn
          </Button>
        </div>
      </form>
    </Modal>
  );

  if (videos.length === 0) {
    return (
      <>
        <EmptyState
          icon={<Flame size={32} />}
          title="Chưa có video ngắn nào"
          message="Hãy đăng video ngắn đầu tiên của bạn để mọi người cùng xem!"
          action={
            <Button variant="primary" size="sm" onClick={() => setIsUploadOpen(true)}>
              <PlusCircle size={16} /> Đăng video ngắn
            </Button>
          }
        />
        {renderUploadModal()}
      </>
    );
  }

  const currentPost = videos[currentIndex];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: 'calc(100vh - var(--header-height) - 3rem)',
        position: 'relative',
        gap: '0.75rem',
      }}
    >
      {/* Top Action Bar */}
      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '0.5rem 0.75rem',
          borderRadius: '999px',
          backgroundColor: 'var(--bg-card, var(--color-surface, #FFFFFF))',
          border: '1px solid var(--border-subtle, #DCDFD9)',
          boxShadow: 'var(--shadow-card, 0 6px 20px rgba(0,0,0,0.05))',
        }}
      >
        <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--text-primary, #111827)', paddingLeft: '0.5rem', fontVariantNumeric: 'tabular-nums' }}>
          Thước phim ({currentIndex + 1}/{videos.length})
        </span>
        <Button variant="primary" size="sm" onClick={() => setIsUploadOpen(true)} style={{ borderRadius: '999px' }}>
          <PlusCircle size={15} />
          <span>Đăng video ngắn</span>
        </Button>
      </div>

      {shareToast && (
        <div
          style={{
            position: 'absolute',
            top: '3rem',
            zIndex: 30,
            backgroundColor: '#0f172a',
            color: '#ffffff',
            padding: '0.45rem 0.9rem',
            borderRadius: 'var(--radius-full)',
            fontSize: '0.8125rem',
            fontWeight: 600,
            boxShadow: 'var(--shadow-md)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
          }}
        >
          <Check size={14} color="#22c55e" />
          <span>{shareToast}</span>
        </div>
      )}
      {/* Video Container (9:16 dark matte stage) */}
      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          height: '100%',
          maxHeight: '740px',
          backgroundColor: '#141517',
          borderRadius: '24px',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          overflow: 'hidden',
          position: 'relative',
          boxShadow: '0 20px 44px rgba(0, 0, 0, 0.28), 0 4px 12px rgba(0, 0, 0, 0.16)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {videos.map((post, idx) => {
          const vMedia = post.media.find((m) => m.mediaType === 'Video');
          if (!vMedia) return null;
          const isCurrent = idx === currentIndex;
          const shouldPreload = Math.abs(idx - currentIndex) <= 1;

          return (
            <ShortVideoItem
              key={post.id}
              url={vMedia.url}
              thumbnailUrl={vMedia.thumbnailUrl}
              isCurrent={isCurrent}
              shouldPreload={shouldPreload}
              isMuted={isMuted}
              onVideoRef={(el) => {
                videoRefs.current[idx] = el;
              }}
            />
          );
        })}

        {/* Mute / Unmute Toggle button */}
        <button
          onClick={() => setIsMuted((prev) => !prev)}
          style={{
            position: 'absolute',
            top: '1rem',
            right: '1rem',
            backgroundColor: 'rgba(0,0,0,0.5)',
            color: '#fff',
            padding: '0.5rem',
            borderRadius: '50%',
            zIndex: 10,
          }}
        >
          {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>

        {/* Video Overlay Info (Bottom) */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            padding: '1.5rem 1rem',
            background: 'linear-gradient(transparent, rgba(0,0,0,0.85))',
            color: '#ffffff',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
            zIndex: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <div
              style={{
                borderRadius: '50%',
                backgroundColor: '#FFFFFF',
                color: '#141B29',
                border: '2px solid rgba(255,255,255,0.9)',
                display: 'inline-flex',
                flexShrink: 0,
              }}
            >
              <UserAvatar
                userId={currentPost.author?.id || currentPost.userId}
                avatarUrl={currentPost.author?.avatarUrl || currentPost.authorAvatarUrl}
                displayName={currentPost.author?.displayName || currentPost.authorName}
                size={36}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span
                onClick={() => {
                  const aId = currentPost.author?.id || currentPost.userId;
                  if (aId) navigate(`/users/${aId}`);
                }}
                style={{
                  fontWeight: 700,
                  fontSize: '0.9375rem',
                  cursor: 'pointer',
                  color: '#ffffff',
                }}
                onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.textDecoration = 'underline')}
                onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.textDecoration = 'none')}
              >
                {currentPost.author?.displayName || currentPost.authorName || 'Người dùng'}
              </span>
              <span style={{ fontSize: '0.6875rem', opacity: 0.8 }}>
                {formatRelativeTime(currentPost.createdAt)}
              </span>
            </div>
          </div>

          <p style={{ fontSize: '0.875rem', opacity: 0.9, maxHeight: '60px', overflowY: 'auto' }}>
            {currentPost.content}
          </p>
        </div>

        {/* Right Floating Actions (Glassmorphic Action Rail) */}
        <div
          style={{
            position: 'absolute',
            right: '0.85rem',
            bottom: '5.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem',
            zIndex: 15,
          }}
        >
          <button
            onClick={() => toggleReaction({ postId: currentPost.id, type: 'Like' })}
            style={{
              backgroundColor: currentPost.currentUserReaction === 'Like' ? 'var(--accent-primary, #141B29)' : 'rgba(20, 21, 23, 0.65)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              color: '#ffffff',
              padding: '0.7rem',
              borderRadius: '999px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.2rem',
              cursor: 'pointer',
              transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <ThumbsUp size={19} />
            <span style={{ fontSize: '0.6875rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{currentPost.likeCount}</span>
          </button>

          <button
            onClick={() => toggleReaction({ postId: currentPost.id, type: 'Dislike' })}
            style={{
              backgroundColor: currentPost.currentUserReaction === 'Dislike' ? '#DC2626' : 'rgba(20, 21, 23, 0.65)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              color: '#ffffff',
              padding: '0.7rem',
              borderRadius: '999px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.2rem',
              cursor: 'pointer',
              transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <ThumbsDown size={19} />
            <span style={{ fontSize: '0.6875rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{currentPost.dislikeCount}</span>
          </button>

          <button
            onClick={() => setIsCommentsOpen(true)}
            style={{
              backgroundColor: 'rgba(20, 21, 23, 0.65)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              color: '#ffffff',
              padding: '0.7rem',
              borderRadius: '999px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.2rem',
              cursor: 'pointer',
              transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <MessageCircle size={19} />
            <span style={{ fontSize: '0.6875rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{currentPost.commentCount}</span>
          </button>

          <button
            onClick={() => handleShareShort(currentPost.id)}
            style={{
              backgroundColor: 'rgba(20, 21, 23, 0.65)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              color: '#ffffff',
              padding: '0.7rem',
              borderRadius: '999px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.2rem',
              cursor: 'pointer',
              transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <Share2 size={19} />
            <span style={{ fontSize: '0.6875rem', fontWeight: 600 }}>Chia sẻ</span>
          </button>
        </div>
      </div>

      {/* Navigation Buttons (Up / Down) */}
      <div
        style={{
          position: 'absolute',
          right: 'max(1rem, calc(50% - 280px))',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
        }}
      >
        <Button
          variant="outline"
          size="sm"
          disabled={currentIndex === 0}
          onClick={handlePrev}
          style={{ borderRadius: '50%', width: '40px', height: '40px', padding: 0 }}
        >
          <ChevronUp size={20} />
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={currentIndex >= videos.length - 1}
          onClick={handleNext}
          style={{ borderRadius: '50%', width: '40px', height: '40px', padding: 0 }}
        >
          <ChevronDown size={20} />
        </Button>
      </div>

      {renderUploadModal()}

      {/* Comments Modal */}
      <Modal
        isOpen={isCommentsOpen}
        onClose={() => setIsCommentsOpen(false)}
        title={`Bình luận (${currentPost.commentCount})`}
        maxWidth="480px"
        footer={
          <Button variant="outline" size="sm" onClick={() => setIsCommentsOpen(false)}>
            Đóng
          </Button>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!commentText.trim() || !activePostId) return;
              addCommentMutation.mutate({ postId: activePostId, content: commentText.trim() });
            }}
            style={{ display: 'flex', gap: '0.5rem' }}
          >
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Viết bình luận cho thước phim..."
              style={{
                flex: 1,
                padding: '0.55rem 0.95rem',
                borderRadius: '999px',
                border: '1px solid var(--border-subtle, #DCDFD9)',
                backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                color: 'var(--text-primary, #111827)',
                outline: 'none',
                fontSize: '0.875rem',
              }}
            />
            <Button type="submit" size="sm" isLoading={addCommentMutation.isPending}>
              <Send size={14} />
            </Button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxHeight: '320px', overflowY: 'auto' }}>
            {commentsQuery.isLoading && (
              <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>Đang tải bình luận...</span>
            )}
            {commentsQuery.data?.items.map((comment) => {
              const cname = comment.displayName || comment.username || comment.authorName || 'Người dùng';
              const cavatar = comment.userAvatarUrl || comment.authorAvatarUrl;
              return (
                <div
                  key={comment.id}
                  style={{
                    backgroundColor: 'var(--color-surface-hover)',
                    padding: '0.65rem 0.8rem',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    gap: '0.65rem',
                    alignItems: 'flex-start',
                  }}
                >
                  <UserAvatar userId={comment.userId} avatarUrl={cavatar} displayName={cname} size={32} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.8125rem' }}>{cname}</span>
                      <span style={{ fontSize: '0.6875rem', color: 'var(--color-text-muted)' }}>
                        {formatRelativeTime(comment.createdAt)}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.875rem', wordBreak: 'break-word', marginTop: '0.15rem' }}>
                      {comment.content}
                    </p>
                  </div>
                </div>
              );
            })}
            {!commentsQuery.isLoading && commentsQuery.data?.items.length === 0 && (
              <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', textAlign: 'center', padding: '1rem' }}>
                Chưa có bình luận nào. Hãy là người đầu tiên!
              </span>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};
