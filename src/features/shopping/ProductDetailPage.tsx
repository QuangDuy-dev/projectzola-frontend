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
  const [reviews, setReviews] = useState<ProductReview[]>(() => (id ? loadProductReviews(id) : []));
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  if (isLoading) return <LoadingState message="Đang tải thông tin sản phẩm..." />;
  if (error || !product) return <ErrorState title="Lỗi tải sản phẩm" message="Sản phẩm không tồn tại hoặc đã bị gỡ." onRetry={() => refetch()} />;

  const handleAddToCart = async () => {
    try {
      await addItem({ productId: product.id, quantity });
      alert(`Đã thêm ${quantity} sản phẩm vào giỏ hàng!`);
    } catch (err: any) {
      alert(err.message || 'Lỗi thêm vào giỏ hàng.');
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '1000px', margin: '0 auto' }}>
      <Button variant="ghost" size="sm" onClick={() => navigate(-1)} style={{ alignSelf: 'flex-start' }}>
        <ArrowLeft size={16} /> Quay lại
      </Button>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
        {/* Left: Images Gallery */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            style={{
              height: '380px',
              backgroundColor: '#f1f5f9',
              borderRadius: 'var(--radius-xl)',
              overflow: 'hidden',
              border: '1px solid var(--color-border)',
            }}
          >
            <SafeImage src={currentImage} alt={product.name} style={{ width: '100%', height: '100%' }} />
          </div>

          {images.length > 1 && (
            <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto' }}>
              {images.map((img, idx) => (
                <div
                  key={img.id}
                  onClick={() => setSelectedImageIndex(idx)}
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    border: `2px solid ${selectedImageIndex === idx ? 'var(--color-primary)' : 'var(--color-border)'}`,
                  }}
                >
                  <SafeImage src={img.url} alt="thumbnail" style={{ width: '100%', height: '100%' }} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Details & Purchase Form */}
        <Card style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <span
              onClick={() => navigate(`/shops/${product.shopId}`)}
              style={{
                fontSize: '0.875rem',
                color: 'var(--color-primary)',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.375rem',
                cursor: 'pointer',
                marginBottom: '0.5rem',
              }}
            >
              <Store size={16} /> Cửa hàng: {product.shopName}
            </span>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-text)' }}>{product.name}</h1>
            {product.categoryName && (
              <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>
                Danh mục: {product.categoryName}
              </span>
            )}
          </div>

          <div
            style={{
              fontSize: '1.875rem',
              fontWeight: 800,
              color: 'var(--color-primary)',
              backgroundColor: 'var(--color-primary-light)',
              padding: '0.75rem 1rem',
              borderRadius: 'var(--radius-lg)',
            }}
          >
            {formatCurrencyVnd(product.price)}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
            <Package size={16} />
            <span>
              Tình trạng tồn kho:{' '}
              <strong style={{ color: product.stock > 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                {product.stock > 0 ? `Còn ${product.stock} sản phẩm` : 'Đã hết hàng'}
              </strong>
            </span>
          </div>

          {product.description && (
            <div>
              <h4 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: '0.25rem' }}>Mô tả sản phẩm:</h4>
              <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', whiteSpace: 'pre-line' }}>
                {product.description}
              </p>
            </div>
          )}

          {/* Quantity selector & Add to Cart */}
          <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--color-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>Số lượng:</span>
              <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  style={{ padding: '0.375rem 0.75rem', fontSize: '1rem', fontWeight: 600 }}
                >
                  -
                </button>
                <span style={{ minWidth: '40px', textAlign: 'center', fontSize: '0.9375rem', fontWeight: 600 }}>{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  disabled={quantity >= product.stock}
                  style={{ padding: '0.375rem 0.75rem', fontSize: '1rem', fontWeight: 600 }}
                >
                  +
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
              <Button
                variant="outline"
                size="lg"
                disabled={product.stock <= 0 || isAddingItem || isBuyingNow}
                isLoading={isAddingItem}
                onClick={handleAddToCart}
                style={{ flex: '1 1 160px' }}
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
                style={{ flex: '1 1 160px' }}
              >
                <ShoppingBag size={18} />
                Mua ngay
              </Button>
              {!isOwnShop && (
                <Button
                  variant="secondary"
                  size="lg"
                  isLoading={isStartingChat}
                  onClick={handleChatWithShop}
                  style={{ flex: '1 1 150px' }}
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
      <Card style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>
            Đánh giá & Nhận xét ({reviews.length})
          </h3>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, color: '#f59e0b' }}>
            <Star size={18} fill="#f59e0b" color="#f59e0b" />
            <span style={{ fontSize: '1.05rem' }}>{avgRating} / 5.0</span>
          </div>
        </div>

        <form onSubmit={handleAddReview} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', padding: '1rem', backgroundColor: 'var(--color-surface-hover)', borderRadius: 'var(--radius-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>Chọn số sao:</span>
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
                    fill={star <= reviewRating ? '#f59e0b' : 'transparent'}
                    color={star <= reviewRating ? '#f59e0b' : '#94a3b8'}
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
            <Button type="submit" variant="primary" size="sm">
              Gửi đánh giá
            </Button>
          </div>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {reviews.map((rev) => (
            <div
              key={rev.id}
              style={{
                padding: '0.9rem 1rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--color-border)',
                backgroundColor: 'var(--color-surface)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.35rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{rev.authorName}</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                  {formatRelativeTime(rev.createdAt)}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '2px' }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={14}
                    fill={star <= rev.rating ? '#f59e0b' : 'transparent'}
                    color={star <= rev.rating ? '#f59e0b' : '#cbd5e1'}
                  />
                ))}
              </div>
              <p style={{ fontSize: '0.875rem', color: 'var(--color-text)', marginTop: '0.15rem' }}>
                {rev.comment}
              </p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
