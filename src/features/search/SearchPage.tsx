import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  FileText,
  Film,
  Heart,
  LayoutGrid,
  MessageCircle,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Store,
  Users,
} from 'lucide-react';
import { searchService } from '../../services/api/services';
import { useAuthStore } from '../../stores/authStore';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { UserAvatar } from '../../components/common/UserAvatar';
import { FriendActionButton } from '../../components/common/FriendActionButton';
import { SafeImage } from '../../components/common/SafeImage';
import { SafeVideo } from '../../components/common/SafeVideo';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';
import { formatCurrencyVnd, formatRelativeTime } from '../../utils/formatters';
import type {
  FriendshipStatus,
  PostDto,
  ProductSearchDto,
  SearchDateRange,
  SearchSort,
  SearchType,
  ShopSearchDto,
  UserSearchDto,
} from '../../types';

const softCardStyle: React.CSSProperties = {
  backgroundColor: 'var(--bg-card, var(--color-surface, #FFFFFF))',
  border: '1px solid var(--border-subtle, var(--color-border-strong, #DCDFD9))',
  borderRadius: '18px',
  boxShadow: 'var(--shadow-soft, var(--shadow-card, 0 6px 20px rgba(0, 0, 0, 0.05), 0 1px 4px rgba(0, 0, 0, 0.03)))',
};

const CATEGORY_OPTIONS: { value: SearchType; label: string; icon: React.ReactNode }[] = [
  { value: 'all', label: 'Tất cả', icon: <LayoutGrid size={17} /> },
  { value: 'posts', label: 'Bài viết', icon: <FileText size={17} /> },
  { value: 'users', label: 'Mọi người', icon: <Users size={17} /> },
  { value: 'shorts', label: 'Thước phim', icon: <Film size={17} /> },
  { value: 'products', label: 'Sản phẩm', icon: <ShoppingBag size={17} /> },
  { value: 'shops', label: 'Cửa hàng', icon: <Store size={17} /> },
];

const SORT_OPTIONS: { value: SearchSort; label: string }[] = [
  { value: 'relevance', label: 'Liên quan nhất' },
  { value: 'recent', label: 'Mới nhất' },
];

const DATE_OPTIONS: { value: SearchDateRange; label: string }[] = [
  { value: 'all', label: 'Mọi lúc' },
  { value: 'today', label: 'Hôm nay' },
  { value: 'week', label: 'Tuần này' },
  { value: 'month', label: 'Tháng này' },
];

const getTotal = (res?: { totalItems?: number; totalCount?: number; items?: unknown[] }) =>
  res?.totalItems ?? res?.totalCount ?? res?.items?.length ?? 0;

export const SearchPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const currentUserId = useAuthStore((s) => s.user?.id);
  const [friendOverrides, setFriendOverrides] = useState<
    Record<string, { status: FriendshipStatus; requestId?: string | null }>
  >({});

  const q = searchParams.get('q') || '';
  const type = (searchParams.get('type') as SearchType) || 'all';
  const sort = (searchParams.get('sort') as SearchSort) || 'relevance';
  const dateRange = (searchParams.get('dateRange') as SearchDateRange) || 'all';
  const page = Math.max(1, Number(searchParams.get('page') || '1'));
  const pageSize = 10;

  const [localQuery, setLocalQuery] = useState(q);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 960);

  useEffect(() => {
    setLocalQuery(q);
  }, [q]);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 960);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const updateParams = (updates: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (v === undefined || v === '') {
        next.delete(k);
      } else {
        next.set(k, String(v));
      }
    });
    setSearchParams(next);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({ q: localQuery.trim(), page: 1 });
  };

  const {
    data,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['unified-search', q, type, sort, dateRange, page],
    queryFn: () =>
      searchService.unifiedSearch({
        q: q.trim(),
        type,
        sort,
        dateRange,
        page,
        pageSize: type === 'all' ? 5 : pageSize,
      }),
    enabled: q.trim().length > 0,
  });

  const renderUserCard = (u: UserSearchDto) => {
    const isSelf = currentUserId && u.id.toLowerCase() === currentUserId.toLowerCase();
    const override = friendOverrides[u.id];
    const effectiveStatus = override?.status ?? u.friendshipStatus ?? 'None';
    const effectiveRequestId = override !== undefined ? override.requestId : u.friendRequestId;

    return (
      <div
        key={u.id}
        className="card-hover-lift"
        onClick={() => navigate(`/profile/${u.id}`)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.85rem',
          padding: '0.9rem 1rem',
          borderRadius: '16px',
          border: '1px solid var(--border-subtle, #DCDFD9)',
          backgroundColor: 'var(--bg-card-soft, var(--bg-card, #FAFBF9))',
          cursor: 'pointer',
          transition: 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0, flex: '1 1 200px' }}>
          <UserAvatar
            avatarUrl={u.avatarUrl}
            displayName={u.displayName || u.username}
            size={48}
            clickable={false}
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary, #111827)' }}>
                {u.displayName}
              </span>
              <Badge variant="default">{u.role}</Badge>
            </div>
            <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #6B7280)' }}>
              @{u.username} • {u.friendCount ?? 0} bạn bè • {u.followersCount ?? 0} người theo dõi
            </div>
            {u.bio && (
              <div
                style={{
                  fontSize: '0.8125rem',
                  color: 'var(--text-muted, #6B7280)',
                  marginTop: '0.2rem',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {u.bio}
              </div>
            )}
          </div>
        </div>
        {isSelf ? (
          <Button
            variant="outline"
            size="sm"
            style={{ flexShrink: 0, borderRadius: '9999px' }}
            onClick={(e) => {
              e.stopPropagation();
              navigate('/profile');
            }}
          >
            Trang cá nhân
          </Button>
        ) : (
          <div style={{ flexShrink: 0 }}>
            <FriendActionButton
              targetUserId={u.id}
              friendshipStatus={effectiveStatus}
              friendRequestId={effectiveRequestId}
              displayName={u.displayName}
              size="sm"
              onStatusChange={(nextStatus, nextRequestId) => {
                setFriendOverrides((prev) => ({
                  ...prev,
                  [u.id]: { status: nextStatus, requestId: nextRequestId ?? null },
                }));
              }}
            />
          </div>
        )}
      </div>
    );
  };

  const renderProductCard = (p: ProductSearchDto) => (
    <div
      key={p.id}
      className="card-hover-lift"
      onClick={() => navigate(`/products/${p.id}`)}
      style={{
        display: 'flex',
        gap: '0.85rem',
        padding: '0.8rem',
        borderRadius: '16px',
        border: '1px solid var(--border-subtle, #DCDFD9)',
        backgroundColor: 'var(--bg-card-soft, var(--bg-card, #FAFBF9))',
        cursor: 'pointer',
        transition: 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <div
        style={{
          width: '80px',
          height: '80px',
          borderRadius: '12px',
          overflow: 'hidden',
          backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
          border: '1px solid var(--border-subtle, #DCDFD9)',
          flexShrink: 0,
        }}
      >
        <SafeImage src={p.thumbnailUrl} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div>
          <div
            style={{
              fontWeight: 600,
              fontSize: '0.9375rem',
              color: 'var(--text-primary, #111827)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {p.name}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted, #6B7280)', marginTop: '0.15rem' }}>
            {p.shop?.name} {p.category?.name ? `• ${p.category.name}` : ''}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.4rem' }}>
          <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary, #111827)', fontVariantNumeric: 'tabular-nums' }}>
            {formatCurrencyVnd(p.price)}
          </span>
          <span style={{ fontSize: '0.72rem', fontWeight: 600, color: p.stock > 0 ? 'var(--color-success, #16A34A)' : 'var(--color-danger, #DC2626)' }}>
            {p.stock > 0 ? `Còn ${p.stock}` : 'Hết hàng'}
          </span>
        </div>
      </div>
    </div>
  );

  const renderShopCard = (s: ShopSearchDto) => (
    <div
      key={s.id}
      className="card-hover-lift"
      onClick={() => navigate(`/shops/${s.id}`)}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.85rem',
        padding: '0.9rem 1rem',
        borderRadius: '16px',
        border: '1px solid var(--border-subtle, #DCDFD9)',
        backgroundColor: 'var(--bg-card-soft, var(--bg-card, #FAFBF9))',
        cursor: 'pointer',
        transition: 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0, flex: '1 1 200px' }}>
        <div
          style={{
            width: '50px',
            height: '50px',
            borderRadius: '50%',
            overflow: 'hidden',
            backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
            border: '1px solid var(--border-subtle, #DCDFD9)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {s.logoUrl ? <SafeImage src={s.logoUrl} alt={s.name} /> : <Store size={20} style={{ color: 'var(--text-primary, #111827)' }} />}
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary, #111827)' }}>{s.name}</div>
          <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #6B7280)' }}>
            {s.productCount} sản phẩm
          </div>
          {s.description && (
            <div
              style={{
                fontSize: '0.8125rem',
                color: 'var(--text-muted, #6B7280)',
                marginTop: '0.15rem',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {s.description}
            </div>
          )}
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        style={{
          flexShrink: 0,
          borderRadius: '9999px',
          backgroundColor: 'var(--bg-card, #FFFFFF)',
          borderColor: 'var(--border-subtle, #DCDFD9)',
          color: 'var(--text-primary, #111827)',
        }}
        onClick={(e) => {
          e.stopPropagation();
          navigate(`/shops/${s.id}`);
        }}
      >
        Ghé thăm
      </Button>
    </div>
  );

  const renderPostCard = (post: PostDto, isShort = false) => {
    const firstMedia = post.media?.[0];
    const mediaUrl = firstMedia?.url || firstMedia?.storageUrl;
    const authorName = post.displayName || post.authorName || post.username;
    const authorAvatar = post.userAvatarUrl || post.authorAvatarUrl;

    return (
      <Card key={post.id} style={{ ...softCardStyle, borderRadius: '16px', padding: '1.1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.65rem' }}>
          <div
            onClick={() => navigate(`/profile/${post.userId}`)}
            style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', cursor: 'pointer' }}
          >
            <UserAvatar avatarUrl={authorAvatar} displayName={authorName} size={38} clickable={false} />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary, #111827)' }}>
                {authorName}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted, #6B7280)' }}>
                @{post.username} • {formatRelativeTime(post.createdAt)}
              </div>
            </div>
          </div>
          {isShort && <Badge variant="danger">Thước phim</Badge>}
        </div>

        {post.content && (
          <p
            style={{
              fontSize: '0.925rem',
              color: 'var(--text-primary, #111827)',
              lineHeight: 1.55,
              marginBottom: firstMedia ? '0.75rem' : '0.5rem',
              whiteSpace: 'pre-wrap',
            }}
          >
            {post.content}
          </p>
        )}

        {firstMedia && (
          <div
            style={{
              borderRadius: '14px',
              overflow: 'hidden',
              maxHeight: '340px',
              backgroundColor: '#000',
              marginBottom: '0.65rem',
            }}
          >
            {firstMedia.mediaType === 'Video' || isShort ? (
              <SafeVideo videoUrl={mediaUrl} posterUrl={firstMedia.thumbnailUrl} style={{ width: '100%', maxHeight: '340px', objectFit: 'contain' }} />
            ) : (
              <SafeImage src={mediaUrl} alt="Post media" style={{ width: '100%', maxHeight: '340px', objectFit: 'cover' }} />
            )}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1.25rem',
            fontSize: '0.8125rem',
            color: 'var(--text-muted, #6B7280)',
            paddingTop: '0.55rem',
            borderTop: '1px solid var(--border-subtle, #DCDFD9)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <Heart size={15} /> {post.likeCount ?? 0} lượt thích
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <MessageCircle size={15} /> {post.commentCount ?? 0} bình luận
          </span>
        </div>
      </Card>
    );
  };

  const renderPagination = (totalPages: number, currentPage: number, totalCount: number) => {
    if (totalPages <= 1) return null;
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: '1rem',
          paddingTop: '1rem',
          borderTop: '1px solid var(--border-subtle, #DCDFD9)',
        }}
      >
        <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #6B7280)' }}>
          Trang {currentPage} / {totalPages} ({totalCount} kết quả)
        </span>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage <= 1}
            onClick={() => updateParams({ page: currentPage - 1 })}
            style={{ borderRadius: '9999px' }}
          >
            <ChevronLeft size={16} /> Trước
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage >= totalPages}
            onClick={() => updateParams({ page: currentPage + 1 })}
            style={{ borderRadius: '9999px' }}
          >
            Sau <ChevronRight size={16} />
          </Button>
        </div>
      </div>
    );
  };

  const renderAllResults = () => {
    if (!data) return null;

    const hasUsers = (data.users?.items?.length ?? 0) > 0;
    const hasProducts = (data.products?.items?.length ?? 0) > 0;
    const hasPosts = (data.posts?.items?.length ?? 0) > 0;
    const hasShorts = (data.shorts?.items?.length ?? 0) > 0;
    const hasShops = (data.shops?.items?.length ?? 0) > 0;

    if (!hasUsers && !hasProducts && !hasPosts && !hasShorts && !hasShops) {
      return (
        <EmptyState
          title="Không tìm thấy kết quả"
          description={`Không có nội dung nào khớp với từ khóa "${q}". Hãy thử từ khóa khác hoặc thay đổi bộ lọc.`}
        />
      );
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
        {hasUsers && (
          <Card style={{ ...softCardStyle, padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary, #111827)' }}>
                <Users size={18} /> Mọi người ({getTotal(data.users)})
              </h3>
              <Button variant="ghost" size="sm" style={{ flexShrink: 0, borderRadius: '9999px' }} onClick={() => updateParams({ type: 'users', page: 1 })}>
                Xem tất cả
              </Button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {data.users.items.map(renderUserCard)}
            </div>
          </Card>
        )}

        {hasProducts && (
          <Card style={{ ...softCardStyle, padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary, #111827)' }}>
                <ShoppingBag size={18} /> Sản phẩm ({getTotal(data.products)})
              </h3>
              <Button variant="ghost" size="sm" style={{ flexShrink: 0, borderRadius: '9999px' }} onClick={() => updateParams({ type: 'products', page: 1 })}>
                Xem tất cả
              </Button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '0.75rem' }}>
              {data.products.items.map(renderProductCard)}
            </div>
          </Card>
        )}

        {hasShops && (
          <Card style={{ ...softCardStyle, padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary, #111827)' }}>
                <Store size={18} /> Cửa hàng ({getTotal(data.shops)})
              </h3>
              <Button variant="ghost" size="sm" style={{ flexShrink: 0, borderRadius: '9999px' }} onClick={() => updateParams({ type: 'shops', page: 1 })}>
                Xem tất cả
              </Button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {data.shops.items.map(renderShopCard)}
            </div>
          </Card>
        )}

        {hasPosts && (
          <Card style={{ ...softCardStyle, padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary, #111827)' }}>
                <FileText size={18} /> Bài viết ({getTotal(data.posts)})
              </h3>
              <Button variant="ghost" size="sm" style={{ flexShrink: 0, borderRadius: '9999px' }} onClick={() => updateParams({ type: 'posts', page: 1 })}>
                Xem tất cả
              </Button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {data.posts.items.map((p) => renderPostCard(p, false))}
            </div>
          </Card>
        )}

        {hasShorts && (
          <Card style={{ ...softCardStyle, padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary, #111827)' }}>
                <Film size={18} /> Thước phim ({getTotal(data.shorts)})
              </h3>
              <Button variant="ghost" size="sm" style={{ flexShrink: 0, borderRadius: '9999px' }} onClick={() => updateParams({ type: 'shorts', page: 1 })}>
                Xem tất cả
              </Button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {data.shorts.items.map((p) => renderPostCard(p, true))}
            </div>
          </Card>
        )}
      </div>
    );
  };

  const renderCategoryResults = () => {
    if (!data) return null;

    if (type === 'users') {
      const res = data.users;
      if (!res?.items?.length) {
        return <EmptyState title="Không có người dùng nào" description={`Không tìm thấy người dùng nào cho "${q}".`} />;
      }
      return (
        <Card style={{ ...softCardStyle, padding: '1.25rem' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--text-primary, #111827)' }}>
            Mọi người ({getTotal(res)})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {res.items.map(renderUserCard)}
          </div>
          {renderPagination(res.totalPages, res.page, getTotal(res))}
        </Card>
      );
    }

    if (type === 'products') {
      const res = data.products;
      if (!res?.items?.length) {
        return <EmptyState title="Không có sản phẩm nào" description={`Không tìm thấy sản phẩm nào cho "${q}".`} />;
      }
      return (
        <Card style={{ ...softCardStyle, padding: '1.25rem' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--text-primary, #111827)' }}>
            Sản phẩm ({getTotal(res)})
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '0.75rem' }}>
            {res.items.map(renderProductCard)}
          </div>
          {renderPagination(res.totalPages, res.page, getTotal(res))}
        </Card>
      );
    }

    if (type === 'shops') {
      const res = data.shops;
      if (!res?.items?.length) {
        return <EmptyState title="Không có cửa hàng nào" description={`Không tìm thấy cửa hàng nào cho "${q}".`} />;
      }
      return (
        <Card style={{ ...softCardStyle, padding: '1.25rem' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--text-primary, #111827)' }}>
            Cửa hàng ({getTotal(res)})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {res.items.map(renderShopCard)}
          </div>
          {renderPagination(res.totalPages, res.page, getTotal(res))}
        </Card>
      );
    }

    if (type === 'posts') {
      const res = data.posts;
      if (!res?.items?.length) {
        return <EmptyState title="Không có bài viết nào" description={`Không tìm thấy bài viết nào cho "${q}".`} />;
      }
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary, #111827)' }}>
            Bài viết ({getTotal(res)})
          </h3>
          {res.items.map((p) => renderPostCard(p, false))}
          {renderPagination(res.totalPages, res.page, getTotal(res))}
        </div>
      );
    }

    if (type === 'shorts') {
      const res = data.shorts;
      if (!res?.items?.length) {
        return <EmptyState title="Không có thước phim nào" description={`Không tìm thấy thước phim nào cho "${q}".`} />;
      }
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary, #111827)' }}>
            Thước phim ({getTotal(res)})
          </h3>
          {res.items.map((p) => renderPostCard(p, true))}
          {renderPagination(res.totalPages, res.page, getTotal(res))}
        </div>
      );
    }

    return null;
  };

  return (
    <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '1.25rem', alignItems: 'flex-start', width: '100%', maxWidth: '100%', minWidth: 0 }}>
      {/* Left Sidebar: Kết quả tìm kiếm & Bộ lọc */}
      <aside
        style={{
          width: isMobile ? '100%' : '240px',
          flexShrink: 0,
          position: isMobile ? 'static' : 'sticky',
          top: 'calc(var(--header-height) + 1.25rem)',
        }}
      >
        <Card style={{ ...softCardStyle, padding: '1.1rem' }}>
          <div style={{ paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-subtle, #DCDFD9)', marginBottom: '0.85rem' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary, #111827)' }}>
              Kết quả tìm kiếm
            </h2>
            {q && (
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #6B7280)', marginTop: '0.2rem', wordBreak: 'break-word' }}>
                Từ khóa: <strong style={{ color: 'var(--text-primary, #111827)' }}>"{q}"</strong>
              </p>
            )}
          </div>

          {/* Category Filters */}
          <div style={{ marginBottom: '1rem' }}>
            <div
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                color: 'var(--text-muted, #6B7280)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                marginBottom: '0.55rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
              }}
            >
              <SlidersHorizontal size={13} /> Bộ lọc
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: isMobile ? 'row' : 'column',
                flexWrap: isMobile ? 'wrap' : 'nowrap',
                gap: '0.3rem',
              }}
            >
              {CATEGORY_OPTIONS.map((opt) => {
                const isActive = type === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateParams({ type: opt.value, page: 1 })}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      padding: '0.55rem 0.85rem',
                      borderRadius: '9999px',
                      fontSize: '0.85rem',
                      fontWeight: isActive ? 600 : 500,
                      color: isActive ? 'var(--accent-primary-text, #FFFFFF)' : 'var(--text-primary, #111827)',
                      backgroundColor: isActive ? 'var(--accent-primary, #141B29)' : 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sort & Date Filters */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', paddingTop: '0.85rem', borderTop: '1px solid var(--border-subtle, #DCDFD9)' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted, #6B7280)', marginBottom: '0.35rem' }}>
                Sắp xếp
              </label>
              <select
                value={sort}
                onChange={(e) => updateParams({ sort: e.target.value, page: 1 })}
                style={{
                  width: '100%',
                  padding: '0.45rem 0.75rem',
                  borderRadius: '12px',
                  border: '1px solid var(--border-subtle, #DCDFD9)',
                  backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                  color: 'var(--text-primary, #111827)',
                  fontSize: '0.85rem',
                  outline: 'none',
                }}
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted, #6B7280)', marginBottom: '0.35rem' }}>
                <Calendar size={13} /> Ngày đăng
              </label>
              <select
                value={dateRange}
                onChange={(e) => updateParams({ dateRange: e.target.value, page: 1 })}
                style={{
                  width: '100%',
                  padding: '0.45rem 0.75rem',
                  borderRadius: '12px',
                  border: '1px solid var(--border-subtle, #DCDFD9)',
                  backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                  color: 'var(--text-primary, #111827)',
                  fontSize: '0.85rem',
                  outline: 'none',
                }}
              >
                {DATE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Card>
      </aside>

      {/* Right Main Area */}
      <div style={{ flex: 1, minWidth: 0, width: '100%', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {/* Inline Search Form */}
        <form
          onSubmit={handleSearchSubmit}
          style={{
            ...softCardStyle,
            borderRadius: '9999px',
            padding: '0.35rem 0.4rem 0.35rem 1rem',
            display: 'flex',
            gap: '0.5rem',
            width: '100%',
            minWidth: 0,
            alignItems: 'center',
          }}
        >
          <div style={{ flex: 1, minWidth: 0, position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search size={16} style={{ color: 'var(--text-muted, #6B7280)', flexShrink: 0 }} />
            <input
              type="text"
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              placeholder="Tìm kiếm bài viết, mọi người, thước phim, sản phẩm, cửa hàng..."
              style={{
                width: '100%',
                minWidth: 0,
                height: '38px',
                padding: '0 0.75rem',
                border: 'none',
                backgroundColor: 'transparent',
                color: 'var(--text-primary, #111827)',
                fontSize: '0.875rem',
                outline: 'none',
              }}
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            style={{
              flexShrink: 0,
              borderRadius: '9999px',
              background: 'var(--accent-primary, #141B29)',
              color: 'var(--accent-primary-text, #FFFFFF)',
              boxShadow: 'none',
            }}
          >
            Tìm kiếm
          </Button>
        </form>

        {!q.trim() ? (
          <EmptyState
            title="Tìm kiếm trên Zola"
            description="Nhập từ khóa để tìm bài viết, mọi người, thước phim, sản phẩm hoặc cửa hàng."
          />
        ) : isLoading ? (
          <LoadingState message="Đang tìm kiếm..." />
        ) : error ? (
          <ErrorState message="Không thể tải kết quả tìm kiếm." onRetry={() => refetch()} />
        ) : type === 'all' ? (
          renderAllResults()
        ) : (
          renderCategoryResults()
        )}
      </div>
    </div>
  );
};
