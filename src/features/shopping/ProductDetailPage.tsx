import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MessageSquare, Package, ShoppingBag, ShoppingCart, Star, Store } from 'lucide-react';
import { useProductDetail } from '../../hooks/useShopping';
import { useCart } from '../../hooks/useCart';
import { useAuth } from '../../hooks/useAuth';
import { chatService } from '../../services/api/services';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Textarea } from '../../components/ui/Textarea';
import { SafeImage } from '../../components/common/SafeImage';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { formatCurrencyVnd, formatRelativeTime } from '../../utils/formatters';

interface ProductReview {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

const softCardStyle: React.CSSProperties = {
  backgroundColor: 'var(--bg-card, var(--color-surface, #FFFFFF))',
  border: '1px solid var(--border-subtle, var(--color-border-strong, #DCDFD9))',
  borderRadius: '18px',
  boxShadow: 'var(--shadow-soft, var(--shadow-card, 0 6px 20px rgba(0, 0, 0, 0.05), 0 1px 4px rgba(0, 0, 0, 0.03)))',
};

function loadProductReviews(productId: string): ProductReview[] {
  const defaultReviews: ProductReview[] = [
    {
      id: 'seed-rev-1',
      authorName: 'Minh Anh',
      rating: 5,
      comment: 'Sản phẩm chính hãng, đóng gói cẩn thận và giao hàng rất nhanh!',
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'seed-rev-2',
      authorName: 'Hoàng Nam',
      rating: 5,
      comment: 'Chất lượng đúng mô tả, nhân viên shop tư vấn nhiệt tình.',
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ];
  if (typeof localStorage === 'undefined') return defaultReviews;
  try {
    const raw = localStorage.getItem(`zola_product_reviews_${productId}`);
    if (!raw) return defaultReviews;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : defaultReviews;
  } catch {
    return defaultReviews;
  }
}

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const { data: product, isLoading, error, refetch } = useProductDetail(id);
  const { addItem, isAddingItem } = useCart();

  const [quantity, setQuantity] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isBuyingNow, setIsBuyingNow] = useState(false);
  const [isStartingChat, setIsStartingChat] = useState(false);
  const [cartToast, setCartToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [reviews, setReviews] = useState<ProductReview[]>(() => (id ? loadProductReviews(id) : []));
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  if (isLoading) return <LoadingState message="Đang tải thông tin sản phẩm..." />;
  if (error || !product) return <ErrorState title="Lỗi tải sản phẩm" message="Sản phẩm không tồn tại hoặc đã bị gỡ." onRetry={() => refetch()} />;

  const handleAddToCart = async () => {
    try {
      await addItem({ productId: product.id, quantity });
      setCartToast({ type: 'success', text: `Đã thêm ${quantity} sản phẩm vào giỏ hàng!` });
      window.setTimeout(() => setCartToast(null), 3500);
    } catch (err: any) {
      setCartToast({ type: 'error', text: err.message || 'Lỗi thêm vào giỏ hàng.' });
    }
  };

  const handleBuyNow = async () => {
    setIsBuyingNow(true);
    try {
      await addItem({ productId: product.id, quantity });
      navigate('/cart');
    } catch (err: any) {
      alert(err.message || 'Không thể thực hiện mua ngay.');
    } finally {
      setIsBuyingNow(false);
    }
  };

  const handleChatWithShop = async () => {
    if (!product.shopOwnerId) {
      navigate(`/shops/${product.shopId}`);
      return;
    }
    setIsStartingChat(true);
    try {
      const conv = await chatService.getOrCreateConversation(product.shopOwnerId);
      navigate('/chat', { state: { conversationId: conv.id } });
    } catch (err: any) {
      alert(err.message || 'Không thể mở trò chuyện với cửa hàng.');
    } finally {
      setIsStartingChat(false);
    }
  };

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    const newRev: ProductReview = {
      id: `rev-${Date.now()}`,
      authorName: currentUser?.displayName || currentUser?.username || 'Khách hàng Zola.vn',
      rating: reviewRating,
      comment: reviewComment.trim(),
      createdAt: new Date().toISOString(),
    };
    const next = [newRev, ...reviews];
    setReviews(next);
    setReviewComment('');
    setReviewRating(5);
    try {
      localStorage.setItem(`zola_product_reviews_${product.id}`, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : '5.0';

  const images =
    product.images.length > 0
      ? product.images.map((img) => ({ id: img.id, url: img.imageUrl || img.url || '' }))
      : [{ id: 'default', url: '' }];
  const currentImage = images[selectedImageIndex]?.url;
  const isOwnShop = !!currentUser && !!product.shopOwnerId && currentUser.id.toLowerCase() === product.shopOwnerId.toLowerCase();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: '1080px', margin: '0 auto' }}>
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

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
        {/* Left: Images Gallery */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div
            style={{
              ...softCardStyle,
              height: '400px',
              backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
              overflow: 'hidden',
            }}
          >
            <SafeImage src={currentImage} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>

          {images.length > 1 && (
            <div style={{ display: 'flex', gap: '0.6rem', overflowX: 'auto', paddingBottom: '0.2rem' }}>
              {images.map((img, idx) => (
                <div
                  key={img.id}
                  onClick={() => setSelectedImageIndex(idx)}
                  style={{
                    width: '68px',
                    height: '68px',
                    borderRadius: '14px',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    flexShrink: 0,
                    backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                    border: selectedImageIndex === idx
                      ? '2px solid var(--accent-primary, #141B29)'
                      : '1px solid var(--border-subtle, #DCDFD9)',
                    transition: 'border-color 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  <SafeImage src={img.url} alt="thumbnail" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Details & Purchase Form */}
        <Card style={{ ...softCardStyle, padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.65rem' }}>
              <span
                onClick={() => navigate(`/shops/${product.shopId}`)}
                style={{
                  fontSize: '0.8rem',
                  color: 'var(--text-primary, #111827)',
                  backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                  border: '1px solid var(--border-subtle, #DCDFD9)',
                  padding: '0.28rem 0.75rem',
                  borderRadius: '9999px',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  cursor: 'pointer',
                }}
              >
                <Store size={14} /> {product.shopName}
              </span>
              {product.categoryName && (
                <span
                  style={{
                    fontSize: '0.75rem',
                    color: 'var(--text-muted, #6B7280)',
                    backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                    padding: '0.28rem 0.7rem',
                    borderRadius: '9999px',
                    fontWeight: 500,
                  }}
                >
                  {product.categoryName}
                </span>
              )}
            </div>

            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary, #111827)', letterSpacing: '-0.02em', lineHeight: 1.3 }}>
              {product.name}
            </h1>
          </div>

          <div
            style={{
              fontSize: '1.85rem',
              fontWeight: 700,
              color: 'var(--text-primary, #111827)',
              backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
              border: '1px solid var(--border-subtle, #DCDFD9)',
              padding: '0.85rem 1.15rem',
              borderRadius: '14px',
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '-0.02em',
            }}
          >
            {formatCurrencyVnd(product.price)}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted, #6B7280)', fontSize: '0.875rem' }}>
            <Package size={16} />
            <span>
              Tình trạng tồn kho:{' '}
              <strong style={{ color: product.stock > 0 ? 'var(--color-success, #16A34A)' : 'var(--color-danger, #DC2626)' }}>
                {product.stock > 0 ? `Còn ${product.stock} sản phẩm` : 'Đã hết hàng'}
              </strong>
            </span>
          </div>

          {product.description && (
            <div>
              <h4 style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary, #111827)', marginBottom: '0.35rem' }}>
                Mô tả sản phẩm
              </h4>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-muted, #6B7280)', whiteSpace: 'pre-line', lineHeight: 1.6 }}>
                {product.description}
              </p>
            </div>
          )}

          {/* Quantity selector & Add to Cart */}
          <div
            style={{
              marginTop: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
              paddingTop: '1rem',
              borderTop: '1px solid var(--border-subtle, #DCDFD9)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary, #111827)' }}>Số lượng:</span>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  border: '1px solid var(--border-subtle, #DCDFD9)',
                  backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                  borderRadius: '9999px',
                  padding: '0.15rem',
                }}
              >
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  style={{ width: '32px', height: '32px', borderRadius: '9999px', fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary, #111827)' }}
                >
                  -
                </button>
                <span style={{ minWidth: '38px', textAlign: 'center', fontSize: '0.9375rem', fontWeight: 700, color: 'var(--text-primary, #111827)' }}>
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  disabled={quantity >= product.stock}
                  style={{ width: '32px', height: '32px', borderRadius: '9999px', fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary, #111827)' }}
                >
                  +
                </button>
              </div>
            </div>

            {cartToast && (
              <div
                role="status"
                className="modal-spring-enter"
                style={{
                  padding: '0.65rem 0.9rem',
                  borderRadius: '12px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  backgroundColor: cartToast.type === 'success' ? 'var(--color-success-bg)' : 'var(--color-danger-bg)',
                  color: cartToast.type === 'success' ? 'var(--color-success)' : 'var(--color-danger)',
                  border: `1px solid ${cartToast.type === 'success' ? 'var(--color-success-border)' : 'var(--color-danger-border)'}`,
                  marginBottom: '0.65rem',
                }}
              >
                {cartToast.text}
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
              <Button
                variant="outline"
                size="lg"
                disabled={product.stock <= 0 || isAddingItem || isBuyingNow}
                isLoading={isAddingItem}
                onClick={handleAddToCart}
                style={{
                  flex: '1 1 160px',
                  borderRadius: '9999px',
                  backgroundColor: 'var(--bg-card, #FFFFFF)',
                  borderColor: 'var(--border-subtle, #DCDFD9)',
                  color: 'var(--text-primary, #111827)',
                }}
              >
                <ShoppingCart size={18} />
                Thêm vào giỏ
              </Button>
              <Button
                variant="primary"
                size="lg"
                disabled={product.stock <= 0 || isAddingItem || isBuyingNow}
                isLoading={isBuyingNow}
                onClick={handleBuyNow}
                style={{
                  flex: '1 1 160px',
                  borderRadius: '9999px',
                  background: 'var(--accent-primary, #141B29)',
                  color: 'var(--accent-primary-text, #FFFFFF)',
                  boxShadow: 'none',
                }}
              >
                <ShoppingBag size={18} />
                Mua ngay
              </Button>
              {!isOwnShop && (
                <Button
                  variant="outline"
                  size="lg"
                  isLoading={isStartingChat}
                  onClick={handleChatWithShop}
                  style={{
                    flex: '1 1 150px',
                    borderRadius: '9999px',
                    backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                    borderColor: 'var(--border-subtle, #DCDFD9)',
                    color: 'var(--text-primary, #111827)',
                  }}
                >
                  <MessageSquare size={18} />
                  Chat với Shop
                </Button>
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* Reviews & Ratings Section */}
      <Card style={{ ...softCardStyle, padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: 'var(--text-primary, #111827)' }}>
            Đánh giá & Nhận xét ({reviews.length})
          </h3>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontWeight: 700,
              color: '#D97706',
              backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
              padding: '0.35rem 0.85rem',
              borderRadius: '9999px',
              border: '1px solid var(--border-subtle, #DCDFD9)',
            }}
          >
            <Star size={16} fill="#F59E0B" color="#F59E0B" />
            <span style={{ fontSize: '0.95rem' }}>{avgRating} / 5.0</span>
          </div>
        </div>

        <form
          onSubmit={handleAddReview}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
            padding: '1rem',
            backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
            border: '1px solid var(--border-subtle, #DCDFD9)',
            borderRadius: '14px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary, #111827)' }}>Chọn số sao:</span>
            <div style={{ display: 'flex', gap: '0.25rem' }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  style={{ padding: '0.2rem', display: 'inline-flex' }}
                  title={`${star} sao`}
                >
                  <Star
                    size={20}
                    fill={star <= reviewRating ? '#F59E0B' : 'transparent'}
                    color={star <= reviewRating ? '#F59E0B' : '#9CA3AF'}
                  />
                </button>
              ))}
            </div>
          </div>
          <Textarea
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            placeholder="Chia sẻ cảm nhận của bạn về sản phẩm này..."
            rows={2}
            required
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              style={{
                borderRadius: '9999px',
                background: 'var(--accent-primary, #141B29)',
                color: 'var(--accent-primary-text, #FFFFFF)',
                boxShadow: 'none',
              }}
            >
              Gửi đánh giá
            </Button>
          </div>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {reviews.map((rev) => (
            <div
              key={rev.id}
              style={{
                padding: '0.95rem 1.1rem',
                borderRadius: '14px',
                border: '1px solid var(--border-subtle, #DCDFD9)',
                backgroundColor: 'var(--bg-card-soft, var(--bg-card, #FAFBF9))',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.35rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary, #111827)' }}>
                  {rev.authorName}
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #6B7280)' }}>
                  {formatRelativeTime(rev.createdAt)}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '2px' }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={14}
                    fill={star <= rev.rating ? '#F59E0B' : 'transparent'}
                    color={star <= rev.rating ? '#F59E0B' : '#9CA3AF'}
                  />
                ))}
              </div>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-primary, #111827)', marginTop: '0.15rem', lineHeight: 1.5 }}>
                {rev.comment}
              </p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
