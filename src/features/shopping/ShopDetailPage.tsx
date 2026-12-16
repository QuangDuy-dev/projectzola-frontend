import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, MessageSquare, ShoppingBag, UserCheck, UserPlus, Users } from 'lucide-react';
import { useShopDetail, useShopProducts } from '../../hooks/useShopping';
import { useAuth } from '../../hooks/useAuth';
import { chatService, userService } from '../../services/api/services';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { SafeImage } from '../../components/common/SafeImage';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { formatCurrencyVnd } from '../../utils/formatters';

const softCardStyle: React.CSSProperties = {
  backgroundColor: 'var(--bg-card, var(--color-surface, #FFFFFF))',
  border: '1px solid var(--border-subtle, var(--color-border-strong, #DCDFD9))',
  borderRadius: '18px',
  boxShadow: 'var(--shadow-soft, var(--shadow-card, 0 6px 20px rgba(0, 0, 0, 0.05), 0 1px 4px rgba(0, 0, 0, 0.03)))',
};

export const ShopDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const [page, setPage] = useState(1);
  const [sortOption, setSortOption] = useState('newest');

  const { data: shop, isLoading: isShopLoading, error: shopError, refetch: refetchShop } = useShopDetail(id);
  const { data: productsData, isLoading: isProductsLoading, error: productsError } = useShopProducts(
    id,
    undefined,
    sortOption,
    page,
    20
  );

  const ownerProfileQuery = useQuery({
    queryKey: ['shop-owner-profile', shop?.ownerId],
    queryFn: () => userService.getPublicProfile(shop!.ownerId),
    enabled: !!shop?.ownerId,
  });

  const followShopMutation = useMutation({
    mutationFn: () => (ownerProfileQuery.data?.isFollowing ? userService.unfollow(shop!.ownerId) : userService.follow(shop!.ownerId)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shop-owner-profile', shop?.ownerId] });
    },
  });

  const chatWithShopMutation = useMutation({
    mutationFn: () => chatService.getOrCreateConversation(shop!.ownerId),
    onSuccess: (conv) => {
      navigate('/chat', { state: { conversationId: conv.id } });
    },
  });

  if (isShopLoading) return <LoadingState message="Đang tải thông tin cửa hàng..." />;
  if (shopError || !shop) return <ErrorState title="Lỗi tải cửa hàng" message="Cửa hàng không tồn tại." onRetry={() => refetchShop()} />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: '1120px', margin: '0 auto' }}>
      <Button
        variant="outline"
        size="sm"
        onClick={() => navigate(-1)}
        style={{
          alignSelf: 'flex-start',
          borderRadius: '9999px',
          backgroundColor: 'var(--bg-card, #FFFFFF)',
          borderColor: 'var(--border-subtle, #DCDFD9)',
          color: 'var(--text-primary, #111827)',
        }}
      >
        <ArrowLeft size={16} /> Quay lại
      </Button>

      {/* Shop Info Card */}
      <Card style={{ ...softCardStyle, padding: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1.5rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flex: '1 1 260px', minWidth: 0 }}>
          <div
            style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              overflow: 'hidden',
              backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
              flexShrink: 0,
              border: '1px solid var(--border-subtle, #DCDFD9)',
            }}
          >
            <SafeImage src={shop.avatarUrl || shop.logoUrl} alt={shop.name} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary, #111827)', letterSpacing: '-0.02em' }}>
              {shop.name}
            </h2>
            <p style={{ color: 'var(--text-muted, #6B7280)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
              {shop.description || 'Cửa hàng chất lượng cao trên Zola.vn'}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginTop: '0.65rem', fontSize: '0.8125rem', flexWrap: 'wrap' }}>
              <span
                style={{
                  color: 'var(--text-primary, #111827)',
                  backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                  padding: '0.25rem 0.7rem',
                  borderRadius: '9999px',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                }}
              >
                <ShoppingBag size={13} /> {shop.productCount} sản phẩm
              </span>
              {ownerProfileQuery.data && (
                <span
                  style={{
                    color: 'var(--text-muted, #6B7280)',
                    backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                    padding: '0.25rem 0.7rem',
                    borderRadius: '9999px',
                    fontWeight: 500,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                  }}
                >
                  <Users size={13} /> {ownerProfileQuery.data.followerCount ?? 0} người theo dõi
                </span>
              )}
            </div>
          </div>
        </div>

        {shop.ownerId && currentUser?.id.toLowerCase() !== shop.ownerId.toLowerCase() && (
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', flexShrink: 0 }}>
            <Button
              variant={ownerProfileQuery.data?.isFollowing ? 'outline' : 'primary'}
              size="sm"
              isLoading={followShopMutation.isPending}
              onClick={() => followShopMutation.mutate()}
              style={{
                borderRadius: '9999px',
                ...(ownerProfileQuery.data?.isFollowing
                  ? { backgroundColor: 'var(--bg-card, #FFFFFF)', borderColor: 'var(--border-subtle, #DCDFD9)', color: 'var(--text-primary, #111827)' }
                  : { background: 'var(--accent-primary, #141B29)', color: 'var(--accent-primary-text, #FFFFFF)', boxShadow: 'none' }),
              }}
            >
              {ownerProfileQuery.data?.isFollowing ? <UserCheck size={16} /> : <UserPlus size={16} />}
              <span>{ownerProfileQuery.data?.isFollowing ? 'Đang theo dõi' : 'Theo dõi Shop'}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              isLoading={chatWithShopMutation.isPending}
              onClick={() => chatWithShopMutation.mutate()}
              style={{
                borderRadius: '9999px',
                backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                borderColor: 'var(--border-subtle, #DCDFD9)',
                color: 'var(--text-primary, #111827)',
              }}
            >
              <MessageSquare size={16} />
              <span>Chat với Shop</span>
            </Button>
          </div>
        )}
      </Card>

      {/* Shop Products Section */}
      <div
        style={{
          ...softCardStyle,
          borderRadius: '16px',
          padding: '0.85rem 1.15rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary, #111827)' }}>
          Sản phẩm của cửa hàng
        </h3>
        <select
          value={sortOption}
          onChange={(e) => {
            setSortOption(e.target.value);
            setPage(1);
          }}
          style={{
            padding: '0.4rem 0.85rem',
            borderRadius: '9999px',
            border: '1px solid var(--border-subtle, #DCDFD9)',
            backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
            color: 'var(--text-primary, #111827)',
            fontSize: '0.8125rem',
            fontWeight: 600,
            outline: 'none',
            cursor: 'pointer',
          }}
        >
          <option value="newest">Mới nhất</option>
          <option value="price_asc">Giá: Thấp đến Cao</option>
          <option value="price_desc">Giá: Cao đến Thấp</option>
          <option value="name_asc">Tên: A-Z</option>
        </select>
      </div>

      {isProductsLoading && <LoadingState message="Đang tải sản phẩm của shop..." />}
      {productsError && <ErrorState title="Lỗi" message="Không thể tải danh sách sản phẩm." />}

      {!isProductsLoading && productsData?.items.length === 0 && (
        <EmptyState title="Cửa hàng chưa có sản phẩm nào" message="Hãy quay lại sau khi chủ shop cập nhật thêm mặt hàng." />
      )}

      {!isProductsLoading && productsData && productsData.items.length > 0 && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '1rem' }}>
            {productsData.items.map((prod) => (
              <Card
                key={prod.id}
                hoverable
                className="card-hover-lift"
                onClick={() => navigate(`/products/${prod.id}`)}
                style={{
                  ...softCardStyle,
                  borderRadius: '16px',
                  cursor: 'pointer',
                  padding: 0,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <div style={{ height: '190px', width: '100%', backgroundColor: 'var(--bg-surface-alt, #F2F3F0)' }}>
                  <SafeImage src={prod.images[0]?.imageUrl || prod.images[0]?.url} alt={prod.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', flex: 1, gap: '0.45rem' }}>
                  <h4
                    style={{
                      fontSize: '0.9375rem',
                      fontWeight: 600,
                      color: 'var(--text-primary, #111827)',
                      lineClamp: 2,
                      display: '-webkit-box',
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      lineHeight: 1.4,
                    }}
                  >
                    {prod.name}
                  </h4>
                  <div style={{ marginTop: 'auto', paddingTop: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.5rem' }}>
                    <div
                      style={{
                        fontSize: '1.0625rem',
                        fontWeight: 700,
                        color: 'var(--text-primary, #111827)',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {formatCurrencyVnd(prod.price)}
                    </div>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        color: prod.stock > 0 ? 'var(--color-success, #16A34A)' : 'var(--color-danger, #DC2626)',
                      }}
                    >
                      {prod.stock > 0 ? `Còn ${prod.stock} sp` : 'Hết hàng'}
                    </span>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Pagination
            currentPage={productsData.page}
            totalPages={productsData.totalPages}
            onPageChange={(p) => setPage(p)}
          />
        </>
      )}
    </div>
  );
};
